# 0003: Gold text token, 44 px controls, and the UI check in `npm run check`

- Date: 11 Dec 2026
- Status: agreed (correction run of 11 Dec 2026: UX plan batch 1, TC-UX-02 and TC-UX-06; central fix C7)

## Decision

- Gold text uses a new token `--gold-text` (`#8a5a00` light, `#f2c14e` dark). `--gold` stays for borders, the moon
  ring and frames. `--muted` goes from `#7d6a5f` to `#76645a` so grey text passes on the three tinted grounds too.
- Every control is at least 44x44 px: header arrows, view buttons, pills, sheet and dialog buttons, links, Delete,
  the two symbol inputs.
- `npm run check` runs `npm run ui` (`scripts/ui-check/`, copied from `project-template`, its decision 0003), driven
  by `ui-check.json`: 31 text/ground pairs in both themes, and every control in 14 states (9 English, 5 Thai) at
  360 and 390 px.

## Why

The 11 Dec audit measured gold text at 2.41 to 2.81:1 (WCAG AA needs 4.5:1), grey text at 4.39 to 4.48:1 on tints,
and 26 controls under 44 px. A check in the gate keeps the next colour or button from bringing them back.

## Choices

- Plan defaults taken: `#8a5a00` (not the lighter `#8f5f00`) and `--muted: #76645a`.
- New files here are plain JavaScript with JSDoc and `// @ts-check` until central fix C12 (the coding-standard
  exception for no-build apps) is settled: the repo has no TypeScript and no dependencies.
- `[hidden] { display: none !important; }`: the check found "Undo last import" showing without an import, because
  `.pill` sets its own `display` (live since decision 0001's batch).
- The tap check needs a browser, so it runs locally (check and pre-push hook) and is skipped in CI. The contrast
  check runs in CI.
