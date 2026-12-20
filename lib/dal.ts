import "server-only";

import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { API_URL } from "@/lib/api";
import { deleteSession, readToken } from "@/lib/session";

export type SessionUser = {
  id: number;
  email: string;
  role: "student" | "admin";
  studentId: number | null;
};

export async function verifySession(): Promise<SessionUser> {
  const currentPath = (await headers()).get("x-pathname") ?? "/account";
  const safePath = currentPath.startsWith("/") && !currentPath.startsWith("//") && !currentPath.includes("\\") ? currentPath : "/account";
  const token = await readToken();
  if (!token) redirect(`/login?next=${encodeURIComponent(safePath)}`);

  const response = await fetch(`${API_URL}/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (response.status === 401) {
    await deleteSession();
    redirect(`/login?next=${encodeURIComponent(safePath)}&expired=1`);
  }
  if (!response.ok) throw new Error(`Session verification failed: ${response.status}`);

  return (await response.json()) as SessionUser;
}
