"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function AppSettingsPanel() {
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({
    queryKey: ["app-settings"],
    queryFn: api.getAppSettings,
  });

  const mutation = useMutation({
    mutationFn: (requirePaymentBeforePrint: boolean) =>
      api.updateAppSettings({ requirePaymentBeforePrint }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["app-settings"] });
    },
  });

  const enabled = settingsQuery.data?.requirePaymentBeforePrint ?? true;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Print rules</h2>
      <label className="mt-4 flex items-start gap-3 text-sm text-slate-700">
        <input
          type="checkbox"
          className="mt-1"
          checked={enabled}
          disabled={settingsQuery.isLoading || mutation.isPending}
          onChange={(event) => mutation.mutate(event.target.checked)}
        />
        <span>
          <span className="font-medium text-slate-900">
            Require payment before print
          </span>
          <span className="mt-1 block text-slate-500">
            When enabled, jobs must be fully paid before printing unless the
            operator overrides it in the print dialog.
          </span>
        </span>
      </label>
    </div>
  );
}