import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { MatchCard } from "@/components/match-card";
import { formatDay, isTeam, matches, team, teamsByName, type Match } from "@/lib/worldcup";

const FILTERS = {
  all: { label: "All", keep: () => true },
  groups: { label: "Group stage", keep: (m: Match) => m.stage === "GROUP" },
  knockouts: { label: "Knockouts", keep: (m: Match) => m.stage !== "GROUP" },
  "extra-time": { label: "Extra time", keep: (m: Match) => Boolean(m.et) },
  penalties: { label: "Penalties", keep: (m: Match) => Boolean(m.pens) },
} as const;
type Filter = keyof typeof FILTERS;
const FILTER_KEYS = Object.keys(FILTERS) as Filter[];

type Search = { show?: Exclude<Filter, "all">; team?: string };

export const Route = createFileRoute("/matches/")({
  // Filters live in the address bar, so a filtered list can be shared or reloaded.
  validateSearch: (search: Record<string, unknown>): Search => ({
    show:
      search.show !== "all" && FILTER_KEYS.includes(search.show as Filter)
        ? (search.show as Search["show"])
        : undefined,
    team: isTeam(search.team) ? search.team : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Match Center — Sports Heaven" },
      {
        name: "description",
        content:
          "All 104 matches of the 2026 World Cup by day. Filter by round or team and open any match to replay it.",
      },
    ],
  }),
  component: MatchesPage,
});

function MatchesPage() {
  const { show = "all", team: code } = Route.useSearch();
  const navigate = Route.useNavigate();
  const update = (next: Search) =>
    navigate({ search: (prev) => ({ ...prev, ...next }), replace: true, resetScroll: false });

  const { days, total } = useMemo(() => {
    const byDay = new Map<string, Match[]>();
    let total = 0;
    for (const m of matches) {
      if (!FILTERS[show].keep(m)) continue;
      if (code && m.home !== code && m.away !== code) continue;
      byDay.set(m.date, [...(byDay.get(m.date) ?? []), m]);
      total += 1;
    }
    return { days: [...byDay].sort(([a], [b]) => (a < b ? -1 : 1)), total };
  }, [show, code]);

  return (
    <div>
      <header className="border-b border-ink/10">
        <div className="mx-auto max-w-[1400px] px-6 py-16">
          <div className="eyebrow text-cup-red">Match Center</div>
          <h1 className="mt-4 display-xl text-primary">Every kick. Every minute.</h1>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
            The complete results board, in stadium time. Open a match to replay it goal by goal.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {FILTER_KEYS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={show === f}
                onClick={() => update({ show: f === "all" ? undefined : f })}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-widest transition ${
                  show === f
                    ? "bg-primary text-primary-foreground"
                    : "border border-ink/20 text-primary hover:border-primary"
                }`}
              >
                {FILTERS[f].label}
              </button>
            ))}
            <select
              aria-label="Team"
              value={code ?? ""}
              onChange={(e) => update({ team: e.target.value || undefined })}
              className={`max-w-full cursor-pointer border px-4 py-2 text-xs font-bold uppercase tracking-widest transition hover:border-primary ${
                code
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-ink/20 bg-background text-primary"
              }`}
            >
              <option value="">All teams</option>
              {teamsByName.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <p aria-live="polite" className="mt-6 eyebrow text-ink/60">
            {total} match{total === 1 ? "" : "es"}
            {code && ` · ${team(code).name}`}
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-6 py-12">
        {days.length === 0 ? (
          <div className="border border-dashed border-ink/20 bg-secondary p-12 text-center">
            <div className="eyebrow text-ink/60">No matches</div>
            <p className="mt-3 text-sm text-muted-foreground">
              {code ? team(code).name : "Nobody"} never got that far.
            </p>
            <button
              type="button"
              onClick={() => update({ show: undefined, team: undefined })}
              className="eyebrow mt-6 text-primary hover:text-cup-red"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="space-y-12">
            {days.map(([day, items]) => (
              <section key={day}>
                <div className="mb-4 flex items-center gap-4">
                  <h2 className="display-lg text-primary">{formatDay(day, "long")}</h2>
                  <span className="h-px flex-1 bg-ink/15" />
                  <span className="eyebrow shrink-0 text-ink/60">
                    {items.length} match{items.length === 1 ? "" : "es"}
                  </span>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {items.map((m) => (
                    <MatchCard key={m.id} m={m} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
