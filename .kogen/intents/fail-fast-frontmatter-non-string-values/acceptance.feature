Feature: Reject article front matter that YAML reads as a non-string before the Astro build
  This feature covers the content check reporting a plain title, summary or author value that YAML would not read as a string.

  Scenario: An article whose front matter has the line title: 2026 with no quotes is rejected
    Given fail-fast-frontmatter-non-string-values: a temporary content directory with empty notes and announcements folders
    And fail-fast-frontmatter-non-string-values: the temporary content file "notes/year-title.md" holds:
      """
      ---
      title: 2026
      summary: Summary
      author: A
      status: draft
      ---
      Body
      """
    When fail-fast-frontmatter-non-string-values: I run the content check on the temporary content directory
    Then fail-fast-frontmatter-non-string-values: the exit status is 1
    And fail-fast-frontmatter-non-string-values: the output has a line for "notes/year-title.md" naming the field "title" and saying it needs quotes
    And fail-fast-frontmatter-non-string-values: the output has 1 problem line

  Scenario: A published article with summary: true or author: null unquoted is flagged too
    Given fail-fast-frontmatter-non-string-values: a temporary content directory with empty notes and announcements folders
    And fail-fast-frontmatter-non-string-values: the temporary content file "announcements/published-flags.md" holds:
      """
      ---
      title: Title
      summary: true
      author: null
      status: published
      publishedAt: 2026-10-31
      ---
      Body
      """
    When fail-fast-frontmatter-non-string-values: I run the content check on the temporary content directory
    Then fail-fast-frontmatter-non-string-values: the exit status is 1
    And fail-fast-frontmatter-non-string-values: the output has a line for "announcements/published-flags.md" naming the field "summary" and saying it needs quotes
    And fail-fast-frontmatter-non-string-values: the output has a line for "announcements/published-flags.md" naming the field "author" and saying it needs quotes
    And fail-fast-frontmatter-non-string-values: the output has 2 problem lines

  Scenario: Ordinary text and quoted look-alikes are left alone
    Given fail-fast-frontmatter-non-string-values: a temporary content directory with empty notes and announcements folders
    And fail-fast-frontmatter-non-string-values: the temporary content file "notes/look-alikes.md" holds:
      """
      ---
      title: Version 2 launch
      summary: "true"
      author: 'null'
      status: draft
      ---
      Body
      """
    And fail-fast-frontmatter-non-string-values: the temporary content file "notes/roadmap.md" holds:
      """
      ---
      title: 2026 roadmap
      summary: >
        true
      author: |
        null
      status: draft
      ---
      Body
      """
    When fail-fast-frontmatter-non-string-values: I run the content check on the temporary content directory
    Then fail-fast-frontmatter-non-string-values: the exit status is 0
    And fail-fast-frontmatter-non-string-values: the output has 0 problem lines
    And fail-fast-frontmatter-non-string-values: the script test file passes under node --test
    And fail-fast-frontmatter-non-string-values: the script test file has cases for the values "2026 true null ~ 1.5"

  Scenario: A value opening with a bracket is flagged
    Given fail-fast-frontmatter-non-string-values: a temporary content directory with empty notes and announcements folders
    And fail-fast-frontmatter-non-string-values: the temporary content file "notes/bracket-title.md" holds:
      """
      ---
      title: [Draft] intro
      summary: Summary
      author: A
      status: draft
      ---
      Body
      """
    When fail-fast-frontmatter-non-string-values: I run the content check on the temporary content directory
    Then fail-fast-frontmatter-non-string-values: the exit status is 1
    And fail-fast-frontmatter-non-string-values: the output has a line for "notes/bracket-title.md" naming the field "title" and saying it needs quotes
    And fail-fast-frontmatter-non-string-values: the output has 1 problem line
    When fail-fast-frontmatter-non-string-values: I replace the temporary content file "notes/bracket-title.md" with:
      """
      ---
      title: "[Draft] intro"
      summary: Summary
      author: A
      status: draft
      ---
      Body
      """
    And fail-fast-frontmatter-non-string-values: I run the content check on the temporary content directory
    Then fail-fast-frontmatter-non-string-values: the exit status is 0
    And fail-fast-frontmatter-non-string-values: the output has 0 problem lines
