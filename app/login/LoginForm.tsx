"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "./actions";

export default function LoginForm({ nextPath, expired }: { nextPath: string; expired: boolean }) {
  const [state, action, pending] = useActionState(login, undefined);
  return <main className="mx-auto max-w-sm p-6">
    <h1 className="text-2xl font-bold">Log in</h1>
    {expired && <p role="status" className="mt-3">Session expired. Please sign in again.</p>}
    <form action={action} className="mt-4 flex flex-col gap-3">
      <input type="hidden" name="next" value={nextPath} />
      <label>E-mail<input name="email" type="email" autoComplete="username" required defaultValue={state?.email} placeholder="E-mail" className="mt-1 w-full rounded border p-2" /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required placeholder="Password" className="mt-1 w-full rounded border p-2" /></label>
      {state?.error ? <p role="alert" className="text-red-600">{state.error}</p> : null}
      <button disabled={pending} className="rounded bg-blue-600 p-2 text-white">{pending ? "Logging in…" : "Log in"}</button>
    </form>
    <p className="mt-4">New here? <Link className="underline" href="/register">Create an account</Link></p>
  </main>;
}
