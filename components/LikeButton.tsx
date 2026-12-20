"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Heart } from "lucide-react";

export function LikeButton({ courseId, signedIn }: { courseId: string; signedIn: boolean }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  async function handleClick() {
    setFailed(false); setPending(true);
    try {
      const res = await fetch(`/api/courses/${encodeURIComponent(courseId)}/like`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to like");
      router.refresh();
    } catch { setFailed(true); }
    finally { setPending(false); }
  }
  return <div className="space-y-1">
    {signedIn ? <button aria-label="Нравится курс" disabled={pending} onClick={handleClick} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-200 bg-white px-3.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-400/20 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-400/10">{pending ? <span className="size-4 animate-pulse">♥</span> : <Heart className="size-4" />}Нравится курс</button> : <Link className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-sm font-bold text-slate-600 transition hover:border-rose-200 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 dark:hover:text-rose-300" href={`/login?next=${encodeURIComponent(`/courses/${courseId}`)}`}><Heart className="size-4" />Войти, чтобы поставить отметку</Link>}
    {failed && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">Не удалось отметить курс. Попробуй ещё раз.</p>}
  </div>;
}
