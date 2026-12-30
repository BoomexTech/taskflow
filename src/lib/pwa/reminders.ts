"use client";

export type ReminderTask = {
  id: string;
  title: string;
  dueDate: string | null; // ISO date or YYYY-MM-DD
  completed?: boolean;
};

const OPT_IN_KEY = "taskflow_reminders_enabled";
const SENT_KEY = "taskflow_reminders_sent_v1";

export function isRemindersSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getRemindersEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(OPT_IN_KEY) === "true";
}

export async function setRemindersEnabled(enabled: boolean): Promise<{
  enabled: boolean;
  permission: NotificationPermission | "unsupported";
}> {
  if (!isRemindersSupported()) {
    return { enabled: false, permission: "unsupported" };
  }

  if (!enabled) {
    localStorage.setItem(OPT_IN_KEY, "false");
    return { enabled: false, permission: Notification.permission };
  }

  let permission = Notification.permission;
  if (permission === "default") {
    permission = await Notification.requestPermission();
  }

  const allowed = permission === "granted";
  localStorage.setItem(OPT_IN_KEY, String(allowed));
  return { enabled: allowed, permission };
}

function getSentMap(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SENT_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveSentMap(map: Record<string, string>) {
  localStorage.setItem(SENT_KEY, JSON.stringify(map));
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function checkAndNotifyDueTasks(tasks: ReminderTask[]) {
  if (!isRemindersSupported() || !getRemindersEnabled()) return;
  if (Notification.permission !== "granted") return;

  const today = todayKey();
  const sent = getSentMap();
  let changed = false;

  const dueOrOverdue = tasks.filter((t) => {
    if (t.completed || !t.dueDate) return false;
    const dueDay = t.dueDate.slice(0, 10);
    return dueDay <= today && sent[t.id] !== today;
  });

  if (dueOrOverdue.length === 0) return;

  const reg =
    "serviceWorker" in navigator
      ? await navigator.serviceWorker.getRegistration()
      : undefined;

  for (const task of dueOrOverdue.slice(0, 3)) {
    const isOverdue = task.dueDate!.slice(0, 10) < today;
    const title = isOverdue ? "Overdue task" : "Task due today";
    const body = task.title;

    if (reg?.showNotification) {
      await reg.showNotification(title, {
        body,
        icon: "/icons/192",
        badge: "/icons/192",
        tag: `taskflow-due-${task.id}-${today}`,
        data: { url: "/dashboard" },
      });
    } else {
      new Notification(title, { body, icon: "/icons/192" });
    }

    sent[task.id] = today;
    changed = true;
  }

  if (changed) {
    saveSentMap(sent);
  }
}