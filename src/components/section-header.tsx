import type { ReactNode } from "react";

export function SectionHeader({
  eyebrow,
  title,
  kicker,
  action,
}: {
  eyebrow: string;
  title: string;
  kicker?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end sm:gap-6">
      <div>
        <div className="eyebrow text-cup-red">{eyebrow}</div>
        <h2 className="mt-3 display-xl text-primary">{title}</h2>
        {kicker && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{kicker}</p>}
      </div>
      {action}
    </div>
  );
}
