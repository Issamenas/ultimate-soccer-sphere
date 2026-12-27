import data from "@/data/tournament.json";

export type Stage = "GROUP" | "R32" | "R16" | "QF" | "SF" | "3RD" | "FINAL";
export type Pair = [home: number, away: number];

export type Goal = {
  side: 0 | 1;
  player: string;
  /** "17" or "45+2" */
  minute: string;
  penalty?: boolean;
  own?: boolean;
};

export type Match = {
  id: string;
  num?: number;
  stage: Stage;
  group?: string;
  round?: number;
  /** Date and time on the stadium clock */
  date: string;
  time: string;
  offset: string;
  utc: string;
  venue: string;
  attendance: number;
  home: string;
  away: string;
  ht: Pair;
  ft: Pair;
  et?: Pair;
  pens?: Pair;
  goals: Goal[];
};

export type Team = {
  code: string;
  name: string;
  group: string;
  confederation: string;
  flag: string;
  lat: number;
  lng: number;
};

export type Venue = {
  id: string;
  name: string;
  city: string;
  metro: string;
  country: string;
  lat: number;
  lng: number;
};

export type TableRow = {
  code: string;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
};

export type Award = { award: string; note: string; player: string; team: string };
export type Player = {
  n: number;
  pos: "GK" | "DF" | "MF" | "FW";
  name: string;
  club: string;
  born: string;
  /** Shirt-label version of the name, when it differs. */
  short?: string;
};

/** Winner of each edition, first to last. */
export type Champion = { year: number; name: string; flag: string };

export const { teams, venues, matches, tables, awards, champions } = data as unknown as {
  teams: Team[];
  venues: Venue[];
  matches: Match[];
  tables: Record<string, TableRow[]>;
  awards: Award[];
  champions: Champion[];
};

const teamByCode = new Map(teams.map((t) => [t.code, t]));
const venueById = new Map(venues.map((v) => [v.id, v]));
const matchById = new Map(matches.map((m) => [m.id, m]));

export const team = (code: string) => teamByCode.get(code)!;
export const venue = (id: string) => venueById.get(id)!;
export const findMatch = (id: string) => matchById.get(id);
export const isTeam = (code: unknown): code is string =>
  typeof code === "string" && teamByCode.has(code);

export const teamsByName = [...teams].sort((a, b) => (a.name < b.name ? -1 : 1));

// ------------------------------------------------------------------ results

export const finalScore = (m: Match): Pair => m.et ?? m.ft;

/** Code of the winner, or null for a drawn group game. */
export function winner(m: Match): string | null {
  const [h, a] = m.pens ?? finalScore(m);
  return h === a ? null : h > a ? m.home : m.away;
}

/** "FT", "AET" or "PENS 3–4" */
export const decidedBy = (m: Match) =>
  m.pens ? `Pens ${m.pens[0]}–${m.pens[1]}` : m.et ? "AET" : "FT";

const STAGE_NAMES: Record<Stage, string> = {
  GROUP: "Group stage",
  R32: "Round of 32",
  R16: "Round of 16",
  QF: "Quarter-final",
  SF: "Semi-final",
  "3RD": "Third place",
  FINAL: "Final",
};
export const stageName = (stage: Stage) => STAGE_NAMES[stage];
export const stageLabel = (m: Match) =>
  m.stage === "GROUP" ? `Group ${m.group} · Round ${m.round}` : STAGE_NAMES[m.stage];

export const matchesOf = (code: string) =>
  matches.filter((m) => m.home === code || m.away === code);

export const finalMatch = matches.find((m) => m.stage === "FINAL")!;
export const thirdPlaceMatch = matches.find((m) => m.stage === "3RD")!;
export const champion = team(winner(finalMatch)!);

/** How far a team got, in words. */
export function finish(code: string) {
  if (code === champion.code) return "Champions";
  const last = matchesOf(code).at(-1)!;
  if (last.stage === "FINAL") return "Runners-up";
  if (last.stage === "3RD") return winner(last) === code ? "Third place" : "Fourth place";
  return last.stage === "GROUP"
    ? "Out in the group stage"
    : `Out in the ${last.stage === "QF" ? "quarter-finals" : STAGE_NAMES[last.stage].toLowerCase()}`;
}

export const reachedKnockouts = (code: string) =>
  matches.some((m) => m.stage === "R32" && (m.home === code || m.away === code));

// ------------------------------------------------------------------ bracket

const ROUND_ORDER: Stage[] = ["R32", "R16", "QF", "SF", "FINAL"];

/**
 * Knockout rounds from the round of 32 to the final. Each round is ordered so that games
 * 2n and 2n+1 feed game n of the next one, found by walking back from the final.
 */
export const bracket = (() => {
  const rounds: { stage: Stage; games: Match[] }[] = [{ stage: "FINAL", games: [finalMatch] }];
  for (const stage of ROUND_ORDER.slice(0, -1).reverse()) {
    const games = rounds[0].games.flatMap((next) =>
      [next.home, next.away].map((code) =>
        matches.find((m) => m.stage === stage && (m.home === code || m.away === code))!,
      ),
    );
    rounds.unshift({ stage, games });
  }
  return rounds;
})();

// ------------------------------------------------------------------ scorers

export type Scorer = { player: string; team: string; goals: number; penalties: number };

export const scorers: Scorer[] = (() => {
  const tally = new Map<string, Scorer>();
  for (const m of matches) {
    for (const g of m.goals) {
      if (g.own) continue;
      const code = g.side === 0 ? m.home : m.away;
      const key = `${code}|${g.player}`;
      const row = tally.get(key) ?? { player: g.player, team: code, goals: 0, penalties: 0 };
      row.goals += 1;
      row.penalties += g.penalty ? 1 : 0;
      tally.set(key, row);
    }
  }
  return [...tally.values()].sort(
    (a, b) => b.goals - a.goals || a.penalties - b.penalties || (a.player < b.player ? -1 : 1),
  );
})();

export const totals = {
  matches: matches.length,
  goals: matches.reduce((n, m) => n + m.goals.length, 0),
  attendance: matches.reduce((n, m) => n + m.attendance, 0),
};

/** Loaded on demand: 1,248 players are only needed for squads and line-ups. */
export const loadSquads = async () =>
  (await import("@/data/squads.json")).default as unknown as Record<string, Player[]>;

// -------------------------------------------------------------- match clock

export const parseMinute = (minute: string): [base: number, added: number] => {
  const [base, added = 0] = minute.split("+").map(Number);
  return [base, added];
};

/** What the match clock needs to know: works for 2026 matches and for the old finals. */
export type Playable = { goals: Goal[]; et?: unknown };

/**
 * Every minute of a match as a label, with stoppage time as long as the last thing that
 * happened in it. The replay slider walks over this list, so 45+2 really sits between
 * 45 and 46.
 */
export function matchMinutes(m: Playable, events: string[] = []): string[] {
  const happened = [...m.goals.map((g) => g.minute), ...events].map(parseMinute);
  const minutes = ["0"];
  for (let i = 1; i <= (m.et ? 120 : 90); i++) {
    minutes.push(String(i));
    if (i === 45 || i === 90 || i === 105 || i === 120) {
      const added = Math.max(0, ...happened.map(([base, extra]) => (base === i ? extra : 0)));
      for (let e = 1; e <= added; e++) minutes.push(`${i}+${e}`);
    }
  }
  return minutes;
}

export const scoreAfter = (goals: Goal[]): Pair => [
  goals.filter((g) => g.side === 0).length,
  goals.filter((g) => g.side === 1).length,
];

// --------------------------------------------------------------- formatting
// Written by hand so the server and every browser print the same text.

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

export function formatDay(date: string, weekday: "long" | "short" | "none" = "none") {
  const [y, mo, d] = date.split("-").map(Number);
  const text = `${d} ${MONTHS[mo - 1]}`;
  if (weekday === "none") return text;
  const name = DAYS[new Date(Date.UTC(y, mo - 1, d)).getUTCDay()];
  return `${weekday === "long" ? name : name.slice(0, 3)} ${text}`;
}

export const formatNumber = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");
