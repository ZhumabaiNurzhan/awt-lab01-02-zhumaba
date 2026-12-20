import type { Metadata } from "next";

export const dynamic = "force-dynamic";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "Course Catalog",
  description: "Advanced Web Technologies Lab 2",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50/60 text-slate-900 antialiased flex flex-col dark:bg-slate-950 dark:text-slate-100">
        <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/80 backdrop-blur-md shadow-xs dark:border-slate-800 dark:bg-slate-900/80">
          <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold shadow-md shadow-indigo-200 group-hover:scale-105 transition-transform dark:bg-indigo-500 dark:shadow-indigo-950/50">
                C
              </div>
              <span className="font-bold text-lg tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors dark:text-slate-100 dark:group-hover:text-indigo-400">
                Course Catalog
              </span>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-2">
              <Link
                href="/"
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-slate-100/80 active:scale-95 transition-all dark:text-slate-300 dark:hover:text-indigo-400 dark:hover:bg-slate-800/80"
              >
                Home
              </Link>
              <Link
                href="/courses"
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-slate-100/80 active:scale-95 transition-all dark:text-slate-300 dark:hover:text-indigo-400 dark:hover:bg-slate-800/80"
              >
                Courses
              </Link>
              <Link
                href="/filter"
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-slate-100/80 active:scale-95 transition-all dark:text-slate-300 dark:hover:text-indigo-400 dark:hover:bg-slate-800/80"
              >
                Filter
              </Link>
              <Link
                href="/assistant"
                className="px-3.5 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Assistant
              </Link>
              <Link
                href="/about"
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-slate-100/80 active:scale-95 transition-all dark:text-slate-300 dark:hover:text-indigo-400 dark:hover:bg-slate-800/80"
              >
                About
              </Link>
              <ThemeToggle />
            </nav>
          </div>
        </header>

        <main className="flex-1 container mx-auto max-w-6xl p-6 animate-fade-in">
          {children}
        </main>
      </body>
    </html>
  );
}
