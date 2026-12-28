"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/auth/types";
import { toListRecord, type ListRecord } from "@/lib/lists/types";
import { getFieldErrors } from "@/lib/validation/auth";
import {
  createListSchema,
  deleteListSchema,
  updateListSchema,
} from "@/lib/validation/lists";

const LIST_SELECT_COLUMNS =
  "id, user_id, name, description, color, icon, created_at, updated_at" as const;

function readFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

export async function createList(
  _prevState: ActionResult<ListRecord> | null,
  formData: FormData
): Promise<ActionResult<ListRecord>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Please sign in to create a list.",
    };
  }

  const rawColor = readFormString(formData, "color").trim();
  const rawInput: {
    name: string;
    description?: string;
    color?: string;
    icon?: string;
  } = {
    name: readFormString(formData, "name"),
  };

  if (formData.has("description")) {
    rawInput.description = readFormString(formData, "description");
  }
  if (rawColor !== "") {
    rawInput.color = rawColor;
  }
  if (formData.has("icon")) {
    rawInput.icon = readFormString(formData, "icon");
  }

  const parsed = createListSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      color: parsed.data.color,
      icon: parsed.data.icon ?? null,
    })
    .select(LIST_SELECT_COLUMNS)
    .single();

  if (isUniqueViolation(error)) {
    return {
      ok: false,
      message: "A list with that name already exists.",
      fieldErrors: {
        name: ["Choose a different list name."],
      },
    };
  }

  if (error || !data) {
    return {
      ok: false,
      message: "Could not create the list. Please try again.",
    };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    message: "List created.",
    data: toListRecord(data),
  };
}

export async function updateList(
  _prevState: ActionResult<ListRecord> | null,
  formData: FormData
): Promise<ActionResult<ListRecord>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Please sign in to update a list.",
    };
  }

  const rawInput: {
    id: string;
    name?: string;
    description?: string;
    color?: string;
    icon?: string;
  } = {
    id: readFormString(formData, "id"),
  };

  if (formData.has("name")) {
    rawInput.name = readFormString(formData, "name");
  }
  if (formData.has("description")) {
    rawInput.description = readFormString(formData, "description");
  }
  if (formData.has("color")) {
    rawInput.color = readFormString(formData, "color");
  }
  if (formData.has("icon")) {
    rawInput.icon = readFormString(formData, "icon");
  }

  const parsed = updateListSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const updates: {
    name?: string;
    description?: string | null;
    color?: string;
    icon?: string | null;
  } = {};

  if (parsed.data.name !== undefined) {
    updates.name = parsed.data.name;
  }
  if (parsed.data.description !== undefined) {
    updates.description = parsed.data.description;
  }
  if (parsed.data.color !== undefined) {
    updates.color = parsed.data.color;
  }
  if (parsed.data.icon !== undefined) {
    updates.icon = parsed.data.icon;
  }

  if (Object.keys(updates).length === 0) {
    return {
      ok: false,
      message: "No list changes were provided.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .update(updates)
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select(LIST_SELECT_COLUMNS)
    .maybeSingle();

  if (isUniqueViolation(error)) {
    return {
      ok: false,
      message: "A list with that name already exists.",
      fieldErrors: {
        name: ["Choose a different list name."],
      },
    };
  }

  if (error) {
    return {
      ok: false,
      message: "Could not update the list. Please try again.",
    };
  }

  if (!data) {
    return {
      ok: false,
      message: "List not found.",
    };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    message: "List updated.",
    data: toListRecord(data),
  };
}

export async function deleteList(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Please sign in to delete a list.",
    };
  }

  const parsed = deleteListSchema.safeParse({
    id: readFormString(formData, "id"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Invalid list ID.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .delete()
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      message: "Could not delete the list. Please try again.",
    };
  }

  if (!data) {
    return {
      ok: false,
      message: "List not found.",
    };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    message: "List deleted.",
    data: { id: String(data.id) },
  };
}