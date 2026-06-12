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
      <header className="rounded-2xl border border-zinc-800 bg-zinc-900 px-6 py-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            {backHref ? (
              <Link
                href={backHref}
                className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
              >
                <span aria-hidden="true">←</span>
                Back to queue
              </Link>
            ) : (
              <p className="text-xs font-medium uppercase tracking-widest text-violet-400">
                PrintShop
              </p>
            )}
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white md:text-3xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>
            ) : null}
          </div>
        </div>
      </header>
      {children}
    </main>
  );
}
