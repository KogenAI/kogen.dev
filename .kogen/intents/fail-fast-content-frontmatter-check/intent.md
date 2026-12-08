# Check article front matter before the Astro build

Slug: fail-fast-content-frontmatter-check
Model: not applicable — a stateless command-line validation of article files in a directory
Acceptance:
- .kogen/intents/fail-fast-content-frontmatter-check/acceptance.feature
- features/steps/fail-fast-content-frontmatter-check__site.js

Invalid article front matter, and two files in one collection sharing a base name, currently surface only after the Astro build starts, or not at all: the zod schema in `src/content.config.ts` does not cover duplicate base names, so two files with one id silently drop one article. Add `scripts/check-content.mjs`, modelled on `scripts/check-redirects.mjs`, and run it in the `build` script of `package.json` as `node scripts/check-content.mjs`, after `node scripts/check-social-titles.mjs` (so after the redirects, providers, agent site, images and social titles checks) and before `astro build`. Nothing is removed or replaced.

The script takes an optional content directory argument (default `src/content`). It reads the `.md` and `.mdx` files directly inside the `notes` and `announcements` subfolders of that directory (not nested folders, not other extensions) and parses each file's leading front matter block with plain string handling and no new dependency. It prints one line per problem to standard output and exits 1 when any problem exists; otherwise it exits 0 with no output.

Problems: a `status` of `published` with no `publishedAt` value; a `publishedAt` that is not a valid date; an `updatedAt` earlier than `publishedAt`; a `status` that is neither `draft` nor `published`; and a collection holding both a `.md` and a `.mdx` file with the same base name. Each line names the offending file (the duplicate line names the slug and both file names) and says what is wrong.

## Decisions
- scripts/check-content.mjs takes one optional argument, the content directory, defaulting to src/content; it inspects only .md and .mdx files directly inside the notes and announcements subfolders, prints one line per problem to stdout and exits 1, or exits 0 with no output when clean; a missing subfolder holds no files and is not a problem. (evidence: scripts/check-redirects.mjs; scripts/check-social-titles.mjs; src/content.config.ts) (source: request)
- Front matter is the leading block between a first `---` line and the next `---` line, read with string and regular-expression handling only; top-level `key: value` lines are read, surrounding single or double quotes are removed, and an unquoted value loses a trailing ` #` comment; no YAML or other dependency is added. The real content uses unquoted and double-quoted dates. (evidence: scripts/check-social-titles.mjs; src/content/notes/make-no-mistakes.md; src/content/announcements/opening-kogen.md) (source: request)
- Rules mirror src/content.config.ts: a missing status counts as draft; a published entry needs a non-empty publishedAt; a publishedAt that new Date() cannot parse is a problem (the schema coerces it with z.coerce.date, so it is reported whenever present, not only for published entries); updatedAt earlier than publishedAt is a problem, equal is allowed; an unparseable updatedAt is not reported because the request lists no such rule. (evidence: src/content.config.ts) (assumption: an invalid publishedAt on a draft is also reported, as the zod schema would fail the Astro build on it) (source: request)
- Duplicate base names are checked within one collection only: notes/x.md with notes/x.mdx is a problem, notes/x.md with announcements/x.mdx is not, because each collection's glob loader assigns ids per collection. (decision: D4, round 1) (evidence: src/content.config.ts) (source: request)
- The build script in package.json becomes `node scripts/check-redirects.mjs && node scripts/check-providers.mjs && node scripts/check-agent-site.mjs && node scripts/check-images.mjs && node scripts/check-social-titles.mjs && node scripts/check-content.mjs && astro build && python3 scripts/build-agent-content.py`. (decision: D5, round 1) (evidence: package.json) (source: request)
- Acceptance runs the script as a child process with node against temporary content directories and against the real src/content, and reads the build script string of package.json; problem-line wording is not fixed except that a line names the offending file and mentions publishedAt, status or the word precedes for the matching problem, and the duplicate line names both file names. (decision: D6, round 1) (assumption: exact message wording is the implementer's choice) (source: request)
- The check exits 0 with no output on the real src/content as it stands, which the acceptance verifies. (decision: D7, round 1) (evidence: src/content/notes; src/content/announcements) (source: request)
- scripts/check-content.mjs takes one optional content directory argument defaulting to src/content, reads only .md/.mdx files directly inside notes and announcements, prints one line per problem and exits 1, or exits 0 silently. (decision: D1, round 1) (constraint: no new dependency) (constraint: plain string handling for front matter) (evidence: scripts/check-redirects.mjs; scripts/check-social-titles.mjs; src/content.config.ts) (assumption: Message wording is the implementer's choice.) (source: request)
- Rules mirror the zod schema: missing status is draft; published needs publishedAt; unparseable publishedAt reported whenever present; updatedAt < publishedAt reported, equal allowed; duplicate base names checked per collection. (decision: D2, round 1) (evidence: src/content.config.ts; src/content/notes/make-no-mistakes.md; src/content/announcements/opening-kogen.md) (assumption: An invalid publishedAt on a draft is also reported (assumption).) (source: request)
- Build script gains node scripts/check-content.mjs after check-social-titles.mjs and before astro build. (decision: D3, round 1) (evidence: package.json) (source: request)

## Source comparison
- A published note without a date fails (request acceptance 1): addressed by scenario "A published note without a date fails".
- Invalid publishedAt and unknown status (request problem list): addressed by scenario "A published note with an invalid date or an unknown status fails".
- An update before publication is reported (acceptance 2): addressed by scenario "An update before publication is reported", including the boundary updatedAt equal to publishedAt exiting 0 with no output.
- Two formats sharing one slug (acceptance 3): addressed by scenario "Two formats sharing one slug are reported".
- Directly-inside-folders, .md/.mdx-only reading and per-collection duplicates: addressed by scenario "Valid front matter and out-of-scope files pass silently".
- Build ordering and real content (acceptance 4): addressed by scenario "The real content passes and the check runs before Astro".

## Tests
- Published without publishedAt, invalid publishedAt and invalid status are reported, one line each: acceptance scenarios running the script on temporary content directories (scenario)
- updatedAt before publishedAt is reported, equal is accepted: acceptance scenario running the script on temporary content directories (scenario)
- Same base name with .md and .mdx in one collection is reported: acceptance scenario running the script on temporary content directories (scenario)
- Valid, quoted, nested, non-markdown and cross-collection files pass silently: acceptance scenario running the script on a temporary content directory (scenario)
- Real content passes silently and the build script order: acceptance scenario running the script with no arguments and reading package.json (scenario)

## Feasibility
- none
