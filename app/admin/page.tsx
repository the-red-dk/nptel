"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import Link from "next/link";
import { parseCourseCsv } from "@/lib/course-csv";
import { BrandLogo, SiteSearchButton } from "@/components/site-search";

type AdminData = {
  courses: { id: string; name: string; discipline: string; status: string }[];
  requests: { id: string; name: string; discipline: string; institute: string | null; createdAt: string }[];
  submissions: { id: string; name: string; course: { name: string }; year: number; overallPercent: number; createdAt: string }[];
};

type CourseImport = { name: string; discipline: string; institute?: string };

export default function Admin() {
  const [authed, setAuthed] = useState(false);
  const [data, setData] = useState<AdminData | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("/api/admin/courses", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load the admin dashboard.");
    setData(await response.json());
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const password = String(new FormData(event.currentTarget).get("password"));
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Sign in failed.");
      await load();
      setAuthed(true);
    } catch (cause) {
      setMessage((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function act(action: string, id?: string) {
    setMessage("");
    try {
      const response = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "That action failed.");
      await load();
      setMessage("Saved.");
    } catch (cause) {
      setMessage((cause as Error).message);
    }
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage("");
    try {
      const text = await file.text();
      let courses: CourseImport[];
      if (file.name.toLowerCase().endsWith(".json")) {
        const parsed = JSON.parse(text);
        if (!Array.isArray(parsed)) throw new Error("JSON must contain an array of courses.");
        courses = parsed.map((item) => ({
          name: String(item.name ?? item.title ?? "").trim(),
          discipline: String(item.discipline ?? item.subject ?? "").trim(),
          institute: item.institute == null ? undefined : String(item.institute).trim(),
        })).filter((course) => course.name && course.discipline);
      } else courses = parseCourseCsv(text);

      if (!courses.length) throw new Error("No valid courses found. Include name and discipline fields.");
      if (courses.length > 5000) throw new Error("Import is limited to 5,000 courses per file.");
      const response = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "import", data: courses }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Import failed.");
      await load();
      setMessage(`${courses.length} courses imported.`);
    } catch (cause) {
      setMessage((cause as Error).message || "Could not parse the import file.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-8">
    <header className="flex items-center justify-between gap-3"><BrandLogo /><SiteSearchButton /></header>
    <h1 className="mt-10 font-display text-4xl font-bold">Admin</h1>
    {!authed ? <form onSubmit={login} className="mt-6 max-w-sm rounded-xl border-2 border-ink bg-white p-5">
      <label className="mb-2 block" htmlFor="admin-password">Admin password</label>
      <input id="admin-password" name="password" type="password" required className="field" autoComplete="current-password" />
      <button disabled={busy} className="primary mt-4 w-full">{busy ? "Signing in…" : "Sign in"}</button>
    </form> : <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p>Review course requests, moderate results, and maintain the catalog.</p>
        <label className="secondary cursor-pointer">{busy ? "Importing…" : "Import CSV / JSON"}<input disabled={busy} className="hidden" type="file" accept=".csv,.json,application/json,text/csv" onChange={upload} /></label>
      </div>

      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold">Course requests ({data?.requests.length ?? 0})</h2>
        {data?.requests.map((request) => <div key={request.id} className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-white p-4">
          <div><b>{request.name}</b><p className="text-xs text-neutral-500">{request.discipline}{request.institute ? ` · ${request.institute}` : ""}</p></div>
          <div className="flex gap-2"><button type="button" className="primary px-3 py-2 text-sm" onClick={() => act("approveRequest", request.id)}>Approve</button><button type="button" className="secondary px-3 py-2 text-sm" onClick={() => act("deleteRequest", request.id)}>Delete</button></div>
        </div>)}
        {!data?.requests.length && <p className="mt-2 rounded-lg bg-white p-4 text-sm text-neutral-500">No course requests waiting for review.</p>}
      </section>

      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold">Pending catalog courses</h2>
        {data?.courses.filter((course) => course.status === "PENDING").map((course) => <div key={course.id} className="mt-2 flex items-center justify-between rounded-lg border bg-white p-4">
          <div><b>{course.name}</b><p className="text-xs text-neutral-500">{course.discipline}</p></div>
          <div className="flex gap-2"><button type="button" className="secondary px-3 py-1" onClick={() => act("approve", course.id)}>Approve</button><button type="button" className="secondary px-3 py-1" onClick={() => act("deleteCourse", course.id)}>Delete</button></div>
        </div>)}
      </section>

      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold">Recent submissions <small className="text-sm font-normal">(names are visible to admins; emails are not returned)</small></h2>
        {data?.submissions.map((submission) => <div key={submission.id} className="mt-2 flex items-center justify-between gap-3 rounded-lg border bg-white p-4">
          <p><b>{submission.name}</b> · {submission.course.name} · {submission.year} · {submission.overallPercent}%</p>
          <button type="button" className="text-sm underline" onClick={() => act("deleteSubmission", submission.id)}>Delete</button>
        </div>)}
      </section>
    </>}
    {message && <p role="status" className="mt-4 rounded-lg bg-white p-3 text-sm">{message}</p>}
  </main>;
}
