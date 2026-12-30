"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  ClipboardList,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  X,
  Sparkles,
  Flame,
  CalendarDays,
  ArrowUpRight,
} from "lucide-react";
import type {
  DashboardStats,
  PaginatedTasksResult,
} from "@/lib/dashboard/types";
import type { ListWithCounts } from "@/lib/lists/types";
import {
  buildDashboardHref,
  hasActiveFilters,
} from "@/lib/tasks/format";
import type { TaskRecord } from "@/lib/tasks/types";
import type { TaskQueryParams } from "@/lib/validation/task-queries";
import { checkAndNotifyDueTasks } from "@/lib/pwa/reminders";
import { TaskModal } from "@/components/tasks/task-modal";
import { TaskRow } from "@/components/tasks/task-row";

const SORT_OPTIONS: readonly {
  value: string;
  label: string;
  sortBy: TaskQueryParams["sortBy"];
  sortDir: TaskQueryParams["sortDir"];
}[] = [
  { value: "created_at:desc", label: "Newest first", sortBy: "created_at", sortDir: "desc" },
  { value: "created_at:asc", label: "Oldest first", sortBy: "created_at", sortDir: "asc" },
  { value: "due_date:asc", label: "Due soonest", sortBy: "due_date", sortDir: "asc" },
  { value: "due_date:desc", label: "Due latest", sortBy: "due_date", sortDir: "desc" },
  { value: "title:asc", label: "Title A–Z", sortBy: "title", sortDir: "asc" },
  { value: "updated_at:desc", label: "Recently updated", sortBy: "updated_at", sortDir: "desc" },
];

interface DashboardViewProps {
  stats: DashboardStats | null;
  result: PaginatedTasksResult;
  lists: ListWithCounts[];
  todayKey: string;
  greetingName: string;
}

export function DashboardView({
  stats,
  result,
  lists,
  todayKey,
  greetingName,
}: DashboardViewProps) {
  const router = useRouter();
  const [isNavigating, startNavigation] = useTransition();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);

  const { appliedFilters } = result;
  const listMap = new Map(lists.map((list) => [list.id, list]));
  const filtersActive = hasActiveFilters(appliedFilters);
  const defaultListId =
    appliedFilters.listId !== "all" && appliedFilters.listId !== "unassigned"
      ? appliedFilters.listId
      : undefined;

  useEffect(() => {
    if (!result.items.length) return;
    void checkAndNotifyDueTasks(
      result.items.map((task) => ({
        id: task.id,
        title: task.title,
        dueDate: task.due_date ?? null,
        completed: task.status === "completed",
      }))
    );
  }, [result.items]);

  const navigate = (patch: Partial<TaskQueryParams>) => {
    const href = buildDashboardHref(appliedFilters, patch);
    startNavigation(() => {
      router.push(href);
    });
  };

  const resetFilters = () => {
    startNavigation(() => {
      router.push("/dashboard");
    });
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const raw = formData.get("search");
    const nextSearch = typeof raw === "string" ? raw.trim() : "";
    navigate({ search: nextSearch, page: 1 });
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  const openEditModal = (task: TaskRecord) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingTask(null);
  };

  const activeSortValue = `${appliedFilters.sortBy}:${appliedFilters.sortDir}`;
  const showingFrom =
    result.totalCount === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const showingTo = Math.min(
    result.page * result.pageSize,
    result.totalCount
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative isolate overflow-hidden rounded-[1.75rem] border border-[#e8d9cb] bg-[linear-gradient(120deg,#f4e7dc_0%,#fff9f1_52%,#eaf0e5_100%)] p-5 shadow-[0_12px_32px_rgba(105,83,66,0.08)] sm:p-7 dark:border-[#514653] dark:bg-[linear-gradient(120deg,#39313b_0%,#302c35_52%,#2c342d_100%)]">
        <div className="pointer-events-none absolute -right-8 -top-12 -z-10 h-44 w-44 rounded-full bg-white/45 blur-2xl dark:bg-white/5" />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#d8c7b8] bg-white/65 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#71836d] dark:border-[#5b6658] dark:bg-black/10 dark:text-[#c6d9bf]">Your calm corner · make today count</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#4e594b] sm:text-3xl dark:text-[#f4e9e4]">
            Hello, {greetingName}
          </h1>
          <p className="text-sm text-foreground-muted">
            Here&apos;s what&apos;s on your plate today across{" "}
            {stats?.totalLists ?? lists.length}{" "}
            {(stats?.totalLists ?? lists.length) === 1 ? "list" : "lists"}.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New task</span>
        </button>
        </div>
      </div>

      {/* Stats Grid */}
      {stats ? (
        <section
          aria-label="Task summary"
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        >
          <button
            type="button"
            onClick={() => navigate({ status: "all", due: "all", page: 1 })}
            className="group relative min-h-[132px] overflow-hidden rounded-[1.35rem] border border-[#eaded3] bg-[linear-gradient(145deg,#fffefa_0%,#fbf5ee_100%)] p-4 text-left shadow-[0_7px_20px_rgba(105,83,66,0.07)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_26px_rgba(105,83,66,0.11)] sm:p-5 dark:border-[#4b424d] dark:bg-[linear-gradient(145deg,#302c35_0%,#29262e_100%)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground-muted sm:text-sm">
                Open tasks
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
                <CircleDashed className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
              {stats.open}
            </p>
            <p className="mt-1 text-xs text-foreground-muted">
              {stats.inProgress} in progress · {stats.todo} to do
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              navigate({
                due: appliedFilters.due === "today" ? "all" : "today",
                page: 1,
              })
            }
            className={`group relative min-h-[132px] overflow-hidden rounded-[1.35rem] border p-4 text-left shadow-[0_7px_20px_rgba(105,83,66,0.07)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_26px_rgba(105,83,66,0.11)] sm:p-5 dark:border-[#4b424d] dark:bg-[linear-gradient(145deg,#302c35_0%,#29262e_100%)] ${
              appliedFilters.due === "today"
                ? "border-warning/40 bg-warning-soft/40"
                : "border-border bg-surface hover:border-border-strong"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground-muted sm:text-sm">
                Due today
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-warning-soft text-warning">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
              {stats.dueToday}
            </p>
            <p className="mt-1 text-xs text-foreground-muted">
              Scheduled for today
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              navigate({
                due: appliedFilters.due === "overdue" ? "all" : "overdue",
                page: 1,
              })
            }
            className={`group relative min-h-[132px] overflow-hidden rounded-[1.35rem] border p-4 text-left shadow-[0_7px_20px_rgba(105,83,66,0.07)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_26px_rgba(105,83,66,0.11)] sm:p-5 dark:border-[#4b424d] dark:bg-[linear-gradient(145deg,#302c35_0%,#29262e_100%)] ${
              appliedFilters.due === "overdue"
                ? "border-danger/40 bg-danger-soft/40"
                : "border-border bg-surface hover:border-border-strong"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground-muted sm:text-sm">
                Overdue
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-danger-soft text-danger">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
              {stats.overdue}
            </p>
            <p className="mt-1 text-xs text-foreground-muted">
              {stats.highPriorityOpen} high priority open
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              navigate({
                status:
                  appliedFilters.status === "completed" ? "all" : "completed",
                due: "all",
                page: 1,
              })
            }
            className={`group relative min-h-[132px] overflow-hidden rounded-[1.35rem] border p-4 text-left shadow-[0_7px_20px_rgba(105,83,66,0.07)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_26px_rgba(105,83,66,0.11)] sm:p-5 dark:border-[#4b424d] dark:bg-[linear-gradient(145deg,#302c35_0%,#29262e_100%)] ${
              appliedFilters.status === "completed"
                ? "border-success/40 bg-success-soft/40"
                : "border-border bg-surface hover:border-border-strong"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground-muted sm:text-sm">
                Completed
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-success-soft text-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
              {stats.completed}
            </p>
            <div className="mt-2 space-y-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-success transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, stats.completionRate))}%` }}
                />
              </div>
              <p className="text-xs text-foreground-muted tabular-nums">
                {stats.completionRate}% of {stats.total} tasks
              </p>
            </div>
          </button>
        </section>
      ) : (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Could not load task summary stats right now.</span>
        </div>
      )}

      {/* Daily focus and momentum */}
      <section className="grid gap-4 xl:grid-cols-[1.35fr_0.85fr]" aria-label="Daily focus">
        <div className="relative overflow-hidden rounded-[1.7rem] border border-[#d9e2d1] bg-[linear-gradient(135deg,#e7efdf_0%,#f7f2e9_58%,#f6e4d8_100%)] p-5 shadow-[0_14px_34px_rgba(76,91,68,0.09)] sm:p-6 dark:border-[#485448] dark:bg-[linear-gradient(135deg,#29372f_0%,#35313a_58%,#44343a_100%)]">
          <div className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/40 blur-3xl dark:bg-white/5" />
          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#cbd8c4] bg-white/65 px-3 py-1.5 text-xs font-semibold text-[#536b50] dark:border-[#566653] dark:bg-black/10 dark:text-[#d2e4c9]">
              <Sparkles className="h-3.5 w-3.5" /> YOUR DAILY RESET
            </div>
            <span className="text-xs font-medium text-[#75816f] dark:text-[#c2c9bb]">{stats?.completed ?? 0} wins so far</span>
          </div>
          <h2 className="relative mt-5 max-w-lg text-2xl font-semibold tracking-tight text-[#43513f] sm:text-3xl dark:text-[#f5eee7]">
            A little progress is still progress.
          </h2>
          <p className="relative mt-2 max-w-lg text-sm leading-6 text-[#697563] dark:text-[#d0c9c9]">
            Pick one thing that matters, give it your attention, and let the momentum build.
          </p>
          <div className="relative mt-5 flex flex-wrap items-center gap-3">
            <button type="button" onClick={openCreateModal} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#526b4d] px-4 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#40583c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#526b4d]/40">
              <Plus className="h-4 w-4" /> Add a priority
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#687565] dark:text-[#d0c9c9]">
              <Flame className="h-4 w-4 text-[#c77d55]" /> Keep your momentum going
            </span>
          </div>
        </div>

        <div className="rounded-[1.7rem] border border-border bg-surface p-5 shadow-[0_10px_28px_rgba(75,62,55,0.05)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground-muted">Your day</p>
              <h2 className="mt-1 text-lg font-semibold text-foreground">Today at a glance</h2>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-warning-soft text-warning"><CalendarDays className="h-5 w-5" /></span>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-primary-soft/60 p-3">
              <p className="text-2xl font-semibold text-foreground tabular-nums">{stats?.open ?? 0}</p>
              <p className="mt-1 text-[11px] font-medium text-foreground-muted">To tackle</p>
            </div>
            <div className="rounded-2xl bg-warning-soft/65 p-3">
              <p className="text-2xl font-semibold text-foreground tabular-nums">{stats?.dueToday ?? 0}</p>
              <p className="mt-1 text-[11px] font-medium text-foreground-muted">Due today</p>
            </div>
            <div className="rounded-2xl bg-success-soft/65 p-3">
              <p className="text-2xl font-semibold text-foreground tabular-nums">{stats?.completed ?? 0}</p>
              <p className="mt-1 text-[11px] font-medium text-foreground-muted">Done</p>
            </div>
          </div>
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-foreground-secondary">Overall completion</span>
              <span className="font-semibold text-foreground tabular-nums">{Math.round(stats?.completionRate ?? 0)}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full rounded-full bg-gradient-to-r from-[#8da77e] to-[#d4a17d] transition-all" style={{ width: `${Math.min(100, Math.max(0, stats?.completionRate ?? 0))}%` }} />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[1.6rem] border border-border bg-surface p-5 shadow-[0_8px_24px_rgba(75,62,55,0.04)] sm:p-6" aria-label="Your next tasks">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground-muted">A gentle nudge</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-foreground">What’s next?</h2>
            <p className="mt-1 text-sm text-foreground-muted">A quick look at what you can move forward.</p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground-muted"><ArrowUpRight className="h-4 w-4" /> Your task list</span>
        </div>
        {result.items.length ? (
          <div className="grid gap-3 md:grid-cols-3">
            {result.items.filter((task) => task.status !== "completed").slice(0, 3).map((task, index) => (
              <button key={task.id} type="button" onClick={() => openEditModal(task)} className="group flex min-h-[112px] flex-col justify-between rounded-2xl border border-border bg-surface-muted/45 p-4 text-left transition hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary-soft/35">
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${index === 0 ? "bg-[#f4e2d5] text-[#9a6247] dark:bg-[#543d36] dark:text-[#f0c5a9]" : index === 1 ? "bg-[#e5eddf] text-[#59734f] dark:bg-[#354735] dark:text-[#c8dfbd]" : "bg-[#e8e3f0] text-[#74618e] dark:bg-[#40364d] dark:text-[#d8c9ed]"}`}>{index === 0 ? "Up next" : index === 1 ? "On your list" : "Coming up"}</span>
                  <ArrowUpRight className="h-4 w-4 text-foreground-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
                <span className="mt-4 line-clamp-2 text-sm font-semibold text-foreground">{task.title}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border-strong bg-surface-muted/40 px-4 py-6 text-center">
            <p className="text-sm font-medium text-foreground">Your slate is clear ✨</p>
            <p className="mt-1 text-xs text-foreground-muted">Add a task when something new comes to mind.</p>
          </div>
        )}
      </section>

      {/* Search & Filters */}
      <section
        aria-label="Filter and search tasks"
        className="space-y-3 rounded-2xl border border-border bg-surface p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted"
              aria-hidden="true"
            />
            <input
              key={appliedFilters.search}
              name="search"
              type="search"
              defaultValue={appliedFilters.search}
              placeholder="Search tasks by title or description..."
              maxLength={100}
              aria-label="Search tasks"
              className="h-10 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-9 text-sm text-foreground placeholder:text-foreground-muted transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
            {appliedFilters.search ? (
              <button
                type="button"
                onClick={() => navigate({ search: "", page: 1 })}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-foreground-muted hover:bg-surface-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </form>

          {filtersActive ? (
            <button
              type="button"
              onClick={resetFilters}
              disabled={isNavigating}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          <select
            aria-label="Filter by status"
            value={appliedFilters.status}
            onChange={(event) =>
              navigate({
                status: event.target.value as TaskQueryParams["status"],
                page: 1,
              })
            }
            className="h-9 rounded-xl border border-border bg-surface px-2.5 text-xs font-medium text-foreground-secondary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 sm:text-sm"
          >
            <option value="all">All statuses</option>
            <option value="todo">To do</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={appliedFilters.priority}
            onChange={(event) =>
              navigate({
                priority: event.target.value as TaskQueryParams["priority"],
                page: 1,
              })
            }
            className="h-9 rounded-xl border border-border bg-surface px-2.5 text-xs font-medium text-foreground-secondary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 sm:text-sm"
          >
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="medium">Medium priority</option>
            <option value="low">Low priority</option>
          </select>

          <select
            aria-label="Filter by list"
            value={appliedFilters.listId}
            onChange={(event) =>
              navigate({ listId: event.target.value, page: 1 })
            }
            className="h-9 rounded-xl border border-border bg-surface px-2.5 text-xs font-medium text-foreground-secondary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 sm:text-sm"
          >
            <option value="all">All lists</option>
            <option value="unassigned">Unassigned</option>
            {lists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by due date"
            value={appliedFilters.due}
            onChange={(event) =>
              navigate({
                due: event.target.value as TaskQueryParams["due"],
                page: 1,
              })
            }
            className="h-9 rounded-xl border border-border bg-surface px-2.5 text-xs font-medium text-foreground-secondary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 sm:text-sm"
          >
            <option value="all">Any due date</option>
            <option value="overdue">Overdue</option>
            <option value="today">Due today</option>
            <option value="upcoming">Upcoming</option>
            <option value="no_due_date">No due date</option>
          </select>

          <select
            aria-label="Sort tasks"
            value={activeSortValue}
            onChange={(event) => {
              const selected = SORT_OPTIONS.find(
                (option) => option.value === event.target.value
              );
              if (selected) {
                navigate({
                  sortBy: selected.sortBy,
                  sortDir: selected.sortDir,
                  page: 1,
                });
              }
            }}
            className="col-span-2 h-9 rounded-xl border border-border bg-surface px-2.5 text-xs font-medium text-foreground-secondary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 sm:col-span-1 sm:text-sm"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Task List */}
      <section aria-label="Tasks" className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <p className="text-sm font-medium text-foreground-secondary tabular-nums">
            {result.totalCount === 0
              ? "0 tasks"
              : `Showing ${showingFrom}–${showingTo} of ${result.totalCount}`}
          </p>
          {isNavigating ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-foreground-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Updating...
            </span>
          ) : null}
        </div>

        {result.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-soft-foreground">
              <ClipboardList className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              {filtersActive ? "No matching tasks" : "No tasks yet"}
            </h2>
            <p className="mt-1 max-w-sm text-sm text-foreground-muted">
              {filtersActive
                ? "Try adjusting your search or clearing active filters."
                : "Create your first task to start organizing your day."}
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              {filtersActive ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-hover"
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary-hover"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create task
                </button>
              )}
            </div>
          </div>
        ) : (
          <ul
            className={`space-y-2.5 transition-opacity ${
              isNavigating ? "opacity-65" : "opacity-100"
            }`}
          >
            {result.items.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                list={task.list_id ? listMap.get(task.list_id) : undefined}
                todayKey={todayKey}
                onEdit={openEditModal}
              />
            ))}
          </ul>
        )}

        {/* Pagination */}
        {result.totalPages > 1 ? (
          <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3">
            <button
              type="button"
              disabled={!result.hasPreviousPage || isNavigating}
              onClick={() => navigate({ page: result.page - 1 })}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-surface px-3 text-sm font-medium text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <span className="text-xs font-medium text-foreground-muted tabular-nums sm:text-sm">
              Page {result.page} of {result.totalPages}
            </span>

            <button
              type="button"
              disabled={!result.hasNextPage || isNavigating}
              onClick={() => navigate({ page: result.page + 1 })}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-surface px-3 text-sm font-medium text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </section>

      <TaskModal
        isOpen={modalOpen}
        onClose={closeModal}
        lists={lists}
        task={editingTask}
        defaultListId={defaultListId}
      />
    </div>
  );
}