import Link from "next/link";
import { verifySession } from "@/lib/dal";

export default async function AdminPage() {
  const user = await verifySession();
  if (user.role !== "admin") return <main className="p-6"><h1 className="text-2xl font-bold">Administrator access required</h1></main>;
  return <main className="mx-auto max-w-3xl space-y-4 p-6"><h1 className="text-3xl font-bold">Administration</h1><Link className="underline" href="/admin/courses">Manage courses and lessons</Link></main>;
}
