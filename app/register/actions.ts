"use server";

import { redirect } from "next/navigation";

import { API_URL } from "@/lib/api";
import { saveToken } from "@/lib/session";

export type RegisterState = { error?: string; email?: string } | undefined;

export async function register(_previous: RegisterState, formData: FormData): Promise<RegisterState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (name.length < 2 || name.length > 120) return { error: "Name must be 2 to 120 characters", email };
  if (password.length < 15 || password.length > 128) return { error: "Password must be 15 to 128 characters", email };
  try {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }), cache: "no-store",
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null) as { detail?: string } | null;
      return { error: response.status === 409 ? "An account with this e-mail already exists" : body?.detail ?? "Could not create account", email };
    }
    const body = await response.json() as { access_token?: string };
    if (!body.access_token) return { error: "Could not create account", email };
    await saveToken(body.access_token, 15 * 60);
  } catch {
    return { error: "Registration service is unavailable", email };
  }
  redirect("/account");
}
