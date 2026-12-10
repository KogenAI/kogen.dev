Feature: The runner test compares canonical working directories
  This feature covers /scripts/run-checks.test.mjs, whose generated check scripts assert the working directory of the runner's child processes.

  Scenario: Symlinked temporary root
    Given compare-canonical-working-directories-in-runner: a temporary root that is reached through a symlink
    When compare-canonical-working-directories-in-runner: I run the runner test with the temporary directory set to that symlink
    Then compare-canonical-working-directories-in-runner: the runner test passes

  Scenario: Wrong directory still rejected
    Given compare-canonical-working-directories-in-runner: a copy of the runner test next to a runner whose checks start in a different directory
    When compare-canonical-working-directories-in-runner: I run the copy of the runner test
    Then compare-canonical-working-directories-in-runner: the runner test fails because a check ran in a different directory

  Scenario: Project checks
    When compare-canonical-working-directories-in-runner: I run the pre-build checks
    Then compare-canonical-working-directories-in-runner: the pre-build checks pass
    And compare-canonical-working-directories-in-runner: the build script and the project check still run the pre-build checks
