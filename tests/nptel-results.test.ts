import { describe, expect, it } from "vitest";
import { bandCounts, parseResults } from "@/lib/nptel-results";

const page = `<link rel="canonical" href="https://localhost/courses/106106182">
  <span aria-label="Rated 4.3 out of 5"></span><div>10,630 ratings from past learners</div>
  <dl class="term-figs" aria-label="Statistics for Jan-Apr 2026">
    <dt>Registered</dt><dd class="num">30,928</dd>
    <dt>Average</dt><dd class="num">64.67</dd>
    <dt>Toppers</dt><dd class="num">2</dd>
  </dl>
  <h2 id="toppers">Toppers list</h2> <span>Jan-Apr 2026</span>
  <ul class="toppers"><li><span class="score num">100%</span></li>
  <li><span class="score num">92%</span></li></ul>`;

describe("NPTEL score ranges", () => {
  it("includes each boundary once and leaves lower scores outside the ranges", () => {
    expect(bandCounts([69.9, 70, 79.99, 80, 89.9, 90, 94.99, 95, 100])).toEqual([2, 2, 2, 2]);
  });

  it("keeps the top scorer denominator separate from registrations", () => {
    expect(parseResults(page, "106106182")).toMatchObject({
      term: "Jan-Apr 2026", metrics: { Registered: 30928, Average: 64.67, Toppers: 2 },
      counts: [0, 0, 1, 1], rating: "4.3", ratings: "10,630",
    });
  });

  it("rejects unrelated courses and suppresses incomplete or mismatched lists", () => {
    expect(() => parseResults(page, "106105195")).toThrow();
    for (const html of [page.replace(">2<", ">3<"), page.replace("100%", "101%"), page.replace("2026", "2025")]) {
      expect(parseResults(html, "106106182").counts).toBeNull();
    }
  });
});
