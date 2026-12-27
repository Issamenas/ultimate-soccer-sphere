import { Shirt } from "@/components/shirt";
import {
  formation,
  label,
  onPitch,
  reached,
  type Appearance,
  type Kit,
  type Lineup,
} from "@/lib/lineups";
import type { Goal } from "@/lib/worldcup";

export type PitchSide = { name: string; lineup: Lineup };

/** Goals a player has scored for their own team so far. */
const tally = (goals: Goal[], side: number, name: string) =>
  goals.filter((g) => !g.own && g.side === side && g.player === name).length;

/**
 * One side attacks up a half pitch. Two sides face each other on a full one: the first
 * defends the top. Without a minute everyone who started is shown at full strength;
 * with one, players fade out when they leave.
 */
export function Pitch({
  sides,
  goals = [],
  minute,
}: {
  sides: PitchSide[];
  goals?: Goal[];
  minute?: string;
}) {
  const full = sides.length === 2;
  return (
    <div
      className={`@container relative w-full overflow-hidden bg-primary ${full ? "aspect-[10/15]" : "aspect-[10/9]"}`}
    >
      <Lines full={full} />
      {sides.map(({ name, lineup }, i) => {
        const down = full && i === 0;
        return (
          <ol key={i} aria-label={`${name}, starting eleven`}>
            {formation(lineup.xi).map(({ player, x, y }) => {
              const depth = full ? 2.6 + y * 0.46 : 4.5 + y * 0.92;
              return (
                <li
                  key={player.name}
                  className="absolute flex w-[19cqw] -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                  style={{ left: `${down ? 100 - x : x}%`, top: `${down ? depth : 100 - depth}%` }}
                >
                  <Marker
                    player={player}
                    kit={lineup.kit}
                    goals={tally(goals, i, player.name)}
                    minute={minute}
                  />
                </li>
              );
            })}
          </ol>
        );
      })}
    </div>
  );
}

function Marker({
  player,
  kit,
  goals,
  minute,
}: {
  player: Appearance;
  kit: Kit;
  goals: number;
  minute?: string;
}) {
  const here = minute === undefined || onPitch(player, minute);
  const shown = (m?: string) => (minute === undefined ? m !== undefined : reached(m, minute));
  return (
    <span
      title={player.name}
      className={`flex w-full flex-col items-center text-white transition duration-500 ${here ? "" : "opacity-25 grayscale"}`}
    >
      <span className="relative w-[8.4cqw]">
        <Shirt kit={kit} n={player.n} className="w-full drop-shadow-[0_2px_3px_rgb(0_0_0/0.45)]" />
        {(shown(player.yellow) || shown(player.red)) && (
          <Card red={shown(player.red)} className="absolute top-0 -right-[0.8cqw]" />
        )}
        {goals > 0 && (
          <span className="absolute -top-[0.6cqw] -left-[1.6cqw] grid h-[3.6cqw] min-h-3.5 w-[3.6cqw] min-w-3.5 place-items-center rounded-full bg-cup-gold font-display text-[max(2.2cqw,9px)] leading-none text-primary">
            {goals}
          </span>
        )}
      </span>
      <span className="mt-[0.4cqw] text-center text-[clamp(9.5px,2.35cqw,14px)] leading-[1.05] font-semibold [text-shadow:0_1px_3px_rgb(0_0_0/0.7)]">
        {label(player)}
        {player.captain && <span className="text-cup-gold"> (c)</span>}
      </span>
    </span>
  );
}

export function Card({ red, className = "" }: { red: boolean; className?: string }) {
  return (
    <span
      role="img"
      aria-label={red ? "Sent off" : "Booked"}
      className={`block h-3 w-2 rounded-[1px] ring-1 ring-black/30 ${red ? "bg-cup-red" : "bg-cup-gold"} ${className}`}
    />
  );
}

/** Drawn to scale: 68 by 105 metres, stretched a little to fill the box. */
function Lines({ full }: { full: boolean }) {
  const half = (
    <>
      <path d="M13.84 0 V16.5 H54.16 V0 M24.84 0 V5.5 H43.16 V0" />
      <path d="M26.7 16.5 A9.15 9.15 0 0 0 41.3 16.5" />
      <circle cx="34" cy="11" r="0.35" fill="currentColor" />
    </>
  );
  return (
    <svg
      viewBox={full ? "-2 -2 72 109" : "-2 50.5 72 56.5"}
      preserveAspectRatio="none"
      aria-hidden
      className="absolute inset-0 h-full w-full text-white/30"
    >
      {Array.from({ length: 5 }, (_, i) => (
        <rect key={i} x="0" y={i * 21} width="68" height="10.5" fill="#fff" fillOpacity="0.035" />
      ))}
      <g fill="none" stroke="currentColor" strokeWidth="0.3">
        <rect width="68" height="105" />
        <path d="M0 52.5 H68" />
        <circle cx="34" cy="52.5" r="9.15" />
        {half}
        <g transform="translate(0 105) scale(1 -1)">{half}</g>
      </g>
    </svg>
  );
}
