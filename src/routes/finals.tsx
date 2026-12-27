import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlagImage } from "@/components/flag";
import { MatchClock } from "@/components/match-clock";
import { Pitch } from "@/components/pitch";
import { SectionHeader } from "@/components/section-header";
import { Shirt } from "@/components/shirt";
import { TeamSheet } from "@/components/team-sheet";
import {
  championOf,
  finals,
  findFinal,
  honours,
  nation,
  played,
  veterans,
  winningSide,
  type Final,
} from "@/lib/finals";
import { changes, inkOn } from "@/lib/lineups";
import { useReplay, type Replay } from "@/lib/use-replay";
import { finalMatch, formatDay, formatNumber } from "@/lib/worldcup";

type Search = { year?: number };

export const Route = createFileRoute("/finals")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const year = Number(search.year);
    return { year: Number.isInteger(year) && year >= 1930 && year <= 2026 ? year : undefined };
  },
  head: () => ({
    meta: [
      { title: "Every World Cup Final, 1930 to 2026 — Sports Heaven" },
      {
        name: "description",
        content:
          "All 23 deciders from Montevideo to New Jersey: replay the goals, see both line-ups on the pitch in the shirts they wore, and take every shoot-out kick by kick.",
      },
    ],
  }),
  component: FinalsPage,
});

const LATEST = finals[finals.length - 1];

function FinalsPage() {
  const { year } = Route.useSearch();
  const navigate = Route.useNavigate();
  const final = findFinal(year) ?? LATEST;
  const index = finals.indexOf(final);
  const [touring, setTouring] = useState(false);
  const [spotlight, setSpotlight] = useState<string | null>(null);

  const open = useCallback(
    (to: number) => navigate({ search: { year: to }, replace: true, resetScroll: false }),
    [navigate],
  );
  const choose = useCallback(
    (to: number) => {
      setTouring(false);
      open(to);
    },
    [open],
  );
  const step = useCallback(
    (by: 1 | -1) => {
      const next = finals[index + by];
      if (next) choose(next.year);
    },
    [index, choose],
  );

  // Left and right arrows move between editions, except where they already mean something.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if ((e.target as HTMLElement).closest("input, select, textarea, [role=region]")) return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  const tour = () => {
    if (touring) return setTouring(false);
    setTouring(true);
    if (index === finals.length - 1) open(finals[0].year);
  };

  const showStage = (to: number) => {
    choose(to);
    document.getElementById("stage")?.scrollIntoView({ block: "start" });
  };

  return (
    <div>
      <header className="border-b border-ink/10">
        <div className="mx-auto max-w-[1400px] px-6 pt-16 pb-10">
          <div className="eyebrow text-cup-red">1930 to 2026</div>
          <div className="mt-4 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h1 className="display-xl text-primary">
                Every final.
                <br />
                Goal by goal.
              </h1>
              <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
                Each block below is a goal, stacked in the order they went in and painted in the
                shirt of the team that scored. Pick a year, or use the arrow keys.
              </p>
            </div>
            <button
              type="button"
              onClick={tour}
              aria-pressed={touring}
              className={`shrink-0 border-2 border-primary px-6 py-4 text-xs font-bold uppercase tracking-widest transition-colors ${
                touring
                  ? "bg-primary text-primary-foreground"
                  : "text-primary hover:bg-primary hover:text-primary-foreground"
              }`}
            >
              {touring
                ? "Stop the tour"
                : `Play them all, ${index === finals.length - 1 ? 1930 : final.year} to 2026`}
            </button>
          </div>
          <Skyline current={final.year} spotlight={spotlight} onChoose={choose} />
        </div>
      </header>

      <Edition
        key={final.year}
        f={final}
        touring={touring}
        onTourNext={() => {
          const next = finals[index + 1];
          if (next) open(next.year);
          else setTouring(false);
        }}
        previous={finals[index - 1]}
        next={finals[index + 1]}
        onStep={step}
      />

      <Honours
        current={final.year}
        onChoose={showStage}
        spotlight={spotlight}
        onSpotlight={setSpotlight}
      />
      <Veterans current={final.year} onChoose={showStage} />
    </div>
  );
}

// ----------------------------------------------------------------- skyline

/** 1942 and 1946 keep their place, so the gap the war left is visible. */
const CALENDAR = Array.from({ length: 25 }, (_, i) => 1930 + i * 4);

function Skyline({
  current,
  spotlight,
  onChoose,
}: {
  current: number;
  spotlight: string | null;
  onChoose: (year: number) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = scroller.current;
    const button = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!box || !button) return;
    box.scrollTo({ left: button.offsetLeft - box.clientWidth / 2 + button.offsetWidth / 2 });
  }, [current]);

  return (
    <div ref={scroller} className="relative mt-8 overflow-x-auto pt-2 pb-2">
      <ol className="flex min-w-[960px] items-end gap-1">
        {CALENDAR.map((year) => {
          const f = findFinal(year);
          if (!f) {
            return (
              <li key={year} className="flex-1 text-center">
                <span className="mx-auto mb-2 block font-mono text-[10px] text-ink/60 [writing-mode:vertical-rl]">
                  Not played
                </span>
                <span className="block border-t-2 border-dashed border-ink/20 pt-2 pb-[21px] font-mono text-[11px] text-ink/40">
                  {year}
                </span>
              </li>
            );
          }
          const champion = nation(championOf(f));
          const chosen = year === current;
          const dimmed = spotlight !== null && !played(f, spotlight);
          return (
            <li key={year} className="flex-1">
              <button
                type="button"
                aria-pressed={chosen}
                aria-label={`${year}: ${nation(f.home).name} ${f.score.join("–")} ${nation(f.away).name}${f.pens ? `, ${f.pens.join("–")} on penalties` : ""}`}
                onClick={() => onChoose(year)}
                className={`group flex w-full flex-col items-stretch transition duration-300 ${dimmed ? "opacity-20" : ""}`}
              >
                <span
                  className={`flex flex-col-reverse gap-[3px] px-1 transition-transform duration-300 ${chosen ? "-translate-y-1" : "group-hover:-translate-y-1"}`}
                >
                  {f.goals.map((g, i) => (
                    <span
                      key={i}
                      className="block h-4 ring-1 ring-ink/25"
                      style={{ background: f.lineups[g.side].kit.shirt }}
                    />
                  ))}
                  {f.goals.length === 0 && (
                    <span className="block h-4 border border-dashed border-ink/40" />
                  )}
                </span>
                <span
                  className={`mt-2 block border-t-2 pt-2 text-center font-mono text-[11px] transition-colors ${
                    chosen
                      ? "border-cup-red font-semibold text-cup-red"
                      : "border-ink/20 text-primary group-hover:border-primary"
                  }`}
                >
                  {year}
                  <FlagImage {...champion} className="mx-auto mt-1.5 w-5" />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ------------------------------------------------------------- one edition

function Edition({
  f,
  touring,
  onTourNext,
  previous,
  next,
  onStep,
}: {
  f: Final;
  touring: boolean;
  onTourNext: () => void;
  previous?: Final;
  next?: Final;
  onStep: (by: 1 | -1) => void;
}) {
  const playable = useMemo(() => ({ goals: f.goals, et: f.extraTime }), [f]);
  const events = useMemo(() => changes(f.lineups), [f]);
  const replay = useReplay(playable, events, touring);

  // On tour, stay on the result for a moment and then open the next edition.
  const { finished, toggle } = replay;
  const waiting = useRef(onTourNext);
  waiting.current = onTourNext;
  const [started, setStarted] = useState(touring);
  useEffect(() => {
    if (!touring) return;
    if (!started) {
      setStarted(true);
      if (finished) toggle();
      return;
    }
    if (!finished) return;
    const timer = setTimeout(() => waiting.current(), f.shootout ? 4500 : 2800);
    return () => clearTimeout(timer);
  }, [touring, started, finished, toggle, f]);

  const minute = replay.finished ? undefined : replay.minute;
  const names = [nation(f.home).name, nation(f.away).name];
  return (
    <div id="stage" className="scroll-mt-28 md:scroll-mt-16">
      <Stage f={f} replay={replay} previous={previous} next={next} onStep={onStep} />

      <div className="mx-auto grid max-w-[1400px] items-start gap-x-10 gap-y-6 px-6 py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:grid-rows-[auto_1fr]">
        <div>
          <div className="eyebrow text-cup-red">
            {f.city} · {formatDay(f.date)} {f.year}
          </div>
          <h2 className="mt-3 display-lg text-primary">{f.title}</h2>
          <p className="mt-4 max-w-xl text-base text-muted-foreground">{f.story}</p>

          <dl className="mt-8 grid grid-cols-2 gap-px border border-ink/10 bg-ink/10">
            {[
              ["Stadium", f.stadium, f.city],
              ["Crowd", formatNumber(f.attendance), "Official attendance"],
              ["Referee", f.referee[0], f.referee[1]],
              ["Tournament in", f.host, String(f.year)],
            ].map(([k, v, note]) => (
              <div key={k} className="bg-background p-4">
                <dt className="font-mono text-[11px] text-muted-foreground">{k}</dt>
                <dd className="mt-1 font-display text-lg uppercase leading-tight text-primary">
                  {v}
                </dd>
                <dd className="mt-1 text-xs text-muted-foreground">{note}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Pitch
            sides={f.lineups.map((lineup, i) => ({ name: names[i], lineup }))}
            goals={replay.goals}
            minute={minute}
          />
        </div>
        <div>
          <div className="grid gap-6 sm:grid-cols-2">
            {f.lineups.map((lineup, i) => (
              <TeamSheet
                key={i}
                name={names[i]}
                lineup={lineup}
                goals={replay.goals.filter((g) => g.side === i && !g.own)}
                minute={minute}
              />
            ))}
          </div>
          {f.year === 2026 && (
            <Link
              to="/matches/$matchId"
              params={{ matchId: finalMatch.id }}
              className="eyebrow mt-6 inline-block text-primary hover:text-cup-red"
            >
              Full match page →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function Stage({
  f,
  replay,
  previous,
  next,
  onStep,
}: {
  f: Final;
  replay: Replay;
  previous?: Final;
  next?: Final;
  onStep: (by: 1 | -1) => void;
}) {
  const [home, away] = f.lineups.map((l) => l.kit);
  const champion = replay.finished ? winningSide(f) : null;
  const status = !replay.finished
    ? `${replay.minute}'`
    : f.pens
      ? `Pens ${f.pens[0]}–${f.pens[1]}`
      : f.extraTime
        ? "After extra time"
        : "Full time";
  return (
    <section aria-label={`${f.year} final`} className="border-b border-ink/10">
      <div className="relative overflow-hidden border-b border-ink/15">
        {/* Each half wears the shirt of its team. */}
        <div aria-hidden className="absolute inset-0" style={{ background: home.shirt }} />
        <div
          aria-hidden
          className="absolute inset-0 [clip-path:polygon(56%_0,100%_0,100%_100%,44%_100%)]"
          style={{ background: away.shirt }}
        />
        <div className="relative mx-auto max-w-[1400px] px-4 pt-6 pb-10 sm:px-6">
          <div className="flex items-start justify-between">
            <Step
              label="Previous final"
              to={previous}
              arrow="←"
              onClick={() => onStep(-1)}
              ink={inkOn(home.shirt)}
            />
            <Step
              label="Next final"
              to={next}
              arrow="→"
              onClick={() => onStep(1)}
              ink={inkOn(away.shirt)}
            />
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-6">
            <Side f={f} side={0} champion={champion === 0} />
            <div className="relative z-10 bg-background px-4 py-5 text-center shadow-[8px_8px_0_0_rgb(0_0_0/0.35)] sm:px-10 sm:py-7">
              <div className="eyebrow text-cup-red">{f.decider ? "Decider" : "Final"}</div>
              <h2 className="mt-1 font-display text-[clamp(2.2rem,6vw,5.5rem)] leading-[0.9] text-primary">
                {f.year}
              </h2>
              <div
                className="mt-3 border-t border-ink/15 pt-3 font-display text-[clamp(2.4rem,7vw,6.5rem)] leading-[0.9] whitespace-nowrap text-primary"
                aria-live="polite"
              >
                {replay.score[0]}
                <span className="mx-1 text-ink/30 sm:mx-2">:</span>
                {replay.score[1]}
              </div>
              <div
                className={`mt-3 font-mono text-[11px] whitespace-nowrap sm:text-xs ${replay.finished ? "text-muted-foreground" : "live-dot text-cup-red"}`}
              >
                {status}
              </div>
            </div>
            <Side f={f} side={1} champion={champion === 1} />
          </div>
        </div>
      </div>

      <div className="bg-secondary">
        <div className="mx-auto max-w-[1400px] px-6 py-6">
          <MatchClock
            replay={replay}
            goals={f.goals}
            marks={["var(--color-cup-green)", "var(--color-cup-red)"]}
          />
          <div className="mt-8 grid grid-cols-2 gap-6 sm:gap-16">
            {([0, 1] as const).map((side) => (
              <Scorers key={side} f={f} side={side} replay={replay} />
            ))}
          </div>
          {f.shootout && <ShootOut f={f} shown={replay.finished} />}
        </div>
      </div>
    </section>
  );
}

function Step({
  label,
  to,
  arrow,
  onClick,
  ink,
}: {
  label: string;
  to?: Final;
  arrow: "←" | "→";
  onClick: () => void;
  ink: string;
}) {
  if (!to) return <span />;
  return (
    <button
      type="button"
      aria-label={`${label}, ${to.year}`}
      onClick={onClick}
      style={{ color: ink }}
      className="eyebrow py-2 underline-offset-8 hover:underline"
    >
      {arrow === "←" ? `← ${to.year}` : `${to.year} →`}
    </button>
  );
}

function Side({ f, side, champion }: { f: Final; side: 0 | 1; champion: boolean }) {
  const { kit } = f.lineups[side];
  const { name, flag } = nation(side === 0 ? f.home : f.away);
  return (
    <div
      className="flex min-w-0 flex-col items-center gap-3 py-4 text-center"
      style={{ color: inkOn(kit.shirt) }}
    >
      <Shirt
        kit={kit}
        className="w-[clamp(4.5rem,15vw,13rem)] drop-shadow-[0_6px_14px_rgb(0_0_0/0.4)]"
      />
      <FlagImage flag={flag} name={name} className="w-8 sm:w-10" />
      <div className="max-w-full font-display text-[clamp(0.9rem,2.8vw,2.5rem)] leading-none break-words uppercase">
        {name}
      </div>
      <div
        className={`bg-cup-gold px-2 py-1 font-mono text-[10px] font-semibold text-primary transition-opacity duration-500 sm:text-xs ${champion ? "" : "opacity-0"}`}
        aria-hidden={!champion}
      >
        World champions
      </div>
    </div>
  );
}

function Scorers({ f, side, replay }: { f: Final; side: 0 | 1; replay: Replay }) {
  return (
    <ul className={`space-y-1 ${side === 0 ? "text-right" : ""}`}>
      {f.goals.map(
        (g, i) =>
          g.side === side && (
            <li key={i}>
              <button
                type="button"
                onClick={() => replay.seek(replay.goalAt[i])}
                className={`[text-align:inherit] font-display text-base uppercase text-primary transition duration-300 hover:text-cup-red sm:text-xl ${replay.goalAt[i] <= replay.position ? "" : "opacity-20"}`}
              >
                {g.player}{" "}
                <span className="font-mono text-xs normal-case text-muted-foreground">
                  {g.minute}'{g.penalty && " pen."}
                  {g.own && " own goal"}
                </span>
              </button>
            </li>
          ),
      )}
      {!f.goals.some((g) => g.side === side) && (
        <li className="py-1 text-sm text-muted-foreground">No goals</li>
      )}
    </ul>
  );
}

/** Appears once the clock has run out, one kick after the other. */
function ShootOut({ f, shown }: { f: Final; shown: boolean }) {
  const kicks = f.shootout!;
  return (
    <div
      className={`mt-8 border-t border-ink/15 pt-6 transition-opacity ${shown ? "" : "opacity-0"}`}
    >
      <h3 className="eyebrow text-center text-ink/60" style={{ fontFamily: "var(--font-mono)" }}>
        Shoot-out, in order
      </h3>
      <div className="mt-4 grid grid-cols-2 gap-6 sm:gap-16">
        {([0, 1] as const).map((side) => (
          <ol key={side} className="space-y-1.5">
            {kicks.map(
              (k, i) =>
                k.side === side && (
                  <li
                    key={i}
                    className={`flex items-center gap-2 text-sm transition duration-300 ${side === 0 ? "flex-row-reverse" : ""} ${shown ? "" : "translate-y-1 opacity-0"}`}
                    style={{ transitionDelay: shown ? `${i * 260}ms` : "0ms" }}
                  >
                    <span
                      role="img"
                      aria-label={k.scored ? "Scored" : "Missed"}
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full font-mono text-[10px] ${k.scored ? "bg-cup-green text-primary" : "border-2 border-cup-red text-cup-red"}`}
                    >
                      {k.scored ? i + 1 : "×"}
                    </span>
                    <span className={`truncate ${k.scored ? "" : "text-muted-foreground"}`}>
                      {k.player}
                    </span>
                  </li>
                ),
            )}
          </ol>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------ all editions

function YearChip({
  year,
  won,
  current,
  onChoose,
}: {
  year: number;
  won: boolean;
  current: number;
  onChoose: (year: number) => void;
}) {
  return (
    <button
      type="button"
      aria-label={`${year}, ${won ? "won" : "lost"}`}
      aria-pressed={year === current}
      onClick={() => onChoose(year)}
      className={`px-2 py-1 font-mono text-xs transition hover:-translate-y-0.5 ${
        won ? "bg-cup-gold text-primary" : "border border-ink/25 text-ink/60"
      } ${year === current ? "outline-2 outline-offset-1 outline-cup-red" : ""}`}
    >
      {year}
    </button>
  );
}

function Honours({
  current,
  onChoose,
  spotlight,
  onSpotlight,
}: {
  current: number;
  onChoose: (year: number) => void;
  spotlight: string | null;
  onSpotlight: (code: string | null) => void;
}) {
  return (
    <section className="border-y border-ink/10 bg-secondary py-16">
      <div className="mx-auto max-w-[1400px] px-6">
        <SectionHeader
          eyebrow="Roll of honour"
          title="Thirteen have got this far."
          kicker="Gold is a title, outlined is a lost final. Select a year to open it. West Germany's three titles count for Germany."
        />
        <ol className="grid gap-px border border-ink/10 bg-ink/10 md:grid-cols-2">
          {honours.map(({ code, won, lost }) => {
            const { name, flag } = nation(code);
            return (
              <li
                key={code}
                onMouseEnter={() => onSpotlight(code)}
                onMouseLeave={() => onSpotlight(null)}
                className={`grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-4 p-4 transition-colors md:last:col-span-2 ${spotlight === code ? "bg-card" : "bg-background"}`}
              >
                <span
                  className={`text-center font-display text-4xl ${won.length ? "text-primary" : "text-ink/20"}`}
                >
                  {won.length}
                </span>
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <span className="flex items-center gap-3 font-display text-xl uppercase text-primary">
                    <FlagImage flag={flag} name={name} /> {name}
                  </span>
                  <span className="flex flex-wrap gap-1.5">
                    {[...won, ...lost]
                      .sort((a, b) => a - b)
                      .map((year) => (
                        <YearChip
                          key={year}
                          year={year}
                          won={won.includes(year)}
                          current={current}
                          onChoose={onChoose}
                        />
                      ))}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

const FEW = 12;

function Veterans({ current, onChoose }: { current: number; onChoose: (year: number) => void }) {
  const [all, setAll] = useState(false);
  return (
    <section className="mx-auto max-w-[1400px] px-6 py-16">
      <SectionHeader
        eyebrow="Been here before"
        title="More than one final."
        kicker={`${veterans.length} players were on the pitch in at least two. Only Cafu and Lionel Messi played in three, and only Luis Monti did it for two countries.`}
      />
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {veterans.slice(0, all ? undefined : FEW).map((v) => (
          <li
            key={v.name}
            className="flex items-center justify-between gap-3 border border-ink/10 bg-card px-4 py-3"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex shrink-0 -space-x-2">
                {[...new Set(v.finals.map((x) => x.code))].map((code) => (
                  <FlagImage key={code} {...nation(code)} className="w-6" />
                ))}
              </span>
              <span className="truncate font-display text-base uppercase text-primary">
                {v.name}
              </span>
            </span>
            <span className="flex shrink-0 gap-1.5">
              {v.finals.map(({ year, won }) => (
                <YearChip key={year} year={year} won={won} current={current} onChoose={onChoose} />
              ))}
            </span>
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => setAll(!all)}
        className="eyebrow mt-6 text-primary hover:text-cup-red"
      >
        {all ? "Show fewer" : `Show all ${veterans.length} →`}
      </button>
    </section>
  );
}
