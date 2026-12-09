Feature: Reject a malformed provider connection-test date before the Astro build
  This feature covers the provider check requiring a real YYYY-MM-DD calendar day as the date of a role in the connection tested state.

  Scenario: Given a provider whose connection tested role has the date `18 Nov 2026`, running the provider check exits with code 1
    Given fail-fast-provider-test-date: a temporary directory for the provider files
    And fail-fast-provider-test-date: the providers data file lists the real provider "openai-compatible" with its "build" role connection tested on "18 Nov 2026"
    And fail-fast-provider-test-date: the CLI provider names file lists the providers of the data file
    When fail-fast-provider-test-date: I run the provider check on the temporary files
    Then fail-fast-provider-test-date: the exit status is 1
    And fail-fast-provider-test-date: one output line names the provider "openai-compatible" and the role "build"
    And fail-fast-provider-test-date: every output line says the date is not YYYY-MM-DD
    And fail-fast-provider-test-date: the output has 1 problem line

  Scenario: Given a provider whose connection tested role has the date `2026-02-30`, the provider check treats it as invalid
    Given fail-fast-provider-test-date: a temporary directory for the provider files
    And fail-fast-provider-test-date: the providers data file lists the real provider "openai-compatible" with its "build" role connection tested on "2026-02-30"
    And fail-fast-provider-test-date: the CLI provider names file lists the providers of the data file
    When fail-fast-provider-test-date: I run the provider check on the temporary files
    Then fail-fast-provider-test-date: the exit status is 1
    And fail-fast-provider-test-date: one output line names the provider "openai-compatible" and the role "build"
    And fail-fast-provider-test-date: the output has 1 problem line

  Scenario: Given a provider whose connection tested role has the date `2026-11-18`, the provider check accepts it
    Given fail-fast-provider-test-date: a temporary directory for the provider files
    And fail-fast-provider-test-date: the providers data file lists the real provider "openai-compatible" with its "build" role connection tested on "2026-11-18"
    And fail-fast-provider-test-date: the CLI provider names file lists the providers of the data file
    When fail-fast-provider-test-date: I run the provider check on the temporary files
    Then fail-fast-provider-test-date: the exit status is 0
    And fail-fast-provider-test-date: the output is empty
    And fail-fast-provider-test-date: the script test file passes under node --test
    And fail-fast-provider-test-date: the script test file runs the provider check script with the dates "18 Nov 2026", "2026-02-30" and "2026-11-18"

  Scenario: Given two providers that each have a malformed connection tested date, the provider check reports both
    Given fail-fast-provider-test-date: a temporary directory for the provider files
    And fail-fast-provider-test-date: the providers data file lists the real provider "openai-compatible" with its "build" role connection tested on "18 Nov 2026"
    And fail-fast-provider-test-date: the providers data file lists the real provider "claude-code" with its "review" role connection tested on "2026-02-30"
    And fail-fast-provider-test-date: the CLI provider names file lists the providers of the data file
    When fail-fast-provider-test-date: I run the provider check on the temporary files
    Then fail-fast-provider-test-date: the exit status is 1
    And fail-fast-provider-test-date: one output line names the provider "openai-compatible" and the role "build"
    And fail-fast-provider-test-date: one output line names the provider "claude-code" and the role "review"
    And fail-fast-provider-test-date: every output line says the date is not YYYY-MM-DD
    And fail-fast-provider-test-date: the output has 2 problem lines
