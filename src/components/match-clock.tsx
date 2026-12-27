import type { Replay } from "@/lib/use-replay";
import type { Goal } from "@/lib/worldcup";

/** Play button, slider with a mark for every goal, and the minute. */
export function MatchClock({
  replay,
  goals,
  marks = ["var(--color-cup-green)", "var(--color-cup-red)"],
}: {
  replay: Replay;
  goals: Goal[];
  /** Colour of the goal marks, home side first. */
  marks?: [string, string];
}) {
  const { position, last, minutes, goalAt } = replay;
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_3.5rem] items-center gap-4">
      <button
        type="button"
        onClick={replay.toggle}
        className="min-w-24 bg-primary px-5 py-3 text-xs font-bold uppercase tracking-widest text-primary-foreground transition-transform hover:scale-[1.02]"
      >
        {replay.playing ? "Pause" : replay.finished ? "Replay" : "Play"}
      </button>
      <div className="relative">
        <input
          type="range"
          min={0}
          max={last}
          value={position}
          onChange={(e) => replay.seek(Number(e.target.value))}
          aria-label="Match clock"
          aria-valuetext={`Minute ${minutes[position]}, ${replay.score[0]} to ${replay.score[1]}`}
          className="match-clock block w-full"
        />
        {/* 9px is half the slider thumb: marks line up with where the thumb can go. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-[9px] top-full h-3">
          {goalAt.map((at, i) => (
            <span
              key={i}
              className="absolute top-0 h-3 w-1 -translate-x-1/2"
              style={{ left: `${(at / last) * 100}%`, background: marks[goals[i].side] }}
            />
          ))}
        </div>
      </div>
      <span className="text-right font-mono text-sm text-primary">{minutes[position]}'</span>
    </div>
  );
}
