import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import { TASK_SELECT_COLUMNS } from "@/lib/tasks/queries";
import { toTaskRecord } from "@/lib/tasks/types";
import { parseTaskQueryParams } from "@/lib/validation/task-queries";
import type {
  DashboardStats,
  PaginatedTasksResult,
} from "@/lib/dashboard/types";

function getUtcDayBounds(now: Date = new Date()): {
  startOfToday: string;
  startOfTomorrow: string;
} {
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const next = new Date(start.getTime() + 86_400_000);
  return {
    startOfToday: start.toISOString(),
    startOfTomorrow: next.toISOString(),
  };
}

/**
 * Strips PostgREST filter syntax characters and escapes LIKE wildcards
 * so user search input cannot alter the `.or()` query structure.
 */
function sanitizeSearchTerm(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F,()"\\;*]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_");
}

function emptyPaginatedResult(
  rawInput: Record<string, string | string[] | undefined>
): PaginatedTasksResult {
  const appliedFilters = parseTaskQueryParams(rawInput);
  return {
    items: [],
    page: appliedFilters.page,
    pageSize: appliedFilters.pageSize,
    totalCount: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
    appliedFilters,
  };
}

/**
 * Computes owner-scoped dashboard counts using head-only exact count queries.
 * Returns null if unauthenticated or if any count query fails.
 */
export async function getDashboardStats(): Promise<DashboardStats | null> {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const supabase = await createClient();
  const { startOfToday, startOfTomorrow } = getUtcDayBounds();

  const results = await Promise.all([
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "todo"),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "in_progress"),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "completed"),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .neq("status", "completed")
      .lt("due_date", startOfToday),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("due_date", startOfToday)
      .lt("due_date", startOfTomorrow),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("priority", "high")
      .neq("status", "completed"),
    supabase
      .from("lists")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
  ]);

  if (results.some((result) => Boolean(result.error))) {
    return null;
  }

  const [
    totalRes,
    todoRes,
    inProgressRes,
    completedRes,
    overdueRes,
    dueTodayRes,
    highPriorityOpenRes,
    listsRes,
  ] = results;

  const total = totalRes.count ?? 0;
  const todo = todoRes.count ?? 0;
  const inProgress = inProgressRes.count ?? 0;
  const completed = completedRes.count ?? 0;

  return {
    total,
    todo,
    inProgress,
    open: todo + inProgress,
    completed,
    overdue: overdueRes.count ?? 0,
    dueToday: dueTodayRes.count ?? 0,
    highPriorityOpen: highPriorityOpenRes.count ?? 0,
    totalLists: listsRes.count ?? 0,
    completionRate: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

/**
 * Returns filtered, searched, sorted, and paginated tasks owned by the signed-in user.
 */
export async function getFilteredTasks(
  rawInput: Record<string, string | string[] | undefined> = {}
): Promise<PaginatedTasksResult> {
  const user = await getCurrentUser();
  if (!user) {
    return emptyPaginatedResult(rawInput);
  }

  const appliedFilters = parseTaskQueryParams(rawInput);
  const {
    search,
    status,
    priority,
    listId,
    due,
    sortBy,
    sortDir,
    page,
    pageSize,
  } = appliedFilters;

  const supabase = await createClient();
  let query = supabase
    .from("tasks")
    .select(TASK_SELECT_COLUMNS, { count: "exact" })
    .eq("user_id", user.id);

  if (status !== "all") {
    query = query.eq("status", status);
  }

  if (priority !== "all") {
    query = query.eq("priority", priority);
  }

  if (listId === "unassigned") {
    query = query.is("list_id", null);
  } else if (listId !== "all") {
    query = query.eq("list_id", listId);
  }

  if (due !== "all") {
    const { startOfToday, startOfTomorrow } = getUtcDayBounds();
    if (due === "overdue") {
      query = query.neq("status", "completed").lt("due_date", startOfToday);
    } else if (due === "today") {
      query = query
        .gte("due_date", startOfToday)
        .lt("due_date", startOfTomorrow);
    } else if (due === "upcoming") {
      query = query
        .neq("status", "completed")
        .gte("due_date", startOfTomorrow);
    } else if (due === "no_due_date") {
      query = query.is("due_date", null);
    }
  }

  const safeSearch = sanitizeSearchTerm(search);
  if (safeSearch.length > 0) {
    query = query.or(
      `title.ilike.%${safeSearch}%,description.ilike.%${safeSearch}%`
    );
  }

  const ascending = sortDir === "asc";
  if (sortBy === "due_date") {
    query = query.order("due_date", { ascending, nullsFirst: false });
  } else {
    query = query.order(sortBy, { ascending });
  }
  query = query.order("id", { ascending: true });

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await query.range(from, to);

  if (error) {
    return emptyPaginatedResult(rawInput);
  }

  const totalCount = count ?? 0;
  const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / pageSize);

  return {
    items: (data ?? []).map(toTaskRecord),
    page,
    pageSize,
    totalCount,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0,
    appliedFilters,
  };
}