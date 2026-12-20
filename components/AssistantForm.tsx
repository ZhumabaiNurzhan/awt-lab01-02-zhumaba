"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Bot, BookOpen, Check, CircleHelp, LoaderCircle, Search, Send, Sparkles } from "lucide-react";

type Source = { courseId: string; title: string; score?: number; reason?: string };
type Mode = "search" | "recommend" | "ask";
type AiState = { mode: "mock" | "live"; provider?: string } | null;
const modes: { id: Mode; title: string; subtitle: string; icon: typeof Search; hint: string; examples: string[] }[] = [
  { id: "search", title: "Найти курс", subtitle: "Поиск по теме", icon: Search, hint: "Например: React и frontend", examples: ["React и создание интерфейсов", "SQL и проектирование базы", "FastAPI для backend"] },
  { id: "recommend", title: "Подобрать мне", subtitle: "Рекомендации", icon: Sparkles, hint: "Напиши интересы через запятую", examples: ["Python, API, backend", "React, дизайн, frontend", "SQL, аналитика, базы данных"] },
  { id: "ask", title: "Задать вопрос", subtitle: "Ответ по каталогу", icon: CircleHelp, hint: "Спроси, какой курс подходит для твоей цели", examples: ["С чего начать изучать backend?", "Есть ли курс по PostgreSQL?", "Что изучить для создания API?"] },
];

export default function AssistantForm() {
  const [mode, setMode] = useState<Mode>("search");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [results, setResults] = useState<Source[]>([]);
  const [aiState, setAiState] = useState<AiState>(null);
  const selected = modes.find(item => item.id === mode)!;

  function changeMode(next: Mode) {
    setMode(next); setResults([]); setAnswer(null); setError(""); setAiState(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (input.trim().length < (mode === "search" ? 2 : 3)) return;
    setBusy(true); setError(""); setAnswer(null); setResults([]); setAiState(null);
    try {
      const response = await fetch(`/api/assistant?${new URLSearchParams({ mode, q: input.trim() })}`, { method: "POST" });
      if (response.status === 401) throw new Error("Сначала войди в аккаунт, чтобы воспользоваться AI-помощником.");
      if (response.status === 429) throw new Error("Лимит запросов временно исчерпан. Попробуй ещё раз через минуту.");
      if (response.status === 503) throw new Error("AI-сервис сейчас недоступен. Для Gemini проверь GEMINI_API_KEY и AI_MODE=live; для локального режима включи AI_MODE=mock.");
      if (response.status === 502) throw new Error("AI-провайдер вернул ответ в неподдерживаемом формате. Попробуй ещё раз или проверь выбранную модель.");
      if (!response.ok) throw new Error("Не удалось получить ответ. Попробуй переформулировать запрос.");
      const data = await response.json();
      if (mode === "search") setResults(data as Source[]);
      else if (mode === "ask") { setAiState({ mode: data.mode, provider: data.provider }); setAnswer(data.answer); setResults(data.sources ?? []); }
      else {
        setAiState({ mode: data.mode, provider: data.provider });
        const recommendations = await Promise.all((data.recommendations ?? []).map(async (item: { courseId: string; reason: string }) => {
          const courseResponse = await fetch(`/api/catalog/${encodeURIComponent(item.courseId)}`);
          const course = courseResponse.ok ? await courseResponse.json() as { title: string } : null;
          return { courseId: item.courseId, title: course?.title ?? item.courseId, reason: item.reason };
        }));
        setResults(recommendations);
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Не удалось выполнить запрос."); }
    finally { setBusy(false); }
  }

  return <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-100 px-5 py-5 sm:px-7 dark:border-slate-800">
        <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300"><Bot className="size-5" /></span><div><h2 className="font-extrabold">Чем помочь?</h2><p className="mt-0.5 text-sm text-slate-500">Задай вопрос или попроси подобрать курс по своей цели.</p></div><span className={`ml-auto hidden items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-bold sm:flex ${aiState?.mode === "mock" ? "bg-amber-50 text-amber-800 dark:bg-amber-400/10 dark:text-amber-200" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"}`}><span className={`size-1.5 rounded-full ${aiState?.mode === "mock" ? "bg-amber-500" : "bg-emerald-500"}`} />{aiState?.mode === "mock" ? "Демо-ответы" : aiState?.mode === "live" ? `ИИ${aiState.provider ? ` · ${aiState.provider}` : " онлайн"}` : "Готов помочь"}</span></div>
      </div>
      <div className="p-4 sm:p-7">
        <div role="tablist" aria-label="Что сделать с AI-помощником" className="grid gap-2 sm:grid-cols-3">
          {modes.map(({ id, title, subtitle, icon: Icon }) => <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => changeMode(id)} className={`flex min-h-[76px] items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${mode === id ? "border-indigo-300 bg-indigo-50/70 text-indigo-900 shadow-sm dark:border-indigo-400/40 dark:bg-indigo-400/10 dark:text-indigo-200" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"}`}><span className={`grid size-9 shrink-0 place-items-center rounded-xl ${mode === id ? "bg-indigo-600 text-white dark:bg-indigo-400 dark:text-slate-950" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300"}`}><Icon className="size-4" /></span><span><span className="block text-sm font-extrabold">{title}</span><span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{subtitle}</span></span></button>)}
        </div>

        <form onSubmit={submit} className="mt-6">
          <label htmlFor="assistant-question" className="mb-2 block text-sm font-bold text-slate-800 dark:text-slate-200">{mode === "recommend" ? "Что тебе интересно?" : mode === "ask" ? "Твой вопрос" : "Какая тема интересует?"}</label>
          <div className="flex flex-col gap-2 rounded-2xl border border-slate-300 bg-white p-2 shadow-sm transition focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-500/10 sm:flex-row dark:border-slate-700 dark:bg-slate-950">
            <input id="assistant-question" required minLength={mode === "search" ? 2 : 3} maxLength={mode === "search" ? 200 : 500} value={input} onChange={event => setInput(event.target.value)} placeholder={selected.hint} className="min-h-11 min-w-0 flex-1 rounded-xl bg-transparent px-3 text-sm outline-none placeholder:text-slate-400" />
            <button disabled={busy || input.trim().length < (mode === "search" ? 2 : 3)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-slate-700"><span>{busy ? "Ищу…" : mode === "search" ? "Найти" : mode === "ask" ? "Спросить" : "Подобрать"}</span>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}</button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2"><span className="mr-1 text-xs font-semibold text-slate-400">Попробуй:</span>{selected.examples.map(example => <button key={example} type="button" onClick={() => setInput(example)} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-400/40 dark:hover:bg-indigo-400/10 dark:hover:text-indigo-200">{example}</button>)}</div>
        </form>

        <div aria-live="polite" className="mt-6">
          {busy ? <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-5 text-sm text-slate-600 dark:bg-slate-800/70 dark:text-slate-300"><LoaderCircle className="size-4 animate-spin text-indigo-600" /> Анализирую каталог и подбираю ответ…</div> : null}
          {error ? <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-200"><p>{error}</p>{error.startsWith("Сначала войди") ? <Link href={`/login?next=${encodeURIComponent("/assistant")}`} className="mt-3 inline-flex items-center gap-2 font-bold underline underline-offset-4">Перейти ко входу <ArrowRight className="size-4" /></Link> : null}</div> : null}
          {!busy && !error && answer !== null ? <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 dark:border-indigo-400/15 dark:bg-indigo-400/[.06]"><p className="text-xs font-extrabold uppercase tracking-[.14em] text-indigo-700 dark:text-indigo-300">Ответ помощника</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">{answer}</p>{aiState?.mode === "mock" ? <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:bg-amber-400/10 dark:text-amber-100">Сейчас включён демо-режим с ограниченными ответами. Для полноценного ответа включи AI_MODE=live и перезапусти API.</p> : null}</div> : null}
          {!busy && !error && results.length > 0 ? <div className="mt-4 space-y-3"><div className="flex items-center justify-between"><h3 className="text-sm font-extrabold">{mode === "recommend" ? "Рекомендованные курсы" : mode === "ask" ? "Курсы по теме" : "Результаты поиска"}</h3><span className="text-xs font-semibold text-slate-400">{results.length} {results.length === 1 ? "курс" : "курса"}</span></div>{results.map(item => <Link key={item.courseId} href={`/courses/${item.courseId}`} className="group block rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-950 dark:hover:border-indigo-400/50"><div className="flex items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><BookOpen className="size-4" /></span><span className="min-w-0 flex-1"><span className="block font-bold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300">{item.title}</span>{item.reason ? <span className="mt-1 block text-sm leading-5 text-slate-500 dark:text-slate-400">{item.reason}</span> : null}{typeof item.score === "number" ? <span className="mt-2 block text-xs font-medium text-slate-400">Совпадение по теме: {Math.round(item.score * 100)}%</span> : null}</span><ArrowRight className="mt-1 size-4 shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-600" /></div></Link>)}</div> : null}
          {!busy && !error && answer === null && results.length === 0 ? <div className="mt-6 flex items-start gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40"><span className="mt-0.5 text-slate-400"><Check className="size-4" /></span><p className="text-sm leading-6 text-slate-500 dark:text-slate-400"><span className="font-bold text-slate-700 dark:text-slate-200">Как это работает:</span> {mode === "search" ? "введи тему — покажу подходящие курсы и степень совпадения." : mode === "recommend" ? "напиши темы и навыки, которые хочешь освоить, — предложу варианты." : "опиши учебную цель — отвечу на основе доступных курсов и покажу источники."}</p></div> : null}
          {!busy && !error && (answer !== null || results.length > 0) && results.length === 0 ? <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">Подходящих курсов не нашлось. Попробуй другой запрос или укажи более общую тему.</p> : null}
        </div>
      </div>
    </section>

    <aside className="space-y-4">
      <div className="rounded-3xl bg-slate-950 p-5 text-white shadow-lg shadow-slate-950/10"><span className="grid size-10 place-items-center rounded-xl bg-white/10 text-indigo-200"><Sparkles className="size-5" /></span><h2 className="mt-4 font-extrabold">Подсказка для хорошего запроса</h2><p className="mt-2 text-sm leading-6 text-slate-300">Добавь цель или свой уровень. Например: «Знаю основы Python, хочу научиться создавать REST API».</p></div>
      <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><h2 className="text-sm font-extrabold">Возможности помощника</h2><ul className="mt-3 space-y-3 text-sm text-slate-600 dark:text-slate-300"><li className="flex gap-2"><Search className="mt-0.5 size-4 shrink-0 text-indigo-600" />Семантический поиск по смыслу</li><li className="flex gap-2"><Sparkles className="mt-0.5 size-4 shrink-0 text-indigo-600" />Рекомендации по интересам</li><li className="flex gap-2"><CircleHelp className="mt-0.5 size-4 shrink-0 text-indigo-600" />Ответы со ссылками на курсы</li></ul></div>
      <div className="rounded-3xl border border-indigo-100 bg-indigo-50/70 p-5 dark:border-indigo-400/15 dark:bg-indigo-400/[.06]"><p className="text-xs font-extrabold uppercase tracking-[.14em] text-indigo-700 dark:text-indigo-300">Совет</p><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Если не знаешь, с чего начать, выбери «Подобрать мне» и перечисли интересующие технологии.</p></div>
    </aside>
  </div>;
}
