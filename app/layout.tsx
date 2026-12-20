import type { Metadata } from "next";
import Link from "next/link";
import SiteNavigation from "@/components/SiteNavigation";
import { getCurrentUser } from "@/lib/current-user.server";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Course Catalog — учись в своём темпе", template: "%s · Course Catalog" },
  description: "Практические курсы по веб-разработке с уроками, прогрессом и AI-помощником.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col bg-[#f7f8fc] text-slate-950 antialiased dark:bg-slate-950 dark:text-slate-100">
        <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90">
          <div className="relative mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <Link href="/" className="group flex shrink-0 items-center gap-3" aria-label="Course Catalog — главная">
              <span className="grid size-10 place-items-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 transition-transform group-hover:-rotate-3 group-hover:scale-105 dark:bg-indigo-500">
                <span className="text-lg font-black tracking-tighter">CC</span>
              </span>
              <span className="hidden sm:block">
                <span className="block text-[15px] font-extrabold tracking-tight">Course Catalog</span>
                <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Learn · Build · Grow</span>
              </span>
            </Link>
            <SiteNavigation user={user ? { email: user.email, role: user.role } : null} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">{children}</main>
        <footer className="border-t border-slate-200/80 bg-white/70 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p><span className="font-bold text-slate-800 dark:text-slate-200">Course Catalog</span> · пространство для практического обучения</p>
            <div className="flex items-center gap-4"><Link href="/courses" className="hover:text-indigo-600">Каталог</Link><Link href="/assistant" className="hover:text-indigo-600">AI-помощник</Link><Link href="/about" className="hover:text-indigo-600">О проекте</Link></div>
          </div>
        </footer>
      </body>
    </html>
  );
}
