import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseCourseCsv } from "../lib/course-csv";
import { courseSlug } from "../lib/course-slug";
const prisma = new PrismaClient();
async function main() {
  const rows = parseCourseCsv(await readFile(join(process.cwd(), "data/nptel_courses.csv"), "utf8"));
  for (const course of rows) {
    const slug = courseSlug(course.name);
    await prisma.course.upsert({ where: { slug }, update: { ...course, institute: course.institute ?? null, status: "APPROVED" }, create: { ...course, slug, institute: course.institute ?? null, status: "APPROVED" } });
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
