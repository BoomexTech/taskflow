import type { Metadata } from "next";
import { getCurrentProfile, requireUser } from "@/lib/auth/session";
import {
  getDashboardStats,
  getFilteredTasks,
} from "@/lib/dashboard/queries";
import { getListsWithCounts } from "@/lib/lists/queries";
import { DashboardView } from "@/components/tasks/dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard",
};

interface DashboardPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const user = await requireUser();
  const params = await searchParams;

  const [profile, stats, result, lists] = await Promise.all([
    getCurrentProfile(),
    getDashboardStats(),
    getFilteredTasks(params),
    getListsWithCounts(),
  ]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const greetingName =
    profile?.full_name?.trim().split(/\s+/)[0] ||
    user.email?.split("@")[0] ||
    "there";

  return (
    <DashboardView
      stats={stats}
      result={result}
      lists={lists}
      todayKey={todayKey}
      greetingName={greetingName}
    />
  );
}