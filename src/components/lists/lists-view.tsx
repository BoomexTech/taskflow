"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowRight,
  FolderPlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { deleteList } from "@/lib/lists/actions";
import type { ListRecord, ListWithCounts } from "@/lib/lists/types";
import { safeHexColor } from "@/lib/tasks/format";
import { TaskModal } from "@/components/tasks/task-modal";
import { ListIcon } from "@/components/lists/list-icon";
import { ListModal } from "@/components/lists/list-modal";
import { ShareListButton } from "@/components/ShareListButton";

interface ListCardProps {
  list: ListWithCounts;
  onEdit: (list: ListRecord) => void;
  onAddTask: (listId: string) => void;
}

function ListCard({ list, onEdit, onAddTask }: ListCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const color = safeHexColor(list.color);
  const completionRate =
    list.taskCount === 0
      ? 0
      : Math.round((list.completedTaskCount / list.taskCount) * 100);

  const handleConfirmDelete = () => {
    setCardError(null);
    const formData = new FormData();
    formData.set("id", list.id);

    startDelete(async () => {
      const result = await deleteList(null, formData);
      if (!result.ok) {
        setCardError(result.message);
        setConfirmingDelete(false);
      }
    });
  };

  return (
    <article className="flex flex-col rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-border-strong">
      <div className="flex items-start justify-between gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
          style={{ backgroundColor: color }}
        >
          <ListIcon name={list.icon} className="h-5 w-5" />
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
              <ShareListButton listId={list.id} listName={list.name} />
              <button
                type="button"
                onClick={() => onEdit(list)}
                aria-label={`Edit "${list.name}"`}
                title="Edit list"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                aria-label={`Delete "${list.name}"`}
                title="Delete list"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/35"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 flex-1 space-y-1.5">
        <h2 className="text-base font-semibold tracking-tight text-foreground break-words">
          {list.name}
        </h2>
        {list.description ? (
          <p className="line-clamp-2 text-sm leading-5 text-foreground-muted break-words">
            {list.description}
          </p>
        ) : (
          <p className="text-sm text-foreground-muted/70">No description</p>
        )}
      </div>

      {confirmingDelete ? (
        <p className="mt-3 rounded-xl border border-danger/20 bg-danger-soft px-3 py-2 text-xs text-danger">
          Existing tasks won&apos;t be deleted—they&apos;ll become unassigned.
        </p>
      ) : null}

      {cardError ? (
        <p role="alert" className="mt-3 text-xs text-danger">
          {cardError}
        </p>
      ) : null}

      <div className="mt-5 space-y-2">
        <div className="flex items-center justify-between text-xs text-foreground-muted tabular-nums">
          <span>
            {list.openTaskCount} open · {list.completedTaskCount} done
          </span>
          <span className="font-medium text-foreground-secondary">
            {completionRate}%
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${completionRate}%`,
              backgroundColor: color,
            }}
          />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3.5">
        <button
          type="button"
          onClick={() => onAddTask(list.id)}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-muted hover:text-foreground"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add task</span>
        </button>

        <Link
          href={`/dashboard?listId=${encodeURIComponent(list.id)}`}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary-soft-foreground transition-colors hover:bg-primary-soft"
        >
          <span>View tasks</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

interface ListsViewProps {
  lists: ListWithCounts[];
}

export function ListsView({ lists }: ListsViewProps) {
  const [search, setSearch] = useState("");
  const [listModalOpen, setListModalOpen] = useState(false);
  const [editingList, setEditingList] = useState<ListRecord | null>(null);
  const [taskModalListId, setTaskModalListId] = useState<string | null>(null);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredLists = normalizedSearch
    ? lists.filter(
        (list) =>
          list.name.toLowerCase().includes(normalizedSearch) ||
          (list.description ?? "").toLowerCase().includes(normalizedSearch)
      )
    : lists;

  const totalOpen = lists.reduce((sum, list) => sum + list.openTaskCount, 0);
  const totalTasks = lists.reduce((sum, list) => sum + list.taskCount, 0);

  const openCreateModal = () => {
    setEditingList(null);
    setListModalOpen(true);
  };

  const openEditModal = (list: ListRecord) => {
    setEditingList(list);
    setListModalOpen(true);
  };

  const closeListModal = () => {
    setListModalOpen(false);
    setEditingList(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            My Lists
          </h1>
          <p className="text-sm text-foreground-muted tabular-nums">
            {lists.length} {lists.length === 1 ? "list" : "lists"} · {totalOpen}{" "}
            open out of {totalTasks} assigned{" "}
            {totalTasks === 1 ? "task" : "tasks"}.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New list</span>
        </button>
      </div>

      {lists.length > 0 ? (
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search lists by name or description..."
            aria-label="Search lists"
            className="h-10 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-9 text-sm text-foreground placeholder:text-foreground-muted transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-foreground-muted hover:bg-surface-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {lists.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-soft-foreground">
            <FolderPlus className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-foreground">
            No lists yet
          </h2>
          <p className="mt-1 max-w-sm text-sm text-foreground-muted">
            Create lists like Work, Personal, or Study to group tasks and track
            completion per area.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create your first list
          </button>
        </div>
      ) : filteredLists.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-foreground">
            No matching lists
          </h2>
          <p className="mt-1 text-sm text-foreground-muted">
            No lists matched &ldquo;{search.trim()}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setSearch("")}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-hover"
          >
            Clear search
          </button>
        </div>
      ) : (
        <section
          aria-label="Your lists"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filteredLists.map((list) => (
            <ListCard
              key={list.id}
              list={list}
              onEdit={openEditModal}
              onAddTask={(listId) => setTaskModalListId(listId)}
            />
          ))}
        </section>
      )}

      <ListModal
        isOpen={listModalOpen}
        onClose={closeListModal}
        list={editingList}
      />

      <TaskModal
        isOpen={taskModalListId !== null}
        onClose={() => setTaskModalListId(null)}
        lists={lists}
        defaultListId={taskModalListId ?? undefined}
      />
    </div>
  );
}