"use client";

import { useActionState, useEffect, useState } from "react";
import { AlertCircle, Check, Loader2, X } from "lucide-react";
import type { ActionResult } from "@/lib/auth/types";
import { createList, updateList } from "@/lib/lists/actions";
import type { ListRecord } from "@/lib/lists/types";
import { safeHexColor } from "@/lib/tasks/format";
import { LIST_ICON_OPTIONS } from "@/components/lists/list-icon";

const DEFAULT_COLOR = "#3454e8";

const LIST_COLOR_PRESETS = [
  { value: "#3454e8", label: "Royal blue" },
  { value: "#6366f1", label: "Indigo" },
  { value: "#0284c7", label: "Sky" },
  { value: "#059669", label: "Emerald" },
  { value: "#d97706", label: "Amber" },
  { value: "#e11d48", label: "Rose" },
  { value: "#7c3aed", label: "Violet" },
  { value: "#475569", label: "Slate" },
] as const;

interface ListModalFormProps {
  list?: ListRecord | null;
  onClose: () => void;
}

function ListModalForm({ list, onClose }: ListModalFormProps) {
  const isEditing = Boolean(list);

  const [name, setName] = useState(list?.name ?? "");
  const [description, setDescription] = useState(list?.description ?? "");
  const [color, setColor] = useState(
    safeHexColor(list?.color ?? DEFAULT_COLOR, DEFAULT_COLOR).toLowerCase()
  );
  const [icon, setIcon] = useState(list?.icon ?? "folder");

  const submitAction = async (
    prevState: ActionResult<ListRecord> | null,
    formData: FormData
  ): Promise<ActionResult<ListRecord>> => {
    const result = isEditing
      ? await updateList(prevState, formData)
      : await createList(prevState, formData);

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
  const nameError = fieldErrors?.name?.[0];
  const descriptionError = fieldErrors?.description?.[0];
  const colorError = fieldErrors?.color?.[0];
  const iconError = fieldErrors?.icon?.[0];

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
        aria-labelledby="list-modal-title"
        className="flex max-h-[92vh] w-full flex-col rounded-t-3xl border border-border bg-surface shadow-2xl sm:max-w-lg sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2
              id="list-modal-title"
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              {isEditing ? "Edit list" : "New list"}
            </h2>
            <p className="text-xs text-foreground-muted">
              {isEditing
                ? "Update this list's name, description, color, or icon."
                : "Group related tasks into a focused list."}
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
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6"
        >
          {list ? <input type="hidden" name="id" value={list.id} /> : null}
          <input type="hidden" name="color" value={color} />
          <input type="hidden" name="icon" value={icon} />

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
              htmlFor="list-name"
              className="block text-sm font-medium text-foreground"
            >
              List name <span className="text-danger">*</span>
            </label>
            <input
              id="list-name"
              name="name"
              type="text"
              required
              autoFocus
              maxLength={50}
              placeholder="e.g., Work, Errands, Exam Prep"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "list-name-error" : undefined}
              className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-muted transition-colors focus:outline-none focus:ring-2 ${
                nameError
                  ? "border-danger focus:border-danger focus:ring-danger/25"
                  : "border-border-strong focus:border-primary focus:ring-primary/25"
              }`}
            />
            <div className="flex items-center justify-between gap-2">
              {nameError ? (
                <p id="list-name-error" className="text-xs text-danger">
                  {nameError}
                </p>
              ) : (
                <span />
              )}
              <span className="text-xs text-foreground-muted tabular-nums">
                {name.length}/50
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="list-description"
              className="block text-sm font-medium text-foreground"
            >
              Description
            </label>
            <textarea
              id="list-description"
              name="description"
              rows={2}
              maxLength={200}
              placeholder="Optional short note about what belongs here..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              aria-invalid={Boolean(descriptionError)}
              aria-describedby={
                descriptionError ? "list-description-error" : undefined
              }
              className={`w-full resize-none rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-muted transition-colors focus:outline-none focus:ring-2 ${
                descriptionError
                  ? "border-danger focus:border-danger focus:ring-danger/25"
                  : "border-border-strong focus:border-primary focus:ring-primary/25"
              }`}
            />
            <div className="flex items-center justify-between gap-2">
              {descriptionError ? (
                <p id="list-description-error" className="text-xs text-danger">
                  {descriptionError}
                </p>
              ) : (
                <span />
              )}
              <span className="text-xs text-foreground-muted tabular-nums">
                {description.length}/200
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-foreground">
              Color
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              {LIST_COLOR_PRESETS.map((preset) => {
                const selected = color === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setColor(preset.value)}
                    aria-label={`Select ${preset.label} color`}
                    aria-pressed={selected}
                    title={preset.label}
                    style={{ backgroundColor: preset.value }}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl text-white transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                      selected
                        ? "ring-2 ring-foreground/40 ring-offset-2 ring-offset-surface"
                        : ""
                    }`}
                  >
                    {selected ? (
                      <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}

              <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-border-strong bg-surface px-2.5 text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-hover">
                <input
                  type="color"
                  value={color}
                  onChange={(event) =>
                    setColor(event.target.value.toLowerCase())
                  }
                  aria-label="Choose custom color"
                  className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono uppercase">{color}</span>
              </label>
            </div>
            {colorError ? (
              <p className="text-xs text-danger">{colorError}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-foreground">
              Icon
            </span>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-9">
              {LIST_ICON_OPTIONS.map(({ value, label, icon: Icon }) => {
                const selected = icon === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setIcon(value)}
                    aria-label={label}
                    aria-pressed={selected}
                    title={label}
                    className={`flex h-10 items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                      selected
                        ? "border-primary bg-primary-soft text-primary-soft-foreground"
                        : "border-border bg-surface text-foreground-secondary hover:bg-surface-hover hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            {iconError ? (
              <p className="text-xs text-danger">{iconError}</p>
            ) : null}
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
                <span>{isEditing ? "Save changes" : "Create list"}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ListModalProps {
  isOpen: boolean;
  onClose: () => void;
  list?: ListRecord | null;
}

export function ListModal({ isOpen, onClose, list }: ListModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <ListModalForm
      key={list ? `edit-${list.id}` : "new-list"}
      list={list}
      onClose={onClose}
    />
  );
}