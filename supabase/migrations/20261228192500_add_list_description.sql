-- Migration: Add optional description column to public.lists
-- Aligns backend schema with the My Lists card subtitles in the Figma design.

ALTER TABLE public.lists
  ADD COLUMN IF NOT EXISTS description text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'lists_description_check'
      AND conrelid = 'public.lists'::regclass
  ) THEN
    ALTER TABLE public.lists
      ADD CONSTRAINT lists_description_check
      CHECK (
        description IS NULL
        OR (char_length(btrim(description)) > 0 AND char_length(description) <= 200)
      );
  END IF;
END $$;

GRANT SELECT (description), INSERT (description), UPDATE (description) ON public.lists TO authenticated;
REVOKE ALL (description) ON public.lists FROM anon, PUBLIC;