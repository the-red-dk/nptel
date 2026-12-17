import { BookOpen, FileText } from "lucide-react";
import { officialNptelResources, type NptelResource } from "@/lib/nptel-resources";

export async function NptelCourseResources({ id }: { id: string | null }) {
  const validId = id && /^\d+$/.test(id) ? id : null;
  const resources = await officialNptelResources(validId);
  const downloadsPage = validId ? `https://nptel.ac.in/courses/${validId}/downloads` : null;
  const notes = resources?.notes[0];
  const books = [...(resources?.books ?? [])].sort((a, b) => Number(b.label === "English") - Number(a.label === "English"));
  return <aside className="flex h-full flex-col overflow-hidden rounded-xl border-2 border-ink bg-white shadow-card" aria-label="NPTEL course materials">
    <div className="theme-resource-panel flex min-h-40 flex-col justify-center gap-2 bg-[#d8e5e8] px-5 py-4">
      <p className="font-mono text-xs uppercase tracking-widest text-neutral-600">Official NPTEL resources</p>
      <h2 className="font-display text-2xl font-bold leading-tight">Course materials</h2>
      <p className="text-sm text-neutral-700">Access lecture notes and books published by NPTEL.</p>
    </div>
    <div className="flex flex-1 flex-wrap content-center items-center gap-2 border-t border-neutral-200 px-4 py-3">
      <ResourceButton resource={notes} fallback={downloadsPage && `${downloadsPage}#assignments`} label="Lecture notes" />
      <ResourceButton resource={books[0]} fallback={downloadsPage && `${downloadsPage}#books`} label="Books" />
      {books.length > 1 && <details className="w-full text-sm">
        <summary className="cursor-pointer font-semibold">Book languages</summary>
        <ul className="mt-1 flex flex-wrap gap-3">{books.map(book => <li key={book.url}><a href={book.url} target="_blank" rel="noopener noreferrer" className="underline">{book.label} ↗</a></li>)}</ul>
      </details>}
      {(!notes || !books.length) && <p className="w-full text-xs text-neutral-600">{!validId ? "No official NPTEL course is linked yet." : resources ? "Some materials are not listed. Check NPTEL for availability." : "Open NPTEL to check available downloads."}</p>}
    </div>
  </aside>;
}

function ResourceButton({ resource, fallback, label }: { resource?: NptelResource; fallback: string | null; label: "Lecture notes" | "Books" }) {
  const Icon = label === "Lecture notes" ? FileText : BookOpen;
  const href = resource?.url ?? fallback;
  const content = <><Icon size={16} aria-hidden="true" />{label} <span aria-hidden="true">↗</span></>;
  return href
    ? <a href={href} target="_blank" rel="noopener noreferrer" className="secondary inline-flex items-center gap-1 px-3 py-2 text-sm" aria-label={resource ? `Access ${label} from NPTEL` : `Check ${label} on NPTEL`}>{content}</a>
    : <span className="secondary inline-flex items-center gap-1 px-3 py-2 text-sm opacity-50" aria-disabled="true">{content}</span>;
}
