import { Link } from "@tanstack/react-router";
import { finalMatch } from "@/lib/worldcup";

const links = [
  { to: "/", label: "Home" },
  { to: "/matches", label: "Matches" },
  { to: "/bracket", label: "Bracket" },
  { to: "/explorer", label: "Explorer" },
  { to: "/finals", label: "History" },
] as const;

function NavLinks({ className }: { className: string }) {
  return (
    <nav aria-label="Main" className={className}>
      {links.map((l) => (
        <Link
          key={l.to}
          to={l.to}
          className="eyebrow text-primary/70 transition-colors hover:text-primary"
          activeProps={{
            className:
              "eyebrow text-primary underline decoration-cup-red decoration-2 underline-offset-8",
          }}
          activeOptions={{ exact: l.to === "/", includeSearch: false }}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

export function SiteNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-6 px-6 py-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center bg-primary text-primary-foreground">
            <span className="font-display text-lg leading-none">SH</span>
          </span>
          <span className="font-display text-xl uppercase tracking-tight text-primary">
            Sports&nbsp;Heaven
          </span>
        </Link>
        <NavLinks className="hidden items-center gap-6 md:flex lg:gap-8" />
        <div className="flex items-center gap-3">
          <span className="eyebrow hidden text-cup-red lg:inline">Full time</span>
          <Link
            to="/matches/$matchId"
            params={{ matchId: finalMatch.id }}
            className="bg-primary px-4 py-2 text-xs font-bold uppercase tracking-widest text-primary-foreground transition-transform hover:scale-[1.02]"
          >
            The Final
          </Link>
        </div>
      </div>
      <NavLinks className="flex justify-between gap-2 border-t border-ink/10 px-6 pt-3 pb-4 [&_.eyebrow]:tracking-[0.06em] [&_.eyebrow]:sm:tracking-[0.12em] md:hidden" />
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-ink/10 bg-primary text-primary-foreground">
      <div className="mx-auto max-w-[1400px] px-6 py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="display-lg">Sports Heaven</div>
            <p className="mt-3 max-w-md text-sm text-primary-foreground/70">
              The 2026 World Cup, kept match by match. An independent fan project, not affiliated
              with FIFA.
            </p>
          </div>
          <div>
            <div className="eyebrow text-cup-gold">Explore</div>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/matches" className="hover:text-cup-gold">
                  Match Center
                </Link>
              </li>
              <li>
                <Link to="/bracket" className="hover:text-cup-gold">
                  Groups and Bracket
                </Link>
              </li>
              <li>
                <Link to="/explorer" className="hover:text-cup-gold">
                  World Explorer
                </Link>
              </li>
              <li>
                <Link to="/finals" className="hover:text-cup-gold">
                  Every Final since 1930
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <div className="eyebrow text-cup-gold">2026</div>
            <ul className="mt-3 space-y-2 text-sm text-primary-foreground/70">
              <li>USA · Canada · Mexico</li>
              <li>48 Teams · 104 Matches</li>
              <li>11 June to 19 July</li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-primary-foreground/15 pt-6 text-xs text-primary-foreground/60 sm:flex-row sm:items-center">
          <span>© 2026 Sports Heaven</span>
          <span className="font-mono">
            Data ·{" "}
            <a
              href="https://github.com/openfootball/worldcup.json"
              className="underline hover:text-cup-gold"
            >
              openfootball
            </a>
            , checked against{" "}
            <a
              href="https://en.wikipedia.org/wiki/2026_FIFA_World_Cup"
              className="underline hover:text-cup-gold"
            >
              Wikipedia
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
