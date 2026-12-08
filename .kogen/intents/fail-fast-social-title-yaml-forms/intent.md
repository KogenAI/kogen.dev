# Read folded and commented social card titles

Slug: fail-fast-social-title-yaml-forms
Model: not applicable — a stateless command-line check of content files
Acceptance:
- .kogen/intents/fail-fast-social-title-yaml-forms/acceptance.feature
- features/steps/fail-fast-social-title-yaml-forms__site.js

The build check `scripts/check-social-titles.mjs` reads the frontmatter title as the rest of the `title:` line, so titles written as YAML block scalars or followed by a comment are misjudged: a long folded title slips through and later throws in the social card wrapping function in `src/lib/social-card.ts`, and a short title with a trailing comment is wrongly reported. Change only the frontmatter title reader in `scripts/check-social-titles.mjs` so that:

- When the value after `title:` is a folded or literal block indicator (`>`, `>-`, `|` or `|-`), the title is the following indented lines, each trimmed, joined with single spaces.
- For an unquoted value, a trailing ` #` comment (a space, then `#`, then the rest of the line) is dropped before wrapping.
- A `#` inside a quoted value is part of the title.

The check is run as `node scripts/check-social-titles.mjs` with a content directory as its only argument. The wrapping rule, the argument, the output format (one line per failing file, exit 1) and the quiet exit 0 are unchanged. Nothing is removed.

Example: a note whose frontmatter is `title: >-` followed by two indented lines (`Alpha bravo charlie delta echo foxtrot` and `golf hotel india juliet kilo lima`) has the title `Alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima`, which needs a fourth line, so the check prints one line naming the file and exits 1.

## Decisions
- Only the frontmatter title reader in scripts/check-social-titles.mjs changes; the greedy 21-character, three-line rule and the output format stay as they are. (evidence: scripts/check-social-titles.mjs; src/lib/social-card.ts) (source: request)
- A title value that is exactly `>`, `>-`, `|` or `|-` takes the following indented lines, trimmed and joined with single spaces, as the title. (evidence: scripts/check-social-titles.mjs) (source: request)
- A value that starts with a single or double quote is a quoted value: its `#` characters are kept as part of the title, and only the unquoted case drops a trailing ` #` comment. (evidence: scripts/check-social-titles.mjs) (source: request)
- The block ends at the first non-blank line that is not indented; blank lines inside the block are ignored. (evidence: scripts/check-social-titles.mjs) (assumption: the request says only "following indented lines"; stopping at the first unindented line, which in frontmatter is the next key, is the plain YAML reading) (source: request)
- Acceptance scenarios 2 and 4 are guards that also pass on the unchanged tree; scenarios 1 and 3 fail on it. They exist to reject the plausible wrong implementations named in the request. (evidence: scripts/check-social-titles.mjs) (source: request)

## Source comparison
- Folded block title needing a fourth line fails (acceptance 1): addressed by scenario "A folded block title needing a fourth line fails the check", which also rejects reading only the first indented line.
- Folded block title fitting three lines passes quietly (acceptance 2): addressed by scenario "A folded block title that fits three lines passes quietly".
- Trailing comment on an unquoted title not counted (acceptance 3): addressed by scenario "A trailing comment on an unquoted title is not counted".
- Hash inside a quoted title kept (acceptance 4): addressed by scenario "A hash inside a quoted title is kept".

## Tests
- Block scalar titles are read from their indented lines, failing at a fourth line and passing at three: acceptance scenarios running the script on a temporary content directory (scenario)
- Trailing ` #` comments of unquoted titles are dropped, while a `#` inside a quoted title is kept: acceptance scenarios running the script on a temporary content directory (scenario)

## Feasibility
- none
