import { API_URL } from "@/lib/api";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const response = await fetch(`${API_URL}/courses/${encodeURIComponent(id)}`, { cache: "no-store" });
    return new Response(await response.text(), { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" } });
  } catch {
    return Response.json({ detail: "Catalog unavailable" }, { status: 503 });
  }
}
