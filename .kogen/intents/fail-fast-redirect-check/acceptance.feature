Feature: Fail-fast article redirect check
  This feature covers the redirect check that runs before the Astro build.

  Scenario: A redirect to a missing target file is reported
    Given fail-fast-redirect-check: a temporary content directory containing "notes/other-note.md, notes/mdx-note.mdx"
    When fail-fast-redirect-check: I run the redirect check on a temporary redirects file with these entries:
      | /notes/2026-09-01/old-note/ | /notes/2026-09-15/mdx-note/ |
    Then fail-fast-redirect-check: the exit status is 0
    And fail-fast-redirect-check: the output is empty
    When fail-fast-redirect-check: I run the redirect check on a temporary redirects file with these entries:
      | /notes/2026-09-01/old-note/ | /notes/2026-09-15/no-such-note/ |
    Then fail-fast-redirect-check: the exit status is 1
    And fail-fast-redirect-check: the output mentions "no-such-note"

  Scenario: A cross-collection or malformed redirect is reported
    Given fail-fast-redirect-check: a temporary content directory containing "notes/new.md"
    When fail-fast-redirect-check: I run the redirect check on a temporary redirects file with these entries:
      | /announcements/2026-10-08/old/ | /notes/2026-09-15/new/ |
    Then fail-fast-redirect-check: the exit status is 1
    And fail-fast-redirect-check: the output mentions "collection"
    When fail-fast-redirect-check: I run the redirect check on a temporary redirects file with these entries:
      | /notes/old-note/ | /notes/2026-09-15/new/ |
    Then fail-fast-redirect-check: the exit status is 1
    And fail-fast-redirect-check: the output mentions "old-note"

  Scenario: A redirect chain is reported
    Given fail-fast-redirect-check: a temporary content directory containing "notes/second.md, notes/third.md"
    When fail-fast-redirect-check: I run the redirect check on a temporary redirects file with these entries:
      | /notes/2026-09-01/first/  | /notes/2026-09-02/second/ |
      | /notes/2026-09-02/second/ | /notes/2026-09-03/third/  |
    Then fail-fast-redirect-check: the exit status is 1
    And fail-fast-redirect-check: the output mentions "/notes/2026-09-02/second/"

  Scenario: The real data passes and the check runs ahead of the Astro build
    When fail-fast-redirect-check: I run the redirect check with no arguments
    Then fail-fast-redirect-check: the exit status is 0
    And fail-fast-redirect-check: the output is empty
    And fail-fast-redirect-check: the build script runs the redirect check before astro build
