import { unstable_cache } from "next/cache";

export type NptelResource = { label: string; url: string };
export type NptelResources = { notes: NptelResource[]; books: NptelResource[] };

// Only follow resource links published on the official course downloads page.
function resourceUrl(value: string): string | null {
  try {
    const url = new URL(value.replaceAll("&amp;", "&"), "https://nptel.ac.in");
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (host !== "nptel.ac.in" && !host.endsWith(".nptel.ac.in") &&
        host !== "drive.google.com" && host !== "docs.google.com") return null;
    return url.href;
  } catch {
    return null;
  }
}

export function parseNptelResources(html: string): NptelResources {
  const resources: NptelResources = { notes: [], books: [] };
  const stack = html.match(/<div class="dl-stack">([\s\S]*?)(?=<p class="back">|$)/)?.[1] ?? "";
  for (const section of stack.matchAll(/<section>([\s\S]*?)<\/section>/g)) {
    const isBooks = /<h2 id="books">/i.test(section[1]);
    for (const row of section[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
      const label = row[1].match(/<td class="k">([^<]+)<\/td>/)?.[1]?.trim();
      const href = row[1].match(/<a\s+href="([^"]+)"/)?.[1];
      const url = href && resourceUrl(href);
      if (!label || !url) continue;
      if (/^lecture\s*notes$/i.test(label)) resources.notes.push({ label, url });
      else if (isBooks) resources.books.push({ label, url });
    }
  }
  return resources;
}

const getResources = unstable_cache(async (id: string) => {
  const response = await fetch(`https://nptel.ac.in/courses/${id}/downloads`, {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("NPTEL downloads unavailable");
  const html = await response.text();
  if (!html.includes('<div class="dl-stack">')) throw new Error("Unexpected NPTEL downloads page");
  return parseNptelResources(html);
}, ["nptel-course-resources-v1"], { revalidate: 86400 });

export async function officialNptelResources(id: string | null): Promise<NptelResources | null> {
  if (!id || !/^\d+$/.test(id)) return null;
  return getResources(id).catch(() => null);
}
