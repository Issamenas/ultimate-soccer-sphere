import { Link } from "@tanstack/react-router";

const links = [
  { to: "/", label: "Home" },
  { to: "/matches", label: "Matches" },
  { to: "/explorer", label: "Explorer" },
] as const;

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
        <nav className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="eyebrow text-primary/70 transition-colors hover:text-primary"
              activeProps={{ className: "eyebrow text-primary" }}
              activeOptions={{ exact: l.to === "/" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <span className="eyebrow hidden text-cup-red sm:inline live-dot">Live</span>
          <Link
            to="/matches"
            className="bg-primary px-4 py-2 text-xs font-bold uppercase tracking-widest text-primary-foreground transition-transform hover:scale-[1.02]"
          >
            Watch Center
          </Link>
        </div>
      </div>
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
              The next-generation home of football — built for the FIFA World Cup 2026.
            </p>
          </div>
          <div>
            <div className="eyebrow text-cup-gold">Explore</div>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/matches" className="hover:text-cup-gold">Match Center</Link></li>
              <li><Link to="/explorer" className="hover:text-cup-gold">World Explorer</Link></li>
            </ul>
          </div>
          <div>
            <div className="eyebrow text-cup-gold">2026</div>
            <ul className="mt-3 space-y-2 text-sm text-primary-foreground/70">
              <li>USA · Canada · Mexico</li>
              <li>48 Teams · 104 Matches</li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-primary-foreground/15 pt-6 text-xs text-primary-foreground/50 sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} Sports Heaven</span>
          <span className="font-mono">Data · football-data.org</span>
        </div>
      </div>
    </footer>
  );
}
