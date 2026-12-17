"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bookmark, LayoutDashboard, Search, X } from "lucide-react";
import { CourseCombobox } from "@/components/course-combobox";
import { ThemeToggle } from "@/components/theme-toggle";

const SearchContext = createContext<(() => void) | null>(null);

export function SiteSearchProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [courseId, setCourseId] = useState("");

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!event.repeat) setOpen(true);
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      element.querySelector("input")?.focus();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  function close() {
    setOpen(false);
    setQuery("");
    setCourseId("");
  }

  function navigate(path: string) {
    close();
    router.push(path);
  }

  return <SearchContext.Provider value={() => setOpen(true)}>
    {children}
    <dialog ref={dialog} aria-labelledby="site-search-title"
      onCancel={close} onClose={close}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      className="fixed inset-x-0 top-[12vh] m-0 mx-auto max-h-[80vh] w-[calc(100%-2rem)] max-w-xl overflow-visible rounded-2xl border-2 border-ink bg-white p-0 text-ink shadow-card backdrop:bg-black/40">
      {open && <div className="p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="site-search-title" className="font-display text-2xl font-bold">Search courses</h2>
          <button type="button" onClick={close} aria-label="Close search" className="grid h-9 w-9 place-items-center rounded-full border border-neutral-300 hover:bg-neutral-100"><X size={18} /></button>
        </div>
        <form onSubmit={(event) => {
          event.preventDefault();
          if (query.trim()) navigate(`/explore?q=${encodeURIComponent(query.trim())}`);
        }}>
          <CourseCombobox value={courseId} onQueryChange={setQuery} onChange={(id, _name, slug) => {
            setCourseId(id);
            if (slug) navigate(`/course/${slug}`);
          }} />
        </form>
        <p className="mt-4 text-xs text-neutral-500">Choose a course or press Enter to see matching courses. Esc closes search.</p>
      </div>}
    </dialog>
  </SearchContext.Provider>;
}

export function SiteSearchButton() {
  const open = useContext(SearchContext);
  return <div className="flex shrink-0 items-center gap-2">
    <Link href="/saved" aria-label="Saved courses" title="Saved courses"
      className="inline-flex h-9 items-center gap-2 rounded-full border border-neutral-300 bg-white px-2.5">
      <Bookmark size={17} aria-hidden />
      <span className="hidden text-sm font-semibold md:inline">Saved</span>
    </Link>
    <Link href="/dashboard" aria-label="Personal dashboard" title="Personal dashboard"
      className="inline-flex h-9 items-center gap-2 rounded-full border border-neutral-300 bg-white px-2.5">
      <LayoutDashboard size={17} aria-hidden />
      <span className="hidden text-sm font-semibold md:inline">Dashboard</span>
    </Link>
    <ThemeToggle />
    <button type="button" onClick={() => open?.()} aria-label="Search courses" aria-keyshortcuts="Control+K Meta+K"
    className="inline-flex shrink-0 items-center gap-2 rounded-full border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold hover:border-ink">
    <Search size={16} aria-hidden="true" />
    <span>Search</span>
    <kbd className="hidden rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs text-neutral-600 sm:inline">Ctrl K</kbd>
    </button>
  </div>;
}

export function BrandLogo() {
  return <Link href="/" className="shrink-0 font-display text-xl font-bold">NPTEL<span className="text-lime-700">Board</span></Link>;
}
