# Fail the build early on broken tweet embeds

Slug: fail-fast-tweet-embed-check
Model: not applicable — a stateless command-line check of MDX files
Acceptance:
- .kogen/intents/fail-fast-tweet-embed-check/acceptance.feature
- features/steps/fail-fast-tweet-embed-check__site.js

A note or announcement that embeds a tweet with the astro-tweet component in an MDX file, but forgets the import or has a malformed tweet id, currently fails only deep inside the Astro build. Add `scripts/check-tweets.mjs`, modelled on `scripts/check-images.mjs`, and run it in the `build` script of `package.json` right after the image check (`node scripts/check-images.mjs`) and before `astro build`.

The script takes an optional content directory as its first argument (default `src/content`) and scans every `.mdx` file under the `notes` and `announcements` subdirectories of it. It prints one problem line per issue, each naming the file, and exits with status 1; when all is well it prints nothing and exits 0. An embed is valid only when the file imports the Tweet component from the astro-tweet package and every Tweet element's `id` attribute is a quoted string of digits only. Nothing is removed or replaced.

## Decisions
- scripts/check-tweets.mjs takes an optional content directory as its first argument, defaulting to src/content; it scans every .mdx file under the notes and announcements subdirectories (nested folders included, other file types and other subdirectories ignored), prints one problem line per issue naming the file path, and exits 1 when there is any issue; otherwise it prints nothing and exits 0. (decision: D1, round 1) (evidence: scripts/check-images.mjs) (source: request)
- An embed is valid only when the file imports the Tweet component from the astro-tweet package and every Tweet element's id attribute is a quoted string of digits only. A missing import is one problem line per file (naming the file and saying the Tweet import is missing); a Tweet element whose id is missing, empty, quoted with a non-digit, or not a quoted string (for example a JSX expression such as id={123}) is one problem line per element naming the file and the offending id value (or saying the id is missing). (decision: D2, round 1) (evidence: README.md; src/content/notes/i-use-yolo-mode.mdx) (assumption: a JSX expression id such as id={123} and an empty id are rejected because the request requires a quoted string of digits; exact line wording beyond naming the file, the missing import, and the offending id is the implementer's choice) (source: request)
- Only files that contain a Tweet element are checked; an MDX file with no Tweet element passes whether or not it imports Tweet. The import to accept is the default import of astro-tweet, `import Tweet from 'astro-tweet'` with single or double quotes, which is what the README and the existing notes use. (decision: D3, round 1) (evidence: README.md; src/content/announcements/introducing-stack-menu.mdx) (assumption: an MDX file with no Tweet element needs no import; the request says an embed is valid only with the import and that MDX files with no tweets are accepted) (source: request)
- The build script becomes the existing chain with `node scripts/check-tweets.mjs` inserted directly after `node scripts/check-images.mjs` and before `node scripts/check-social-titles.mjs`, so it also runs before `astro build`; all other steps keep their order. (decision: D4, round 1) (evidence: package.json) (source: request)
- The real notes and announcements are expected to use valid embeds, so the real content should pass with no arguments and the real build keeps passing; the acceptance scenario that runs the script on the real content verifies this and, if an existing article fails, the Build fixes that article's embed rather than loosening the check. (decision: D5, round 1) (evidence: src/content/notes/i-use-yolo-mode.mdx; src/content/announcements/introducing-stack-menu.mdx) (assumption: every existing MDX article under notes and announcements already imports Tweet and uses digit-only quoted ids; only a sample of them was inspected when shaping) (source: request)
- The build-wiring scenario runs `npm run build` in a temporary copy of the project (without node_modules, .git, dist, .astro and .kogen) in which a stub `astro` binary under node_modules/.bin leaves a marker file, so the scenario observes that the Astro build never started and no dist output exists without running the real Astro. (decision: D6, round 1) (evidence: package.json) (source: request)

## Source comparison
- Missing Tweet import fails with exit 1 and a line naming the file (request acceptance 1): addressed by the scenario whose name begins "Given a content directory whose notes folder holds an MDX file that uses a Tweet element but has no import".
- Non-digit or absent id rejected with the file and offending id named (acceptance 2): addressed by the scenario whose name begins "Given an MDX file that imports Tweet correctly", including an announcements file.
- Valid directory, MDX files without tweets and announcements accepted silently (acceptance 3): addressed by the scenario whose name begins "Given a content directory where every MDX file imports Tweet".
- Build stops at the tweet check before the Astro build, no dist output (acceptance 4): addressed by the scenario "Running the build script in package.json with a bad tweet embed in src/content"; the extra scenario "The real content passes and the check runs right after the image check" covers the default content directory and the exact build-script order.

## Tests
- Missing Tweet import reported with exit 1: acceptance scenario running the script on temporary content directories (scenario)
- Non-digit, empty, non-quoted or absent id reported in notes and announcements: acceptance scenario running the script on temporary content directories (scenario)
- Valid embeds, MDX files without tweets and files outside notes and announcements print nothing and exit 0: acceptance scenario running the script on temporary content directories (scenario)
- Build script stops at the tweet check before the Astro build: acceptance scenario running npm run build in a temporary project copy (scenario)
- Real content passes and the build script order is image check, tweet check, then the rest ending in astro build: acceptance scenario running the script with no arguments and reading package.json (scenario)

## Feasibility
- none
