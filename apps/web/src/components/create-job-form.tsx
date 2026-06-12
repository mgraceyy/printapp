"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { api } from "@/lib/api";

export function CreateJobForm() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [customerName, setCustomerName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const mutation = useMutation({
    mutationFn: () => {
      if (!selectedFile) {
        throw new Error("Please choose a file to upload.");
      }
      return api.uploadJob(customerName, selectedFile);
    },
    onSuccess: async () => {
      setCustomerName("");
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      await queryClient.invalidateQueries({ queryKey: ["jobs"] });
      await queryClient.invalidateQueries({ queryKey: ["metrics"] });
    },
  });

  return (
    <form
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        mutation.mutate();
      }}
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900">New print job</h2>
        <p className="text-sm text-slate-500">
          Upload a PDF or image. Page count is detected automatically for PDFs.
        </p>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <input
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none ring-blue-500 focus:ring-2"
          placeholder="Customer name"
          value={customerName}
          onChange={(event) => setCustomerName(event.target.value)}
          required
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700"
          onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
          required
        />
      </div>
      {selectedFile ? (
        <p className="mt-3 text-sm text-slate-600">
          Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
        </p>
      ) : null}
      <div className="mt-4 flex items-center gap-3">
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
        >
          {mutation.isPending ? "Uploading..." : "Upload & create job"}
        </button>
        {mutation.isError ? (
          <p className="text-sm text-rose-600">
            {(mutation.error as Error).message}
          </p>
        ) : null}
      </div>
    </form>
  );
}