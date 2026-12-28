import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import { toTaskRecord, type TaskRecord } from "@/lib/tasks/types";
import { taskIdSchema } from "@/lib/validation/tasks";

export const TASK_SELECT_COLUMNS =
  "id, user_id, list_id, title, description, status, priority, due_date, completed_at, created_at, updated_at" as const;

/**
 * Returns all tasks owned by the signed-in user, newest first.
 */
export async function getTasks(): Promise<TaskRecord[]> {
  const user = await getCurrentUser();
  if (!user) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_SELECT_COLUMNS)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data.map(toTaskRecord);
}

/**
 * Returns a single task owned by the signed-in user, or null if invalid/missing.
 */
export async function getTaskById(taskId: string): Promise<TaskRecord | null> {
  const parsedId = taskIdSchema.safeParse(taskId);
  if (!parsedId.success) {
    return null;
  }

  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_SELECT_COLUMNS)
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return toTaskRecord(data);
}