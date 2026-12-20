"use client";

export default function CourseError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="space-y-3 p-6"><p role="alert">Could not load this course. Please try again.</p><button className="underline" onClick={reset}>Retry</button></section>;
}
