import "server-only";

import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";

export type LessonDetail = {
  id: number;
  position: number;
  title: string;
  description: string;
  durationSeconds: number;
  isPreview: boolean;
  hasVideo: boolean;
};

export async function getLessonDetail(id: number): Promise<{ status: number; lesson?: LessonDetail }> {
  const token = await readToken();
  if (!token) return { status: 401 };
  const response = await fetch(`${API_URL}/lessons/${id}`, {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  if (!response.ok) return { status: response.status };
  return { status: response.status, lesson: await response.json() as LessonDetail };
}
