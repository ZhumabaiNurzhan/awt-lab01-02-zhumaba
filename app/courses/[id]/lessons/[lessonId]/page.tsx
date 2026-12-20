import Link from "next/link";
import { notFound } from "next/navigation";
import { getLessons } from "@/lib/courses";
import LessonPlayer from "@/components/LessonPlayer";
import CompletionToggle from "@/components/CompletionToggle";
import { getProgress } from "@/lib/learning";
import { getLessonDetail } from "@/lib/lessons.server";
import { redirect } from "next/navigation";

export default async function LessonPage({ params }: { params: Promise<{ id: string; lessonId: string }> }) {
  const { id, lessonId } = await params;
  const detail = await getLessonDetail(Number(lessonId));
  if (detail.status === 401) redirect(`/login?next=${encodeURIComponent(`/courses/${id}/lessons/${lessonId}`)}`);
  if (detail.status === 404) notFound();
  if (detail.status === 403) return <section className="mx-auto max-w-3xl space-y-4 p-6"><h1 className="text-2xl font-bold">Enroll to watch this lesson</h1><p>This lesson is available to students enrolled in the course.</p><Link href={`/courses/${id}`} className="underline">View course and enroll</Link></section>;
  if (!detail.lesson) throw new Error("Lesson details are unavailable");
  const [lessons, progress] = await Promise.all([getLessons(id), getProgress(id)]);
  const index = lessons.findIndex(lesson => String(lesson.id) === lessonId);
  if (index < 0) notFound();
  const lesson = lessons[index];
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  return <section className="mx-auto max-w-4xl space-y-4">
    <Link href={`/courses/${id}`} className="underline">Back to course</Link>
    <h1 className="text-3xl font-bold">{detail.lesson.title}</h1>
    <p>{detail.lesson.description}</p>
    <p>{Math.ceil(lesson.durationSeconds / 60)} min {lesson.isPreview && "· Preview"}</p>
    <LessonPlayer source={`/api/lessons/${lesson.id}/video`} />
    {progress && progress.totalLessons > 0 && <CompletionToggle lessonId={lesson.id} completed={progress.completedLessonIds.includes(lesson.id)} />}
    <nav className="flex justify-between gap-4" aria-label="Lesson navigation">
      {previous ? <Link className="underline" href={`/courses/${id}/lessons/${previous.id}`}>Previous lesson</Link> : <span />}
      {next && <Link className="underline" href={`/courses/${id}/lessons/${next.id}`}>Next lesson</Link>}
    </nav>
  </section>;
}
