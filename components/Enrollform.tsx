"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";

export function EnrollForm({ courseId, signedIn, canEnroll, enrollmentId }: {
  courseId: string; signedIn: boolean; canEnroll: boolean; enrollmentId: number | null;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function enroll() {
    setPending(true); setError("");
    try {
      const response = await fetch("/api/enrollments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courseId }) });
      if (!response.ok) throw new Error(response.status === 409 ? "You are already enrolled" : "Could not enroll");
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not enroll"); }
    finally { setPending(false); }
  }
  async function cancel() {
    if (!enrollmentId || !window.confirm("Cancel this enrollment?")) return;
    setPending(true); setError("");
    try {
      const response = await fetch(`/api/enrollments/${enrollmentId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not cancel enrollment");
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not cancel enrollment"); }
    finally { setPending(false); }
  }
  return <div className="space-y-2">
    {!signedIn ? <Link className="inline-block rounded border px-4 py-2" href={`/login?next=${encodeURIComponent(`/courses/${courseId}`)}`}>Sign in to enroll</Link> : enrollmentId ? <button disabled={pending} onClick={cancel} className="rounded border px-4 py-2">{pending ? "Working…" : "Cancel enrollment"}</button> : canEnroll ? <button disabled={pending} onClick={enroll} className="rounded border px-4 py-2">{pending ? "Enrolling…" : "Enroll"}</button> : null}
    {error && <p role="alert" className="text-red-600">{error}</p>}
  </div>;
}
