-- TaskFlow Initial Schema Migration
-- Defines profiles, lists, tasks, integrity constraints, indexes,
-- hardened triggers, least-privilege grants, and strict RLS policies.

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Helper Trigger Functions (hardened with empty search_path)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_task_completion()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'completed' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.completed_at := now();
    ELSIF OLD.status IS DISTINCT FROM 'completed' THEN
      NEW.completed_at := now();
    ELSE
      NEW.completed_at := OLD.completed_at;
    END IF;
  ELSE
    NEW.completed_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_full_name text;
BEGIN
  v_full_name := NULLIF(left(btrim(NEW.raw_user_meta_data ->> 'full_name'), 120), '');

  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, v_full_name)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Prevent direct RPC calls to internal trigger functions
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_task_completion() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------

-- User profiles (1-to-1 with auth.users; email stays authoritative in auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name text CHECK (full_name IS NULL OR char_length(full_name) <= 120),
  avatar_url text CHECK (avatar_url IS NULL OR char_length(avatar_url) <= 500),
  theme_preference text NOT NULL DEFAULT 'system'
    CHECK (theme_preference IN ('system', 'light', 'dark')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Task lists / categories owned by a user
CREATE TABLE public.lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  color text NOT NULL DEFAULT '#6366f1' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  icon text CHECK (icon IS NULL OR char_length(icon) <= 40),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Required target for tasks' composite FK guaranteeing same-owner list links
  CONSTRAINT lists_id_user_id_key UNIQUE (id, user_id)
);

-- Personal tasks owned by a user
CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  list_id uuid,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  description text CHECK (description IS NULL OR char_length(description) <= 4000),
  status text NOT NULL DEFAULT 'todo'
    CHECK (status IN ('todo', 'in_progress', 'completed')),
  priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high')),
  due_date timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Database-level guarantee: a task can only reference a list owned by the same user
  CONSTRAINT tasks_list_owner_fkey
    FOREIGN KEY (list_id, user_id)
    REFERENCES public.lists (id, user_id)
    ON DELETE SET NULL (list_id),
  CONSTRAINT tasks_completed_at_consistency
    CHECK (
      (status = 'completed' AND completed_at IS NOT NULL)
      OR (status <> 'completed' AND completed_at IS NULL)
    )
);

-- ---------------------------------------------------------------------------
-- 3. Indexes (query speed + per-user uniqueness)
-- ---------------------------------------------------------------------------

CREATE UNIQUE INDEX lists_user_id_lower_name_idx
  ON public.lists (user_id, lower(btrim(name)));

CREATE INDEX lists_user_id_created_at_idx
  ON public.lists (user_id, created_at);

CREATE INDEX tasks_user_id_status_due_date_idx
  ON public.tasks (user_id, status, due_date);

CREATE INDEX tasks_user_id_list_id_idx
  ON public.tasks (user_id, list_id);

CREATE INDEX tasks_user_id_priority_idx
  ON public.tasks (user_id, priority);

CREATE INDEX tasks_user_id_created_at_idx
  ON public.tasks (user_id, created_at DESC);

CREATE INDEX tasks_user_id_completed_at_idx
  ON public.tasks (user_id, completed_at DESC)
  WHERE completed_at IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 4. Triggers
-- ---------------------------------------------------------------------------

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_lists_updated_at
  BEFORE UPDATE ON public.lists
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER manage_tasks_completed_at
  BEFORE INSERT OR UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_task_completion();

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 5. Least-Privilege Grants (manual grants because auto API grants are OFF)
-- ---------------------------------------------------------------------------

REVOKE ALL ON TABLE public.profiles, public.lists, public.tasks
  FROM PUBLIC, anon, authenticated;

-- Profiles are created/deleted via auth.users lifecycle; users edit safe fields only
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (full_name, avatar_url, theme_preference) ON TABLE public.profiles TO authenticated;

-- Users manage their own lists and tasks (filtered strictly by RLS below)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.lists TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.tasks TO authenticated;

-- ---------------------------------------------------------------------------
-- 6. Row Level Security (default-deny + strict owner isolation)
-- ---------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- Lists policies
CREATE POLICY "lists_select_own"
  ON public.lists FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "lists_insert_own"
  ON public.lists FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "lists_update_own"
  ON public.lists FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "lists_delete_own"
  ON public.lists FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Tasks policies
CREATE POLICY "tasks_select_own"
  ON public.tasks FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "tasks_insert_own"
  ON public.tasks FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "tasks_update_own"
  ON public.tasks FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "tasks_delete_own"
  ON public.tasks FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

COMMIT;