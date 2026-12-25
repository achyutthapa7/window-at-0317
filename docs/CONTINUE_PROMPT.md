# Continuation Prompt

Paste the block below into a new Claude Code session, started in the project root, to resume work. It is the owner's standing instruction for continuous work. Edit the "Owner decisions" line whenever you answer an open question.

```text
Continue development of "The Window at 03:17" (project root: this directory).

1. Orient first, and do not re-plan:
   - Read CLAUDE.md, then docs/CHECKPOINT.md ("Current status" at the top says exactly where work
     stopped and how to resume).
   - Read docs/07_IMMERSIVE_EXPLORATION_SPEC.md (approved direction: explorable building, rooms,
     discoveries; roadmap CP37–CP48 in §13 and in IMPLEMENTATION_PLAN.md Stage 5b).
   - Read docs/08_REAL_ROOMS_BRIEF.md (the owner's brief of 2026-12-25: real, furnished rooms;
     not a conventional video game) and docs/ROOMS_AUDIT_AND_PLAN.md (CP49–CP56, Stage 5c).
   - Read docs/09_MASTER_BRIEF.md (the owner's master brief, approved 2026-12-25) and
     docs/AUDIT.md (CP57: why the CP51–CP56 rooms fail, the plan CP58–CP65, Stage 5d, D87).
   - Inspect the actual repository state (git status).

2. CP37–CP65 are committed; Stage 5d is complete and nothing further is approved. Start at the next checkpoint named in CHECKPOINT.md ("Current
   status"); Stage 5d (CP58 → CP65) is done; ask the owner for the next stage. Glimpse sets: `npm run art:glimpses` (D90). A rebuilt room: `python3 art/scripts/fetch_cc0.py` (CC0 models, D89), then `npm run art:room <id>`. The owner (2026-12-25): do CP59 → CP65
   one after another without stopping (no sign-off gate at CP59; keep the captures for
   review), and report only when nothing is left.
   Room art: `npm run art:room <id>` needs KTX-Software on PATH
   (export PATH="$HOME/.local/ktx-4.4.2/bin:$PATH").
   Scene review captures: ENABLE_LAB=1 npm run build, start the lab server on port 3300
   (ENABLE_LAB=1 DATABASE_URL=postgres://w0317:w0317@localhost:54317/w0317_e2e npx next start --port 3300),
   then `npm run art:angles -- art/review/cpXX`; `npm run art:posters` uses the same server.
   Room captures: `npm run art:rooms -- art/review/cpXX <space…> [--progress <json>] [--high]`
   (same server; `--high` captures high-tier features on SwiftShader).
   Budgets (07 §10): `npm run art:payload` (same server; bytes on the wire per tier, exits
   non-zero over budget) and `npm run art:texmem` (texture memory estimate from the files).

3. Standing approval: continue through everything the docs still call for that is not blocked on the
   owner (owner, 2026-12-24: "continue working until all the things in the requirements and the docs
   are completed, without stopping"), without asking between checkpoints.
   For EACH checkpoint:
   - Do only that checkpoint's scope; justify any new dependency in TECHNICAL_DECISIONS.md first.
   - Run `npm run check`, plus `npm run test:e2e` when UI, routes or behaviour change. Fix failures.
     Report only results you actually ran.
   - For scene work, take real screenshots and run the guide §15 checklist; record FPS, payload
     and draw calls.
   - Update docs/CHECKPOINT.md and TECHNICAL_DECISIONS.md.
   - Make one git commit "CPxx: <title>", ending with:
     Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
     Then push it to origin master (the owner's standing instruction, 2026-12-24).
   - Never commit secrets or .env files.
   - Leave the project runnable.
   - Kill background servers and Blender when done with them (the owner's machine gets slow).

4. Stop only when: I say stop; a product invariant would change; a tool or account is missing
   (then skip to other unblocked work first); checks fail and cannot be fixed; or context runs low
   (finish cleanly, update CHECKPOINT.md and this prompt, then stop). When stopping, give a short
   report: what was done, check results, what you need from me, and the next checkpoint.

Owner decisions so far: commit and push directly to main after each checkpoint (2026-12-24,
not production yet); keep working past CP48 through the remaining unblocked requirements (2026-12-24); real rooms per
docs/08_REAL_ROOMS_BRIEF.md, CP49–CP56 (2026-12-25); master brief docs/09_MASTER_BRIEF.md and
its audit APPROVED in full (2026-12-25, D87: window tiers A/B/C, a moving moment room, rooms up to
~3–4 MB, CC0-only models and sound, DOM twins folded in 3D mode, responses not reactions); plan approved; G2 approved; BUILDING_SPEC approved; Blender for all 3D
assets; work past G1 without stopping (G1 review still pending, polish passes 1–3 done); archive
side-list layout is a default pending review; 07 immersive exploration direction and roadmap
CP37–CP48 APPROVED (2026-12-24), including bounded 360° orbit, authored room standpoints with
look-around (no free-fly), 5 rooms (602, 404, 811, 203, 905) + stairwell + rooftop + hidden 307 via
a clue chain, fiction content written by Claude and labelled "Fiction", the discovery notebook with
no gamification, device-only progress, daily-release world echoes, and sound off by default.
Still open: the G1b review (docs/art/G1B_REVIEW.md), real-device FPS (Q15), hallway tests, licensed/CC0 audio, Sentry DSN, hosting (Q19),
Q16 production sign-in, Q11 analytics, review of CP34 texts and of the fiction.
```

## Notes for the owner

- 2026-12-24: CP03–CP12 done; G1 is pending your review (docs/art/PROTOTYPE_REVIEW.md). Post-G1 scene parts done so far: CP14, CP19, CP20 (partial), CP31, CP32.
- Usage limits are not visible to Claude. Each session stops cleanly when its context runs low, after updating CHECKPOINT.md. Paste the same block again to resume.
- To record a new decision, add it to the "Owner decisions so far" line.
