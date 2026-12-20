import { proxyAdmin } from "@/lib/admin-proxy.server";

export async function POST(request: Request) {
  return proxyAdmin(request, "/courses", "POST");
}
