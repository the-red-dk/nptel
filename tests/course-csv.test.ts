import { describe, expect, it } from "vitest";
import { parseCourseCsv } from "@/lib/course-csv";

describe("course CSV import", () => {
  it("keeps commas and escaped quotes inside quoted values", () => {
    expect(parseCourseCsv('course_id,name,discipline,institute\n1,"Design, Analysis, and Applications","Computer Science","IIT ""B"""'))
      .toEqual([{ name: "Design, Analysis, and Applications", discipline: "Computer Science", institute: 'IIT "B"' }]);
  });

  it("accepts alternate column names and rejects missing required headers", () => {
    expect(parseCourseCsv("title,subject\nDatabases,Computer Science")).toEqual([{ name: "Databases", discipline: "Computer Science", institute: undefined }]);
    expect(() => parseCourseCsv("title,teacher\nDatabases,Prof")).toThrow("CSV needs name and discipline columns.");
  });
});
