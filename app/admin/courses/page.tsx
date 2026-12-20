import { notFound } from "next/navigation";
import { verifySession } from "@/lib/dal";
import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";
import AdminCourses from "@/components/AdminCourses";

type Lesson = { id: number; position: number; title: string; description: string; durationSeconds: number; isPreview: boolean; hasVideo: boolean; videoType: string | null; videoSize: number | null };
type Course = { id: string; title: string; description: string; credits: number; isElective: boolean; level: string; lessonsCount: number };

export default async function AdminCoursesPage() {
  const user = await verifySession();
  if (user.role !== "admin") notFound();
  const token = await readToken();
  if (!token) notFound();
  const response = await fetch(`${API_URL}/courses?page_size=100&sort=title`, { cache: "no-store" });
  if (!response.ok) throw new Error("Could not load courses");
  const courses = await response.json() as Course[];
  const withLessons = await Promise.all(courses.map(async course => {
    const result = await fetch(`${API_URL}/courses/${encodeURIComponent(course.id)}/lessons`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!result.ok) throw new Error("Could not load lessons");
    const lessons = await result.json() as Lesson[];
    return { ...course, lessons };
  }));
  return <AdminCourses initialCourses={withLessons} />;
}
