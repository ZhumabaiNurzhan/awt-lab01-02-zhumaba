import "server-only";

import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";
import { hasSameOrigin } from "@/lib/origin.server";

export async function proxyAdmin(request: Request, path: string, method: "POST" | "PUT" | "DELETE") {
  if (!hasSameOrigin(request)) return Response.json({ detail: "Invalid request origin" }, { status: 403 });
  const token = await readToken();
  if (!token) return Response.json({ detail: "Sign in required" }, { status: 401 });
  try {
    const headers = new Headers({ Authorization: `Bearer ${token}` });
    const contentType = request.headers.get("content-type");
    if (contentType) headers.set("Content-Type", contentType);
    const init: RequestInit & { duplex?: "half" } = { method, headers, cache: "no-store" };
    if (method !== "DELETE") {
      init.body = request.body;
      init.duplex = "half";
    }
    const response = await fetch(`${API_URL}${path}`, init);
    const resultHeaders = new Headers();
    const responseType = response.headers.get("content-type");
    if (responseType) resultHeaders.set("content-type", responseType);
    return new Response(response.body, { status: response.status, headers: resultHeaders });
  } catch {
    return Response.json({ detail: "Admin API unavailable" }, { status: 503 });
  }
}
