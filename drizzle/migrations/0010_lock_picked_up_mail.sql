CREATE OR REPLACE FUNCTION public.guard_picked_up_mail_item()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.chosen_action IS DISTINCT FROM OLD.chosen_action
     OR (NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'arkiveret') THEN
    RAISE EXCEPTION 'Forsendelsen er afhentet og kan kun arkiveres.';
  END IF;
  -- updated_at is displayed as the pickup time, so later edits must not move it.
  NEW.updated_at := OLD.updated_at;
  RETURN NEW;
END $function$;

-- Named zz_ so it runs after every other BEFORE UPDATE trigger and sees the final row.
CREATE TRIGGER zz_guard_picked_up_mail_item
BEFORE UPDATE ON public.mail_items
FOR EACH ROW WHEN (OLD.chosen_action = 'afhentet')
EXECUTE FUNCTION public.guard_picked_up_mail_item();