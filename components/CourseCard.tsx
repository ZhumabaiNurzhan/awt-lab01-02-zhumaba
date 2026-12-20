import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CourseCardProps {
  id: string;
  title: string;
  description: string;
  credits: number;
  likes: number;
  lessonsCount?: number;
  durationSeconds?: number;
}

export default function CourseCard({ id, title, description, credits, likes, lessonsCount = 0, durationSeconds = 0 }: CourseCardProps) {
  return (
    <Link href={`/courses/${id}`} className="group block h-full">
      <Card className="h-full flex flex-col justify-between border-slate-200/80 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/5 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-500 dark:hover:shadow-indigo-950/40">
        <CardHeader className="pb-3">
          <CardTitle className="text-xl font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors dark:text-slate-100 dark:group-hover:text-indigo-400">
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 flex-1 justify-between">
          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed dark:text-slate-400">
            {description}
          </p>
          <p className="text-sm text-slate-500">{lessonsCount} lessons · {Math.ceil(durationSeconds / 60)} min</p>
          <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-100 dark:border-slate-800">
            <Badge variant="credits">{credits} credits</Badge>
            <Button variant="like" size="sm" className="gap-1 rounded-full px-3 pointer-events-none">
              ❤️ {likes}
            </Button>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
