'use server';

import { randomBytes } from 'crypto';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export type ShareRole = 'editor' | 'viewer';

function getSiteUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
    'https://taskflowatf.vercel.app'
  );
}

export async function inviteToList(
  listId: string,
  invitedEmail: string,
  role: ShareRole
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  const normalizedEmail = invitedEmail.trim().toLowerCase();
  if (!normalizedEmail) {
    return { error: 'Email is required' };
  }

  // Verify caller owns the list (matches list_invites_owner_manage RLS)
  const { data: list, error: listError } = await supabase
    .from('lists')
    .select('id, user_id')
    .eq('id', listId)
    .single();

  if (listError || !list || list.user_id !== user.id) {
    return { error: 'Only the list owner can share this list' };
  }

  const token = randomBytes(24).toString('hex');

  const { data, error } = await supabase
    .from('list_invites')
    .insert({
      list_id: listId,
      invited_email: normalizedEmail,
      role,
      token,
    })
    .select('id, token, role, expires_at')
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/lists');
  return {
    invite: data,
    inviteUrl: `${getSiteUrl()}/lists/accept?token=${data.token}`,
  };
}

export async function acceptListInvite(token: string) {
  const supabase = await createClient();
  const { data: listId, error } = await supabase.rpc('accept_list_invite', {
    p_token: token,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/lists');
  return { listId };
}

export async function updateMemberRole(
  listId: string,
  memberUserId: string,
  role: ShareRole
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('list_members')
    .update({ role })
    .eq('list_id', listId)
    .eq('user_id', memberUserId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/lists');
  return { ok: true };
}

export async function removeListMember(listId: string, memberUserId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('list_members')
    .delete()
    .eq('list_id', listId)
    .eq('user_id', memberUserId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/lists');
  return { ok: true };
}