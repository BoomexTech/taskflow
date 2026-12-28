import type { TaskPriority } from "@/lib/tasks/types";
import type { AnalyticsRange } from "@/lib/validation/analytics";

export interface DailyTrendPoint {
  date: string;
  created: number;
  completed: number;
}

export interface PriorityBreakdownItem {
  priority: TaskPriority;
  total: number;
  open: number;
  completed: number;
}

export interface ListBreakdownItem {
  listId: string | null;
  name: string;
  color: string;
  total: number;
  open: number;
  completed: number;
  completionRate: number;
}

export interface StatusBreakdown {
  todo: number;
  inProgress: number;
  completed: number;
}

export interface AnalyticsSummary {
  range: AnalyticsRange;
  days: number;
  totalTasks: number;
  completedTasks: number;
  openTasks: number;
  overdueTasks: number;
  completionRate: number;
  createdInRange: number;
  completedInRange: number;
  avgCompletionHours: number | null;
  currentStreakDays: number;
  longestStreakDays: number;
  statusBreakdown: StatusBreakdown;
  priorityBreakdown: PriorityBreakdownItem[];
  listBreakdown: ListBreakdownItem[];
  dailyTrend: DailyTrendPoint[];
  truncated: boolean;
}