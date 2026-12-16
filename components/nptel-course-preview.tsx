export function NptelCoursePreview({ id, name }: { id: string | null; name: string }) {
  if (!id || !/^\d+$/.test(id)) return null;
  const url = `https://nptel.ac.in/courses/${id}`;
  return <aside className="flex h-full flex-col overflow-hidden rounded-xl border-2 border-ink bg-white shadow-card" aria-label="Official NPTEL course preview">
    <div className="nptel-preview-window" aria-hidden="true">
      <iframe src={url} title={`NPTEL preview for ${name}`} loading="lazy" sandbox="" referrerPolicy="no-referrer" tabIndex={-1} />
    </div>
    <div className="flex flex-1 flex-wrap items-center justify-between gap-2 border-t border-neutral-200 px-4 py-3">
      <span className="text-sm font-semibold">Official NPTEL course</span>
      <a href={url} target="_blank" rel="noopener noreferrer" className="secondary px-3 py-2 text-sm">Visit course ↗</a>
    </div>
  </aside>;
}
