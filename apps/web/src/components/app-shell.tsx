import Link from "next/link";

interface AppShellProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  children: React.ReactNode;
}

export function AppShell({ title, subtitle, backHref, children }: AppShellProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
      <header className="rounded-3xl bg-slate-900 px-6 py-6 text-white shadow-lg md:py-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            {backHref ? (
              <Link
                href={backHref}
                className="inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-white"
              >
                <span aria-hidden="true">←</span>
                Back to dashboard
              </Link>
            ) : (
              <p className="text-sm uppercase tracking-[0.2em] text-slate-300">
                PrintApp MVP
              </p>
            )}
            <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-4xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-2 max-w-2xl text-sm text-slate-300 md:text-base">
                {subtitle}
              </p>
            ) : null}
          </div>
          {!backHref ? (
            <Link
              href="/"
              className="inline-flex w-fit rounded-xl border border-slate-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Dashboard
            </Link>
          ) : null}
        </div>
      </header>
      {children}
    </main>
  );
}