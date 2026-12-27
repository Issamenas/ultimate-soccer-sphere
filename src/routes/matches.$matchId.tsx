import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Flag } from "@/components/flag";
import { MatchClock } from "@/components/match-clock";
import { Pitch } from "@/components/pitch";
import { TeamSheet } from "@/components/team-sheet";
import { changes, loadLineups, type Lineup } from "@/lib/lineups";
import { useReplay, type Replay } from "@/lib/use-replay";
import {
  decidedBy,
  finalScore,
  findMatch,
  formatDay,
  formatNumber,
  matches,
  scoreAfter,
  stageLabel,
  team,
  venue,
  winner,
  type Goal,
  type Match,
  type Pair,
} from "@/lib/worldcup";

export const Route = createFileRoute("/matches/$matchId")({
  loader: async ({ params }) => {
    const match = findMatch(params.matchId);
    if (!match) throw notFound();
    const lineups = await loadLineups(match);
    return { match, lineups, events: changes(lineups) };
  },
  head: ({ loaderData }) => {
    const m = loaderData?.match;
    if (!m) return { meta: [{ title: "Match not found — Sports Heaven" }] };
    const [home, away] = finalScore(m);
    const title = `${team(m.home).name} ${home}–${away} ${team(m.away).name}`;
    const place = venue(m.venue);
    return {
      meta: [
        { title: `${title} — Sports Heaven` },
        {
          name: "description",
          content: `${stageLabel(m)}, ${formatDay(m.date)} 2026, ${place.name}, ${place.city}. Replay the match goal by goal.`,
        },
      ],
    };
  },
  component: MatchRoute,
});

// Keyed by match, so moving to the next one starts a fresh replay.
function MatchRoute() {
  const data = Route.useLoaderData();
  return <MatchPage key={data.match.id} {...data} />;
}

function MatchPage({
  match: m,
  lineups,
  events,
}: {
  match: Match;
  lineups: [Lineup, Lineup];
  events: string[];
}) {
  const replay = useReplay(m, events);
  return (
    <div>
      <Hero m={m} replay={replay} />
      <div className="mx-auto grid max-w-[1400px] gap-12 px-6 py-16 lg:grid-cols-[1.4fr_1fr]">
        <Timeline m={m} replay={replay} />
        <Sidebar m={m} />
      </div>
      <Lineups m={m} lineups={lineups} replay={replay} />
      <Neighbours m={m} />
    </div>
  );
}

function Hero({ m, replay }: { m: Match; replay: Replay }) {
  const [home, away] = replay.score;
  return (
    <section className="border-b border-ink/10 bg-secondary">
      <div className="mx-auto max-w-[1400px] px-6 py-12">
        <Link to="/matches" className="eyebrow text-ink/60 hover:text-primary">
          ← Match Center
        </Link>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="eyebrow text-cup-red">World Cup 2026</span>
          <span className="eyebrow text-ink/60">· {stageLabel(m)}</span>
          {replay.finished ? (
            <span className="eyebrow text-ink/60">· {m.et ? "After extra time" : "Full time"}</span>
          ) : (
            <span className="eyebrow live-dot text-cup-red">Replay {replay.minute}'</span>
          )}
        </div>
        <h1 className="sr-only">
          {team(m.home).name} against {team(m.away).name}
        </h1>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-6">
          <TeamHero code={m.home} side="home" />
          <div className="text-center">
            <div className="display-xxl whitespace-nowrap text-primary">
              {home}
              <span className="mx-1 text-ink/30 sm:mx-2">:</span>
              {away}
            </div>
            <div className="mt-3 eyebrow text-ink/60">
              {formatDay(m.date, "short")}
              <span className="hidden sm:inline"> · {m.time}</span>
            </div>
            <div className="mt-1 h-5 font-mono text-xs text-muted-foreground">
              {replay.finished && m.pens
                ? `Penalties ${m.pens[0]} - ${m.pens[1]}`
                : replay.passed(45) && `HT ${m.ht[0]} - ${m.ht[1]}`}
            </div>
          </div>
          <TeamHero code={m.away} side="away" />
        </div>
        <div className="mt-10 border-t border-ink/15 pt-6">
          <MatchClock replay={replay} goals={m.goals} />
        </div>
      </div>
    </section>
  );
}

function TeamHero({ code, side }: { code: string; side: "home" | "away" }) {
  const t = team(code);
  return (
    <Link
      to="/explorer"
      search={{ team: code }}
      className={`group flex flex-col items-center gap-3 text-center md:gap-4 ${
        side === "away" ? "md:flex-row-reverse md:text-right" : "md:flex-row md:text-left"
      }`}
    >
      <Flag code={code} className="w-14 md:w-24" />
      <div className="min-w-0 max-w-full">
        <div className="hidden eyebrow text-ink/60 md:block">{t.confederation}</div>
        <div className="display-lg break-words text-primary transition-colors group-hover:text-cup-red max-sm:text-xl md:mt-2">
          {t.name}
        </div>
      </div>
    </Link>
  );
}

type Beat =
  | { kind: "goal"; minute: string; goal: Goal; score: Pair; at: number }
  | { kind: "whistle"; minute: string; title: string; detail: string; after: number };

function buildStory(m: Match, goalAt: number[]): Beat[] {
  const names = [team(m.home).name, team(m.away).name];
  const lead = ([h, a]: Pair) =>
    h === a
      ? `Level at ${h}–${a}.`
      : `${names[h > a ? 0 : 1]} lead ${Math.max(h, a)}–${Math.min(h, a)}.`;
  const won = winner(m);
  const goalsIn = (from: number, to: number): Beat[] =>
    m.goals.flatMap((goal, i): Beat[] => {
      const base = Number(goal.minute.split("+")[0]);
      return base > from && base <= to
        ? [
            {
              kind: "goal",
              minute: goal.minute,
              goal,
              score: scoreAfter(m.goals.slice(0, i + 1)),
              at: goalAt[i],
            },
          ]
        : [];
    });
  const whistle = (minute: string, title: string, detail: string, after: number): Beat => ({
    kind: "whistle",
    minute,
    title,
    detail,
    after,
  });

  const place = venue(m.venue);
  const beats: Beat[] = [
    whistle(
      "0",
      "Kick-off",
      `${place.name}, ${place.city}. ${m.time} local time, ${formatNumber(m.attendance)} in the stands.`,
      -1,
    ),
    ...goalsIn(0, 45),
    whistle("45", "Half-time", lead(m.ht), 45),
    ...goalsIn(45, 90),
  ];
  if (m.et) {
    beats.push(
      whistle("90", "Extra time", `${m.ft[0]}–${m.ft[1]} after ninety minutes.`, 90),
      ...goalsIn(90, 120),
    );
  }
  if (m.pens) {
    beats.push(
      whistle("120", "Penalties", `Still ${m.et![0]}–${m.et![1]}, so it goes to a shoot-out.`, 120),
    );
  }
  const [h, a] = finalScore(m);
  beats.push(
    whistle(
      m.et ? "120" : "90",
      won ? `${team(won).name} win` : "Honours even",
      m.pens
        ? `${Math.max(...m.pens)}–${Math.min(...m.pens)} on penalties.`
        : `${h}–${a} ${m.et ? "after extra time" : "at full time"}.`,
      m.et ? 120 : 90,
    ),
  );
  return beats;
}

function Timeline({ m, replay }: { m: Match; replay: Replay }) {
  const beats = buildStory(m, replay.goalAt);
  return (
    <section>
      <div className="eyebrow text-cup-red">Match Story</div>
      <h2 className="mt-3 display-lg text-primary">
        {m.goals.length === 0
          ? "Goalless."
          : m.goals.length === 1
            ? "One goal."
            : `${m.goals.length} goals, in order.`}
      </h2>
      <p className="mt-3 max-w-xl text-sm text-muted-foreground">
        Press replay, or drag the clock above, and the story fills in as it happened. Select a goal
        to jump to it.
      </p>
      <ol className="mt-10 space-y-0">
        {beats.map((b, i) => {
          const reached =
            b.kind === "goal" ? b.at <= replay.position : b.after < 0 || replay.passed(b.after);
          return (
            <li
              key={i}
              className={`grid grid-cols-[3.5rem_1.5rem_minmax(0,1fr)] gap-4 transition-opacity duration-300 sm:grid-cols-[5rem_1.5rem_minmax(0,1fr)] ${reached ? "" : "opacity-20"}`}
            >
              <div className="pt-1 text-right font-mono text-sm text-ink/60">{b.minute}'</div>
              <div className="relative flex justify-center">
                <span
                  className={`absolute w-px bg-ink/15 ${i === beats.length - 1 ? "top-0 h-2" : "inset-y-0"}`}
                />
                <span
                  className={`relative mt-1.5 h-3 w-3 rounded-full ring-4 ring-background ${
                    b.kind === "goal"
                      ? b.goal.side === 0
                        ? "bg-cup-green"
                        : "bg-cup-red"
                      : i === beats.length - 1
                        ? "bg-cup-gold"
                        : "bg-ink/40"
                  }`}
                />
              </div>
              {b.kind === "goal" ? (
                <GoalBeat m={m} beat={b} onSelect={() => replay.seek(b.at)} />
              ) : (
                <div className="pb-8">
                  <div className="font-display text-xl uppercase text-primary">{b.title}</div>
                  <p className="mt-1 text-sm text-muted-foreground">{b.detail}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function GoalBeat({
  m,
  beat,
  onSelect,
}: {
  m: Match;
  beat: Extract<Beat, { kind: "goal" }>;
  onSelect: () => void;
}) {
  const { goal, score } = beat;
  const code = goal.side === 0 ? m.home : m.away;
  const how = goal.own ? "Own goal for" : goal.penalty ? "Penalty for" : "Goal for";
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex items-start justify-between gap-4 pb-8 text-left"
    >
      <span className="min-w-0">
        <span className="block font-display text-xl uppercase text-primary transition-colors group-hover:text-cup-red">
          {goal.player}
        </span>
        <span className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
          <Flag code={code} className="w-5" />
          {how} {team(code).name}
        </span>
      </span>
      <span className="shrink-0 font-display text-2xl text-primary">
        <span className={goal.side === 0 ? "" : "text-ink/40"}>{score[0]}</span>
        <span className="mx-1 text-ink/30">:</span>
        <span className={goal.side === 1 ? "" : "text-ink/40"}>{score[1]}</span>
      </span>
    </button>
  );
}

function Lineups({ m, lineups, replay }: { m: Match; lineups: [Lineup, Lineup]; replay: Replay }) {
  // At full time show the elevens that started; during a replay, who is on right now.
  const minute = replay.finished ? undefined : replay.minute;
  const names = [team(m.home).name, team(m.away).name];
  return (
    <section id="lineups" className="mb-16 scroll-mt-28 border-y border-ink/10 bg-secondary py-16">
      <div className="mx-auto max-w-[1400px] px-6">
        <div className="eyebrow text-cup-red">Line-ups</div>
        <h2 className="mt-3 display-lg text-primary">Who was on the pitch.</h2>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground">
          The two elevens that started, in the colours they wore. Play the match and players leave
          the pitch as they were taken off or sent off.
        </p>
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Pitch
            sides={lineups.map((lineup, i) => ({ name: names[i], lineup }))}
            goals={replay.goals}
            minute={minute}
          />
          <div className="grid gap-6 lg:sticky lg:top-24">
            <div className="border border-ink/10 bg-background p-5 pb-7">
              <MatchClock replay={replay} goals={m.goals} />
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {lineups.map((lineup, i) => (
                <TeamSheet
                  key={i}
                  name={names[i]}
                  lineup={lineup}
                  goals={replay.goals.filter((g) => g.side === i && !g.own)}
                  minute={minute}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Sidebar({ m }: { m: Match }) {
  const place = venue(m.venue);
  const won = winner(m);
  return (
    <aside className="space-y-6">
      <div className="border border-ink/10 bg-card p-6">
        <div className="eyebrow text-cup-red">Snapshot</div>
        <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <Field k="Stage" v={stageLabel(m)} />
          <Field k="Decided" v={decidedBy(m)} />
          <Field k="Winner" v={won ? team(won).name : "Draw"} />
          <Field k="Attendance" v={formatNumber(m.attendance)} />
          <Field k="Stadium" v={place.name} />
          <Field k="City" v={`${place.city}, ${place.country}`} />
          <Field k="Kick-off" v={`${formatDay(m.date)}, ${m.time}`} note={m.offset} />
          <LocalKickOff utc={m.utc} />
        </dl>
      </div>

      <div className="border border-ink/10 bg-primary p-6 text-primary-foreground">
        <div className="eyebrow text-cup-gold">{m.group ? `Group ${m.group}` : "Knockouts"}</div>
        <h3 className="mt-2 display-lg">{m.group ? "What it meant" : "Where it led"}</h3>
        <p className="mt-2 text-sm text-primary-foreground/70">
          {m.group
            ? "See how the group finished and who went through."
            : "See the tie in the bracket and follow either team through it."}
        </p>
        <Link
          to="/bracket"
          search={{ team: won ?? m.home }}
          hash={m.group ? `group-${m.group}` : "knockouts"}
          className="eyebrow mt-5 inline-block text-cup-gold hover:text-primary-foreground"
        >
          {m.group ? "Open the table →" : "Open the bracket →"}
        </Link>
      </div>
    </aside>
  );
}

function Field({ k, v, note }: { k: string; v: string; note?: string }) {
  return (
    <div>
      <dt className="eyebrow text-ink/60">{k}</dt>
      <dd className="mt-1 font-display text-base uppercase text-primary">
        {v}
        {note && <span className="ml-2 font-mono text-[11px] text-muted-foreground">{note}</span>}
      </dd>
    </div>
  );
}

/** The visitor's own timezone is unknown on the server, so this fills in after loading. */
function LocalKickOff({ utc }: { utc: string }) {
  const [text, setText] = useState("—");
  useEffect(() => {
    setText(
      new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(utc)),
    );
  }, [utc]);
  return <Field k="Your time" v={text} />;
}

function Neighbours({ m }: { m: Match }) {
  const i = matches.findIndex((x) => x.id === m.id);
  const [prev, next] = [matches[i - 1], matches[i + 1]];
  return (
    <nav
      aria-label="Other matches"
      className="mx-auto grid max-w-[1400px] gap-4 px-6 sm:grid-cols-2"
    >
      {prev ? <Neighbour m={prev} label="← Previous match" /> : <span />}
      {next && <Neighbour m={next} label="Next match →" end />}
    </nav>
  );
}

function Neighbour({ m, label, end = false }: { m: Match; label: string; end?: boolean }) {
  return (
    <Link
      to="/matches/$matchId"
      params={{ matchId: m.id }}
      className={`border border-ink/10 bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-primary ${end ? "sm:text-right" : ""}`}
    >
      <div className="eyebrow text-ink/60">{label}</div>
      <div className="mt-2 font-display text-xl uppercase text-primary">
        {team(m.home).name} v {team(m.away).name}
      </div>
    </Link>
  );
}
