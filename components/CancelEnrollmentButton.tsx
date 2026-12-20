"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { X } from "lucide-react";

export default function CancelEnrollmentButton({ enrollmentId }: { enrollmentId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function cancel() {
    if (!window.confirm("Cancel this enrollment?")) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/enrollments/${encodeURIComponent(enrollmentId)}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not cancel enrollment");
      router.refresh();
    } catch { setError("Could not cancel enrollment. Try again."); }
    finally { setBusy(false); }
  }
  return <div className="text-right"><button disabled={busy} onClick={cancel} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-rose-400/10 dark:hover:text-rose-300">{busy ? "Отменяем…" : <><X className="size-3.5" /> Отписаться</>}</button>{error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}</div>;
}
