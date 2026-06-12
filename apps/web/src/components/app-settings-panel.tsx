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
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
      <h2 className="text-lg font-semibold text-white">Print rules</h2>
      <label className="mt-4 flex items-start gap-3 text-sm text-zinc-300">
        <input
          type="checkbox"
          className="mt-1 accent-violet-500"
          checked={enabled}
          disabled={settingsQuery.isLoading || mutation.isPending}
          onChange={(event) => mutation.mutate(event.target.checked)}
        />
        <span>
          <span className="font-medium text-white">Require payment before print</span>
          <span className="mt-1 block text-zinc-500">
            Jobs must be fully paid before printing unless the operator overrides it.
          </span>
        </span>
      </label>
    </div>
  );
}
