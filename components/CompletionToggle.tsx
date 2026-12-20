"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CompletionToggle({ lessonId, completed }: { lessonId: number; completed: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function update() {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/lessons/${lessonId}/progress`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ completed: !completed }),
      });
      if (!response.ok) throw new Error("Could not update progress.");
      router.refresh();
    } catch { setError("Could not update progress. Please try again."); }
    finally { setBusy(false); }
  }
  return <div><button onClick={update} disabled={busy} className="rounded border px-4 py-2">{busy ? "Saving…" : completed ? "Mark incomplete" : "Mark completed"}</button>{error && <p role="alert">{error}</p>}</div>;
}
