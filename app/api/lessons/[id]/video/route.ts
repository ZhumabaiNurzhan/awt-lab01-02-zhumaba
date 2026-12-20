import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = await readToken();
  if (!token) return Response.json({ detail: "Sign in required" }, { status: 401 });
  const { id } = await params;
  try {
    const response = await fetch(`${API_URL}/lessons/${encodeURIComponent(id)}/video`, {
      headers: { Authorization: `Bearer ${token}`, ...(request.headers.get("range") ? { Range: request.headers.get("range")! } : {}) },
      cache: "no-store",
    });
    const headers = new Headers();
    for (const name of ["content-type", "content-length", "content-range", "accept-ranges", "cache-control"]) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(response.body, { status: response.status, headers });
  } catch {
    return Response.json({ detail: "Video unavailable" }, { status: 503 });
  }
}
