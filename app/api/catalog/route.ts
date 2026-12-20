import { API_URL } from "@/lib/api";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  try {
    const response = await fetch(`${API_URL}/courses?${query}`, { cache: "no-store" });
    return new Response(await response.text(), { status: response.status, headers: {
      "Content-Type": response.headers.get("content-type") ?? "application/json",
      "X-Total-Count": response.headers.get("x-total-count") ?? "0",
    } });
  } catch {
    return Response.json({ detail: "Catalog unavailable" }, { status: 503 });
  }
}
