import "server-only";

import { redirect } from "next/navigation";

import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";

export type SessionUser = {
  id: number;
  email: string;
  role: "student" | "admin";
  studentId: number | null;
};

export async function verifySession(): Promise<SessionUser> {
  const token = await readToken();
  if (!token) redirect("/login");

  const response = await fetch(`${API_URL}/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (response.status === 401) redirect("/login");
  if (!response.ok) throw new Error(`Session verification failed: ${response.status}`);

  return (await response.json()) as SessionUser;
}
