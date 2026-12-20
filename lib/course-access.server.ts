import "server-only";

import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";

type User = { id: number; role: "student" | "admin"; studentId: number | null };
type Enrollment = { id: number; courseId: string };

export async function getCourseAccess(courseId: string): Promise<{ signedIn: boolean; canEnroll: boolean; enrollmentId: number | null }> {
  const token = await readToken();
  if (!token) return { signedIn: false, canEnroll: false, enrollmentId: null };
  const userResponse = await fetch(`${API_URL}/me`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!userResponse.ok) return { signedIn: false, canEnroll: false, enrollmentId: null };
  const user = await userResponse.json() as User;
  if (user.studentId === null) return { signedIn: true, canEnroll: false, enrollmentId: null };
  const response = await fetch(`${API_URL}/students/${user.studentId}/enrollments`, {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  if (!response.ok) return { signedIn: true, canEnroll: user.role === "student", enrollmentId: null };
  const enrollments = await response.json() as Enrollment[];
  const enrollment = enrollments.find(item => item.courseId === courseId);
  return { signedIn: true, canEnroll: user.role === "student", enrollmentId: enrollment?.id ?? null };
}
