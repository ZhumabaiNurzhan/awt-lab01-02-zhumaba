import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto py-12 animate-fade-in">
      <h1 className="text-4xl font-extrabold text-slate-900 mb-6 dark:text-slate-50">
        About the Project
      </h1>

      <Card className="border-slate-100 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader>
          <CardTitle className="text-xl text-slate-800 dark:text-slate-100">
            Advanced Web Technologies
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 text-lg text-slate-600 leading-relaxed dark:text-slate-300">
          <p>
            This catalog is built as a semester project for the{" "}
            <strong className="text-indigo-600 font-semibold dark:text-indigo-400">
              Advanced Web Technologies
            </strong>{" "}
            course.
          </p>
          <p>
            Currently, it uses Next.js 16 with the App Router, Server/Client components, Tailwind CSS, and shadcn/ui.
            Later in the course, it will be connected to a real Python FastAPI backend for persistent data storage.
          </p>

          <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 dark:border-slate-800">
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">Next.js 16</Badge>
              <Badge variant="secondary">Tailwind CSS</Badge>
              <Badge variant="secondary">shadcn/ui</Badge>
              <Badge variant="credits">TypeScript</Badge>
            </div>
            <Link
              href="/courses"
              className={cn(
                buttonVariants({ variant: "link" }),
                "text-indigo-600 dark:text-indigo-400"
              )}
            >
              ← Back to Courses
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
