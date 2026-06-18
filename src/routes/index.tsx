import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import {
  getWorldCupMatches,
  getWorldCupScorers,
  getWorldCupTeams,
  type MatchSummary,
} from "@/lib/football.functions";

const matchesQO = queryOptions({
  queryKey: ["wc", "matches"],
  queryFn: () => getWorldCupMatches(),
  staleTime: 60_000,
});
const scorersQO = queryOptions({
  queryKey: ["wc", "scorers"],
  queryFn: () => getWorldCupScorers(),
  staleTime: 5 * 60_000,
});
const teamsQO = queryOptions({
  queryKey: ["wc", "teams"],
  queryFn: () => getWorldCupTeams(),
  staleTime: 10 * 60_000,
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sports Heaven — Welcome to Football's Digital Heaven" },
      { name: "description", content: "Live matches, story timelines and the World Cup 2026 explorer." },
    ],
  }),
  loader: ({ context }) => {
    context.queryClient.ensureQueryData(matchesQO);
    context.queryClient.prefetchQuery(scorersQO);
    context.queryClient.prefetchQuery(teamsQO);
  },
  component: Home,
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-2xl p-12 text-center">
      <div className="eyebrow text-cup-red">Error</div>
      <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
    </div>
  ),
});

function Home() {
  const { data } = useSuspenseQuery(matchesQO);
  const matches = data.matches;
  const live = matches.filter((m) => m.status === "IN_PLAY" || m.status === "PAUSED");
  const upcoming = matches
    .filter((m) => m.status === "SCHEDULED" || m.status === "TIMED")
    .slice(0, 6);
  const finished = matches.filter((m) => m.status === "FINISHED").slice(-4).reverse();

  return (
    <div>
      <Hero liveCount={live.length} totalCount={matches.length} source={data.source} />
      <Marquee matches={matches.slice(0, 14)} />
      {live.length > 0 && <LiveSection matches={live} />}
      <UpcomingSection matches={upcoming} />
      <CountriesSection />
      <ScorersSection />
      <ResultsSection matches={finished} />
      <CTASection />
    </div>
  );
}

function Hero({ liveCount, totalCount, source }: { liveCount: number; totalCount: number; source: string }) {
  return (
    <section className="relative overflow-hidden border-b border-ink/10">
      <div className="absolute inset-0 -z-10">
        <div className="absolute -top-40 -right-20 h-[600px] w-[600px] rounded-full bg-cup-red/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-[500px] w-[500px] rounded-full bg-cup-gold/15 blur-3xl" />
      </div>
      <div className="mx-auto grid max-w-[1400px] gap-10 px-6 pt-16 pb-24 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:pt-24 lg:pb-32">
        <div>
          <div className="flex items-center gap-3">
            <span className="eyebrow text-cup-red">#FIFAWORLDCUP · 2026</span>
            <span className="h-px w-12 bg-ink/30" />
            <span className="eyebrow text-ink/50">USA · CAN · MEX</span>
          </div>
          <h1 className="mt-8 display-xxl text-primary">
            Welcome to<br />Football's<br />
            <span className="text-cup-red">Digital Heaven.</span>
          </h1>
          <p className="mt-8 max-w-xl text-base text-muted-foreground sm:text-lg">
            Live matches, Netflix-style match stories and a 3D world explorer for the
            greatest tournament on earth. Built for fans who refuse to miss a second.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/matches" className="bg-primary px-6 py-4 text-xs font-bold uppercase tracking-widest text-primary-foreground transition-transform hover:scale-[1.02]">
              Explore Matches →
            </Link>
            <Link to="/explorer" className="border-2 border-primary px-6 py-4 text-xs font-bold uppercase tracking-widest text-primary transition-colors hover:bg-primary hover:text-primary-foreground">
              World Explorer
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-px bg-ink/15 text-primary">
          <Stat label="Live now" value={String(liveCount)} accent="cup-red" />
          <Stat label="Tracked matches" value={String(totalCount)} />
          <Stat label="Host nations" value="3" />
          <Stat label="Teams in 2026" value="48" accent="cup-gold" />
          <div className="col-span-2 bg-background p-6">
            <div className="eyebrow text-ink/50">Data feed</div>
            <div className="mt-2 font-mono text-xs text-muted-foreground">
              football-data.org · {source.toUpperCase()}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: "cup-red" | "cup-gold" }) {
  return (
    <div className="bg-background p-6">
      <div className={`eyebrow ${accent === "cup-red" ? "text-cup-red live-dot" : accent === "cup-gold" ? "text-cup-gold" : "text-ink/50"}`}>
        {label}
      </div>
      <div className="mt-2 display-lg text-primary">{value}</div>
    </div>
  );
}

function Marquee({ matches }: { matches: MatchSummary[] }) {
  if (matches.length === 0) return null;
  const items = [...matches, ...matches];
  return (
    <div className="overflow-hidden border-y border-ink/10 bg-primary py-4 text-primary-foreground">
      <div className="flex w-max gap-12 marquee whitespace-nowrap">
        {items.map((m, i) => (
          <div key={`${m.id}-${i}`} className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest">
            <span className="text-cup-gold">★</span>
            <span>{m.homeTeam.tla ?? m.homeTeam.name}</span>
            <span className="opacity-50">vs</span>
            <span>{m.awayTeam.tla ?? m.awayTeam.name}</span>
            <span className="opacity-50">·</span>
            <span className="opacity-70">{new Date(m.utcDate).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MatchCard({ m, variant = "default" }: { m: MatchSummary; variant?: "default" | "live" | "result" }) {
  const date = new Date(m.utcDate);
  return (
    <Link
      to="/matches/$matchId"
      params={{ matchId: String(m.id) }}
      className="group block border border-ink/10 bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-[6px_6px_0_0_rgb(0_0_0)]"
    >
      <div className="flex items-center justify-between">
        <div className="eyebrow text-ink/50">
          {m.competition.name}{m.stage ? ` · ${m.stage.replaceAll("_", " ")}` : ""}
        </div>
        {variant === "live" ? (
          <span className="eyebrow live-dot text-cup-red">Live {m.minute ? `${m.minute}'` : ""}</span>
        ) : variant === "result" ? (
          <span className="eyebrow text-ink/50">FT</span>
        ) : (
          <span className="eyebrow text-ink/50">
            {date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
          </span>
        )}
      </div>
      <div className="mt-5 space-y-3">
        <Side team={m.homeTeam} score={m.score.fullTime.home} live={variant === "live"} />
        <Side team={m.awayTeam} score={m.score.fullTime.away} live={variant === "live"} />
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-ink/10 pt-3">
        <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          {variant === "default"
            ? date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
            : m.group ?? m.stage?.replaceAll("_", " ") ?? "Match"}
        </span>
        <span className="eyebrow text-primary opacity-0 transition-opacity group-hover:opacity-100">
          Open story →
        </span>
      </div>
    </Link>
  );
}

function Side({ team, score, live }: { team: MatchSummary["homeTeam"]; score: number | null; live: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex min-w-0 items-center gap-3">
        {team.crest ? (
          <img src={team.crest} alt="" className="h-7 w-7 shrink-0 object-contain" loading="lazy" />
        ) : (
          <div className="h-7 w-7 shrink-0 bg-muted" />
        )}
        <span className="truncate font-display text-xl uppercase tracking-tight text-primary">
          {team.name}
        </span>
      </div>
      <span className={`font-display text-3xl ${live ? "text-cup-red" : "text-primary"}`}>
        {score ?? "—"}
      </span>
    </div>
  );
}

function SectionHeader({ eyebrow, title, kicker, to }: { eyebrow: string; title: string; kicker?: string; to?: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-6">
      <div>
        <div className="eyebrow text-cup-red">{eyebrow}</div>
        <h2 className="mt-3 display-xl text-primary">{title}</h2>
        {kicker && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{kicker}</p>}
      </div>
      {to && (
        <Link to={to} className="eyebrow shrink-0 text-primary hover:text-cup-red">
          View all →
        </Link>
      )}
    </div>
  );
}

function LiveSection({ matches }: { matches: MatchSummary[] }) {
  return (
    <section className="mx-auto max-w-[1400px] px-6 py-16">
      <SectionHeader eyebrow="Now playing" title="Live on the pitch." to="/matches" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {matches.map((m) => <MatchCard key={m.id} m={m} variant="live" />)}
      </div>
    </section>
  );
}

function UpcomingSection({ matches }: { matches: MatchSummary[] }) {
  return (
    <section className="mx-auto max-w-[1400px] px-6 py-16">
      <SectionHeader
        eyebrow="The schedule"
        title="What's next."
        kicker="Every World Cup fixture in one place — sorted, scored, and ready for kick-off."
        to="/matches"
      />
      {matches.length === 0 ? (
        <EmptyState text="No upcoming fixtures available from the data feed right now." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {matches.map((m) => <MatchCard key={m.id} m={m} />)}
        </div>
      )}
    </section>
  );
}

function ResultsSection({ matches }: { matches: MatchSummary[] }) {
  if (matches.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1400px] px-6 py-16">
      <SectionHeader eyebrow="Just finished" title="Latest results." to="/matches" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {matches.map((m) => <MatchCard key={m.id} m={m} variant="result" />)}
      </div>
    </section>
  );
}

function ScorersSection() {
  const { data: scorers = [] } = useSuspenseQuery(scorersQO);
  return (
    <section className="mx-auto max-w-[1400px] px-6 py-16">
      <SectionHeader eyebrow="Golden boot race" title="Top scorers." />
      {scorers.length === 0 ? (
        <EmptyState text="Scorers will populate once World Cup matches are played." />
      ) : (
        <ol className="divide-y divide-ink/10 border-y border-ink/15">
          {scorers.slice(0, 10).map((s, i) => (
            <li key={s.player.id} className="grid grid-cols-[3rem_2fr_1.2fr_4rem] items-center gap-4 py-4">
              <span className="font-display text-2xl text-ink/30">{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0">
                <div className="truncate font-display text-xl uppercase tracking-tight text-primary">{s.player.name}</div>
                <div className="eyebrow text-ink/50">{s.player.nationality}</div>
              </div>
              <div className="flex min-w-0 items-center gap-2">
                {s.team.crest && <img src={s.team.crest} alt="" className="h-5 w-5 object-contain" loading="lazy" />}
                <span className="truncate text-sm">{s.team.name}</span>
              </div>
              <div className="text-right">
                <span className="font-display text-3xl text-cup-red">{s.goals}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function CountriesSection() {
  const { data: teams = [] } = useSuspenseQuery(teamsQO);
  return (
    <section className="border-y border-ink/10 bg-secondary py-16">
      <div className="mx-auto max-w-[1400px] px-6">
        <SectionHeader
          eyebrow="The nations"
          title="48 nations. 1 trophy."
          kicker="Spin the globe and dive into every squad in the tournament."
          to="/explorer"
        />
        {teams.length === 0 ? (
          <EmptyState text="Squads will appear here once the WC roster opens on the data feed." />
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {teams.slice(0, 24).map((t) => (
              <div key={t.id} className="flex flex-col items-center gap-2 border border-ink/10 bg-background p-4">
                {t.crest ? (
                  <img src={t.crest} alt={t.name} className="h-12 w-12 object-contain" loading="lazy" />
                ) : (
                  <div className="h-12 w-12 bg-muted" />
                )}
                <span className="text-center font-display text-sm uppercase tracking-tight text-primary">
                  {t.tla || t.name}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="mx-auto max-w-[1400px] px-6 py-24">
      <div className="grid gap-px bg-ink/15 md:grid-cols-3">
        <div className="bg-background p-10">
          <div className="eyebrow text-cup-red">Real-time</div>
          <h3 className="mt-3 display-lg text-primary">Match Center</h3>
          <p className="mt-3 text-sm text-muted-foreground">Live scores, timelines and the story of every match as it unfolds.</p>
          <Link to="/matches" className="eyebrow mt-6 inline-block text-primary hover:text-cup-red">Open Center →</Link>
        </div>
        <div className="bg-background p-10">
          <div className="eyebrow text-cup-gold">3D</div>
          <h3 className="mt-3 display-lg text-primary">World Explorer</h3>
          <p className="mt-3 text-sm text-muted-foreground">Spin the globe. Pick a country. See every squad in seconds.</p>
          <Link to="/explorer" className="eyebrow mt-6 inline-block text-primary hover:text-cup-red">Spin globe →</Link>
        </div>
        <div className="bg-primary p-10 text-primary-foreground">
          <div className="eyebrow text-cup-gold">Coming soon</div>
          <h3 className="mt-3 display-lg">AI Commentator</h3>
          <p className="mt-3 text-sm text-primary-foreground/70">A GPT-powered analyst breaking down every tactic, momentum swing and key moment.</p>
          <span className="eyebrow mt-6 inline-block text-cup-gold">In training →</span>
        </div>
      </div>
    </section>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="border border-dashed border-ink/20 bg-secondary p-10 text-center">
      <div className="eyebrow text-ink/50">Quiet on the wire</div>
      <p className="mt-3 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
