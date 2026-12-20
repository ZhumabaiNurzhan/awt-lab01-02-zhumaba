import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";
import { hasSameOrigin } from "@/lib/origin.server";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!hasSameOrigin(request)) return Response.json({ detail: "Invalid request origin" }, { status: 403 });
  const token = await readToken();
  if (!token) return Response.json({ detail: "Sign in required" }, { status: 401 });
  const { id } = await params;
  try {
    const response = await fetch(`${API_URL}/courses/${encodeURIComponent(id)}/like`, {
      method: "POST", headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
    });
    return new Response(await response.text(), { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" } });
  } catch {
    return Response.json({ detail: "Course service unavailable" }, { status: 503 });
  }
}
