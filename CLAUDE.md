# CLAUDE.md — thai-calendar

Thai lunar calendar as a small PWA: plain JavaScript, no dependencies, no build step.

Files: `thaical.js` (calendar engine, `globalThis.ThaiCal`), `store.js` (rules for the saved notes, `globalThis.ThaiStore`),
`app.js` (UI), `sw.js` (service worker), `index.html`, `styles.css`, `manifest.webmanifest`, `icons/`, `tools/make_icons.py`,
`test.js` (engine and storage checks), `docs/decisions/` (one decision per file).

Check: `npm run check` (node syntax check of the scripts, `node test.js`, then `npm run ui`). CI runs it on every push
and PR. `npm run ui` reads `ui-check.json`: contrast of every text/ground pair in both themes (plain Node, also in CI),
and tap size of every control at 360 and 390 px in English and Thai (headless Chrome, local only; skipped in CI).
`scripts/ui-check/` is a copy from `project-template`: fix it there, then copy again.
Opt-in pre-push hook: `npm run hooks:install`.

## Hard rules

- No dependencies, no build step. New files are plain JavaScript with JSDoc and `// @ts-check` (decision 0001).
- A new app file joins the `cp` deploy line in `.github/workflows/ci.yml`; a new script also joins `FILES` in `sw.js`
  (bump `CACHE`), the `<script>` tags in `index.html` and `npm run check`. `test.js` checks the deploy line.
- Notes live only in the browser: never change the key `thaical.v1` or its format without an import path for old backups.
- `index.html` carries a CSP meta tag made with `cspMetaTag(buildCsp({ 'style-src': ["'unsafe-inline'"] }))` from
  `~/dev/project-template` `src/lib/security-headers.ts` (GitHub Pages sends no headers). It enforces: a new source
  (a font, an image host, a fetch) needs a matching directive, tested in a browser before it ships.
- Gold text uses `--gold-text` (5:1 or better); `--gold` is for borders, the moon ring and frames only. Every control is
  at least 44x44 px. A new colour pair, control state or dialog gets a line in `ui-check.json` (decision 0003).
- A UI change is looked at on phone widths 360, 390 and 430 px, in English and in Thai, before it ships.

## Yearly step (each autumn)

When the Bank of Thailand publishes next year's financial-institution holidays (notice in August), add the year to
`KNOWN` in `thaical.js` (with `KNOWN_MAX`) and its Makha, Visakha and Asalha Bucha dates to `test.js`, with the source
in a comment. Add Loy Krathong only from a published date. `official(y)` then covers that year; `npm run check` must
still pass the rule loop to `KNOWN_MAX`. 2027: notice No. 37/2569, 17 Aug 2026; Loy Krathong 2027 not yet published.

## Shared helpers (search here before writing one)

| Helper | Where | Does |
|---|---|---|
| `esc(s)` | `app.js` | HTML escaping for every user text |
| `pref(k, v)` | `app.js` | Read, write (returns true when stored) or remove (`null`) `thaical.v1.<k>`; `k` `''` is the data itself |
| `ThaiStore.validate(d)` | `store.js` | Checks a backup file in full; `{ ok, data }` or `{ ok: false, why }` |
| `ThaiStore.clean(d)` | `store.js` | Repairs stored data at start: drops broken entries, counts them, keeps the rest |
| `ThaiStore.hasData(d)`, `backupDue(last, now, has)` | `store.js` | Backup reminder after 30 days |
| `ThaiCal.key(y, m, d)`, `keyOf(n)` | `thaical.js` | Day key `YYYY-MM-DD` |
| `ThaiCal.names.softHyphens(s)` | `thaical.js` | Break points for long English words in month cells (`syllablesEn`; `test.js` lists any word missing) |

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
Check after a deploy: SHA-256 of the live files equals `origin/main`, and `/test.js` returns 404.

Service worker (`sw.js`): network first, so a phone with a good connection gets a new version at once. With a cached
copy, that copy answers when the network fails or has not replied within 3 s, and then at once for the rest of that
start (30 s); the late reply still refreshes the cache, so the update shows at the next start. Bump `CACHE` with any
change to `sw.js` or `FILES`.
