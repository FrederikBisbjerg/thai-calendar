# 0001 Notes stay on the device, kept safe by a backup file

Date: 11 Dec 2026. Status: accepted (Frederik, 11 Dec 2026: option A of the correction plan).

## Context

Day notes and the activity log live only in the browser's localStorage (key `thaical.v1`). The 11 Dec 2026 audit
(TC-D1, TC-D2) found three silent routes to loss: a failed save was ignored, nothing reminded to export, and an
import checked only that `acts` was a list, so a bad file was saved and then broke the app at every start.
Frederik opens the app from the home-screen icon (his answer, 11 Dec 2026), so Safari's seven-day removal for sites
in a tab does not apply; the routes left are cleared site data, a new or reset phone, and a bad import.
Asked for a safety export on the phone before this went live, he answered "Skip it, merge anyway" (11 Dec 2026).

## Decision

- No server. The data stays on the phone; the export file is the backup.
- `store.js` holds the rules as pure functions, tested in `test.js`: `validate` checks a backup file in full
  (every key a day, every log value a list of strings, every note a string of at most 2,000 characters) before
  anything is replaced; `clean` repairs stored data at start and keeps what it can read.
- `app.js`: a failed save shows a message bar with Export (and one alert, because the bar can sit behind an open
  dialog); start asks for persistent storage and keeps unreadable data under `thaical.v1.bad`; export records
  `thaical.v1.lastExport`, dates the file name, and uses the share sheet on touch devices (on iOS a download link
  fails in a home-screen app; desktop browsers keep the download); import keeps the old data once under
  `thaical.v1.prev` for "Undo last import"; a reminder bar shows when the last export is over 30 days old.
- New files are plain JavaScript with JSDoc and `// @ts-check`, with no type-check step, until Frederik settles the
  coding-standard exception for the no-build apps (C12 in the 11 Dec correction plan). Rule 10 asks for strict
  TypeScript; this repo has no build step and no dependencies.

## Consequences

- He still has to tap Export; the file is as safe as the place he saves it (Files, iCloud Drive).
- Sync to a store (option B: a Worker with KV, or Supabase) stays open if he uses two devices or loses notes despite
  this; the import check and the failed-save message are needed there too.
- A move to another address (own domain) starts with empty storage: export before, import after.
