# Check article redirects before the Astro build

Slug: fail-fast-redirect-check
Model: not applicable — a stateless command-line validation of a JSON file against a directory listing
Acceptance:
- .kogen/intents/fail-fast-redirect-check/acceptance.feature
- features/steps/fail-fast-redirect-check__site.js

A malformed redirect entry, or one pointing at an article that does not exist, currently surfaces only after the full Astro build. Add `scripts/check-redirects.mjs`, modelled on `scripts/check-providers.mjs`, which validates `lib/article-redirects.json` against `src/content` in seconds, and run it first in the `build` script of `package.json`, in the same `&&` chain as the providers check and before `astro build`.

The script takes an optional redirects JSON path (default `lib/article-redirects.json`) and an optional content directory (default `src/content`). It prints one line per problem and exits 1, or exits 0 with no output when clean. Nothing is removed or replaced; the Python step and the Pages Function keep reading the same file.

Rules enforced: each key and value has the form `/collection/date/slug/` with a collection of `notes` or `announcements`; key and value share the same collection; the value's slug matches an existing `.md` or `.mdx` file stem in that collection's folder under the content directory; no value is also a key; no entry maps a path to itself.

## Decisions
- The check validates paths with the pattern /(notes|announcements)/YYYY-MM-DD/slug/ where the slug is lowercase alphanumerics joined by single hyphens; key and value must share the collection; the value's slug must be an existing .md or .mdx file stem in that collection's folder under the content directory; no value may also be a key; no entry may map a path to itself. (evidence: lib/article-redirects.json; scripts/build-agent-content.py) (assumption: the slug pattern is stricter than the bare 'slug' of the request; the real data passes it) (source: request)
- scripts/check-redirects.mjs takes optional arguments [redirects JSON path] [content directory], defaulting to lib/article-redirects.json and src/content; it prints one line per problem to stdout and exits 1, or exits 0 with no output when clean. An unreadable or non-object redirects file is itself reported as a problem line. (decision: D2, round 1) (evidence: scripts/check-providers.mjs) (source: request)
- The build script in package.json becomes `node scripts/check-redirects.mjs && node scripts/check-providers.mjs && astro build && python3 scripts/build-agent-content.py`; the redirect check is chained with && ahead of astro build. (decision: D3, round 1) (evidence: package.json) (source: request)
- Acceptance runs the script as a child process with node against temporary redirects files and content directories, and inspects the build script string of package.json; problem-line wording is not fixed except that lines name the offending path or target slug, and the collection-mismatch line contains the word 'collection'. (assumption: exact message wording is the implementer's choice) (source: request)
- The check validates paths with the pattern /(notes|announcements)/YYYY-MM-DD/slug/ where the slug is lowercase alphanumerics joined by single hyphens; key and value must share the collection; the value's slug must be an existing .md or .mdx file stem in that collection's folder under the content directory; no value may also be a key; no entry may map a path to itself. (decision: D1, round 1) (evidence: lib/article-redirects.json; scripts/build-agent-content.py) (assumption: Slug pattern is stricter than the request's bare 'slug'; the real data passes it.) (source: request)
- Acceptance runs the script as a child process with node against temporary redirects files and content directories, and inspects the build script string of package.json; problem-line wording is not fixed except that lines name the offending path or target slug, and the collection-mismatch line contains the word 'collection'. (decision: D4, round 1) (assumption: Exact message wording is the implementer's choice.) (source: request)

## Source comparison
- Missing target file reported (request acceptance 1): addressed by scenario "A redirect to a missing target file is reported", which also checks that .mdx targets are accepted.
- Cross-collection and malformed key reported (acceptance 2): addressed by scenario "A cross-collection or malformed redirect is reported".
- Chains and self-mapping (acceptance 3): chain addressed by scenario "A redirect chain is reported"; the self-mapping rule is stated in the contract and also exercised there.
- Real data passes and build ordering (acceptance 4): addressed by scenario "The real data passes and the check runs ahead of the Astro build". The request's wording "first" is read as: ahead of astro build, in the same && chain as the providers check.

## Tests
- Missing target file, .mdx accepted: acceptance scenario running the script on temporary files (scenario)
- Cross-collection and malformed key: acceptance scenario running the script on temporary files (scenario)
- Chain and self-mapping: acceptance scenario running the script on temporary files (scenario)
- Real data passes silently and build script order: acceptance scenario running the script with no arguments and reading package.json (scenario)

## Feasibility
- none
