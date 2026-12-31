CREATE OR REPLACE FUNCTION public.enforce_tenant_mail_item_immutability()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _cancel_requested boolean;
  _cancel_allowed boolean;
BEGIN
  IF public.is_operator() OR current_setting('app.restore_archive', true) = 'on' THEN
    RETURN NEW;
  END IF;

  _cancel_requested := NEW.chosen_action IS NULL
    AND OLD.chosen_action IS NOT NULL
    AND NEW.chosen_action IS DISTINCT FROM OLD.chosen_action;
  _cancel_allowed := COALESCE(
    OLD.status IN ('ny','afventer_handling','ulaest','laest')
    AND NEW.status = 'ny'
    AND OLD.chosen_action IS NOT NULL
    AND NEW.chosen_action IS NULL
    AND OLD.chosen_action NOT IN ('destruer','destrueret','afhentet')
    AND OLD.scan_url IS NULL
    AND NEW.pickup_date IS NULL,
    false
  );

  -- A destruction order is irreversible for tenants, including changing it to another action.
  IF OLD.chosen_action = 'destruer'
     AND OLD.status <> 'arkiveret'
     AND NEW.chosen_action IS DISTINCT FROM OLD.chosen_action THEN
    RAISE EXCEPTION 'En bestilt destruktion kan ikke annulleres eller ændres.';
  END IF;

  IF _cancel_requested AND NOT _cancel_allowed THEN
    RAISE EXCEPTION 'Handlingen kan kun annulleres, før forsendelsen er behandlet.';
  END IF;

  IF NEW.tenant_id    IS DISTINCT FROM OLD.tenant_id    THEN RAISE EXCEPTION 'tenant_id is immutable for tenants'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
    (OLD.status IN ('ny','ulaest') AND NEW.status = 'laest' AND OLD.scan_url IS NOT NULL
      AND NEW.chosen_action IS NOT DISTINCT FROM OLD.chosen_action)
    OR (OLD.status IN ('ny','ulaest','laest') AND NEW.status = 'afventer_handling'
      AND NEW.chosen_action IS NOT NULL AND NEW.chosen_action IS DISTINCT FROM OLD.chosen_action)
    OR _cancel_allowed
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
        OR (m.status IN ('ny','ulaest','laest') AND _status IN ('laest','afventer_handling'))
        OR (m.status IN ('ny','afventer_handling','ulaest','laest')
          AND _status = 'ny'
          AND m.chosen_action IS NOT NULL
          AND m.chosen_action NOT IN ('destruer','destrueret','afhentet')
          AND m.scan_url IS NULL))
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