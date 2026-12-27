# Sports Heaven

<img src="public/flags/ca.svg" height="16" alt="Canada"> <img src="public/flags/mx.svg" height="16" alt="Mexico"> <img src="public/flags/us.svg" height="16" alt="United States">

I started this site while the 2026 World Cup was being played. The live scores are gone now, so I
rebuilt it as the place to look back: every match can be replayed on its own clock, every team has
a path you can follow, and the whole thing runs on a dataset stored in this repository, so there is
no API key to find and no feed to go quiet.

**[sports-heaven.vercel.app](https://sports-heaven.vercel.app)**

![Home page with the headline, 308 goals, 104 matches and Spain as champions](docs/home.png)

## Replay a match

Press play or drag the clock. The score changes when the goal went in, stoppage time included, and
the story underneath fills in with it. This is Argentina against Cape Verde, level twice before an
own goal in the 111th minute settled it.

![Match clock running through Argentina 3-2 Cape Verde](docs/replay.gif)

## Follow a team

Point at any team in the bracket to light up its road; click to keep it lit. The page address changes
with it, so `/bracket?team=ESP` opens on Spain's five knockout wins. The twelve group tables are below.

![Bracket with Spain's route to the final highlighted](docs/bracket.png)

## Spin the globe

Choose a country to see its results, scorers and 26 players, with arcs from home to each stadium it
played in. Switch to stadiums to see what each of the 16 hosted.

![Globe showing Morocco's trip across North America](docs/explorer.png)

## Where the numbers come from

The raw files are in [`data/source`](data/source). [`scripts/build-data.mjs`](scripts/build-data.mjs)
turns them into what the app loads, and writes nothing if a check fails:

- goals must add up to the half-time, 90-minute and final score of all 104 matches
- every scorer must be in the squad he played for, own goals included
- the twelve group tables, worked out from the results, must match the official order
- a team can only appear in a knockout round if it won the one before
- totals must come to 308 goals and 6,810,966 spectators

Results, goals and squads come from [openfootball](https://github.com/openfootball/worldcup.json)
(public domain). I compared them with the match reports cited on
[Wikipedia](https://en.wikipedia.org/wiki/2026_FIFA_World_Cup), which also gave the attendances. Five
goal minutes, one half-time score and some spellings were different; each fix is listed in
[`corrections.json`](data/source/corrections.json).

## Run it

With [Bun](https://bun.sh), which uses the versions in the lockfile:

```bash
git clone https://github.com/Issamenas/ultimate-soccer-sphere.git
cd ultimate-soccer-sphere
bun install
bun run dev
```

`npm install` and `npm run dev` work too. The terminal prints the local address.

| Command         | What it does                                      |
| --------------- | ------------------------------------------------- |
| `bun run build` | Production build                                  |
| `bun run data`  | Check the source files and rebuild `src/data`     |
| `bun run lint`  | ESLint and Prettier                               |

## Find your way around

```
data/source/              raw tournament files and corrections
scripts/build-data.mjs    checks them and writes src/data
src/lib/worldcup.ts       scores, bracket, scorers, dates
src/lib/use-replay.ts     the match clock
src/components/           globe, match card, flags, navigation
src/routes/               one file per page
```

React 19 and TypeScript on [TanStack Start](https://tanstack.com/start), Tailwind CSS 4, and
[react-globe.gl](https://github.com/vasturiano/react-globe.gl) for the globe.

## Credits

Flags from [flag-icons](https://github.com/lipis/flag-icons) (MIT). Globe texture from
[three-globe](https://github.com/vasturiano/three-globe) (MIT). This is a fan project and has no
connection to FIFA.
