import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { acceptListInvite } from '@/app/actions/list-sharing';

export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (!token) {
    redirect('/lists');
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/lists/accept?token=${token}`)}`);
  }

  const result = await acceptListInvite(token);

  if ('error' in result && result.error) {
    return (
      <main className="mx-auto max-w-md p-6">
        <h1 className="text-lg font-semibold">Invite could not be accepted</h1>
        <p className="mt-2 text-sm text-red-600">{result.error}</p>
      </main>
    );
  }

  redirect('/lists');
}