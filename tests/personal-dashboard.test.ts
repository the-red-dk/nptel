import { afterEach, describe, expect, it, vi } from "vitest";
import { readDashboard, savePersonalCourse, writeDashboard } from "@/lib/personal-dashboard";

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
    expect(readDashboard()).toEqual([{ ...course, status: "Completed", results: [result] }]);
    writeDashboard((items) => items.filter((item) => item.slug !== course.slug));
    expect(readDashboard()).toEqual([]);
  });

  it("handles unavailable browser storage", () => {
    vi.stubGlobal("localStorage", { setItem: () => { throw new Error("blocked"); } });
    expect(savePersonalCourse({ slug: "python", name: "Python" })).toBe(false);
  });
});
