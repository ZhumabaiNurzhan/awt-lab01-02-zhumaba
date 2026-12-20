"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type Lesson = { id: number; position: number; title: string; description: string; durationSeconds: number; isPreview: boolean; hasVideo: boolean; videoType: string | null; videoSize: number | null };
type Course = { id: string; title: string; description: string; credits: number; isElective: boolean; level: string; lessons: Lesson[] };

async function send(url: string, method: string, body?: unknown) {
  const response = await fetch(url, { method, ...(body instanceof File ? { body } : body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) });
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { detail?: string; title?: string } | null;
    throw new Error(payload?.detail ?? payload?.title ?? `Request failed (${response.status})`);
  }
}

export default function AdminCourses({ initialCourses }: { initialCourses: Course[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<void>, message: string) {
    setBusy(true); setError(""); setNotice("");
    try { await action(); setNotice(message); router.refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Request failed"); }
    finally { setBusy(false); }
  }
  function values(event: FormEvent<HTMLFormElement>) {
    return new FormData(event.currentTarget);
  }
  function courseBody(form: FormData) {
    return { title: String(form.get("title") ?? ""), description: String(form.get("description") ?? ""), credits: Number(form.get("credits")), isElective: form.get("isElective") === "on", level: String(form.get("level")) };
  }
  return <section className="mx-auto max-w-5xl space-y-8 p-6">
    <h1 className="text-3xl font-bold">Course administration</h1>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-700">{error}</p>}
    {notice && <p role="status" className="rounded bg-green-50 p-3 text-green-800">{notice}</p>}
    <form className="grid gap-3 rounded-xl border p-4 md:grid-cols-2" onSubmit={event => { event.preventDefault(); const form = values(event); void run(async () => { await send("/api/admin/courses", "POST", { id: form.get("id"), ...courseBody(form) }); }, "Course created"); }}>
      <h2 className="text-xl font-semibold md:col-span-2">New course</h2>
      <label>Slug<input name="id" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={64} className="mt-1 w-full rounded border p-2" /></label>
      <label>Title<input name="title" required minLength={3} maxLength={120} className="mt-1 w-full rounded border p-2" /></label>
      <label>Description<textarea name="description" maxLength={2000} className="mt-1 w-full rounded border p-2" /></label>
      <label>Level<select name="level" className="mt-1 w-full rounded border p-2"><option>beginner</option><option>intermediate</option><option>advanced</option></select></label>
      <label>Credits<input name="credits" type="number" min={1} defaultValue={3} required className="mt-1 w-full rounded border p-2" /></label>
      <label className="flex items-center gap-2"><input name="isElective" type="checkbox" />Elective</label>
      <button disabled={busy} className="rounded bg-blue-700 px-4 py-2 text-white md:col-span-2">Create course</button>
    </form>
    {initialCourses.map(course => <article key={course.id} className="space-y-4 rounded-xl border p-4">
      <form className="grid gap-3 md:grid-cols-2" onSubmit={event => { event.preventDefault(); const form = values(event); void run(async () => { await send(`/api/admin/courses/${encodeURIComponent(course.id)}`, "PUT", courseBody(form)); }, "Course updated"); }}>
        <h2 className="text-xl font-semibold md:col-span-2">{course.title} <span className="text-sm font-normal text-slate-500">({course.id})</span></h2>
        <label>Title<input name="title" required minLength={3} maxLength={120} defaultValue={course.title} className="mt-1 w-full rounded border p-2" /></label>
        <label>Level<select name="level" defaultValue={course.level} className="mt-1 w-full rounded border p-2"><option>beginner</option><option>intermediate</option><option>advanced</option></select></label>
        <label>Description<textarea name="description" maxLength={2000} defaultValue={course.description} className="mt-1 w-full rounded border p-2" /></label>
        <label>Credits<input name="credits" type="number" min={1} defaultValue={course.credits} className="mt-1 w-full rounded border p-2" /></label>
        <label className="flex items-center gap-2"><input name="isElective" type="checkbox" defaultChecked={course.isElective} />Elective</label>
        <button disabled={busy} className="rounded border px-4 py-2">Save course</button>
        <button type="button" disabled={busy} className="rounded border border-red-400 px-4 py-2 text-red-700" onClick={() => { if (window.confirm(`Delete ${course.title}?`)) void run(() => send(`/api/admin/courses/${encodeURIComponent(course.id)}`, "DELETE"), "Course deleted"); }}>Delete course</button>
      </form>
      <h3 className="font-semibold">Lessons</h3>
      <ul className="space-y-2">{course.lessons.map(lesson => <li key={lesson.id} className="rounded border p-3">
        <form className="grid gap-2 md:grid-cols-4" onSubmit={event => { event.preventDefault(); const form = values(event); void run(() => send(`/api/admin/lessons/${lesson.id}`, "PUT", { position: Number(form.get("position")), title: form.get("title"), description: form.get("description"), durationSeconds: Number(form.get("durationSeconds")), isPreview: form.get("isPreview") === "on" }), "Lesson updated"); }}>
          <label>Position<input name="position" type="number" min={1} defaultValue={lesson.position} className="mt-1 w-full rounded border p-2" /></label>
          <label>Title<input name="title" minLength={3} maxLength={120} defaultValue={lesson.title} className="mt-1 w-full rounded border p-2" /></label>
          <label>Duration (sec)<input name="durationSeconds" type="number" min={1} max={21600} defaultValue={lesson.durationSeconds} className="mt-1 w-full rounded border p-2" /></label>
          <label className="flex items-center gap-2"><input type="checkbox" name="isPreview" defaultChecked={lesson.isPreview} />Preview</label>
          <label className="md:col-span-4">Description<textarea name="description" maxLength={2000} defaultValue={lesson.description} className="mt-1 w-full rounded border p-2" /></label>
          <button disabled={busy} className="rounded border px-3 py-2">Save lesson</button>
          <button type="button" disabled={busy} className="rounded border border-red-400 px-3 py-2 text-red-700" onClick={() => { if (window.confirm(`Delete ${lesson.title}?`)) void run(() => send(`/api/admin/lessons/${lesson.id}`, "DELETE"), "Lesson deleted"); }}>Delete lesson</button>
          <label className="md:col-span-2">{lesson.hasVideo ? `Video: ${lesson.videoType}, ${lesson.videoSize} bytes` : "No video uploaded"}<input type="file" accept="video/mp4,video/webm" className="mt-1 block" onChange={event => { const file = event.currentTarget.files?.[0]; if (file) void run(() => send(`/api/admin/lessons/${lesson.id}/video`, "PUT", file), "Video uploaded"); }} /></label>
        </form>
      </li>)}</ul>
      <form className="grid gap-3 rounded border p-3 md:grid-cols-4" onSubmit={event => { event.preventDefault(); const form = values(event); void run(() => send(`/api/admin/courses/${encodeURIComponent(course.id)}/lessons`, "POST", { position: Number(form.get("position")), title: form.get("title"), description: form.get("description"), durationSeconds: Number(form.get("durationSeconds")), isPreview: form.get("isPreview") === "on" }), "Lesson created"); }}>
        <h4 className="font-semibold md:col-span-4">Add lesson</h4>
        <label>Position<input name="position" type="number" min={1} required className="mt-1 w-full rounded border p-2" /></label>
        <label>Title<input name="title" minLength={3} maxLength={120} required className="mt-1 w-full rounded border p-2" /></label>
        <label>Duration (sec)<input name="durationSeconds" type="number" min={1} max={21600} required className="mt-1 w-full rounded border p-2" /></label>
        <label className="flex items-center gap-2"><input type="checkbox" name="isPreview" />Preview</label>
        <label className="md:col-span-4">Description<textarea name="description" maxLength={2000} className="mt-1 w-full rounded border p-2" /></label>
        <button disabled={busy} className="rounded border px-3 py-2">Add lesson</button>
      </form>
    </article>)}
  </section>;
}
