export type TaskStatus = "todo" | "in_progress" | "completed";
export type TaskPriority = "low" | "medium" | "high";

export interface TaskRecord {
  id: string;
  user_id: string;
  list_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskRowInput {
  id: unknown;
  user_id: unknown;
  list_id: unknown;
  title: unknown;
  description: unknown;
  status: unknown;
  priority: unknown;
  due_date: unknown;
  completed_at: unknown;
  created_at: unknown;
  updated_at: unknown;
}

const TASK_STATUS_VALUES = new Set<string>(["todo", "in_progress", "completed"]);
const TASK_PRIORITY_VALUES = new Set<string>(["low", "medium", "high"]);

function toTaskStatus(value: unknown): TaskStatus {
  const str = String(value);
  return TASK_STATUS_VALUES.has(str) ? (str as TaskStatus) : "todo";
}

function toTaskPriority(value: unknown): TaskPriority {
  const str = String(value);
  return TASK_PRIORITY_VALUES.has(str) ? (str as TaskPriority) : "medium";
}

export function toTaskRecord(row: TaskRowInput): TaskRecord {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    list_id: typeof row.list_id === "string" ? row.list_id : null,
    title: String(row.title),
    description: typeof row.description === "string" ? row.description : null,
    status: toTaskStatus(row.status),
    priority: toTaskPriority(row.priority),
    due_date: typeof row.due_date === "string" ? row.due_date : null,
    completed_at: typeof row.completed_at === "string" ? row.completed_at : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}