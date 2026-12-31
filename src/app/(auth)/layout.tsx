import Link from "next/link";
import { BarChart3, ListTodo, ShieldCheck } from "lucide-react";
import { AuthLogo } from "@/components/auth/auth-ui";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const HIGHLIGHTS = [
  {
    icon: ListTodo,
    title: "Organized lists & tasks",
    description: "Group work by list, priority, and due date without clutter.",
  },
  {
    icon: BarChart3,
    title: "Actionable analytics",
    description: "Track weekly deltas, streaks, and your peak completion days.",
  },
  {
    icon: ShieldCheck,
    title: "Private by default",
    description: "Row-level security ensures only you can read or edit your data.",
  },
] as const;

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-12">
      <aside className="relative hidden flex-col justify-between bg-primary p-10 text-primary-foreground dark:border-r dark:border-border dark:bg-surface dark:text-foreground lg:col-span-5 lg:flex">
        <Link href="/login" className="w-fit">
          <AuthLogo inverted />
        </Link>

        <div className="max-w-md space-y-8">
          <div className="space-y-3">
            <h2 className="text-3xl font-semibold leading-tight tracking-tight">
              Plan clearly. Do more.
            </h2>
            <p className="text-sm leading-6 text-white/80 dark:text-foreground-muted">
              A calm workspace for daily tasks, structured lists, and honest
              progress metrics—ready in light or dark mode.
            </p>
          </div>

          <ul className="space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
              <li
                key={title}
                className="flex items-start gap-3.5 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 dark:bg-surface-muted dark:ring-border"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white dark:bg-primary-soft dark:text-primary-soft-foreground">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="text-xs leading-5 text-white/75 dark:text-foreground-muted">
                    {description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-white/65 dark:text-foreground-muted">
          TaskFlow &mdash; Personal task management &amp; analytics
        </p>
      </aside>

      <div className="flex min-h-screen flex-col lg:col-span-7">
        <header className="flex items-center justify-between px-6 py-5 lg:justify-end lg:px-10">
          <Link href="/login" className="lg:hidden">
            <AuthLogo />
          </Link>
          <ThemeToggle />
        </header>

        <section className="space-y-3 px-6 pt-1 pb-2 lg:hidden">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Plan clearly. Do more.
            </h1>
            <p className="text-xs leading-5 text-foreground-muted">
              A calm workspace for daily tasks, structured lists, and honest
              progress metrics—ready in light or dark mode.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {HIGHLIGHTS.map(({ icon: Icon, title }) => (
              <span
                key={title}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground-muted"
              >
                <Icon className="h-3 w-3 text-primary" aria-hidden="true" />
                {title}
              </span>
            ))}
          </div>
        </section>

        <main className="flex flex-1 items-center justify-center px-6 pb-24 pt-4 lg:pb-12">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}