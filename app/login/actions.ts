"use server";

import { redirect } from "next/navigation";

import { API_URL } from "@/lib/api";
import { saveToken } from "@/lib/session";

export type LoginState = { error?: string; email?: string } | undefined;

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      body: new URLSearchParams({ username: email, password }),
      cache: "no-store",
    });
  } catch {
    return { error: "Invalid e-mail or password", email };
  }

  if (!response.ok) return { error: "Invalid e-mail or password", email };
  const body = (await response.json()) as { access_token?: string };
  if (!body.access_token) return { error: "Invalid e-mail or password", email };

  await saveToken(body.access_token, 15 * 60);
  redirect("/account");
}
