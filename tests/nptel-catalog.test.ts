import { describe, expect, it } from "vitest";
import { parseNptelCatalog } from "../scripts/nptel-catalog.mjs";

function catalogRows() {
  return [
    ["106105195", "Introduction to Industry 4.0 and Industrial Internet of Things", "Prof. Sudip Misra", 4, 106],
    ...Array.from({ length: 1000 }, (_, i) => [String(100000000 + i), `Course ${i}`, "Instructor", 4, 106]),
  ];
}

describe("NPTEL catalog import", () => {
  it("reads institute and discipline names from the current Astro catalog", () => {
    const props = {
      disciplines: [1, [[0, { id: [0, 106], name: [0, "Computer Science & Engineering"] }]]],
      institutes: [1, [[0, { id: [0, 4], name: [0, "IIT Kharagpur"] }]]],
    };
    const encoded = JSON.stringify(props).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
    const html = `<astro-island props="${encoded}"></astro-island><script id="catalogue-data">${JSON.stringify(catalogRows())}</script>`;
    const target = parseNptelCatalog(html).find((course: { nptelId: string }) => course.nptelId === "106105195");
    expect(target).toMatchObject({ institute: "IIT Kharagpur", discipline: "Computer Science & Engineering", instructor: "Prof. Sudip Misra" });
  });

  it("rejects a catalog with missing category metadata", () => {
    const html = `<script id="catalogue-data">${JSON.stringify(catalogRows())}</script>`;
    expect(() => parseNptelCatalog(html)).toThrow("refusing to import");
  });
});
