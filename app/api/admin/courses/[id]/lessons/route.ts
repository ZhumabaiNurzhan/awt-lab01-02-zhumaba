import { proxyAdmin } from "@/lib/admin-proxy.server";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyAdmin(request, `/courses/${encodeURIComponent(id)}/lessons`, "POST");
}
