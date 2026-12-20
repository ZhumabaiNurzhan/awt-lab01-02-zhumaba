import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";
import { hasSameOrigin } from "@/lib/origin.server";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!hasSameOrigin(request)) return Response.json({ detail: "Invalid request origin" }, { status: 403 });
  const token = await readToken();
  if (!token) return Response.json({ detail: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const response = await fetch(`${API_URL}/lessons/${encodeURIComponent(id)}/progress`, {
    method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: await request.text(), cache: "no-store",
  });
  return new Response(await response.text(), { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" } });
}
