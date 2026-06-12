"use client";

import type { JobDetail } from "@printapp/types";
import { useEffect, useState } from "react";
import { getJobFileUrl } from "@/lib/api";
import { getFile } from "@/lib/file-store";

interface FilePreviewProps {
  job: JobDetail;
}

export function FilePreview({ job }: FilePreviewProps) {
  const [zoom, setZoom] = useState(100);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const fileUrl = getJobFileUrl(job.id);
  const scale = zoom / 100;

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    setLoading(true);
    setFetchError(null);
    setBlobUrl(null);

    async function load() {
      try {
        const localFile = await getFile(job.id);
        if (cancelled) return;

        if (localFile) {
          objectUrl = URL.createObjectURL(localFile);
          setBlobUrl(objectUrl);
          setLoading(false);
          return;
        }

        const token = process.env.NEXT_PUBLIC_DASHBOARD_ACCESS_TOKEN ?? "";
        const headers = new Headers();
        if (token) headers.set("x-dashboard-token", token);
        const r = await fetch(fileUrl, { headers });
        if (cancelled) return;
        if (!r.ok) throw new Error(`File not available — it may only exist on the device it was uploaded from.`);
        const blob = await r.blob();
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setFetchError((err as Error).message);
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [job.id, fileUrl]);

  return (
    <div
      id="preview"
      className="scroll-mt-24 rounded-2xl border border-zinc-800 bg-zinc-900 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">File preview</h2>
          <p className="text-sm text-zinc-500">{job.filename}</p>
        </div>
        {blobUrl ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(z - 25, 50))}
              className="rounded-lg border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 transition hover:bg-zinc-800"
            >
              −
            </button>
            <span className="min-w-16 text-center text-sm font-medium text-zinc-300">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(z + 25, 200))}
              className="rounded-lg border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 transition hover:bg-zinc-800"
            >
              +
            </button>
          </div>
        ) : null}
      </div>

      <div className="mt-4 overflow-auto rounded-xl border border-zinc-700 bg-zinc-950 p-4">
        {loading ? (
          <div className="flex min-h-48 items-center justify-center text-zinc-500">
            Loading preview...
          </div>
        ) : fetchError ? (
          <div className="flex min-h-48 items-center justify-center text-sm text-rose-400">
            {fetchError}
          </div>
        ) : blobUrl ? (
          <div
            className="origin-top-left"
            style={{ transform: `scale(${scale})`, width: `${100 / scale}%` }}
          >
            {job.fileType === "PDF" ? (
              <iframe
                src={blobUrl}
                title={job.filename}
                className="h-[70vh] w-full rounded-lg bg-white shadow-sm"
              />
            ) : (
              <div className="flex min-h-64 items-center justify-center">
                <img
                  src={blobUrl}
                  alt={job.filename}
                  className="max-h-[70vh] object-contain"
                />
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
