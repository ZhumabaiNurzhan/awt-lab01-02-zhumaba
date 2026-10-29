import type { Course } from "@/lib/courses";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ??
  "http://127.0.0.1:8000";

export type CourseQuery = {
  search?: string;
  sortBy?: "id" | "title" | "credits" | "likes";
  order?: "asc" | "desc";
  limit?: number;
  offset?: number;
};

export type ApiCourse = Course & {
  isElective: boolean;
};

function toQueryString(query: CourseQuery = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const encoded = params.toString();
  return encoded ? `?${encoded}` : "";
}

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    if (response.status === 404) throw new Error("Course not found");
    throw new Error(`Course API request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export function fetchCourses(query: CourseQuery = {}): Promise<ApiCourse[]> {
  return request<ApiCourse[]>(`/courses${toQueryString(query)}`);
}

export function fetchCourse(id: number | string): Promise<ApiCourse> {
  return request<ApiCourse>(`/courses/${encodeURIComponent(String(id))}`);
}

export { API_BASE_URL };
