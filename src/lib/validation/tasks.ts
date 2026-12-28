import { z } from "zod";
import { listIdSchema } from "@/lib/validation/lists";

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATETIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):(\d{2}))$/;

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function normalizeDueDate(raw: string): string | null | undefined {
  if (raw === "") {
    return null;
  }

  const dateOnly = DATE_ONLY_REGEX.exec(raw);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    if (!isValidCalendarDate(year, month, day)) {
      return undefined;
    }
    return `${dateOnly[1]}-${dateOnly[2]}-${dateOnly[3]}T00:00:00.000Z`;
  }

  const dateTime = ISO_DATETIME_REGEX.exec(raw);
  if (!dateTime) {
    return undefined;
  }

  const year = Number(dateTime[1]);
  const month = Number(dateTime[2]);
  const day = Number(dateTime[3]);
  const hour = Number(dateTime[4]);
  const minute = Number(dateTime[5]);
  const second = dateTime[6] ? Number(dateTime[6]) : 0;

  if (
    !isValidCalendarDate(year, month, day) ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    return undefined;
  }

  if (dateTime[8] !== "Z") {
    const offsetHour = Number(dateTime[10]);
    const offsetMinute = Number(dateTime[11]);
    if (offsetHour > 23 || offsetMinute > 59) {
      return undefined;
    }
  }

  const timestamp = Date.parse(raw);
  if (!Number.isFinite(timestamp)) {
    return undefined;
  }

  return new Date(timestamp).toISOString();
}

export const taskIdSchema = z.uuid("Invalid task ID.");

export const taskStatusSchema = z.enum(["todo", "in_progress", "completed"]);

export const taskPrioritySchema = z.enum(["low", "medium", "high"]);

export const taskTitleSchema = z
  .string()
  .trim()
  .min(1, "Task title is required.")
  .max(200, "Task title must be 200 characters or fewer.")
  .refine(
    (value) => !/[\u0000-\u001F\u007F]/.test(value),
    "Task title contains invalid characters."
  );

export const optionalTaskDescriptionSchema = z
  .string()
  .trim()
  .max(4000, "Description must be 4,000 characters or fewer.")
  .refine(
    (value) => !value.includes("\u0000"),
    "Description contains invalid characters."
  )
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .optional();

export const optionalTaskListIdSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || listIdSchema.safeParse(value).success,
    "Invalid list ID."
  )
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .optional();

export const optionalTaskDueDateSchema = z
  .string()
  .trim()
  .max(64, "Due date is too long.")
  .refine(
    (value) => normalizeDueDate(value) !== undefined,
    "Due date must be a valid YYYY-MM-DD date or ISO 8601 date-time with timezone."
  )
  .transform((value) => normalizeDueDate(value) ?? null)
  .nullable()
  .optional();

export const createTaskSchema = z.object({
  title: taskTitleSchema,
  description: optionalTaskDescriptionSchema,
  status: taskStatusSchema.default("todo"),
  priority: taskPrioritySchema.default("medium"),
  listId: optionalTaskListIdSchema,
  dueDate: optionalTaskDueDateSchema,
});

export const updateTaskSchema = z
  .object({
    id: taskIdSchema,
    title: taskTitleSchema.optional(),
    description: optionalTaskDescriptionSchema,
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    listId: optionalTaskListIdSchema,
    dueDate: optionalTaskDueDateSchema,
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.status !== undefined ||
      data.priority !== undefined ||
      data.listId !== undefined ||
      data.dueDate !== undefined,
    {
      message: "Provide at least one field to update.",
    }
  );

export const updateTaskStatusSchema = z.object({
  id: taskIdSchema,
  status: taskStatusSchema,
});

export const deleteTaskSchema = z.object({
  id: taskIdSchema,
});