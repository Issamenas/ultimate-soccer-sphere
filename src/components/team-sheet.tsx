import type { ReactNode } from "react";
import { Card } from "@/components/pitch";
import { Shirt } from "@/components/shirt";
import { onPitch, reached, type Appearance, type Lineup } from "@/lib/lineups";
import type { Goal } from "@/lib/worldcup";

/**
 * What the pitch cannot show: the manager, who came on and when, and who left. With a
 * minute, substitutes light up as they enter.
 */
export function TeamSheet({
  name,
  lineup,
  goals = [],
  minute,
}: {
  name: string;
  lineup: Lineup;
  /** Goals this side's own players scored so far. */
  goals?: Goal[];
  minute?: string;
}) {
  const left = lineup.xi.filter((p) => p.off || p.red);
  const live = (p: Appearance) => minute === undefined || onPitch(p, minute);
  return (
    <section className="border border-ink/10 bg-card p-5">
      <div className="flex items-center gap-3">
        <Shirt kit={lineup.kit} className="w-10 drop-shadow-[0_1px_2px_rgb(0_0_0/0.35)]" />
        <div className="min-w-0">
          <h3 className="truncate font-display text-xl uppercase text-primary">{name}</h3>
          <p className="mt-1 text-xs text-muted-foreground">Manager: {lineup.manager}</p>
        </div>
      </div>
      {lineup.subs.length > 0 ? (
        <List title="Came on">
          {lineup.subs.map((p) => (
            <Row
              key={p.name}
              p={p}
              minute={p.on!}
              arrow="in"
              lit={live(p)}
              now={minute}
              goals={goals}
            />
          ))}
        </List>
      ) : (
        <p className="mt-4 border-t border-ink/15 pt-3 text-sm text-muted-foreground">
          No substitutions.
        </p>
      )}
      {left.length > 0 && (
        <List title="Went off">
          {left.map((p) => (
            <Row
              key={p.name}
              p={p}
              minute={(p.red ?? p.off)!}
              arrow="out"
              lit={minute === undefined || !onPitch(p, minute)}
              now={minute}
              goals={goals}
            />
          ))}
        </List>
      )}
    </section>
  );
}

function List({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h4 className="mt-4 font-mono text-[11px] text-muted-foreground">{title}</h4>
      <ul className="mt-1 divide-y divide-ink/10 border-t border-ink/15">{children}</ul>
    </>
  );
}

function Row({
  p,
  minute,
  arrow,
  lit,
  now,
  goals,
}: {
  p: Appearance;
  minute: string;
  arrow: "in" | "out";
  lit: boolean;
  now?: string;
  goals: Goal[];
}) {
  const scored = goals.filter((g) => g.player === p.name).length;
  const shown = (m?: string) => (now === undefined ? m !== undefined : reached(m, now));
  return (
    <li
      className={`grid grid-cols-[1.5rem_minmax(0,1fr)_auto_auto] items-center gap-2 py-1.5 text-sm transition-opacity duration-500 ${lit ? "" : "opacity-30"}`}
    >
      <span className="font-mono text-xs text-ink/60">{p.n}</span>
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate">{p.name}</span>
        {scored > 0 && (
          <span
            role="img"
            aria-label={scored === 1 ? "1 goal" : `${scored} goals`}
            className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-cup-gold font-display text-[10px] leading-none text-primary"
          >
            {scored}
          </span>
        )}
      </span>
      {shown(p.red) ? <Card red /> : shown(p.yellow) ? <Card red={false} /> : <span />}
      <span
        className={`min-w-12 text-right font-mono text-xs whitespace-nowrap ${arrow === "in" ? "text-[oklch(0.5_0.16_155)]" : "text-cup-red"}`}
      >
        {arrow === "in" ? "↑" : "↓"} {minute}'
      </span>
    </li>
  );
}
