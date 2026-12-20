import Link from "next/link";
import { gql } from "@/lib/graphql";
import { verifySession } from "@/lib/dal";
import ProgressBar from "@/components/ProgressBar";
import CancelEnrollmentButton from "@/components/CancelEnrollmentButton";

const MY_COURSES = `query MyCourses($id: ID!) {
  student(id: $id) { name enrollments { id enrolledAt course { id title credits } progress { percent completedLessons totalLessons nextLessonId } } }
}`;

type Result = { student: { name: string; enrollments: {
  id: string; enrolledAt: string; course: { id: string; title: string; credits: number };
  progress: { percent: number; completedLessons: number; totalLessons: number; nextLessonId: number | null };
}[] } | null };

export default async function MyCoursesPage() {
  const user = await verifySession();
  if (user.studentId === null) return <p>No student profile is linked to this account.</p>;
  const { student } = await gql<Result>(MY_COURSES, { id: String(user.studentId) });
  return <section className="mx-auto max-w-2xl space-y-5">
    <h1 className="text-2xl font-bold">My courses</h1>
    {!student?.enrollments.length ? <p>No courses yet. <Link href="/courses" className="underline">Browse the catalog</Link></p> : student.enrollments.map(({ id, course, enrolledAt, progress }) => <article key={id} className="space-y-3 rounded-xl border p-4">
      <h2 className="text-xl font-semibold">{course.title}</h2>
      <p>Enrolled {new Date(enrolledAt).toLocaleDateString()}</p>
      <ProgressBar progress={{ ...progress, completedLessonIds: [] }} />
      <Link className="underline" href={progress.nextLessonId ? `/courses/${course.id}/lessons/${progress.nextLessonId}` : `/courses/${course.id}`}>Continue</Link>
      <CancelEnrollmentButton enrollmentId={id} />
    </article>)}
  </section>;
}
