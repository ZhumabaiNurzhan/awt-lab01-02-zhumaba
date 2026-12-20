"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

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
  return <div><button disabled={busy} onClick={cancel} className="rounded border px-3 py-1">{busy ? "Cancelling…" : "Cancel enrollment"}</button>{error && <p role="alert" className="text-red-600">{error}</p>}</div>;
}
