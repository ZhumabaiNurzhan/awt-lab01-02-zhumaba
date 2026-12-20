"use server";

import { redirect } from "next/navigation";

import { API_URL } from "@/lib/api";
import { saveToken } from "@/lib/session";

export type LoginState = { error?: string; email?: string } | undefined;

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const requestedNext = String(formData.get("next") ?? "/account");
  const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") && !requestedNext.includes("\\") ? requestedNext : "/account";
  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST", body: new URLSearchParams({ username: email, password }), cache: "no-store",
    });
    if (!response.ok) return { error: response.status === 429 ? "Too many failed attempts. Try again later." : "Invalid e-mail or password", email };
    const body = await response.json() as { access_token?: string };
    if (!body.access_token) return { error: "Invalid e-mail or password", email };
    await saveToken(body.access_token, 15 * 60);
  } catch {
    return { error: "Sign-in service is unavailable", email };
  }
  redirect(next);
}
