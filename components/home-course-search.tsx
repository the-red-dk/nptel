"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CourseCombobox } from "@/components/course-combobox";

export function HomeCourseSearch() {
  const router = useRouter();
  const [courseId, setCourseId] = useState("");
  const [courseName, setCourseName] = useState("");
  const [slug, setSlug] = useState("");
  const [query, setQuery] = useState("");
  return <div className="mt-7 max-w-lg">
    <form className="flex gap-2" onSubmit={(event) => {
      event.preventDefault();
      if (slug) router.push(`/course/${slug}`);
      else if (query.trim()) router.push(`/explore?q=${encodeURIComponent(query.trim())}`);
    }}>
      <CourseCombobox value={courseId} onQueryChange={setQuery} onChange={(id, name, courseSlug) => {
        setCourseId(id); setCourseName(name); setSlug(courseSlug);
        if (courseSlug) router.push(`/course/${courseSlug}`);
      }} />
      <button type="submit" disabled={!slug && !query.trim()} className="primary shrink-0">Search ↗</button>
    </form>
    <div aria-live="polite" className="sr-only">{courseName ? `Selected ${courseName}` : "Select a course to search"}</div>
  </div>;
}
