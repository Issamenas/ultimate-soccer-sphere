import { team } from "@/lib/worldcup";
import { cn } from "@/lib/utils";

type Props = { className?: string; label?: boolean };

/** Decorative by default: the team name is nearly always written next to it. */
export function Flag({ code, ...props }: Props & { code: string }) {
  const { flag, name } = team(code);
  return <FlagImage flag={flag} name={name} {...props} />;
}

/** For nations that were not at the 2026 World Cup, or no longer exist. */
export function FlagImage({
  flag,
  name,
  className,
  label = false,
}: Props & { flag: string; name: string }) {
  return (
    <img
      src={`/flags/${flag}.svg`}
      alt={label ? name : ""}
      width={40}
      height={30}
      loading="lazy"
      className={cn("aspect-[4/3] h-auto w-8 shrink-0 object-cover ring-1 ring-ink/15", className)}
    />
  );
}
