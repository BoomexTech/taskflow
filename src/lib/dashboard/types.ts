import type { TaskRecord } from "@/lib/tasks/types";
import type { TaskQueryParams } from "@/lib/validation/task-queries";

export interface DashboardStats {
  total: number;
  todo: number;
  inProgress: number;
  open: number;
  completed: number;
  overdue: number;
  dueToday: number;
  highPriorityOpen: number;
  totalLists: number;
  completionRate: number;
}

export interface PaginatedTasksResult {
  items: TaskRecord[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  appliedFilters: TaskQueryParams;
}