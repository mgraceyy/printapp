"use client";

import type { JobDetail } from "@printapp/types";
import { useState } from "react";
import { getJobFileUrl } from "@/lib/api";

interface FilePreviewProps {
  job: JobDetail;
}

export function FilePreview({ job }: FilePreviewProps) {
  const [zoom, setZoom] = useState(100);
  const fileUrl = getJobFileUrl(job.id);
  const scale = zoom / 100;

  return (
    <div
      id="preview"
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">File preview</h2>
          <p className="text-sm text-slate-500">{job.filename}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((current) => Math.max(current - 25, 50))}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            −
          </button>
          <span className="min-w-16 text-center text-sm font-medium text-slate-700">
            {zoom}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((current) => Math.min(current + 25, 200))}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            +
          </button>
        </div>
      </div>

      <div className="mt-4 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div
          className="origin-top-left"
          style={{ transform: `scale(${scale})`, width: `${100 / scale}%` }}
        >
          {job.fileType === "PDF" ? (
            <iframe
              src={fileUrl}
              title={job.filename}
              className="h-[70vh] w-full rounded-lg bg-white shadow-sm"
            />
          ) : (
            <div className="flex min-h-64 items-center justify-center">
              <img
                src={fileUrl}
                alt={job.filename}
                className="max-h-[70vh] object-contain"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}