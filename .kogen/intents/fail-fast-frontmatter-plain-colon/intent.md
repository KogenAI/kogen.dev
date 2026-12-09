# Fail the build early on an unquoted colon in

Slug: fail-fast-frontmatter-plain-colon
Model: not applicable — a stateless command-line validation of article files in a directory
Acceptance:
- .kogen/intents/fail-fast-frontmatter-plain-colon/acceptance.feature
- features/steps/fail-fast-frontmatter-plain-colon__site.js

The front matter checker `scripts/check-content.mjs` (run first by the `build` script in `package.json`, before the Astro build) reads `title`, `summary` and `author` leniently, so a plain, unquoted value containing a colon followed by a space passes it. Astro's YAML parser rejects such a value, so the build fails only later, inside the Astro build. Change the checker so that, for each article file directly in the `notes` and `announcements` collection folders, a `title`, `summary` or `author` value written as a plain scalar (it does not start with a single or double quote and is not a block or folded indicator) that contains a colon followed by a space, after any trailing ` #` comment is removed, adds a problem line naming the file, the field and the fact that the value needs quotes. The script then exits with status 1 through its existing problem handling. Nothing is removed; existing problem lines keep their wording.

Add cases for the new rule to `scripts/check-content.test.mjs`.

## Decisions
- For each article file directly in the notes and announcements folders, a title, summary or author value that is a plain scalar (not starting with a single or double quote, not starting with a block `|` or folded `>` indicator) and contains a colon followed by a space after any trailing ` #` comment is removed adds one problem line `<file path>: <field> is a plain value containing ": " and needs quotes`; the script exits 1 through the existing problem handling. Quoted values, block and folded indicators, values whose colon appears only inside a trailing comment, and colons not followed by a space print nothing. (constraint: Apply to title, summary and author in both collections) (constraint: Do not flag quoted, block or folded values) (constraint: Strip the trailing ' #' comment before looking for the colon) (constraint: Keep existing problem wording unchanged) (evidence: scripts/check-content.mjs; scripts/check-content.test.mjs; package.json) (assumption: The exact wording of the new line is chosen here; the request fixes only that it names the file, the field and that the value needs quotes) (source: request)
- Articles in subfolders keep only their existing location problem and get no plain-colon problem, because the request limits the rule to files directly in the collection folders. (evidence: scripts/check-content.mjs; scripts/check-content.test.mjs) (source: request)
- The package.json build chain already runs scripts/check-content.mjs before astro build and is unchanged. (evidence: package.json) (source: request)

## Source comparison
- Note with `title: Setup: a first look` exits 1 and prints a line naming the file and the title field as needing quotes (request acceptance 1): addressed by the first scenario.
- Note with `title: "Setup: a first look"` exits 0 and prints nothing (acceptance 2): addressed by the second scenario, which also runs the script test file and checks it has a needs-quotes case.
- Note with `summary: Short text # note: draft` exits 0 and prints nothing (acceptance 3): addressed by the third scenario.
- Announcement with `author: Team: Kogen` exits 1 and prints a line naming the file and the author field (acceptance 4): addressed by the fourth scenario.
- Cases in scripts/check-content.test.mjs: addressed by the second scenario.

## Tests
- A plain title, summary or author value with a colon and a space is reported with file, field and needs-quotes wording in both collections and exits 1: new cases in scripts/check-content.test.mjs and the first and fourth acceptance scenarios running the script on temporary content directories (unit)
- Double- or single-quoted values, block or folded indicators, a colon only inside a trailing comment, and a colon not followed by a space print nothing and exit 0: new cases in scripts/check-content.test.mjs and the second and third acceptance scenarios (unit)
- A plain colon in an article in a subfolder reports only its location problem: new case in scripts/check-content.test.mjs (unit)
- Existing problem rules (required fields, status, dates, nested files, slug clashes) are unchanged: the existing tests in scripts/check-content.test.mjs (existing)

## Feasibility
- none
