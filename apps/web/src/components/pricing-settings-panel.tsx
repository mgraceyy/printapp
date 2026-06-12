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

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Pricing</h2>
          <p className="mt-1 text-sm text-slate-500">
            Rates used for automatic job totals. New jobs use B&amp;W A4 by default.
          </p>
        </div>
        {pricingQuery.data ? (
          <p className="text-xs text-slate-500">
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
          <span className="font-medium text-slate-700">B&amp;W per page</span>
          <input
            type="number"
            min="0"
            step="0.01"
            className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
            value={form.bwPerPage}
            onChange={(event) =>
              setForm((current) => ({ ...current, bwPerPage: event.target.value }))
            }
          />
          <span className="text-xs text-slate-500">
            Preview: {formatPhp(Number(form.bwPerPage) || 0)}
          </span>
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium text-slate-700">Color per page</span>
          <input
            type="number"
            min="0"
            step="0.01"
            className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
            value={form.colorPerPage}
            onChange={(event) =>
              setForm((current) => ({ ...current, colorPerPage: event.target.value }))
            }
          />
          <span className="text-xs text-slate-500">
            Preview: {formatPhp(Number(form.colorPerPage) || 0)}
          </span>
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium text-slate-700">4R photo</span>
          <input
            type="number"
            min="0"
            step="0.01"
            className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
            value={form.photo4r}
            onChange={(event) =>
              setForm((current) => ({ ...current, photo4r: event.target.value }))
            }
          />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium text-slate-700">5R photo</span>
          <input
            type="number"
            min="0"
            step="0.01"
            className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
            value={form.photo5r}
            onChange={(event) =>
              setForm((current) => ({ ...current, photo5r: event.target.value }))
            }
          />
        </label>
        <label className="grid gap-1.5 text-sm sm:col-span-2">
          <span className="font-medium text-slate-700">A4 photo</span>
          <input
            type="number"
            min="0"
            step="0.01"
            className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
            value={form.photoA4}
            onChange={(event) =>
              setForm((current) => ({ ...current, photoA4: event.target.value }))
            }
          />
        </label>

        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button
            type="submit"
            disabled={pricingQuery.isLoading || mutation.isPending}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {mutation.isPending ? "Saving..." : "Save pricing"}
          </button>
          {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
          {error ? <p className="text-sm text-rose-700">{error}</p> : null}
        </div>
      </form>
    </div>
  );
}