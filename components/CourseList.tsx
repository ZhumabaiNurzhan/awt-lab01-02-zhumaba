"use client";

import { useState } from "react";
import useSWR from "swr";
import CourseCard from "./CourseCard";
import { mapCourse, type Course } from "@/lib/courses";

async function fetchCatalog(url: string): Promise<Course[]> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not load courses");
  return (await response.json()).map(mapCourse);
}

export default function CourseList({ initialCourses }: { initialCourses: Course[] }) {
  const [level, setLevel] = useState("");
  const [sort, setSort] = useState("popular");
  const [elective, setElective] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const params = new URLSearchParams({ sort, page: String(page), page_size: "20" });
  if (level) params.set("level", level);
  if (elective) params.set("is_elective", "true");
  if (search.trim()) params.set("q", search.trim());
  const initial = !level && sort === "popular" && !elective && !search.trim() && page === 1;
  const { data, error, isLoading, mutate } = useSWR(
    initial ? null : `/api/catalog?${params}`, fetchCatalog
  );
  const courses = initial ? initialCourses : data ?? [];

  return <section className="space-y-5">
    <div className="flex flex-wrap items-center gap-4 rounded-xl border p-4">
      <label>Title <input className="rounded border p-2" maxLength={120} placeholder="Search courses" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} /></label>
      <label>Level <select className="rounded border p-2" value={level} onChange={e => { setLevel(e.target.value); setPage(1); }}>
        <option value="">All levels</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
      </select></label>
      <label>Sort <select className="rounded border p-2" value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}>
        <option value="popular">Popular</option><option value="title">Title</option>
      </select></label>
      <label className="flex gap-2"><input type="checkbox" checked={elective} onChange={e => { setElective(e.target.checked); setPage(1); }} /> Electives only</label>
    </div>
    {error ? <p role="alert">Could not load courses. <button onClick={() => mutate()}>Retry</button></p> : isLoading && !initial ? <p>Loading courses…</p> : courses.length ?
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{courses.map(course => <CourseCard key={course.id} {...course} />)}</div> :
      <p>No courses found. Change the filters or return to the first page.</p>}
    <div className="flex items-center gap-4"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page}</span><button disabled={courses.length < 20} onClick={() => setPage(page + 1)}>Next</button></div>
  </section>;
}
