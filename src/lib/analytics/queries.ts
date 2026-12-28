import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import type { TaskPriority } from "@/lib/tasks/types";
import {
  ANALYTICS_RANGE_DAYS,
  parseAnalyticsQueryParams,
} from "@/lib/validation/analytics";
import type {
  AnalyticsSummary,
  DailyTrendPoint,
  ListBreakdownItem,
  PriorityBreakdownItem,
  ProductivityInsight,
} from "@/lib/analytics/types";

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const BATCH_SIZE = 1000;
const MAX_ANALYTICS_TASKS = 5000;
const UNASSIGNED_COLOR = "#64748b";
const PRIORITY_ORDER: readonly TaskPriority[] = ["high", "medium", "low"];
const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

interface AnalyticsTaskRow {
  list_id: unknown;
  status: unknown;
  priority: unknown;
  due_date: unknown;
  created_at: unknown;
  completed_at: unknown;
}

interface ListBucket {
  listId: string | null;
  name: string;
  color: string;
  total: number;
  open: number;
  completed: number;
}

function getUtcDayStartMs(now: Date = new Date()): number {
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

function toUtcDateKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function toTimestampMs(value: unknown): number | null {
  if (typeof value !== "string") {
    return null;
  }
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function computeDeltaPct(current: number, previous: number): number | null {
  if (previous === 0) {
    return null;
  }
  return Math.round(((current - previous) / previous) * 100);
}

function buildProductivityInsight(
  weekdayCompleted: number,
  weekendCompleted: number,
  dayOfWeekCounts: number[]
): ProductivityInsight {
  const sampleSize = weekdayCompleted + weekendCompleted;
  if (sampleSize === 0) {
    return {
      pattern: "insufficient_data",
      sampleSize: 0,
      weekdayCompleted: 0,
      weekendCompleted: 0,
      weekdaySharePct: 0,
      weekendSharePct: 0,
      peakDayOfWeek: null,
      peakDayCount: 0,
      summary: "No completed tasks in this range yet.",
      suggestion:
        "Complete a few tasks to unlock weekday vs weekend productivity insights.",
    };
  }

  const weekdaySharePct = Math.round((weekdayCompleted / sampleSize) * 100);
  const weekendSharePct = 100 - weekdaySharePct;

  let peakDayIndex = 0;
  let peakDayCount = 0;
  for (let i = 0; i < DAY_NAMES.length; i += 1) {
    const count = dayOfWeekCounts[i] ?? 0;
    if (count > peakDayCount) {
      peakDayCount = count;
      peakDayIndex = i;
    }
  }
  const peakDayOfWeek = DAY_NAMES[peakDayIndex] ?? null;

  if (weekdayCompleted > weekendCompleted) {
    return {
      pattern: "weekday",
      sampleSize,
      weekdayCompleted,
      weekendCompleted,
      weekdaySharePct,
      weekendSharePct,
      peakDayOfWeek,
      peakDayCount,
      summary: `You complete most tasks on weekdays (${weekdaySharePct}% of completed tasks).`,
      suggestion:
        "Try planning your top priorities the night before to keep your momentum.",
    };
  }

  if (weekendCompleted > weekdayCompleted) {
    return {
      pattern: "weekend",
      sampleSize,
      weekdayCompleted,
      weekendCompleted,
      weekdaySharePct,
      weekendSharePct,
      peakDayOfWeek,
      peakDayCount,
      summary: `You complete most tasks on weekends (${weekendSharePct}% of completed tasks).`,
      suggestion:
        "Keep lighter weekday check-ins so your weekend sessions stay focused.",
    };
  }

  return {
    pattern: "balanced",
    sampleSize,
    weekdayCompleted,
    weekendCompleted,
    weekdaySharePct,
    weekendSharePct,
    peakDayOfWeek,
    peakDayCount,
    summary: "Your completions are evenly split between weekdays and weekends.",
    suggestion:
      "Batch smaller tasks into short focus blocks to build a steady daily streak.",
  };
}

function computeStreaks(
  completedDayKeys: Set<string>,
  todayStartMs: number
): { currentStreakDays: number; longestStreakDays: number } {
  if (completedDayKeys.size === 0) {
    return { currentStreakDays: 0, longestStreakDays: 0 };
  }

  const sortedKeys = Array.from(completedDayKeys).sort();
  let longestStreakDays = 0;
  let run = 0;
  let prevMs: number | null = null;

  for (const key of sortedKeys) {
    const ms = Date.parse(`${key}T00:00:00.000Z`);
    if (prevMs !== null && ms - prevMs === DAY_MS) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreakDays) {
      longestStreakDays = run;
    }
    prevMs = ms;
  }

  const todayKey = toUtcDateKey(todayStartMs);
  const yesterdayKey = toUtcDateKey(todayStartMs - DAY_MS);
  let cursorMs: number | null = null;

  if (completedDayKeys.has(todayKey)) {
    cursorMs = todayStartMs;
  } else if (completedDayKeys.has(yesterdayKey)) {
    cursorMs = todayStartMs - DAY_MS;
  }

  let currentStreakDays = 0;
  while (cursorMs !== null && completedDayKeys.has(toUtcDateKey(cursorMs))) {
    currentStreakDays += 1;
    cursorMs -= DAY_MS;
  }

  return { currentStreakDays, longestStreakDays };
}

function toPercent(completed: number, total: number): number {
  return total === 0 ? 0 : Math.round((completed / total) * 100);
}

/**
 * Computes owner-scoped productivity analytics across the requested UTC day range,
 * including previous-period deltas and weekday/weekend completion insights.
 * Caps task scanning at 5,000 rows and sets `truncated: true` if exceeded.
 * Returns null if unauthenticated or if a Supabase query fails.
 */
export async function getAnalyticsSummary(
  rawInput: Record<string, string | string[] | undefined> = {}
): Promise<AnalyticsSummary | null> {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const { range } = parseAnalyticsQueryParams(rawInput);
  const days = ANALYTICS_RANGE_DAYS[range];
  const supabase = await createClient();

  const [listsResult, firstTasksResult] = await Promise.all([
    supabase
      .from("lists")
      .select("id, name, color")
      .eq("user_id", user.id)
      .order("name", { ascending: true }),
    supabase
      .from("tasks")
      .select("list_id, status, priority, due_date, created_at, completed_at", {
        count: "exact",
      })
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(0, BATCH_SIZE - 1),
  ]);

  if (listsResult.error || firstTasksResult.error) {
    return null;
  }

  const allTaskRows: AnalyticsTaskRow[] = [
    ...((firstTasksResult.data ?? []) as AnalyticsTaskRow[]),
  ];
  const totalRowsAvailable =
    typeof firstTasksResult.count === "number" ? firstTasksResult.count : null;

  if (
    allTaskRows.length === BATCH_SIZE &&
    (totalRowsAvailable === null || totalRowsAvailable > BATCH_SIZE)
  ) {
    for (
      let offset = BATCH_SIZE;
      offset < MAX_ANALYTICS_TASKS;
      offset += BATCH_SIZE
    ) {
      const to = Math.min(offset + BATCH_SIZE, MAX_ANALYTICS_TASKS) - 1;
      const { data, error } = await supabase
        .from("tasks")
        .select("list_id, status, priority, due_date, created_at, completed_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(offset, to);

      if (error) {
        return null;
      }

      const batch = (data ?? []) as AnalyticsTaskRow[];
      allTaskRows.push(...batch);

      if (batch.length < to - offset + 1) {
        break;
      }
    }
  }

  const todayStartMs = getUtcDayStartMs();
  const currentWindowStartMs = todayStartMs - (days - 1) * DAY_MS;
  const previousWindowStartMs = currentWindowStartMs - days * DAY_MS;
  const trendMap = new Map<string, DailyTrendPoint>();
  const dailyTrend: DailyTrendPoint[] = [];

  for (let i = days - 1; i >= 0; i -= 1) {
    const key = toUtcDateKey(todayStartMs - i * DAY_MS);
    const point: DailyTrendPoint = { date: key, created: 0, completed: 0 };
    trendMap.set(key, point);
    dailyTrend.push(point);
  }

  const priorityMap = new Map<TaskPriority, PriorityBreakdownItem>();
  for (const priority of PRIORITY_ORDER) {
    priorityMap.set(priority, { priority, total: 0, open: 0, completed: 0 });
  }

  const listBuckets = new Map<string, ListBucket>();
  for (const row of listsResult.data ?? []) {
    const id = String(row.id);
    listBuckets.set(id, {
      listId: id,
      name: String(row.name),
      color: String(row.color),
      total: 0,
      open: 0,
      completed: 0,
    });
  }

  const unassignedBucket: ListBucket = {
    listId: null,
    name: "Unassigned",
    color: UNASSIGNED_COLOR,
    total: 0,
    open: 0,
    completed: 0,
  };

  let todo = 0;
  let inProgress = 0;
  let completed = 0;
  let overdueTasks = 0;
  let createdInRange = 0;
  let completedInRange = 0;
  let previousCreatedInRange = 0;
  let previousCompletedInRange = 0;
  let weekdayCompleted = 0;
  let weekendCompleted = 0;
  const dayOfWeekCounts = Array.from({ length: 7 }, () => 0);
  let completionHoursSum = 0;
  let completionHoursCount = 0;
  const completedDayKeys = new Set<string>();

  for (const row of allTaskRows) {
    const status = String(row.status);
    const isCompleted = status === "completed";

    if (status === "todo") {
      todo += 1;
    } else if (status === "in_progress") {
      inProgress += 1;
    } else if (isCompleted) {
      completed += 1;
    }

    const dueMs = toTimestampMs(row.due_date);
    if (!isCompleted && dueMs !== null && dueMs < todayStartMs) {
      overdueTasks += 1;
    }

    const rawPriority = String(row.priority);
    const priorityKey: TaskPriority =
      rawPriority === "high" || rawPriority === "low" ? rawPriority : "medium";
    const priorityItem = priorityMap.get(priorityKey);
    if (priorityItem) {
      priorityItem.total += 1;
      if (isCompleted) {
        priorityItem.completed += 1;
      } else {
        priorityItem.open += 1;
      }
    }

    const listId = typeof row.list_id === "string" ? row.list_id : null;
    const targetBucket =
      (listId !== null ? listBuckets.get(listId) : undefined) ??
      unassignedBucket;
    targetBucket.total += 1;
    if (isCompleted) {
      targetBucket.completed += 1;
    } else {
      targetBucket.open += 1;
    }

    const createdMs = toTimestampMs(row.created_at);
    if (createdMs !== null) {
      const createdPoint = trendMap.get(toUtcDateKey(createdMs));
      if (createdPoint) {
        createdPoint.created += 1;
        createdInRange += 1;
      } else if (
        createdMs >= previousWindowStartMs &&
        createdMs < currentWindowStartMs
      ) {
        previousCreatedInRange += 1;
      }
    }

    const completedMs = toTimestampMs(row.completed_at);
    if (isCompleted && completedMs !== null) {
      const completedKey = toUtcDateKey(completedMs);
      completedDayKeys.add(completedKey);

      const completedPoint = trendMap.get(completedKey);
      if (completedPoint) {
        completedPoint.completed += 1;
        completedInRange += 1;

        const dow = new Date(completedMs).getUTCDay();
        dayOfWeekCounts[dow] = (dayOfWeekCounts[dow] ?? 0) + 1;
        if (dow === 0 || dow === 6) {
          weekendCompleted += 1;
        } else {
          weekdayCompleted += 1;
        }

        if (createdMs !== null && completedMs >= createdMs) {
          completionHoursSum += (completedMs - createdMs) / HOUR_MS;
          completionHoursCount += 1;
        }
      } else if (
        completedMs >= previousWindowStartMs &&
        completedMs < currentWindowStartMs
      ) {
        previousCompletedInRange += 1;
      }
    }
  }

  const allBuckets: ListBucket[] = Array.from(listBuckets.values());
  if (unassignedBucket.total > 0) {
    allBuckets.push(unassignedBucket);
  }

  const listBreakdown: ListBreakdownItem[] = allBuckets
    .map((bucket) => ({
      ...bucket,
      completionRate: toPercent(bucket.completed, bucket.total),
    }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

  const priorityBreakdown = PRIORITY_ORDER.map(
    (priority) => priorityMap.get(priority)!
  );

  const { currentStreakDays, longestStreakDays } = computeStreaks(
    completedDayKeys,
    todayStartMs
  );

  const totalTasks = allTaskRows.length;
  const openTasks = totalTasks - completed;
  const truncated =
    totalRowsAvailable !== null
      ? totalRowsAvailable > MAX_ANALYTICS_TASKS
      : allTaskRows.length >= MAX_ANALYTICS_TASKS;

  return {
    range,
    days,
    totalTasks,
    completedTasks: completed,
    openTasks,
    overdueTasks,
    completionRate: toPercent(completed, totalTasks),
    createdInRange,
    completedInRange,
    comparison: {
      previousCreatedInRange,
      previousCompletedInRange,
      createdDelta: createdInRange - previousCreatedInRange,
      completedDelta: completedInRange - previousCompletedInRange,
      createdDeltaPct: computeDeltaPct(createdInRange, previousCreatedInRange),
      completedDeltaPct: computeDeltaPct(
        completedInRange,
        previousCompletedInRange
      ),
    },
    insight: buildProductivityInsight(
      weekdayCompleted,
      weekendCompleted,
      dayOfWeekCounts
    ),
    avgCompletionHours:
      completionHoursCount === 0
        ? null
        : Math.round((completionHoursSum / completionHoursCount) * 10) / 10,
    currentStreakDays,
    longestStreakDays,
    statusBreakdown: { todo, inProgress, completed },
    priorityBreakdown,
    listBreakdown,
    dailyTrend,
    truncated,
  };
}