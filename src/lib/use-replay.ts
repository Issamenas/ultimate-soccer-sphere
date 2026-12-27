import { useCallback, useEffect, useMemo, useState } from "react";
import { matchMinutes, parseMinute, scoreAfter, type Match } from "@/lib/worldcup";

const TICK = 70;
const GOAL_PAUSE = 900;

/**
 * Plays a finished match back. `position` is an index into the list of match minutes and
 * starts at the end, so the page opens on the final result.
 */
export function useReplay(m: Match) {
  const minutes = useMemo(() => matchMinutes(m), [m]);
  const last = minutes.length - 1;
  const [position, setPosition] = useState(last);
  const [playing, setPlaying] = useState(false);

  const goalAt = useMemo(() => m.goals.map((g) => minutes.indexOf(g.minute)), [m, minutes]);
  const goals = m.goals.filter((_, i) => goalAt[i] <= position);
  const finished = position === last;

  useEffect(() => {
    if (!playing) return;
    if (position >= last) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(
      () => setPosition((p) => p + 1),
      goalAt.includes(position) ? GOAL_PAUSE : TICK,
    );
    return () => clearTimeout(timer);
  }, [playing, position, last, goalAt]);

  const toggle = useCallback(() => {
    if (!playing && position >= last) setPosition(0);
    setPlaying(!playing);
  }, [playing, position, last]);

  const seek = useCallback((to: number) => {
    setPlaying(false);
    setPosition(to);
  }, []);

  return {
    minutes,
    position,
    last,
    playing,
    finished,
    toggle,
    seek,
    goalAt,
    goals,
    score: scoreAfter(goals),
    minute: minutes[position],
    /** True once the clock has gone past the end of the given period (45, 90, 105 or 120). */
    passed: (end: number) => finished || parseMinute(minutes[position])[0] > end,
  };
}

export type Replay = ReturnType<typeof useReplay>;
