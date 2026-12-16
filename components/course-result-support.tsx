import Link from "next/link";

export function CourseResultSupport({ courseId }: { courseId: string }) {
  return <aside className="flex h-full flex-col overflow-hidden rounded-xl border-2 border-ink bg-white shadow-card" aria-label="Support the statistics database">
    <div className="flex h-40 flex-col justify-center gap-2 bg-lime-100 px-5">
      <p className="font-mono text-xs uppercase tracking-widest text-neutral-600">Student contributions</p>
      <h2 className="font-display text-2xl font-bold leading-tight">Help grow the statistics database</h2>
      <p className="text-sm text-neutral-700">Share your past results to help other students choose courses.</p>
    </div>
    <div className="flex flex-1 flex-wrap items-center justify-between gap-2 border-t border-neutral-200 px-4 py-3">
      <span className="text-sm font-semibold">Submit your result</span>
      <Link href={`/submit?course=${encodeURIComponent(courseId)}`} className="secondary px-3 py-2 text-sm">Add my result ↗</Link>
    </div>
  </aside>;
}
