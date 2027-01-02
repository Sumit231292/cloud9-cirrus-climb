# Submission — Cirrus Climb

Hackathon: Cloud9 x JetBrains **Sky's The Limit** 2026  
Category: 3 — Event Mini Game  
Author: Sumit Awate  
Deadline: 12 January 2027

## Devpost title

Cirrus Climb — a 50-second sky climb for the booth

## Short description

Cirrus Climb is a one-tap arcade game for a Cloud9 event booth. Fans tap clouds, stars, and rings, dodge storm decoys, and race a short clock to see how high they can climb. It runs full-screen in the browser on a laptop or tablet, loops an attract screen when nobody is playing, and keeps a local top-10 board with 3-letter initials.

## Inspiration

The brief asked for a mini game fans can play at a booth: fast to learn, fun to watch, and themed on sky, clouds, and the slogan **Sky's The Limit**. A reaction climb fits a noisy event floor better than a long tutorial. The name and art are original; the game uses a blue-and-white sky style rather than official team or Riot assets.

## What it does

- Attract loop with a demo climb and the current booth high scores
- Standard run with Breeze / Gale / Tempest difficulty
- Daily challenge with a date seed and a rotating modifier
- Combo scoring, altitude layers, miss penalties, and storm decoys
- End screen with score, altitude, rank title, initials entry, and top-10 board
- Hidden staff reset for the next event day
- Original synthesized music and SFX with mute

## How we built it

- TypeScript, Vite, and Canvas 2D for a small static build and predictable 60fps
- Pure modules for scoring, ranks, daily seed, and leaderboard, covered by Vitest
- Web Audio API for generative music and hits — no sample libraries
- `localStorage` so a single booth device can keep the board without a server
- **JetBrains WebStorm** for TypeScript editing, Vite dev/build, Vitest, and project configuration
- **Junie (JetBrains AI Coding Agent)** inside WebStorm for combo milestone feedback, expanded scoring tests, and the GitHub Pages Actions workflow

## Challenges

- Making targets readable on a tablet while still shrinking them at high altitude
- Balancing miss penalties so wild tapping is costly but a first-time fan can still finish a run
- Keeping the attract screen lively without stealing the first tap from a waiting player

## Accomplishments

A complete booth loop: idle attract, play, results, leaderboard, instant restart, mouse and touch, original audio, and tests around the rules that decide who makes the board.

## What we learned

Event games live or die on the first five seconds. Clear targets, a visible clock, and a restart that takes one tap matter more than extra modes.

## What's next

- Optional big-screen spectator view
- Export / import of the booth board between devices
- A short staff settings panel for timer length

## Play and source

- Play: https://sumit231292.github.io/cloud9-cirrus-climb/
- Source: https://github.com/Sumit231292/cloud9-cirrus-climb
- License: MIT

## Bonus Prize (AI-Powered Workflow Story)

The Best AI-Powered Workflow Story write-up is in the README: [https://github.com/Sumit231292/cloud9-cirrus-climb#ai-powered-workflow-story](https://github.com/Sumit231292/cloud9-cirrus-climb#ai-powered-workflow-story)

---

## Methodology write-up

The build started from booth constraints. The game had to be understandable from across a table, playable with one finger, and resettable in a second. Scoring and leaderboard rules were written as pure TypeScript functions first so rank cut-lines and top-10 insertion could be tested with Vitest without the canvas. The renderer then layered sky gradients, parallax clouds, and target telegraphs (lifetime rings) in Canvas 2D so a spectator can read the board even if they are not holding the tablet. Music and effects are synthesized with Web Audio, and every drawing is original.

Difficulty is expressed as time, target radius, spawn gap, and decoy rate. Daily challenge uses a calendar seed so two fans at the same booth can compare the same sky.

After the core loop shipped, Sumit continued in **JetBrains WebStorm** with **Junie**. Junie implemented combo milestone feedback in `src/game/scoring.ts` and `src/game/Game.ts`, expanded Vitest coverage in `tests/scoring.test.ts`, and added the GitHub Pages workflow in `.github/workflows/deploy.yml` so `main` deploys to the live URL.

Testing mixed automated checks (`npm test`) with full runs on mouse and touch: attract → menu → countdown → climb → end → initials → board → play again. Staff reset and mute were checked as booth operations, as well as player features.

---

## 3-minute demo video script / shot list

Record at 1080p, landscape, game in fullscreen. Keep the cursor or finger visible.

| Time | Shot | What to say / show |
| --- | --- | --- |
| 0:00–0:15 | Attract screen, idle demo cursor popping clouds | "This is Cirrus Climb, a booth game for Sky's The Limit. When nobody is playing, the sky loops." |
| 0:15–0:30 | Tap to open the menu; show Breeze / Gale / Tempest and Daily Challenge | "One tap opens the menu. Difficulty is optional; daily challenge is the same sky for everyone that day." |
| 0:30–0:40 | Start Gale; show 3-2-1 countdown | "A run is about fifty seconds. Mouse or touch, same rules." |
| 0:40–1:20 | Gameplay: hit puffs, a star, a halo; show combo climbing and altitude layers | "Clouds are safe. Stars and rings pay more. Combo is the score multiplier." |
| 1:20–1:40 | Miss empty sky, then tap a purple storm cloud; show time drop | "Misses and storm decoys cost time. That's the risk." |
| 1:40–2:05 | Late-run smaller targets, timer in the red, last hits | "As you climb, targets get smaller and faster." |
| 2:05–2:25 | End screen: score, altitude, rank title | "The end screen gives score, altitude, and a rank. Sky's The Limit is the top title." |
| 2:25–2:45 | Enter 3-letter initials; show top-10 board | "If you make the booth board, you tag three letters. It stays on this device." |
| 2:45–2:55 | Play Again, then mute toggle | "Restart is instant. Staff can mute the cabinet." |
| 2:55–3:00 | Attract screen again | "Then the sky waits for the next fan." |

Optional B-roll: tablet portrait/landscape letterboxing, fullscreen on a laptop, staff reset confirmation (do not linger on the hidden gesture if the video is public — or show it only in a staff cut).
