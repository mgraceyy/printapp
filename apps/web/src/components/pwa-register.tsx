"use client";

import { useEffect, useState } from "react";

export function PwaRegister() {
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }

    let cancelled = false;

    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          if (!worker) return;

          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              if (!cancelled) {
                setUpdateReady(true);
              }
            }
          });
        });
      })
      .catch(() => {
        // Service worker registration is optional in local development.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!updateReady) {
    return null;
  }

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-4 shadow-xl md:inset-x-auto md:right-6">
      <p className="text-sm font-medium text-slate-900">A new version is ready.</p>
      <p className="mt-1 text-sm text-slate-500">
        Reload to use the latest PrintApp dashboard.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
      >
        Reload
      </button>
    </div>
  );
}