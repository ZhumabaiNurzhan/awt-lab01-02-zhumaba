import Link from "next/link";
import { ArrowDownRight, ArrowRight, Bot, BookOpenCheck, ChartNoAxesCombined, Compass, Play, Sparkles } from "lucide-react";

const paths = [
  { label: "Frontend", title: "Создавай интерфейсы", description: "React, Next.js и современная разработка веб-приложений.", icon: Compass, tone: "bg-indigo-100 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300", href: "/courses?q=frontend" },
  { label: "Backend", title: "Проектируй API", description: "FastAPI, Python и архитектура серверных приложений.", icon: ChartNoAxesCombined, tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300", href: "/courses?q=backend" },
  { label: "Data & AI", title: "Работай с данными", description: "PostgreSQL, векторный поиск и AI-функции.", icon: Sparkles, tone: "bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300", href: "/courses?q=database" },
];

export default function Home() {
  return (
    <div className="space-y-20 pb-8 sm:space-y-28">
      <section className="relative isolate overflow-hidden rounded-[2rem] border border-indigo-100 bg-[#eef0ff] px-6 py-12 dark:border-indigo-400/15 dark:bg-[#151a32] sm:px-10 sm:py-16 lg:px-16 lg:py-20">
        <div className="pointer-events-none absolute -right-16 -top-24 -z-10 size-80 rounded-full bg-indigo-300/30 blur-3xl dark:bg-indigo-500/15" />
        <div className="pointer-events-none absolute bottom-[-9rem] right-[20%] -z-10 size-80 rounded-full bg-sky-200/50 blur-3xl dark:bg-sky-500/10" />
        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_.85fr]">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/75 px-3.5 py-2 text-xs font-extrabold uppercase tracking-[.14em] text-indigo-700 shadow-sm dark:border-indigo-400/20 dark:bg-slate-900/60 dark:text-indigo-300"><Sparkles className="size-3.5" /> Учись через практику</span>
            <h1 className="mt-7 text-4xl font-black leading-[1.08] tracking-[-.045em] text-slate-950 dark:text-white sm:text-5xl lg:text-6xl">Следующий навык начинается <span className="text-indigo-600 dark:text-indigo-400">с одного курса.</span></h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg">Короткие уроки по веб-разработке, понятный прогресс и AI-помощник, который подберёт направление под твою цель.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/courses" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:-translate-y-0.5 hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2">Смотреть курсы <ArrowRight className="size-4" /></Link>
              <Link href="/assistant" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/90 bg-white/80 px-5 py-3 font-bold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:hover:border-indigo-500"><Bot className="size-4" /> Подобрать с AI</Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500 dark:text-slate-400"><span className="inline-flex items-center gap-2"><BookOpenCheck className="size-4 text-indigo-600" /> Уроки по шагам</span><span className="inline-flex items-center gap-2"><ChartNoAxesCombined className="size-4 text-indigo-600" /> Видимый прогресс</span></div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:mr-2">
            <div className="relative overflow-hidden rounded-[1.75rem] bg-slate-950 p-6 text-white shadow-2xl shadow-indigo-950/20 sm:p-8">
              <div className="absolute -right-16 -top-16 size-52 rounded-full bg-indigo-500/25 blur-2xl" />
              <div className="relative flex items-center justify-between"><span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-indigo-200"><span className="size-2 rounded-full bg-emerald-400" /> Learning path</span><span className="rounded-full border border-white/15 px-3 py-1 text-xs text-slate-300">Практика</span></div>
              <h2 className="relative mt-9 text-2xl font-extrabold tracking-tight">От идеи до работающего продукта</h2>
              <p className="relative mt-3 text-sm leading-6 text-slate-300">Собери востребованные навыки: от клиентского интерфейса до API и базы данных.</p>
              <div className="relative mt-7 space-y-3">
                {["Frontend · React и Next.js", "Backend · FastAPI и Python", "Data · PostgreSQL и AI"].map((item, index) => <div key={item} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.05] px-3.5 py-3"><span className={`grid size-7 place-items-center rounded-lg text-xs font-black ${index === 0 ? "bg-indigo-400/20 text-indigo-200" : index === 1 ? "bg-emerald-400/15 text-emerald-200" : "bg-amber-400/15 text-amber-200"}`}>{String(index + 1).padStart(2, "0")}</span><span className="text-sm font-semibold text-slate-100">{item}</span><ArrowDownRight className="ml-auto size-4 text-slate-500" /></div>)}
              </div>
              <Link href="/courses" className="relative mt-7 flex items-center justify-between rounded-xl bg-white px-4 py-3.5 text-sm font-extrabold text-slate-950 transition hover:bg-indigo-50">Найти свой курс <Play className="size-4 fill-current" /></Link>
            </div>
            <div className="absolute -bottom-5 -right-3 hidden items-center gap-2 rounded-2xl border border-white bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-xl sm:flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"><Sparkles className="size-4 text-amber-500" /> Учись в своём темпе</div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-xs font-extrabold uppercase tracking-[.18em] text-indigo-600 dark:text-indigo-400">Выбери направление</p><h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">С чего начнём?</h2><p className="mt-2 max-w-xl text-slate-500 dark:text-slate-400">Открой каталог и выбери курс по теме, уровню и формату.</p></div>
          <Link href="/courses" className="inline-flex items-center gap-2 text-sm font-bold text-indigo-700 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-white">Все курсы <ArrowRight className="size-4" /></Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {paths.map(({ label, title, description, icon: Icon, tone, href }) => <Link key={label} href={href} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500"><div className="flex items-start justify-between"><span className={`grid size-12 place-items-center rounded-2xl ${tone}`}><Icon className="size-5" /></span><ArrowRight className="mt-1 size-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-600" /></div><p className="mt-5 text-xs font-bold uppercase tracking-[.16em] text-slate-400">{label}</p><h3 className="mt-2 text-xl font-extrabold tracking-tight">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p></Link>)}
        </div>
      </section>

      <section className="grid gap-5 rounded-[1.75rem] border border-slate-200 bg-white p-6 sm:grid-cols-3 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        {[{ n: "01", title: "Выбери цель", text: "Найди курс по теме или спроси AI-помощника." }, { n: "02", title: "Иди по урокам", text: "Материал разбит на последовательные понятные шаги." }, { n: "03", title: "Следи за ростом", text: "Отмечай завершённое и возвращайся к своему прогрессу." }].map(item => <div key={item.n} className="flex gap-4"><span className="text-sm font-black text-indigo-500">{item.n}</span><div><h3 className="font-extrabold">{item.title}</h3><p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">{item.text}</p></div></div>)}
      </section>
    </div>
  );
}
