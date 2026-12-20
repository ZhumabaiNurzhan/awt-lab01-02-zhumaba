"use client";

import { useActionState } from "react";
import Link from "next/link";
import { register } from "./actions";

export default function RegisterPage() {
  const [state, action, pending] = useActionState(register, undefined);
  return <main className="mx-auto max-w-sm p-6">
    <h1 className="text-2xl font-bold">Create your account</h1>
    <form action={action} className="mt-4 flex flex-col gap-3">
      <label>Name<input name="name" autoComplete="name" minLength={2} maxLength={120} required className="mt-1 w-full rounded border p-2" /></label>
      <label>E-mail<input name="email" type="email" autoComplete="email" required defaultValue={state?.email} className="mt-1 w-full rounded border p-2" /></label>
      <label>Password<input name="password" type="password" autoComplete="new-password" minLength={15} maxLength={128} required className="mt-1 w-full rounded border p-2" /></label>
      {state?.error ? <p role="alert" className="text-red-600">{state.error}</p> : null}
      <button disabled={pending} className="rounded bg-blue-600 p-2 text-white">{pending ? "Creating…" : "Create account"}</button>
    </form>
    <p className="mt-4">Already registered? <Link className="underline" href="/login">Log in</Link></p>
  </main>;
}
