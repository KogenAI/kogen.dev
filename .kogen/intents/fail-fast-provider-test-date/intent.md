# Fail the build early on a bad provider test date

Slug: fail-fast-provider-test-date
Model: not applicable — a stateless command-line validation of two data files
Acceptance:
- .kogen/intents/fail-fast-provider-test-date/acceptance.feature
- features/steps/fail-fast-provider-test-date__site.js

The provider check `scripts/check-providers.mjs` runs in the `build` script (through `scripts/run-checks.mjs`) before the Astro build. For a provider role in the `connection tested` state it only requires a non-empty `date`, and `src/pages/providers.astro` prints that date as written, so a malformed or impossible date ships on the public page. Change the script so that such a role must have a `date` written as a real calendar day in `YYYY-MM-DD` form. Each bad date adds its own problem line naming the provider and the role and saying the date is not YYYY-MM-DD; all problems still print in one run and the script still exits 1, so the Astro build never starts. A real calendar day passes silently with exit 0, and the real data files still print nothing and exit 0.

`scripts/check-providers.test.mjs` already exists (it covers duplicate names and the real files). Add a test to it that runs the check against temporary provider files for the date rule.

## Decisions
- A role in the `connection tested` state whose `date` is a non-empty string that is not a real calendar day in `YYYY-MM-DD` form (four-digit year, two-digit month, two-digit day, no surrounding text, and a day that exists in that month and year, so `2026-02-30` and `18 Nov 2026` are bad and `2026-11-18` is good) adds one problem line `provider <name>: role <role> has a date that is not YYYY-MM-DD: <date>`; one line per bad role, all printed in the same run, exit 1 through the existing problem handling. (constraint: Report each bad date on its own line with the provider name and role) (constraint: Do not stop at the first bad date) (constraint: A valid date prints nothing and exits 0) (constraint: Existing problem wording unchanged) (evidence: scripts/check-providers.mjs; scripts/run-checks.mjs; package.json) (assumption: The exact wording of the new line is chosen here; the request fixes only that it names the provider and role and says the date is not YYYY-MM-DD) (source: request)
- A missing or blank date keeps only the existing `is connection tested without date` line; the new format line is added only when a non-empty date is present, so one role never gets two lines for the same missing date. Roles in other states are not date-checked. (constraint: Existing problem wording unchanged) (evidence: scripts/check-providers.mjs; src/data/providers.json) (assumption: A role that is not connection tested may carry no date; the request only constrains connection tested roles) (source: request)
- The build chain in package.json already runs scripts/check-providers.mjs before astro build and is unchanged; no flag or setting is added. (evidence: package.json; scripts/run-checks.mjs) (source: request)
- The request's test file `scripts/check-providers.test.mjs` already exists at HEAD, so the Build adds a test to it rather than a new file, keeping its existing tests; the new test builds provider entries from the real entries in src/data/providers.json with a role set to connection tested and a given date, writes temporary provider and names files in a mkdtemp directory removed in finally, and asserts status, empty stderr and stdout lines. (evidence: scripts/check-providers.test.mjs; src/data/providers.json) (source: request)
- A connection tested role whose non-empty date is not a real calendar day in YYYY-MM-DD form adds one problem line naming provider and role and saying the date is not YYYY-MM-DD; all printed in one run, exit 1. (decision: D1, round 1) (constraint: One line per bad role) (constraint: Valid date prints nothing and exits 0) (constraint: Existing wording unchanged) (evidence: scripts/check-providers.mjs; scripts/run-checks.mjs; package.json) (assumption: Exact new line wording is chosen by the shaper; a scratch copy ran the correct overlay with the acceptance feature under cucumber (4 passed) and each wrong overlay failed, but those commands are not retained evidence.) (source: request)
- A missing or blank date keeps only the existing 'without date' line; roles in other states are not date-checked. (decision: D2, round 1) (constraint: Existing wording unchanged) (evidence: scripts/check-providers.mjs; src/data/providers.json) (assumption: Other states may carry no date; user should confirm.) (source: request)
- The existing scripts/check-providers.test.mjs is extended with a date test rather than created anew. (decision: D3, round 1) (constraint: Keep existing tests) (evidence: scripts/check-providers.test.mjs; src/data/providers.json) (assumption: none) (source: request)

## Source comparison
- Date `18 Nov 2026` on a connection tested role: exit 1, the output names the provider and role and says the date is not YYYY-MM-DD (request acceptance 1): addressed by the first scenario.
- Date `2026-02-30`: exit 1 naming the provider and role, so a digit-pattern-only check fails (acceptance 2): addressed by the second scenario.
- Date `2026-11-18`: no output, exit 0 (acceptance 3): addressed by the third scenario, which also runs the test file under node --test and checks it uses the three dates.
- Two providers each with a malformed date: one line per provider and role, then exit 1 (acceptance 4): addressed by the fourth scenario.
- Adding scripts/check-providers.test.mjs: the file already exists, so it is extended; addressed by the third scenario.

## Tests
- A connection tested role needs a real YYYY-MM-DD date, each bad date reported on its own line naming provider and role, exit 1: new case in scripts/check-providers.test.mjs and the first, second and fourth acceptance scenarios (unit)
- A valid date prints nothing and exits 0: new case in scripts/check-providers.test.mjs and the third acceptance scenario (unit)
- Existing duplicate-name, membership and role rules and the real provider files are unchanged: the existing cases in scripts/check-providers.test.mjs and the build script's run of the check on the real files (existing)

## Feasibility
- none
