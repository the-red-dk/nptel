import Link from "next/link";
import { db } from "@/lib/db";
import { CONFIG } from "@/lib/config";
import { bestAttempts } from "@/lib/analytics";
import { HomeCourseSearch } from "@/components/home-course-search";
import { BrandLogo, SiteSearchButton } from "@/components/site-search";
import { primeApprovedCourseCatalog } from "@/lib/course-catalog";

export const dynamic = "force-dynamic";

type HomeCourse = {
  id: string;
  name: string;
  slug: string;
  discipline: string;
  instructor: string | null;
  submissions: { email: string; overallPercent: number; passed: boolean; year: number }[];
};

export default async function Home() {
  let courses: HomeCourse[] = [];
  let databaseState: "ready" | "missing" | "unavailable" = process.env.DATABASE_URL ? "ready" : "missing";
  try {
    if (databaseState === "ready") courses = await db.course.findMany({
      where: { status: "APPROVED" },
      select: { id: true, name: true, slug: true, discipline: true, instructor: true, submissions: { select: { email: true, overallPercent: true, passed: true, year: true } } },
      orderBy: { name: "asc" },
    });
  } catch {
    databaseState = "unavailable";
  }
  if (databaseState === "ready") primeApprovedCourseCatalog(courses);

  const ranked = courses.map((course) => {
    const reports = bestAttempts(course.submissions);
    return {
      ...course,
      count: reports.length,
      rate: reports.length ? Math.round(reports.filter((report) => report.passed).length / reports.length * 100) : 0,
      avg: reports.length ? reports.reduce((sum, report) => sum + report.overallPercent, 0) / reports.length : 0,
    };
  }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const featured = ranked.filter((course) => course.count > 0).slice(0, 4);
  const heroCourse = featured[0];
  const topPassRate = [...ranked].filter((course) => course.count >= CONFIG.passRateMinEntries)
    .sort((a, b) => b.rate - a.rate || b.count - a.count).slice(0, 5);
  const disciplines = [...new Set(courses.map((course) => course.discipline))].sort();
  const reports = courses.flatMap((course) => bestAttempts(course.submissions));
  const pass = reports.length ? Math.round(reports.filter((report) => report.passed).length / reports.length * 100) : 0;

  return <main className="mx-auto max-w-7xl px-5 md:px-10">
    <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b py-2 border-neutral-200"><BrandLogo /><nav className="ml-auto flex flex-wrap items-center justify-end gap-2 text-sm"><Link href="/explore" className="hidden sm:block">Explore</Link><Link href="/submit" className="primary px-4 py-2">Add result +</Link><Link href="/admin" aria-label="Admin" className="grid h-9 w-9 place-items-center rounded-full bg-ink text-white">≡</Link><SiteSearchButton /></nav></header>
    {databaseState !== "ready" && <p role="status" className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm">{databaseState === "missing" ? <>Database is not configured yet. The preview is available; set <code>DATABASE_URL</code> and initialize the database to enable live data.</> : <>The database could not be reached. Check the hosting <code>DATABASE_URL</code> setting and database status.</>}</p>}

    <section className="relative grid min-h-[540px] items-center gap-8 overflow-hidden py-12 lg:grid-cols-[1.1fr_.9fr]">
      <div className="relative z-10"><p className="font-mono text-xs uppercase tracking-[.25em] text-neutral-500">Student-powered course insights</p><h1 className="mt-5 max-w-xl font-display text-5xl font-bold leading-[1.06] tracking-tight md:text-7xl">Find your next<br />course <span className="text-lime-700">with confidence.</span></h1><p className="mt-5 max-w-md text-neutral-600">Anonymous aggregate stats reported by students who have already taken the course.</p><HomeCourseSearch /><div className="mt-3 flex gap-3"><Link href="/submit" className="secondary">Add my result +</Link><Link href="/explore" className="pill">Explore courses</Link></div><div className="mt-10 flex gap-10">{[["COURSES", courses.length], ["UNIQUE REPORTS", reports.length], ["PASS RATE", `${pass}%`]].map(([key, value]) => <div key={String(key)}><p className="font-display text-2xl font-bold">{value}</p><p className="font-mono text-[10px] tracking-wider text-neutral-500">{key}</p></div>)}</div></div>
      <div className="relative mx-auto hidden h-[390px] w-full max-w-[450px] lg:block"><div className="theme-hero-course absolute left-9 top-8 grid h-48 w-60 -rotate-6 content-between overflow-hidden rounded-2xl border-2 border-ink bg-[#d8e5e8] p-5 shadow-card"><span className="rounded-full bg-white px-3 py-1 text-xs">{heroCourse?.discipline ?? "NPTEL insights"}</span><span className="line-clamp-3 font-display text-2xl font-bold leading-tight">{heroCourse?.name ?? "Explore course statistics"}</span><span className="font-mono text-xs">{heroCourse ? `${heroCourse.count} UNIQUE REPORTS` : "AWAITING STUDENT REPORTS"}</span></div><div className="theme-hero-rate absolute right-5 top-32 grid h-48 w-60 rotate-6 content-between rounded-2xl border-2 border-ink bg-[#dff181] p-5 shadow-card"><span className="font-mono text-xs">COURSE NO. 01</span><span className="font-display text-5xl font-bold">{heroCourse ? <>{heroCourse.rate}<small className="text-2xl">%</small></> : "—"}</span><span className="font-semibold">{heroCourse ? "reported pass rate ↗" : "Pass rate preview"}</span></div><div className="theme-hero-seal absolute bottom-3 left-24 grid h-28 w-28 place-items-center rounded-full border-2 border-ink bg-white text-center font-mono text-[10px] font-bold uppercase tracking-widest">REAL STUDENTS<br />REAL STATS<br />✳</div><span className="absolute right-2 top-4 font-display text-5xl">✳</span><span className="absolute bottom-2 right-6 font-display text-5xl">✳</span></div>
    </section>

    <section className="border-y border-neutral-300 py-6"><div className="flex items-center gap-8 overflow-x-auto whitespace-nowrap">{["IIT MADRAS", "IIT BOMBAY", "IIT KHARAGPUR", "IIT KANPUR", "STUDENT REPORTED"].map((item) => <span key={item} className="font-display text-sm font-bold tracking-widest text-neutral-400">{item}</span>)}</div></section>
    <section className="py-12"><div className="text-center"><p className="font-mono text-xs tracking-widest text-neutral-500">BROWSE BY DISCIPLINE</p><h2 className="mt-2 font-display text-3xl font-bold">Find your field</h2></div><div className="mt-6 flex gap-2 overflow-x-auto pb-2">{disciplines.map((discipline) => <Link key={discipline} href={`/explore?discipline=${encodeURIComponent(discipline)}`} className="pill shrink-0">◉ {discipline}</Link>)}</div></section>

    <section className="py-8"><div className="flex items-end justify-between"><div><p className="font-mono text-xs tracking-widest text-neutral-500">MOST STUDENT REPORTS</p><h2 className="mt-2 font-display text-3xl font-bold">Popular courses</h2></div><Link href="/explore" className="text-sm underline">See all ↗</Link></div><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{featured.length ? featured.map((course, index) => <Link key={course.id} href={`/course/${course.slug}`} className="group rounded-xl border-2 border-ink bg-white p-4 transition hover:-translate-y-1 hover:shadow-card"><div data-tone={index} className={`theme-course-art grid h-40 place-items-center rounded-lg ${["bg-[#d8e5e8]", "bg-[#e2d8ee]", "bg-[#dff181]", "bg-[#f4c9ba]"][index]}`}><span className="font-display text-6xl font-bold">0{index + 1}</span></div><p className="mt-4 font-mono text-[10px] uppercase text-neutral-500">{course.discipline}</p><h3 className="mt-1 line-clamp-2 min-h-12 font-display text-lg font-bold">{course.name}</h3><div className="mt-3 flex justify-between border-t border-neutral-200 pt-3 text-sm"><span>{course.rate}% pass</span><span>{course.count} reports ↗</span></div></Link>) : <div className="rounded-xl border-2 border-dashed border-neutral-300 p-8 text-sm text-neutral-500">No student reports yet. Explore the catalog or add your result to help build the rankings.</div>}</div></section>

    <section className="my-8 rounded-2xl border-2 border-ink bg-white p-6 md:p-8"><div><p className="font-mono text-xs tracking-widest text-neutral-500">10 OR MORE UNIQUE REPORTS</p><h2 className="mt-2 font-display text-3xl font-bold">Highest reported pass rates</h2></div>{topPassRate.length ? <ol className="mt-5 grid gap-2 md:grid-cols-2">{topPassRate.map((course, index) => <li key={course.id}><Link href={`/course/${course.slug}`} className="flex items-center justify-between gap-3 rounded-lg border border-neutral-200 p-3 hover:bg-paper"><span className="flex min-w-0 gap-3"><b className="font-mono text-neutral-400">{index + 1}</b><span className="truncate font-semibold">{course.name}</span></span><span className="shrink-0 text-sm">{course.rate}% · {course.count} reports</span></Link></li>)}</ol> : <p className="mt-3 text-sm text-neutral-500">No course has reached the minimum report count yet.</p>}</section>

    <section className="my-8 rounded-2xl border-2 border-ink bg-ink p-7 text-white md:p-10"><div className="grid items-center gap-6 md:grid-cols-[1fr_auto]"><div><p className="font-mono text-xs tracking-widest text-lime-300">YOUR EXPERIENCE COUNTS</p><h2 className="mt-3 font-display text-3xl font-bold">Took a course? Add your result.</h2><p className="mt-2 text-neutral-300">Your name and email stay private; public pages show aggregate statistics.</p></div><Link href="/submit" className="rounded-full border-2 border-white bg-lime-200 px-6 py-3 text-center font-semibold text-ink">Share your stats ↗</Link></div></section>
    <footer className="flex justify-between border-t border-neutral-300 py-6 text-xs text-neutral-500"><span>NPTELBoard · Built from student reports</span><Link href="/admin">Admin</Link></footer>
  </main>;
}
