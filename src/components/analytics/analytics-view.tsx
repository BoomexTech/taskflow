"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Flame,
  Lightbulb,
  Minus,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type {
  AnalyticsSummary,
  DailyTrendPoint,
} from "@/lib/analytics/types";
import { safeHexColor } from "@/lib/tasks/format";
import type { AnalyticsRange } from "@/lib/validation/analytics";

const RANGE_OPTIONS: readonly {
  value: AnalyticsRange;
  label: string;
}[] = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
];

const PRIORITY_STYLES = {
  high: {
    label: "High priority",
    barClass: "bg-danger",
    dotClass: "bg-danger",
  },
  medium: {
    label: "Medium priority",
    barClass: "bg-warning",
    dotClass: "bg-warning",
  },
  low: {
    label: "Low priority",
    barClass: "bg-foreground-muted",
    dotClass: "bg-foreground-muted",
  },
} as const;

const shortDayFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function formatShortDate(dateKey: string): string {
  const ms = Date.parse(`${dateKey}T00:00:00.000Z`);
  if (!Number.isFinite(ms)) {
    return dateKey;
  }
  return shortDayFormatter.format(new Date(ms));
}

function formatAvgHours(hours: number | null): string {
  if (hours === null) {
    return "—";
  }
  if (hours < 24) {
    return `${hours}h`;
  }
  const days = Math.round((hours / 24) * 10) / 10;
  return `${days}d`;
}

function DeltaPill({
  delta,
  deltaPct,
}: {
  delta: number;
  deltaPct: number | null;
}) {
  if (delta === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-foreground-muted tabular-nums">
        <Minus className="h-3 w-3" aria-hidden="true" />
        0 vs prev
      </span>
    );
  }

  const isPositive = delta > 0;
  const label =
    deltaPct !== null
      ? `${isPositive ? "+" : ""}${deltaPct}%`
      : `${isPositive ? "+" : ""}${delta}`;

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[11px] font-medium tabular-nums ${
        isPositive
          ? "border-success/25 bg-success-soft text-success"
          : "border-danger/25 bg-danger-soft text-danger"
      }`}
    >
      {isPositive ? (
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      ) : (
        <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
      )}
      {label} vs prev
    </span>
  );
}

function DailyTrendChart({ points }: { points: DailyTrendPoint[] }) {
  const maxVal = Math.max(
    1,
    ...points.map((point) => Math.max(point.created, point.completed))
  );

  // Thin out x-axis labels for longer ranges so they don't overlap
  const labelStep =
    points.length <= 7 ? 1 : points.length <= 30 ? 5 : 15;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs text-foreground-muted">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm bg-primary"
            aria-hidden="true"
          />
          Completed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm bg-border-strong"
            aria-hidden="true"
          />
          Created
        </span>
      </div>

      <div
        className="flex h-44 items-end gap-1 overflow-x-auto pb-2 sm:gap-1.5"
        role="img"
        aria-label="Daily completed versus created tasks chart"
      >
        {points.map((point, index) => {
          const completedPct = (point.completed / maxVal) * 100;
          const createdPct = (point.created / maxVal) * 100;
          const showLabel =
            index === 0 ||
            index === points.length - 1 ||
            index % labelStep === 0;
          const title = `${formatShortDate(point.date)}: ${point.completed} completed, ${point.created} created`;

          return (
            <div
              key={point.date}
              title={title}
              className="flex h-full min-w-[6px] flex-1 flex-col items-center justify-end gap-1.5"
            >
              <div className="flex h-full w-full items-end justify-center gap-0.5">
                <div
                  className="w-1/2 rounded-t-sm bg-border-strong transition-all"
                  style={{
                    height: point.created > 0 ? `${Math.max(6, createdPct)}%` : "2px",
                    opacity: point.created > 0 ? 1 : 0.35,
                  }}
                />
                <div
                  className="w-1/2 rounded-t-sm bg-primary transition-all"
                  style={{
                    height: point.completed > 0 ? `${Math.max(6, completedPct)}%` : "2px",
                    opacity: point.completed > 0 ? 1 : 0.25,
                  }}
                />
              </div>
              <span className="h-4 whitespace-nowrap text-[10px] text-foreground-muted tabular-nums">
                {showLabel ? formatShortDate(point.date) : ""}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface AnalyticsViewProps {
  summary: AnalyticsSummary | null;
  activeRange: AnalyticsRange;
}

export function AnalyticsView({ summary, activeRange }: AnalyticsViewProps) {
  return (
    <div className="space-y-6">
      {/* Header + Range Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Analytics
          </h1>
          <p className="text-sm text-foreground-muted">
            Track completion trends, streaks, and your most productive days.
          </p>
        </div>

        <nav
          aria-label="Analytics time range"
          className="inline-flex w-fit items-center rounded-xl border border-border bg-surface p-1"
        >
          {RANGE_OPTIONS.map((option) => {
            const active = activeRange === option.value;
            return (
              <Link
                key={option.value}
                href={`/analytics?range=${option.value}`}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-foreground-secondary hover:bg-surface-hover hover:text-foreground"
                }`}
              >
                {option.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {!summary ? (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Could not load productivity analytics right now.</span>
        </div>
      ) : (
        <>
          {summary.truncated ? (
            <div className="flex items-center gap-2.5 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3 text-xs text-warning sm:text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Showing analytics for your first 5,000 tasks to keep reports fast.
              </span>
            </div>
          ) : null}

          {/* KPI Cards */}
          <section
            aria-label="Key metrics"
            className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
          >
            <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-foreground-muted sm:text-sm">
                  Completed ({summary.days}d)
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-success-soft text-success">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
                {summary.completedInRange}
              </p>
              <div className="mt-2">
                <DeltaPill
                  delta={summary.comparison.completedDelta}
                  deltaPct={summary.comparison.completedDeltaPct}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-foreground-muted sm:text-sm">
                  Created ({summary.days}d)
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
                {summary.createdInRange}
              </p>
              <div className="mt-2">
                <DeltaPill
                  delta={summary.comparison.createdDelta}
                  deltaPct={summary.comparison.createdDeltaPct}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-foreground-muted sm:text-sm">
                  Current streak
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-warning-soft text-warning">
                  <Flame className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
                {summary.currentStreakDays}{" "}
                <span className="text-sm font-medium text-foreground-muted">
                  {summary.currentStreakDays === 1 ? "day" : "days"}
                </span>
              </p>
              <p className="mt-2 text-xs text-foreground-muted tabular-nums">
                Longest: {summary.longestStreakDays}{" "}
                {summary.longestStreakDays === 1 ? "day" : "days"}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-foreground-muted sm:text-sm">
                  Avg completion
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-muted text-foreground-secondary">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
                {formatAvgHours(summary.avgCompletionHours)}
              </p>
              <p className="mt-2 text-xs text-foreground-muted tabular-nums">
                {summary.completionRate}% overall rate
              </p>
            </div>
          </section>

          {/* Insight Banner */}
          <section
            aria-label="Productivity insight"
            className="flex flex-col gap-4 rounded-2xl border border-primary/20 bg-primary-soft/50 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3.5">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <Lightbulb className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-foreground">
                    Productivity Insight
                  </h2>
                  {summary.insight.peakDayOfWeek ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-foreground-secondary">
                      <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" />
                      Peak day: {summary.insight.peakDayOfWeek}
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-foreground-secondary">
                  {summary.insight.summary}
                </p>
                <p className="text-xs text-foreground-muted">
                  {summary.insight.suggestion}
                </p>
              </div>
            </div>

            {summary.insight.sampleSize > 0 ? (
              <div className="flex shrink-0 items-center gap-4 rounded-xl border border-border bg-surface px-4 py-3 text-xs tabular-nums">
                <div>
                  <p className="text-foreground-muted">Weekdays</p>
                  <p className="text-base font-semibold text-foreground">
                    {summary.insight.weekdaySharePct}%
                  </p>
                </div>
                <div className="h-8 w-px bg-border" aria-hidden="true" />
                <div>
                  <p className="text-foreground-muted">Weekends</p>
                  <p className="text-base font-semibold text-foreground">
                    {summary.insight.weekendSharePct}%
                  </p>
                </div>
              </div>
            ) : null}
          </section>

          {/* Daily Trend Chart */}
          <section className="rounded-2xl border border-border bg-surface p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Activity trend
                </h2>
                <p className="text-xs text-foreground-muted">
                  Daily tasks created vs completed over the last {summary.days}{" "}
                  days (UTC)
                </p>
              </div>
            </div>
            <DailyTrendChart points={summary.dailyTrend} />
          </section>

          {/* Breakdowns Grid */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Status & Priority */}
            <section className="space-y-6 rounded-2xl border border-border bg-surface p-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold tracking-tight text-foreground">
                    Status overview
                  </h2>
                  <span className="text-xs text-foreground-muted tabular-nums">
                    {summary.totalTasks} total
                  </span>
                </div>

                {summary.totalTasks === 0 ? (
                  <p className="text-sm text-foreground-muted">
                    No tasks recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className="bg-success transition-all"
                        style={{
                          width: `${(summary.statusBreakdown.completed / summary.totalTasks) * 100}%`,
                        }}
                      />
                      <div
                        className="bg-primary transition-all"
                        style={{
                          width: `${(summary.statusBreakdown.inProgress / summary.totalTasks) * 100}%`,
                        }}
                      />
                      <div
                        className="bg-border-strong transition-all"
                        style={{
                          width: `${(summary.statusBreakdown.todo / summary.totalTasks) * 100}%`,
                        }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                      <div className="rounded-xl bg-surface-muted/60 p-2.5">
                        <p className="text-foreground-muted">To do</p>
                        <p className="mt-0.5 text-base font-semibold text-foreground">
                          {summary.statusBreakdown.todo}
                        </p>
                      </div>
                      <div className="rounded-xl bg-primary-soft/50 p-2.5">
                        <p className="text-primary-soft-foreground">In progress</p>
                        <p className="mt-0.5 text-base font-semibold text-foreground">
                          {summary.statusBreakdown.inProgress}
                        </p>
                      </div>
                      <div className="rounded-xl bg-success-soft/50 p-2.5">
                        <p className="text-success">Completed</p>
                        <p className="mt-0.5 text-base font-semibold text-foreground">
                          {summary.statusBreakdown.completed}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3 border-t border-border pt-5">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  By priority
                </h2>
                <ul className="space-y-3">
                  {summary.priorityBreakdown.map((item) => {
                    const style = PRIORITY_STYLES[item.priority];
                    const widthPct =
                      summary.totalTasks === 0
                        ? 0
                        : (item.total / summary.totalTasks) * 100;

                    return (
                      <li key={item.priority} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-2 font-medium text-foreground-secondary">
                            <span
                              className={`h-2 w-2 rounded-full ${style.dotClass}`}
                              aria-hidden="true"
                            />
                            {style.label}
                          </span>
                          <span className="text-foreground-muted tabular-nums">
                            {item.open} open · {item.completed} done
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                          <div
                            className={`h-full rounded-full transition-all ${style.barClass}`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>

            {/* List Breakdown */}
            <section className="space-y-4 rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  By list
                </h2>
                <Link
                  href="/lists"
                  className="text-xs font-medium text-primary-soft-foreground hover:underline"
                >
                  Manage lists
                </Link>
              </div>

              {summary.listBreakdown.length === 0 ? (
                <p className="text-sm text-foreground-muted">
                  Create a list and add tasks to see per-list completion rates.
                </p>
              ) : (
                <ul className="space-y-3.5">
                  {summary.listBreakdown.map((item) => {
                    const color = safeHexColor(item.color);
                    const href = item.listId
                      ? `/dashboard?listId=${encodeURIComponent(item.listId)}`
                      : "/dashboard?listId=unassigned";

                    return (
                      <li key={item.listId ?? "unassigned"} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <Link
                            href={href}
                            className="inline-flex min-w-0 items-center gap-2 font-medium text-foreground hover:text-primary-soft-foreground"
                          >
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: color }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{item.name}</span>
                          </Link>
                          <span className="shrink-0 text-foreground-muted tabular-nums">
                            {item.completed}/{item.total} ({item.completionRate}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${item.completionRate}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}