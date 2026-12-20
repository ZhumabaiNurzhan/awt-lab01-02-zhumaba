"use client";

import { useEffect, useState } from "react";

type Counts = { likes: number; enrolledCount: number };

export default function CourseLiveCounts({ courseId, likes, enrolledCount }: Counts & { courseId: string }) {
  const [counts, setCounts] = useState({ likes, enrolledCount });
  useEffect(() => {
    let stopped = false;
    let socket: WebSocket | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let delay = 1000;
    async function connect() {
      if (stopped || !process.env.NEXT_PUBLIC_WS_URL) return;
      try {
        const response = await fetch("/api/ws/ticket", { method: "POST" });
        if (response.status === 401 || response.status === 403) return;
        if (!response.ok) throw new Error("Ticket request failed");
        const data = await response.json() as { ticket: string };
        const url = new URL(process.env.NEXT_PUBLIC_WS_URL);
        url.searchParams.set("ticket", data.ticket);
        url.searchParams.set("courseId", courseId);
        socket = new WebSocket(url);
        socket.onopen = () => { delay = 1000; };
        socket.onmessage = event => {
          try {
            const update = JSON.parse(String(event.data)) as { type: string; courseId: string; likes: number; enrolledCount: number };
            if (update.type === "course.updated" && update.courseId === courseId) setCounts({ likes: update.likes, enrolledCount: update.enrolledCount });
          } catch { /* Ignore malformed messages and keep the page usable. */ }
        };
        socket.onclose = () => {
          if (!stopped) { timer = setTimeout(connect, delay); delay = Math.min(delay * 2, 30000); }
        };
        socket.onerror = () => socket?.close();
      } catch {
        if (!stopped) { timer = setTimeout(connect, delay); delay = Math.min(delay * 2, 30000); }
      }
    }
    void connect();
    return () => { stopped = true; if (timer) clearTimeout(timer); socket?.close(); };
  }, [courseId]);
  return <span aria-live="polite">{counts.enrolledCount} enrolled · {counts.likes} likes</span>;
}
