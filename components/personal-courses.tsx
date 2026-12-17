"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import { DASHBOARD_EVENT, DASHBOARD_KEY, readDashboard, savePersonalCourse, type PersonalCourse } from "@/lib/personal-dashboard";

export function usePersonalCourses() {
  const [courses, setCourses] = useState<PersonalCourse[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => { setCourses(readDashboard()); setReady(true); };
    const storage = (event: StorageEvent) => { if (event.key === DASHBOARD_KEY || event.key === null) sync(); };
    sync();
    window.addEventListener(DASHBOARD_EVENT, sync);
    window.addEventListener("storage", storage);
    return () => {
      window.removeEventListener(DASHBOARD_EVENT, sync);
      window.removeEventListener("storage", storage);
    };
  }, []);
  return { courses, ready };
}

export function SaveCourseButton({ course }: { course: { slug: string; name: string; discipline: string } }) {
  const { courses } = usePersonalCourses();
  const [error, setError] = useState("");
  const saved = courses.some((item) => item.slug === course.slug);
  return <div>
    {saved ? <Link href="/dashboard" className="secondary inline-flex items-center gap-2 px-4 py-2"><Bookmark size={16} /> Saved · Dashboard</Link>
      : <button type="button" className="secondary inline-flex items-center gap-2 px-4 py-2" onClick={() => {
        if (!savePersonalCourse(course)) setError("Browser storage is unavailable.");
      }}><Bookmark size={16} /> Save course</button>}
    {error && <p role="status" className="mt-2 text-sm">{error}</p>}
  </div>;
}
