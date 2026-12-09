# Fail the build early on a duplicate front matter

Slug: fail-fast-duplicate-frontmatter-keys
Model: not applicable — a stateless command-line validation of article files in a directory
Acceptance:
- .kogen/intents/fail-fast-duplicate-frontmatter-keys/acceptance.feature
- features/steps/fail-fast-duplicate-frontmatter-keys__site.js

The front matter reader in `scripts/check-content.mjs` (run first by the `build` script in `package.json`, before `astro build`) keeps only the last value when an article repeats a key, so a note or announcement with two `title` lines or two `status` lines passes the early check, and the Astro build later stops on the YAML duplicate key error. Change the reader so that a key that appears more than once in one article's front matter block (the block between the opening and closing `---` lines, not the body) is reported as a problem for that file, naming the file and the key. The script then exits 1 through its existing problem handling, before `astro build` runs. The rule covers every key, not a fixed list, and applies to articles directly in the `notes` and `announcements` collection folders. Nothing is removed; existing problem lines keep their wording and are still reported in the same run.

Add cases for the new rule to `scripts/check-content.test.mjs`.

## Decisions
- A key that appears more than once as a top-level `key:` line inside one article's front matter block adds exactly one problem line per duplicated key, however many times it repeats: `<file path>: <key> is duplicated in the front matter`. The check applies to every key, not only title and summary. (constraint: One line per duplicated key, naming the file path and the key) (constraint: Not limited to a fixed list of keys) (evidence: scripts/check-content.mjs; scripts/check-content.test.mjs; package.json) (assumption: The exact wording of the new line is chosen here; the request fixes only that it names the file and the key) (source: request)
- Only the front matter block is scanned; a key-like line such as `title: again` in the body below the closing dashes is never a duplicate, so an article with each front matter key once prints nothing and exits 0. (constraint: Scan only the front matter block) (evidence: scripts/check-content.mjs) (source: request)
- The duplicate problem is added to the same problems list as the existing checks, so all problems of a file, including a repeated `updatedAt` with an otherwise valid front matter and any other required-field or date problem, are reported in one run with exit status 1. (constraint: Do not stop at the first problem; keep existing wording unchanged) (evidence: scripts/check-content.mjs; scripts/check-content.test.mjs) (source: request)
- Articles in subfolders keep only their existing location problem (and existing updatedAt date problem) and get no duplicate-key line, because they already fail on their location and the existing rules for the plain-colon check treat them the same way. (evidence: scripts/check-content.mjs; scripts/check-content.test.mjs) (assumption: The request does not say whether subfolder articles also get a duplicate line; they already fail the check, so they are left unchanged) (source: request)
- The package.json build chain already runs scripts/check-content.mjs before astro build and is unchanged. (evidence: package.json; scripts/run-checks.mjs) (source: request)

## Source comparison
- Note with two `title` lines prints a problem naming the note path and the key title as duplicated and exits 1 (request acceptance 1): addressed by the first scenario.
- Announcement whose front matter repeats `status` (draft and published) names the announcement path and the key status, exit 1; an implementation checking only title and summary fails (acceptance 2): addressed by the second scenario.
- Note with each key once and body lines such as `title: again` below the closing dashes prints nothing and exits 0; whole-file scanning fails (acceptance 3): addressed by the third scenario.
- Note with a repeated `updatedAt` and otherwise valid front matter yields one line naming the note path and exits 1 (acceptance 4): addressed by the fourth scenario, which also runs the script test file and checks it has a duplicate-key case.
- Cases in scripts/check-content.test.mjs: addressed by the fourth scenario and the unit cases.

## Tests
- A key repeated in one article's front matter block is reported once per key with the file path and the key, for any key, in both collections, and exits 1: new cases in scripts/check-content.test.mjs and the first, second and fourth acceptance scenarios running the script on temporary content directories (unit)
- A key-like line repeated only in the body below the closing dashes is not a duplicate: new case in scripts/check-content.test.mjs and the third acceptance scenario (unit)
- A duplicate key is reported in the same run as the file's other problems: new case in scripts/check-content.test.mjs and the fourth acceptance scenario (unit)
- A duplicate key in a subfolder article reports only its location problem: new case in scripts/check-content.test.mjs (unit)
- Existing problem rules (required fields, status, dates, plain colon, nested files, slug clashes) are unchanged: the existing tests in scripts/check-content.test.mjs (existing)

## Feasibility
- none
