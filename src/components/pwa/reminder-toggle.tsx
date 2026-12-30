"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import {
  getRemindersEnabled,
  isRemindersSupported,
  setRemindersEnabled,
} from "@/lib/pwa/reminders";

export function ReminderToggle() {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    const ok = isRemindersSupported();
    setSupported(ok);
    if (ok) {
      setEnabled(getRemindersEnabled() && Notification.permission === "granted");
    }
  }, []);

  async function handleToggle() {
    setStatusNote(null);
    const result = await setRemindersEnabled(!enabled);
    setEnabled(result.enabled);

    if (result.permission === "denied") {
      setStatusNote(
        "Notifications are blocked in your browser settings. Enable them for this site to receive reminders."
      );
    } else if (result.permission === "unsupported") {
      setStatusNote("This browser does not support notifications.");
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={handleToggle}
        className="inline-flex w-fit items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-hover"
      >
        {enabled ? (
          <Bell className="h-4 w-4 text-primary" />
        ) : (
          <BellOff className="h-4 w-4 text-foreground-muted" />
        )}
        {enabled ? "Due-date reminders: On" : "Enable due-date reminders"}
      </button>
      <p className="text-xs text-foreground-muted">
        {supported
          ? "Notifies you once per day for tasks due today or overdue while TaskFlow is open."
          : "Notifications unavailable in this browser."}
      </p>
      {statusNote && <p className="text-xs text-danger">{statusNote}</p>}
    </div>
  );
}