"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Bookmark } from "lucide-react";
import { SAVED_COURSES_EVENT, SAVED_COURSES_KEY, readSavedCourses, toggleCourseBookmark, type SavedCourse } from "@/lib/saved-courses";

const BookmarksContext = createContext<{ courses: SavedCourse[]; ready: boolean }>({ courses: [], ready: false });

export function BookmarksProvider({ children }: { children: ReactNode }) {
  const [courses, setCourses] = useState<SavedCourse[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => { setCourses(readSavedCourses()); setReady(true); };
    const storage = (event: StorageEvent) => { if (event.key === SAVED_COURSES_KEY || event.key === null) sync(); };
    sync();
    window.addEventListener(SAVED_COURSES_EVENT, sync);
    window.addEventListener("storage", storage);
    return () => {
      window.removeEventListener(SAVED_COURSES_EVENT, sync);
      window.removeEventListener("storage", storage);
    };
  }, []);
  return <BookmarksContext.Provider value={{ courses, ready }}>{children}</BookmarksContext.Provider>;
}

export function useBookmarks() {
  return useContext(BookmarksContext);
}

export function SaveCourseButton({ course, iconOnly = false }: { course: SavedCourse; iconOnly?: boolean }) {
  const { courses, ready } = useBookmarks();
  const [error, setError] = useState("");
  const saved = courses.some((item) => item.slug === course.slug);
  const label = saved ? `Remove ${course.name} from saved courses` : `Save ${course.name}`;
  return <span className="inline-flex flex-col items-start">
    <button type="button" disabled={!ready} aria-label={label} title={label} aria-pressed={saved}
      className={iconOnly
        ? "inline-grid h-9 w-9 shrink-0 place-items-center rounded-full border border-neutral-300 bg-white"
        : "secondary inline-flex items-center gap-2 px-4 py-2"}
      onClick={() => setError(toggleCourseBookmark(course) ? "" : "Browser storage is unavailable.")}>
      <Bookmark size={17} fill={saved ? "currentColor" : "none"} aria-hidden />
      {!iconOnly && (saved ? "Saved" : "Save course")}
    </button>
    {error && <span role="status" className="mt-1 text-xs">{error}</span>}
  </span>;
}
