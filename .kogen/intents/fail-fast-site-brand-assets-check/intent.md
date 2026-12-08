# Check the site's fixed public images early

Slug: fail-fast-site-brand-assets-check
Model: not applicable — a stateless command-line check of files against a directory listing
Acceptance:
- .kogen/intents/fail-fast-site-brand-assets-check/acceptance.feature
- features/steps/fail-fast-site-brand-assets-check__site.js

`scripts/check-images.mjs` runs before the Astro build but only checks images referenced from Markdown and MDX files under the content directory. The site code also needs four fixed public files on every build: `src/lib/social-card.ts` reads `brand/kogen-kit-black.svg` and `brand/kogen-wordmark-black.svg`, and `src/layouts/Base.astro` uses `brand/kogen-wordmark-black.svg`, `favicon.svg` and `og.png`. When one is missing the failure appears only after the Astro build has started, inside a social card render.

Extend `scripts/check-images.mjs` so that, besides the content image check it already does, it checks that each of these four files exists relative to the public directory it is given (second argument, default `public`): `brand/kogen-kit-black.svg`, `brand/kogen-wordmark-black.svg`, `favicon.svg`, `og.png`. It prints one line per missing fixed file, naming the file path relative to the public directory and the public directory, together with the existing content image lines in the same run, and exits with status 1 when any content image or any fixed file is missing; it exits 0 and prints nothing otherwise. The fixed files are looked up only in the public directory, never in the content directory, and no other file is demanded. The check runs wherever the script already runs, so `package.json` is unchanged. Nothing is removed or replaced.

Update `tests/check-images.test.mjs` so the temporary public directories in its existing tests contain the four fixed files (they would otherwise fail on the new check), and add tests for the new behaviour: a missing wordmark SVG alone, all of kit SVG, favicon and og.png missing at once reported on separate lines, all four present passing silently, and a missing fixed file reported together with a missing content image.

## Decisions
- The four fixed files are the constant list `brand/kogen-kit-black.svg`, `brand/kogen-wordmark-black.svg`, `favicon.svg`, `og.png`, each looked up as join(publicDir, path) with the public directory taken from the script's second argument (default `public`); the list is not configurable and no other file is demanded. (evidence: scripts/check-images.mjs; src/lib/social-card.ts; src/layouts/Base.astro) (source: request)
- Every missing fixed file is reported on its own output line, and fixed-file lines are printed in the same run as the existing content image lines; the check never stops at the first problem and exits 1 when any problem exists, 0 with empty output otherwise. (decision: D2, round 1) (evidence: scripts/check-images.mjs) (source: request)
- Line wording for fixed files is not fixed beyond naming the relative file path and the public directory (for example `fixed file brand/kogen-wordmark-black.svg is missing from <public directory>`); acceptance checks only that the path and the public directory appear on one line. (decision: D3, round 1) (evidence: scripts/check-images.mjs) (assumption: exact line wording is the implementer's choice) (source: request)
- The real `public/` directory already contains all four fixed files, so the build keeps passing. (decision: D4, round 1) (evidence: public; public/brand) (source: request)
- `package.json` already runs the script before `astro build`, so it needs no edit. (decision: D5, round 1) (evidence: package.json) (source: request)
- Fixed public files are a constant list of four paths checked against the script's public directory argument, reported one line each alongside content image problems; exit 1 on any problem, 0 with empty output otherwise. (decision: D1, round 1) (constraint: no setting or option for the file list) (constraint: no other files demanded) (constraint: looked up only in the public directory) (evidence: scripts/check-images.mjs; src/lib/social-card.ts; src/layouts/Base.astro; tests/check-images.test.mjs; package.json) (assumption: A scratch run of the correct script and wrong variants against a small fixture behaved as expected, but it is no evidence for the decision; exact fixed-file line wording is left to the implementer.) (source: request)

## Source comparison
- Missing wordmark SVG fails with a line naming it (request acceptance 1): addressed by scenario "Running the image check with a public directory that lacks the wordmark SVG in its brand folder fails".
- Kit SVG, favicon and og.png all missing give exactly three lines (acceptance 2): addressed by scenario "When the public directory lacks the kit SVG, the favicon and the default social image all at once, the check reports every one of them".
- All four present passes silently (acceptance 3): addressed by scenario "A public directory containing all four fixed files and a content directory with no missing images passes cleanly", which also deletes og.png and reruns to show the check is active.
- Fixed file and content image problems reported together (acceptance 4): addressed by scenario "A missing fixed file combined with a missing content image is reported together".
- Update of the temporary public directories in tests/check-images.test.mjs and new tests: covered by the Tests section.

## Tests
- A missing fixed file is reported and exits 1, including when the content has no image references: new unit-level test in tests/check-images.test.mjs running the script on temporary directories, plus the acceptance scenario (integration)
- Several missing fixed files each get their own line: new test in tests/check-images.test.mjs, plus the acceptance scenario (integration)
- All four fixed files present with clean content passes with empty output: update the existing default-directory test in tests/check-images.test.mjs and add the acceptance scenario (integration)
- A missing fixed file and a missing content image are reported together: new test in tests/check-images.test.mjs, plus the acceptance scenario (integration)
- Content image checks keep working once the temporary public directories hold the fixed files: existing tests in tests/check-images.test.mjs updated to create the four files (existing)

## Feasibility
- none
