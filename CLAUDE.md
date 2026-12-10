# CLAUDE.md — thai-calendar

Thai lunar calendar as a small PWA: plain JavaScript, no dependencies, no build step.

Files: `thaical.js` (calendar engine, `globalThis.ThaiCal`), `app.js` (UI), `sw.js` (service worker),
`index.html`, `styles.css`, `manifest.webmanifest`, `icons/`, `tools/make_icons.py`, `test.js` (engine checks).

Check: `npm run check` (node syntax check of the three scripts, then `node test.js`). CI runs it on every push and PR.
Opt-in pre-push hook: `npm run hooks:install`. Reuse `esc` in `app.js` for HTML escaping; don't write another.
