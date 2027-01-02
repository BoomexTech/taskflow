"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import {
  BarChart3,
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Settings,
  X,
} from "lucide-react";
import { signOut } from "@/lib/auth/actions";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import type { ListWithCounts } from "@/lib/lists/types";
import { safeHexColor } from "@/lib/tasks/format";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
  { href: "/lists", label: "My Lists", shortLabel: "Lists", icon: FolderKanban },
  { href: "/analytics", label: "Analytics", shortLabel: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", shortLabel: "Settings", icon: Settings },
] as const;

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.trim() || "U";
  const parts = source.split(/[\s.@_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function BrandMark() {
  return (
    <Link href="/dashboard" className="inline-flex items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <CheckSquare className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="text-lg font-semibold tracking-tight text-foreground">
        TaskFlow
      </span>
    </Link>
  );
}

function SignOutSubmitButton({ compact = false }: { compact?: boolean }) {
  const { pending } = useFormStatus();

  if (compact) {
    return (
      <button
        type="submit"
        disabled={pending}
        aria-label="Sign out"
        title="Sign out"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/35 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogOut className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-medium text-foreground-secondary transition-colors hover:border-danger/30 hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/35 disabled:opacity-60"
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <LogOut className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{pending ? "Signing out..." : "Sign out"}</span>
    </button>
  );
}

interface SidebarContentProps {
  pathname: string;
  userEmail: string;
  displayName: string;
  initials: string;
  lists: ListWithCounts[];
  onNavigate?: () => void;
  showThemeToggle?: boolean;
}

function SidebarContent({
  pathname,
  userEmail,
  displayName,
  initials,
  lists,
  onNavigate,
  showThemeToggle = true,
}: SidebarContentProps) {
  const previewLists = lists.slice(0, 6);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <BrandMark />
        {showThemeToggle ? <ThemeToggle className="hidden lg:inline-flex" /> : null}
      </div>

      <nav
        aria-label="Primary"
        className="flex-1 space-y-6 overflow-y-auto px-3 pb-4"
      >
        <div className="space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isRouteActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  active
                    ? "bg-primary-soft text-primary-soft-foreground"
                    : "text-foreground-secondary hover:bg-surface-hover hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>

        <div className="space-y-2 border-t border-border pt-5">
          <div className="flex items-center justify-between px-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
              Lists
            </span>
            <Link
              href="/lists"
              onClick={onNavigate}
              className="text-xs font-medium text-primary-soft-foreground hover:underline"
            >
              Manage
            </Link>
          </div>

          {previewLists.length === 0 ? (
            <p className="px-3 py-1 text-xs text-foreground-muted">
              No lists yet.{" "}
              <Link
                href="/lists"
                onClick={onNavigate}
                className="font-medium text-primary-soft-foreground hover:underline"
              >
                Create one
              </Link>
            </p>
          ) : (
            <ul className="space-y-0.5">
              {previewLists.map((list) => (
                <li key={list.id}>
                  <Link
                    href={`/dashboard?listId=${encodeURIComponent(list.id)}`}
                    onClick={onNavigate}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: safeHexColor(list.color) }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{list.name}</span>
                    </span>
                    <span className="shrink-0 rounded-md bg-surface-muted px-1.5 py-0.5 text-xs font-medium text-foreground-muted tabular-nums">
                      {list.openTaskCount}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {lists.length > 6 ? (
            <Link
              href="/lists"
              onClick={onNavigate}
              className="block px-3 pt-1 text-xs font-medium text-foreground-muted transition-colors hover:text-foreground"
            >
              View all {lists.length} lists
            </Link>
          ) : null}
        </div>
      </nav>

      <div className="border-t border-border p-3">
        <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface-muted/60 p-2.5">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-xs font-semibold text-primary-soft-foreground"
            aria-hidden="true"
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">
              {displayName}
            </p>
            {userEmail ? (
              <p className="truncate text-xs text-foreground-muted">
                {userEmail}
              </p>
            ) : null}
          </div>
          <form action={signOut} className="hidden lg:block">
            <SignOutSubmitButton compact />
          </form>
        </div>

        <form action={signOut} className="mt-2.5 lg:hidden">
          <SignOutSubmitButton />
        </form>
      </div>
    </div>
  );
}

interface AppShellProps {
  userEmail: string;
  displayName: string;
  lists: ListWithCounts[];
  children: React.ReactNode;
}

export function AppShell({
  userEmail,
  displayName,
  lists,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const initials = getInitials(displayName, userEmail);

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="tf-sidebar hidden border-r border-border bg-surface lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        <SidebarContent
          pathname={pathname}
          userEmail={userEmail}
          displayName={displayName}
          initials={initials}
          lists={lists}
        />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur-sm lg:hidden">
        <BrandMark />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile slide-over drawer */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onMouseDown={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface shadow-xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="absolute right-4 top-5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:bg-surface-muted hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <SidebarContent
              pathname={pathname}
              userEmail={userEmail}
              displayName={displayName}
              initials={initials}
              lists={lists}
              showThemeToggle={false}
              onNavigate={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      ) : null}

      {/* Main page area */}
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          {NAV_ITEMS.map(({ href, shortLabel, icon: Icon }) => {
            const active = isRouteActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
                  active
                    ? "text-primary-soft-foreground"
                    : "text-foreground-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}