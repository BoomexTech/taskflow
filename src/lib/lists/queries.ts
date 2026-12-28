import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import { toListRecord, type ListRecord } from "@/lib/lists/types";
import { listIdSchema } from "@/lib/validation/lists";

/**
 * Returns all lists owned by the signed-in user in deterministic order.
 */
export async function getLists(): Promise<ListRecord[]> {
  const user = await getCurrentUser();
  if (!user) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .select("id, user_id, name, color, icon, created_at, updated_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data.map(toListRecord);
}

/**
 * Returns a single list owned by the signed-in user, or null if invalid/missing.
 */
export async function getListById(listId: string): Promise<ListRecord | null> {
  const parsedId = listIdSchema.safeParse(listId);
  if (!parsedId.success) {
    return null;
  }

  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .select("id, user_id, name, color, icon, created_at, updated_at")
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return toListRecord(data);
}