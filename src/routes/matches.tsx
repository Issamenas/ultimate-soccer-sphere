import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { getWorldCupMatches, type MatchSummary } from "@/lib/football.functions";

const qo = queryOptions({
  queryKey: ["wc", "matches"],
  queryFn: () => getWorldCupMatches(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/matches")({
  head: () => ({
    meta: [
      { title: "Match Center — Sports Heaven" },
      { name: "description", content: "Every World Cup match, live and upcoming. Click any fixture for its story timeline." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(qo),
  component: MatchesPage,
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-2xl p-12 text-center">
      <div className="eyebrow text-cup-red">Error</div>
      <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
    </div>
  ),
});

const FILTERS = ["All", "Live", "Upcoming", "Finished"] as const;
type Filter = typeof FILTERS[number];

function MatchesPage() {
  const { data } = useSuspenseQuery(qo);
  const [filter, setFilter] = useState<Filter>("All");

  const filtered = useMemo(() => {
    return data.matches.filter((m) => {
      if (filter === "Live") return m.status === "IN_PLAY" || m.status === "PAUSED";
      if (filter === "Upcoming") return m.status === "SCHEDULED" || m.status === "TIMED";
      if (filter === "Finished") return m.status === "FINISHED";
      return true;
    });
  }, [data.matches, filter]);

  const grouped = useMemo(() => {
    const map = new Map<string, MatchSummary[]>();
    for (const m of filtered) {
      const key = new Date(m.utcDate).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(m);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div>
      <header className="border-b border-ink/10">
        <div className="mx-auto max-w-[1400px] px-6 py-16">
          <div className="eyebrow text-cup-red">Match Center</div>
          <h1 className="mt-4 display-xl text-primary">Every kick. Every minute.</h1>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
            The complete fixture board. Tap any match to open its story timeline.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-widest transition ${
                  filter === f
                    ? "bg-primary text-primary-foreground"
                    : "border border-ink/20 text-primary hover:border-primary"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-6 py-12">
        {grouped.length === 0 ? (
          <div className="border border-dashed border-ink/20 bg-secondary p-12 text-center">
            <div className="eyebrow text-ink/50">No matches</div>
            <p className="mt-3 text-sm text-muted-foreground">Nothing matches that filter.</p>
          </div>
        ) : (
          <div className="space-y-12">
            {grouped.map(([day, items]) => (
              <section key={day}>
                <div className="mb-4 flex items-center gap-4">
                  <span className="display-lg text-primary">
                    {new Date(day).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" })}
                  </span>
                  <span className="h-px flex-1 bg-ink/15" />
                  <span className="eyebrow text-ink/50">{items.length} match{items.length === 1 ? "" : "es"}</span>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {items.map((m) => <Row key={m.id} m={m} />)}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ m }: { m: MatchSummary }) {
  const live = m.status === "IN_PLAY" || m.status === "PAUSED";
  const finished = m.status === "FINISHED";
  return (
    <Link
      to="/matches/$matchId"
      params={{ matchId: String(m.id) }}
      className="group block border border-ink/10 bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-[6px_6px_0_0_rgb(0_0_0)]"
    >
      <div className="flex items-center justify-between">
        <span className="eyebrow text-ink/50">{m.stage?.replaceAll("_", " ") ?? m.competition.name}</span>
        {live ? (
          <span className="eyebrow live-dot text-cup-red">{m.minute ? `${m.minute}'` : "LIVE"}</span>
        ) : finished ? (
          <span className="eyebrow text-ink/50">FT</span>
        ) : (
          <span className="eyebrow text-ink/50">
            {new Date(m.utcDate).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
          </span>
        )}
      </div>
      <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {m.homeTeam.crest && <img src={m.homeTeam.crest} alt="" className="h-7 w-7 shrink-0 object-contain" loading="lazy" />}
          <span className="truncate font-display text-lg uppercase text-primary">{m.homeTeam.name}</span>
        </div>
        <div className="font-display text-2xl text-primary">
          {m.score.fullTime.home ?? "—"}<span className="mx-1 text-ink/30">·</span>{m.score.fullTime.away ?? "—"}
        </div>
        <div className="flex min-w-0 items-center justify-end gap-2">
          <span className="truncate text-right font-display text-lg uppercase text-primary">{m.awayTeam.name}</span>
          {m.awayTeam.crest && <img src={m.awayTeam.crest} alt="" className="h-7 w-7 shrink-0 object-contain" loading="lazy" />}
        </div>
      </div>
    </Link>
  );
}
