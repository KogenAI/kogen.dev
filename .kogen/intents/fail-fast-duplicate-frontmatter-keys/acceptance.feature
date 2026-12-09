Feature: Reject a duplicate article front matter key before the Astro build
  This feature covers the content check reporting a key that appears more than once in one article's front matter block.

  Scenario: Running node scripts/check-content.mjs on a content folder whose note has two title lines in its front matter prints a problem naming that note file and the key title as duplicated and exits 1
    Given fail-fast-duplicate-frontmatter-keys: a temporary content directory with empty notes and announcements folders
    And fail-fast-duplicate-frontmatter-keys: the temporary content file "notes/two-titles.md" holds:
      """
      ---
      title: First title
      title: Second title
      summary: Summary
      author: A
      status: draft
      ---
      Body
      """
    When fail-fast-duplicate-frontmatter-keys: I run the content check on the temporary content directory
    Then fail-fast-duplicate-frontmatter-keys: the exit status is 1
    And fail-fast-duplicate-frontmatter-keys: the output has a line for "notes/two-titles.md" naming the key "title" as duplicated
    And fail-fast-duplicate-frontmatter-keys: the output has 1 problem line

  Scenario: Running node scripts/check-content.mjs on an announcement whose front matter repeats status, once as draft and once as published, reports the duplicate status key for that announcement file
    Given fail-fast-duplicate-frontmatter-keys: a temporary content directory with empty notes and announcements folders
    And fail-fast-duplicate-frontmatter-keys: the temporary content file "announcements/status-twice.md" holds:
      """
      ---
      title: Title
      summary: Summary
      author: A
      status: draft
      status: published
      publishedAt: 2026-10-31
      ---
      Body
      """
    When fail-fast-duplicate-frontmatter-keys: I run the content check on the temporary content directory
    Then fail-fast-duplicate-frontmatter-keys: the exit status is 1
    And fail-fast-duplicate-frontmatter-keys: the output has a line for "announcements/status-twice.md" naming the key "status" as duplicated
    And fail-fast-duplicate-frontmatter-keys: the output has 1 problem line

  Scenario: Running node scripts/check-content.mjs on a note whose front matter has each key once, and whose body text repeats a line such as title: again below the closing dashes, reports no problem
    Given fail-fast-duplicate-frontmatter-keys: a temporary content directory with empty notes and announcements folders
    And fail-fast-duplicate-frontmatter-keys: the temporary content file "notes/body-repeat.md" holds:
      """
      ---
      title: Title
      summary: Summary
      author: A
      status: draft
      ---
      Body text
      title: again
      status: published
      """
    When fail-fast-duplicate-frontmatter-keys: I run the content check on the temporary content directory
    Then fail-fast-duplicate-frontmatter-keys: the exit status is 0
    And fail-fast-duplicate-frontmatter-keys: the output has 0 problem lines

  Scenario: Running node scripts/check-content.mjs on a note with a repeated updatedAt key and an otherwise valid front matter reports every problem in the file in one run
    Given fail-fast-duplicate-frontmatter-keys: a temporary content directory with empty notes and announcements folders
    And fail-fast-duplicate-frontmatter-keys: the temporary content file "notes/updated-twice.md" holds:
      """
      ---
      title: Title
      summary: Summary
      author: A
      status: published
      publishedAt: 2026-10-31
      updatedAt: 2026-11-02
      updatedAt: 2026-11-03
      ---
      Body
      """
    When fail-fast-duplicate-frontmatter-keys: I run the content check on the temporary content directory
    Then fail-fast-duplicate-frontmatter-keys: the exit status is 1
    And fail-fast-duplicate-frontmatter-keys: the output has a line for "notes/updated-twice.md" naming the key "updatedAt" as duplicated
    And fail-fast-duplicate-frontmatter-keys: the output has 1 problem line
    And fail-fast-duplicate-frontmatter-keys: the script test file passes under node --test
    And fail-fast-duplicate-frontmatter-keys: the script test file has a case for duplicated front matter keys
