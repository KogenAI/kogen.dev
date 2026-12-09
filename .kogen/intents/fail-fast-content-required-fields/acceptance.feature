Feature: Require title, summary and author before the Astro build
  This feature covers the content check reporting article entries whose title, summary or author is absent or blank.

  Scenario: A note without a title line is reported
    Given fail-fast-content-required-fields: a temporary content directory with empty notes and announcements folders
    And fail-fast-content-required-fields: the temporary content file "notes/no-title.md" holds:
      """
      ---
      summary: Has a summary
      author: A
      ---
      Body
      """
    When fail-fast-content-required-fields: I run the content check on the temporary content directory
    Then fail-fast-content-required-fields: the exit status is 1
    And fail-fast-content-required-fields: the output has the line for "notes/no-title.md" saying "title is required"
    And fail-fast-content-required-fields: the output has 1 problem line

  Scenario: An announcement with an empty summary is reported
    Given fail-fast-content-required-fields: a temporary content directory with empty notes and announcements folders
    And fail-fast-content-required-fields: the temporary content file "announcements/empty-summary.md" holds:
      """
      ---
      title: Has a title
      summary: ""
      author: A
      ---
      Body
      """
    When fail-fast-content-required-fields: I run the content check on the temporary content directory
    Then fail-fast-content-required-fields: the exit status is 1
    And fail-fast-content-required-fields: the output has the line for "announcements/empty-summary.md" saying "summary is required"
    And fail-fast-content-required-fields: the output has 1 problem line

  Scenario: Missing and blank authors are each reported
    Given fail-fast-content-required-fields: a temporary content directory with empty notes and announcements folders
    And fail-fast-content-required-fields: the temporary content file "notes/no-author.md" holds:
      """
      ---
      title: Has a title
      summary: Has a summary
      ---
      Body
      """
    And fail-fast-content-required-fields: the temporary content file "announcements/blank-author.md" holds:
      """
      ---
      title: Has a title
      summary: Has a summary
      author:{spaces}
      ---
      Body
      """
    When fail-fast-content-required-fields: I run the content check on the temporary content directory
    Then fail-fast-content-required-fields: the exit status is 1
    And fail-fast-content-required-fields: the output has 2 lines ending with "author is required"
    And fail-fast-content-required-fields: the output has the line for "notes/no-author.md" saying "author is required"
    And fail-fast-content-required-fields: the output has the line for "announcements/blank-author.md" saying "author is required"
    And fail-fast-content-required-fields: the output has 2 problem lines

  Scenario: A quoted whitespace-only value is reported and a trailing comment is not part of the value
    Given fail-fast-content-required-fields: a temporary content directory with empty notes and announcements folders
    And fail-fast-content-required-fields: the temporary content file "notes/quoted-blank.md" holds:
      """
      ---
      title: "{spaces}"
      summary: Has a summary # a comment
      author: A
      ---
      Body
      """
    When fail-fast-content-required-fields: I run the content check on the temporary content directory
    Then fail-fast-content-required-fields: the exit status is 1
    And fail-fast-content-required-fields: the output has the line for "notes/quoted-blank.md" saying "title is required"
    And fail-fast-content-required-fields: the output has 1 problem line

  Scenario: An entry missing all three fields gets one line per field
    Given fail-fast-content-required-fields: a temporary content directory with empty notes and announcements folders
    And fail-fast-content-required-fields: the temporary content file "announcements/bare.md" holds:
      """
      ---
      status: draft
      ---
      Body
      """
    When fail-fast-content-required-fields: I run the content check on the temporary content directory
    Then fail-fast-content-required-fields: the exit status is 1
    And fail-fast-content-required-fields: the output has the line for "announcements/bare.md" saying "title is required"
    And fail-fast-content-required-fields: the output has the line for "announcements/bare.md" saying "summary is required"
    And fail-fast-content-required-fields: the output has the line for "announcements/bare.md" saying "author is required"
    And fail-fast-content-required-fields: the output has 3 problem lines

  Scenario: Complete entries and the real content pass, and the script tests cover the new rule
    Given fail-fast-content-required-fields: a temporary content directory with empty notes and announcements folders
    And fail-fast-content-required-fields: the temporary content file "notes/complete.md" holds:
      """
      ---
      title: Complete
      summary: Complete summary
      author: A
      status: draft
      ---
      Body
      """
    When fail-fast-content-required-fields: I run the content check on the temporary content directory
    Then fail-fast-content-required-fields: the exit status is 0
    And fail-fast-content-required-fields: the output is empty
    When fail-fast-content-required-fields: I run the content check with no arguments
    Then fail-fast-content-required-fields: the exit status is 0
    And fail-fast-content-required-fields: the output is empty
    And fail-fast-content-required-fields: the script test file passes under node --test
    And fail-fast-content-required-fields: the script test file has cases for title, summary and author being required
