import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";
import { hasSameOrigin } from "@/lib/origin.server";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!hasSameOrigin(request)) return Response.json({ detail: "Invalid request origin" }, { status: 403 });
  const token = await readToken();
  if (!token) return Response.json({ detail: "Sign in required" }, { status: 401 });
  const { id } = await params;
  if (!/^\d+$/.test(id)) return Response.json({ detail: "Invalid enrollment id" }, { status: 422 });
  try {
    const response = await fetch(`${API_URL}/enrollments/${id}`, {
      method: "DELETE", headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
    });
    return new Response(null, { status: response.status });
  } catch {
    return Response.json({ detail: "Enrollment service unavailable" }, { status: 503 });
  }
}
