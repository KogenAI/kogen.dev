# Fail the build early on missing local images

Slug: fail-fast-image-check
Model: not applicable — a stateless command-line check of content files against a directory listing
Acceptance:
- .kogen/intents/fail-fast-image-check/acceptance.feature
- features/steps/fail-fast-image-check__site.js

A note or announcement that references a local image with no matching file under `public/` currently surfaces only after the slow Astro build and the agent-content step, or never. Add `scripts/check-images.mjs`, modelled on `scripts/check-redirects.mjs` and `scripts/check-providers.mjs`, which finds such references in seconds, and run it in the `build` script of `package.json` right after the provider check and before `astro build`.

The script takes an optional content directory (default `src/content`) and an optional public directory (default `public`). It scans every `.md` and `.mdx` file in the `notes` and `announcements` subdirectories of the content directory for image references whose path starts with a slash and ends in png, gif, svg, jpg, jpeg or webp, both as Markdown image syntax and as the `src` of an `img` tag. It prints one line per reference naming the content file and the missing path, and exits 1 when any referenced file is absent from the public directory. It exits 0 otherwise. External http and https URLs are skipped. Nothing is removed or replaced.

## Decisions
- scripts/check-images.mjs takes optional arguments [content directory] [public directory], defaulting to src/content and public; it scans every .md and .mdx file in the notes and announcements subdirectories, prints one line per reference whose file is absent from the public directory, naming the content file path and the missing path, and exits 1 when any referenced file is absent from the public directory; it exits 0 otherwise. (decision: D1, round 1) (evidence: scripts/check-redirects.mjs; scripts/check-providers.mjs) (source: request)
- A reference is Markdown image syntax `![alt](/path.ext)` or an `img` tag with `src="/path.ext"` (double or single quotes), where the path starts with a slash and ends in png, gif, svg, jpg, jpeg or webp; references starting with http or https are never checked. A path exists when join(publicDir, path) exists. (decision: D2, round 1) (evidence: src/content/notes/i-use-yolo-mode.mdx; src/content/notes/why-i-fork-my-chatgpt-conversations.mdx; src/content/announcements/we-ve-split-our-monorepo.md) (assumption: extension matching is case-insensitive and an optional Markdown title after the path is allowed; the request does not state either) (source: request)
- The build script becomes `node scripts/check-redirects.mjs && node scripts/check-providers.mjs && node scripts/check-images.mjs && astro build && python3 scripts/build-agent-content.py`. (decision: D3, round 1) (evidence: package.json) (source: request)
- Every local image currently referenced by the real notes and announcements exists under public/, so the real build keeps passing; problem-line wording beyond naming the content file and the missing path is the implementer's choice. (decision: D4, round 1) (evidence: src/content/notes; src/content/announcements; public/notes) (assumption: exact line wording is not fixed) (source: request)

## Source comparison
- Missing Markdown image fails (request acceptance 1): addressed by scenario "A missing Markdown image fails the check".
- Missing mdx img tag src fails (acceptance 2): addressed by scenario "A missing mdx img tag source fails the check".
- Present local images and external URLs pass quietly (acceptance 3): addressed by scenario "Present local images and external URLs pass quietly".
- Build script ordering (acceptance 4): addressed by scenario "The build script runs the image check in the right order".

## Tests
- Missing Markdown image reported with exit 1: acceptance scenario running the script on temporary directories (scenario)
- Missing mdx img tag src reported: acceptance scenario running the script on temporary directories (scenario)
- Present local images and external URLs print nothing and exit 0: acceptance scenario running the script on temporary directories (scenario)
- Build script order after the provider check and before astro build: acceptance scenario reading package.json (scenario)

## Feasibility
- none
