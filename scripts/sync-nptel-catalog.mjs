import { PrismaClient } from "@prisma/client";
import { parseNptelCatalog } from "./nptel-catalog.mjs";

const prisma = new PrismaClient();

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
  const response = await fetch("https://nptel.ac.in/courses", {
    headers: { accept: "text/html", "user-agent": "NPTELBoard catalog sync" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`NPTEL returned HTTP ${response.status}.`);
  const html = await response.text();
  if (html.length > 20_000_000) throw new Error("NPTEL catalog response exceeded the size limit.");
  const courses = parseNptelCatalog(html);

  for (let offset = 0; offset < courses.length; offset += 100) {
    const statements = courses.slice(offset, offset + 100).map((course) => prisma.course.upsert({
      where: { slug: course.slug },
      create: { ...course, status: "APPROVED" },
      update: { name: course.name, discipline: course.discipline, institute: course.institute, instructor: course.instructor, nptelId: course.nptelId, status: "APPROVED" },
    }));
    await prisma.$transaction(statements);
  }
  console.log(`Refreshed ${courses.length} NPTEL courses with instructors and official links.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Catalog sync failed.");
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
