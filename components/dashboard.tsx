"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CourseCombobox } from "@/components/course-combobox";
import { usePersonalCourses } from "@/components/personal-courses";
import { BrandLogo, SiteSearchButton } from "@/components/site-search";
import { courseStatuses, isCourseBookmarked, savePersonalCourse, writeDashboard, type CourseStatus, type PersonalCourse } from "@/lib/personal-dashboard";

export function Dashboard() {
  const { courses, ready } = usePersonalCourses();
  const [searchKey, setSearchKey] = useState(0);
  const [message, setMessage] = useState("");
  const resultCount = courses.reduce((sum, course) => sum + course.results.length, 0);
  const scores = courses.flatMap((course) => course.results.map((result) => result.score));
  const average = scores.length ? (scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1) : "—";

  function update(change: (items: PersonalCourse[]) => PersonalCourse[]) {
    const ok = writeDashboard(change);
    setMessage(ok ? "Dashboard updated." : "Browser storage is unavailable.");
  }

  function addResult(event: FormEvent<HTMLFormElement>, slug: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const score = Number(data.get("score"));
    const year = Number(data.get("year"));
    if (!Number.isFinite(score) || score < 0 || score > 100 || !Number.isInteger(year) || year < 2020 || year > new Date().getFullYear()) return;
    update((items) => items.map((course) => course.slug === slug ? {
      ...course, status: "Completed",
      results: [...course.results, { id: crypto.randomUUID(), score, year }],
    } : course));
    form.reset();
  }

  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-8 md:px-10">
    <header className="flex flex-wrap items-center justify-between gap-3"><BrandLogo /><SiteSearchButton /></header>
    <section className="py-10">
      <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">Your workspace</p>
      <h1 className="mt-2 font-display text-4xl font-bold md:text-5xl">Personal dashboard</h1>
      <p className="mt-3 text-neutral-600">Save courses, track progress and keep a private record of your scores.</p>
      <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
        Stored only in this browser. Clearing browser data will remove this dashboard. Results you log here stay private.
      </p>
    </section>
    <div className="grid grid-cols-3 gap-3">
      {([["Saved courses", courses.filter(isCourseBookmarked).length], ["Results logged", resultCount], ["Average score", average === "—" ? average : `${average}%`]] as const).map(([label, value]) =>
        <div key={label} className="rounded-xl border-2 border-ink bg-white p-4">
          <p className="text-xs text-neutral-500">{label}</p><p className="mt-1 font-display text-2xl font-bold">{value}</p>
        </div>)}
    </div>
    <section className="my-8 rounded-xl border-2 border-ink bg-white p-5">
      <h2 className="font-display text-xl font-bold">Add a course</h2>
      <p className="mb-3 mt-1 text-sm text-neutral-600">Search and select a course to save it here.</p>
      <CourseCombobox key={searchKey} value="" onChange={(_id, name, slug) => {
        if (!slug) return;
        setMessage(savePersonalCourse({ slug, name }) ? "Course saved." : "Browser storage is unavailable.");
        setSearchKey((key) => key + 1);
      }} />
    </section>
    <h2 className="font-display text-2xl font-bold">My courses</h2>
    {message && <p role="status" className="mt-2 text-sm">{message}</p>}
    {ready && !courses.length && <p className="mt-4 rounded-xl border border-neutral-300 bg-white p-5">No saved courses yet. Search above or use Save course on any course page.</p>}
    <div className="mt-4 grid gap-4">
      {courses.map((course) => <article key={course.slug} className="rounded-xl border-2 border-ink bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-xs text-neutral-500">{course.discipline}</p>
            <Link href={`/course/${course.slug}`} className="font-display text-xl font-bold underline-offset-4 hover:underline">{course.name}</Link>
          </div>
          <label className="text-sm">Progress
            <select className="field mt-1 py-2" value={course.status} onChange={(event) => update((items) => items.map((item) =>
              item.slug === course.slug ? { ...item, status: event.target.value as CourseStatus } : item
            ))}>{courseStatuses.map((status) => <option key={status}>{status}</option>)}</select>
          </label>
        </div>
        {course.results.length > 0 && <ul className="mt-4 space-y-2">
          {course.results.map((result) => <li key={result.id} className="flex items-center justify-between gap-3 rounded-lg bg-paper px-3 py-2 text-sm">
            <span>{result.year} · {result.score}%</span>
            <button type="button" className="underline" onClick={() => {
              if (window.confirm("Remove this local result?")) update((items) => items.map((item) => item.slug === course.slug
                ? { ...item, results: item.results.filter((entry) => entry.id !== result.id) } : item));
            }}>Remove result</button>
          </li>)}
        </ul>}
        <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(event) => addResult(event, course.slug)}>
          <label className="text-xs">Score %
            <input name="score" type="number" min="0" max="100" step="0.01" required className="field mt-1 w-28 py-2" />
          </label>
          <label className="text-xs">Year
            <input name="year" type="number" min="2020" max={new Date().getFullYear()} defaultValue={new Date().getFullYear()} required className="field mt-1 w-24 py-2" />
          </label>
          <button className="secondary px-3 py-2 text-sm">Log privately</button>
        </form>
        <button type="button" className="mt-4 text-sm text-neutral-500 underline" onClick={() => {
          if (window.confirm("Remove this course and its local results from your dashboard?")) update((items) => items.filter((item) => item.slug !== course.slug));
        }}>Remove course</button>
      </article>)}
    </div>
  </main>;
}
