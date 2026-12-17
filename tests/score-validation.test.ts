import { describe, expect, it } from "vitest";
import { submissionSchema } from "@/lib/schemas";

const submission = {
  courseId: "course-1", year: 2025, name: "Student Name", email: "student@example.com",
  assignmentScore: 20, examScore: 55.4, overallPercent: 75,
  hasNumericals: false, tier: "SILVER",
};

describe("score consistency", () => {
  it("accepts certificate rounding", () => {
    expect(submissionSchema.safeParse(submission).success).toBe(true);
  });

  it("rejects an inconsistent overall score", () => {
    const result = submissionSchema.safeParse({ ...submission, overallPercent: 95 });
    expect(result.success).toBe(false);
  });
});
