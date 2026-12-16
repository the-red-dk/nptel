const TARGET_COURSE = "Introduction to Industry 4.0 and Industrial Internet of Things";

function decodeHtml(text) {
  const named = { amp: "&", quot: '"', apos: "'", nbsp: " ", lt: "<", gt: ">" };
  return text.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|nbsp|lt|gt);/gi, (entity, code) => {
    if (code[0] !== "#") return named[code.toLowerCase()] ?? entity;
    const hex = code[1]?.toLowerCase() === "x";
    const point = Number.parseInt(code.slice(hex ? 2 : 1), hex ? 16 : 10);
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
  });
}

export function courseSlug(name) {
  return name.trim().replace(/^NOC\s*:\s*/i, "").toLowerCase().normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function parseNptelCatalog(html) {
  const data = html.match(/<script\b[^>]*\bid=["']catalogue-data["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
  if (!data) throw new Error("NPTEL catalog data was not found.");
  const rows = JSON.parse(data);
  if (!Array.isArray(rows)) throw new Error("Unexpected NPTEL catalog format.");

  // NPTEL uses separate ID spaces for disciplines and institutes.
  const labels = { discipline: new Map(), institute: new Map() };
  const filters = /<a\b[^>]*href=["']\/courses\?(discipline|institute)=(\d+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of html.matchAll(filters)) {
    const label = match[3].match(/<span(?:\s+class=["']n["'])?>([^<]+)<\/span>/i)?.[1];
    if (label) labels[match[1].toLowerCase()].set(Number(match[2]), decodeHtml(label).trim());
  }

  const courses = new Map();
  for (const row of rows) {
    if (!Array.isArray(row)) continue;
    const [id, title, professor, instituteId, disciplineId] = row;
    if (typeof id !== "string" || !/^\d+$/.test(id) || typeof title !== "string") continue;
    const name = title.trim().replace(/^NOC\s*:\s*/i, "").replace(/\s+/g, " ");
    const slug = courseSlug(name);
    if (!name || !slug || courses.has(slug)) continue;
    courses.set(slug, {
      slug, name, nptelId: id,
      instructor: typeof professor === "string" && professor.trim() ? professor.trim() : null,
      institute: labels.institute.get(Number(instituteId)) ?? null,
      discipline: labels.discipline.get(Number(disciplineId)) ?? "NPTEL",
    });
  }
  const result = [...courses.values()];
  const known = courses.get(courseSlug(TARGET_COURSE));
  if (result.length < 1000 || !known || known.nptelId !== "106105195" || !known.instructor || !known.institute || known.discipline === "NPTEL") {
    throw new Error("NPTEL catalog format or course labels changed; refusing to import.");
  }
  return result;
}
