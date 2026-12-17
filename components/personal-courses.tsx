"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Bookmark } from "lucide-react";
import { DASHBOARD_EVENT, DASHBOARD_KEY, isCourseBookmarked, readDashboard, toggleCourseBookmark, type PersonalCourse } from "@/lib/personal-dashboard";

const PersonalCoursesContext = createContext<{ courses: PersonalCourse[]; ready: boolean }>({ courses: [], ready: false });

export function PersonalCoursesProvider({ children }: { children: ReactNode }) {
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
  return <PersonalCoursesContext.Provider value={{ courses, ready }}>{children}</PersonalCoursesContext.Provider>;
}

export function usePersonalCourses() {
  return useContext(PersonalCoursesContext);
}

export function SaveCourseButton({ course, iconOnly = false }: {
  course: { slug: string; name: string; discipline?: string };
  iconOnly?: boolean;
}) {
  const { courses, ready } = usePersonalCourses();
  const [error, setError] = useState("");
  const saved = courses.some((item) => item.slug === course.slug && isCourseBookmarked(item));
  const label = saved ? `Remove ${course.name} from saved courses` : `Save ${course.name}`;
  return <span className="inline-flex flex-col items-start">
    <button type="button" disabled={!ready} aria-label={label} title={label} aria-pressed={saved}
      className={iconOnly
        ? "inline-grid h-9 w-9 shrink-0 place-items-center rounded-full border border-neutral-300 bg-white"
        : "secondary inline-flex items-center gap-2 px-4 py-2"}
      onClick={() => {
        setError(toggleCourseBookmark(course) ? "" : "Browser storage is unavailable.");
      }}>
      <Bookmark size={17} fill={saved ? "currentColor" : "none"} aria-hidden />
      {!iconOnly && (saved ? "Saved" : "Save course")}
    </button>
    {error && <span role="status" className="mt-1 text-xs">{error}</span>}
  </span>;
}
