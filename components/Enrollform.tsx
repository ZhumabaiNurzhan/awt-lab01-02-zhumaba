"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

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
    {!signedIn ? <Link className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-indigo-700" href={`/login?next=${encodeURIComponent(`/courses/${courseId}`)}`}>Войти и записаться <ArrowRight className="size-4" /></Link> : enrollmentId ? <div className="flex flex-wrap items-center gap-3"><span className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-bold text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300"><CheckCircle2 className="size-4" />Ты записан на курс</span><button disabled={pending} onClick={cancel} className="min-h-10 rounded-xl px-3 text-xs font-bold text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-rose-400/10 dark:hover:text-rose-300">{pending ? "Отменяем…" : "Отписаться"}</button></div> : canEnroll ? <button disabled={pending} onClick={enroll} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-indigo-700 disabled:opacity-60">{pending ? "Записываем…" : "Записаться на курс"}{!pending ? <ArrowRight className="size-4" /> : null}</button> : null}
    {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-400/10 dark:text-rose-300">{error}</p>}
  </div>;
}
