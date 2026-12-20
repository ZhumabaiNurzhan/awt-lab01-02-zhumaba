import type { MetadataRoute } from "next";
import { getCourses } from "@/lib/courses";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const courses = [];
  for (let page = 1; ; page++) {
    const batch = await getCourses({ page });
    courses.push(...batch);
    if (batch.length < 20) break;
  }
  return ["", "/courses", ...courses.map(course => `/courses/${encodeURIComponent(course.id)}`)]
    .map(path => ({ url: `${base}${path}` }));
}
