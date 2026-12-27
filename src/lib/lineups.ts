import { loadSquads, parseMinute, type Match } from "@/lib/worldcup";

/** One player's part in one match. Minutes are written like goal minutes: "17", "45+2". */
export type Appearance = {
  /** Missing before 1950: nobody wore numbers in the first three finals. */
  n?: number;
  pos: string;
  name: string;
  /** Shirt-label version of the name, when it differs. */
  short?: string;
  captain?: boolean;
  yellow?: string;
  red?: string;
  on?: string;
  off?: string;
};

export type Kit = { shirt: string; trim: string; pattern?: "stripes" | "checks" };

export type Lineup = {
  manager: string;
  kit: Kit;
  xi: Appearance[];
  subs: Appearance[];
};

type Stored = Omit<Lineup, "xi" | "subs"> & Record<"xi" | "subs", Omit<Appearance, "name">[]>;

/** Both line-ups of a 2026 match, home side first. Names come from the squads. */
export async function loadLineups(m: Match): Promise<[Lineup, Lineup]> {
  const [{ default: file }, squads] = await Promise.all([
    import("@/data/lineups.json"),
    loadSquads(),
  ]);
  const sides = (file as unknown as Record<string, [Stored, Stored]>)[m.id];
  const complete = (side: Stored, code: string): Lineup => {
    const named = (p: Omit<Appearance, "name">): Appearance => {
      const { name, short } = squads[code].find((x) => x.n === p.n)!;
      return { ...p, name, ...(short && { short }) };
    };
    return { ...side, xi: side.xi.map(named), subs: side.subs.map(named) };
  };
  return [complete(sides[0], m.home), complete(sides[1], m.away)];
}

// ------------------------------------------------------------ on the pitch

/**
 * How far up the pitch each position stands, from the own goal line (0) to the halfway
 * line (100). The older labels are the ones of the 2-3-5: half-backs, inside forwards
 * and outside forwards. Rows that can share a column are 17 apart, the height of a
 * shirt with a name under it.
 */
const DEPTH: Record<string, number> = {
  GK: 5,
  SW: 22,
  CB: 24,
  RCB: 24,
  LCB: 24,
  RB: 28,
  LB: 28,
  RWB: 43,
  LWB: 43,
  DM: 41,
  CH: 44,
  RH: 48,
  LH: 48,
  CM: 58,
  RM: 61,
  LM: 61,
  IR: 72,
  IL: 72,
  AM: 75,
  SS: 75,
  RW: 80,
  LW: 80,
  RF: 86,
  LF: 86,
  OR: 88,
  OL: 88,
  CF: 93,
};

/** Per cent from the right touchline for positions that have a side. */
const RIGHT: Record<string, number> = {
  RCB: 34,
  RB: 13,
  RWB: 10,
  RH: 21,
  RM: 12,
  IR: 32,
  RW: 13,
  RF: 22,
  OR: 10,
};
/** LB mirrors RB, LCB mirrors RCB, OL mirrors OR. */
const mirrorOf = (pos: string) => pos.replace(/^L|L$/, "R");

/** Two, three or four players in the same central position share the width. */
const SPREAD = [[], [50], [35, 65], [27, 50, 73], [18, 39, 61, 82]];

export type Spot = {
  player: Appearance;
  /** Per cent from the left touchline, looking towards the other goal. */
  x: number;
  /** Per cent from the own goal line to the halfway line. */
  y: number;
};

export function formation(xi: Appearance[]): Spot[] {
  const placed: Record<string, number> = {};
  const sweeper = xi.some((p) => p.pos === "SW");
  return xi.map((player) => {
    const { pos } = player;
    const y = DEPTH[pos] ?? 57;
    if (pos in RIGHT) return { player, x: 100 - RIGHT[pos], y };
    if (mirrorOf(pos) in RIGHT) return { player, x: RIGHT[mirrorOf(pos)], y };

    // A sweeper stands behind two centre-backs, or next to a single one.
    const backs = xi.filter((p) => p.pos === "CB").length;
    if (sweeper && pos === "SW" && backs === 1) return { player, x: 37, y: 24 };
    if (sweeper && pos === "CB" && backs === 1) return { player, x: 63, y: 28 };

    // Players who share a central position are listed from right to left.
    const together = xi.filter((p) => p.pos === pos).length;
    const i = placed[pos] ?? 0;
    placed[pos] = i + 1;
    const spread = sweeper && pos === "CB" ? [31, 69] : SPREAD[together];
    return { player, x: 100 - (spread?.[i] ?? 50), y: sweeper && pos === "CB" ? 28 : y };
  });
}

/** Whether a player is on the pitch once the clock shows the given minute. */
export function onPitch(p: Appearance, minute: string) {
  return (!p.on || reached(p.on, minute)) && !reached(p.off, minute) && !reached(p.red, minute);
}

/** Whether the clock has got to a minute, stoppage time included. */
export function reached(minute: string | undefined, now: string) {
  if (!minute) return false;
  const [base, added] = parseMinute(minute);
  const [nowBase, nowAdded] = parseMinute(now);
  return base < nowBase || (base === nowBase && added <= nowAdded);
}

/** Minutes at which the line-ups change, for the match clock. */
export const changes = (sides: Lineup[]) =>
  sides
    .flatMap((s) => [...s.xi, ...s.subs].flatMap((p) => [p.on, p.off, p.yellow, p.red]))
    .filter((minute) => minute !== undefined);

export const label = (p: Appearance) => p.short ?? p.name;

/** Black or white, whichever reads better on the given shirt. */
export function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? "#0b1030" : "#ffffff";
}
