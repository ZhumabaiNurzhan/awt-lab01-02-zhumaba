import type { Progress } from "@/lib/learning";

export default function ProgressBar({ progress }: { progress: Progress }) {
  return <div className="space-y-1">
    <div className="flex justify-between text-sm"><span>Learning progress</span><span>{progress.completedLessons}/{progress.totalLessons} · {progress.percent}%</span></div>
    <progress className="w-full" value={progress.percent} max={100} aria-label="Learning progress" />
  </div>;
}
