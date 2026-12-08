Feature: Fail-fast redirect target date check
  This feature covers the redirect check comparing a target's date segment with the target file's publication date.

  Scenario: A redirect target whose date segment differs from the target file's publishedAt date is rejected
    When fail-fast-redirect-target-date: I run the redirect check on the repository content with the redirect "/notes/2026-09-10/codex-exec-can-exit-0-after-failed-checks/" to "/notes/2026-09-16/codex-finished-with-failing-checks/"
    Then fail-fast-redirect-target-date: the exit status is 1
    And fail-fast-redirect-target-date: the output is one line mentioning "/notes/2026-09-10/codex-exec-can-exit-0-after-failed-checks/ | /notes/2026-09-16/codex-finished-with-failing-checks/ | 2026-09-15"
    When fail-fast-redirect-target-date: I run the redirect check on the repository content with the redirect "/notes/2026-09-10/codex-exec-can-exit-0-after-failed-checks/" to "/notes/2026-09-15/codex-finished-with-failing-checks/"
    Then fail-fast-redirect-target-date: the exit status is 0
    And fail-fast-redirect-target-date: the output is empty

  Scenario: A redirect target whose file publishes with a full timestamp is judged by its UTC date
    Given fail-fast-redirect-target-date: the check runs in the time zone "Pacific/Auckland"
    When fail-fast-redirect-target-date: I run the redirect check on the repository content with the redirect "/announcements/2026-10-01/the-numbers-behind-kogen/" to "/announcements/2026-10-08/kogen-bench-is-public/"
    Then fail-fast-redirect-target-date: the exit status is 0
    And fail-fast-redirect-target-date: the output is empty
    When fail-fast-redirect-target-date: I run the redirect check on the repository content with the redirect "/announcements/2026-10-01/the-numbers-behind-kogen/" to "/announcements/2026-10-09/kogen-bench-is-public/"
    Then fail-fast-redirect-target-date: the exit status is 1
    And fail-fast-redirect-target-date: the output is one line mentioning "/announcements/2026-10-09/kogen-bench-is-public/ | 2026-10-08"

  Scenario: A redirect target whose file has no publishedAt line is rejected
    Given fail-fast-redirect-target-date: a temporary content directory with the file "notes/undated.md" whose front matter lines are "title: Undated | status: published"
    When fail-fast-redirect-target-date: I run the redirect check on the temporary content directory with the redirect "/notes/2026-09-01/old-undated/" to "/notes/2026-09-16/undated/"
    Then fail-fast-redirect-target-date: the exit status is 1
    And fail-fast-redirect-target-date: the output is one line mentioning "/notes/2026-09-01/old-undated/ | /notes/2026-09-16/undated/ | no publication date"

  Scenario: A quoted publishedAt value is read the same as an unquoted one
    Given fail-fast-redirect-target-date: a temporary content directory with the file "notes/quoted.md" whose front matter lines are "title: Quoted | status: published | publishedAt: \"2026-10-30\""
    When fail-fast-redirect-target-date: I run the redirect check on the temporary content directory with the redirect "/notes/2026-09-01/old-quoted/" to "/notes/2026-10-30/quoted/"
    Then fail-fast-redirect-target-date: the exit status is 0
    And fail-fast-redirect-target-date: the output is empty
    When fail-fast-redirect-target-date: I run the redirect check on the temporary content directory with the redirect "/notes/2026-09-01/old-quoted/" to "/notes/2026-10-31/quoted/"
    Then fail-fast-redirect-target-date: the exit status is 1
    And fail-fast-redirect-target-date: the output is one line mentioning "/notes/2026-10-31/quoted/ | 2026-10-30"
