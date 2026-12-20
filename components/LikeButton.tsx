"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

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
  return <div>
    {signedIn ? <button disabled={pending} onClick={handleClick} className="rounded-md border border-slate-300 px-3 py-1">{pending ? "Liking…" : "Like course"}</button> : <Link className="underline" href={`/login?next=${encodeURIComponent(`/courses/${courseId}`)}`}>Sign in to like</Link>}
    {failed && <p role="alert" className="text-red-600">Failed to like the course</p>}
  </div>;
}
