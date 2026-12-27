// Turns the raw files in data/source into the JSON files the app imports.
// Run it with `npm run data`. It refuses to write anything if a check fails.
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("..", import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(`data/source/${name}`, root), "utf8"));

const problems = [];
const check = (ok, message) => {
  if (!ok) problems.push(message);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const rawMatches = read("matches.json").matches;
const rawTeams = read("teams.json");
const rawSquads = read("squads.json");
const rawVenues = read("stadiums.json").stadiums;
const attendance = read("attendance.json");
const finalTables = read("final-tables.json");
const nations = read("nations.json");
const corrections = read("corrections.json");
const awards = read("awards.json");
const rawLineups = read("lineups.json");
const rawFinals = read("finals.json");

const plain = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const slugify = (text) =>
  plain(text)
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// ---------------------------------------------------------------- venues

function degrees(text) {
  const [, d, m = 0, s = 0, side] = text.match(/^([\d.]+)°(?:([\d.]+)')?(?:([\d.]+)")?([NSEW])$/);
  const value = Number(d) + Number(m) / 60 + Number(s) / 3600;
  return Number((side === "S" || side === "W" ? -value : value).toFixed(3));
}

const venues = rawVenues.map((v) => {
  const [lat, lng] = v.coords.split(" ").map(degrees);
  const [, metro, town] = v.city.match(/^(.*?)(?: \((.*)\))?$/);
  return {
    id: slugify(v.name),
    name: v.name,
    city: town ?? metro,
    metro: metro.split("/")[0],
    country: { ca: "Canada", us: "USA", mx: "Mexico" }[v.cc],
    lat,
    lng,
  };
});
const venueOf = new Map(rawVenues.map((v, i) => [v.city, venues[i]]));

// ----------------------------------------------------------- teams, squads

const teams = rawTeams.map((t) => ({
  code: t.fifa_code,
  name: t.name,
  group: t.group,
  confederation: t.confed,
  ...nations[t.fifa_code],
}));
const codeOf = new Map(teams.map((t) => [t.name, t.code]));

const teamName = (code) => teams.find((t) => t.code === code).name;
const usedPlayers = new Set();
const squads = Object.fromEntries(
  rawSquads
    .toSorted((a, b) => a.fifa_code.localeCompare(b.fifa_code))
    .map((s) => [
      s.fifa_code,
      s.players.map((p) => {
        const fix = corrections.squads.find(
          (c) => c.team === s.fifa_code && c.number === p.number && c.from === p.name,
        );
        if (fix) usedPlayers.add(fix);
        const player = {
          n: p.number,
          pos: p.pos,
          name: p.name,
          club: p.club.name,
          born: p.date_of_birth,
          ...fix?.to,
        };
        const short = rawLineups.shortNames[teamName(s.fifa_code)]?.[p.number];
        return short && short !== player.name ? { ...player, short } : player;
      }),
    ]),
);
const inSquad = (code, name) => squads[code]?.some((p) => p.name === name);

// --------------------------------------------------------------- matches

const STAGES = {
  "Round of 32": "R32",
  "Round of 16": "R16",
  "Quarter-final": "QF",
  "Semi-final": "SF",
  "Match for third place": "3RD",
  Final: "FINAL",
};

/** "45+2" -> [45, 2] */
const clock = (minute) => {
  const [base, added = 0] = String(minute).split("+").map(Number);
  return [base, added];
};
const byClock = (a, b) => {
  const [ab, aa] = clock(a.minute);
  const [bb, ba] = clock(b.minute);
  return ab - bb || aa - ba;
};

const usedNames = new Set();
const usedMinutes = new Set();

function goalsOf(raw, key) {
  const read = (list, side) =>
    (list ?? []).map((g) => {
      const fix = corrections.minutes.find(
        (c) => c.match === key && c.scorer === g.name && c.from === String(g.minute),
      );
      if (fix) usedMinutes.add(fix);
      if (corrections.names[g.name]) usedNames.add(g.name);
      return {
        side,
        player: corrections.names[g.name] ?? g.name,
        minute: fix ? fix.to : String(g.minute),
        ...(g.penalty && { penalty: true }),
        ...(g.owngoal && { own: true }),
      };
    });
  return [...read(raw.goals1, 0), ...read(raw.goals2, 1)].sort(byClock);
}

const count = (goals, keep) =>
  [0, 1].map((s) => goals.filter((g) => g.side === s && keep(g)).length);

const matches = rawMatches.map((raw) => {
  const key = `${raw.team1}|${raw.team2}`;
  const label = `${raw.team1} v ${raw.team2}`;
  const [home, away] = [codeOf.get(raw.team1), codeOf.get(raw.team2)];
  const venue = venueOf.get(raw.ground);
  const goals = goalsOf(raw, key);
  const halfTimeFix = corrections.halfTime.find((c) => c.match === key);
  if (halfTimeFix) check(same(raw.score.ht, halfTimeFix.from), `${label}: half-time fix is stale`);

  const ht = halfTimeFix?.to ?? raw.score.ht;
  const { ft, et, p } = raw.score;

  check(home && away, `${label}: unknown team`);
  check(venue, `${label}: unknown ground ${raw.ground}`);
  check(attendance[key] > 0, `${label}: no attendance`);
  check(
    same(
      count(goals, (g) => clock(g.minute)[0] <= 45),
      ht,
    ),
    `${label}: goals do not add up to half-time`,
  );
  check(
    same(
      count(goals, (g) => clock(g.minute)[0] <= 90),
      ft,
    ),
    `${label}: goals do not add up to 90 minutes`,
  );
  check(
    same(
      count(goals, () => true),
      et ?? ft,
    ),
    `${label}: goals do not add up to the final score`,
  );
  check(
    goals.every((g) => clock(g.minute)[0] <= (et ? 120 : 90)),
    `${label}: goal after the whistle`,
  );
  for (const g of goals) {
    const code = (g.side === 0) !== Boolean(g.own) ? home : away;
    check(inSquad(code, g.player), `${label}: ${g.player} is not in the ${code} squad`);
  }

  const [, time, sign, hours] = raw.time.match(/^(\d\d:\d\d) UTC([+-])(\d+)$/);
  const offset = `${sign}${hours.padStart(2, "0")}:00`;

  return {
    id: `${slugify(raw.team1)}-vs-${slugify(raw.team2)}`,
    ...(raw.num && { num: raw.num }),
    stage: STAGES[raw.round] ?? "GROUP",
    ...(raw.group && { group: raw.group.replace("Group ", "") }),
    date: raw.date,
    time,
    utc: new Date(`${raw.date}T${time}:00${offset}`).toISOString().replace(".000", ""),
    offset: `UTC${sign === "-" ? "−" : "+"}${hours}`,
    venue: venue?.id,
    attendance: attendance[key],
    home,
    away,
    ht,
    ft,
    ...(et && { et }),
    ...(p && { pens: p }),
    goals,
  };
});
matches.sort((a, b) => a.utc.localeCompare(b.utc) || a.id.localeCompare(b.id));

// --------------------------------------------------------------- line-ups

const at = (minute) => {
  const [base, added] = clock(minute);
  return base + added / 100;
};

/** Checks shared by the 2026 line-ups and those of the old finals. */
function checkSide(side, label) {
  const everyone = [...side.xi, ...side.subs];
  check(side.manager, `${label}: no manager`);
  check(/^#[0-9a-f]{6}$/.test(side.kit?.shirt), `${label}: no shirt colour`);
  check(/^#[0-9a-f]{6}$/.test(side.kit?.trim), `${label}: no second shirt colour`);
  check(side.xi.length === 11, `${label}: ${side.xi.length} starters`);
  check(side.xi.filter((p) => p.captain).length === 1, `${label}: needs one captain`);
  check(side.xi.filter((p) => p.pos === "GK").length === 1, `${label}: needs one goalkeeper`);
  check(
    new Set(everyone.map((p) => p.n ?? p.name)).size === everyone.length,
    `${label}: someone is listed twice`,
  );
  check(
    side.subs.every((p) => p.on),
    `${label}: a substitute has no minute`,
  );
  const minutes = (key) => everyone.flatMap((p) => p[key] ?? []).sort();
  check(same(minutes("on"), minutes("off")), `${label}: substitutions do not pair up`);
}

/** The scorer has to have been on the pitch at that minute. */
function checkScorers(goals, sides, label) {
  for (const g of goals) {
    const side = sides[g.own ? 1 - g.side : g.side];
    const p = [...side.xi, ...side.subs].find((p) => p.name === g.player);
    check(p, `${label}: ${g.player} scored without playing`);
    if (!p) continue;
    const minute = at(g.minute);
    check(
      minute >= at(p.on ?? 0) && minute <= at(p.off ?? p.red ?? 200),
      `${label}: ${g.player} was not on the pitch at ${g.minute}'`,
    );
  }
}

const lineups = {};
for (const raw of rawMatches) {
  const key = `${raw.team1}|${raw.team2}`;
  const m = matches.find(
    (m) => m.home === codeOf.get(raw.team1) && m.away === codeOf.get(raw.team2),
  );
  const sides = rawLineups.matches[key]?.map((side, i) => {
    const code = [m.home, m.away][i];
    const named = (p) => {
      const known = squads[code].find((x) => x.n === p.n);
      const words = plain(known?.name ?? "").split(/[ -]/);
      check(
        plain(p.name)
          .split(/[ -]/)
          .some((w) => words.includes(w)),
        `${key}: ${code} ${p.n} is ${known?.name} in the squad, ${p.name} in the line-up`,
      );
      return { ...p, name: known?.name };
    };
    return { ...side, xi: side.xi.map(named), subs: side.subs.map(named) };
  });
  check(sides, `${key}: no line-ups`);
  if (!sides) continue;
  sides.forEach((side, i) => checkSide(side, `${key} (${[m.home, m.away][i]})`));
  checkScorers(m.goals, sides, key);
  // Names are in squads.json already.
  const nameless = ({ name: _, ...p }) => p;
  lineups[m.id] = sides.map((s) => ({
    ...s,
    xi: s.xi.map(nameless),
    subs: s.subs.map(nameless),
  }));
}

// ---------------------------------------------------- finals, 1930 to 2026

const { nations: historic, editions: finals } = rawFinals;
const nationOf = Object.fromEntries([
  ...teams.map((t) => [t.code, { name: t.name, flag: t.flag }]),
  ...Object.entries(historic),
]);
for (const f of finals) {
  const label = `Final ${f.year}`;
  const last = f.extraTime ? 120 : 90;
  check(nationOf[f.home] && nationOf[f.away], `${label}: unknown nation`);
  check(f.date.startsWith(`${f.year}-`) && f.attendance > 0, `${label}: date or attendance`);
  check(
    same(
      count(f.goals, () => true),
      f.score,
    ),
    `${label}: goals do not add up to the score`,
  );
  check(same(f.goals, f.goals.toSorted(byClock)), `${label}: goals are out of order`);
  check(
    f.goals.every((g) => clock(g.minute)[0] <= last),
    `${label}: goal after the whistle`,
  );
  const [h, a] = count(f.goals, (g) => clock(g.minute)[0] <= 90);
  check(Boolean(f.extraTime) === (h === a), `${label}: extra time does not fit the score`);
  check(Boolean(f.pens) === (f.score[0] === f.score[1]), `${label}: shoot-out does not fit`);
  if (f.pens) {
    check(
      same(
        count(f.shootout, (k) => k.scored),
        f.pens,
      ),
      `${label}: kicks do not add up`,
    );
    checkScorers(
      f.shootout.map((k) => ({ side: k.side, player: k.player, minute: "120+9" })),
      f.lineups,
      label,
    );
  }
  f.lineups.forEach((side, i) => checkSide(side, `${label} (${[f.home, f.away][i]})`));
  checkScorers(f.goals, f.lineups, label);
}
const years = finals.map((f) => f.year);
check(
  same(
    years,
    Array.from({ length: 25 }, (_, i) => 1930 + i * 4).filter((y) => y !== 1942 && y !== 1946),
  ),
  "an edition is missing",
);

// Group games carry the calendar day in the source, so work out rounds 1-3 per team.
const played = new Map();
for (const m of matches.filter((m) => m.stage === "GROUP")) {
  const rounds = [m.home, m.away].map((code) => (played.get(code) ?? 0) + 1);
  check(rounds[0] === rounds[1], `${m.id}: teams disagree on the round`);
  m.round = rounds[0];
  played.set(m.home, rounds[0]).set(m.away, rounds[1]);
}

// ---------------------------------------------------- whole-tournament checks

const result = (m) => m.et ?? m.ft;

/** Points, then head-to-head between level teams, then overall goals (2026 rules). */
function table(codes, games) {
  const rows = codes.map((code) => {
    const row = { code, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 };
    for (const m of games.filter((m) => m.home === code || m.away === code)) {
      const [f, a] = m.home === code ? result(m) : result(m).toReversed();
      row.gf += f;
      row.ga += a;
      row[f > a ? "won" : f === a ? "drawn" : "lost"] += 1;
    }
    row.points = row.won * 3 + row.drawn;
    return row;
  });
  const order = (a, b) => b.points - a.points || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf;
  return { rows, order };
}

const tables = {};
for (const [letter, expected] of Object.entries(finalTables)) {
  const codes = teams.filter((t) => t.group === letter).map((t) => t.code);
  const games = matches.filter((m) => m.group === letter);
  const { rows, order } = table(codes, games);
  const sorted = rows.toSorted((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    const level = rows.filter((r) => r.points === a.points).map((r) => r.code);
    const mini = table(
      level,
      games.filter((m) => level.includes(m.home) && level.includes(m.away)),
    );
    const of = (code) => mini.rows.find((r) => r.code === code);
    return mini.order(of(a.code), of(b.code)) || order(a, b);
  });
  tables[letter] = sorted;
  check(games.length === 6, `Group ${letter}: ${games.length} games`);
  check(
    same(
      sorted.map((r) => [r.code, r.points, r.gf, r.ga]),
      expected.map((r) => [codeOf.get(r.team), r.points, r.gf, r.ga]),
    ),
    `Group ${letter}: table differs from the official one: ${JSON.stringify(sorted)}`,
  );
}

// Everyone in a knockout round has to have won the round before.
const ROUNDS = ["R32", "R16", "QF", "SF", "FINAL"];
const winner = (m) => {
  const [h, a] = m.pens ?? result(m);
  return h > a ? m.home : m.away;
};
ROUNDS.forEach((stage, i) => {
  const games = matches.filter((m) => m.stage === stage);
  check(games.length === 16 >> i, `${stage}: ${games.length} games`);
  if (i === 0) return;
  const through = matches.filter((m) => m.stage === ROUNDS[i - 1]).map(winner);
  for (const m of games) {
    check(through.includes(m.home) && through.includes(m.away), `${m.id}: team did not qualify`);
  }
});

// The 2026 final is in both files.
{
  const m = matches.find((m) => m.stage === "FINAL");
  const f = finals.at(-1);
  check(
    same(
      [m.home, m.away, result(m), m.goals, m.attendance],
      [f.home, f.away, f.score, f.goals, f.attendance],
    ),
    "the two versions of the 2026 final differ",
  );
}
const champions = finals.map((f) => {
  const [h, a] = f.pens ?? f.score;
  const code = h > a ? f.home : f.away;
  return { year: f.year, ...nationOf[code] };
});

const goalCount = matches.reduce((n, m) => n + m.goals.length, 0);
const crowd = matches.reduce((n, m) => n + m.attendance, 0);
check(matches.length === 104, `${matches.length} matches`);
check(new Set(matches.map((m) => m.id)).size === 104, "match ids are not unique");
check(teams.length === 48 && venues.length === 16, "wrong number of teams or venues");
check(
  teams.every((t) => t.flag && squads[t.code]?.length === 26),
  "a team lacks a flag or a full squad",
);
check(goalCount === 308, `${goalCount} goals, expected 308`);
check(crowd === 6810966, `attendance ${crowd}, expected 6810966`);
check(
  awards.every((a) => inSquad(a.team, a.player)),
  "an award winner is not in the squad",
);
check(usedMinutes.size === corrections.minutes.length, "a minute correction no longer applies");
check(usedPlayers.size === corrections.squads.length, "a squad correction no longer applies");
check(
  usedNames.size === Object.keys(corrections.names).length,
  "a name correction no longer applies",
);

if (problems.length) {
  console.error(`${problems.length} problem(s), nothing written:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}

const write = (name, data) =>
  writeFileSync(new URL(`src/data/${name}`, root), `${JSON.stringify(data)}\n`);
write("tournament.json", { teams, venues, matches, tables, awards, champions });
write("squads.json", squads);
write("lineups.json", lineups);
write("finals.json", { nations: nationOf, editions: finals });
console.log(
  `${matches.length} matches, ${goalCount} goals, ${crowd} spectators, ${finals.length} finals: all checks passed.`,
);
