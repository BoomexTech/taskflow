"use client";

import { useActionState, useEffect, useState } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import type { ActionResult } from "@/lib/auth/types";
import type { ListWithCounts } from "@/lib/lists/types";
import { createTask, updateTask } from "@/lib/tasks/actions";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/lib/tasks/format";
import type {
  TaskPriority,
  TaskRecord,
  TaskStatus,
} from "@/lib/tasks/types";

interface TaskModalFormProps {
  task?: TaskRecord | null;
  lists: ListWithCounts[];
  defaultListId?: string;
  onClose: () => void;
}

function TaskModalForm({
  task,
  lists,
  defaultListId,
  onClose,
}: TaskModalFormProps) {
  const isEditing = Boolean(task);

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "todo");
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? "medium"
  );
  const [listId, setListId] = useState(task?.list_id ?? defaultListId ?? "");
  const [dueDate, setDueDate] = useState(
    task?.due_date ? task.due_date.slice(0, 10) : ""
  );

  const submitAction = async (
    prevState: ActionResult<TaskRecord> | null,
    formData: FormData
  ): Promise<ActionResult<TaskRecord>> => {
    const result = isEditing
      ? await updateTask(prevState, formData)
      : await createTask(prevState, formData);

    if (result.ok) {
      onClose();
    }
    return result;
  };

  const [state, formAction, isPending] = useActionState(submitAction, null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPending, onClose]);

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;
  const titleError = fieldErrors?.title?.[0];
  const descriptionError = fieldErrors?.description?.[0];
  const statusError = fieldErrors?.status?.[0];
  const priorityError = fieldErrors?.priority?.[0];
  const listError = fieldErrors?.listId?.[0];
  const dueDateError = fieldErrors?.dueDate?.[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isPending) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        className="flex max-h-[92vh] w-full flex-col rounded-t-3xl border border-border bg-surface shadow-2xl sm:max-w-lg sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2
              id="task-modal-title"
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              {isEditing ? "Edit task" : "New task"}
            </h2>
            <p className="text-xs text-foreground-muted">
              {isEditing
                ? "Update task details, list assignment, or due date."
                : "Capture what needs to get done and prioritize it."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:bg-surface-muted hover:text-foreground disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          action={formAction}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6"
        >
          {task ? <input type="hidden" name="id" value={task.id} /> : null}

          {state && !state.ok ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{state.message}</span>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="task-title"
              className="block text-sm font-medium text-foreground"
            >
              Title <span className="text-danger">*</span>
            </label>
            <input
              id="task-title"
              name="title"
              type="text"
              required
              autoFocus
              maxLength={200}
              placeholder="e.g., Prepare sprint review slides"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              aria-invalid={Boolean(titleError)}
              aria-describedby={titleError ? "task-title-error" : undefined}
              className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-muted transition-colors focus:outline-none focus:ring-2 ${
                titleError
                  ? "border-danger focus:border-danger focus:ring-danger/25"
                  : "border-border-strong focus:border-primary focus:ring-primary/25"
              }`}
            />
            {titleError ? (
              <p id="task-title-error" className="text-xs text-danger">
                {titleError}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="task-description"
              className="block text-sm font-medium text-foreground"
            >
              Description
            </label>
            <textarea
              id="task-description"
              name="description"
              rows={3}
              maxLength={4000}
              placeholder="Add optional notes, links, or next steps..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              aria-invalid={Boolean(descriptionError)}
              aria-describedby={
                descriptionError ? "task-description-error" : undefined
              }
              className={`w-full resize-y rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-muted transition-colors focus:outline-none focus:ring-2 ${
                descriptionError
                  ? "border-danger focus:border-danger focus:ring-danger/25"
                  : "border-border-strong focus:border-primary focus:ring-primary/25"
              }`}
            />
            {descriptionError ? (
              <p id="task-description-error" className="text-xs text-danger">
                {descriptionError}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="task-status"
                className="block text-sm font-medium text-foreground"
              >
                Status
              </label>
              <select
                id="task-status"
                name="status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as TaskStatus)
                }
                aria-invalid={Boolean(statusError)}
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-sm text-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {statusError ? (
                <p className="text-xs text-danger">{statusError}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="task-priority"
                className="block text-sm font-medium text-foreground"
              >
                Priority
              </label>
              <select
                id="task-priority"
                name="priority"
                value={priority}
                onChange={(event) =>
                  setPriority(event.target.value as TaskPriority)
                }
                aria-invalid={Boolean(priorityError)}
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-sm text-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
              >
                {PRIORITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {priorityError ? (
                <p className="text-xs text-danger">{priorityError}</p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="task-list"
                className="block text-sm font-medium text-foreground"
              >
                List
              </label>
              <select
                id="task-list"
                name="listId"
                value={listId}
                onChange={(event) => setListId(event.target.value)}
                aria-invalid={Boolean(listError)}
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-sm text-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
              >
                <option value="">No list (Unassigned)</option>
                {lists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name}
                  </option>
                ))}
              </select>
              {listError ? (
                <p className="text-xs text-danger">{listError}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="task-due-date"
                className="block text-sm font-medium text-foreground"
              >
                Due date
              </label>
              <input
                id="task-due-date"
                name="dueDate"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                aria-invalid={Boolean(dueDateError)}
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-sm text-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
              {dueDateError ? (
                <p className="text-xs text-danger">{dueDateError}</p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isPending ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>{isEditing ? "Saving..." : "Creating..."}</span>
                </>
              ) : (
                <span>{isEditing ? "Save changes" : "Create task"}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  lists: ListWithCounts[];
  task?: TaskRecord | null;
  defaultListId?: string;
}

export function TaskModal({
  isOpen,
  onClose,
  lists,
  task,
  defaultListId,
}: TaskModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <TaskModalForm
      key={task ? `edit-${task.id}` : `new-${defaultListId ?? "none"}`}
      task={task}
      lists={lists}
      defaultListId={defaultListId}
      onClose={onClose}
    />
  );
}