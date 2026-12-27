import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Flag } from "@/components/flag";
import {
  bracket,
  champion,
  decidedBy,
  finalScore,
  finish,
  formatDay,
  stageName,
  team,
  thirdPlaceMatch,
  winner,
  type Match,
} from "@/lib/worldcup";

/** Final first: the tree hangs from the champion down to the sixteen opening ties. */
const levels = [...bracket].reverse();
const LINK_HEIGHT = 44;

/** Widest a tie gets on each level, so the final is bigger than the round of 32. */
const WIDTH = ["max-w-[340px]", "max-w-[290px]", "max-w-[240px]", "max-w-[164px]", ""];

/**
 * The knockout rounds as a family tree. `picked` keeps a team's road lit; pointing at
 * another team shows that one instead, and with neither the champion's road is gold.
 */
export function KnockoutTree({
  picked,
  onPick,
}: {
  picked?: string;
  onPick: (code: string) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const active = hovered ?? picked ?? null;
  const scroller = useRef<HTMLDivElement>(null);

  // A narrow screen opens on the last tie the picked team reached, or on the champion.
  const opening = useRef(picked);
  useEffect(() => {
    const box = scroller.current;
    if (!box || box.scrollWidth <= box.clientWidth) return;
    let middle = 0.5;
    for (const { games } of levels) {
      const i = games.findIndex((m) => m.home === opening.current || m.away === opening.current);
      if (i < 0) continue;
      middle = (i + 0.5) / games.length;
      break;
    }
    box.scrollTo({ left: middle * box.scrollWidth - box.clientWidth / 2 });
  }, []);

  const tie = { active, picked, onHover: setHovered, onPick };
  return (
    <div
      ref={scroller}
      className="overflow-x-auto pb-4"
      tabIndex={0}
      role="region"
      aria-label="Knockout tree"
      onMouseLeave={() => setHovered(null)}
    >
      <div className="relative mx-auto max-w-[1400px] min-w-[1320px] px-6">
        <div className="absolute top-0 right-6 w-60 max-xl:hidden">
          <h3 className="eyebrow mb-3 text-ink/60" style={{ fontFamily: "var(--font-mono)" }}>
            Third place
          </h3>
          <Tie m={thirdPlaceMatch} {...tie} />
        </div>

        <Crown active={active} onHover={setHovered} onPick={onPick} />

        <ol>
          {levels.map(({ stage, games }, depth) => (
            <li key={stage}>
              <Branches depth={depth} active={active} />
              <div className="relative">
                <h3
                  className="eyebrow absolute inset-y-0 -left-2 flex w-4 rotate-180 items-center justify-center text-[0.6rem] tracking-[0.12em] whitespace-nowrap text-cup-red [writing-mode:vertical-rl]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {stageName(stage)}
                </h3>
                <ol className="flex pl-4">
                  {games.map((m) => (
                    <li key={m.id} className="flex min-w-0 flex-1 justify-center px-[3px]">
                      <Tie m={m} {...tie} className={WIDTH[depth]} compact={depth === 4} />
                    </li>
                  ))}
                </ol>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Crown({
  active,
  onHover,
  onPick,
}: {
  active: string | null;
  onHover: (code: string | null) => void;
  onPick: (code: string) => void;
}) {
  const code = active ?? champion.code;
  const won = code === champion.code;
  return (
    <div className="flex justify-center pl-4">
      <button
        type="button"
        onMouseEnter={() => onHover(champion.code)}
        onFocus={() => onHover(champion.code)}
        onBlur={() => onHover(null)}
        onClick={() => onPick(champion.code)}
        className={`flex w-[340px] items-center gap-4 border-2 px-5 py-4 text-left transition duration-300 ${
          won
            ? "border-primary bg-primary text-primary-foreground shadow-[6px_6px_0_0_var(--color-cup-gold)]"
            : "border-ink/15 bg-background text-primary opacity-50"
        }`}
      >
        <Flag code={champion.code} className="w-14" />
        <span className="min-w-0">
          <span className={`eyebrow block ${won ? "text-cup-gold" : "text-ink/60"}`}>
            World champions
          </span>
          <span className="display-lg mt-1 block truncate">{champion.name}</span>
        </span>
      </button>
    </div>
  );
}

/** Lines from each tie on this level up to the one its winner played next. */
function Branches({ depth, active }: { depth: number; active: string | null }) {
  const { games } = levels[depth];
  const paths = games.map((m, i) => {
    const x = ((i + 0.5) / games.length) * 1000;
    const parent = depth === 0 ? x : ((Math.floor(i / 2) + 0.5) / (games.length / 2)) * 1000;
    const through = winner(m)!;
    const gold = active === null && through === champion.code;
    return {
      key: m.id,
      d: `M${x} 100 C${x} 45 ${parent} 55 ${parent} 0`,
      lit: active === through || gold,
      gold,
    };
  });
  return (
    <svg
      viewBox="0 0 1000 100"
      preserveAspectRatio="none"
      aria-hidden
      className="ml-4 block w-[calc(100%-1rem)]"
      style={{ height: LINK_HEIGHT }}
    >
      {/* Lit lines last, so no grey one crosses over them. */}
      {[...paths]
        .sort((a, b) => Number(a.lit) - Number(b.lit))
        .map((p) => (
          <path
            key={p.key}
            d={p.d}
            fill="none"
            vectorEffect="non-scaling-stroke"
            className="transition-[stroke,stroke-width] duration-300"
            style={{
              stroke: p.gold
                ? "var(--color-cup-gold)"
                : p.lit
                  ? "var(--color-cup-red)"
                  : "color-mix(in oklab, var(--color-ink) 20%, transparent)",
              strokeWidth: p.lit ? 4 : 1.5,
              // The light climbs from the opening tie to the top.
              transitionDelay: p.lit ? `${(4 - depth) * 90}ms` : "0ms",
            }}
          />
        ))}
    </svg>
  );
}

export function Tie({
  m,
  active,
  picked,
  onHover,
  onPick,
  compact = false,
  className = "",
}: {
  m: Match;
  active: string | null;
  picked?: string;
  onHover: (code: string | null) => void;
  onPick: (code: string) => void;
  /** Codes instead of names, for the bottom row of the tree. */
  compact?: boolean;
  className?: string;
}) {
  const score = finalScore(m);
  const won = winner(m);
  const lit = active !== null && (m.home === active || m.away === active);
  const space = compact ? "gap-1.5 px-1.5" : "gap-2 px-3";
  return (
    <div
      className={`w-full border bg-card transition duration-300 ${className} ${
        lit
          ? "border-primary shadow-[4px_4px_0_0_var(--color-cup-red)]"
          : active
            ? "border-ink/10 opacity-40"
            : "border-ink/15"
      }`}
    >
      {[m.home, m.away].map((code, side) => (
        <button
          key={code}
          type="button"
          title={`${team(code).name}: ${finish(code)}`}
          aria-label={`${team(code).name}, ${score[side]}`}
          aria-pressed={picked === code}
          onMouseEnter={() => onHover(code)}
          onFocus={() => onHover(code)}
          onBlur={() => onHover(null)}
          onClick={() => onPick(code)}
          className={`flex w-full items-center py-1.5 text-left transition-colors ${space} ${
            code === active ? "bg-primary text-primary-foreground" : "text-primary"
          }`}
        >
          <Flag code={code} className={compact ? "w-4" : "w-5"} />
          <span
            className={`min-w-0 flex-1 truncate font-display text-sm uppercase ${won === code ? "" : "opacity-60"}`}
          >
            {compact ? code : team(code).name}
          </span>
          <span className={`font-display text-base ${won === code ? "" : "opacity-60"}`}>
            {score[side]}
          </span>
        </button>
      ))}
      <Link
        to="/matches/$matchId"
        params={{ matchId: m.id }}
        aria-label={`Open ${team(m.home).name} against ${team(m.away).name}`}
        className={`flex justify-between border-t border-ink/10 py-1 font-mono text-[11px] whitespace-nowrap text-muted-foreground transition-colors hover:text-cup-red ${compact ? "px-1.5" : "px-3"}`}
      >
        <span>
          {m.pens
            ? `Pens ${m.pens.join("–")}`
            : `${formatDay(m.date)}${m.et && !compact ? ` · ${decidedBy(m)}` : ""}`}
        </span>
        <span>{compact ? "→" : "Story →"}</span>
      </Link>
    </div>
  );
}
