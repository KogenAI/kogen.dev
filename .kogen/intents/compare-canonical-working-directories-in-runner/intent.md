# Resolve paths in runner test

Slug: compare-canonical-working-directories-in-runner
Model: not applicable — a one-assertion change in a test script; there is no state to model
Acceptance:
- .kogen/intents/compare-canonical-working-directories-in-runner/acceptance.feature
- features/steps/compare-canonical-working-directories-in-runner__site.js

In `/scripts/run-checks.test.mjs`, the generated check script asserts that the child process working directory equals the fixture caller directory as raw strings. When the temporary root is reached through a symlink, the two spellings of the same directory differ and the test fails. The generated check script must instead compare the real (symlink-resolved) path of the child working directory with the real path of the fixture caller directory. Only that test file changes; `scripts/run-checks.mjs` and the check scripts stay as they are. A check that runs in a different directory than the fixture caller directory must still make the test fail. The checks listed in `/.kogen/project.yaml` must keep passing.

## Decisions
- Only the working-directory assertion in the generated check script of `/scripts/run-checks.test.mjs` changes: it compares `realpathSync(process.cwd())` with `realpathSync` of the fixture caller directory, and the assertion is kept. (decision: D1, round 1) (constraint: both sides symlink-resolved) (constraint: assertion is kept, not removed) (evidence: scripts/run-checks.test.mjs; scripts/run-checks.mjs) (source: request)
- Acceptance sets TMPDIR to a symlink and runs node --test scripts/run-checks.test.mjs. (decision: D2, round 1) (evidence: scripts/run-checks.test.mjs) (assumption: os.tmpdir() honouring TMPDIR was observed only in a scratch run in this session) (source: request)
- Wrong-directory rejection is shown by running a temp copy of the runner test next to a runner copy whose children start in a freshly created, differently named directory; the failure output must name that directory, which the step finds at run time. (evidence: scripts/run-checks.test.mjs; scripts/run-checks.mjs) (source: request)
- Project checks scenario runs node scripts/run-checks.mjs and confirms package.json and `/.kogen/project.yaml` still wire the build check, without running astro build. (decision: D4, round 1) (evidence: package.json; .kogen/project.yaml) (assumption: running full npm run build within the 120 s step limit was not measured) (source: request)
- No setting, option or helper is added and nothing is removed. (decision: D5, round 1) (evidence: scripts/run-checks.test.mjs) (source: request)
- Wrong-directory rejection is shown by running a temp copy of the runner test next to a runner copy whose children start in a directory named wrong-cwd-directory; failure output must name it. (decision: D3, round 1) (evidence: scripts/run-checks.test.mjs; scripts/run-checks.mjs) (source: request)
- Wrong-directory rejection is shown by running a temp copy of the runner test next to a runner copy whose children start in a freshly created, differently named directory; the failure output must name that directory, which the step finds at run time. (decision: D6, round 1) (evidence: scripts/run-checks.test.mjs; scripts/run-checks.mjs) (source: request)

## Source comparison
- Working-directory assertion compares real paths (Build 1): addressed in `/scripts/run-checks.test.mjs`, observed by the scenario "Symlinked temporary root".
- Symlinked temporary root passes where today it fails with a mismatch of two spellings (Acceptance 1): addressed by that scenario.
- Wrong directory still rejected (Acceptance 2): addressed by the scenario "Wrong directory still rejected".
- Project checks listed in `/.kogen/project.yaml` pass (Acceptance 3): addressed by the scenario "Project checks" as described in the fourth Decision.

## Tests
- The generated check script compares symlink-resolved working directories, so a symlinked temporary root passes: `scripts/run-checks.test.mjs` itself, run through the scenario "Symlinked temporary root" (regression)
- A check running in a different directory than the fixture caller directory still fails the test: scenario "Wrong directory still rejected" (regression)
- The pre-build checks of the `build` project check still pass: scenario "Project checks" (existing)

## Feasibility
- none
