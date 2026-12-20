import "server-only";

import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";

export type CurrentUser = {
  id: number;
  email: string;
  role: "student" | "admin";
  studentId: number | null;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = await readToken();
  if (!token) return null;
  try {
    const response = await fetch(`${API_URL}/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as CurrentUser;
  } catch {
    return null;
  }
}
