"use client";

import { useState } from "react";
import useSWR from "swr";
import { ArrowLeft, ArrowRight, Search, SlidersHorizontal, X } from "lucide-react";
import CourseCard from "./CourseCard";
import { mapCourse, type Course } from "@/lib/courses";

async function fetchCatalog(url: string): Promise<Course[]> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not load courses");
  return (await response.json()).map(mapCourse);
}

export default function CourseList({ initialCourses, initialQuery = "" }: { initialCourses: Course[]; initialQuery?: string }) {
  const [level, setLevel] = useState("");
  const [sort, setSort] = useState("popular");
  const [elective, setElective] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(initialQuery);
  const params = new URLSearchParams({ sort, page: String(page), page_size: "20" });
  if (level) params.set("level", level);
  if (elective) params.set("is_elective", "true");
  if (search.trim()) params.set("q", search.trim());
  const initial = !level && sort === "popular" && !elective && search.trim() === initialQuery.trim() && page === 1;
  const { data, error, isLoading, mutate } = useSWR(initial ? null : `/api/catalog?${params}`, fetchCatalog);
  const courses = initial ? initialCourses : data ?? [];
  const clearFilters = () => { setLevel(""); setSort("popular"); setElective(false); setSearch(""); setPage(1); };
  const hasFilters = Boolean(level || elective || search.trim() || sort !== "popular");

  return <section className="space-y-5">
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between"><span className="inline-flex items-center gap-2 text-sm font-extrabold"><SlidersHorizontal className="size-4 text-indigo-600" /> Настрой каталог</span>{hasFilters ? <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"><X className="size-3.5" /> Сбросить</button> : null}</div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.5fr)_1fr_1fr_auto] lg:items-end">
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-300"><span className="mb-1.5 block">Поиск по названию</span><span className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm font-medium outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-950" maxLength={120} placeholder="Например, React" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} /></span></label>
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-300"><span className="mb-1.5 block">Уровень</span><select className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-950" value={level} onChange={event => { setLevel(event.target.value); setPage(1); }}><option value="">Все уровни</option><option value="beginner">Начальный</option><option value="intermediate">Средний</option><option value="advanced">Продвинутый</option></select></label>
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-300"><span className="mb-1.5 block">Сортировка</span><select className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-950" value={sort} onChange={event => { setSort(event.target.value); setPage(1); }}><option value="popular">Сначала популярные</option><option value="title">По названию</option></select></label>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-600 transition hover:border-indigo-200 dark:border-slate-700 dark:text-slate-300"><input type="checkbox" checked={elective} onChange={event => { setElective(event.target.checked); setPage(1); }} className="size-4 rounded accent-indigo-600" />Курсы по выбору</label>
      </div>
    </div>
    <div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{isLoading && !initial ? "Ищем курсы…" : courses.length ? `Курсы на странице: ${courses.length}` : "Ничего не найдено"}</p><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">Страница {page}</span></div>
    {error ? <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-200">Не удалось загрузить каталог. <button className="ml-2 font-bold underline" onClick={() => mutate()}>Повторить</button></div> : isLoading && !initial ? <div aria-label="Загрузка курсов" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />)}</div> : courses.length ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{courses.map(course => <CourseCard key={course.id} {...course} />)}</div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900"><span className="mx-auto grid size-11 place-items-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800"><Search className="size-5" /></span><h2 className="mt-4 font-extrabold">По этим условиям курсов пока нет</h2><p className="mt-1 text-sm text-slate-500">Измени фильтры или сбрось их, чтобы посмотреть весь каталог.</p><button onClick={clearFilters} className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">Сбросить фильтры</button></div>}
    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"><span className="text-sm font-semibold text-slate-500">Страница {page}</span><div className="flex gap-2"><button disabled={page === 1} onClick={() => setPage(page - 1)} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-sm font-bold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"><ArrowLeft className="size-4" /> Назад</button><button disabled={courses.length < 20} onClick={() => setPage(page + 1)} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-slate-950 px-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-950 dark:hover:bg-indigo-100">Далее <ArrowRight className="size-4" /></button></div></div>
  </section>;
}
