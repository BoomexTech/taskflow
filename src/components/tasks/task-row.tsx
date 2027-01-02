"use client";

import { useState, useTransition } from "react";
import { Calendar, Check, Loader2, Pencil, Trash2 } from "lucide-react";
import type { ListWithCounts } from "@/lib/lists/types";
import { deleteTask, updateTaskStatus } from "@/lib/tasks/actions";
import {
  formatDueDate,
  PRIORITY_META,
  safeHexColor,
  STATUS_META,
} from "@/lib/tasks/format";
import type { TaskRecord } from "@/lib/tasks/types";

interface TaskRowProps {
  task: TaskRecord;
  list: ListWithCounts | undefined;
  todayKey: string;
  onEdit: (task: TaskRecord) => void;
}

export function TaskRow({ task, list, todayKey, onEdit }: TaskRowProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [rowError, setRowError] = useState<string | null>(null);
  const [isToggling, startToggle] = useTransition();
  const [isDeleting, startDelete] = useTransition();

  const isCompleted = task.status === "completed";
  const isBusy = isToggling || isDeleting;
  const due = formatDueDate(task.due_date, todayKey, isCompleted);
  const statusMeta = STATUS_META[task.status];
  const priorityMeta = PRIORITY_META[task.priority];

  const handleToggleComplete = () => {
    setRowError(null);
    const formData = new FormData();
    formData.set("id", task.id);
    formData.set("status", isCompleted ? "todo" : "completed");

    startToggle(async () => {
      const result = await updateTaskStatus(null, formData);
      if (!result.ok) {
        setRowError(result.message);
      }
    });
  };

  const handleConfirmDelete = () => {
    setRowError(null);
    const formData = new FormData();
    formData.set("id", task.id);

    startDelete(async () => {
      const result = await deleteTask(null, formData);
      if (!result.ok) {
        setRowError(result.message);
        setConfirmingDelete(false);
      }
    });
  };

  return (
    <li className="group rounded-[1.35rem] border border-[#eee3d9] bg-[linear-gradient(135deg,#fffefa_0%,#fcf8f3_100%)] p-4 shadow-[0_5px_16px_rgba(105,83,66,0.05)] transition duration-200 hover:-translate-y-0.5 hover:border-[#c9d8c2] hover:shadow-[0_10px_24px_rgba(105,83,66,0.09)] dark:border-[#4b424d] dark:bg-[linear-gradient(135deg,#302c35_0%,#29262e_100%)]">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={handleToggleComplete}
          disabled={isBusy}
          aria-label={
            isCompleted
              ? `Mark "${task.title}" as to do`
              : `Mark "${task.title}" as completed`
          }
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60 ${
            isCompleted
              ? "border-success bg-success text-white"
              : "border-border-strong bg-surface hover:border-primary hover:bg-primary-soft"
          }`}
        >
          {isToggling ? (
            <Loader2
              className="h-3 w-3 animate-spin"
              aria-hidden="true"
            />
          ) : isCompleted ? (
            <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
          ) : null}
        </button>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-0.5">
              <p
                className={`text-sm font-medium leading-5 break-words ${
                  isCompleted
                    ? "text-foreground-muted line-through"
                    : "text-foreground"
                }`}
              >
                {task.title}
              </p>
              {task.description ? (
                <p className="line-clamp-2 text-xs leading-5 text-foreground-muted break-words">
                  {task.description}
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {confirmingDelete ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    disabled={isDeleting}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-danger px-2.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {isDeleting ? (
                      <Loader2
                        className="h-3 w-3 animate-spin"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span>Delete</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={isDeleting}
                    className="inline-flex h-8 items-center rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground-secondary hover:bg-surface-muted"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onEdit(task)}
                    disabled={isBusy}
                    aria-label={`Edit "${task.title}"`}
                    title="Edit task"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    disabled={isBusy}
                    aria-label={`Delete "${task.title}"`}
                    title="Delete task"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/35 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${priorityMeta.badgeClass}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${priorityMeta.dotClass}`}
                aria-hidden="true"
              />
              {priorityMeta.label}
            </span>

            {list ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-foreground-secondary">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: safeHexColor(list.color) }}
                  aria-hidden="true"
                />
                {list.name}
              </span>
            ) : null}

            {due ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  due.isOverdue
                    ? "border-danger/25 bg-danger-soft text-danger"
                    : due.isToday
                      ? "border-warning/25 bg-warning-soft text-warning"
                      : "border-border bg-surface-muted text-foreground-muted"
                }`}
              >
                <Calendar className="h-3 w-3" aria-hidden="true" />
                {due.label}
              </span>
            ) : null}
          </div>

          {rowError ? (
            <p role="alert" className="text-xs text-danger">
              {rowError}
            </p>
          ) : null}
        </div>
      </div>
    </li>
  );
}