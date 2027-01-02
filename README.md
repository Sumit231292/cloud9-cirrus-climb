# Cirrus Climb

**Cirrus Climb** is a booth-ready browser arcade game for the Cloud9 x JetBrains **Sky's The Limit Hackathon 2026**, Category 3 (Event Mini Game). Fans tap or click sky targets, keep a combo, and climb altitude layers before the clock runs out.

The visual language is original: blue-and-white sky, procedural clouds, stars, and rings. The project does not use Riot Games names, art, or logos, and it does not use the official Cloud9 logo.

Hackathon deadline: **12 January 2027**.

## Play

Live game: [https://sumit231292.github.io/cloud9-cirrus-climb/](https://sumit231292.github.io/cloud9-cirrus-climb/)

This URL is auto-deployed from `main` via GitHub Actions.

Source: [https://github.com/Sumit231292/cloud9-cirrus-climb](https://github.com/Sumit231292/cloud9-cirrus-climb)

## Features

- 45–60 second reaction / aim climb with mouse **and** touch
- Altitude layers from Cloud Deck to Limitless; targets spawn faster and smaller as you rise
- Combo multiplier, speed bonus, miss penalty, and storm-cloud decoys
- Attract / idle loop for an unattended booth screen
- Instant restart, difficulty selector (Breeze / Gale / Tempest), and a seeded daily challenge
- End screen with score, altitude, rank title, and a local top-10 board with 3-letter initials (`localStorage`)
- Hidden staff control to reset the booth leaderboard
- Original Web Audio music and sound effects, plus a mute toggle
- Full-screen scaling for kiosks, laptops, and tablets
- Unit tests for scoring, ranks, daily seed, and leaderboard rules

## How to run locally

Requirements: Node.js 20+ and npm. The project opens cleanly in **JetBrains WebStorm**.

```bash
git clone https://github.com/Sumit231292/cloud9-cirrus-climb.git
cd cloud9-cirrus-climb
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

Other scripts:

```bash
npm test          # scoring and leaderboard tests
npm run build     # typecheck + production bundle in dist/
npm run preview   # serve the production build
```

### Open in WebStorm

1. **File → Open** and choose this repository folder.
2. Trust the project if prompted.
3. Open the npm tool window and run `dev`, or create a run configuration for `npm run dev`.
4. Use **Run → Run...** with `npm test` for the Vitest suite.

No extra plugins are required.

## How to deploy

Cirrus Climb is a static site. After `npm run build`, upload the `dist/` folder to any static host.

**Netlify / Cloudflare Pages / Vercel**

- Build command: `npm run build`
- Publish directory: `dist`
- Node version: 20 or newer

**GitHub Pages**

```bash
npm run build
```

Publish `dist/` (the Vite `base` is `./`, so a project subpath works).

**Booth laptop (offline)**

```bash
npm run build
npm run preview -- --host
```

Open the preview URL in the kiosk browser, then press **FULL** or `F` for fullscreen.

## Controls

| Input | Action |
| --- | --- |
| Click / tap a cloud, star, or ring | Score a hit and climb |
| Click / tap empty sky | Miss: combo breaks, time penalty |
| Click / tap a purple storm cloud | Decoy: combo breaks, larger time penalty |
| Click / tap on the attract screen | Open the menu |
| **START CLIMB** | Standard run at the selected difficulty |
| **DAILY CHALLENGE** | Seeded run shared by everyone on that calendar day |
| **SOUND** / `M` | Mute or unmute |
| **FULL** / `F` | Toggle fullscreen |
| `Enter` / `Space` | Start from attract or menu |
| `R` or **PLAY AGAIN** | Instant restart after a run |
| Letter keys on the initials screen | Enter a 3-letter tag |
| `Esc` | Return to the attract loop |

**Staff reset:** on any screen, tap the faint `v1.0.0` label **seven times** within a few seconds, then confirm **RESET BOARD**. This clears the local top-10 lists on that device only.

**Staff QA:** open `?qa=1` to shorten a run to 12 seconds while tuning a booth machine. QA runs still play normally; clear the board afterward if you do not want practice scores kept.

## Scoring (short)

- Puffs, gleams, and halos award points and altitude. Faster hits score more.
- Combo thresholds: x1.5 at 3, x2 at 5, x3 at 10, x4 at 18.
- Letting a real target expire breaks combo. Misses cost 1.15s. Storms cost 2.6s.
- Rank titles need **both** score and altitude, so a short lucky streak cannot claim the top title.

## Audio and art

All drawings are generated in Canvas 2D. Music and effects are synthesized with the Web Audio API. The Outfit typeface is bundled under the SIL Open Font License (`src/assets/fonts/OFL.txt`).

## JetBrains tools used

- **JetBrains WebStorm** for TypeScript editing, running Vite dev/build and Vitest test suites, and project configuration.
- **Junie (JetBrains AI Coding Agent)** inside WebStorm to implement combo milestone feedback (`src/game/Game.ts`, `src/game/scoring.ts`), expand Vitest coverage (`tests/scoring.test.ts`), and set up automated GitHub Pages deployment (`.github/workflows/deploy.yml`).

## Methodology

The build started from booth constraints: one input, 60fps on a mid-range laptop or tablet, an attract loop for an unattended screen, a local leaderboard, and original assets. Scoring, ranks, daily seed, and leaderboard rules were implemented as pure TypeScript modules and verified with Vitest before the canvas was polished. The play loop uses Canvas 2D and Web Audio with original drawings, synthesized music, and effects, which keeps the game small, fast, and easy to host as static files.

After the core loop was in place, Sumit iterated in **JetBrains WebStorm** with **Junie**. That pass added combo milestone feedback when a hit unlocks a new multiplier tier, expanded the scoring tests around those thresholds, and set up GitHub Pages CI/CD so every push to `main` publishes the live booth URL. Spawn rate, target size, and decoy chance were tuned against altitude so the last 15 seconds feel harder while remaining readable on a tablet. Mouse and touch paths were playtested end to end: attract → menu → countdown → climb → end screen → initials → board → restart.

## AI-powered workflow story

Cirrus Climb was built as a two-stage AI-assisted workflow. Initial scaffolding used an AI coding agent to propose the booth loop, write the TypeScript modules, tests, and booth flow, and draft the first README. Sumit then continued the work in **JetBrains WebStorm** with **Junie**, the JetBrains AI Coding Agent, to iterate on gameplay feel and ship the live build.

The concrete follow-up was combo milestone feedback. Junie added `isComboMilestone` in `src/game/scoring.ts`, surfaced a `COMBO xN!` floater from `src/game/Game.ts` when a hit unlocks a new multiplier tier, and expanded `tests/scoring.test.ts` so only the threshold hits at 3, 5, 10, and 18 count as milestones. The same WebStorm + Junie pass added `.github/workflows/deploy.yml`, which builds the Vite site and publishes it to GitHub Pages from `main`.

That split kept the useful properties of the architecture intact. Game rules stayed in pure TypeScript, canvas rendering stayed in the play loop, and Vitest covered scoring before and after the combo change. The practical benefits were faster iteration on feel, safer refactors backed by tests, and a clean separation between rules and rendering. Sumit directed the booth constraints, verified that the art and name stayed original, and tested booth usability on mouse and touch. AI accelerated implementation; the author owned the product decisions and the final playtest.

## License

MIT. See [LICENSE](LICENSE).

## Submission notes

Devpost copy, methodology, and a 3-minute demo shot list live in [docs/SUBMISSION.md](docs/SUBMISSION.md).
