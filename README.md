# Cirrus Climb

**Cirrus Climb** is a booth-ready browser arcade game for the Cloud9 x JetBrains **Sky's The Limit Hackathon 2026**, Category 3 (Event Mini Game). Fans tap or click sky targets, keep a combo, and climb altitude layers before the clock runs out.

The visual language is original: blue-and-white sky, procedural clouds, stars, and rings. The project does not use Riot Games names, art, or logos, and it does not use the official Cloud9 logo.

Hackathon deadline: **12 January 2027**.

## Play

Live preview: [https://stiped-cabin-39.beacon.host/](https://stiped-cabin-39.beacon.host/)

That anonymous host stays up through **31 January 2027**. Claim it from the Beacon dashboard if the booth needs a longer-lived link, or deploy `dist/` to any static host using the steps below.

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

> **Author (Sumit Awate): confirm and edit this section before submission.**

Draft:

- **WebStorm** for TypeScript editing, npm scripts, and local preview. *[Confirm which JetBrains IDE you actually used.]*
- **[Optional] Junie / AI Assistant** for iteration notes. *[Confirm if used.]*
- No other JetBrains products were required to run the game.

## Methodology

> **Author (Sumit Awate): confirm and edit this section before submission.**

Draft:

1. Locked the booth constraints first: one input, 60fps on a mid-range laptop or tablet, attract loop, local leaderboard, original assets.
2. Implemented scoring, ranks, and leaderboard as pure TypeScript modules and covered them with Vitest before polishing the canvas.
3. Built the play loop in Canvas 2D so the game stays small, fast, and easy to host as static files.
4. Tuned spawn rate, target size, and decoy chance against altitude so the last 15 seconds feel harder without becoming unreadable on a tablet.
5. Playtested mouse and touch paths: attract → menu → countdown → climb → end screen → initials → board → restart.

## AI-powered workflow story

> **Author (Sumit Awate): confirm and edit this section before submission. Replace anything that does not match how you actually worked.**

Draft:

This repository was scaffolded and implemented with an AI coding agent (Grok / Cursor) under the author's direction. The agent proposed the Cirrus Climb loop, wrote the TypeScript modules, tests, and booth flow, and drafted this README. The author is responsible for reviewing the game feel, confirming originality, filling the JetBrains / methodology / AI sections with first-hand notes, and submitting the Devpost entry.

Suggested confirmation checklist:

- [ ] I played a full run on mouse and on a touchscreen.
- [ ] I verified the staff reset and mute toggle.
- [ ] I confirm no Riot or official Cloud9 logo assets are present.
- [ ] I updated the three placeholder sections above in my own words.

## License

MIT. See [LICENSE](LICENSE).

## Submission notes

Draft Devpost copy, methodology, and a 3-minute demo shot list live in [docs/SUBMISSION.md](docs/SUBMISSION.md).
