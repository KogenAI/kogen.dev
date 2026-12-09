# Fail the build early on unresolved MDX imports

Slug: fail-fast-mdx-imports
Model: not applicable — a stateless command-line check of the import statements in MDX files
Acceptance:
- .kogen/intents/fail-fast-mdx-imports/acceptance.feature
- features/steps/fail-fast-mdx-imports__site.js

Article files in the notes and announcements content folders may import components or data with relative paths, and a wrong path currently fails only deep inside the Astro build. Add `scripts/check-mdx-imports.mjs`, modelled on `scripts/check-tweets.mjs`, with its tests in `scripts/check-mdx-imports.test.mjs`, and run it in the `build` script of `package.json` before `astro build`, next to the other check scripts.

The script takes an optional content directory as its first argument (default `src/content`), reads every `.mdx` file under its `notes` and `announcements` subfolders, finds the import statements whose source starts with `./` or `../`, and prints one line per import whose target is not an existing file, naming the article file path and the import path as written. It exits 1 when it printed any line and otherwise prints nothing and exits 0. Bare package imports such as `import Tweet from 'astro-tweet'` are ignored. A relative import must point at a file that exists exactly as written. Nothing is removed or replaced.

## Decisions
- The script takes an optional content directory as its first argument, defaulting to `src/content`, and scans every `.mdx` file under the `notes` and `announcements` subfolders, nested folders included, exactly as `scripts/check-tweets.mjs` does; a missing collection folder yields no problem; other file types are ignored. (decision: D1, round 1) (evidence: scripts/check-tweets.mjs; README.md) (source: request)
- An import is a statement that begins at column 0 of a line (the MDX rule for ESM) with `import`, optionally with a default, namespace or named clause (which may span several lines), and a quoted source; both quote kinds are accepted, and a side-effect import such as `import './x'` counts. Only sources starting with `./` or `../` are checked; every other source, such as `astro-tweet`, is ignored. (decision: D2, round 1) (evidence: scripts/check-tweets.mjs; src/content/notes/i-use-yolo-mode.mdx) (assumption: indented import lines and imports whose source is written without quotes are not treated as imports; the request only names statements with ./ or ../ sources) (source: request)
- A relative import is resolved against the directory of the article that contains it and must name an existing regular file exactly as written: no extension, index or directory probing, so `./Chart` does not resolve to `Chart.astro`. (decision: D3, round 1) (evidence: scripts/check-tweets.mjs) (assumption: a directory or an extensionless path counts as missing because the request says the file must exist exactly as written) (source: request)
- Lines inside fenced code blocks (``` or ~~~) and inside HTML comments (`<!-- -->`) or JSX comments (`{/* */}`) are not imports, so an example or commented-out line starting with import and a missing path is never reported. (decision: D4, round 1) (evidence: README.md) (assumption: HTML and JSX comments and both fence kinds are the forms of commented-out and code-fenced examples to ignore) (source: request)
- Each problem is one stdout line of the form `<article file path>: import <import path as written> does not point to an existing file`, with the article path built as the content directory joined with the collection folder and file name; one line per offending import statement, in order of collection (notes, then announcements), file name and position. Only the article path and the import path are required by the request; the remaining wording is a choice. The script exits 1 when any line was printed. (decision: D5, round 1) (evidence: scripts/check-tweets.mjs) (assumption: the line wording beyond the article path and the import path is the implementer's choice) (source: request)
- When no relative import is unresolved the script prints nothing and exits 0; the real `src/content` has only `astro-tweet` imports and stays clean. (decision: D6, round 1) (evidence: src/content/notes/i-use-yolo-mode.mdx; scripts/check-tweets.mjs) (source: request)
- The build script keeps its existing order with `node scripts/check-mdx-imports.mjs` inserted directly after `node scripts/check-tweets.mjs` and before `astro build`, so an unresolved import stops the build before Astro starts. (decision: D7, round 1) (evidence: package.json) (source: request)
- `scripts/check-mdx-imports.test.mjs` runs under `node --test` like the other `scripts/*.test.mjs` files and spawns the script on temporary content directories. (decision: D8, round 1) (evidence: scripts/check-internal-links.test.mjs) (source: request)

## Source comparison
- A missing relative import fails with exit 1 and a line naming the article and the missing path (request acceptance 1): addressed by the scenario "An article in a temporary content directory imports a relative path that does not exist", which covers `./` and `../` sources, a multi-line import, an extensionless path whose file has an extension, and a package import that stays unreported.
- An existing relative file and an astro-tweet-only article pass silently, rejecting an implementation that flags every import or every non-package import (acceptance 2): addressed by the scenario "An article imports a relative file that exists, and another only imports astro-tweet".
- A commented-out or code-fenced import-looking line is not an import, rejecting a naive line grep (acceptance 3): addressed by the scenario "A commented-out or code-fenced example line starting with import and a missing relative path sits inside an article body" with fenced (``` and ~~~), HTML-commented and JSX-commented examples.
- The build script runs the check before astro build (acceptance 4): addressed by the scenario "The scripts entry named build in package.json is read", which also checks that the real content passes and that the new test file passes under node --test.

## Tests
- Missing relative imports are reported with article path and import path, exit 1: new cases in scripts/check-mdx-imports.test.mjs and an acceptance scenario on temporary content directories (unit)
- Existing relative files and package imports print nothing and exit 0: new case in scripts/check-mdx-imports.test.mjs and an acceptance scenario (unit)
- Fenced and commented-out import lines are ignored: new case in scripts/check-mdx-imports.test.mjs and an acceptance scenario (unit)
- The build script runs the check before astro build and the real content passes: acceptance scenario reading package.json and running the script on src/content (scenario)

## Feasibility
- none
