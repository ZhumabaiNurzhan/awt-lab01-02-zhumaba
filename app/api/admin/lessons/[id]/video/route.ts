import { proxyAdmin } from "@/lib/admin-proxy.server";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyAdmin(request, `/lessons/${encodeURIComponent(id)}/video`, "PUT");
}
