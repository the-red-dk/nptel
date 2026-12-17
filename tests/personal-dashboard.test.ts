import { afterEach, describe, expect, it, vi } from "vitest";
import { isCourseBookmarked, readDashboard, savePersonalCourse, toggleCourseBookmark, writeDashboard } from "@/lib/personal-dashboard";

afterEach(() => vi.unstubAllGlobals());

function browserStorage() {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  });
  vi.stubGlobal("window", new EventTarget());
}

describe("personal dashboard", () => {
  it("saves courses and results without duplicating a submission", () => {
    browserStorage();
    const course = { slug: "python", name: "Python" };
    const result = { id: "result-1", year: 2025, score: 82 };
    expect(savePersonalCourse(course)).toBe(true);
    savePersonalCourse(course, result);
    savePersonalCourse(course, result);
    expect(readDashboard()).toEqual([{ ...course, bookmarked: true, status: "Completed", results: [result] }]);
    writeDashboard((items) => items.filter((item) => item.slug !== course.slug));
    expect(readDashboard()).toEqual([]);
  });

  it("toggles bookmarks without deleting private results", () => {
    browserStorage();
    const course = { slug: "python", name: "Python" };
    const result = { id: "result-1", year: 2025, score: 82 };
    savePersonalCourse(course, result);
    toggleCourseBookmark(course);
    expect(isCourseBookmarked(readDashboard()[0])).toBe(false);
    expect(readDashboard()[0].results).toEqual([result]);
    toggleCourseBookmark(course);
    expect(isCourseBookmarked(readDashboard()[0])).toBe(true);
    expect(readDashboard()[0].results).toEqual([result]);
  });

  it("removes a plain bookmark with one more click", () => {
    browserStorage();
    const course = { slug: "python", name: "Python" };
    toggleCourseBookmark(course);
    expect(isCourseBookmarked(readDashboard()[0])).toBe(true);
    toggleCourseBookmark(course);
    expect(readDashboard()).toEqual([]);
  });

  it("handles unavailable browser storage", () => {
    vi.stubGlobal("localStorage", { setItem: () => { throw new Error("blocked"); } });
    expect(savePersonalCourse({ slug: "python", name: "Python" })).toBe(false);
  });
});
