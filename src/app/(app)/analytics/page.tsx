import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { getAnalyticsSummary } from "@/lib/analytics/queries";
import { parseAnalyticsQueryParams } from "@/lib/validation/analytics";
import { AnalyticsView } from "@/components/analytics/analytics-view";

export const metadata: Metadata = {
  title: "Analytics",
};

interface AnalyticsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AnalyticsPage({
  searchParams,
}: AnalyticsPageProps) {
  await requireUser();
  const params = await searchParams;
  const { range } = parseAnalyticsQueryParams(params);
  const summary = await getAnalyticsSummary(params);

  return <AnalyticsView summary={summary} activeRange={range} />;
}