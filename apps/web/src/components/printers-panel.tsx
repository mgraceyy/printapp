"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function PrintersPanel() {
  const queryClient = useQueryClient();
  const printersQuery = useQuery({
    queryKey: ["printers"],
    queryFn: api.getPrinters,
  });

  const setDefaultMutation = useMutation({
    mutationFn: (printerId: string) => api.setDefaultPrinter(printerId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["printers"] });
    },
  });

  const printers = printersQuery.data ?? [];

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Printers</h2>
          <p className="text-sm text-zinc-500">
            Synced from PrintNode when an API key is configured.
          </p>
        </div>
        <button
          type="button"
          onClick={() => printersQuery.refetch()}
          className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-sm text-zinc-300 transition hover:bg-zinc-700"
        >
          Refresh
        </button>
      </div>

      {printersQuery.isLoading ? (
        <p className="mt-4 text-sm text-zinc-500">Loading printers...</p>
      ) : null}

      {printers.length === 0 && !printersQuery.isLoading ? (
        <p className="mt-4 text-sm text-zinc-500">
          No printers found. Install the PrintNode agent on your print PC first.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-zinc-800 rounded-xl border border-zinc-700 overflow-hidden">
          {printers.map((printer) => (
            <li
              key={printer.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-white">
                  {printer.printerName}
                  {printer.isDefault ? (
                    <span className="ml-2 rounded-full bg-violet-500/20 px-2 py-0.5 text-xs text-violet-400">
                      Default
                    </span>
                  ) : null}
                </p>
                <p className="text-zinc-500">
                  {printer.computerName ? `${printer.computerName} · ` : ""}
                  {printer.state ?? "unknown"}
                </p>
              </div>
              {!printer.isDefault ? (
                <button
                  type="button"
                  disabled={setDefaultMutation.isPending}
                  onClick={() => setDefaultMutation.mutate(printer.id)}
                  className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-60"
                >
                  Set default
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
