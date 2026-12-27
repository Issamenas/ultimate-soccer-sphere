import { createFileRoute, Link } from "@tanstack/react-router";
import { Flag } from "@/components/flag";
import { KnockoutTree, Tie } from "@/components/knockout-tree";
import { SectionHeader } from "@/components/section-header";
import {
  finish,
  isTeam,
  reachedKnockouts,
  tables,
  team,
  thirdPlaceMatch,
  type TableRow,
} from "@/lib/worldcup";

type Search = { team?: string };

export const Route = createFileRoute("/bracket")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    team: isTeam(search.team) ? search.team : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Groups and Bracket — Sports Heaven" },
      {
        name: "description",
        content:
          "The twelve final group tables and the full knockout bracket of the 2026 World Cup. Pick a team to follow its path.",
      },
    ],
  }),
  component: BracketPage,
});

function BracketPage() {
  const { team: picked } = Route.useSearch();
  const navigate = Route.useNavigate();
  const pick = (code: string | undefined) =>
    navigate({
      search: { team: code === picked ? undefined : code },
      replace: true,
      resetScroll: false,
    });

  return (
    <div>
      <header className="border-b border-ink/10">
        <div className="mx-auto max-w-[1400px] px-6 py-16">
          <div className="eyebrow text-cup-red">Groups to final</div>
          <h1 className="mt-4 display-xl text-primary">
            Thirty-one ties.
            <br />
            One left standing.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
            Thirty-two teams at the roots, one at the top. Point at a team to see how far it
            climbed; click to keep its road lit.
          </p>
        </div>
      </header>

      <section id="knockouts" className="scroll-mt-28 py-12">
        <div className="mx-auto flex min-h-12 max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-3 px-6">
          {picked ? (
            <>
              <span className="flex items-center gap-3 font-display text-xl uppercase text-primary">
                <Flag code={picked} /> {team(picked).name}
              </span>
              <span className="eyebrow text-ink/60">{finish(picked)}</span>
              <button
                type="button"
                onClick={() => pick(undefined)}
                className="eyebrow text-primary hover:text-cup-red"
              >
                Clear
              </button>
            </>
          ) : (
            <span className="eyebrow text-ink/60">
              <span className="text-[oklch(0.62_0.14_85)]">Gold</span> is the road of the champions
            </span>
          )}
        </div>

        <div className="mt-8">
          <KnockoutTree picked={picked} onPick={pick} />
        </div>

        <div className="mx-auto mt-8 max-w-[1400px] px-6 xl:hidden">
          <h2 className="eyebrow mb-3 text-cup-red" style={{ fontFamily: "var(--font-mono)" }}>
            Third place
          </h2>
          <Tie
            m={thirdPlaceMatch}
            active={picked ?? null}
            picked={picked}
            onHover={() => {}}
            onPick={pick}
            className="max-w-xs"
          />
        </div>
      </section>

      <section className="border-t border-ink/10 bg-secondary py-16">
        <div className="mx-auto max-w-[1400px] px-6">
          <SectionHeader
            eyebrow="Group stage"
            title="Twelve tables."
            kicker="The top two of each group went through with the eight best third-placed teams. A red bar marks a team that qualified. Teams level on points are split by their head-to-head result first."
          />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Object.entries(tables).map(([letter, rows]) => (
              <GroupTable key={letter} letter={letter} rows={rows} picked={picked} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

const COLUMNS = [
  ["W", "won", ""],
  ["D", "drawn", ""],
  ["L", "lost", ""],
  ["GF", "gf", "max-sm:hidden"],
  ["GA", "ga", "max-sm:hidden"],
  ["Pts", "points", ""],
] as const;

function GroupTable({
  letter,
  rows,
  picked,
}: {
  letter: string;
  rows: TableRow[];
  picked?: string;
}) {
  return (
    <div id={`group-${letter}`} className="scroll-mt-28 border border-ink/10 bg-background p-5">
      <h3 className="font-display text-2xl uppercase text-primary">Group {letter}</h3>
      <table className="mt-4 w-full table-fixed text-sm">
        <thead>
          <tr className="border-b border-ink/15 font-mono text-[11px] text-muted-foreground">
            <th scope="col" className="pb-2 text-left font-medium">
              Team
            </th>
            {COLUMNS.map(([label, , hide]) => (
              <th key={label} scope="col" className={`w-8 pb-2 text-right font-medium ${hide}`}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.code}
              className={`border-b border-ink/10 last:border-0 ${r.code === picked ? "bg-secondary" : ""}`}
            >
              <th
                scope="row"
                className={`border-l-4 py-2 pl-3 text-left font-normal ${reachedKnockouts(r.code) ? "border-l-cup-red" : "border-l-transparent"}`}
              >
                <Link
                  to="/explorer"
                  search={{ team: r.code }}
                  className="flex min-w-0 items-center gap-2 text-primary hover:text-cup-red"
                >
                  <Flag code={r.code} className="w-6" />
                  <span className="truncate font-display text-base uppercase">
                    {team(r.code).name}
                  </span>
                </Link>
              </th>
              {COLUMNS.map(([label, key, hide]) => (
                <td
                  key={key}
                  className={`text-right font-mono text-xs tabular-nums ${hide} ${label === "Pts" ? "font-semibold text-primary" : "text-muted-foreground"}`}
                >
                  {r[key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
