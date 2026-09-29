import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 space-y-8 animate-fade-in">
      <div className="space-y-4">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 pb-2">
          Master the Future of Web
        </h1>
        <p className="text-xl text-slate-500 max-w-2xl mx-auto dark:text-slate-400">
          Explore our advanced curriculum. Learn React, Next.js, AI integration, and robust backend architectures.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-4 pt-4">
        <Link
          href="/courses"
          className={cn(
            buttonVariants({ variant: "accent", size: "lg" }),
            "h-12 rounded-full px-8 text-base shadow-lg"
          )}
        >
          Explore Courses
        </Link>
        <Link
          href="/about"
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-12 rounded-full px-8 text-base border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
          )}
        >
          About Project
        </Link>
      </div>
    </div>
  );
}
