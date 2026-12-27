import { useId } from "react";
import { inkOn, type Kit } from "@/lib/lineups";
import { cn } from "@/lib/utils";

const OUTLINE = "M13 3 L3 8.5 L6.5 17 L10 15.4 V37 H30 V15.4 L33.5 17 L37 8.5 L27 3 Q20 8 13 3 Z";

/** A shirt in the colours worn that day, with the number on it. */
export function Shirt({ kit, n, className }: { kit: Kit; n?: number; className?: string }) {
  const id = useId();
  // A number across stripes or checks needs a plain patch behind it.
  const patterned = kit.pattern !== undefined;
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={cn("block overflow-visible", className)}>
      <clipPath id={id}>
        <path d={OUTLINE} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width="40" height="40" fill={kit.shirt} />
        {kit.pattern === "stripes" &&
          [11, 18, 25].map((x) => <rect key={x} x={x} width="4" height="40" fill={kit.trim} />)}
        {kit.pattern === "checks" &&
          Array.from({ length: 18 }, (_, i) => (
            <rect
              key={i}
              x={(i % 3) * 13.4 + (Math.floor(i / 3) % 2) * 6.7}
              y={Math.floor(i / 3) * 6.7}
              width="6.7"
              height="6.7"
              fill={kit.trim}
            />
          ))}
        <path d="M13 3 Q20 8 27 3" fill="none" stroke={kit.trim} strokeWidth="4" />
        <path d="M3 8.5 L6.5 17 M37 8.5 L33.5 17" stroke={kit.trim} strokeWidth="3.5" />
        {patterned && n !== undefined && (
          <rect x="11.5" y="14" width="17" height="16" fill={kit.shirt} />
        )}
      </g>
      <path d={OUTLINE} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="0.8" />
      {n !== undefined && (
        <text
          x="20"
          y="28"
          textAnchor="middle"
          fontSize="15"
          fill={inkOn(kit.shirt)}
          style={{ fontFamily: "var(--font-display)" }}
        >
          {n}
        </text>
      )}
    </svg>
  );
}
