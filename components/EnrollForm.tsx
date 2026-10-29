"use client";

import { FormEvent, useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type EnrollFormProps = {
  courseId: number;
};

export default function EnrollForm({ courseId }: EnrollFormProps) {
  const [studentName, setStudentName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/enrollments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ studentName, email, courseId }),
      });
      const payload = (await response.json()) as { detail?: string };

      if (!response.ok) {
        throw new Error(payload.detail ?? "Could not submit enrollment.");
      }

      setMessage("Enrollment submitted successfully.");
      setStudentName("");
      setEmail("");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not connect to the course API. Check that the backend is running.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
      <h2 className="text-lg font-semibold">Enroll in this course</h2>
      <div className="space-y-1">
        <label htmlFor="student-name" className="text-sm font-medium">Full name</label>
        <Input
          id="student-name"
          autoComplete="name"
          required
          minLength={2}
          maxLength={160}
          value={studentName}
          onChange={(event) => setStudentName(event.target.value)}
          placeholder="Your full name"
        />
      </div>
      <div className="space-y-1">
        <label htmlFor="student-email" className="text-sm font-medium">Email</label>
        <Input
          id="student-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
        />
      </div>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Submitting…" : "Submit enrollment"}
      </Button>
      {message ? <p role="status" aria-live="polite" className="text-sm text-slate-600 dark:text-slate-300">{message}</p> : null}
    </form>
  );
}
