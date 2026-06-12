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
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Printers</h2>
          <p className="text-sm text-slate-500">
            Synced from PrintNode when an API key is configured.
          </p>
        </div>
        <button
          type="button"
          onClick={() => printersQuery.refetch()}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>

      {printersQuery.isLoading ? (
        <p className="mt-4 text-sm text-slate-500">Loading printers...</p>
      ) : null}

      {printers.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          No printers found. Install the PrintNode agent on your print PC and add
          your Canon/Epson printers there.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {printers.map((printer) => (
            <li
              key={printer.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-slate-900">
                  {printer.printerName}
                  {printer.isDefault ? (
                    <span className="ml-2 rounded-full bg-slate-900 px-2 py-0.5 text-xs text-white">
                      Default
                    </span>
                  ) : null}
                </p>
                <p className="text-slate-500">
                  {printer.computerName ? `${printer.computerName} · ` : ""}
                  {printer.state ?? "unknown"}
                </p>
              </div>
              {!printer.isDefault ? (
                <button
                  type="button"
                  disabled={setDefaultMutation.isPending}
                  onClick={() => setDefaultMutation.mutate(printer.id)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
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