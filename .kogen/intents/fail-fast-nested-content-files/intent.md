# Fail the build on article files in subfolders

Slug: fail-fast-nested-content-files
Model: not applicable — a stateless command-line validation of the files in a content directory
Acceptance:
- .kogen/intents/fail-fast-nested-content-files/acceptance.feature
- features/steps/fail-fast-nested-content-files__site.js

The content collections load every `.md` and `.mdx` file under the notes and announcements content folders at any depth, but the social card routes take a single path segment as the entry id, so an article file in a subfolder only breaks the Astro build late. The front matter checker `scripts/check-content.mjs` lists only the top level of each collection folder and never sees such a file. Change the checker so that every `.md` or `.mdx` file in a subfolder of the notes or announcements folder, at any depth, adds one problem line on stdout that names that file's path and says the file must sit directly in the collection folder, and the script exits 1 through its existing problem handling. A nested article file adds exactly that one line (its front matter is not checked as well). Files directly in a collection folder keep being checked as before, files that are not `.md` or `.mdx` in a subfolder are ignored, and a clean run prints nothing and exits 0. Nothing is removed and no option or argument changes.

Add cases for this to `scripts/check-content.test.mjs`.

## Decisions
- Any `.md` or `.mdx` file below a subfolder of the notes or announcements content folder, at any depth, adds one problem line `<file path>: article files must sit directly in the collection folder`, where `<file path>` is built like the path the checker already prints for entries (the collection folder joined with the relative path). Only the wording `must sit directly in the collection folder` and the file path are fixed by the request; the leading `article files` is a wording choice. (evidence: scripts/check-content.mjs; src/content.config.ts) (source: request)
- Nested files are found with a recursive directory read of the collection folder, keeping only `.md`/`.mdx` files whose directory is not the collection folder itself; a missing collection folder still yields no problem. Files directly in a collection folder go through the existing front matter, status, date and slug checks unchanged, and nested files are excluded from those checks so a nested valid article produces exactly one line. (evidence: scripts/check-content.mjs; .node-version) (assumption: Node 22.12 or newer supports readdirSync recursive with parentPath; observed only in a scratch run on Node 24 by this session, not a retained probe) (source: request)
- Non-article files in subfolders (images, `.txt`) are not reported. (evidence: src/content.config.ts) (source: request)
- The real content has no subfolders, so `src/content` stays clean; the package.json build chain already runs the script and is unchanged. (evidence: src/content/notes; src/content/announcements; package.json) (source: request)
- Acceptance runs the script as a child process on temporary content directories and on src/content, and runs `node --test scripts/check-content.test.mjs`. (evidence: scripts/check-content.test.mjs) (source: request)
- Every .md or .mdx file in a subfolder of the notes or announcements folder, at any depth, gets one problem line naming its path and saying it must sit directly in the collection folder, and the script exits 1. (constraint: files directly in a collection folder are checked as before) (constraint: non-article files in subfolders are ignored) (evidence: scripts/check-content.mjs; src/content.config.ts; scripts/check-content.test.mjs) (assumption: Commands run by this session in a scratch copy (node --test on the corrected scripts, manual runs) are not retained evidence; the exact line wording beyond the request's phrase is a choice) (source: request)
- Every .md or .mdx file in a subfolder of the notes or announcements folder, at any depth, gets one problem line naming its path and saying it must sit directly in the collection folder, and the script exits 1 (decision: D1, round 1) (constraint: files directly in a collection folder are checked as before) (constraint: non-article files in subfolders are ignored) (evidence: scripts/check-content.mjs; src/content.config.ts; scripts/check-content.test.mjs) (assumption: A scratch run on Node 24 in this session showed the corrected scripts pass; not retained evidence. The line wording beyond the request's phrase is a choice.) (source: request)

## Source comparison
- A valid note inside a notes subfolder fails the check, one line naming the nested path (acceptance 1): addressed by scenario "A valid note inside a notes subfolder fails the content check".
- A valid .mdx announcement two subfolders deep fails (acceptance 2): addressed by scenario "A valid .mdx announcement two subfolders deep fails the content check", which rejects a one-level-only, notes-only or .md-only fix.
- Non-article files in a subfolder do not fail, valid direct files stay clean (acceptance 3): addressed by scenario "Non-article files in a subfolder do not fail the content check".
- The repository's own content passes and the new test cases pass under node --test (acceptance 4): addressed by scenario "The repository's own content passes the content check".

## Tests
- A `.md` or `.mdx` file in a notes or announcements subfolder at any depth gets one line naming its path and exit 1: new cases in scripts/check-content.test.mjs, and acceptance scenarios running the script on temporary content directories (unit)
- Non-article files in subfolders and direct valid files produce no output and exit 0: new case in scripts/check-content.test.mjs and an acceptance scenario (unit)
- The real src/content stays clean: acceptance scenario running the script on src/content (scenario)
- Existing front matter, status, date and slug problems stay reported for direct files: the existing tests in scripts/check-content.test.mjs (existing)

## Feasibility
- none
