# 0002 Deploy to GitHub Pages from CI, after the check

Date: 11 Dec 2026. Status: accepted (default of the 11 Dec 2026 correction plan, TC-D3; coding standard rule 13).

## Context

Pages published branch `main`, folder `/`, on every push ("Deploy from a branch", `build_type: legacy`). The build
started in parallel with `ci` (10 Dec 2026: 05:54:24 and 05:54:25 UTC), so a commit that failed `npm run check`
still went live, and the service worker then cached the broken files on the phone. The site also served files
that are not the app: `test.js`, `package.json`, `CLAUDE.md`, `scripts/hooks/pre-push`.

## Decision

- `.github/workflows/ci.yml` has a `deploy` job: `needs: check`, push to `main` only, permissions `pages: write`
  and `id-token: write`, environment `github-pages`. It copies the app files to `_site` with one `cp` line (the
  deploy list), then uploads and deploys the Pages artifact.
- `test.js` reads that `cp` line: every file `sw.js` caches, every file `index.html` loads and every manifest icon
  must be in it and exist; `test.js`, `package.json`, `CLAUDE.md`, `scripts/`, `docs/` and `tools/` must not.
- Concurrency: push and pull-request runs no longer cancel each other; on `main` a running deploy is never cancelled.
- Repository setting: Pages source "GitHub Actions" (`build_type: workflow`), set with
  `gh api -X PUT repos/FrederikBisbjerg/thai-calendar/pages -f build_type=workflow` on 11 Dec 2026. The setting
  lives in GitHub; this file and the Deploy section of `CLAUDE.md` are its record in git.
- Branch protection is left to the central decision of the correction run.

## Consequences

- A new app file must join the `cp` line; the check fails until it does.
- Undo in one step: `gh api -X PUT repos/FrederikBisbjerg/thai-calendar/pages -f build_type=legacy
  -f "source[branch]=main" -f "source[path]=/"` (Settings, Pages, Source, "Deploy from a branch"), which also
  publishes the non-app files again.
- TimeZones shares the address and the same Pages setup (TZ-D2); the same workflow pattern serves it.
