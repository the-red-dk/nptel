"use client";

import { useEffect, useId, useRef, useState } from "react";

type Course = { id: string; name: string; discipline: string; slug: string; instructor?: string | null };

export function CourseCombobox({
  value,
  onChange,
  onQueryChange,
  initialCourse = null,
}: {
  value: string;
  onChange: (id: string, name: string, slug: string) => void;
  onQueryChange?: (query: string) => void;
  initialCourse?: Course | null;
}) {
  const id = useId();
  const onChangeRef = useRef(onChange);
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Course[]>([]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Course | null>(initialCourse);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [discipline, setDiscipline] = useState("");
  const [requestMessage, setRequestMessage] = useState("");

  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  useEffect(() => {
    if (!initialCourse) return;
    setSelected(initialCourse);
    onChangeRef.current(initialCourse.id, initialCourse.name, initialCourse.slug);
  }, [initialCourse]);

  useEffect(() => {
    if (!value && selected) setSelected(null);
  }, [value, selected]);

  useEffect(() => {
    if (!query.trim()) {
      setItems([]);
      setLoading(false);
      setError("");
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/courses?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Course search is temporarily unavailable.");
        setItems(result);
        setActiveIndex(-1);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setItems([]);
          setError((cause as Error).message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 160);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function select(course: Course) {
    setSelected(course);
    setQuery("");
    setOpen(false);
    setRequesting(false);
    onChange(course.id, course.name, course.slug);
  }

  async function requestCourse() {
    setRequestMessage("");
    try {
      const response = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: query.trim(), discipline: discipline.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Course request could not be sent.");
      setRequestMessage(result.message || "Course request sent for review.");
      setRequesting(false);
    } catch (cause) {
      setRequestMessage((cause as Error).message);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setRequesting(false);
    } else if (event.key === "ArrowDown" && items.length) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => (current + 1) % items.length);
    } else if (event.key === "ArrowUp" && items.length) {
      event.preventDefault();
      setActiveIndex((current) => (current <= 0 ? items.length - 1 : current - 1));
    } else if (event.key === "Enter" && activeIndex >= 0 && items[activeIndex]) {
      event.preventDefault();
      select(items[activeIndex]);
    }
  }

  return (
    <div className="relative min-w-0 flex-1">
      <input
        role="combobox"
        aria-label="Search by course name"
        aria-expanded={open}
        aria-controls={`${id}-options`}
        aria-autocomplete="list"
        aria-activedescendant={activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined}
        value={selected ? selected.name : query}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        onChange={(event) => {
          setSelected(null);
          onChange("", "", "");
          setQuery(event.target.value);
          onQueryChange?.(event.target.value);
          setRequestMessage("");
          setOpen(true);
        }}
        placeholder="Search by course name"
        className="field"
      />
      {open && query.trim() && <div id={`${id}-options`} role="listbox" className="absolute z-20 mt-2 max-h-80 w-full overflow-auto rounded-xl border-2 border-ink bg-white p-2 shadow-card">
        {items.map((course, index) => <button
          type="button"
          role="option"
          aria-selected={value === course.id}
          id={`${id}-option-${index}`}
          key={course.id}
          onMouseEnter={() => setActiveIndex(index)}
          onClick={() => select(course)}
          className={`block w-full rounded-lg px-3 py-2 text-left ${activeIndex === index ? "bg-lime-100" : "hover:bg-lime-100"}`}
        ><span className="block font-semibold">{course.name}</span><span className="text-xs text-neutral-500">{[course.instructor, course.discipline].filter(Boolean).join(" · ")}</span></button>)}
        {loading && <p role="status" className="px-3 py-2 text-sm text-neutral-500">Searching courses…</p>}
        {!loading && !items.length && <p role="status" className="px-3 py-2 text-sm text-neutral-500">{error || "No matching approved courses found."}</p>}
        {!requesting ? <button type="button" onClick={() => { setRequesting(true); setDiscipline(""); setRequestMessage(""); }} className="mt-1 w-full border-t border-neutral-200 px-3 py-3 text-left text-sm font-semibold">Can&apos;t find your course? Request to add it ↗</button> : <div className="mt-2 space-y-2 border-t border-neutral-200 p-2">
          <label className="block text-xs font-semibold" htmlFor={`${id}-discipline`}>Course discipline</label>
          <input id={`${id}-discipline`} required minLength={2} maxLength={80} className="field py-2" placeholder="e.g. Computer Science" value={discipline} onChange={(event) => setDiscipline(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void requestCourse(); } }} />
          <div className="flex gap-2"><button type="button" className="primary px-3 py-2 text-sm" onClick={() => void requestCourse()}>Send request</button><button type="button" className="secondary px-3 py-2 text-sm" onClick={() => setRequesting(false)}>Cancel</button></div>
        </div>}
        {requestMessage && <p role="status" className="px-3 py-2 text-sm text-neutral-600">{requestMessage}</p>}
      </div>}
      {!open && requestMessage && <p role="status" className="mt-2 text-sm text-neutral-600">{requestMessage}</p>}
    </div>
  );
}
