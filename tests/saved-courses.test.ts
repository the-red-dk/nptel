import { afterEach, describe, expect, it, vi } from "vitest";
import { readSavedCourses, SAVED_COURSES_KEY, toggleCourseBookmark } from "@/lib/saved-courses";

afterEach(() => vi.unstubAllGlobals());

function browserStorage(initial: unknown[] = []) {
  const values = new Map([[SAVED_COURSES_KEY, JSON.stringify(initial)]]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  });
  vi.stubGlobal("window", new EventTarget());
  return values;
}

describe("course bookmarks", () => {
  it("saves and removes a course without categories", () => {
    browserStorage();
    const course = { slug: "python", name: "Python", discipline: "Computing" };
    expect(toggleCourseBookmark(course)).toBe(true);
    expect(readSavedCourses()).toEqual([course]);
    toggleCourseBookmark(course);
    expect(readSavedCourses()).toEqual([]);
  });

  it("keeps existing bookmarks and preserves legacy private history when unsaving", () => {
    const legacy = { slug: "python", name: "Python", status: "Completed", results: [{ id: "1", score: 82, year: 2025 }] };
    const values = browserStorage([legacy, { slug: "other", name: "Other", bookmarked: false }]);
    expect(readSavedCourses().map((course) => course.slug)).toEqual(["python"]);
    toggleCourseBookmark(legacy);
    expect(readSavedCourses()).toEqual([]);
    expect(JSON.parse(values.get(SAVED_COURSES_KEY)!)[0]).toMatchObject({ ...legacy, bookmarked: false });
    toggleCourseBookmark({ slug: "python", name: "Python" });
    expect(readSavedCourses().map((course) => course.slug)).toEqual(["python"]);
  });

  it("handles unavailable storage", () => {
    vi.stubGlobal("localStorage", { setItem: () => { throw new Error("blocked"); } });
    expect(toggleCourseBookmark({ slug: "python", name: "Python" })).toBe(false);
  });
});
