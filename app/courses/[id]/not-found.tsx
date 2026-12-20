import Link from "next/link";

export default function CourseNotFound() {
  return <section className="space-y-3 p-6"><h1 className="text-2xl font-bold">Course not found</h1><Link href="/courses" className="underline">Return to catalog</Link></section>;
}
