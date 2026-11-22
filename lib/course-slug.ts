import { createHash } from "node:crypto";

export function courseSlug(name: string) {
  const readable = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (readable) return readable;
  const suffix = createHash("sha256").update(name).digest("hex").slice(0, 16);
  return `course-${suffix}`;
}
