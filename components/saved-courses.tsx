"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { isCourseBookmarked } from "@/lib/personal-dashboard";
import { SaveCourseButton, usePersonalCourses } from "@/components/personal-courses";
import { BrandLogo, SiteSearchButton } from "@/components/site-search";

export function SavedCourses() {
  const { courses, ready } = usePersonalCourses();
  const saved = courses.filter(isCourseBookmarked);
  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-8 md:px-10">
    <header className="flex flex-wrap items-center justify-between gap-3"><BrandLogo /><SiteSearchButton /></header>
    <section className="py-10">
      <Bookmark size={24} aria-hidden />
      <h1 className="mt-3 font-display text-4xl font-bold">Saved courses</h1>
      <p className="mt-2 text-neutral-600">Your bookmarks, kept privately in this browser.</p>
    </section>
    {!ready ? <p role="status">Loading saved courses…</p> : !saved.length ? <div className="rounded-xl border-2 border-ink bg-white p-6">
      <p>No saved courses yet. Tap the bookmark on any course to save it.</p>
      <Link href="/explore" className="primary mt-4 inline-block">Explore courses ↗</Link>
    </div> : <div className="grid gap-3">
      {[...saved].reverse().map((course) => <article key={course.slug} className="flex items-center justify-between gap-3 rounded-xl border-2 border-ink bg-white p-4">
        <div>
          {course.discipline && <p className="text-xs text-neutral-500">{course.discipline}</p>}
          <Link href={`/course/${course.slug}`} className="font-display text-lg font-bold hover:underline">{course.name}</Link>
        </div>
        <SaveCourseButton course={course} iconOnly />
      </article>)}
    </div>}
  </main>;
}
