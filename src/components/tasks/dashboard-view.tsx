"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle, CalendarClock, CheckCircle2, ChevronLeft, ChevronRight,
  CircleDashed, ClipboardList, Loader2, Plus, RotateCcw, Search, X,
  Sparkles, Flame, CalendarDays, ArrowUpRight, Coffee, Leaf, Target,
} from "lucide-react";
import type { DashboardStats, PaginatedTasksResult } from "@/lib/dashboard/types";
import type { ListWithCounts } from "@/lib/lists/types";
import { buildDashboardHref, hasActiveFilters } from "@/lib/tasks/format";
import type { TaskRecord } from "@/lib/tasks/types";
import type { TaskQueryParams } from "@/lib/validation/task-queries";
import { checkAndNotifyDueTasks } from "@/lib/pwa/reminders";
import { TaskModal } from "@/components/tasks/task-modal";
import { TaskRow } from "@/components/tasks/task-row";

const SORT_OPTIONS: readonly { value: string; label: string; sortBy: TaskQueryParams["sortBy"]; sortDir: TaskQueryParams["sortDir"] }[] = [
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

export function DashboardView({ stats, result, lists, todayKey, greetingName }: DashboardViewProps) {
  const router = useRouter();
  const [isNavigating, startNavigation] = useTransition();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const { appliedFilters } = result;
  const listMap = new Map(lists.map((list) => [list.id, list]));
  const filtersActive = hasActiveFilters(appliedFilters);
  const defaultListId = appliedFilters.listId !== "all" && appliedFilters.listId !== "unassigned" ? appliedFilters.listId : undefined;

  useEffect(() => {
    if (!result.items.length) return;
    void checkAndNotifyDueTasks(result.items.map((task) => ({
      id: task.id, title: task.title, dueDate: task.due_date ?? null,
      completed: task.status === "completed",
    })));
  }, [result.items]);

  const navigate = (patch: Partial<TaskQueryParams>) => {
    const href = buildDashboardHref(appliedFilters, patch);
    startNavigation(() => router.push(href));
  };
  const resetFilters = () => startNavigation(() => router.push("/dashboard"));
  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const raw = formData.get("search");
    navigate({ search: typeof raw === "string" ? raw.trim() : "", page: 1 });
  };
  const openCreateModal = () => { setEditingTask(null); setModalOpen(true); };
  const openEditModal = (task: TaskRecord) => { setEditingTask(task); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditingTask(null); };
  const activeSortValue = `${appliedFilters.sortBy}:${appliedFilters.sortDir}`;
  const showingFrom = result.totalCount === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const showingTo = Math.min(result.page * result.pageSize, result.totalCount);
  const openTasks = result.items.filter((task) => task.status !== "completed");
  const firstName = greetingName.split(/[\s._-]/)[0] || "there";

  return (
    <div className="tf-dashboard space-y-7">
      <section className="tf-welcome relative isolate overflow-hidden rounded-[2rem] p-6 sm:p-8 lg:p-9">
        <div className="pointer-events-none absolute -right-8 -top-14 h-64 w-64 rounded-full bg-[#fff7e9]/50 blur-3xl" />
        <div className="pointer-events-none absolute bottom-[-5rem] right-[22%] h-48 w-48 rounded-full bg-[#d8e2ce]/70 blur-3xl" />
        <div className="relative grid gap-7 lg:grid-cols-[1.35fr_0.65fr] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d9c9b7]/70 bg-white/60 px-3 py-1.5 text-xs font-semibold tracking-wide text-[#80644f]">
              <Sparkles className="h-3.5 w-3.5" /> YOUR LITTLE PRODUCTIVITY CORNER
            </div>
            <p className="mt-6 text-sm font-medium text-[#8a7768]">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
            <h1 className="mt-1 max-w-xl text-3xl font-bold tracking-tight text-[#4d5142] sm:text-4xl lg:text-[2.8rem]">
              Hey, {firstName}! <span aria-hidden="true">🌼</span><br />Let’s make today lovely.
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-[#786f63] sm:text-base">
              A fresh little start. Choose what matters, take it one step at a time, and celebrate every win.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={openCreateModal} className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#657b59] px-5 text-sm font-semibold text-white shadow-lg shadow-[#53694a]/20 transition hover:-translate-y-0.5 hover:bg-[#536b49]">
                <Plus className="h-4 w-4" /> Add a task
              </button>
              <a href="#my-tasks" className="inline-flex h-12 items-center gap-2 rounded-2xl border border-[#d6c7b6] bg-white/65 px-5 text-sm font-semibold text-[#665e52] transition hover:bg-white">
                See my tasks <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[300px] rounded-[2rem] border border-white/70 bg-[#fffaf2]/75 p-5 shadow-[0_20px_50px_rgba(90,75,54,0.12)] backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#8b7965]">A gentle reminder</span>
              <Coffee className="h-5 w-5 text-[#b17b55]" />
            </div>
            <div className="my-5 flex h-28 items-center justify-center rounded-3xl bg-gradient-to-br from-[#f3dfca] via-[#f7ead9] to-[#e3ebdc]">
              <span className="text-6xl" aria-hidden="true">🌷</span>
            </div>
            <p className="text-lg font-bold text-[#555747]">You’re doing just fine.</p>
            <p className="mt-1 text-sm leading-5 text-[#857766]">Small steps count. Take a breath, then begin again.</p>
            <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#718064]"><Leaf className="h-4 w-4" /> Progress over perfection</div>
          </div>
        </div>
      </section>

      {stats ? (
        <section aria-label="Task summary" className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {[
            { label: "Still to do", value: stats.open, note: "Tasks on your plate", icon: CircleDashed, tone: "sage", patch: { status: "all" as const, due: "all" as const, page: 1 } },
            { label: "Due today", value: stats.dueToday, note: "A little time-sensitive", icon: CalendarClock, tone: "peach", patch: { due: "today" as const, page: 1 } },
            { label: "Overdue", value: stats.overdue, note: "Ready for a fresh look", icon: AlertCircle, tone: "rose", patch: { due: "overdue" as const, page: 1 } },
            { label: "Completed", value: stats.completed, note: `${Math.round(stats.completionRate)}% of all tasks`, icon: CheckCircle2, tone: "butter", patch: { status: "completed" as const, due: "all" as const, page: 1 } },
          ].map((item) => (
            <button key={item.label} type="button" onClick={() => navigate(item.patch)} className={`tf-stat tf-stat-${item.tone} group rounded-[1.5rem] p-4 text-left transition hover:-translate-y-1 sm:p-5`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#776e61] sm:text-sm">{item.label}</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/70 text-[#6b785d] shadow-sm"><item.icon className="h-4 w-4" /></span>
              </div>
              <p className="mt-4 text-3xl font-bold tracking-tight text-[#4f5144] tabular-nums">{item.value}</p>
              <p className="mt-1 text-[11px] text-[#85796d] sm:text-xs">{item.note}</p>
            </button>
          ))}
        </section>
      ) : <div role="alert" className="rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger">Could not load your task summary right now.</div>}

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]" aria-label="Your productivity">
        <div className="rounded-[1.8rem] border border-[#e9dfd2] bg-[#fffdf8] p-5 shadow-[0_10px_30px_rgba(93,77,59,0.05)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-[0.15em] text-[#9a8067]">Today’s little wins</p><h2 className="mt-1 text-xl font-bold text-[#505346]">Look how far you’ve come</h2></div>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#edf1e7] text-[#6d805f]"><Target className="h-5 w-5" /></span>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-6">
            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(#829875 ${Math.max(0, Math.min(100, stats?.completionRate ?? 0))}%, #f0e9df 0)` }}>
              <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-[#fffdf8]"><span className="text-2xl font-bold text-[#535747]">{Math.round(stats?.completionRate ?? 0)}%</span><span className="text-[10px] font-semibold uppercase tracking-wide text-[#968675]">complete</span></div>
            </div>
            <div className="min-w-[150px] flex-1">
              <p className="text-3xl font-bold text-[#535747] tabular-nums">{stats?.completed ?? 0}<span className="ml-2 text-sm font-medium text-[#948575]">tasks done</span></p>
              <p className="mt-2 text-sm leading-6 text-[#817668]">Every checked task is a little promise kept to yourself. Keep going at your own pace.</p>
              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#f0e9df]"><div className="h-full rounded-full bg-gradient-to-r from-[#819574] to-[#d2a17b]" style={{ width: `${Math.max(0, Math.min(100, stats?.completionRate ?? 0))}%` }} /></div>
            </div>
          </div>
        </div>
        <div className="rounded-[1.8rem] border border-[#ead8c9] bg-gradient-to-br from-[#f8eadc] via-[#f7eee3] to-[#edf0e6] p-5 shadow-[0_10px_30px_rgba(93,77,59,0.05)] sm:p-6">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/70 text-[#a97856]"><Flame className="h-5 w-5" /></span>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.15em] text-[#997a60]">Your gentle nudge</p>
          <h2 className="mt-1 text-2xl font-bold leading-tight text-[#575345]">One thing at a time.</h2>
          <p className="mt-2 text-sm leading-6 text-[#817565]">You don’t need to do everything today. Just start with the next small thing.</p>
          <button type="button" onClick={openCreateModal} className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#657b59] px-4 text-sm font-semibold text-white transition hover:bg-[#536b49]"><Plus className="h-4 w-4" /> Plan a little win</button>
        </div>
      </section>

      <section className="rounded-[1.8rem] border border-[#e9dfd2] bg-[#fffdf8] p-5 shadow-[0_10px_30px_rgba(93,77,59,0.04)] sm:p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.15em] text-[#9a8067]">A soft start</p><h2 className="mt-1 text-xl font-bold text-[#505346]">Pick up where you left off</h2></div><span className="text-xs font-medium text-[#948575]">{openTasks.length} open on this page</span></div>
        {openTasks.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{openTasks.slice(0,3).map((task, index) => <button key={task.id} type="button" onClick={() => openEditModal(task)} className="group rounded-2xl border border-[#eee4d8] bg-gradient-to-br from-[#fffaf2] to-[#f5f0e7] p-4 text-left transition hover:-translate-y-1 hover:border-[#b9c7ae] hover:shadow-md"><div className="flex items-center justify-between"><span className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#8a765f]">{index === 0 ? "Start here" : index === 1 ? "Coming up" : "On your list"}</span><ArrowUpRight className="h-4 w-4 text-[#9b8a76] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></div><p className="mt-5 line-clamp-2 text-sm font-bold text-[#555548]">{task.title}</p><p className="mt-1 text-xs text-[#948575]">Tap to view or edit</p></button>)}</div> : <div className="rounded-2xl bg-[#f3f1e9] px-4 py-6 text-center"><p className="text-sm font-semibold text-[#555548]">Your slate is clear 🌷</p><p className="mt-1 text-xs text-[#948575]">Add a task whenever something new comes to mind.</p></div>}
      </section>

      <div id="my-tasks" className="scroll-mt-24">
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
      </div>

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