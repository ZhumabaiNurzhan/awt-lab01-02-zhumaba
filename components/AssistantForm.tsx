"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

type Source = { courseId: string; title: string; score?: number; reason?: string };

export default function AssistantForm() {
  const [mode, setMode] = useState<"search" | "recommend" | "ask">("search");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [results, setResults] = useState<Source[]>([]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setAnswer(null); setResults([]);
    try {
      const response = await fetch(`/api/assistant?${new URLSearchParams({ mode, q: input.trim() })}`, { method: "POST" });
      if (!response.ok) throw new Error(response.status === 401 ? "Please sign in first." : "Assistant unavailable. Please try again.");
      const data = await response.json();
      if (mode === "search") setResults(data);
      else if (mode === "ask") { setAnswer(data.answer); setResults(data.sources); }
      else {
        const recommendations = await Promise.all(data.recommendations.map(async (item: { courseId: string; reason: string }) => {
          const courseResponse = await fetch(`/api/catalog/${encodeURIComponent(item.courseId)}`);
          const course = courseResponse.ok ? await courseResponse.json() as { title: string } : null;
          return { courseId: item.courseId, title: course?.title ?? item.courseId, reason: item.reason };
        }));
        setResults(recommendations);
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Request failed."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="space-y-4 rounded-xl border p-5">
    <label className="block">Mode <select value={mode} onChange={e => { setMode(e.target.value as typeof mode); setResults([]); setAnswer(null); setError(""); }} className="rounded border p-2">
      <option value="search">Search</option><option value="recommend">Recommendations</option><option value="ask">Ask catalog</option>
    </select></label>
    <label className="block">Your topic or question <input required minLength={mode === "search" ? 2 : 3} maxLength={mode === "search" ? 200 : 500} value={input} onChange={e => setInput(e.target.value)} className="block w-full rounded border p-2" /></label>
    <button disabled={busy} className="rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-50">{busy ? "Loading…" : "Submit"}</button>
    {error && <p role="alert">{error}</p>}
    <div aria-live="polite">
      {answer && <p>{answer}</p>}
      {!busy && !error && answer !== null && !results.length && <p>No matching courses.</p>}
      {!busy && !error && answer === null && results.length === 0 && <p>Enter a topic and run a search to see matching courses.</p>}
    </div>
    {results.length > 0 && <ul className="list-disc space-y-2 pl-5">{results.map(item => <li key={item.courseId}>
      <Link className="underline" href={`/courses/${item.courseId}`}>{item.title}</Link>
      {item.reason && <span> — {item.reason}</span>}
      {typeof item.score === "number" && <span className="text-slate-500"> — relevance {Math.round(item.score * 100)}%</span>}
    </li>)}</ul>}
  </form>;
}
