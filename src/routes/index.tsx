import { createFileRoute, Link } from "@tanstack/react-router";
import { Flag, FlagImage } from "@/components/flag";
import { MatchCard } from "@/components/match-card";
import { SectionHeader } from "@/components/section-header";
import {
  awards,
  bracket,
  champion,
  champions,
  finalMatch,
  finalScore,
  finish,
  formatNumber,
  matches,
  scorers,
  stageName,
  team,
  teamsByName,
  thirdPlaceMatch,
  totals,
  venue,
  type Match,
} from "@/lib/worldcup";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sports Heaven — Welcome to Football's Digital Heaven" },
      {
        name: "description",
        content:
          "The 2026 World Cup, kept match by match: 104 results, 308 goals, 48 squads, the full bracket and a 3D globe to explore them.",
      },
    ],
  }),
  component: Home,
});

const roundGames = (stage: Match["stage"]) => bracket.find((r) => r.stage === stage)!.games;
const lastEight = [finalMatch, thirdPlaceMatch, ...roundGames("SF"), ...roundGames("QF")];
const knockouts = matches.filter((m) => m.stage !== "GROUP").reverse();
const shootOuts = matches.filter((m) => m.pens);

const viewAll = "eyebrow shrink-0 text-primary hover:text-cup-red";

function Home() {
  return (
    <div>
      <Hero />
      <Marquee />
      <section className="mx-auto max-w-[1400px] px-6 py-16">
        <SectionHeader
          eyebrow="The end of the road"
          title="The last eight."
          kicker="Final first, then back to the quarter-finals. Open a match to replay it goal by goal."
          action={
            <Link to="/matches" className={viewAll}>
              View all →
            </Link>
          }
        />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {lastEight.map((m) => (
            <MatchCard key={m.id} m={m} />
          ))}
        </div>
      </section>
      <CountriesSection />
      <ScorersSection />
      <AwardsSection />
      <section className="mx-auto max-w-[1400px] px-6 py-16">
        <SectionHeader
          eyebrow="Eleven metres"
          title="Down to penalties."
          kicker="Four ties were still level after 120 minutes."
        />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {shootOuts.map((m) => (
            <MatchCard key={m.id} m={m} />
          ))}
        </div>
      </section>
      <HistorySection />
      <CTASection />
    </div>
  );
}

function Hero() {
  const [home, away] = finalScore(finalMatch);
  return (
    <section className="relative overflow-hidden border-b border-ink/10">
      <div className="absolute inset-0 -z-10">
        <div className="absolute -top-40 -right-20 h-[600px] w-[600px] rounded-full bg-cup-red/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-[500px] w-[500px] rounded-full bg-cup-gold/15 blur-3xl" />
      </div>
      <div className="mx-auto grid max-w-[1400px] gap-10 px-6 pt-16 pb-24 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:pt-24 lg:pb-32">
        <div>
          <div className="flex items-center gap-3">
            <span className="eyebrow whitespace-nowrap text-cup-red">World Cup · 2026</span>
            <span className="hidden h-px w-12 bg-ink/30 sm:block" />
            <span className="eyebrow whitespace-nowrap text-ink/60">USA · CAN · MEX</span>
          </div>
          <h1 className="mt-8 display-xxl text-primary">
            Welcome to
            <br />
            Football's
            <br />
            <span className="text-cup-red">Digital Heaven.</span>
          </h1>
          <p className="mt-8 max-w-xl text-base text-muted-foreground sm:text-lg">
            The whistle has gone, the matches stay. Replay any of the 104 games goal by goal, follow
            a team through the bracket, or spin the globe and open its squad.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/matches"
              className="bg-primary px-6 py-4 text-xs font-bold uppercase tracking-widest text-primary-foreground transition-transform hover:scale-[1.02]"
            >
              Explore Matches →
            </Link>
            <Link
              to="/explorer"
              className="border-2 border-primary px-6 py-4 text-xs font-bold uppercase tracking-widest text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              World Explorer
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-px bg-ink/15 text-primary">
          <Stat label="Goals scored" value={String(totals.goals)} accent="cup-red" />
          <Stat label="Matches played" value={String(totals.matches)} />
          <Stat label="Host nations" value="3" />
          <Stat label="Teams in 2026" value="48" accent="cup-gold" />
          <Link
            to="/matches/$matchId"
            params={{ matchId: finalMatch.id }}
            className="group col-span-2 bg-background p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="eyebrow text-ink/60">Champions</div>
              <span className="eyebrow text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                Replay →
              </span>
            </div>
            <div className="mt-2 flex items-center gap-4">
              <Flag code={champion.code} className="w-12" />
              <span className="display-lg text-primary">{champion.name}</span>
            </div>
            <div className="mt-3 font-mono text-xs text-muted-foreground">
              {team(finalMatch.home).name} {home}–{away} {team(finalMatch.away).name} after extra
              time · {venue(finalMatch.venue).name}
            </div>
          </Link>
          <div className="col-span-2 bg-background p-6">
            <div className="eyebrow text-ink/60">Through the turnstiles</div>
            <div className="mt-2 font-mono text-xs text-muted-foreground">
              {formatNumber(totals.attendance)} spectators,{" "}
              {formatNumber(Math.round(totals.attendance / totals.matches))} per match
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: "cup-red" | "cup-gold";
}) {
  return (
    <div className="bg-background p-6">
      <div
        className={`eyebrow ${accent === "cup-red" ? "text-cup-red" : accent === "cup-gold" ? "text-cup-gold" : "text-ink/60"}`}
      >
        {label}
      </div>
      <div className="mt-2 display-lg text-primary">{value}</div>
    </div>
  );
}

function Marquee() {
  return (
    <div className="overflow-hidden border-y border-ink/10 bg-primary py-4 text-primary-foreground">
      <div className="flex w-max marquee whitespace-nowrap">
        {[0, 1].map((copy) => (
          <div key={copy} aria-hidden={copy === 1} className="flex gap-12 pr-12">
            {knockouts.map((m) => {
              const [home, away] = finalScore(m);
              return (
                <div
                  key={m.id}
                  className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest"
                >
                  <span className="text-cup-gold">★</span>
                  <span>{m.home}</span>
                  <span className="text-cup-gold">
                    {home}–{away}
                  </span>
                  <span>{m.away}</span>
                  <span className="opacity-50">·</span>
                  <span className="opacity-70">{stageName(m.stage)}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function CountriesSection() {
  return (
    <section className="border-y border-ink/10 bg-secondary py-16">
      <div className="mx-auto max-w-[1400px] px-6">
        <SectionHeader
          eyebrow="The nations"
          title="48 nations. 1 trophy."
          kicker="Pick a flag to see the squad, the results and every stadium the team played in."
          action={
            <Link to="/explorer" className={viewAll}>
              View all →
            </Link>
          }
        />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
          {teamsByName.map((t) => (
            <Link
              key={t.code}
              to="/explorer"
              search={{ team: t.code }}
              title={`${t.name}: ${finish(t.code)}`}
              className="flex flex-col items-center gap-3 border border-ink/10 bg-background p-4 transition-all hover:-translate-y-0.5 hover:border-primary"
            >
              <Flag code={t.code} className="w-12" label />
              <span className="text-center font-display text-sm uppercase tracking-tight text-primary">
                {t.code}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function ScorersSection() {
  return (
    <section className="mx-auto max-w-[1400px] px-6 py-16">
      <SectionHeader
        eyebrow="Golden boot"
        title="Top scorers."
        kicker="Own goals and shoot-out penalties do not count."
      />
      <ol className="divide-y divide-ink/10 border-y border-ink/15">
        {scorers.slice(0, 10).map((s) => (
          <li key={s.team + s.player}>
            <Link
              to="/explorer"
              search={{ team: s.team }}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)_3rem] items-center gap-4 py-4 transition-colors hover:bg-secondary sm:grid-cols-[3rem_minmax(0,2fr)_minmax(0,1.2fr)_4rem]"
            >
              <span className="font-display text-2xl text-ink/30">
                {String(scorers.findIndex((x) => x.goals === s.goals) + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <div className="truncate font-display text-xl uppercase tracking-tight text-primary">
                  {s.player}
                </div>
                <div className="eyebrow text-ink/60">
                  {s.penalties ? `${s.penalties} from the spot` : "No penalties"}
                </div>
              </div>
              <div className="hidden min-w-0 items-center gap-3 sm:flex">
                <Flag code={s.team} className="w-7" />
                <span className="truncate text-sm">{team(s.team).name}</span>
              </div>
              <div className="text-right">
                <span className="font-display text-3xl text-cup-red">{s.goals}</span>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function AwardsSection() {
  return (
    <section className="mx-auto max-w-[1400px] px-6 pb-16">
      <div className="grid gap-px border border-ink/15 bg-ink/15 sm:grid-cols-2 lg:grid-cols-4">
        {awards.slice(0, 4).map((a) => (
          <div key={a.award} className="bg-background p-6">
            <div className="eyebrow text-cup-gold">{a.award}</div>
            <div className="mt-3 font-display text-2xl uppercase tracking-tight text-primary">
              {a.player}
            </div>
            <div className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
              <Flag code={a.team} className="w-6" />
              {a.note}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function HistorySection() {
  return (
    <section className="border-y border-ink/10 bg-primary py-16 text-primary-foreground">
      <div className="mx-auto max-w-[1400px] px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end sm:gap-6">
          <div>
            <div className="eyebrow text-cup-gold">1930 to 2026</div>
            <h2 className="mt-3 display-xl">Every final.</h2>
            <p className="mt-2 max-w-2xl text-sm text-primary-foreground/70">
              From Montevideo to New Jersey: replay the goals, both line-ups and the shoot-outs of
              any edition.
            </p>
          </div>
          <Link
            to="/finals"
            className="eyebrow shrink-0 text-cup-gold hover:text-primary-foreground"
          >
            Open the history →
          </Link>
        </div>
        <ol className="mt-8 grid grid-cols-4 gap-px bg-primary-foreground/15 sm:grid-cols-6 lg:grid-cols-12">
          {champions.map(({ year, name, flag }) => (
            <li key={year}>
              <Link
                to="/finals"
                search={{ year }}
                title={`${year}: ${name}`}
                className="group flex h-full flex-col items-center gap-3 bg-primary py-4 transition-colors hover:bg-primary-foreground hover:text-primary"
              >
                <FlagImage flag={flag} name={name} label className="w-10" />
                <span className="font-display text-lg">{year}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link
              to="/finals"
              className="grid h-full place-items-center bg-cup-gold py-4 font-display text-lg text-primary transition-colors hover:bg-primary-foreground"
            >
              All →
            </Link>
          </li>
        </ol>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="mx-auto max-w-[1400px] px-6 py-24">
      <div className="grid gap-px bg-ink/15 md:grid-cols-3">
        <div className="bg-background p-10">
          <div className="eyebrow text-cup-red">Replay</div>
          <h3 className="mt-3 display-lg text-primary">Match Center</h3>
          <p className="mt-3 text-sm text-muted-foreground">
            Filter the 104 matches by round or team, then drag the clock to watch the score change.
          </p>
          <Link to="/matches" className="eyebrow mt-6 inline-block text-primary hover:text-cup-red">
            Open Center →
          </Link>
        </div>
        <div className="bg-background p-10">
          <div className="eyebrow text-cup-gold">3D</div>
          <h3 className="mt-3 display-lg text-primary">World Explorer</h3>
          <p className="mt-3 text-sm text-muted-foreground">
            Spin the globe. Pick a country. See its squad and its route between stadiums.
          </p>
          <Link
            to="/explorer"
            className="eyebrow mt-6 inline-block text-primary hover:text-cup-red"
          >
            Spin globe →
          </Link>
        </div>
        <div className="bg-primary p-10 text-primary-foreground">
          <div className="eyebrow text-cup-gold">Groups to final</div>
          <h3 className="mt-3 display-lg">The Bracket</h3>
          <p className="mt-3 text-sm text-primary-foreground/70">
            Twelve tables and a tree of 31 knockout ties, from the round of 32 up to the champions.
          </p>
          <Link
            to="/bracket"
            className="eyebrow mt-6 inline-block text-cup-gold hover:text-primary-foreground"
          >
            Follow a team →
          </Link>
        </div>
      </div>
    </section>
  );
}
