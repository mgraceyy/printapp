"use client";

import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { api } from "@/lib/api";
import { saveFile } from "@/lib/file-store";

interface CreateJobFormProps {
  onSuccess?: () => void;
}

export function CreateJobForm({ onSuccess }: CreateJobFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!selectedFile) throw new Error("Please select a file.");
      const job = await api.uploadJob("", selectedFile);
      await saveFile(job.id, selectedFile);
      return job;
    },
    onSuccess: () => {
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      onSuccess?.();
    },
  });

  return (
    <form
      className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate();
      }}
    >
      <h2 className="text-lg font-semibold text-white">Upload file</h2>
      <p className="mt-0.5 text-sm text-zinc-500">PDF, JPG, or PNG · Max 20 MB</p>

      <div
        className={`mt-4 rounded-xl border-2 border-dashed transition cursor-pointer ${
          dragOver
            ? "border-violet-500 bg-violet-500/5"
            : selectedFile
            ? "border-emerald-500/50 bg-emerald-500/5"
            : "border-zinc-700 hover:border-zinc-500"
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files[0];
          if (file) setSelectedFile(file);
        }}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          className="sr-only"
          onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
        />
        <div className="p-6 text-center select-none">
          {selectedFile ? (
            <>
              <p className="font-medium text-emerald-400">{selectedFile.name}</p>
              <p className="mt-1 text-sm text-zinc-500">
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB · Click to change
              </p>
            </>
          ) : (
            <>
              <p className="text-zinc-400">Drop file here or click to browse</p>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="submit"
          disabled={mutation.isPending || !selectedFile}
          className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {mutation.isPending ? "Uploading..." : "Upload & add to queue"}
        </button>
        {mutation.isSuccess ? (
          <p className="text-sm text-emerald-400">Added to queue.</p>
        ) : null}
        {mutation.isError ? (
          <p className="text-sm text-rose-400">{(mutation.error as Error).message}</p>
        ) : null}
      </div>
    </form>
  );
}
