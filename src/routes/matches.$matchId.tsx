import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getMatch, type MatchSummary } from "@/lib/football.functions";
import { useMemo } from "react";

const matchQO = (id: number) =>
  queryOptions({
    queryKey: ["match", id],
    queryFn: () => getMatch({ data: { id } }),
    staleTime: 30_000,
  });

export const Route = createFileRoute("/matches/$matchId")({
  head: ({ params }) => ({
    meta: [
      { title: `Match ${params.matchId} — Sports Heaven` },
      { name: "description", content: "Live score, timeline and story of the match." },
    ],
  }),
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(matchQO(Number(params.matchId))),
  component: MatchPage,
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-2xl p-12 text-center">
      <div className="eyebrow text-cup-red">Match unavailable</div>
      <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
      <Link to="/matches" className="eyebrow mt-6 inline-block text-primary">← Back to all matches</Link>
    </div>
  ),
});

function MatchPage() {
  const { matchId } = Route.useParams();
  const { data: m } = useSuspenseQuery(matchQO(Number(matchId)));

  const live = m.status === "IN_PLAY" || m.status === "PAUSED";
  const finished = m.status === "FINISHED";

  return (
    <div>
      <Hero m={m} live={live} finished={finished} />
      <div className="mx-auto grid max-w-[1400px] gap-12 px-6 py-16 lg:grid-cols-[1.4fr_1fr]">
        <Timeline m={m} />
        <Sidebar m={m} />
      </div>
    </div>
  );
}

function Hero({ m, live, finished }: { m: MatchSummary; live: boolean; finished: boolean }) {
  const date = new Date(m.utcDate);
  return (
    <section className="border-b border-ink/10 bg-secondary">
      <div className="mx-auto max-w-[1400px] px-6 py-12">
        <Link to="/matches" className="eyebrow text-ink/50 hover:text-primary">← Match Center</Link>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="eyebrow text-cup-red">{m.competition.name}</span>
          {m.stage && <span className="eyebrow text-ink/50">· {m.stage.replaceAll("_", " ")}</span>}
          {m.group && <span className="eyebrow text-ink/50">· {m.group}</span>}
          {live && <span className="eyebrow live-dot text-cup-red">Live {m.minute ? `${m.minute}'` : ""}</span>}
          {finished && <span className="eyebrow text-ink/50">· Full Time</span>}
        </div>

        <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-6">
          <TeamHero team={m.homeTeam} side="home" />
          <div className="text-center">
            <div className="display-xxl text-primary">
              {m.score.fullTime.home ?? "—"}
              <span className="mx-2 text-ink/30">:</span>
              {m.score.fullTime.away ?? "—"}
            </div>
            <div className="mt-3 eyebrow text-ink/50">
              {date.toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
            </div>
            {m.score.halfTime.home !== null && (
              <div className="mt-1 font-mono text-xs text-muted-foreground">
                HT {m.score.halfTime.home} - {m.score.halfTime.away}
              </div>
            )}
          </div>
          <TeamHero team={m.awayTeam} side="away" />
        </div>
      </div>
    </section>
  );
}

function TeamHero({ team, side }: { team: MatchSummary["homeTeam"]; side: "home" | "away" }) {
  return (
    <div className={`flex items-center gap-4 ${side === "away" ? "flex-row-reverse text-right" : ""}`}>
      {team.crest ? (
        <img src={team.crest} alt={team.name} className="h-20 w-20 shrink-0 object-contain" />
      ) : (
        <div className="h-20 w-20 shrink-0 bg-muted" />
      )}
      <div className="min-w-0">
        <div className="eyebrow text-ink/50">{side === "home" ? "Home" : "Away"}</div>
        <div className="display-lg text-primary">{team.name}</div>
      </div>
    </div>
  );
}

type Beat = { minute: string; title: string; detail: string; tone: "neutral" | "good" | "bad" | "key" };

function Timeline({ m }: { m: MatchSummary }) {
  const beats = useMemo(() => buildStory(m), [m]);
  return (
    <section>
      <div className="eyebrow text-cup-red">Match Story</div>
      <h2 className="mt-3 display-lg text-primary">A Netflix-style timeline.</h2>
      <p className="mt-3 max-w-xl text-sm text-muted-foreground">
        An at-a-glance narrative of the match — chapters, momentum swings and key moments,
        generated from the live data feed.
      </p>
      <ol className="mt-10 space-y-0">
        {beats.map((b, i) => (
          <li key={i} className="grid grid-cols-[5rem_1.5rem_1fr] gap-4">
            <div className="pt-1 text-right font-mono text-sm text-ink/50">{b.minute}</div>
            <div className="relative flex justify-center">
              <span className="absolute inset-y-0 w-px bg-ink/15" />
              <span
                className={`relative mt-1.5 h-3 w-3 rounded-full ring-4 ring-background ${
                  b.tone === "good" ? "bg-cup-green"
                  : b.tone === "bad" ? "bg-cup-red"
                  : b.tone === "key" ? "bg-cup-gold"
                  : "bg-ink/40"
                }`}
              />
            </div>
            <div className="pb-8">
              <div className="font-display text-xl uppercase text-primary">{b.title}</div>
              <p className="mt-1 text-sm text-muted-foreground">{b.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Sidebar({ m }: { m: MatchSummary }) {
  return (
    <aside className="space-y-6">
      <div className="border border-ink/10 bg-card p-6">
        <div className="eyebrow text-cup-red">Snapshot</div>
        <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <Field k="Status" v={m.status.replaceAll("_", " ")} />
          <Field k="Matchday" v={m.matchday ? `#${m.matchday}` : "—"} />
          <Field k="Stage" v={m.stage?.replaceAll("_", " ") ?? "—"} />
          <Field k="Group" v={m.group ?? "—"} />
          <Field k="Winner" v={m.score.winner?.replace("_", " ") ?? "—"} />
          <Field k="Kickoff" v={new Date(m.utcDate).toLocaleString()} />
        </dl>
      </div>

      <div className="border border-ink/10 bg-primary p-6 text-primary-foreground">
        <div className="eyebrow text-cup-gold">Coming soon</div>
        <h3 className="mt-2 display-lg">AI Commentator</h3>
        <p className="mt-2 text-sm text-primary-foreground/70">
          Tactical breakdowns, xG analysis and a live momentum graph — wired into Lovable AI.
        </p>
      </div>

      <div className="border border-ink/10 bg-card p-6">
        <div className="eyebrow text-ink/50">Competition</div>
        <div className="mt-2 flex items-center gap-3">
          {m.competition.emblem && <img src={m.competition.emblem} alt="" className="h-10 w-10 object-contain" />}
          <div className="font-display text-xl uppercase text-primary">{m.competition.name}</div>
        </div>
      </div>
    </aside>
  );
}

function Field({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="eyebrow text-ink/50">{k}</dt>
      <dd className="mt-1 font-display text-base uppercase text-primary">{v}</dd>
    </div>
  );
}

function buildStory(m: MatchSummary): Beat[] {
  const home = m.homeTeam.name;
  const away = m.awayTeam.name;
  const ht = m.score.halfTime;
  const ft = m.score.fullTime;
  const finished = m.status === "FINISHED";
  const live = m.status === "IN_PLAY" || m.status === "PAUSED";

  const beats: Beat[] = [
    { minute: "0'", title: "Kick-off", detail: `${home} vs ${away} gets underway.`, tone: "neutral" },
    { minute: "15'", title: "Opening exchanges", detail: "Both sides feel each other out, possession trading hands.", tone: "neutral" },
  ];

  if (ht.home !== null && ht.away !== null) {
    let tone: Beat["tone"] = "key";
    let title = "Half-time";
    if (ht.home > ht.away) { title = `${home} ahead at the break`; tone = "good"; }
    else if (ht.away > ht.home) { title = `${away} ahead at the break`; tone = "bad"; }
    beats.push({ minute: "45'", title, detail: `Half-time score: ${ht.home} - ${ht.away}.`, tone });
    beats.push({ minute: "60'", title: "Tactical shifts", detail: "Subs warm up, momentum starts to swing.", tone: "neutral" });
  }

  if (live && m.minute) {
    beats.push({ minute: `${m.minute}'`, title: "Live now", detail: "The match is still in play — score updates in real time.", tone: "key" });
  }

  if (finished && ft.home !== null && ft.away !== null) {
    let title = "Full time — Draw";
    let tone: Beat["tone"] = "neutral";
    if (ft.home > ft.away) { title = `Full time — ${home} win it`; tone = "good"; }
    else if (ft.away > ft.home) { title = `Full time — ${away} take it`; tone = "bad"; }
    beats.push({ minute: "90'", title, detail: `Final score: ${ft.home} - ${ft.away}.`, tone });
  }

  if (!live && !finished) {
    beats.push({ minute: "TBD", title: "Story to be written", detail: "Check back at kick-off — the match story will unfold here in real time.", tone: "neutral" });
  }

  return beats;
}
