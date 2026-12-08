# Set Astro build concurrency to 4

Slug: astro-build-concurrency
Model: not applicable — a one-value static configuration change with no state
Acceptance:
- .kogen/intents/astro-build-concurrency/acceptance.feature
- features/steps/astro-build-concurrency__site.js

The site build renders the many note and announcement pages, and their generated social card PNGs, one at a time. Change `astro.config.mjs` so that its `build` options also set Astro's `concurrency` option to 4, leaving every other existing option (`output`, `integrations`, `trailingSlash`, `build.inlineStylesheets`) as it is. No other file changes, and the build script of `package.json` must still produce the same set of pages. Nothing is removed or replaced.

## Decisions
- The `build` object in `astro.config.mjs` gains `concurrency: 4` (the number four, not a string) next to the existing `inlineStylesheets: 'always'`; the value is a fixed constant with no setting, flag or environment variable. (decision: D1, round 1) (evidence: astro.config.mjs; package.json) (assumption: the installed Astro 7.3.1 accepts a numeric build.concurrency; a scratch build with the value 4 completed with 42 pages in about 31 s, and the string 'four' was rejected by Astro's config validation, but this was observed outside Kogen's records) (source: request)
- Every other existing option in `astro.config.mjs` (`output: 'static'`, the MDX integration, `trailingSlash: 'always'`, `build.inlineStylesheets: 'always'`) stays as it is, and no file other than `astro.config.mjs` changes. (decision: D2, round 1) (evidence: astro.config.mjs) (source: request)
- The build script of `package.json` is not changed and its output still contains `dist/index.html`, `dist/get-started/index.html`, `dist/notes/index.html` and `dist/announcements/index.html`; the acceptance runs the commands of that script in order, each program started directly, which takes roughly half a minute, within the per-step limit. (decision: D3, round 1) (evidence: package.json) (source: request)

## Source comparison
- Acceptance 1, concurrency of exactly four pages together with inlineStylesheets always, absent today, 1 or 2 rejected: addressed by scenario "The build options in the Astro configuration set a concurrency of exactly four pages".
- Acceptance 2, full build succeeds with the same pages and an implementation that drops or renames a build option or breaks the configuration is rejected: addressed by scenario "A full build still succeeds with the new setting and produces the same pages".

## Tests
- The build options set concurrency 4 and keep inlineStylesheets always and the other options: acceptance scenario loading the default export of astro.config.mjs (scenario)
- The full build exits 0 and still produces the index pages of the site, notes and announcements: acceptance scenario running the commands of the build script (scenario)

## Feasibility
- none
