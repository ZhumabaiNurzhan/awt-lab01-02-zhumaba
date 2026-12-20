import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";
import { hasSameOrigin } from "@/lib/origin.server";

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return Response.json({ detail: "Invalid request origin" }, { status: 403 });
  const token = await readToken();
  if (!token) return Response.json({ detail: "Sign in required" }, { status: 401 });
  try {
    const input = await request.json() as { courseId?: string };
    if (!input.courseId || input.courseId.length > 64) return Response.json({ detail: "Invalid course id" }, { status: 422 });
    const userResponse = await fetch(`${API_URL}/me`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!userResponse.ok) return Response.json({ detail: "Session expired" }, { status: userResponse.status });
    const user = await userResponse.json() as { studentId: number | null };
    if (user.studentId === null) return Response.json({ detail: "Student profile required" }, { status: 403 });
    const response = await fetch(`${API_URL}/enrollments`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ courseId: input.courseId, studentId: user.studentId }), cache: "no-store",
    });
    return new Response(await response.text(), { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" } });
  } catch {
    return Response.json({ detail: "Enrollment service unavailable" }, { status: 503 });
  }
}
