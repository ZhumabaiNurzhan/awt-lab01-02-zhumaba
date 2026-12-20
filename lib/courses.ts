export type Course = {
  id: string;
  title: string;
  description: string;
  credits: number;
  isElective: boolean;
  likes: number;
  level: string;
  enrolledCount: number;
  lessonsCount: number;
  durationSeconds: number;
};

export type Enrollment = {
  id: number;
  courseId: string;
  studentName: string;
};

type CourseDto = {
  id: string | number;
  title: string;
  description: string;
  credits: number;
  is_elective?: boolean;
  isElective?: boolean;
  likes: number;
  level: string;
  enrolledCount?: number;
  lessonsCount?: number;
  durationSeconds?: number;
};

type EnrollmentDto = {
  id: number;
  course_id?: string;
  courseId?: string;
  student_name?: string;
  studentName?: string;
};

export function getApiUrl(): string {
  const url = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!url) throw new Error("API_URL is not set: create .env.local");
  return url;
}

export function getPublicApiUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL;
  if (!url) throw new Error("NEXT_PUBLIC_API_URL is not set: create .env.local");
  return url;
}

export function mapCourse(dto: CourseDto): Course {
  return {
    id: String(dto.id),
    title: dto.title,
    description: dto.description,
    credits: dto.credits,
    isElective: dto.isElective ?? Boolean(dto.is_elective),
    likes: dto.likes,
    level: dto.level,
    enrolledCount: dto.enrolledCount ?? 0,
    lessonsCount: dto.lessonsCount ?? 0,
    durationSeconds: dto.durationSeconds ?? 0,
  };
}

export type LessonSummary = { id: number; position: number; title: string; durationSeconds: number; isPreview: boolean };

export async function getLessons(id: string): Promise<LessonSummary[]> {
  const res = await fetch(`${getApiUrl()}/courses/${encodeURIComponent(id)}/lessons`, { cache: "no-store" });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export function mapEnrollment(dto: EnrollmentDto): Enrollment {
  return {
    id: dto.id,
    courseId: dto.courseId ?? dto.course_id ?? "",
    studentName: dto.studentName ?? dto.student_name ?? "",
  };
}

export type CatalogFilters = { level?: string; sort?: string; isElective?: boolean; page?: number; q?: string };

export async function getCourses(filters: CatalogFilters = {}): Promise<Course[]> {
  const params = new URLSearchParams({ page: String(filters.page ?? 1), page_size: "20" });
  if (filters.level) params.set("level", filters.level);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.isElective !== undefined) params.set("is_elective", String(filters.isElective));
  if (filters.q) params.set("q", filters.q);
  const res = await fetch(`${getApiUrl()}/courses?${params}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data: CourseDto[] = await res.json();
  return data.map(mapCourse);
}

export async function getCourse(id: string): Promise<Course | undefined> {
  const res = await fetch(`${getApiUrl()}/courses/${id}`, { cache: "no-store" });
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data: CourseDto = await res.json();
  return mapCourse(data);
}
