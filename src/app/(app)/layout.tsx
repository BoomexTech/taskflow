import { getCurrentProfile, requireUser } from "@/lib/auth/session";
import { getListsWithCounts } from "@/lib/lists/queries";
import { AppShell } from "@/components/app/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const [profile, lists] = await Promise.all([
    getCurrentProfile(),
    getListsWithCounts(),
  ]);

  const userEmail = user.email ?? "";
  const displayName =
    profile?.full_name?.trim() || userEmail.split("@")[0] || "Account";

  return (
    <AppShell userEmail={userEmail} displayName={displayName} lists={lists}>
      {children}
    </AppShell>
  );
}