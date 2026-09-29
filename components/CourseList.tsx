"use client";

import { useState } from "react";
import CourseCard from "./CourseCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Course } from "@/lib/courses";

type CourseListProps = {
  initialCourses: Course[];
};

export default function CourseList({ initialCourses }: CourseListProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCourses = initialCourses.filter((course) =>
    course.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="relative max-w-xl">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
          <span className="text-slate-400 dark:text-slate-500">🔍</span>
        </div>
        <Input
          type="text"
          placeholder="Search courses by title (e.g. Frontend, API)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-12 w-full pl-11 pr-4 py-3.5 bg-white border-slate-200 rounded-xl shadow-sm text-slate-700 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:placeholder:text-slate-500"
        />
      </div>

      {filteredCourses.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCourses.map((course) => (
            <CourseCard
              key={course.id}
              id={course.id}
              title={course.title}
              description={course.description}
              credits={course.credits}
              likes={course.likes}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-3 bg-white rounded-2xl border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
          <span className="text-4xl">📭</span>
          <p className="text-slate-500 text-lg dark:text-slate-400">
            No courses found matching &quot;{searchQuery}&quot;
          </p>
          <Button variant="link" onClick={() => setSearchQuery("")} className="text-indigo-600 dark:text-indigo-400">
            Clear search
          </Button>
        </div>
      )}
    </div>
  );
}
