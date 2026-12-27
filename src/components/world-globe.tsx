import { useEffect, useMemo, useRef, useState, type ComponentType, type RefObject } from "react";
import type { GlobeMethods, GlobeProps } from "react-globe.gl";
import { matchesOf, team, teams, venue, venues } from "@/lib/worldcup";

const NAVY = "#0a1226";
const RED = "#E63946";
const GOLD = "#FFD166";
const HOSTS = { lat: 36, lng: -98 };

export type Layer = "nations" | "stadiums";

type Place = { lat: number; lng: number };
type Point = Place & { id: string; name: string; selected: boolean; stop?: boolean };
type Arc = {
  from: string;
  to: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
};
type GlobeComponent = ComponentType<GlobeProps & { ref?: RefObject<GlobeMethods | undefined> }>;

/** Home country first, then stadium to stadium in the order the matches were played. */
function route(code: string): Arc[] {
  const home = team(code);
  const stops = [home, ...matchesOf(code).map((m) => venue(m.venue))];
  return stops.slice(1).flatMap((to, i) => {
    const from = stops[i];
    if (from === to) return [];
    return [
      {
        from: from.name,
        to: to.name,
        startLat: from.lat,
        startLng: from.lng,
        endLat: to.lat,
        endLng: to.lng,
      },
    ];
  });
}

/** Halfway along the great circle, so both ends of a trip stay on the visible side. */
function between(a: Place, b: Place): Place {
  const rad = Math.PI / 180;
  const [x, y, z] = [a, b]
    .map(({ lat, lng }) => [
      Math.cos(lat * rad) * Math.cos(lng * rad),
      Math.cos(lat * rad) * Math.sin(lng * rad),
      Math.sin(lat * rad),
    ])
    .reduce((p, q) => p.map((v, i) => v + q[i]));
  return { lat: Math.atan2(z, Math.hypot(x, y)) / rad, lng: Math.atan2(y, x) / rad };
}

const label = (text: string) =>
  `<div style="font-family:Anton,sans-serif;background:${NAVY};color:white;padding:6px 10px;border:1px solid ${GOLD}">${text}</div>`;

export default function WorldGlobe({
  layer,
  teamCode,
  venueId,
  onSelect,
}: {
  layer: Layer;
  teamCode?: string;
  venueId?: string;
  onSelect: (id: string) => void;
}) {
  const [Globe, setGlobe] = useState<GlobeComponent | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const box = useRef<HTMLDivElement>(null);
  const globe = useRef<GlobeMethods>(undefined);

  // three.js touches `window`, so it can only be loaded in the browser.
  useEffect(() => {
    const canvas = document.createElement("canvas");
    if (!canvas.getContext("webgl2")) {
      setFailed(true);
      return;
    }
    import("react-globe.gl").then(
      (mod) => setGlobe(() => mod.default as unknown as GlobeComponent),
      () => setFailed(true),
    );
  }, []);

  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height }),
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const points = useMemo<Point[]>(
    () =>
      layer === "nations"
        ? [
            ...teams.map((t) => ({
              id: t.code,
              name: t.name,
              lat: t.lat,
              lng: t.lng,
              selected: t.code === teamCode,
            })),
            ...venues
              .filter((v) => teamCode && matchesOf(teamCode).some((m) => m.venue === v.id))
              .map((v) => ({
                id: v.id,
                name: v.name,
                lat: v.lat,
                lng: v.lng,
                selected: false,
                stop: true,
              })),
          ]
        : venues.map((v) => ({
            id: v.id,
            name: `${v.name}, ${v.city}`,
            lat: v.lat,
            lng: v.lng,
            selected: v.id === venueId,
          })),
    [layer, teamCode, venueId],
  );
  const arcs = useMemo(
    () => (layer === "nations" && teamCode ? route(teamCode) : []),
    [layer, teamCode],
  );

  // Turn towards whatever is selected; without a selection, the globe spins slowly.
  useEffect(() => {
    const g = globe.current;
    if (!ready || !g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target =
      layer === "nations"
        ? teamCode && between(team(teamCode), HOSTS)
        : venueId
          ? venue(venueId)
          : HOSTS;
    g.controls().autoRotate = !target && !still;
    g.controls().autoRotateSpeed = 0.5;
    if (target) {
      const altitude = layer === "stadiums" ? 1.1 : 2;
      g.pointOfView({ lat: target.lat, lng: target.lng, altitude }, still ? 0 : 900);
    }
  }, [ready, layer, teamCode, venueId]);

  return (
    <div
      ref={box}
      className="relative h-full w-full bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.06),transparent_60%)]"
    >
      {Globe && size.w > 0 ? (
        <Globe
          ref={globe}
          width={size.w}
          height={size.h}
          onGlobeReady={() => setReady(true)}
          backgroundColor="rgba(0,0,0,0)"
          globeImageUrl="/textures/earth-dark.jpg"
          showAtmosphere
          atmosphereColor="#ffd166"
          atmosphereAltitude={0.18}
          pointsData={points}
          pointLat="lat"
          pointLng="lng"
          pointColor={(p) => ((p as Point).selected || (p as Point).stop ? GOLD : RED)}
          pointAltitude={(p) => ((p as Point).selected ? 0.08 : 0.02)}
          pointRadius={(p) => {
            const { selected, stop } = p as Point;
            if (stop) return 0.35;
            return (selected ? 0.7 : 0.4) * (layer === "stadiums" ? 0.8 : 1.4);
          }}
          pointLabel={(p) => label((p as Point).name)}
          onPointClick={(p) => {
            if (!(p as Point).stop) onSelect((p as Point).id);
          }}
          arcsData={arcs}
          arcColor={() => [RED, GOLD]}
          arcStroke={0.45}
          arcDashLength={0.5}
          arcDashGap={0.15}
          arcDashAnimateTime={2600}
          arcLabel={(a) => label(`${(a as Arc).from} → ${(a as Arc).to}`)}
        />
      ) : (
        <div className="grid h-full w-full place-items-center p-6 text-center text-primary-foreground/70">
          <span className="eyebrow">
            {failed ? "This browser cannot draw the globe" : "Loading globe…"}
          </span>
        </div>
      )}
    </div>
  );
}
