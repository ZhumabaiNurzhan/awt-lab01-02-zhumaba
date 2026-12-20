import { proxyAdmin } from "@/lib/admin-proxy.server";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyAdmin(request, `/courses/${encodeURIComponent(id)}`, "PUT");
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyAdmin(request, `/courses/${encodeURIComponent(id)}`, "DELETE");
}
