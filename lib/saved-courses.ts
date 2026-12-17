// Keep the original storage key so existing bookmarks remain available.
export const SAVED_COURSES_KEY = "nptelboard.dashboard.v1";
export const SAVED_COURSES_EVENT = "nptelboard-dashboard-change";

export type SavedCourse = { slug: string; name: string; discipline?: string };
type StoredCourse = SavedCourse & { bookmarked?: boolean; [key: string]: unknown };

function readStoredCourses(): StoredCourse[] {
  if (typeof window === "undefined") return [];
  try {
    const data: unknown = JSON.parse(localStorage.getItem(SAVED_COURSES_KEY) ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter((item): item is StoredCourse =>
      item && typeof item.slug === "string" && /^[a-z0-9-]+$/.test(item.slug) && typeof item.name === "string"
    );
  } catch { return []; }
}

export function readSavedCourses(): SavedCourse[] {
  return readStoredCourses().filter((course) => course.bookmarked !== false).map(({ slug, name, discipline }) => ({
    slug, name, discipline: typeof discipline === "string" ? discipline : undefined,
  }));
}

export function toggleCourseBookmark(course: SavedCourse): boolean {
  try {
    const stored = readStoredCourses();
    const existing = stored.find((item) => item.slug === course.slug);
    let updated: StoredCourse[];
    if (existing && existing.bookmarked !== false) {
      // Preserve legacy private score records when removing a bookmark.
      const hasLegacyHistory = (Array.isArray(existing.results) && existing.results.length > 0) ||
        (typeof existing.status === "string" && existing.status !== "Planned");
      updated = hasLegacyHistory
        ? stored.map((item) => item.slug === course.slug ? { ...item, bookmarked: false } : item)
        : stored.filter((item) => item.slug !== course.slug);
    } else {
      updated = [...stored.filter((item) => item.slug !== course.slug), { ...existing, ...course, bookmarked: true }];
    }
    localStorage.setItem(SAVED_COURSES_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(SAVED_COURSES_EVENT));
    return true;
  } catch { return false; }
}
