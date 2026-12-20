import { CheckCircle2, Circle } from "lucide-react";
import type { Progress } from "@/lib/learning";

export default function ProgressBar({ progress }: { progress: Progress }) {
  return <div className="space-y-2.5">
    <div className="flex items-center justify-between gap-3 text-sm"><span className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200">{progress.percent === 100 ? <CheckCircle2 className="size-4 text-emerald-600" /> : <Circle className="size-4 text-indigo-500" />}Прогресс обучения</span><span className="shrink-0 text-xs font-bold text-slate-500 dark:text-slate-400">{progress.completedLessons} из {progress.totalLessons} уроков · {progress.percent}%</span></div>
    <div role="progressbar" aria-label="Прогресс обучения" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent} className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-500 transition-[width] duration-500" style={{ width: `${progress.percent}%` }} /></div>
  </div>;
}
