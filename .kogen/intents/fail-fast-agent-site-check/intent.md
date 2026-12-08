# Check the agent site config before the Astro build

Slug: fail-fast-agent-site-check
Model: not applicable — a stateless command-line check of one JSON file
Acceptance:
- .kogen/intents/fail-fast-agent-site-check/acceptance.feature
- features/steps/fail-fast-agent-site-check__site.js

The `build` script in `package.json` reads `agent-site.json` only in its last step (`python3 scripts/build-agent-content.py`), which crashes with a bare KeyError when `origin`, `name`, `description` or `whenToUse` is missing, after the whole Astro build has run. Add `scripts/check-agent-site.mjs`, modelled on `scripts/check-providers.mjs`, which validates that file in milliseconds, and run it in the `build` script right after `scripts/check-providers.mjs` and before `astro build`. Add `scripts/check-agent-site.test.mjs` in the style of `scripts/check-redirects.test.mjs`. Nothing is removed or replaced.

The script takes an optional path to the config file as its first argument (default `agent-site.json`). It prints one line per problem and exits 1 when the file cannot be read or parsed, when `origin` is not an absolute https URL with no trailing slash, or when `name`, `description` or `whenToUse` is missing or blank. It exits 0 and prints nothing when the file is valid.

## Decisions
- scripts/check-agent-site.mjs takes an optional config path (default agent-site.json) as its first argument; it prints one line per problem to stdout and exits 1 when the file cannot be read or parsed (one line), when origin is not an absolute https URL with no trailing slash, or when name, description or whenToUse is missing or blank; it prints nothing and exits 0 when valid. (evidence: scripts/check-providers.mjs; scripts/check-redirects.mjs; agent-site.json) (assumption: exact problem-line wording is not fixed; only naming the field is contractual) (source: request)
- The build script becomes `node scripts/check-redirects.mjs && node scripts/check-providers.mjs && node scripts/check-agent-site.mjs && node scripts/check-images.mjs && astro build && python3 scripts/build-agent-content.py`. (evidence: package.json) (assumption: package.json already has check-images.mjs after the provider check; the new check goes directly after check-providers.mjs, shifting check-images.mjs one place later) (source: request)
- Only origin, name, description and whenToUse are validated; other fields such as siteType, organization or outputDirectory are neither required nor checked, so the real agent-site.json passes. (evidence: agent-site.json; scripts/build-agent-content.py) (assumption: build-agent-content.py was only searched for its agent-site.json reads) (source: request)
- scripts/check-agent-site.mjs takes an optional config path (default agent-site.json) as its first argument; it prints one line per problem to stdout and exits 1 when the file cannot be read or parsed (one line), when origin is not an absolute https URL with no trailing slash, or when name, description or whenToUse is missing or blank; it prints nothing and exits 0 when valid. (decision: D1, round 1) (evidence: scripts/check-providers.mjs; scripts/check-redirects.mjs; agent-site.json) (assumption: Exact problem-line wording is the implementer's choice; only naming the field (origin, name, description, whenToUse) is contractual.) (source: request)
- The build script becomes: node scripts/check-redirects.mjs && node scripts/check-providers.mjs && node scripts/check-agent-site.mjs && node scripts/check-images.mjs && astro build && python3 scripts/build-agent-content.py. (decision: D2, round 1) (evidence: package.json) (assumption: package.json currently also has check-images.mjs after the provider check; the new check goes directly after check-providers.mjs, so check-images.mjs shifts one position later.) (source: request)
- Only the four fields the request names are validated; other fields (siteType, organization, outputDirectory) are neither required nor checked. (decision: D3, round 1) (evidence: agent-site.json; scripts/build-agent-content.py) (assumption: scripts/build-agent-content.py was only grepped for its agent-site.json reads, not fully read.) (source: request)

## Source comparison
- Missing whenToUse rejected (request acceptance 1): addressed by scenario "A config file without a whenToUse field is rejected before any build work".
- Origin with trailing slash or http rejected (acceptance 2): addressed by scenario "A config whose origin ends in a slash or uses http is rejected".
- Real repository config passes with no arguments and no output (acceptance 3): addressed by scenario "The real repository config passes".
- Build stops early (acceptance 4): addressed by scenario "The npm build stops early on a broken config", which checks the script order and runs the build script's commands in front of astro build, in order, against a broken config copy in a temporary directory.
- Unreadable or unparseable file, blank fields, one line per problem (request body): addressed by scenario "A missing, unparseable or multiply broken config is rejected with one line per problem".
- The test file scripts/check-agent-site.test.mjs is requested; the acceptance does not run it because the Build creates it.

## Tests
- Missing whenToUse is rejected: acceptance scenario running the script on a temporary copy (scenario)
- Origin with trailing slash or http is rejected: acceptance scenario running the script on temporary copies (scenario)
- Real config passes quietly: acceptance scenario running the script with no arguments (scenario)
- Build script order and early failure before astro build: acceptance scenario reading package.json and running the commands in front of astro build in a temporary directory (scenario)
- Unreadable, unparseable, blank-field and multi-problem configs: acceptance scenario plus scripts/check-agent-site.test.mjs in the style of scripts/check-redirects.test.mjs (unit)

## Feasibility
- none
