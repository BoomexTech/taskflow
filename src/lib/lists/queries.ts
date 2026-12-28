import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  toListRecord,
  type ListRecord,
  type ListWithCounts,
} from "@/lib/lists/types";
import { listIdSchema } from "@/lib/validation/lists";

export const LIST_SELECT_COLUMNS =
  "id, user_id, name, description, color, icon, created_at, updated_at" as const;

const TASK_COUNT_BATCH_SIZE = 1000;
const MAX_TASK_COUNT_ROWS = 10_000;

/**
 * Returns all lists owned by the signed-in user, sorted alphabetically.
 */
export async function getLists(): Promise<ListRecord[]> {
  const user = await getCurrentUser();
  if (!user) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .select(LIST_SELECT_COLUMNS)
    .eq("user_id", user.id)
    .order("name", { ascending: true })
    .order("id", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data.map(toListRecord);
}

/**
 * Returns a single list owned by the signed-in user, or null if invalid/missing.
 */
export async function getListById(listId: string): Promise<ListRecord | null> {
  const parsedId = listIdSchema.safeParse(listId);
  if (!parsedId.success) {
    return null;
  }

  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .select(LIST_SELECT_COLUMNS)
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return toListRecord(data);
}

/**
 * Returns all lists owned by the signed-in user along with total/open/completed task counts.
 * Caps task scanning at 10,000 assigned tasks for safety.
 */
export async function getListsWithCounts(): Promise<ListWithCounts[]> {
  const user = await getCurrentUser();
  if (!user) {
    return [];
  }

  const supabase = await createClient();
  const [listsResult, firstTasksResult] = await Promise.all([
    supabase
      .from("lists")
      .select(LIST_SELECT_COLUMNS)
      .eq("user_id", user.id)
      .order("name", { ascending: true })
      .order("id", { ascending: true }),
    supabase
      .from("tasks")
      .select("list_id, status", { count: "exact" })
      .eq("user_id", user.id)
      .not("list_id", "is", null)
      .order("id", { ascending: true })
      .range(0, TASK_COUNT_BATCH_SIZE - 1),
  ]);

  if (listsResult.error || firstTasksResult.error || !listsResult.data) {
    return [];
  }

  const counts = new Map<
    string,
    { taskCount: number; openTaskCount: number; completedTaskCount: number }
  >();

  const tallyRows = (rows: { list_id: unknown; status: unknown }[]) => {
    for (const row of rows) {
      if (typeof row.list_id !== "string") {
        continue;
      }
      const entry = counts.get(row.list_id) ?? {
        taskCount: 0,
        openTaskCount: 0,
        completedTaskCount: 0,
      };
      entry.taskCount += 1;
      if (row.status === "completed") {
        entry.completedTaskCount += 1;
      } else {
        entry.openTaskCount += 1;
      }
      counts.set(row.list_id, entry);
    }
  };

  const firstRows = firstTasksResult.data ?? [];
  tallyRows(firstRows);

  const totalAvailable =
    typeof firstTasksResult.count === "number" ? firstTasksResult.count : null;

  if (
    firstRows.length === TASK_COUNT_BATCH_SIZE &&
    (totalAvailable === null || totalAvailable > TASK_COUNT_BATCH_SIZE)
  ) {
    for (
      let offset = TASK_COUNT_BATCH_SIZE;
      offset < MAX_TASK_COUNT_ROWS;
      offset += TASK_COUNT_BATCH_SIZE
    ) {
      const to =
        Math.min(offset + TASK_COUNT_BATCH_SIZE, MAX_TASK_COUNT_ROWS) - 1;
      const { data, error } = await supabase
        .from("tasks")
        .select("list_id, status")
        .eq("user_id", user.id)
        .not("list_id", "is", null)
        .order("id", { ascending: true })
        .range(offset, to);

      if (error || !data) {
        return [];
      }

      tallyRows(data);

      if (data.length < to - offset + 1) {
        break;
      }
    }
  }

  return listsResult.data.map((row) => {
    const list = toListRecord(row);
    const entry = counts.get(list.id) ?? {
      taskCount: 0,
      openTaskCount: 0,
      completedTaskCount: 0,
    };
    return {
      ...list,
      ...entry,
    };
  });
}