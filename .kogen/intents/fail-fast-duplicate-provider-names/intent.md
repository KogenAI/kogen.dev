# Fail the build early on duplicate provider names

Slug: fail-fast-duplicate-provider-names
Model: not applicable — a stateless command-line validation of two data files
Acceptance:
- .kogen/intents/fail-fast-duplicate-provider-names/acceptance.feature
- features/steps/fail-fast-duplicate-provider-names__site.js

The provider consistency check `scripts/check-providers.mjs` runs in the `build` script before the Astro build. It compares the names in `src/data/cli-provider-names.txt` with the names in `src/data/providers.json` but only tests membership, so a name listed twice in either file passes. Change the script so it also reports every provider name that appears more than once in the `providers` list of the data file and every name that appears more than once in the CLI provider names file. Each such problem line names the repeated provider and the file it is repeated in, with one line per duplicated provider and file (not one line per extra copy). All problems still print in a single run and the script still exits 1. The real files, with every name listed once, still print nothing and exit 0.

Create `scripts/check-providers.test.mjs`, in the style of `scripts/check-redirects.test.mjs`, running the script against temporary files.

## Decisions
- A provider name that appears more than once in the `providers` list of the data file adds one problem line `provider <name> is listed more than once in <data file path>`; a name that appears more than once in the CLI provider names file adds one problem line `CLI provider name <name> is listed more than once in <names file path>`. One line per duplicated name and file, however many extra copies there are; all lines are printed in the same run and the script exits 1 through its existing problem handling. (constraint: Report each duplicated name once per file, not once per extra copy) (constraint: Check both files) (constraint: Only provider names are compared; repeated role, state or field values are not duplicates) (constraint: Keep existing problem wording unchanged) (evidence: scripts/check-providers.mjs; package.json) (assumption: The exact wording of the new lines is chosen here; the request fixes only that each line names the provider and the file) (source: request)
- The build chain in package.json already runs scripts/check-providers.mjs before astro build and is unchanged. (evidence: package.json) (source: request)
- The new test file scripts/check-providers.test.mjs follows the structure of scripts/check-redirects.test.mjs: node:test, spawnSync of the script with temporary files in a mkdtemp directory removed in finally, assertions on status, empty stderr and stdout lines. It builds its provider entries from the real entries in src/data/providers.json so that no other problem is printed. (evidence: scripts/check-redirects.test.mjs; src/data/providers.json) (source: request)
- A provider name repeated in the providers list of the data file, or repeated in the CLI provider names file, adds exactly one problem line per duplicated name and file naming the provider and the file; all printed in one run, exit 1. (decision: D1, round 1) (constraint: One line per duplicated name and file, not per extra copy) (constraint: Existing problem wording unchanged) (constraint: Repeated role/state/field values are not duplicates) (evidence: scripts/check-providers.mjs; scripts/check-redirects.test.mjs; package.json) (assumption: Exact new line wording is chosen by the shaper; a scratch copy ran node --test on the new test file and it passed, but that command is not retained evidence.) (source: request)

## Source comparison
- Data file lists chatgpt twice, names file once: exit 1 and a line naming chatgpt and the data file (request acceptance 1): addressed by the first scenario.
- Names file lists chatgpt on two lines, data file has one entry: exit 1 and a line naming chatgpt and the names file (acceptance 2): addressed by the second scenario.
- Both files list chatgpt twice and a second provider (supergrok) twice: one line per duplicated provider and file, all in one run, exit 1 (acceptance 3): addressed by the third scenario.
- The real data and names files print nothing and exit 0 (acceptance 4): addressed by the fourth scenario, which also runs the new test file.
- Creating scripts/check-providers.test.mjs: addressed by the fourth scenario, which runs it under node --test and checks it runs the script.

## Tests
- A provider name repeated in the data file or in the CLI names file is reported once per name and file, with all lines printed and exit 1: new cases in scripts/check-providers.test.mjs and the first three acceptance scenarios (unit)
- The real provider files print nothing and exit 0: new case in scripts/check-providers.test.mjs and the fourth acceptance scenario (unit)
- Existing membership and role rules are unchanged: the build script's run of scripts/check-providers.mjs on the real files (existing)

## Feasibility
- none
