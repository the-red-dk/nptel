import Link from "next/link";
import { db } from "@/lib/db";
import { bestAttempts } from "@/lib/analytics";
import { CONFIG } from "@/lib/config";
import { BrandLogo, SiteSearchButton } from "@/components/site-search";
import { SaveCourseButton } from "@/components/course-bookmarks";

export const dynamic = "force-dynamic";

type ExploreParams = { q?: string; discipline?: string; year?: string; sort?: string; page?: string };

export default async function Explore({ searchParams }: { searchParams: Promise<ExploreParams> }) {
  const { q = "", discipline = "", year = "", sort = "popular", page = "1" } = await searchParams;
  const courses = await db.course.findMany({
    where: { status: "APPROVED" },
    select: {
      id: true, name: true, slug: true, discipline: true,
      submissions: { select: { email: true, year: true, overallPercent: true, passed: true } },
    },
    orderBy: { name: "asc" },
  });
  const disciplines = [...new Set(courses.map((course) => course.discipline))].sort();
  const years = [...new Set(courses.flatMap((course) => course.submissions.map((submission) => submission.year)))].sort((a, b) => b - a);

  const filtered = courses.filter((course) =>
    (!q || course.name.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase())) &&
    (!discipline || course.discipline === discipline)
  ).map((course) => {
    const reports = year ? course.submissions.filter((submission) => String(submission.year) === year) : course.submissions;
    const unique = bestAttempts(reports);
    return {
      ...course,
      count: unique.length,
      passRate: unique.length ? unique.filter((submission) => submission.passed).length / unique.length * 100 : 0,
    };
  });

  const ranked = [...filtered].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const highPass = [...filtered].filter((course) => course.count >= CONFIG.passRateMinEntries)
    .sort((a, b) => b.passRate - a.passRate || b.count - a.count || a.name.localeCompare(b.name));
  const shown = sort === "pass" ? highPass : ranked;
  const pageSize = 48;
  const pageCount = Math.max(1, Math.ceil(shown.length / pageSize));
  const currentPage = Math.min(pageCount, Math.max(1, Number.parseInt(page, 10) || 1));
  const visible = shown.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  function pageLink(number: number) {
    const params = new URLSearchParams({ q, discipline, year, sort, page: String(number) });
    return `/explore?${params.toString()}`;
  }

  return <main className="mx-auto min-h-screen max-w-6xl px-5 py-8 md:px-10">
    <header className="flex flex-wrap items-center justify-between gap-3"><BrandLogo /><div className="flex items-center gap-3"><Link href="/submit" className="primary px-4 py-2">Add result +</Link><SiteSearchButton /></div></header>
    <h1 className="mt-10 font-display text-4xl font-bold">Explore courses</h1>
    <p className="mt-2 text-neutral-600">Browse the NPTEL catalog and compare student-reported results.</p>
    <form className="my-6 grid gap-3 rounded-xl border-2 border-ink bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
      <label className="sm:col-span-2"><span className="mb-1 block text-xs font-semibold">Course name</span><input name="q" defaultValue={q} className="field py-2" placeholder="Search courses" /></label>
      <label><span className="mb-1 block text-xs font-semibold">Discipline</span><select name="discipline" defaultValue={discipline} className="field py-2"><option value="">All disciplines</option>{disciplines.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label><span className="mb-1 block text-xs font-semibold">Result year</span><select name="year" defaultValue={year} className="field py-2"><option value="">All years</option>{years.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label><span className="mb-1 block text-xs font-semibold">Rank by</span><select name="sort" defaultValue={sort} className="field py-2"><option value="popular">Most results</option><option value="pass">Highest pass rate (10+)</option></select></label>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-5"><button className="primary px-4 py-2">Apply filters</button><Link href="/explore" className="secondary px-4 py-2">Clear</Link></div>
    </form>

    {!q && !discipline && !year && <div className="mb-8 grid gap-6 md:grid-cols-2">
      <section className="rounded-xl border-2 border-ink bg-white p-5"><h2 className="font-display text-2xl font-bold">Top courses by participation</h2><RankedList courses={ranked.slice(0, 5)} metric={(course) => `${course.count} results`} /></section>
      <section className="rounded-xl border-2 border-ink bg-white p-5"><h2 className="font-display text-2xl font-bold">Top reported pass rates</h2><p className="mt-1 text-xs text-neutral-500">Courses with at least {CONFIG.passRateMinEntries} unique reports</p><RankedList courses={highPass.slice(0, 5)} metric={(course) => `${course.passRate.toFixed(0)}% pass`} /></section>
    </div>}

    <h2 className="mb-4 font-display text-2xl font-bold">{sort === "pass" ? "Highest pass rates" : "Courses"} <span className="text-base font-normal text-neutral-500">({shown.length})</span></h2>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{visible.map((course) => <article key={course.id} className="rounded-xl border-2 border-ink bg-white p-5">
      <div className="flex items-start justify-between gap-2"><span className="font-mono text-xs text-neutral-500">{course.discipline}</span><SaveCourseButton course={{ slug: course.slug, name: course.name, discipline: course.discipline }} iconOnly /></div>
      <Link href={`/course/${course.slug}`} className="mt-2 block font-display text-xl font-bold hover:underline">{course.name}</Link>
      <p className="mt-3 text-sm">{course.count} unique results · {course.count ? `${course.passRate.toFixed(0)}% pass` : "No results yet"}</p>
    </article>)}</div>
    {pageCount > 1 && <nav aria-label="Course pages" className="mt-6 flex items-center justify-between gap-3">
      {currentPage > 1 ? <Link className="secondary px-4 py-2" href={pageLink(currentPage - 1)}>← Previous</Link> : <span />}
      <span className="text-sm">Page {currentPage} of {pageCount}</span>
      {currentPage < pageCount ? <Link className="secondary px-4 py-2" href={pageLink(currentPage + 1)}>Next →</Link> : <span />}
    </nav>}
    {!shown.length && <p className="rounded-xl bg-white p-6">No courses found. Try changing the filters.</p>}
  </main>;
}

function RankedList({ courses, metric }: { courses: { id: string; name: string; slug: string; count: number; passRate: number }[]; metric: (course: { count: number; passRate: number }) => string }) {
  return <ol className="mt-4 space-y-2">{courses.map((course, index) => <li key={course.id}><Link href={`/course/${course.slug}`} className="flex items-center justify-between gap-3 rounded-lg border border-neutral-200 p-3 hover:bg-paper"><span className="flex min-w-0 gap-3"><b className="font-mono text-neutral-400">{String(index + 1).padStart(2, "0")}</b><span className="truncate font-semibold">{course.name}</span></span><span className="shrink-0 text-sm">{metric(course)}</span></Link></li>)}</ol>;
}
