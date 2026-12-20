"use client";

import { useState } from "react";

export default function LessonPlayer({ source }: { source: string }) {
  const [failed, setFailed] = useState(false);
  return <div className="space-y-2">
    <video controls preload="metadata" className="aspect-video w-full rounded-xl bg-slate-900" onError={() => setFailed(true)}>
      <source src={source} />
      Your browser does not support video playback.
    </video>
    {failed && <p role="alert" className="text-red-600">Could not load this video. Check your connection and try again.</p>}
  </div>;
}
