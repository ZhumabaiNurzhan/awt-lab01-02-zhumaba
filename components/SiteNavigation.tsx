"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowRight, BookOpen, Bot, CircleUserRound, Menu, X } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

const links = [
  { href: "/courses", label: "Каталог", icon: BookOpen },
  { href: "/my-courses", label: "Моё обучение", icon: CircleUserRound },
  { href: "/assistant", label: "AI-помощник", icon: Bot },
  { href: "/about", label: "О проекте", icon: null },
];

export default function SiteNavigation({ user }: { user: { email: string; role: "student" | "admin" } | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const closeMenu = () => setOpen(false);
  const visibleLinks = user?.role === "admin" ? links.filter(item => item.href !== "/my-courses") : links;

  return (
    <>
      <nav aria-label="Основная навигация" className="hidden items-center gap-1 lg:flex">
        {visibleLinks.map(({ href, label, icon: Icon }) => {
          const active = href === "/courses" ? pathname === href || pathname.startsWith("/courses/") : pathname === href;
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${active ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"}`}>
              {Icon ? <Icon className="size-4" aria-hidden="true" /> : null}{label}
            </Link>
          );
        })}
      </nav>

      <div className="hidden items-center gap-2 lg:flex">
        <ThemeToggle />
        {user ? (
          <>
            {user.role === "admin" ? <Link href="/admin/courses" className="rounded-full px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">Админ-панель</Link> : null}
            <Link href="/account" className="inline-flex max-w-52 items-center gap-2 rounded-full border border-slate-200 bg-white py-2 pl-2 pr-3 text-sm font-semibold text-slate-700 shadow-sm hover:border-indigo-200 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300">{user.email.slice(0, 1).toUpperCase()}</span>
              <span className="truncate">Кабинет</span>
            </Link>
          </>
        ) : (
          <>
            <Link href="/login" className="rounded-full px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Войти</Link>
            <Link href="/register" className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2">Создать аккаунт <ArrowRight className="size-4" /></Link>
          </>
        )}
      </div>

      <div className="flex items-center gap-1 lg:hidden">
        <ThemeToggle />
        <button type="button" aria-label={open ? "Закрыть меню" : "Открыть меню"} aria-expanded={open} onClick={() => setOpen(!open)} className="grid size-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open ? (
        <div className="absolute inset-x-0 top-full border-b border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-950 lg:hidden">
          <nav aria-label="Мобильная навигация" className="mx-auto flex max-w-6xl flex-col gap-1">
            {visibleLinks.map(({ href, label, icon: Icon }) => {
              const active = href === "/courses" ? pathname === href || pathname.startsWith("/courses/") : pathname === href;
              return <Link key={href} href={href} onClick={closeMenu} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${active ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300" : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900"}`}>{Icon ? <Icon className="size-4" /> : null}{label}</Link>;
            })}
            {user ? <Link href="/account" onClick={closeMenu} className="mt-2 rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold dark:border-slate-700">Личный кабинет · {user.email}</Link> : <div className="mt-2 grid grid-cols-2 gap-2"><Link href="/login" onClick={closeMenu} className="rounded-xl border border-slate-200 px-3 py-3 text-center text-sm font-bold dark:border-slate-700">Войти</Link><Link href="/register" onClick={closeMenu} className="rounded-xl bg-indigo-600 px-3 py-3 text-center text-sm font-bold text-white">Создать аккаунт</Link></div>}
            {user?.role === "admin" ? <Link href="/admin/courses" onClick={closeMenu} className="rounded-xl px-3 py-3 text-sm font-semibold text-indigo-700 dark:text-indigo-300">Админ-панель</Link> : null}
          </nav>
        </div>
      ) : null}
    </>
  );
}
