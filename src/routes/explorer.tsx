import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Flag } from "@/components/flag";
import { Pitch } from "@/components/pitch";
import { TeamSheet } from "@/components/team-sheet";
import WorldGlobe, { type Layer } from "@/components/world-globe";
import { loadLineups, type Lineup } from "@/lib/lineups";
import {
  finalScore,
  finish,
  formatDay,
  formatNumber,
  isTeam,
  loadSquads,
  matches,
  matchesOf,
  scorers,
  stageName,
  tables,
  team,
  teamsByName,
  venue,
  venues,
  winner,
  type Match,
  type Player,
} from "@/lib/worldcup";

type Search = { team?: string; stadium?: string };

export const Route = createFileRoute("/explorer")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    team: isTeam(search.team) ? search.team : undefined,
    stadium: venues.some((v) => v.id === search.stadium) ? (search.stadium as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "World Explorer — Sports Heaven" },
      {
        name: "description",
        content:
          "A 3D globe with the 48 teams and 16 stadiums of the 2026 World Cup: squads, results, scorers and the route each team travelled.",
      },
    ],
  }),
  component: ExplorerPage,
});

function ExplorerPage() {
  const { team: code, stadium } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [layer, setLayer] = useState<Layer>(stadium ? "stadiums" : "nations");

  const go = (search: Search) => navigate({ search, replace: true, resetScroll: false });
  const select = (id: string) => go(layer === "nations" ? { team: id } : { stadium: id });
  const show = (next: Layer) => {
    setLayer(next);
    go({});
  };

  return (
    <div>
      <header className="border-b border-ink/10">
        <div className="mx-auto max-w-[1400px] px-6 py-16">
          <div className="eyebrow text-cup-red">The Globe</div>
          <h1 className="mt-4 display-xl text-primary">
            48 nations.
            <br />
            One planet.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
            Spin the globe and drop on a country: the arcs trace its trip from home to every stadium
            it played in. Switch to stadiums to see what each one hosted.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {(["nations", "stadiums"] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={layer === l}
                onClick={() => show(l)}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-widest transition ${
                  layer === l
                    ? "bg-primary text-primary-foreground"
                    : "border border-ink/20 text-primary hover:border-primary"
                }`}
              >
                {l === "nations" ? "48 Nations" : "16 Stadiums"}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1400px] gap-8 px-6 py-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="aspect-square w-full overflow-hidden border border-ink/10 bg-primary lg:sticky lg:top-24 lg:aspect-auto lg:h-[640px] lg:max-h-[calc(100vh-7rem)]">
          <WorldGlobe layer={layer} teamCode={code} venueId={stadium} onSelect={select} />
        </div>

        <aside className="space-y-6">
          {layer === "stadiums" ? (
            stadium ? (
              <StadiumCard id={stadium} />
            ) : (
              <Prompt
                title="No stadium selected"
                text="Pick a point on the globe or a name below."
              />
            )
          ) : code ? (
            <NationCard key={code} code={code} />
          ) : (
            <Prompt title="No nation selected" text="Pick a point on the globe or a flag below." />
          )}

          <div className="border border-ink/10 bg-card p-6">
            <div className="eyebrow text-ink/60">
              {layer === "nations" ? "All nations" : "All stadiums"}
            </div>
            {layer === "nations" ? (
              <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {teamsByName.map((t) => (
                  <button
                    key={t.code}
                    type="button"
                    title={t.name}
                    aria-label={t.name}
                    aria-pressed={code === t.code}
                    onClick={() => go({ team: t.code })}
                    className={`flex flex-col items-center gap-2 border p-2 text-center transition ${
                      code === t.code
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-ink/10 hover:border-primary"
                    }`}
                  >
                    <Flag code={t.code} />
                    <span className="font-mono text-[11px] uppercase tracking-widest">
                      {t.code}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {venues.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={stadium === v.id}
                    onClick={() => go({ stadium: v.id })}
                    className={`border p-3 text-left transition ${
                      stadium === v.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-ink/10 hover:border-primary"
                    }`}
                  >
                    <span className="block truncate font-display text-base uppercase">
                      {v.name}
                    </span>
                    <span className="block truncate font-mono text-[11px] opacity-70">
                      {v.city}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Prompt({ title, text }: { title: string; text: string }) {
  return (
    <div className="border border-dashed border-ink/20 bg-secondary p-8 text-center">
      <div className="eyebrow text-ink/60">{title}</div>
      <p className="mt-3 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

const TABS = ["Line-up", "Matches", "Scorers", "Squad"] as const;

function NationCard({ code }: { code: string }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Line-up");
  const t = team(code);
  const games = matchesOf(code);
  const goals = scorers.filter((s) => s.team === code);
  const position = tables[t.group].findIndex((r) => r.code === code) + 1;
  const [scored, conceded] = games.reduce(
    ([f, a], m) => {
      const [h, w] = finalScore(m);
      return m.home === code ? [f + h, a + w] : [f + w, a + h];
    },
    [0, 0],
  );

  return (
    <div className="border border-ink/10 bg-card p-6">
      <div className="eyebrow text-cup-red">Selected nation</div>
      <div className="mt-4 flex items-center gap-4">
        <Flag code={code} className="w-20" />
        <div className="min-w-0">
          <h2 className="display-lg break-words text-primary">{t.name}</h2>
          <div className="mt-1 eyebrow text-ink/60">{finish(code)}</div>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-4 gap-px border border-ink/10 bg-ink/10 text-center">
        {[
          [`Group ${t.group}`, ["1st", "2nd", "3rd", "4th"][position - 1]],
          ["Played", games.length],
          ["Scored", scored],
          ["Conceded", conceded],
        ].map(([k, v]) => (
          <div key={k} className="flex flex-col-reverse bg-background px-1 py-3">
            <dt className="font-mono text-[11px] text-muted-foreground">{k}</dt>
            <dd className="font-display text-xl text-primary">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex justify-between gap-3 border-b border-ink/15 [&_.eyebrow]:tracking-[0.12em]">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className={`eyebrow -mb-px border-b-2 pb-3 transition-colors ${
              tab === name
                ? "border-cup-red text-primary"
                : "border-transparent text-ink/60 hover:text-primary"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {tab === "Line-up" && <LineupTab code={code} games={games} />}
      {tab === "Matches" && (
        <ul className="divide-y divide-ink/10">
          {games.map((m) => (
            <Result key={m.id} m={m} code={code} />
          ))}
        </ul>
      )}
      {tab === "Scorers" &&
        (goals.length ? (
          <ul className="divide-y divide-ink/10">
            {goals.map((s) => (
              <li key={s.player} className="flex items-center justify-between py-3 text-sm">
                <span>
                  {s.player}
                  {s.penalties > 0 && (
                    <span className="text-muted-foreground"> ({s.penalties} pen.)</span>
                  )}
                </span>
                <span className="font-display text-xl text-cup-red">{s.goals}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-sm text-muted-foreground">
            {scored > 0
              ? `No scorer of their own: the ${scored === 1 ? "only goal was" : "goals were"} put in by opponents.`
              : "No goals at this tournament."}
          </p>
        ))}
      {tab === "Squad" && <Squad code={code} />}

      <Link
        to="/bracket"
        search={{ team: code }}
        hash={games.length > 3 ? "knockouts" : `group-${t.group}`}
        className="eyebrow mt-6 inline-block text-primary hover:text-cup-red"
      >
        {games.length > 3 ? "Road through the bracket →" : "Group table →"}
      </Link>
    </div>
  );
}

/** The eleven of any match the team played. Opens on the last one. */
function LineupTab({ code, games }: { code: string; games: Match[] }) {
  const [id, setId] = useState(games[games.length - 1].id);
  const [lineup, setLineup] = useState<Lineup | null>(null);
  const [failed, setFailed] = useState(false);
  const m = games.find((g) => g.id === id)!;
  const side = m.home === code ? 0 : 1;

  useEffect(() => {
    let stale = false;
    loadLineups(m).then(
      (sides) => !stale && setLineup(sides[side]),
      () => !stale && setFailed(true),
    );
    return () => {
      stale = true;
    };
  }, [m, side]);

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        {games.map((g) => {
          const rival = team(g.home === code ? g.away : g.home);
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={g.id === id}
              aria-label={`Against ${rival.name}, ${stageName(g.stage)}`}
              title={`${rival.name}, ${stageName(g.stage)}`}
              onClick={() => setId(g.id)}
              className={`flex items-center gap-2 border px-2 py-1.5 font-mono text-[11px] transition ${
                g.id === id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-ink/15 text-primary hover:border-primary"
              }`}
            >
              <Flag code={rival.code} className="w-5" />
              {rival.code}
            </button>
          );
        })}
      </div>
      {lineup ? (
        <div className="mt-4 space-y-4">
          <Pitch
            sides={[{ name: team(code).name, lineup }]}
            goals={m.goals.map((g) => ({ ...g, side: g.side === side ? 0 : 1 }))}
          />
          <TeamSheet
            name={`${stageName(m.stage)}, ${formatDay(m.date)}`}
            lineup={lineup}
            goals={m.goals.filter((g) => g.side === side && !g.own)}
          />
          <Link
            to="/matches/$matchId"
            params={{ matchId: m.id }}
            hash="lineups"
            className="eyebrow inline-block text-primary hover:text-cup-red"
          >
            Both teams →
          </Link>
        </div>
      ) : (
        <p className="grid aspect-[10/9] place-items-center bg-primary px-6 text-center text-sm text-primary-foreground/70 mt-4">
          {failed
            ? "The line-up did not load. Check your connection and reload the page."
            : "Loading the line-up…"}
        </p>
      )}
    </div>
  );
}

function Result({ m, code }: { m: Match; code: string }) {
  const rival = m.home === code ? m.away : m.home;
  const [f, a] = m.home === code ? finalScore(m) : [...finalScore(m)].reverse();
  const won = winner(m);
  return (
    <li>
      <Link
        to="/matches/$matchId"
        params={{ matchId: m.id }}
        className="group grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-3 py-3"
      >
        <span
          className={`grid h-7 w-7 place-items-center font-display text-sm ${
            won === code
              ? "bg-cup-green text-primary"
              : won
                ? "bg-cup-red text-white"
                : "bg-ink/10 text-primary"
          }`}
        >
          {won === code ? "W" : won ? "L" : "D"}
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <Flag code={rival} className="w-5" />
            <span className="truncate font-display text-base uppercase text-primary transition-colors group-hover:text-cup-red">
              {team(rival).name}
            </span>
          </span>
          <span className="mt-1 block truncate font-mono text-[11px] text-muted-foreground">
            {formatDay(m.date)} · {stageName(m.stage)} · {venue(m.venue).metro}
          </span>
        </span>
        <span className="text-right font-display text-xl text-primary">
          {f}–{a}
          {m.et && (
            <span className="block font-mono text-[11px] text-muted-foreground">
              {m.pens ? "pens" : "aet"}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}

const POSITIONS = {
  GK: "Goalkeepers",
  DF: "Defenders",
  MF: "Midfielders",
  FW: "Forwards",
} as const;

function Squad({ code }: { code: string }) {
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let stale = false;
    loadSquads().then(
      (squads) => !stale && setPlayers(squads[code]),
      () => !stale && setFailed(true),
    );
    return () => {
      stale = true;
    };
  }, [code]);

  if (!players) {
    return (
      <p className="py-6 text-sm text-muted-foreground">
        {failed
          ? "The squad did not load. Check your connection and reload the page."
          : "Loading the squad…"}
      </p>
    );
  }
  return (
    <div
      className="mt-4 max-h-[420px] space-y-5 overflow-y-auto pr-2"
      tabIndex={0}
      role="region"
      aria-label="Squad"
    >
      {(Object.keys(POSITIONS) as Player["pos"][]).map((pos) => (
        <section key={pos}>
          <h3 className="font-display text-base uppercase text-primary">{POSITIONS[pos]}</h3>
          <ul className="mt-1 divide-y divide-ink/10">
            {players
              .filter((p) => p.pos === pos)
              .map((p) => (
                <li
                  key={p.n}
                  className="grid grid-cols-[1.75rem_minmax(0,1fr)_minmax(0,1fr)] gap-2 py-2 text-sm"
                >
                  <span className="font-mono text-xs leading-5 text-ink/60">{p.n}</span>
                  <span className="truncate">{p.name}</span>
                  <span className="truncate text-right text-muted-foreground">{p.club}</span>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function StadiumCard({ id }: { id: string }) {
  const v = venue(id);
  const games = matches.filter((m) => m.venue === id);
  return (
    <div className="border border-ink/10 bg-card p-6">
      <div className="eyebrow text-cup-red">Selected stadium</div>
      <h2 className="mt-4 display-lg text-primary">{v.name}</h2>
      <div className="mt-2 text-sm text-muted-foreground">
        {v.city}, {v.country}. {games.length} matches, biggest crowd{" "}
        {formatNumber(Math.max(...games.map((m) => m.attendance)))}.
      </div>
      <ul className="mt-4 divide-y divide-ink/10 border-t border-ink/15">
        {games.map((m) => {
          const [h, a] = finalScore(m);
          return (
            <li key={m.id}>
              <Link to="/matches/$matchId" params={{ matchId: m.id }} className="group block py-3">
                <span className="flex items-center gap-2 font-display text-base uppercase text-primary transition-colors group-hover:text-cup-red">
                  <Flag code={m.home} className="w-5" />
                  <span className="truncate">{team(m.home).name}</span>
                  <span className="shrink-0">
                    {h}–{a}
                  </span>
                  <span className="truncate">{team(m.away).name}</span>
                  <Flag code={m.away} className="w-5" />
                </span>
                <span className="mt-1 block font-mono text-[11px] text-muted-foreground">
                  {formatDay(m.date)} · {stageName(m.stage)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
