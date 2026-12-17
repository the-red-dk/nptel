export const DASHBOARD_KEY = "nptelboard.dashboard.v1";
export const DASHBOARD_EVENT = "nptelboard-dashboard-change";

export const courseStatuses = ["Planned", "Studying", "Completed"] as const;
export type CourseStatus = typeof courseStatuses[number];
export type PersonalCourse = {
  slug: string;
  name: string;
  discipline?: string;
  status: CourseStatus;
  bookmarked?: boolean;
  results: { id: string; year: number; score: number }[];
};

export function readDashboard(): PersonalCourse[] {
  if (typeof window === "undefined") return [];
  try {
    const data: unknown = JSON.parse(localStorage.getItem(DASHBOARD_KEY) ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter((item): item is PersonalCourse =>
      item && typeof item.slug === "string" && /^[a-z0-9-]+$/.test(item.slug) &&
      typeof item.name === "string" && courseStatuses.includes(item.status) && Array.isArray(item.results)
    );
  } catch { return []; }
}

export function writeDashboard(update: (courses: PersonalCourse[]) => PersonalCourse[]): boolean {
  try {
    localStorage.setItem(DASHBOARD_KEY, JSON.stringify(update(readDashboard())));
    window.dispatchEvent(new Event(DASHBOARD_EVENT));
    return true;
  } catch { return false; }
}

export function savePersonalCourse(
  course: { slug: string; name: string; discipline?: string },
  result?: { id: string; year: number; score: number },
) {
  return writeDashboard((courses) => {
    const previous = courses.find((item) => item.slug === course.slug);
    const results = previous?.results ?? [];
    const updated: PersonalCourse = {
      ...previous, ...course,
      bookmarked: true,
      status: result ? "Completed" : previous?.status ?? "Planned",
      results: result && !results.some((item) => item.id === result.id) ? [...results, result] : results,
    };
    return [...courses.filter((item) => item.slug !== course.slug), updated];
  });
}

export function isCourseBookmarked(course: PersonalCourse) {
  // Courses saved before bookmarks were introduced remain saved.
  return course.bookmarked !== false;
}

export function toggleCourseBookmark(course: { slug: string; name: string; discipline?: string }) {
  return writeDashboard((courses) => {
    const existing = courses.find((item) => item.slug === course.slug);
    if (existing && isCourseBookmarked(existing)) {
      // Removing a bookmark must preserve any private results and progress.
      if (existing.results.length || existing.status !== "Planned") {
        return courses.map((item) => item.slug === course.slug ? { ...item, bookmarked: false } : item);
      }
      return courses.filter((item) => item.slug !== course.slug);
    }
    const updated: PersonalCourse = {
      ...existing, ...course, bookmarked: true,
      status: existing?.status ?? "Planned", results: existing?.results ?? [],
    };
    return [...courses.filter((item) => item.slug !== course.slug), updated];
  });
}
