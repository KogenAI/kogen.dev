Feature: Run every pre-build check and report all failures at once
  This feature covers the runner script scripts/run-checks.mjs and the build script that calls it.

  Scenario: Given a working tree where the redirect check and the content check would both fail, running `node scripts/run-checks.mjs` prints the problems of both checks, each under its script name
    Given report-all-build-check-failures: a temporary copy of the site with the check scripts and their input files
    And report-all-build-check-failures: the redirect table of the copy points at a note that does not exist
    And report-all-build-check-failures: the copy holds a note whose updatedAt is not a date
    When report-all-build-check-failures: I run the runner in the copy
    Then report-all-build-check-failures: the exit status is 1
    And report-all-build-check-failures: the output names "scripts/check-redirects.mjs" followed by a line containing "no-such-note" and no line of any other script
    And report-all-build-check-failures: the output names "scripts/check-content.mjs" followed by a line containing "not-a-date" and no line of any other script

  Scenario: Given a working tree where every check passes, running `node scripts/run-checks.mjs` finishes
    Given report-all-build-check-failures: a temporary copy of the site with the check scripts and their input files
    When report-all-build-check-failures: I run the runner in the copy
    Then report-all-build-check-failures: the exit status is 0
    And report-all-build-check-failures: the output names none of the nine check scripts

  Scenario: Given a tree where only the last-listed check, /scripts/check-content.mjs, fails, running the runner is observed
    Given report-all-build-check-failures: a temporary copy of the site with the check scripts and their input files
    And report-all-build-check-failures: the copy holds a note whose updatedAt is not a date
    When report-all-build-check-failures: I run the runner in the copy
    Then report-all-build-check-failures: the exit status is 1
    And report-all-build-check-failures: the output names "scripts/check-content.mjs" followed by a line containing "not-a-date" and no line of any other script
    And report-all-build-check-failures: the output names no other check script than "scripts/check-content.mjs"

  Scenario: Reading the build script in /package.json
    Then report-all-build-check-failures: the build script is the runner, then astro build, then the Python agent-content step
    And report-all-build-check-failures: the build script names none of the nine check scripts directly

  Scenario: The runner starts all nine checks at the same time
    Given report-all-build-check-failures: a temporary copy of the site with the check scripts and their input files
    And report-all-build-check-failures: every check script of the copy is replaced by a stand-in that waits until all nine have started
    When report-all-build-check-failures: I run the runner in the copy
    Then report-all-build-check-failures: the exit status is 0
    And report-all-build-check-failures: all nine stand-ins have started

  Scenario: A failing check stops the build script before astro build
    Given report-all-build-check-failures: a temporary copy of the site with the check scripts and their input files
    And report-all-build-check-failures: the copy holds a note whose updatedAt is not a date
    When report-all-build-check-failures: I run the build script of package.json in the copy with stand-ins for astro and python3
    Then report-all-build-check-failures: neither astro nor the Python step ran

  Scenario: A passing tree runs astro build and then the Python step
    Given report-all-build-check-failures: a temporary copy of the site with the check scripts and their input files
    When report-all-build-check-failures: I run the build script of package.json in the copy with stand-ins for astro and python3
    Then report-all-build-check-failures: astro ran and then the Python step ran

  Scenario: The runner has its own passing test file
    Then report-all-build-check-failures: the runner test file exists and passes under node --test
