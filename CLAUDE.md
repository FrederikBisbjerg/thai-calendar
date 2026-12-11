# CLAUDE.md — thai-calendar

Thai lunar calendar as a small PWA: plain JavaScript, no dependencies, no build step.

Files: `thaical.js` (calendar engine, `globalThis.ThaiCal`), `app.js` (UI), `sw.js` (service worker),
`index.html`, `styles.css`, `manifest.webmanifest`, `icons/`, `tools/make_icons.py`, `test.js` (engine checks).

Check: `npm run check` (node syntax check of the three scripts, then `node test.js`). CI runs it on every push and PR.
Opt-in pre-push hook: `npm run hooks:install`. Reuse `esc` in `app.js` for HTML escaping; don't write another.

## Deploy

A push to `main` runs `ci`: `check`, then `deploy` (only if the check passed) publishes the files on the `cp` line in
`.github/workflows/ci.yml` to https://frederikbisbjerg.github.io/thai-calendar/ (decision 0002). A new app file joins
that line; `test.js` fails until it does. Read the Pages setting: `gh api repos/FrederikBisbjerg/thai-calendar/pages`
(`build_type` must be `workflow`). Check after a deploy: SHA-256 of the live files equals `origin/main`, and
`/test.js` returns 404.
