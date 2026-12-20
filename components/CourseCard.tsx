import Link from "next/link";
import { ArrowUpRight, BookOpen, Clock3, Heart, UsersRound } from "lucide-react";

interface CourseCardProps {
  id: string;
  title: string;
  description: string;
  credits: number;
  likes: number;
  level?: string;
  isElective?: boolean;
  enrolledCount?: number;
  lessonsCount?: number;
  durationSeconds?: number;
}

const levelLabel: Record<string, string> = { beginner: "Начальный", intermediate: "Средний", advanced: "Продвинутый" };

export default function CourseCard({ id, title, description, credits, likes, level = "", isElective = false, enrolledCount = 0, lessonsCount = 0, durationSeconds = 0 }: CourseCardProps) {
  return <Link href={`/courses/${id}`} className="group relative flex min-h-[260px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-slate-900/[.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-400/50 sm:p-6">
    <div className="absolute right-0 top-0 h-24 w-24 rounded-bl-[4rem] bg-gradient-to-bl from-indigo-50 to-transparent transition group-hover:from-indigo-100/80 dark:from-indigo-400/[.08] dark:group-hover:from-indigo-400/[.16]" />
    <div className="relative flex items-start justify-between gap-3"><div className="flex flex-wrap gap-2"><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-extrabold text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300">{levelLabel[level] ?? "Практический курс"}</span>{isElective ? <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">По выбору</span> : null}</div><span className="grid size-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition group-hover:border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white dark:border-slate-700 dark:bg-slate-900"><ArrowUpRight className="size-4" /></span></div>
    <div className="relative mt-5 flex-1"><h2 className="text-xl font-extrabold leading-snug tracking-tight text-slate-950 transition-colors group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300">{title}</h2><p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p></div>
    <div className="relative mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400"><span className="inline-flex items-center gap-1.5"><BookOpen className="size-3.5" />{lessonsCount} уроков</span><span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" />{Math.ceil(durationSeconds / 60)} мин</span><span className="inline-flex items-center gap-1.5"><UsersRound className="size-3.5" />{enrolledCount}</span><span className="ml-auto inline-flex items-center gap-1.5 text-rose-500"><Heart className="size-3.5 fill-rose-500" />{likes}</span></div>
    <div className="mt-3 flex items-center justify-between text-xs"><span className="font-bold text-slate-500 dark:text-slate-400">{credits} {credits === 1 ? "кредит" : "кредита"}</span><span className="font-extrabold text-indigo-700 opacity-0 transition group-hover:opacity-100 dark:text-indigo-300">Открыть курс →</span></div>
  </Link>;
}
