# Fail the build early on broken internal links

Slug: fail-fast-internal-article-links
Model: not applicable — a stateless command-line check of Markdown files
Acceptance:
- .kogen/intents/fail-fast-internal-article-links/acceptance.feature
- features/steps/fail-fast-internal-article-links__site.js

A note or announcement that links to another note or announcement under a dated path that no longer exists (for example after a publication date changes) currently only shows up in the finished site as a dead link, never as a build failure. Add `scripts/check-internal-links.mjs`, modelled on `scripts/check-redirects.mjs` and `scripts/check-providers.mjs`, and run it in the `build` script of `package.json` after the image check (`node scripts/check-images.mjs`) and before `astro build`. Nothing is removed or replaced.

The script takes an optional content directory as its first argument (default `src/content`) and scans every `.md` and `.mdx` file in the `notes` and `announcements` subdirectories of it for Markdown links whose target starts with `/notes/` or `/announcements/` followed by a date segment and a slug. For each such link it looks for a file named by the slug (with `.md` or `.mdx`) in the matching subdirectory whose frontmatter `publishedAt` date equals the date segment. It prints one line per broken link naming the content file and the link target, and exits 1 when any link is broken; otherwise it prints nothing and exits 0. Links to other paths, to the index pages (`/notes/`, `/announcements/`) and external URLs are ignored.

## Decisions
- scripts/check-internal-links.mjs takes an optional content directory as its first argument, defaulting to src/content, and scans the .md and .mdx files directly inside its notes and announcements subdirectories; it prints one line per broken link naming the content file path and the link target, and exits 1 when any link is broken, otherwise it prints nothing and exits 0. (evidence: scripts/check-redirects.mjs; scripts/check-providers.mjs) (source: request)
- A link is a checked internal link only when it is a Markdown inline link whose target is /notes/ or /announcements/, then a date segment of the form YYYY-MM-DD, then a slug; the target may carry a trailing slash, query or fragment, and the slug is the segment after the date. Links to the index pages, other paths (such as images under /notes/<folder>/ without a date segment) and external URLs, even if they contain a dated path, are ignored. (evidence: README.md; src/content/notes/build-your-own-harness.mdx) (assumption: only inline Markdown links of the form [text](target) are checked; reference-style definitions and raw HTML hrefs are not part of the request) (source: request)
- A link is valid only when the matching collection (notes for /notes/, announcements for /announcements/) has a .md or .mdx file named by the slug whose frontmatter publishedAt, read as its first ten characters (UTC date, so a full timestamp such as 2026-04-05T10:00:00Z gives 2026-04-05, quotes stripped), equals the date segment. A missing file, a missing publishedAt or a different date makes the link broken. (decision: D3, round 1) (evidence: scripts/check-redirects.mjs; README.md) (source: request)
- The build script becomes the existing chain with `node scripts/check-internal-links.mjs` inserted directly after `node scripts/check-tweets.mjs` and before `node scripts/check-social-titles.mjs`, so it runs after the image check and before astro build; all other steps keep their order. (decision: D4, round 1) (evidence: package.json) (source: request)
- The real notes and announcements are expected to have no broken internal links, so the configured build check keeps passing; if an existing article fails the new check, the Build fixes that article's link rather than loosening the check. (decision: D5, round 1) (evidence: src/content/notes/build-your-own-harness.mdx) (assumption: every existing dated internal link in src/content already matches its target's publishedAt; only a sample was inspected when shaping) (source: request)
- scripts/check-internal-links.mjs checks inline Markdown links /notes|announcements/YYYY-MM-DD/slug against .md/.mdx files named by the slug whose publishedAt first ten characters equal the date; prints one line per broken link and exits 1, else silent exit 0 (decision: D1, round 1) (constraint: index links, undated paths and external URLs are ignored) (evidence: scripts/check-redirects.mjs; scripts/check-providers.mjs; README.md) (assumption: Only inline links are checked; real content was run with a scratch copy of the script and passed, but the final script is built by Build.) (source: request)
- The link check is inserted directly after check-tweets and before check-social-titles in the build script (decision: D2, round 1) (evidence: package.json; features/steps/fail-fast-tweet-embed-check__site.js) (assumption: The request only requires after check-images and before astro build; the position among the intermediate checks is chosen so the tweet intent's right-after-images assertion still holds.) (source: request)

## Source comparison
- Date segment differing from the target's publishedAt is reported with exit 1 (request acceptance 1): addressed by the scenario "A link to a note whose date segment differs from the target's publishedAt is reported".
- A slug with no matching file is reported (acceptance 2): addressed by the scenario "A link to a slug with no matching file is reported".
- Valid dated links (md and mdx targets), index links and external links pass quietly (acceptance 3): addressed by the scenario "Valid dated links, index links and external links pass quietly".
- Build script order after the image check and before the Astro build (acceptance 4): addressed by the scenario "The build script runs the link check in the right order".

## Tests
- A date segment that differs from the target's publishedAt is reported with exit 1: acceptance scenario running the script on a temporary content directory (scenario)
- A link to a slug with no matching file is reported with exit 1: acceptance scenario running the script on a temporary content directory (scenario)
- Valid dated links, index links and external links print nothing and exit 0: acceptance scenario running the script on a temporary content directory (scenario)
- The build script runs the link check after the image check and before astro build: acceptance scenario reading package.json (scenario)
- The real content still builds: the configured build check (existing)

## Feasibility
- none
