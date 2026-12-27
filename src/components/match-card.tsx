import { Link } from "@tanstack/react-router";
import { Flag } from "@/components/flag";
import {
  decidedBy,
  finalScore,
  formatDay,
  stageLabel,
  team,
  venue,
  winner,
  type Match,
} from "@/lib/worldcup";

export function MatchCard({ m }: { m: Match }) {
  const [home, away] = finalScore(m);
  const won = winner(m);
  return (
    <Link
      to="/matches/$matchId"
      params={{ matchId: m.id }}
      className="group block border border-ink/10 bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-[6px_6px_0_0_rgb(0_0_0)]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="eyebrow text-ink/60">{stageLabel(m)}</div>
        <span className="eyebrow shrink-0 text-ink/60">{decidedBy(m)}</span>
      </div>
      <div className="mt-5 space-y-3">
        <Side code={m.home} score={home} out={won === m.away} />
        <Side code={m.away} score={away} out={won === m.home} />
      </div>
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-ink/10 pt-3">
        <span className="truncate font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          {formatDay(m.date)} · {venue(m.venue).metro}
        </span>
        <span className="eyebrow shrink-0 text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          Story →
        </span>
      </div>
    </Link>
  );
}

function Side({ code, score, out }: { code: string; score: number; out: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${out ? "opacity-60" : ""}`}>
      <div className="flex min-w-0 items-center gap-3">
        <Flag code={code} />
        <span className="truncate font-display text-xl uppercase tracking-tight text-primary">
          {team(code).name}
        </span>
      </div>
      <span className="font-display text-3xl text-primary">{score}</span>
    </div>
  );
}
