import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourse, getCourses } from "@/lib/courses";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import LikeButton from "@/components/LikeButton";

export async function generateStaticParams() {
  const courses = await getCourses();
  return courses.map((course) => ({
    id: course.id,
  }));
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const course = await getCourse(id);

  if (!course) {
    notFound();
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
      <Link
        href="/courses"
        className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors mb-4 dark:text-slate-400 dark:hover:text-slate-200"
      >
        ← Back to Courses
      </Link>

      <Card className="border border-slate-200 shadow-sm hover:shadow-lg hover:border-indigo-300 transition-all duration-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-500">
        <CardHeader>
          <CardTitle className="text-3xl font-bold text-slate-900 dark:text-slate-50">
            {course.title}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-lg text-slate-600 leading-relaxed dark:text-slate-300">
            {course.description}
          </p>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <Badge variant="credits">{course.credits} credits</Badge>
            <LikeButton initialLikes={course.likes} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
