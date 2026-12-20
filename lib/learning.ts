import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";

export type Progress = {
  completedLessonIds: number[];
  completedLessons: number;
  totalLessons: number;
  percent: number;
  nextLessonId: number | null;
};

export async function getProgress(courseId: string): Promise<Progress | null> {
  const token = await readToken();
  if (!token) return null;
  const response = await fetch(`${API_URL}/courses/${encodeURIComponent(courseId)}/progress`, {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  if (!response.ok) return null;
  return response.json();
}
