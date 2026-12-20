import { ImageResponse } from "next/og";
import { getCourse } from "@/lib/courses";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const course = await getCourse(id);
  return new ImageResponse(<div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: "100%", height: "100%", padding: 70, background: "#172554", color: "white" }}>
    <div style={{ fontSize: 30, color: "#a5b4fc" }}>Course Catalog</div>
    <div style={{ fontSize: 58, fontWeight: 700 }}>{course?.title ?? "Course Catalog"}</div>
    <div style={{ fontSize: 28 }}>{course ? `${course.level} · ${course.credits} credits` : "Explore courses"}</div>
  </div>, size);
}
