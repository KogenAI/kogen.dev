# Fail the build early on non-string front matter

Slug: fail-fast-frontmatter-non-string-values
Model: not applicable — a stateless command-line validation of article files in a directory
Acceptance:
- .kogen/intents/fail-fast-frontmatter-non-string-values/acceptance.feature
- features/steps/fail-fast-frontmatter-non-string-values__site.js

The front matter checker `scripts/check-content.mjs` (run by the `build` script in `package.json` before the Astro build) reads `title`, `summary` and `author` as raw text, so an unquoted plain value that YAML does not read as a string passes it. The collection schemas in `src/content.config.ts` require these three fields to be strings, so Astro rejects such an article later, during the slower build. Change the checker so that, for each article file directly in the `notes` and `announcements` folders, an unquoted plain value of `title`, `summary` or `author` that YAML would not read as a string adds a problem line naming the file and the field and saying it needs quotes. The script exits 1 through its existing problem handling. Nothing is removed; existing problem lines keep their wording.

Add cases to `scripts/check-content.test.mjs`.

## Decisions
- A plain scalar (after any trailing ` #` comment is removed; not starting with a single or double quote and not a `|` or `>` block indicator) of `title`, `summary` or `author` is non-string when it is exactly one of: `~`, `null`, `Null`, `NULL`, `true`, `True`, `TRUE`, `false`, `False`, `FALSE`; a decimal integer or float with optional sign and optional exponent (such as `2026`, `-7`, `1.5`, `.5`, `1e3`); `0x` followed by hex digits; `0o` followed by octal digits; `.inf`, `-.inf`, `+.inf` or `.nan` in the YAML core-schema spellings; or when it starts with `[` or `{`. Each such value in notes or announcements adds one line `<file path>: <field> is a plain value that YAML does not read as a string and needs quotes`. (constraint: Apply to title, summary and author in both collections) (constraint: Do not flag quoted values, block or folded indicators, or text such as `Version 2`, `2026 roadmap`, `true story`, `1.2.3`) (constraint: Strip the trailing ' #' comment before judging the value) (evidence: scripts/check-content.mjs; src/content.config.ts) (assumption: The exact wording of the new line is chosen here; the request fixes only that it names the file and the field and says it needs quotes. The recognised set follows the YAML core schema; dates, `yes`/`no` and other YAML 1.1 forms are not flagged because the request does not list them) (source: request)
- The existing required-field message wins for an empty value and the existing plain-colon message wins for a value containing a colon and a space; the new non-string message is added only when neither applies, so each field yields at most one problem line. Duplicate-key, status, date and slug problems are unchanged, and every problem of every file and field is still reported in one run. (decision: D2, round 1) (evidence: scripts/check-content.mjs; scripts/check-content.test.mjs) (source: request)
- Articles in subfolders keep only their existing location problem and get no non-string problem, because the rule is limited to files directly in the collection folders. (decision: D3, round 1) (evidence: scripts/check-content.mjs; scripts/check-content.test.mjs) (source: request)
- The `package.json` build chain already runs the checker before `astro build` and is unchanged. (decision: D4, round 1) (evidence: package.json) (source: request)
- Non-string plain values of title, summary and author (null/boolean keywords, decimal/hex/octal numbers, .inf/.nan, bracket or brace openings) are reported per field with a needs-quotes message after the existing required and plain-colon checks, only for files directly in notes and announcements. (decision: D1, round 1) (constraint: Do not flag quoted values, block scalars or ordinary text) (constraint: Keep existing messages unchanged) (evidence: scripts/check-content.mjs; scripts/check-content.test.mjs; src/content.config.ts; package.json) (assumption: Recognised set follows the YAML core schema; a scratch run of the yaml package (not retained as evidence) showed 2026, true, null, ~, 1.5 and bracket openings are non-strings or errors, while Version 2 and 2026 roadmap are strings. Dates and YAML 1.1 forms are not flagged.) (source: request)

## Source comparison
- `title: 2026` unquoted in a note exits 1 and prints a line naming the file and title as needing quotes (request acceptance 1): addressed by the first scenario.
- `summary: true` and `author: null` unquoted in a published article each print a problem line and exit 1, so a title-only implementation is rejected (acceptance 2): addressed by the second scenario (an announcement, covering the second collection).
- `title: Version 2 launch`, `summary: "true"`, `author: 'null'` print nothing and exit 0; block scalars and `2026 roadmap` stay accepted (acceptance 3): addressed by the third scenario.
- `title: [Draft] intro` is flagged naming title and exits 1, the double-quoted form exits 0 (acceptance 4): addressed by the fourth scenario.
- Cases in `scripts/check-content.test.mjs`: addressed by the third scenario, which runs the test file and checks it mentions the values 2026, true, null, ~ and 1.5.
- Existing required-field and plain-colon messages and the all-problems-in-one-run behavior are kept: covered by the existing tests in `scripts/check-content.test.mjs`.

## Tests
- A plain non-string title, summary or author value (integer, float, boolean, null forms, bracket or brace opening) is reported with file, field and needs-quotes wording in both collections and exits 1: new cases in `scripts/check-content.test.mjs` and the first, second and fourth acceptance scenarios (unit)
- Ordinary text with numbers or keywords, quoted look-alikes and block indicators print nothing and exit 0: new cases in `scripts/check-content.test.mjs` and the third and fourth acceptance scenarios (unit)
- Several non-string, required and plain-colon problems across fields and files are all reported in one run, and a subfolder article reports only its location problem: new cases in `scripts/check-content.test.mjs` (unit)
- Existing problem rules (required fields, plain colon, duplicates, status, dates, nested files, slug clashes) are unchanged: the existing tests in `scripts/check-content.test.mjs` (existing)

## Feasibility
- none
