import { z } from "zod";
import { listIdSchema } from "@/lib/validation/lists";
import { taskPrioritySchema, taskStatusSchema } from "@/lib/validation/tasks";

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 50;

export const taskStatusFilterSchema = z.union([
  z.literal("all"),
  taskStatusSchema,
]);

export const taskPriorityFilterSchema = z.union([
  z.literal("all"),
  taskPrioritySchema,
]);

export const taskListFilterSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "all" ||
      value === "unassigned" ||
      listIdSchema.safeParse(value).success,
    "Invalid list filter."
  );

export const taskDueFilterSchema = z.enum([
  "all",
  "overdue",
  "today",
  "upcoming",
  "no_due_date",
]);

// Priority uses text values ('high', 'low', 'medium'), so sorting is limited to columns with natural DB order
export const taskSortBySchema = z.enum([
  "created_at",
  "updated_at",
  "due_date",
  "title",
]);

export const taskSortDirSchema = z.enum(["asc", "desc"]);

export const taskQuerySchema = z.object({
  search: z.string().trim().max(100).catch(""),
  status: taskStatusFilterSchema.catch("all"),
  priority: taskPriorityFilterSchema.catch("all"),
  listId: taskListFilterSchema.catch("all"),
  due: taskDueFilterSchema.catch("all"),
  sortBy: taskSortBySchema.catch("created_at"),
  sortDir: taskSortDirSchema.catch("desc"),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .catch(DEFAULT_PAGE_SIZE),
});

export type TaskQueryParams = z.infer<typeof taskQuerySchema>;

function firstString(value: string | string[] | undefined): string | undefined {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }
  return undefined;
}

export function parseTaskQueryParams(
  raw: Record<string, string | string[] | undefined> = {}
): TaskQueryParams {
  return taskQuerySchema.parse({
    search: firstString(raw.search),
    status: firstString(raw.status),
    priority: firstString(raw.priority),
    listId: firstString(raw.listId),
    due: firstString(raw.due),
    sortBy: firstString(raw.sortBy),
    sortDir: firstString(raw.sortDir),
    page: firstString(raw.page),
    pageSize: firstString(raw.pageSize),
  });
}