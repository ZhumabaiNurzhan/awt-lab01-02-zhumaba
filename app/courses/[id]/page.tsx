import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCourse, getLessons } from "@/lib/courses";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LikeButton } from "@/components/LikeButton";
import { EnrollForm } from "@/components/EnrollAction";
import ProgressBar from "@/components/ProgressBar";
import { getProgress } from "@/lib/learning";
import { getJson } from "@/lib/api";
import { getCourseAccess } from "@/lib/course-access.server";
import CourseLiveCounts from "@/components/CourseLiveCounts";

type SimilarCourse = { courseId: string; title: string; score: number };

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const course = await getCourse(id);
  return course ? { title: course.title, description: course.description,
    openGraph: { title: course.title, description: course.description, type: "website" } } : { title: "Course not found" };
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
  const [lessons, progress, similar] = await Promise.all([
    getLessons(id), getProgress(id), getJson<SimilarCourse[]>(`/courses/${encodeURIComponent(id)}/similar`),
  ]);
  const access = await getCourseAccess(id);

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
          <div className="flex flex-wrap items-center gap-3">
            <CardTitle className="text-3xl font-bold text-slate-900 dark:text-slate-50">
              {course.title}
            </CardTitle>
            {course.isElective && <Badge variant="secondary">Elective</Badge>}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-lg text-slate-600 leading-relaxed dark:text-slate-300">
            {course.description}
          </p>
          <p>{course.level} · <CourseLiveCounts courseId={course.id} likes={course.likes} enrolledCount={course.enrolledCount} /> · {course.lessonsCount} lessons</p>
          {progress && <ProgressBar progress={progress} />}
          <section className="space-y-2">
            <h2 className="text-xl font-semibold">Lessons</h2>
            {lessons.length ? <ol className="list-decimal pl-6">{lessons.map(lesson => <li key={lesson.id}><Link className="underline" href={`/courses/${id}/lessons/${lesson.id}`}>{lesson.title}</Link> · {Math.ceil(lesson.durationSeconds / 60)} min {lesson.isPreview && "· Preview"} {progress?.completedLessonIds.includes(lesson.id) && "· Completed"}</li>)}</ol> : <p>No lessons available yet.</p>}
          </section>
          <section className="space-y-2">
            <h2 className="text-xl font-semibold">Similar courses</h2>
            {similar.length ? <ul className="list-disc pl-6">{similar.map(item => <li key={item.courseId}><Link className="underline" href={`/courses/${item.courseId}`}>{item.title}</Link></li>)}</ul> : <p>No similar courses yet.</p>}
          </section>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <Badge variant="credits">{course.credits} credits</Badge>
            <LikeButton courseId={course.id} signedIn={access.signedIn} />
          </div>
          <EnrollForm courseId={course.id} signedIn={access.signedIn} canEnroll={access.canEnroll} enrollmentId={access.enrollmentId} />
        </CardContent>
      </Card>
    </div>
  );
}
