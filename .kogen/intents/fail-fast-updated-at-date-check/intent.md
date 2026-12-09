# Fail the build early on an invalid updatedAt date

Slug: fail-fast-updated-at-date-check
Model: not applicable — a stateless command-line validation of article files in a directory
Acceptance:
- .kogen/intents/fail-fast-updated-at-date-check/acceptance.feature
- features/steps/fail-fast-updated-at-date-check__site.js

The front matter checker `scripts/check-content.mjs` mirrors the article schema in `src/content.config.ts`, where the optional `updatedAt` is coerced to a date. Today it only compares `updatedAt` with `publishedAt` when `updatedAt` parses, so a value that is not a valid date is silently skipped and fails the Astro build late. Change the checker so that, for every article in the notes and announcements collections, a present non-empty `updatedAt` value that is not a valid date adds a problem line naming the article file path, the field name `updatedAt` and the offending value, of the form `<file path>: updatedAt "<value>" is not a valid date`. The script then exits with status 1 through its existing problem handling. Nothing is removed; existing problem lines keep their wording, and a valid `updatedAt` that precedes a valid `publishedAt` is still reported as before.

Add coverage to `scripts/check-content.test.mjs`.

## Decisions
- A present non-empty `updatedAt` (after the existing quote and comment handling of the front matter parser) that `new Date(value)` cannot parse adds one problem line `<file path>: updatedAt "<value>" is not a valid date` for every entry of both the notes and announcements collections, whatever its status and whether or not `publishedAt` is present; the script exits 1 through the existing problem handling. An empty `updatedAt` stays unchecked and a valid one prints nothing. (constraint: Validate for both collections) (constraint: Validate even when publishedAt is absent or the entry is a draft) (constraint: Do not report valid or empty updatedAt values) (constraint: Keep existing problem wording unchanged) (evidence: scripts/check-content.mjs; src/content.config.ts; scripts/check-content.test.mjs) (assumption: The exact wording of the new line is chosen to mirror the existing publishedAt line; the request fixes only that it contains the path, the field name and the value) (source: request)
- The precedes-publishedAt comparison is kept, now run only when both dates are valid. (evidence: scripts/check-content.mjs) (source: request)
- The package.json build chain already runs scripts/check-content.mjs before astro build and is unchanged. (evidence: package.json) (source: request)
- A present, non-empty updatedAt (after the checker's existing quote and comment handling) that new Date() cannot parse adds one problem line `<file path>: updatedAt "<value>" is not a valid date` for every article in the notes and announcements collections, independent of status and of whether publishedAt is present; the script exits 1 through its existing problem handling. An empty updatedAt stays unchecked, and a valid updatedAt that precedes a valid publishedAt keeps its existing line. (decision: D1, round 1) (constraint: Validate for both collections) (constraint: Validate even when publishedAt is absent or the entry is a draft) (constraint: Do not report valid or empty updatedAt values) (constraint: Keep existing problem wording unchanged) (evidence: scripts/check-content.mjs; src/content.config.ts; scripts/check-content.test.mjs) (assumption: A scratch copy with the correct overlay passed the new scenarios and node --test; those commands are not retained evidence.) (source: request)

## Source comparison
- Note with status published, valid publishedAt and updatedAt `tomorrow` exits 1 and prints a line with path and updatedAt (request acceptance 1): addressed by the first scenario.
- Announcement with updatedAt `2026-13-45` prints path, `updatedAt` and `2026-13-45` and exits 1 (acceptance 2): addressed by the second scenario.
- Valid publishedAt 2026-10-31 and valid updatedAt 2026-11-02 print nothing about updatedAt and exit 0 (acceptance 3): addressed by the third scenario.
- Draft note without publishedAt and updatedAt `not-a-date` prints path and updatedAt and exits 1 (acceptance 4): addressed by the fourth scenario.
- Coverage in scripts/check-content.test.mjs: addressed by the third scenario, which runs the test file and checks it mentions updatedAt.

## Tests
- A present non-empty updatedAt that is not a valid date is reported with path, field and value in both collections, for drafts and without publishedAt, and exits 1: new cases in scripts/check-content.test.mjs and acceptance scenarios running the script on temporary content directories (unit)
- A valid updatedAt and an empty updatedAt print nothing and exit 0: new case in scripts/check-content.test.mjs and the third acceptance scenario (unit)
- Existing problem rules (status, publishedAt, required fields, nested files) are unchanged: the existing tests in scripts/check-content.test.mjs (existing)

## Feasibility
- none
