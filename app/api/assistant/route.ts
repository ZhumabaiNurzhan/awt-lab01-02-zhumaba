import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";
import { hasSameOrigin } from "@/lib/origin.server";

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return Response.json({ detail: "Invalid request origin" }, { status: 403 });
  const token = await readToken();
  if (!token) return Response.json({ detail: "Sign in required" }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const mode = params.get("mode");
  const q = params.get("q") ?? "";
  if (mode !== "search" && mode !== "recommend" && mode !== "ask") {
    return Response.json({ detail: "Unknown mode" }, { status: 400 });
  }
  const path = mode === "search" ? `/search?${new URLSearchParams({ q })}` : `/ai/${mode}`;
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: mode === "search" ? "GET" : "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: mode === "search" ? undefined : JSON.stringify(mode === "ask" ? { question: q } : { interests: q }),
      cache: "no-store",
    });
    return new Response(await response.text(), { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" } });
  } catch {
    return Response.json({ detail: "Assistant unavailable" }, { status: 503 });
  }
}
