import data from "@/data/finals.json";
import type { Lineup } from "@/lib/lineups";
import type { Goal, Pair } from "@/lib/worldcup";

export type Kick = { side: 0 | 1; player: string; scored: boolean };

export type Final = {
  year: number;
  date: string;
  stadium: string;
  city: string;
  /** Host nation or nations of the tournament. */
  host: string;
  attendance: number;
  referee: [name: string, country: string];
  home: string;
  away: string;
  score: Pair;
  extraTime?: boolean;
  pens?: Pair;
  /** In the order the kicks were taken. */
  shootout?: Kick[];
  /** 1950 had no final: the last game of a four-team group settled it. */
  decider?: boolean;
  title: string;
  story: string;
  goals: Goal[];
  lineups: [Lineup, Lineup];
};

export type Nation = { name: string; flag: string };

const { nations, editions } = data as unknown as {
  nations: Record<string, Nation>;
  editions: Final[];
};

export const finals = editions;
export const nation = (code: string) => nations[code];
export const findFinal = (year: number | undefined) => finals.find((f) => f.year === year);

/** Side that won: 0 for the team named first, 1 for the other. */
export const winningSide = (f: Final): 0 | 1 => {
  const [home, away] = f.pens ?? f.score;
  return home > away ? 0 : 1;
};
export const championOf = (f: Final) => (winningSide(f) === 0 ? f.home : f.away);

/** West Germany's titles belong to Germany, as FIFA counts them. */
const countedAs = (code: string) => (code === "FRG" ? "GER" : code);

export type Honours = { code: string; won: number[]; lost: number[] };

/** Every nation that played a final, most titles first. */
export const honours: Honours[] = (() => {
  const rows = new Map<string, Honours>();
  for (const f of finals) {
    const champion = championOf(f);
    for (const side of [f.home, f.away]) {
      const code = countedAs(side);
      const row = rows.get(code) ?? { code, won: [], lost: [] };
      row[side === champion ? "won" : "lost"].push(f.year);
      rows.set(code, row);
    }
  }
  return [...rows.values()].sort(
    (a, b) => b.won.length - a.won.length || b.lost.length - a.lost.length,
  );
})();

export const played = (f: Final, code: string) =>
  countedAs(f.home) === code || countedAs(f.away) === code;

export type Veteran = { name: string; finals: { year: number; code: string; won: boolean }[] };

/** Players who were on the pitch in more than one final, most finals first. */
export const veterans: Veteran[] = (() => {
  const seen = new Map<string, Veteran>();
  for (const f of finals) {
    f.lineups.forEach((side, i) => {
      const code = i === 0 ? f.home : f.away;
      for (const { name } of [...side.xi, ...side.subs]) {
        const row = seen.get(name) ?? { name, finals: [] };
        row.finals.push({ year: f.year, code, won: winningSide(f) === i });
        seen.set(name, row);
      }
    });
  }
  const wins = (v: Veteran) => v.finals.filter((f) => f.won).length;
  return [...seen.values()]
    .filter((v) => v.finals.length > 1)
    .sort(
      (a, b) =>
        b.finals.length - a.finals.length ||
        wins(b) - wins(a) ||
        a.finals[0].year - b.finals[0].year,
    );
})();
