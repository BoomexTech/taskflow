"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/auth/types";
import { TASK_SELECT_COLUMNS } from "@/lib/tasks/queries";
import {
  toTaskRecord,
  type TaskPriority,
  type TaskRecord,
  type TaskStatus,
} from "@/lib/tasks/types";
import { getFieldErrors } from "@/lib/validation/auth";
import {
  createTaskSchema,
  deleteTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from "@/lib/validation/tasks";

function readFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function isForeignKeyViolation(error: { code?: string } | null): boolean {
  return error?.code === "23503";
}

export async function createTask(
  _prevState: ActionResult<TaskRecord> | null,
  formData: FormData
): Promise<ActionResult<TaskRecord>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Please sign in to create a task.",
    };
  }

  const rawStatus = readFormString(formData, "status").trim();
  const rawPriority = readFormString(formData, "priority").trim();

  const rawInput: {
    title: string;
    description?: string;
    status?: string;
    priority?: string;
    listId?: string;
    dueDate?: string;
  } = {
    title: readFormString(formData, "title"),
  };

  if (formData.has("description")) {
    rawInput.description = readFormString(formData, "description");
  }
  if (rawStatus !== "") {
    rawInput.status = rawStatus;
  }
  if (rawPriority !== "") {
    rawInput.priority = rawPriority;
  }
  if (formData.has("listId")) {
    rawInput.listId = readFormString(formData, "listId");
  }
  if (formData.has("dueDate")) {
    rawInput.dueDate = readFormString(formData, "dueDate");
  }

  const parsed = createTaskSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      status: parsed.data.status,
      priority: parsed.data.priority,
      list_id: parsed.data.listId ?? null,
      due_date: parsed.data.dueDate ?? null,
    })
    .select(TASK_SELECT_COLUMNS)
    .single();

  if (isForeignKeyViolation(error)) {
    return {
      ok: false,
      message: "Selected list was not found.",
      fieldErrors: {
        listId: ["Choose a valid list."],
      },
    };
  }

  if (error || !data) {
    return {
      ok: false,
      message: "Could not create the task. Please try again.",
    };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    message: "Task created.",
    data: toTaskRecord(data),
  };
}

export async function updateTask(
  _prevState: ActionResult<TaskRecord> | null,
  formData: FormData
): Promise<ActionResult<TaskRecord>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Please sign in to update a task.",
    };
  }

  const rawInput: {
    id: string;
    title?: string;
    description?: string;
    status?: string;
    priority?: string;
    listId?: string;
    dueDate?: string;
  } = {
    id: readFormString(formData, "id"),
  };

  if (formData.has("title")) {
    rawInput.title = readFormString(formData, "title");
  }
  if (formData.has("description")) {
    rawInput.description = readFormString(formData, "description");
  }
  if (formData.has("status")) {
    rawInput.status = readFormString(formData, "status");
  }
  if (formData.has("priority")) {
    rawInput.priority = readFormString(formData, "priority");
  }
  if (formData.has("listId")) {
    rawInput.listId = readFormString(formData, "listId");
  }
  if (formData.has("dueDate")) {
    rawInput.dueDate = readFormString(formData, "dueDate");
  }

  const parsed = updateTaskSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const updates: {
    title?: string;
    description?: string | null;
    status?: TaskStatus;
    priority?: TaskPriority;
    list_id?: string | null;
    due_date?: string | null;
  } = {};

  if (parsed.data.title !== undefined) {
    updates.title = parsed.data.title;
  }
  if (parsed.data.description !== undefined) {
    updates.description = parsed.data.description;
  }
  if (parsed.data.status !== undefined) {
    updates.status = parsed.data.status;
  }
  if (parsed.data.priority !== undefined) {
    updates.priority = parsed.data.priority;
  }
  if (parsed.data.listId !== undefined) {
    updates.list_id = parsed.data.listId;
  }
  if (parsed.data.dueDate !== undefined) {
    updates.due_date = parsed.data.dueDate;
  }

  if (Object.keys(updates).length === 0) {
    return {
      ok: false,
      message: "No task changes were provided.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update(updates)
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select(TASK_SELECT_COLUMNS)
    .maybeSingle();

  if (isForeignKeyViolation(error)) {
    return {
      ok: false,
      message: "Selected list was not found.",
      fieldErrors: {
        listId: ["Choose a valid list."],
      },
    };
  }

  if (error) {
    return {
      ok: false,
      message: "Could not update the task. Please try again.",
    };
  }

  if (!data) {
    return {
      ok: false,
      message: "Task not found.",
    };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    message: "Task updated.",
    data: toTaskRecord(data),
  };
}

export async function updateTaskStatus(
  _prevState: ActionResult<TaskRecord> | null,
  formData: FormData
): Promise<ActionResult<TaskRecord>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Please sign in to update a task.",
    };
  }

  const parsed = updateTaskStatusSchema.safeParse({
    id: readFormString(formData, "id"),
    status: readFormString(formData, "status"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select(TASK_SELECT_COLUMNS)
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      message: "Could not update the task status. Please try again.",
    };
  }

  if (!data) {
    return {
      ok: false,
      message: "Task not found.",
    };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    message: "Task status updated.",
    data: toTaskRecord(data),
  };
}

export async function deleteTask(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Please sign in to delete a task.",
    };
  }

  const parsed = deleteTaskSchema.safeParse({
    id: readFormString(formData, "id"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Invalid task ID.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      message: "Could not delete the task. Please try again.",
    };
  }

  if (!data) {
    return {
      ok: false,
      message: "Task not found.",
    };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    message: "Task deleted.",
    data: { id: String(data.id) },
  };
}