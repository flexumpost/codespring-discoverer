CREATE OR REPLACE FUNCTION public.guard_picked_up_mail_item()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  _restoring boolean := COALESCE(current_setting('app.restore_archive', true) = 'on', false);
  _original_time text := COALESCE(current_setting('app.mail_updated_at', true), '');
  _gone boolean := COALESCE(OLD.chosen_action IN ('afhentet','destrueret'), false);
  _destroyed_archived boolean := COALESCE(OLD.chosen_action = 'destruer' AND OLD.status = 'arkiveret', false);
  _scan_expired boolean := COALESCE(OLD.scan_url IS NOT NULL
    AND OLD.scanned_at <= now() - interval '30 days'
    AND COALESCE(OLD.chosen_action, 'scan') IN ('scan','standard_scan')
    AND OLD.status IN ('ny','afventer_handling','ulaest','laest','arkiveret'), false);
BEGIN
  IF (_gone OR _destroyed_archived OR _scan_expired)
     AND NEW.chosen_action IS DISTINCT FROM OLD.chosen_action
     AND NOT COALESCE(_destroyed_archived AND _restoring AND NEW.chosen_action = 'destrueret', false) THEN
    RAISE EXCEPTION 'Forsendelsen er afhentet eller destrueret, og handlingen kan ikke ændres.';
  END IF;
  IF (_gone OR _destroyed_archived)
     AND NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status NOT IN ('arkiveret','laest') THEN
    RAISE EXCEPTION 'Forsendelsen er afhentet eller destrueret og kan kun arkiveres.';
  END IF;

  -- updated_at is displayed as the time of dispatch/pickup, so storing or
  -- restoring a handled item must not move it.
  IF _restoring AND _original_time <> '' THEN
    NEW.updated_at := _original_time::timestamptz;
  ELSIF _gone OR (NEW.status = 'arkiveret' AND OLD.status IN ('sendt_med_dao','sendt_med_postnord','sendt_retur')) THEN
    NEW.updated_at := OLD.updated_at;
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE TRIGGER zz_guard_picked_up_mail_item
BEFORE UPDATE ON public.mail_items
FOR EACH ROW EXECUTE FUNCTION public.guard_picked_up_mail_item();

-- Archiving a restored pickup again must not bill it a second time.
CREATE OR REPLACE TRIGGER on_mail_item_archived
AFTER UPDATE ON public.mail_items
FOR EACH ROW WHEN (OLD.chosen_action IS DISTINCT FROM 'afhentet')
EXECUTE FUNCTION public.notify_officernd_on_archive();

CREATE OR REPLACE FUNCTION public.restore_archived_mail_item(_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE _item mail_items; _prev text; _action text; _handled_at timestamptz;
BEGIN
  SELECT * INTO _item FROM mail_items WHERE id = _id;
  IF _item.id IS NULL THEN RAISE EXCEPTION 'not found'; END IF;
  IF NOT (public.is_operator() OR _item.tenant_id IN (SELECT public.my_tenant_ids())) THEN
    RAISE EXCEPTION 'not allowed';
  END IF;
  IF _item.status <> 'arkiveret' THEN RETURN _item.status::text; END IF;

  _action := _item.chosen_action;
  IF _action IN ('afhentet','destruer','destrueret') THEN
    -- 'destruer' on an active item is a pending request, so completed ones become 'destrueret'.
    IF _action = 'destruer' THEN _action := 'destrueret'; END IF;
    _prev := 'laest';
  ELSE
    SELECT old_value INTO _prev FROM mail_item_logs
     WHERE mail_item_id = _id AND action = 'status_changed' AND new_value = 'arkiveret'
       AND old_value IS NOT NULL AND old_value <> 'arkiveret'
     ORDER BY created_at DESC LIMIT 1;
    _prev := COALESCE(_prev, 'afventer_handling');
    IF _prev LIKE 'sendt%' THEN
      SELECT created_at INTO _handled_at FROM mail_item_logs
       WHERE mail_item_id = _id AND action = 'status_changed' AND new_value = _prev
         AND old_value IS DISTINCT FROM 'arkiveret'
       ORDER BY created_at DESC LIMIT 1;
    END IF;
  END IF;

  PERFORM set_config('app.restore_archive', 'on', true);
  PERFORM set_config('app.mail_updated_at', COALESCE(_handled_at::text, ''), true);
  UPDATE mail_items SET status = _prev::mail_status, chosen_action = _action WHERE id = _id;
  PERFORM set_config('app.mail_updated_at', '', true);
  PERFORM set_config('app.restore_archive', 'off', true);
  RETURN _prev;
END $function$;

CREATE OR REPLACE FUNCTION public.archive_mail_item(_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE _item mail_items;
BEGIN
  SELECT * INTO _item FROM mail_items WHERE id = _id;
  IF _item.id IS NULL THEN RAISE EXCEPTION 'not found'; END IF;
  IF NOT (public.is_operator() OR _item.tenant_id IN (SELECT public.my_tenant_ids())) THEN
    RAISE EXCEPTION 'not allowed';
  END IF;
  IF _item.status = 'arkiveret' THEN RETURN 'arkiveret'; END IF;
  IF NOT public.is_operator() AND NOT (
    _item.status IN ('sendt_med_dao','sendt_med_postnord','sendt_retur')
    OR (_item.scan_url IS NOT NULL AND COALESCE(_item.chosen_action,'scan') IN ('scan','standard_scan'))
    OR COALESCE(_item.chosen_action,'') IN ('afhentet','destrueret')
  ) THEN
    RAISE EXCEPTION 'not completed';
  END IF;
  PERFORM set_config('app.restore_archive', 'on', true);
  UPDATE mail_items SET status = 'arkiveret' WHERE id = _id;
  PERFORM set_config('app.restore_archive', 'off', true);
  RETURN 'arkiveret';
END $function$;

-- Restoring a letter that was already sent is not a new dispatch.
CREATE OR REPLACE FUNCTION public.guard_returned_letter_dispatch()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
 IF TG_OP='UPDATE' THEN
  IF OLD.status='arkiveret' AND current_setting('app.restore_archive', true)='on' THEN RETURN NEW; END IF;
 END IF;
 IF NEW.mail_type='brev' AND NEW.status IN ('sendt_med_dao','sendt_med_postnord') AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
  PERFORM 1 FROM public.tenants WHERE id=NEW.tenant_id FOR UPDATE;
  IF EXISTS (SELECT 1 FROM public.returned_letters r WHERE r.tenant_id=NEW.tenant_id AND r.status IN ('draft','notified','declined')) THEN RAISE EXCEPTION 'Brevforsendelser er sat på pause, indtil lejeren godkender genforsendelse af returbrevene.'; END IF;
 END IF;
 RETURN NEW;
END $function$;

-- Tenants may mark a scan as read and choose a new action; every other status change stays blocked.
CREATE OR REPLACE FUNCTION public.enforce_tenant_mail_item_immutability()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF public.is_operator() OR current_setting('app.restore_archive', true) = 'on' THEN
    RETURN NEW;
  END IF;
  IF NEW.tenant_id    IS DISTINCT FROM OLD.tenant_id    THEN RAISE EXCEPTION 'tenant_id is immutable for tenants'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
    (OLD.status IN ('ny','ulaest') AND NEW.status = 'laest' AND OLD.scan_url IS NOT NULL
      AND NEW.chosen_action IS NOT DISTINCT FROM OLD.chosen_action)
    OR (OLD.status IN ('ny','ulaest','laest') AND NEW.status = 'afventer_handling'
      AND NEW.chosen_action IS NOT NULL AND NEW.chosen_action IS DISTINCT FROM OLD.chosen_action)
  ) THEN RAISE EXCEPTION 'status is immutable for tenants'; END IF;
  IF NEW.operator_id  IS DISTINCT FROM OLD.operator_id  THEN RAISE EXCEPTION 'operator_id is immutable for tenants'; END IF;
  IF NEW.mail_type    IS DISTINCT FROM OLD.mail_type    THEN RAISE EXCEPTION 'mail_type is immutable for tenants'; END IF;
  IF NEW.sender_name  IS DISTINCT FROM OLD.sender_name  THEN RAISE EXCEPTION 'sender_name is immutable for tenants'; END IF;
  IF NEW.photo_url    IS DISTINCT FROM OLD.photo_url    THEN RAISE EXCEPTION 'photo_url is immutable for tenants'; END IF;
  IF NEW.scan_url     IS DISTINCT FROM OLD.scan_url     THEN RAISE EXCEPTION 'scan_url is immutable for tenants'; END IF;
  IF NEW.tracking_number IS DISTINCT FROM OLD.tracking_number THEN RAISE EXCEPTION 'tracking_number is immutable for tenants'; END IF;
  IF NEW.stamp_number IS DISTINCT FROM OLD.stamp_number THEN RAISE EXCEPTION 'stamp_number is immutable for tenants'; END IF;
  IF NEW.porto_option IS DISTINCT FROM OLD.porto_option THEN RAISE EXCEPTION 'porto_option is immutable for tenants'; END IF;
  IF NEW.is_registered IS DISTINCT FROM OLD.is_registered THEN RAISE EXCEPTION 'is_registered is immutable for tenants'; END IF;
  IF NEW.received_at  IS DISTINCT FROM OLD.received_at  THEN RAISE EXCEPTION 'received_at is immutable for tenants'; END IF;
  IF NEW.scanned_at   IS DISTINCT FROM OLD.scanned_at   THEN RAISE EXCEPTION 'scanned_at is immutable for tenants'; END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.mail_item_operator_fields_unchanged(_id uuid, _status text, _operator_id uuid, _mail_type text, _sender_name text, _photo_url text, _scan_url text, _tracking_number text, _stamp_number integer, _porto_option text, _is_registered boolean, _received_at timestamp with time zone, _scanned_at timestamp with time zone, _tenant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.mail_items m
    WHERE m.id = _id
      AND m.tenant_id     IS NOT DISTINCT FROM _tenant_id
      -- The exact allowed transitions are enforced by enforce_tenant_mail_item_immutability.
      AND (m.status::text IS NOT DISTINCT FROM _status
        OR (m.status IN ('ny','ulaest','laest') AND _status IN ('laest','afventer_handling')))
      AND m.operator_id   IS NOT DISTINCT FROM _operator_id
      AND m.mail_type::text IS NOT DISTINCT FROM _mail_type
      AND m.sender_name   IS NOT DISTINCT FROM _sender_name
      AND m.photo_url     IS NOT DISTINCT FROM _photo_url
      AND m.scan_url      IS NOT DISTINCT FROM _scan_url
      AND m.tracking_number IS NOT DISTINCT FROM _tracking_number
      AND m.stamp_number  IS NOT DISTINCT FROM _stamp_number
      AND m.porto_option  IS NOT DISTINCT FROM _porto_option
      AND m.is_registered IS NOT DISTINCT FROM _is_registered
      AND m.received_at   IS NOT DISTINCT FROM _received_at
      AND m.scanned_at    IS NOT DISTINCT FROM _scanned_at
  )
$function$;