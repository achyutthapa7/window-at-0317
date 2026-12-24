# Continuation Prompt

Paste the block below into a new Claude Code session, started in the project root, to resume work. It is the owner's standing instruction for continuous work. Edit the "Owner decisions" line whenever you answer an open question.

```text
Continue development of "The Window at 03:17" (project root: this directory).

1. Orient first, and do not re-plan:
   - Read CLAUDE.md, then docs/CHECKPOINT.md (current status + next checkpoint).
   - Read only the docs relevant to that checkpoint: its entry in docs/IMPLEMENTATION_PLAN.md and any
     docs it references (PROJECT_ARCHITECTURE, TECHNICAL_DECISIONS, DESIGN_IMPLEMENTATION_GUIDE,
     docs/art/BUILDING_SPEC.md, RISKS_AND_OPEN_QUESTIONS). The product docs 01–06 are the source of truth.
   - Inspect the actual repository state; do not trust the log blindly. Run `npm run check` before
     starting, to confirm the tree is healthy.

2. Standing approval: you may complete checkpoints one after another, in the plan's dependency order,
   without asking between them. For EACH checkpoint:
   - Do only that checkpoint's scope. No future features, no unplanned dependencies (justify any new
     dependency in TECHNICAL_DECISIONS.md first).
   - Run `npm run check`, plus `npm run test:e2e` when UI, routes or behavior changed. Fix failures.
     Report only results you actually ran.
   - For scene work, run the visual review checklist (DESIGN_IMPLEMENTATION_GUIDE §15) with real
     screenshots from /lab, and record measurements (FPS, payload, draw calls).
   - Update docs/CHECKPOINT.md: work done, files changed and why, dependencies, commands and actual
     results, issues, decisions, and the exact next checkpoint. Record any new decision in
     TECHNICAL_DECISIONS.md.
   - Make one git commit for the checkpoint ("CPxx: <title>"). Never commit secrets or .env files.
   - Leave the project runnable.

3. STOP and report (do not continue past) when any of these is true:
   - You reach an approval gate: G1 (after CP12), G2 (after CP21) or G3 (after CP35).
   - A checkpoint's acceptance criteria need owner sign-off (for example CP02's spec, CP34's policy texts).
   - A required tool or account is missing (Blender, Git LFS, hosting, DB, Turnstile, Sentry keys).
     Before stopping, first continue with any OTHER checkpoint whose dependencies are already met
     (see "Parallelizable work" in IMPLEMENTATION_PLAN.md, for example CP13, CP16, CP17, CP22), and
     note the skipped checkpoint in CHECKPOINT.md.
   - A product invariant (CLAUDE.md) would have to change, or an open question blocks the work and
     its proposed default is not clearly acceptable.
   - Checks fail and you cannot fix them within the checkpoint's scope.
   - Context is running low: finish the current checkpoint cleanly, update CHECKPOINT.md, then stop.

4. When you stop, give a short report: checkpoints completed, check results, what is blocked and
   exactly what you need from me, and the next checkpoint.

Owner decisions so far: plan approved; open-question defaults accepted unless listed here → G2 approved; Q14 approved; BUILDING_SPEC approved incl. §5.4 and one hero-room dressing for MVP; Blender and Git LFS installed; use Blender for all 3D assets (best quality). G1 pending owner review: owner said to keep working past G1 without stopping (2026-12-24), so continue the post-G1 scene parts while G1 stays open. Still open: Q-CP20 (3D window picking on the real site), Q15 real-device FPS, hallway test, Q16 production sign-in, Q11 analytics, Q17 email alerts, Q19 hosting, Sentry DSN, licensed audio (CP30), review of CP34 texts and D47/D49.
```

## Notes for the owner

- 2026-12-24: CP03–CP12 done; G1 is pending your review (docs/art/PROTOTYPE_REVIEW.md). Post-G1 scene parts done so far: CP14, CP19, CP20 (partial), CP31, CP32.
- Usage limits are not visible to Claude. Each session stops cleanly when its context runs low, after updating CHECKPOINT.md. Paste the same block again to resume.
- To record a new decision, add it to the "Owner decisions so far" line.
