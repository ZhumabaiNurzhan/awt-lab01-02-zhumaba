import Link from "next/link";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";
import CourseList from "@/components/CourseList";
import { getCourses } from "@/lib/courses";

export default async function CoursesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const query = (await searchParams).q?.trim().slice(0, 120) ?? "";
  return <div className="space-y-7">
    <section className="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-end sm:justify-between sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <div><span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.16em] text-indigo-600 dark:text-indigo-400"><BookOpen className="size-3.5" /> Каталог обучения</span><h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Найди свой следующий курс</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">Сравни темы и уровни, выбери курс и двигайся по урокам в своём темпе.</p></div>
      <Link href="/assistant" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-50 px-4 py-3 text-sm font-extrabold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-400/10 dark:text-indigo-300 dark:hover:bg-indigo-400/15"><Sparkles className="size-4" /> Не знаешь, что выбрать? <ArrowRight className="size-4" /></Link>
    </section>
    <CourseList initialCourses={await getCourses({ sort: "popular", q: query })} initialQuery={query} />
  </div>;
}
