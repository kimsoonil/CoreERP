-- A source version is an invalidation token, not a count of business events.
-- Mark the same KST date once per changed header; keep both dates on relocation.
CREATE OR REPLACE FUNCTION coreerp.summary_header_dirty() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE old_date date; new_date date;
BEGIN
  IF TG_OP <> 'INSERT' THEN old_date := (OLD.created_at AT TIME ZONE 'Asia/Seoul')::date; END IF;
  IF TG_OP <> 'DELETE' THEN new_date := (NEW.created_at AT TIME ZONE 'Asia/Seoul')::date; END IF;
  PERFORM coreerp.mark_summary_date(old_date);
  IF new_date IS DISTINCT FROM old_date THEN PERFORM coreerp.mark_summary_date(new_date); END IF;
  RETURN NULL;
END $$;
