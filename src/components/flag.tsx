import { team } from "@/lib/worldcup";
import { cn } from "@/lib/utils";

/** Decorative by default: the team name is nearly always written next to it. */
export function Flag({
  code,
  className,
  label = false,
}: {
  code: string;
  className?: string;
  label?: boolean;
}) {
  const t = team(code);
  return (
    <img
      src={`/flags/${t.flag}.svg`}
      alt={label ? t.name : ""}
      width={40}
      height={30}
      loading="lazy"
      className={cn("aspect-[4/3] h-auto w-8 shrink-0 object-cover ring-1 ring-ink/15", className)}
    />
  );
}
