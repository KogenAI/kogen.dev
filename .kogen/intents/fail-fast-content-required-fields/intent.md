# Fail the build early on missing article fields

Slug: fail-fast-content-required-fields
Model: not applicable — a stateless command-line validation of article files in a directory
Acceptance:
- .kogen/intents/fail-fast-content-required-fields/acceptance.feature
- features/steps/fail-fast-content-required-fields__site.js

The front matter checker `scripts/check-content.mjs` already reports bad status values, bad dates and clashing slugs for the notes and announcements folders, but it never looks at the three text fields that the article schema requires (`title`, `summary`, `author`). An entry missing one of them only fails later inside the Astro build. Extend the per-entry loop so that each of those three fields that is absent, or present with an empty or whitespace-only value after the checker's existing quote and comment handling, adds one problem line of the form `<file path>: <field> is required`, where `<file path>` is the path the checker already prints for the entry. The check applies to both collections, reports every offending field of an entry (one line per field), and exits 1 through the existing problem handling. Nothing is removed. Existing problem lines keep their wording; no other rule, option or argument changes.

Add cases for this to `scripts/check-content.test.mjs`. The one existing test there writes entries with no title, summary or author and expects exactly two problem lines, so it must be updated (give its entries the three fields) so that it keeps testing only the status and publishedAt problems.

## Decisions
- Each of title, summary and author that is absent, or empty or whitespace-only after the existing quote and comment handling of the front matter parser (fields are read through the existing `frontmatter` function, so `title: "   "`, `title: ""` and `title:` followed only by spaces all count as empty, while `summary: Text # note` is non-empty), adds one line `<file path>: <field> is required`; the check runs for every entry of both the notes and announcements folders and reports every offending field of an entry, never only the first. (evidence: scripts/check-content.mjs; src/content.config.ts) (source: request)
- The existing parsing is reused unchanged: a value that begins with `#` straight after the colon is not treated as a comment by the existing handling and so counts as non-empty; the request asks for no change to that handling. (evidence: scripts/check-content.mjs) (assumption: existing comment handling is kept exactly as it is) (source: request)
- The existing test in scripts/check-content.test.mjs is updated so its fixtures carry title, summary and author, because after this change entries without them add lines and its exact two-line expectation would otherwise fail; new cases are added there for missing, empty and blank values in both collections. (evidence: scripts/check-content.test.mjs) (source: request)
- Acceptance runs the script as a child process against temporary content directories, checks the exact line `<content dir>/<collection>/<file>: <field> is required`, runs the script on the real src/content (every real entry already holds all three fields with non-empty values) expecting exit 0 and no output, and runs `node --test scripts/check-content.test.mjs`. (evidence: src/content/notes; src/content/announcements; scripts/check-content.test.mjs) (source: request)
- The package.json build chain already runs scripts/check-content.mjs before astro build and is unchanged. (evidence: package.json) (source: request)
- Each of title, summary, author absent or empty/whitespace-only after the existing frontmatter quote/comment handling adds one line `<path>: <field> is required`, for both collections, one line per offending field. (decision: D1, round 1) (constraint: existing comment handling unchanged) (constraint: existing test updated to use complete entries) (evidence: scripts/check-content.mjs; src/content.config.ts; scripts/check-content.test.mjs) (assumption: Commands run by this session (node scripts/check-content.mjs and node --test on unchanged tree, grep of real content) are not retained evidence; a scratch copy with the correct overlay passed the new test file.) (source: request)

## Source comparison
- A note without a title line is reported (request acceptance 1): addressed by scenario "A note without a title line is reported", including that a notes entry is checked and the output has exactly the one line.
- An announcement with `summary: ""` is reported (acceptance 2): addressed by scenario "An announcement with an empty summary is reported".
- A missing author and a whitespace-only author are each reported, exactly two author lines (acceptance 3): addressed by scenario "Missing and blank authors are each reported".
- Empty or whitespace-only after quote and comment handling: addressed by scenario "A quoted whitespace-only value is reported and a trailing comment is not part of the value".
- Every field of one entry is reported: addressed by scenario "An entry missing all three fields gets one line per field".
- Cases in check-content.test.mjs, complete entries and the real content staying clean: addressed by the last scenario, which runs the test file and checks it expects the new lines.

## Tests
- A note or announcement missing title, summary or author, or holding an empty, quoted-blank or whitespace-only value, gets one `<file path>: <field> is required` line per field: new cases in scripts/check-content.test.mjs, and acceptance scenarios running the script on temporary content directories (unit)
- Complete entries and the real content produce no output and exit 0: acceptance scenario running the script on a temporary content directory and on src/content (scenario)
- Status and publishedAt problems are still reported, one line each: the existing test in scripts/check-content.test.mjs, updated to use complete entries (existing)

## Feasibility
- none
