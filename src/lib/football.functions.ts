import { createServerFn } from "@tanstack/react-start";

const BASE = "https://api.football-data.org/v4";

async function fd(path: string): Promise<any> {
  const key = process.env.FOOTBALL_DATA_API_KEY;
  if (!key) throw new Error("Missing FOOTBALL_DATA_API_KEY");
  const res = await fetch(`${BASE}${path}`, {
    headers: { "X-Auth-Token": key },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`football-data ${res.status}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

export type MatchSummary = {
  id: number;
  utcDate: string;
  status: string;
  matchday: number | null;
  stage: string | null;
  group: string | null;
  competition: { code: string; name: string; emblem?: string };
  homeTeam: { id: number | null; name: string; tla: string | null; crest: string | null };
  awayTeam: { id: number | null; name: string; tla: string | null; crest: string | null };
  score: {
    winner: string | null;
    fullTime: { home: number | null; away: number | null };
    halfTime: { home: number | null; away: number | null };
  };
  minute?: number | null;
};

function mapMatch(m: any): MatchSummary {
  return {
    id: m.id,
    utcDate: m.utcDate,
    status: m.status,
    matchday: m.matchday ?? null,
    stage: m.stage ?? null,
    group: m.group ?? null,
    competition: {
      code: m.competition?.code ?? "WC",
      name: m.competition?.name ?? "FIFA World Cup",
      emblem: m.competition?.emblem,
    },
    homeTeam: {
      id: m.homeTeam?.id ?? null,
      name: m.homeTeam?.name ?? "TBD",
      tla: m.homeTeam?.tla ?? null,
      crest: m.homeTeam?.crest ?? null,
    },
    awayTeam: {
      id: m.awayTeam?.id ?? null,
      name: m.awayTeam?.name ?? "TBD",
      tla: m.awayTeam?.tla ?? null,
      crest: m.awayTeam?.crest ?? null,
    },
    score: m.score,
    minute: m.minute ?? null,
  };
}

/**
 * World Cup matches. Free tier exposes the latest available WC edition.
 * Falls back to recent top-tier matches if WC has nothing scheduled.
 */
export const getWorldCupMatches = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const data = await fd(`/competitions/WC/matches`);
    const matches: MatchSummary[] = (data.matches ?? []).map(mapMatch);
    if (matches.length > 0) return { source: "WC" as const, matches };
  } catch (e) {
    console.error("WC fetch failed", e);
  }
  // Fallback — broad recent matches (free tier permitted competitions)
  try {
    const data = await fd(`/matches`);
    const matches: MatchSummary[] = (data.matches ?? []).map(mapMatch);
    return { source: "recent" as const, matches };
  } catch (e) {
    console.error("Fallback matches failed", e);
    return { source: "empty" as const, matches: [] as MatchSummary[] };
  }
});

export const getMatch = createServerFn({ method: "GET" })
  .inputValidator((d: { id: number }) => ({ id: Number(d.id) }))
  .handler(async ({ data }) => {
    const res = await fd(`/matches/${data.id}`);
    return mapMatch(res);
  });

export const getWorldCupTeams = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const data = await fd(`/competitions/WC/teams`);
    return (data.teams ?? []) as Array<{
      id: number;
      name: string;
      tla: string;
      crest: string;
      area: { name: string; code: string; flag: string | null };
    }>;
  } catch (e) {
    console.error("teams fetch failed", e);
    return [];
  }
});

export const getWorldCupScorers = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const data = await fd(`/competitions/WC/scorers`);
    return (data.scorers ?? []) as Array<{
      player: { id: number; name: string; nationality: string };
      team: { id: number; name: string; crest: string };
      goals: number;
      assists: number | null;
      playedMatches: number;
    }>;
  } catch {
    return [];
  }
});
