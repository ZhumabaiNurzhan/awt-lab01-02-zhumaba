import { verifySession } from "@/lib/dal";

import { logout } from "./actions";

export default async function AccountPage() {
  const user = await verifySession();

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-bold">Account</h1>
      <p className="mt-2">{user.email}</p>
      <p>Role: {user.role}</p>
      {user.studentId !== null ? <p>Student ID: {user.studentId}</p> : null}
      <form action={logout} className="mt-4">
        <button className="rounded bg-slate-800 px-4 py-2 text-white">Log out</button>
      </form>
    </main>
  );
}
