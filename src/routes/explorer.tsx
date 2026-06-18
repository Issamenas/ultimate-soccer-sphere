import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getWorldCupTeams } from "@/lib/football.functions";
import { useEffect, useMemo, useRef, useState } from "react";

const teamsQO = queryOptions({
  queryKey: ["wc", "teams"],
  queryFn: () => getWorldCupTeams(),
  staleTime: 10 * 60_000,
});

export const Route = createFileRoute("/explorer")({
  head: () => ({
    meta: [
      { title: "World Explorer — Sports Heaven" },
      { name: "description", content: "Spin the 3D globe and explore every nation in the 2026 FIFA World Cup." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(teamsQO),
  component: ExplorerPage,
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-2xl p-12 text-center">
      <div className="eyebrow text-cup-red">Error</div>
      <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
    </div>
  ),
});

function ExplorerPage() {
  const { data: teams } = useSuspenseQuery(teamsQO);
  const [selected, setSelected] = useState<string | null>(null);
  const selectedTeam = useMemo(
    () => teams.find((t) => t.area.code === selected) ?? teams[0] ?? null,
    [teams, selected]
  );

  return (
    <div>
      <header className="border-b border-ink/10">
        <div className="mx-auto max-w-[1400px] px-6 py-16">
          <div className="eyebrow text-cup-red">The Globe</div>
          <h1 className="mt-4 display-xl text-primary">48 nations.<br />One planet.</h1>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
            Spin the globe, drop on a country and meet the team chasing football's greatest prize.
          </p>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1400px] gap-8 px-6 py-12 lg:grid-cols-[1.4fr_1fr]">
        <div className="aspect-square w-full overflow-hidden border border-ink/10 bg-primary lg:aspect-auto lg:h-[640px]">
          <Globe
            teams={teams}
            onSelect={(code) => setSelected(code)}
            selected={selected}
          />
        </div>

        <aside className="space-y-6">
          {selectedTeam ? (
            <div className="border border-ink/10 bg-card p-6">
              <div className="eyebrow text-cup-red">Selected nation</div>
              <div className="mt-4 flex items-center gap-4">
                {selectedTeam.crest && (
                  <img src={selectedTeam.crest} alt="" className="h-16 w-16 object-contain" />
                )}
                <div>
                  <h2 className="display-lg text-primary">{selectedTeam.name}</h2>
                  <div className="eyebrow text-ink/50">{selectedTeam.area.name} · {selectedTeam.tla}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-dashed border-ink/20 bg-secondary p-8 text-center">
              <div className="eyebrow text-ink/50">No teams loaded</div>
              <p className="mt-3 text-sm text-muted-foreground">The data feed has no World Cup squads yet.</p>
            </div>
          )}

          <div className="border border-ink/10 bg-card p-6">
            <div className="eyebrow text-ink/50">All nations</div>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {teams.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelected(t.area.code)}
                  className={`flex flex-col items-center gap-1 border p-2 text-center transition ${
                    selected === t.area.code
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-ink/10 hover:border-primary"
                  }`}
                >
                  {t.crest && <img src={t.crest} alt="" className="h-8 w-8 object-contain" />}
                  <span className="font-mono text-[10px] uppercase tracking-widest">{t.tla || t.area.code}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

type Team = Awaited<ReturnType<typeof getWorldCupTeams>>[number];

function Globe({ teams, selected, onSelect }: { teams: Team[]; selected: string | null; onSelect: (code: string) => void }) {
  const [mounted, setMounted] = useState(false);
  const [GlobeComp, setGlobeComp] = useState<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 600, h: 600 });

  useEffect(() => {
    setMounted(true);
    import("react-globe.gl").then((mod) => setGlobeComp(() => mod.default));
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(() => {
      if (!containerRef.current) return;
      const r = containerRef.current.getBoundingClientRect();
      setSize({ w: r.width, h: r.height });
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [mounted]);

  const points = useMemo(() => {
    return teams
      .map((t) => {
        const coord = COUNTRY_COORDS[t.area.code];
        if (!coord) return null;
        return {
          lat: coord[0],
          lng: coord[1],
          name: t.name,
          code: t.area.code,
          tla: t.tla,
          selected: selected === t.area.code,
        };
      })
      .filter(Boolean) as Array<{ lat: number; lng: number; name: string; code: string; tla: string; selected: boolean }>;
  }, [teams, selected]);

  return (
    <div ref={containerRef} className="relative h-full w-full bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.06),transparent_60%)]">
      {mounted && GlobeComp ? (
        <GlobeComp
          width={size.w}
          height={size.h}
          backgroundColor="rgba(0,0,0,0)"
          globeImageUrl="//unpkg.com/three-globe/example/img/earth-dark.jpg"
          showAtmosphere
          atmosphereColor="#ffd166"
          atmosphereAltitude={0.18}
          pointsData={points}
          pointLat="lat"
          pointLng="lng"
          pointColor={(p: any) => (p.selected ? "#FFD166" : "#E63946")}
          pointAltitude={(p: any) => (p.selected ? 0.08 : 0.02)}
          pointRadius={(p: any) => (p.selected ? 0.7 : 0.4)}
          pointLabel={(p: any) => `<div style="font-family:Anton,sans-serif;background:#0a1226;color:white;padding:6px 10px;border:1px solid #ffd166">${p.name}</div>`}
          onPointClick={(p: any) => onSelect(p.code)}
        />
      ) : (
        <div className="grid h-full w-full place-items-center text-primary-foreground/60">
          <span className="eyebrow">Loading globe…</span>
        </div>
      )}
    </div>
  );
}

// Minimal country code → [lat, lng] map for ISO-3 codes used by football-data.org.
// Covers common World Cup nations; unknowns are simply hidden as points.
const COUNTRY_COORDS: Record<string, [number, number]> = {
  ARG: [-38.4, -63.6], BRA: [-14.2, -51.9], URU: [-32.5, -55.8], COL: [4.6, -74.1],
  CHI: [-35.7, -71.5], PAR: [-23.4, -58.4], PER: [-9.2, -75.0], ECU: [-1.8, -78.2],
  VEN: [6.4, -66.6], BOL: [-16.3, -63.6],
  USA: [37.1, -95.7], CAN: [56.1, -106.3], MEX: [23.6, -102.5], CRC: [9.7, -83.7],
  PAN: [8.5, -80.8], HON: [15.2, -86.2], JAM: [18.1, -77.3],
  ENG: [52.4, -1.5], FRA: [46.6, 2.2], GER: [51.2, 10.4], ESP: [40.5, -3.7],
  ITA: [41.9, 12.6], POR: [39.4, -8.2], NED: [52.1, 5.3], BEL: [50.5, 4.5],
  CRO: [45.1, 15.2], SUI: [46.8, 8.2], DEN: [56.3, 9.5], SWE: [60.1, 18.6],
  NOR: [60.5, 8.5], POL: [51.9, 19.1], SRB: [44.0, 21.0], AUT: [47.5, 14.6],
  TUR: [38.9, 35.2], UKR: [48.4, 31.2], CZE: [49.8, 15.5], SCO: [56.5, -4.2],
  WAL: [52.1, -3.8], IRL: [53.1, -7.7], HUN: [47.2, 19.5], GRE: [39.1, 21.8],
  ROU: [45.9, 24.9],
  MAR: [31.8, -7.1], TUN: [33.9, 9.5], EGY: [26.8, 30.8], ALG: [28.0, 1.7],
  SEN: [14.5, -14.5], NGA: [9.1, 8.7], CMR: [7.4, 12.4], CIV: [7.5, -5.5],
  GHA: [7.9, -1.0], RSA: [-30.6, 22.9],
  JPN: [36.2, 138.3], KOR: [35.9, 127.8], AUS: [-25.3, 133.8], IRN: [32.4, 53.7],
  KSA: [23.9, 45.1], QAT: [25.4, 51.2], UAE: [23.4, 53.8], IRQ: [33.2, 43.7],
  CHN: [35.9, 104.2], NZL: [-40.9, 174.9], UZB: [41.4, 64.6],
};
