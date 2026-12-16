import { unstable_cache } from "next/cache";
import { parseResults, scoreBands } from "@/lib/nptel-results";

const source = (id: string) => `https://nptel.ac.in/courses/${id}?tab=stats&toppers_all=1`;
const results = unstable_cache(async (id: string) => {
  const response = await fetch(source(id), {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`NPTEL returned ${response.status}`);
  return parseResults(await response.text(), id);
}, ["nptel-term-results-v1"], { revalidate: 86400 });

// Only use accounts that explicitly identify the course.
const testimonials: Record<string, { author: string; quote: string; url: string; video?: string }> = {
  "106106182": {
    author: "Vishal Vagish Swami",
    quote: "High standard teaching and easy. Weekly assignments to test ourselves to helpful for clearing my interview process",
    url: "https://nptel.ac.in/nia?testimonials_page=2#s-testimonials",
  },
  "106106145": {
    author: "Mounika",
    quote: "I did the certification of Programming Data Structures and Algorithms using Python in NPTEL. … I really feel very grateful to be a part of NPTEL.",
    url: "https://nptel.ac.in/nia#s-testimonials",
  },
};

export function ScoreBars({ counts, total }: { counts: number[]; total: number }) {
  return <div className="mt-4 space-y-3">
    {scoreBands.map((label, i) => {
      const share = counts[i] * 100 / total;
      return <div key={label} className="grid grid-cols-[5rem_1fr_4rem] items-center gap-2 text-sm tabular-nums">
        <span>{label}</span>
        <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
          <div className="h-full rounded-full bg-lime-600" style={{ width: `${share}%` }} />
        </div>
        <strong className="text-right">{share > 0 && share < 0.1 ? "<0.1" : share.toFixed(1)}%</strong>
      </div>;
    })}
  </div>;
}

export async function OfficialResults({ id }: { id: string | null }) {
  const valid = id && /^\d+$/.test(id) ? id : null;
  const item = valid ? testimonials[valid] : undefined;
  const data = valid ? await results(valid).catch(() => null) : null;
  const metrics = data?.metrics ?? {};
  return <div className="mb-9 grid items-start gap-5 md:grid-cols-2">
    <section className="rounded-xl border-2 border-ink bg-white p-5">
      <h2 className="font-display text-xl font-bold">Official NPTEL statistics</h2>
      {data?.term && Object.keys(metrics).length ? <>
        <p className="mt-1 text-sm text-neutral-600">{data.term} · NPTEL results</p>
        <dl className="mt-4 grid grid-cols-3 gap-2">
          {["Registered", "Certified", "Average", "Gold", "Silver", "Elite"].map(key =>
            <div key={key} className="rounded-lg bg-paper p-2">
              <dt className="text-xs text-neutral-600">{key}</dt>
              <dd className="font-display text-lg font-bold">{metrics[key]?.toLocaleString("en-IN") ?? "—"}</dd>
            </div>)}
        </dl>
        <h3 className="mt-5 font-semibold">Score ranges</h3>
        <p className="mt-1 text-sm text-neutral-600">NPTEL doesn’t give these percentages for all exam takers.</p>
        {data.counts && <>
          <p className="mt-3 rounded-lg bg-lime-100 p-2 text-sm font-semibold">Share of {metrics.Toppers.toLocaleString("en-IN")} listed top scorers only</p>
          <ScoreBars counts={data.counts} total={metrics.Toppers} />
        </>}
      </> : <p className="mt-3 text-sm text-neutral-600">{!valid ? "No official course ID linked." : !data ? "Couldn’t load NPTEL results right now." : "No term statistics available for this course."}</p>}
      {valid && <a className="mt-4 inline-block text-sm font-semibold underline" href={source(valid) + "#statistics"} target="_blank" rel="noopener noreferrer">View statistics on NPTEL ↗</a>}
    </section>
    <section className="rounded-xl border-2 border-ink bg-white p-5">
      <h2 className="font-display text-xl font-bold">Learner testimonials</h2>
      {data?.rating && data.ratings && <a className="mt-3 block rounded-lg bg-paper p-3 text-sm" href={`https://nptel.ac.in/courses/${valid}#rating`}><strong>★ {data.rating}/5</strong> · {data.ratings} NPTEL ratings across terms ↗</a>}
      {item ? <figure className="mt-4">
        <blockquote className="border-l-4 border-lime-400 pl-4 leading-relaxed">“{item.quote}”</blockquote>
        <figcaption className="mt-3 text-sm">{item.author} · <a href={item.url} className="underline">Read on NPTEL ↗</a></figcaption>
        {item.video && <a className="secondary mt-3" href={item.video}>Watch testimonial ↗</a>}
      </figure> : <p className="mt-3 text-sm text-neutral-600">No verified NPTEL testimonial linked to this course yet.</p>}
    </section>
  </div>;
}
