import { NextRequest, NextResponse } from "next/server";
import { blockWritesDuringMigration } from "@/lib/migration-mode";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/admin-auth";
import { invalidateApprovedCourseCatalog } from "@/lib/course-catalog";
import { readJson } from "@/lib/http";
import { z } from "zod";
import { courseSlug } from "@/lib/course-slug";

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [courses, requests, submissions] = await Promise.all([
    db.course.findMany({ orderBy: { createdAt: "desc" } }),
    db.courseRequest.findMany({ orderBy: { createdAt: "desc" } }),
    db.submission.findMany({ select: { id: true, name: true, course: { select: { name: true } }, year: true, overallPercent: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return NextResponse.json({ courses, requests, submissions }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: NextRequest) {
  const blocked = blockWritesDuringMigration();
  if (blocked) return blocked;
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const courseInput = z.object({ name: z.string().trim().min(2).max(160), discipline: z.string().trim().min(2).max(80), institute: z.string().trim().max(120).optional() });
  const schema = z.object({ action: z.enum(["approve", "approveRequest", "deleteRequest", "deleteSubmission", "deleteCourse", "import"]), id: z.string().max(64).optional(), data: z.array(courseInput).max(5000).optional() });
  const parsed = schema.safeParse(await readJson(req, 2 * 1024 * 1024));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { action, id } = parsed.data;
  if (["approve", "approveRequest", "deleteRequest", "deleteSubmission", "deleteCourse"].includes(action) && !id) return NextResponse.json({ error: "An item ID is required." }, { status: 400 });
  if (action === "approve") await db.course.update({ where: { id }, data: { status: "APPROVED" } });
  if (action === "approveRequest") {
    const request = await db.courseRequest.findUnique({ where: { id } });
    if (!request) return NextResponse.json({ error: "Course request not found." }, { status: 404 });
    const slug = courseSlug(request.name);
    await db.course.upsert({
      where: { slug },
      create: { slug, name: request.name, discipline: request.discipline, institute: request.institute, status: "APPROVED" },
      update: { name: request.name, discipline: request.discipline, institute: request.institute, status: "APPROVED" },
    });
    await db.courseRequest.delete({ where: { id } });
  }
  if (action === "deleteRequest") await db.courseRequest.delete({ where: { id } });
  if (action === "deleteSubmission") await db.submission.delete({ where: { id } });
  if (action === "deleteCourse") await db.course.delete({ where: { id } });
  if (action === "import") {
    const courses = parsed.data.data ?? [];
    for (let offset = 0; offset < courses.length; offset += 100) {
      const statements = courses.slice(offset, offset + 100).flatMap((course) => {
        const slug = courseSlug(course.name);
        return [db.course.upsert({ where: { slug }, create: { ...course, slug, status: "APPROVED" }, update: { ...course, status: "APPROVED" } })];
      });
      if (statements.length) await db.$transaction(statements);
    }
  }
  if (action !== "deleteSubmission") invalidateApprovedCourseCatalog();
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
}
