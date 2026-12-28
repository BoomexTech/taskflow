export interface ListRecord {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  color: string;
  icon: string | null;
  created_at: string;
  updated_at: string;
}

export interface ListRowInput {
  id: unknown;
  user_id: unknown;
  name: unknown;
  description: unknown;
  color: unknown;
  icon: unknown;
  created_at: unknown;
  updated_at: unknown;
}

export interface ListWithCounts extends ListRecord {
  taskCount: number;
  openTaskCount: number;
  completedTaskCount: number;
}

export function toListRecord(row: ListRowInput): ListRecord {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    name: String(row.name),
    description: typeof row.description === "string" ? row.description : null,
    color: String(row.color),
    icon: typeof row.icon === "string" ? row.icon : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}