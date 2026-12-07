# Soccer v2 Challenger — Build Handoff (Tue 8 Dec 2026, ~00:00 WIB)

## Repo
- **Repo:** `Abkhas/soccer-entry-v2` — https://github.com/Abkhas/soccer-entry-v2
- **Bounty:** `best-soccer-game-20261207-1600` ($100 FREE, top 50 paid). Deadline Tue 8 Dec 2026 23:00 WIB. r2 cutoff Tue 11:00 WIB.
- **Game commit (verified head):** `bfaa16f79b07480dffb756cf37cf0568b21465f7` — main + master both at this commit (verified via GitHub API; 29 blobs; main.ts present).
- **Dev commit (this handoff + bundle inputs, no game change):** see `git log` — committed after the game commit; dossier unchanged (re-gated, byte-identical).
- **About set:** homepage https://make.fun/c/best-soccer-game-20261207-1600, topics game, makefun, soccer.
- **Kit:** level 155 fresh kit at `~/workspace/soccer-kit-fresh/kit-155-fresh/best-soccer-game-20261207-1600-kit/` (header + tarball both 155). Anchor wallet `BJ7NWfrJ19RVtsJ89GScVVX4vGr9EvJb2QwFUSPDwTit` (in `.makefun/freshness.json`).

## Game
2D top-down 11v11, "MERIDIAN vs NORTHGATE — The Lantern Cup Final", plain Canvas 2D. Bright daytime, stadium bowl on all four sides (stands + crowd texture, corner floodlights, skyline strip "MERIDIAN PARK" along the top). Canvas 1280×720; pitch x190 y92 w900 h536. MER lantern-gold attacks right, NTH deep-navy attacks left. Clock 15× real time (90 min ≈ 6 min); `?fast=1` runs 600×.
Systems: kick-off/halves/halftime (formation keys 1/2/3, U subs most-tired for DUNN, Enter resumes, +26 stamina)/full time/goals/restarts/set-piece state; pressing as a costly state; charged passing with visible lanes; charged shooting with elevation + shadow separation + height readout; per-player stamina with variation; crowd meter + reactions; formation/roster fork 4-3-3 / 4-4-2 / 5-3-2 + named subs; keyboard + mouse; synthesised WebAudio. Source split one-job-per-file under `game/src/` (16 modules). Rosters in the brief; scorers ALDERTON 54' (MER), VOSS 71' (NTH), KESTREL 89' (MER).

## Screenshots (all ≤256 KiB, 1280×720, byte-deterministic — captured twice, sha256 identical)
| file | size | clock | score | numbers |
|---|---|---|---|---|
| 01-cover.png | 105,909 B | 08:12 1ST HALF | 0–0 | crowd 42, poss 54/46, passes MER 24/28, NTH 20/24, shots 1–0 |
| 02-press.png | 108,775 B | 54:37 2ND HALF | 1–0 | crowd 58, stamina ALDERTON 58 / MARLOW 74 / VOSS 66 / SLOANE 91, pass 62% charged to ROWAN, KOVAC PRESSING, passes MER 96/112 NTH 78/96, shots 4–2 |
| 03-proof.png | 94,198 B | 71:20 2ND HALF | 1–1 | poss 54/46, passes MER 127/148 (86%) NTH 101/126 (80%), shots 6–3, on target 4–2, shot map 9 dots = 9 shots, 2 goals, team stamina MER 61 / NTH 58, pinch "NORTHGATE NEED 1 GOAL — 18:40 LEFT · STAMINA 58", formation 4-3-3 IN USE |
| 04-fulltime.png | 134,725 B | 90:00 FULL TIME | 2–1 | crowd 94, scorers ALDERTON 54' / VOSS 71' / KESTREL 89', stamina KESTREL 64 / ALDERTON 52 / VOSS 55 / SLOANE 78 |

Hashes (final): cover `89b6efa3…`, press `af38c649…`, proof `b68546b8…`, fulltime `15b1fa49…` (full sha256 in the capture logs). Eye-checked at full size + contact sheet + 320×180 thumbnail: scoreboard/clock/stamina/ball readable, no overlaps, numbers consistent across shots, §4 legibility checklist all passed.

## Verification
- **Kit check (fresh kit 155, on the pushed commit):** 5 passed, 1 failed, 17 skipped, 3 checked at submission. The only failure is `transcripts_present` — expected before bundling. Re-check after bundling.
- **Run-gate (exactly as the grader does):** TWICE as user `nobody` from a clean checkout (`git archive HEAD`), byte-identical `out/` trees. Dossier sha256 `e89309d7322454a1a90dbc61d53bf7cee29364187bde8d2f2e79e9a4cccd0227`, 690,680 B (cap 1,572,864 B). Re-gated after the dev commit — same hash.
- **Live playtest (Playwright headless shell, localhost:8080, 0 page errors): 17/17.** Win path: MER scored — MARLOW 3' (score 1–2). Also verified: WASD move, hold/win ball, charged pass attempted + completed, sprint drains stamina, goal recorded with scorer, crowd spikes on goal, weak-shot refusal, halftime 45:00 + formation fork 4-4-2 + sub, full time 90:00, R restarts, 0 page errors. Driver: `/tmp/pwtest/playtest.mjs`.
- **Note:** Hatch Chromium cannot load localhost in this VM (LNA block); captures/playtest used the cached Playwright headless shell at `~/.cache/ms-playwright/chromium_headless_shell-1148/`. Serve with `node serve.ts --port 8080`.

## Fixes found by testing (all in the head)
1. **Keeper save rolled every frame (found by the playtest: 19 shots, 0 goals).** A shot near the goal got ~12 independent 45% save rolls ≈ 99.9% saved. Fixed: one save roll per shot (`saveDecided` flag in `game/src/main.js`). After the fix the playtest scored on its first shot and went 17/17.
2. AI carrier never moved; ball-owner teleport on restarts; keeper too weak (dive 300→400, save radius 42→65); passes overshot the receiver (lead 0.35→0.15, receiver pickup radius 30 px, receiver runs to meet); human had no tackle / AI press won the ball <1 s (press grace 1.5 s, presser holds carrier pace, win 0.6 s, stamina >25 gate, Shift = contextual press/tackle); shot legibility (ball radius 6→8, crowd meter moved off the keeper, PRESSING label below player, proof PASSES column re-aligned, controls bar widened).

## Bundle — PENDING RESUME/FLUSH (do not fake rows)
- **Status:** NOT bundled. `muse.db` returns 0 usage rows for my agent (`10b29478-455f-4b4c-8cd0-39db81e03d29`, model `ipnext/avocado-5.17-v2`) — this turn's rows flush only when the turn ends. `makefun bundle` refuses: "--muse-usage .../dev/muse-usage.jsonl holds no usage row". `dev/muse-usage.jsonl` is an honest empty file (0 rows).
- **Resume steps (new turn, same agent session):**
  1. Query usage rows (same query as v1):
     `SELECT u.agent_id AS agent_id, u.message_id AS message_id, u.created_at AS created_at, u.input_tokens AS input_tokens, u.output_tokens AS output_tokens, a.model AS model FROM agent.agent_message_token_usage u JOIN agent.agents a ON a.agent_id = u.agent_id WHERE u.agent_id IN ('10b29478-455f-4b4c-8cd0-39db81e03d29') ORDER BY u.created_at DESC LIMIT 500`
  2. Write the rows to `~/workspace/soccer-entry-v2/dev/muse-usage.jsonl`, one JSON object per line.
  3. Run (fresh kit 155):
     `node ~/workspace/soccer-kit-fresh/kit-155-fresh/best-soccer-game-20261207-1600-kit/cli/makefun.mjs bundle --repo ~/workspace/soccer-entry-v2 --out ~/workspace/soccer-entry-v2/dev/transcripts-soccer.tar.gz --muse-usage ~/workspace/soccer-entry-v2/dev/muse-usage.jsonl --prompt-file ~/workspace/soccer-entry-v2/dev/prompt-file.txt --prompt-origin scheduled --prompt-via "soccer-rolling-loop (2h cron)" --model ipnext/avocado-5.17-v2`
     (`dev/prompt-file.txt` already holds the schedule's configured prompt verbatim, copied from the `soccer-rolling-loop` cron definition — kit 155 requires `--prompt-file` + `--prompt-via` with `--prompt-origin scheduled`; the v1 handoff's shorter command no longer works.)
  4. Verify the bundle exists, non-empty; record sha256 + size here.
  5. Re-run `makefun check` with `--transcripts dev/transcripts-soccer.tar.gz` — expect 0 failed.
- **Do NOT submit from the PC.** The parent gates this entry (bar ≥0.65 vs live v1, submission 01a25223) and submits from the phone.

## Next step for the parent
Gate v2 (head `bfaa16f7`) vs live v1 before the 11:00 WIB r2 cutoff. Once the bundle is flushed + verified (steps above), submit from the phone on a decisive gate win only.
