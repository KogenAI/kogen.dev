Feature: Reject an invalid updatedAt date before the Astro build
  This feature covers the content check reporting article entries whose updatedAt is present but not a valid date.

  Scenario: A note whose front matter has status published, a valid publishedAt and an updatedAt of the text tomorrow is checked
    Given fail-fast-updated-at-date-check: a temporary content directory with empty notes and announcements folders
    And fail-fast-updated-at-date-check: the temporary content file "notes/tomorrow.md" holds:
      """
      ---
      title: Title
      summary: Summary
      author: A
      status: published
      publishedAt: 2026-10-31
      updatedAt: tomorrow
      ---
      Body
      """
    When fail-fast-updated-at-date-check: I run the content check on the temporary content directory
    Then fail-fast-updated-at-date-check: the exit status is 1
    And fail-fast-updated-at-date-check: the output has a line for "notes/tomorrow.md" naming the field "updatedAt" and the value "tomorrow"
    And fail-fast-updated-at-date-check: the output has 1 problem line

  Scenario: An announcement whose front matter has a valid publishedAt and an updatedAt of 2026-13-45 is checked
    Given fail-fast-updated-at-date-check: a temporary content directory with empty notes and announcements folders
    And fail-fast-updated-at-date-check: the temporary content file "announcements/overflow.md" holds:
      """
      ---
      title: Title
      summary: Summary
      author: A
      status: published
      publishedAt: 2026-10-31
      updatedAt: 2026-13-45
      ---
      Body
      """
    When fail-fast-updated-at-date-check: I run the content check on the temporary content directory
    Then fail-fast-updated-at-date-check: the exit status is 1
    And fail-fast-updated-at-date-check: the output has a line for "announcements/overflow.md" naming the field "updatedAt" and the value "2026-13-45"
    And fail-fast-updated-at-date-check: the output has 1 problem line

  Scenario: A note whose front matter has a valid publishedAt of 2026-10-31 and a valid updatedAt of 2026-11-02 is checked
    Given fail-fast-updated-at-date-check: a temporary content directory with empty notes and announcements folders
    And fail-fast-updated-at-date-check: the temporary content file "notes/later.md" holds:
      """
      ---
      title: Title
      summary: Summary
      author: A
      status: published
      publishedAt: 2026-10-31
      updatedAt: 2026-11-02
      ---
      Body
      """
    When fail-fast-updated-at-date-check: I run the content check on the temporary content directory
    Then fail-fast-updated-at-date-check: the exit status is 0
    And fail-fast-updated-at-date-check: the output has 0 problem lines
    And fail-fast-updated-at-date-check: the output does not mention updatedAt
    And fail-fast-updated-at-date-check: the script test file passes under node --test
    And fail-fast-updated-at-date-check: the script test file has a case for an invalid updatedAt

  Scenario: A draft note whose front matter has no publishedAt and an updatedAt of not-a-date is checked
    Given fail-fast-updated-at-date-check: a temporary content directory with empty notes and announcements folders
    And fail-fast-updated-at-date-check: the temporary content file "notes/draft.md" holds:
      """
      ---
      title: Title
      summary: Summary
      author: A
      status: draft
      updatedAt: not-a-date
      ---
      Body
      """
    When fail-fast-updated-at-date-check: I run the content check on the temporary content directory
    Then fail-fast-updated-at-date-check: the exit status is 1
    And fail-fast-updated-at-date-check: the output has a line for "notes/draft.md" naming the field "updatedAt" and the value "not-a-date"
    And fail-fast-updated-at-date-check: the output has 1 problem line
