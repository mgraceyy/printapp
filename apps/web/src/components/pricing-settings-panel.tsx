"use client";

import type { PricingSettings } from "@printapp/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatPhp } from "@/lib/format";

function toFormState(settings: PricingSettings) {
  return {
    bwPerPage: String(settings.bwPerPage),
    colorPerPage: String(settings.colorPerPage),
    photo4r: String(settings.photo4r),
    photo5r: String(settings.photo5r),
    photoA4: String(settings.photoA4),
  };
}

export function PricingSettingsPanel() {
  const queryClient = useQueryClient();
  const pricingQuery = useQuery({
    queryKey: ["pricing"],
    queryFn: api.getPricing,
  });

  const [form, setForm] = useState({
    bwPerPage: "2",
    colorPerPage: "10",
    photo4r: "15",
    photo5r: "25",
    photoA4: "50",
  });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (pricingQuery.data) {
      setForm(toFormState(pricingQuery.data));
    }
  }, [pricingQuery.data]);

  const mutation = useMutation({
    mutationFn: () =>
      api.updatePricing({
        bwPerPage: Number(form.bwPerPage),
        colorPerPage: Number(form.colorPerPage),
        photo4r: Number(form.photo4r),
        photo5r: Number(form.photo5r),
        photoA4: Number(form.photoA4),
      }),
    onSuccess: async (settings) => {
      setForm(toFormState(settings));
      setMessage("Pricing updated.");
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["pricing"] });
    },
    onError: (mutationError: Error) => {
      setMessage(null);
      setError(mutationError.message);
    },
  });

  const inputClass =
    "rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-white outline-none ring-violet-500 focus:ring-2";

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Pricing</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Rates used for automatic job totals.
          </p>
        </div>
        {pricingQuery.data ? (
          <p className="text-xs text-zinc-600">
            Updated {new Date(pricingQuery.data.updatedAt).toLocaleString("en-PH")}
          </p>
        ) : null}
      </div>

      <form
        className="mt-4 grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
      >
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium text-zinc-400">B&amp;W per page</span>
          <input
            type="number"
            min="0"
            step="0.01"
            className={inputClass}
            value={form.bwPerPage}
            onChange={(event) =>
              setForm((current) => ({ ...current, bwPerPage: event.target.value }))
            }
          />
          <span className="text-xs text-zinc-600">
            {formatPhp(Number(form.bwPerPage) || 0)}
          </span>
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium text-zinc-400">Color per page</span>
          <input
            type="number"
            min="0"
            step="0.01"
            className={inputClass}
            value={form.colorPerPage}
            onChange={(event) =>
              setForm((current) => ({ ...current, colorPerPage: event.target.value }))
            }
          />
          <span className="text-xs text-zinc-600">
            {formatPhp(Number(form.colorPerPage) || 0)}
          </span>
        </label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button
            type="submit"
            disabled={pricingQuery.isLoading || mutation.isPending}
            className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500 disabled:opacity-60"
          >
            {mutation.isPending ? "Saving..." : "Save pricing"}
          </button>
          {message ? <p className="text-sm text-emerald-400">{message}</p> : null}
          {error ? <p className="text-sm text-rose-400">{error}</p> : null}
        </div>
      </form>
    </div>
  );
}
