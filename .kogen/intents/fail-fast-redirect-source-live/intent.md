# Fail the build when a redirect source is live

Slug: fail-fast-redirect-source-live
Model: not applicable — a stateless command-line validation of a JSON file against article front matter files
Acceptance:
- .kogen/intents/fail-fast-redirect-source-live/acceptance.feature
- features/steps/fail-fast-redirect-source-live__site.js

`scripts/check-redirects.mjs` validates each entry of `lib/article-redirects.json`, but never asks whether the old address (the key) still belongs to a published article. `scripts/build-agent-content.py` writes static rules that send such a source's readers, Markdown copy and social card to the target, so the live article disappears.

Change `scripts/check-redirects.mjs` so that a redirect source whose collection, slug and date segment match an existing published `.md` or `.mdx` file in that collection of the content directory is reported as a problem line naming the source and that file, and the script exits 1. A source whose matching file has status `draft`, whose slug has no file in its collection, or whose date segment differs from that file's `publishedAt` date stays accepted. The script keeps its argument list, its existing problems, one line per problem on stdout and no output with exit 0 when clean; the real `lib/article-redirects.json` must keep passing, and the `build` script keeps running the redirect check before `astro build`.

Add tests for these cases to `scripts/check-redirects.test.mjs`.

## Decisions
- A source is live when its collection (`notes` or `announcements`) holds a `.md` or `.mdx` file whose base name equals the source slug, whose front matter `status` is `published`, and whose `publishedAt` first ten characters equal the source's date segment; every such file is reported, in the source's own collection only. (evidence: scripts/check-redirects.mjs; src/lib/notes.ts; scripts/check-content.mjs) (source: request)
- Front matter values are read with the same pattern, quote and trailing ` #` comment handling the script already uses for `publishedAt`; a missing `status` is not `published` (check-content treats it as draft), and a published file without a `publishedAt` has no live date, so it does not make a source live (check-content already reports that file). (evidence: scripts/check-content.mjs; scripts/check-redirects.mjs) (assumption: a missing or empty publishedAt means the file has no address, so the source is accepted) (source: request)
- The problem line contains the redirect source and the path of the matching file; other wording is free. One line per problem on stdout, exit 1; a clean run prints nothing and exits 0. (evidence: scripts/check-redirects.mjs; scripts/check-redirects.test.mjs) (assumption: wording beyond the source and file path is free) (source: request)
- Nothing is removed or replaced: the argument list, existing problems, target checks and the position of the check in the `build` script stay as they are. (evidence: scripts/check-redirects.mjs; package.json) (source: request)
- A source is live when its own collection holds a .md/.mdx file with the source slug as base name, status published, and publishedAt first ten characters equal to the source date segment; the problem line names source and file path, exit 1. (decision: D1, round 1) (constraint: Draft, missing-slug, different-date and other-collection files stay accepted) (constraint: No new setting or argument) (evidence: scripts/check-redirects.mjs; src/lib/notes.ts; scripts/check-content.mjs) (assumption: A published file without publishedAt is treated as having no live date (accepted); a scratch run in a copy showed the correct overlay passes all 4 scenarios and the existing unit test, and all 7 wrong overlays fail, but Kogen did not retain those runs.) (source: request)

## Source comparison
- Acceptance 1, published note live address rejected, naming source and file: addressed by the scenario "A redirect source that is the live address of a published note is rejected" (temporary content directory).
- Acceptance 2, published announcement rejected so a notes-only fix fails: addressed by "A redirect source that is the live address of a published announcement is rejected" using an `.mdx` announcement with a full timestamp `publishedAt`.
- Acceptance 3, accepted when the slug has no file, the file is a draft, or the file's date differs: addressed by "A source whose slug is gone from the collection is accepted", which also checks that a same-slug note does not make an announcements source live.
- Acceptance 4, repository redirects still pass and the build still reaches Astro: addressed by "The repository's own redirects still pass", running the script in the repository root and checking the `build` script order.
- Tests in `scripts/check-redirects.test.mjs`: see Tests.

## Tests
- A source that is the live address of a published note or announcement (.md or .mdx) is reported on one line naming source and file, exit 1: new test case in scripts/check-redirects.test.mjs plus the acceptance scenarios (unit)
- A source with no file, a draft file, a different-date file, or a same-slug file only in the other collection stays accepted with no output: new test case in scripts/check-redirects.test.mjs plus the acceptance scenario (unit)
- The real redirects and the build script order keep passing: acceptance scenario and the existing tests in scripts/check-redirects.test.mjs (existing)
- The check as run through the real command line on temporary content: acceptance scenarios (scenario)

## Feasibility
- none
