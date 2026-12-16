import { NextRequest, NextResponse } from "next/server";
import { blockWritesDuringMigration } from "@/lib/migration-mode";
import { db } from "@/lib/db";
import { z } from "zod";
import { approvedCourseCatalog, searchCourses } from "@/lib/course-catalog";
import { hit } from "@/lib/rate-limit";
import { readJson } from "@/lib/http";
const requestSchema = z.object({ name: z.string().trim().min(3).max(120), discipline: z.string().trim().min(2).max(80), institute: z.string().trim().max(120).optional() });
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  try {
    const courses = await approvedCourseCatalog();
    const id = req.nextUrl.searchParams.get("id");
    if (id) return NextResponse.json(courses.filter((course) => course.id === id).slice(0, 1), { headers: { "Cache-Control": "private, max-age=10" } });
    return NextResponse.json(searchCourses(courses, q), { headers: { "Cache-Control": "private, max-age=10" } });
  } catch {
    return NextResponse.json({ error: "Course search is temporarily unavailable. Check the database connection." }, { status: 503 });
  }
}
export async function POST(req: NextRequest) {
  const blocked = blockWritesDuringMigration();
  if (blocked) return blocked;
  const ip = req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
  if (!(await hit(`course-request:${ip}`, 5, 60 * 60_000))) return NextResponse.json({ error: "Too many course requests. Try again later." }, { status: 429 });
  const parsed = requestSchema.safeParse(await readJson(req, 8 * 1024));
  if (!parsed.success) return NextResponse.json({ error: "Enter the course name and discipline." }, { status: 400 });
  const normalizedName = parsed.data.name.replace(/\s+/g, " ");
  const approved = await db.course.findFirst({
    where: { status: "APPROVED", name: { equals: normalizedName, mode: "insensitive" } },
    select: { id: true },
  });
  if (approved) return NextResponse.json({ message: "This course is already available in search." }, { status: 200 });
  const existingRequest = await db.courseRequest.findFirst({
    where: { name: { equals: normalizedName, mode: "insensitive" } },
    select: { id: true },
  });
  if (existingRequest) return NextResponse.json({ message: "This course is already waiting for review." }, { status: 200 });
  const request = await db.courseRequest.create({ data: { ...parsed.data, name: normalizedName } });
  return NextResponse.json({ message: "Course request sent for review.", id: request.id }, { status: 201 });
}
