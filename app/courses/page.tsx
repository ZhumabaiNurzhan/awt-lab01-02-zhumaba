import CourseList from "@/components/CourseList";
import { getCourses } from "@/lib/courses";

export default async function CoursesPage() {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-bold mb-6 text-slate-900 dark:text-slate-50">
        Course Catalog
      </h1>
      <CourseList initialCourses={await getCourses()} />
    </div>
  );
}
