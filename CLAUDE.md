# CLAUDE.md — thai-calendar

Thai lunar calendar as a small PWA: plain JavaScript, no dependencies, no build step.

Files: `thaical.js` (calendar engine, `globalThis.ThaiCal`), `store.js` (rules for the saved notes, `globalThis.ThaiStore`),
`app.js` (UI), `sw.js` (service worker), `index.html`, `styles.css`, `manifest.webmanifest`, `icons/`, `tools/make_icons.py`,
`test.js` (engine and storage checks), `docs/decisions/` (one decision per file).

Check: `npm run check` (node syntax check of the scripts, then `node test.js`). CI runs it on every push and PR.
Opt-in pre-push hook: `npm run hooks:install`.

## Hard rules

- No dependencies, no build step. New files are plain JavaScript with JSDoc and `// @ts-check` (decision 0001).
- A new app file joins the `cp` deploy line in `.github/workflows/ci.yml`; a new script also joins `FILES` in `sw.js`
  (bump `CACHE`), the `<script>` tags in `index.html` and `npm run check`. `test.js` checks the deploy line.
- Notes live only in the browser: never change the key `thaical.v1` or its format without an import path for old backups.

## Shared helpers (search here before writing one)

| Helper | Where | Does |
|---|---|---|
| `esc(s)` | `app.js` | HTML escaping for every user text |
| `pref(k, v)` | `app.js` | Read, write (returns true when stored) or remove (`null`) `thaical.v1.<k>`; `k` `''` is the data itself |
| `ThaiStore.validate(d)` | `store.js` | Checks a backup file in full; `{ ok, data }` or `{ ok: false, why }` |
| `ThaiStore.clean(d)` | `store.js` | Repairs stored data at start: drops broken entries, counts them, keeps the rest |
| `ThaiStore.hasData(d)`, `backupDue(last, now, has)` | `store.js` | Backup reminder after 30 days |
| `ThaiCal.key(y, m, d)`, `keyOf(n)` | `thaical.js` | Day key `YYYY-MM-DD` |

## Storage (localStorage, this origin only)

| Key | Holds |
|---|---|
| `thaical.v1` | JSON `{ v: 2, acts: [{ id, icon, name }], log: { 'YYYY-MM-DD': [act id] }, notes: { 'YYYY-MM-DD': text ≤ 2000 } }` |
| `thaical.v1.lang`, `.view` | Language (`en`, `th`) and view (`day`, `week`, `month`) |
| `thaical.v1.lastExport` | ISO time of the last export; the reminder bar shows after 30 days |
| `thaical.v1.prev` | The data from before the last import, for "Undo last import" |
| `thaical.v1.bad` | Stored data that could not be read in full at start, kept as found |

Export is the backup file (the share sheet on phones, a download elsewhere). Import accepts only a file that passes
`validate`. Start asks the browser to keep the storage (`navigator.storage.persist`); the symbols dialog shows the answer.

## Deploy

A push to `main` runs `ci`: `check`, then `deploy` (only if the check passed) publishes the files on the `cp` line in
`.github/workflows/ci.yml` to https://frederikbisbjerg.github.io/thai-calendar/ (decision 0002). Pages source is
"GitHub Actions"; read it with `gh api repos/FrederikBisbjerg/thai-calendar/pages` (`build_type` must be `workflow`).
Check after a deploy: SHA-256 of the live files equals `origin/main`, and `/test.js` returns 404. The service worker
fetches network first, so a phone gets a new version at its next visit with a connection.
