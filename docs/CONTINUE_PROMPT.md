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

Owner decisions so far: plan approved; open-question defaults accepted unless listed here → (none yet)
```

## Notes for the owner

- **Unblock 3D work (CP03+):** install Blender and Git LFS once: `brew install --cask blender git-lfs && git lfs install`.
- **Spec approval:** CP02 produced `docs/art/BUILDING_SPEC.md`. Until you approve it, a session will treat CP03 as blocked by owner sign-off and work on independent checkpoints instead.
- To record a decision, append it to the last line of the prompt, for example: `Q14: approved as specified; Q3: keep yesterday's moment current; §5.4 approved`.
