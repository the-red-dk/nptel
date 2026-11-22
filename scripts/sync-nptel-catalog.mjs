import { PrismaClient } from "@prisma/client";

const SOURCE_URL = "https://nptel.ac.in/courses/__data.json";
const TARGET_COURSE = "Introduction to Industry 4.0 and Industrial Internet of Things";
const prisma = new PrismaClient();

function unflatten(data) {
  if (!Array.isArray(data) || data.length === 0) return data;

  const values = new Array(data.length);
  const resolved = new Uint8Array(data.length);

  function at(index) {
    if (!Number.isInteger(index) || index < 0 || index >= data.length) return index;
    if (resolved[index]) return values[index];

    const raw = data[index];
    resolved[index] = 1;
    if (Array.isArray(raw)) {
      const result = [];
      values[index] = result;
      for (const item of raw) result.push(at(item));
      return result;
    }
    if (raw && typeof raw === "object") {
      const result = Object.create(null);
      values[index] = result;
      for (const [key, value] of Object.entries(raw)) result[key] = at(value);
      return result;
    }

    values[index] = raw;
    return raw;
  }

  return at(0);
}

function collectObjects(value, visit, seen = new WeakSet()) {
  if (!value || typeof value !== "object" || seen.has(value)) return;
  seen.add(value);
  visit(value);
  for (const child of Object.values(value)) collectObjects(child, visit, seen);
}

function normalizeName(value) {
  return value.trim().replace(/^NOC\s*:\s*/i, "").replace(/\s+/g, " ");
}

function slugify(value) {
  return normalizeName(value).toLowerCase().normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

  const response = await fetch(SOURCE_URL, {
    headers: { accept: "application/json", "user-agent": "NPTELBoard catalog sync" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`NPTEL returned HTTP ${response.status}. No courses were imported.`);

  const body = await response.text();
  if (body.length > 20_000_000) throw new Error("NPTEL catalog response exceeded the 20 MB safety limit.");
  const payload = JSON.parse(body);
  const roots = [];

  if (Array.isArray(payload.nodes)) {
    for (const node of payload.nodes) {
      if (Array.isArray(node?.data)) roots.push(unflatten(node.data));
    }
  }
  if (Array.isArray(payload.data)) roots.push(unflatten(payload.data));

  const sourceCourses = new Map();
  for (const root of roots) {
    collectObjects(root, (value) => {
      const id = Number(value.id);
      if (!Number.isSafeInteger(id) || id <= 0 || typeof value.title !== "string") return;
      if (typeof value.instituteName !== "string" && typeof value.professor !== "string") return;
      const name = normalizeName(value.title);
      const slug = slugify(name);
      if (!name || !slug || sourceCourses.has(slug)) return;
      sourceCourses.set(slug, {
        slug,
        name,
        discipline: typeof value.disciplineName === "string"
          ? value.disciplineName
          : typeof value.discipline === "string" ? value.discipline : "NPTEL",
        institute: typeof value.instituteName === "string" ? value.instituteName : null,
        status: "APPROVED",
      });
    });
  }

  const courses = [...sourceCourses.values()];
  if (courses.length < 1_000) {
    throw new Error(`Only ${courses.length} unique courses were decoded; refusing to import an incomplete catalog.`);
  }
  if (!courses.some((course) => slugify(course.name) === slugify(TARGET_COURSE))) {
    throw new Error(`The expected course was not found in NPTEL's response; refusing to import.`);
  }

  let inserted = 0;
  for (let offset = 0; offset < courses.length; offset += 500) {
    const result = await prisma.course.createMany({
      data: courses.slice(offset, offset + 500),
      skipDuplicates: true,
    });
    inserted += result.count;
  }

  console.log(`NPTEL catalog entries: ${courses.length}`);
  console.log(`New approved courses added: ${inserted}`);
  console.log(`Existing courses left unchanged: ${courses.length - inserted}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Catalog sync failed.");
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
