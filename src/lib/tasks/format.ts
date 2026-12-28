import type { TaskPriority, TaskStatus } from "@/lib/tasks/types";
import {
  DEFAULT_PAGE_SIZE,
  type TaskQueryParams,
} from "@/lib/validation/task-queries";

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const DAY_MS = 86_400_000;

export function safeHexColor(value: string, fallback = "#6366f1"): string {
  return HEX_COLOR_REGEX.test(value) ? value : fallback;
}

export const STATUS_OPTIONS: readonly {
  value: TaskStatus;
  label: string;
}[] = [
  { value: "todo", label: "To do" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
];

export const PRIORITY_OPTIONS: readonly {
  value: TaskPriority;
  label: string;
}[] = [
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

export const STATUS_META: Record<
  TaskStatus,
  { label: string; badgeClass: string }
> = {
  todo: {
    label: "To do",
    badgeClass:
      "border-border bg-surface-muted text-foreground-secondary",
  },
  in_progress: {
    label: "In progress",
    badgeClass:
      "border-primary/25 bg-primary-soft text-primary-soft-foreground",
  },
  completed: {
    label: "Completed",
    badgeClass: "border-success/25 bg-success-soft text-success",
  },
};

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; badgeClass: string; dotClass: string }
> = {
  high: {
    label: "High",
    badgeClass: "border-danger/25 bg-danger-soft text-danger",
    dotClass: "bg-danger",
  },
  medium: {
    label: "Medium",
    badgeClass: "border-warning/25 bg-warning-soft text-warning",
    dotClass: "bg-warning",
  },
  low: {
    label: "Low",
    badgeClass: "border-border bg-surface-muted text-foreground-muted",
    dotClass: "bg-foreground-muted",
  },
};

const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const fullDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export interface DueDisplay {
  label: string;
  isOverdue: boolean;
  isToday: boolean;
}

/**
 * Formats a stored UTC ISO due date relative to the server's UTC todayKey
 * so SSR and client rendering match with zero hydration drift.
 */
export function formatDueDate(
  dueDateIso: string | null,
  todayKey: string,
  isCompleted: boolean
): DueDisplay | null {
  if (!dueDateIso) {
    return null;
  }

  const dateKey = dueDateIso.slice(0, 10);
  const dueMs = Date.parse(`${dateKey}T00:00:00.000Z`);
  if (!Number.isFinite(dueMs)) {
    return null;
  }

  const todayMs = Date.parse(`${todayKey}T00:00:00.000Z`);
  const tomorrowKey = new Date(todayMs + DAY_MS).toISOString().slice(0, 10);
  const isOverdue = !isCompleted && dateKey < todayKey;
  const isToday = dateKey === todayKey;

  if (isToday) {
    return { label: "Today", isOverdue: false, isToday: true };
  }

  if (dateKey === tomorrowKey) {
    return { label: "Tomorrow", isOverdue: false, isToday: false };
  }

  const sameYear = dateKey.slice(0, 4) === todayKey.slice(0, 4);
  const formatted = sameYear
    ? shortDateFormatter.format(new Date(dueMs))
    : fullDateFormatter.format(new Date(dueMs));

  return {
    label: isOverdue ? `Overdue · ${formatted}` : formatted,
    isOverdue,
    isToday: false,
  };
}

export function hasActiveFilters(filters: TaskQueryParams): boolean {
  return (
    filters.search !== "" ||
    filters.status !== "all" ||
    filters.priority !== "all" ||
    filters.listId !== "all" ||
    filters.due !== "all"
  );
}

export function buildDashboardHref(
  current: TaskQueryParams,
  patch: Partial<TaskQueryParams> = {}
): string {
  const next: TaskQueryParams = { ...current, ...patch };
  const params = new URLSearchParams();

  if (next.search !== "") params.set("search", next.search);
  if (next.status !== "all") params.set("status", next.status);
  if (next.priority !== "all") params.set("priority", next.priority);
  if (next.listId !== "all") params.set("listId", next.listId);
  if (next.due !== "all") params.set("due", next.due);
  if (next.sortBy !== "created_at") params.set("sortBy", next.sortBy);
  if (next.sortDir !== "desc") params.set("sortDir", next.sortDir);
  if (next.page > 1) params.set("page", String(next.page));
  if (next.pageSize !== DEFAULT_PAGE_SIZE) {
    params.set("pageSize", String(next.pageSize));
  }

  const query = params.toString();
  return query ? `/dashboard?${query}` : "/dashboard";
}