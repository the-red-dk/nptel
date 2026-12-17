import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { OfficialResults, ScoreBars } from "@/components/official-results";
import { bandCounts } from "@/lib/nptel-results";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { bestAttempts, aggregate, percentileRank } from "@/lib/analytics";
import { CONFIG } from "@/lib/config";
import { Chart } from "@/components/analytics-charts";
import { NptelCoursePreview } from "@/components/nptel-course-preview";
import { CourseResultSupport } from "@/components/course-result-support";
import { NptelCourseResources } from "@/components/nptel-course-resources";
import { BrandLogo, SiteSearchButton } from "@/components/site-search";
import { SaveCourseButton } from "@/components/personal-courses";

export const dynamic = "force-dynamic";

type CourseParams = { slug: string };
type FilterParams = { score?: string };

export default async function CoursePage({ params, searchParams }: { params: Promise<CourseParams>; searchParams: Promise<FilterParams> }) {
  const [{ slug }, filters] = await Promise.all([params, searchParams]);
  const course = await db.course.findFirst({ where: { slug, status: "APPROVED" } });
  if (!course) notFound();

  const sourceRows = await db.submission.findMany({
    where: { courseId: course.id },
    select: { email: true, year: true, session: true, semester: true, purpose: true, assignmentScore: true, examScore: true, overallPercent: true, hasNumericals: true, passed: true, tier: true },
    orderBy: { createdAt: "asc" },
  });
  const rows = bestAttempts(sourceRows);
  const a = aggregate(rows);
  const parsedScore = filters.score == null || filters.score === "" ? NaN : Number(filters.score);
  const checkedScore = Number.isFinite(parsedScore) && parsedScore >= 0 && parsedScore <= 100 ? parsedScore : null;
  const percentile = checkedScore == null ? null : percentileRank(rows.map((row) => row.overallPercent), checkedScore);
  const tierData = a.tiers.map(({ tier, count }) => ({ tier: `${tier[0]}${tier.slice(1).toLowerCase()} (${CONFIG.tierRanges[tier as keyof typeof CONFIG.tierRanges]})`, count }));
  const basePath = `/course/${course.slug}`;

  return <main className="mx-auto min-h-screen max-w-6xl px-5 py-8 md:px-10">
    <header className="flex items-center justify-between gap-3"><BrandLogo /><SiteSearchButton /></header>
    <section className="py-10"><p className="font-mono text-xs uppercase tracking-widest">{course.discipline}{course.institute ? ` · ${course.institute}` : ""}</p><h1 className="mt-3 font-display text-4xl font-bold md:text-6xl">{course.name}</h1>
      {course.instructor && <p className="mt-3 text-lg text-neutral-700">Instructor · {course.instructor}</p>}
      <div className="mt-4"><SaveCourseButton course={{ slug: course.slug, name: course.name, discipline: course.discipline }} /></div>
    </section>

    <div className="mb-6 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <NptelCoursePreview id={course.nptelId} name={course.name} />
      <CourseResultSupport courseId={course.id} />
      <Suspense fallback={<div className="min-h-48 rounded-xl border-2 border-ink bg-white p-5" role="status">Loading NPTEL materials…</div>}>
        <NptelCourseResources id={course.nptelId} />
      </Suspense>
    </div>

    <Suspense fallback={<p className="mb-6" role="status">Loading official NPTEL results…</p>}>
      <OfficialResults id={course.nptelId} />
    </Suspense>
    <h2 className="mb-4 font-display text-2xl font-bold">NPTELBoard community reports</h2>
    <SampleNotice count={a.total} />

    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[["Unique reports", a.total], ["Passed", a.passed], ["Pass rate", `${a.passRate.toFixed(1)}%`], ["Average overall", `${a.avgOverall.toFixed(1)}%`], ["Score range", `${a.lowest}–${a.highest}%`], ["Average assignment", `${a.avgAssignment.toFixed(1)} / 25`], ["Average exam", `${a.avgExam.toFixed(1)} / 75`]].map(([key, value]) => <div key={String(key)} className="rounded-xl border-2 border-ink bg-white p-4"><p className="text-xs text-neutral-500">{key}</p><p className="mt-1 font-display text-2xl font-bold">{value}</p></div>)}</div>

    <div className="mt-4 rounded-xl border-2 border-ink bg-lime-100 p-4"><b>{a.numericals.toFixed(0)}%</b> of students said this course had numericals / calculations <span className="text-sm">({a.total} responses)</span><div className="mt-3 h-2 overflow-hidden rounded-full bg-white"><div className="h-full bg-ink" style={{ width: `${a.numericals}%` }} /></div></div>

    <div className="mt-6 grid gap-5 md:grid-cols-2">
      <AnalyticsCard title="Score distribution" count={a.total}><Chart data={a.hist} xKey="bin" />
        <p className="mt-4 text-sm text-neutral-600">Share of all {a.total} community reports</p>
        <ScoreBars counts={bandCounts(rows.map(row => row.overallPercent))} total={a.total} />
      </AnalyticsCard>
      <AnalyticsCard title="Certificate tiers" count={a.tiers.reduce((sum, item) => sum + item.count, 0)}><Chart data={tierData} xKey="tier" /></AnalyticsCard>
      <AnalyticsCard title="Semester breakdown" count={a.semesters.reduce((sum, item) => sum + item.count, 0)}><Chart data={a.semesters} xKey="semester" yKey="average" /></AnalyticsCard>
      <AnalyticsCard title="Session comparison" count={a.sessions.reduce((sum, item) => sum + item.count, 0)}><div><p className="text-xs text-neutral-500">Average overall score</p><Chart data={a.sessions} xKey="session" yKey="average" /><p className="mt-2 text-sm">{a.sessions.map((item) => <span key={item.session} className="mr-4">{item.session}: {item.passRate.toFixed(1)}% pass</span>)}</p></div></AnalyticsCard>
      <AnalyticsCard title="Pass rate by year" count={a.years.reduce((sum, item) => sum + item.count, 0)}><Chart data={a.years} xKey="year" yKey="passRate" /></AnalyticsCard>
      <section className="rounded-xl border-2 border-ink bg-white p-5">
        <h2 className="font-display text-xl font-bold">Learning or credits?</h2>
        <SampleNotice count={a.purposes.reduce((sum, item) => sum + item.count, 0)} />
        {a.purposes.some(item => item.count > 0) ? <div className="mt-4 grid gap-4 sm:grid-cols-2">{a.purposes.filter(item => item.count > 0).map((item) => <div key={item.purpose} className="rounded-lg bg-paper p-4"><b>{item.purpose === "LEARNING" ? "Learning" : "Credits"}</b><p>{item.count} reports · {item.average.toFixed(1)}% average · {item.passRate.toFixed(1)}% pass</p></div>)}</div> : <p className="mt-3 text-sm text-neutral-500">No purpose information submitted yet.</p>}
      </section>
    </div>

    <section className="mt-6 rounded-xl border-2 border-ink bg-white p-5"><h2 className="font-display text-xl font-bold">Where do you stand?</h2><p className="text-sm text-neutral-500">Compare your overall score with the {a.total} unique reports.</p>
      <form className="mt-3 flex flex-wrap gap-2" action={basePath} method="get"><label className="sr-only" htmlFor="score-check">Your overall score percent</label><input id="score-check" name="score" type="number" min="0" max="100" step="0.01" required defaultValue={checkedScore ?? ""} className="field max-w-48" placeholder="Your score %" /><button className="secondary">Check percentile</button></form>
      {filters.score != null && (checkedScore == null ? <p role="status" className="mt-3 text-sm text-red-700">Enter a score from 0 to 100.</p> : percentile == null ? <p role="status" className="mt-3 text-sm">No results are available for this comparison yet.</p> : <p role="status" className="mt-3 rounded-lg bg-lime-100 p-3 text-sm">Your score is higher than {percentile}% of the reported results ({a.total} reports compared). Ties count as half.</p>)}
    </section>
  </main>;
}

function AnalyticsCard({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return <section className="rounded-xl border-2 border-ink bg-white p-5">
    <h2 className="font-display text-xl font-bold">{title}</h2>
    {count > 0 ? <><SampleNotice count={count} />{children}</> : <p className="mt-3 text-sm text-neutral-500">No data for this breakdown yet.</p>}
  </section>;
}

function SampleNotice({ count }: { count: number }) {
  if (count < 1 || count >= CONFIG.lowSampleThreshold) return null;
  return <p className="my-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
    Based on {count} {count === 1 ? "result" : "results"}. This small sample may not be reliable.
  </p>;
}
