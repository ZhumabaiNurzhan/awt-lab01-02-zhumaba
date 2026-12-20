import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, GraduationCap, Plus } from "lucide-react";
import { gql } from "@/lib/graphql";
import { verifySession } from "@/lib/dal";
import ProgressBar from "@/components/ProgressBar";
import CancelEnrollmentButton from "@/components/CancelEnrollmentButton";

const MY_COURSES = `query MyCourses($id: ID!) {
  student(id: $id) { name enrollments { id enrolledAt course { id title credits } progress { percent completedLessons totalLessons nextLessonId } } }
}`;

type Result = { student: { name: string; enrollments: {
  id: string; enrolledAt: string; course: { id: string; title: string; credits: number };
  progress: { percent: number; completedLessons: number; totalLessons: number; nextLessonId: number | null };
}[] } | null };

export default async function MyCoursesPage() {
  const user = await verifySession();
  if (user.studentId === null) return <p>К профилю не привязан учебный аккаунт.</p>;
  const { student } = await gql<Result>(MY_COURSES, { id: String(user.studentId) });
  const enrollments = student?.enrollments ?? [];
  const completed = enrollments.filter(item => item.progress.percent === 100).length;
  return <section className="mx-auto max-w-5xl space-y-6">
    <header className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-end sm:justify-between sm:p-8 dark:border-slate-800 dark:bg-slate-900"><div><span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.16em] text-indigo-600 dark:text-indigo-400"><GraduationCap className="size-4" /> Личный учебный план</span><h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Моё обучение</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Привет, {student?.name ?? user.email}. Продолжай с того места, где остановился.</p></div><Link href="/courses" className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"><Plus className="size-4" /> Найти курс</Link></header>
    <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">В обучении</p><p className="mt-2 text-2xl font-black">{enrollments.length}<span className="ml-2 text-sm font-semibold text-slate-500">курсов</span></p></div><div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Завершено</p><p className="mt-2 text-2xl font-black">{completed}<span className="ml-2 text-sm font-semibold text-slate-500">курсов</span></p></div><div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Вместе с тобой</p><p className="mt-2 truncate text-base font-extrabold">{student?.name ?? user.email}</p></div></div>
    {!enrollments.length ? <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300"><BookOpen className="size-5" /></span><h2 className="mt-4 text-lg font-extrabold">Здесь появятся твои курсы</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Открой каталог, выбери направление и запишись на первый курс.</p><Link href="/courses" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700">Открыть каталог <ArrowRight className="size-4" /></Link></div> : <div className="grid gap-4 lg:grid-cols-2">{enrollments.map(({ id, course, enrolledAt, progress }) => <article key={id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300"><BookOpen className="size-5" /></span><div className="min-w-0 flex-1"><h2 className="text-lg font-extrabold leading-snug">{course.title}</h2><p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400"><CalendarDays className="size-3.5" />Записан {new Date(enrolledAt).toLocaleDateString("ru-RU")}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-300">{course.credits} кр.</span></div><div className="mt-5"><ProgressBar progress={{ ...progress, completedLessonIds: [] }} /></div><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800"><Link className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700" href={progress.nextLessonId ? `/courses/${course.id}/lessons/${progress.nextLessonId}` : `/courses/${course.id}`}>{progress.percent === 100 ? "Открыть курс" : "Продолжить обучение"}<ArrowRight className="size-4" /></Link><CancelEnrollmentButton enrollmentId={id} /></div></article>)}</div>}
  </section>;
}
