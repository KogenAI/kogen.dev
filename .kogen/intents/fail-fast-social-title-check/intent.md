# Fail the build early on long social card titles

Slug: fail-fast-social-title-check
Model: not applicable — a stateless command-line check of content files
Acceptance:
- .kogen/intents/fail-fast-social-title-check/acceptance.feature
- features/steps/fail-fast-social-title-check__site.js

The social card title wrapper in `src/lib/social-card.ts` throws when a note or announcement title needs more than three lines at 21 characters per line, but only midway through the Astro build. Add `scripts/check-social-titles.mjs`, in the style of `scripts/check-images.mjs`, which finds such titles in seconds, and run it in the `build` script of `package.json` right after `scripts/check-images.mjs` and before `astro build`.

The script takes an optional content directory argument (default `src/content`). It reads the frontmatter `title` value, with surrounding single or double quotes removed, of every `.md` and `.mdx` file under the `notes` and `announcements` subdirectories. It applies the same greedy wrapping rule as the wrapping function in `src/lib/social-card.ts`: split on whitespace, start a new line when adding the word would pass 21 characters, and fail when a fourth line would be needed. It prints one line per failing file naming the file path and the title, and exits 1 if any file fails; otherwise it prints nothing and exits 0. Nothing is removed or replaced; the wrapping function itself is unchanged.

## Decisions
- scripts/check-social-titles.mjs takes an optional content directory argument defaulting to src/content, reads the frontmatter `title` of every .md and .mdx file under the notes and announcements subdirectories, prints one line per failing file naming the file path and the title, and exits 1 if any file fails; otherwise it prints nothing and exits 0. (evidence: scripts/check-images.mjs) (source: request)
- The check applies the same greedy rule as wrapTitle: split on whitespace, a word starts a new line when the current line length plus the word length plus one would exceed 21, and a fourth line means failure. (evidence: src/lib/social-card.ts) (source: request)
- Surrounding single or double quotes of the title value are removed before wrapping, so quote characters never count towards line length. (assumption: the request states this rule; no tracked file shows how quoted frontmatter titles are parsed, so quote removal is implemented by the script itself) (source: request)
- The build script becomes `node scripts/check-redirects.mjs && node scripts/check-providers.mjs && node scripts/check-agent-site.mjs && node scripts/check-images.mjs && node scripts/check-social-titles.mjs && astro build && python3 scripts/build-agent-content.py`. (evidence: package.json) (source: request)
- Line wording beyond naming the file path and the title is the implementer's choice; a missing directory, or a file without a frontmatter title, is skipped silently, as scripts/check-images.mjs skips missing directories. (evidence: scripts/check-images.mjs) (assumption: skipping files without a title and missing directories is acceptable; the request does not state it) (source: request)
- The third scenario keeps the double-quoted title from the request and also includes a single-quoted title of six ten-letter words (exactly three lines of 21 characters without quotes), so that counting the quote characters is observable at the 21-character boundary; the first scenario also includes a short title of four twelve-letter words that needs four lines. (assumption: extra fixtures beyond the request's Details are acceptable to make the acceptance discriminating) (source: request)
- scripts/check-social-titles.mjs takes an optional content directory (default src/content), reads frontmatter title of .md/.mdx files under notes and announcements, prints one line per failing file with path and title, exits 1 on any failure, else prints nothing and exits 0. (decision: D1, round 1) (evidence: scripts/check-images.mjs) (assumption: Line wording beyond path and title is the implementer's choice.) (source: request)
- Wrapping rule matches wrapTitle: greedy, 21 characters, whitespace split, fourth line means failure. (decision: D2, round 1) (evidence: src/lib/social-card.ts) (source: request)
- Surrounding single or double quotes are stripped from the title before wrapping. (decision: D3, round 1) (assumption: The request states this rule; no tracked file shows how quoted frontmatter titles are parsed.) (source: request)
- The build script gains node scripts/check-social-titles.mjs between check-images.mjs and astro build. (decision: D4, round 1) (evidence: package.json) (source: request)
- Missing directories and files without a frontmatter title are skipped silently. (decision: D5, round 1) (evidence: scripts/check-images.mjs) (assumption: The request does not state how missing directories or titles are handled.) (source: request)
- Scenario 3 keeps the request's double-quoted title and adds a single-quoted boundary title; scenario 1 adds a short title of long words. (decision: D6, round 1) (assumption: Extra fixtures beyond the request's Details are assumed acceptable.) (source: request)

## Source comparison
- A title needing a fourth line fails (acceptance 1): addressed by scenario "A title needing a fourth line fails", with the request's title plus a short title of four twelve-letter words.
- A title fitting three lines passes quietly (acceptance 2): addressed by scenario "A title fitting three lines passes quietly" with the note and the .mdx announcement from the request.
- A quoted title is judged without its quotes (acceptance 3): addressed by scenario "A quoted title is judged without its quotes" with the request's double-quoted title and an added single-quoted boundary title (D6).
- Build script order (acceptance 4): addressed by scenario "The build script orders the title check correctly".

## Tests
- Title needing a fourth line is reported with file path and title and exits 1, including short titles with long words: acceptance scenario running the script on a temporary content directory (scenario)
- Titles fitting three lines print nothing and exit 0: acceptance scenario running the script on a temporary content directory (scenario)
- Surrounding quotes are not counted: acceptance scenario running the script on a temporary content directory (scenario)
- Build script order after check-images.mjs and before astro build: acceptance scenario reading package.json (scenario)

## Feasibility
- none
