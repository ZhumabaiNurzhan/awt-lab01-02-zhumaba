"use client";

import { useState } from "react";
import useSWR from "swr";
import { getPublicApiUrl, mapCourse, type Course } from "@/lib/courses";

async function fetcher(url: string): Promise<Course[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  return data.map(mapCourse);
}

export function ElectiveFilter() {
  const [onlyElective, setOnlyElective] = useState(false);
  const query = onlyElective ? "?is_elective=true" : "";
  const { data, error, isLoading } = useSWR(
    `${getPublicApiUrl()}/courses${query}`,
    fetcher
  );

  return (
    <div>
      <label className="flex items-center gap-2 mb-4">
        <input
          type="checkbox"
          checked={onlyElective}
          onChange={(e) => setOnlyElective(e.target.checked)}
        />
        Electives only
      </label>
      {error && <p>Failed to load courses</p>}
      {isLoading && <p>Loading…</p>}
      {data && (
        <ul className="list-disc pl-6">
          {data.map((c) => (
            <li key={c.id}>
              {c.title} — {c.credits} cr.{c.isElective && " · elective"}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
