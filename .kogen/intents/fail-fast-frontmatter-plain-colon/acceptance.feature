Feature: Reject an unquoted colon in article front matter before the Astro build
  This feature covers the content check reporting a plain title, summary or author value that contains a colon followed by a space.

  Scenario: A note whose front matter has an unquoted title such as `title: Setup: a first look` is checked
    Given fail-fast-frontmatter-plain-colon: a temporary content directory with empty notes and announcements folders
    And fail-fast-frontmatter-plain-colon: the temporary content file "notes/setup-colon.md" holds:
      """
      ---
      title: Setup: a first look
      summary: Summary
      author: A
      status: draft
      ---
      Body
      """
    When fail-fast-frontmatter-plain-colon: I run the content check on the temporary content directory
    Then fail-fast-frontmatter-plain-colon: the exit status is 1
    And fail-fast-frontmatter-plain-colon: the output has a line for "notes/setup-colon.md" naming the field "title" and saying it needs quotes
    And fail-fast-frontmatter-plain-colon: the output has 1 problem line

  Scenario: A note whose title is double-quoted, as in `title: "Setup: a first look"`, is checked
    Given fail-fast-frontmatter-plain-colon: a temporary content directory with empty notes and announcements folders
    And fail-fast-frontmatter-plain-colon: the temporary content file "notes/quoted.md" holds:
      """
      ---
      title: "Setup: a first look"
      summary: Summary
      author: A
      status: draft
      ---
      Body
      """
    When fail-fast-frontmatter-plain-colon: I run the content check on the temporary content directory
    Then fail-fast-frontmatter-plain-colon: the exit status is 0
    And fail-fast-frontmatter-plain-colon: the output has 0 problem lines
    And fail-fast-frontmatter-plain-colon: the output does not mention "needs quotes"
    And fail-fast-frontmatter-plain-colon: the script test file passes under node --test
    And fail-fast-frontmatter-plain-colon: the script test file has a case for values that need quotes

  Scenario: A note whose summary is an unquoted plain value with a colon only inside a trailing comment, as in `summary: Short text # note: draft`, is checked
    Given fail-fast-frontmatter-plain-colon: a temporary content directory with empty notes and announcements folders
    And fail-fast-frontmatter-plain-colon: the temporary content file "notes/comment.md" holds:
      """
      ---
      title: Title
      summary: Short text # note: draft
      author: A
      status: draft
      ---
      Body
      """
    When fail-fast-frontmatter-plain-colon: I run the content check on the temporary content directory
    Then fail-fast-frontmatter-plain-colon: the exit status is 0
    And fail-fast-frontmatter-plain-colon: the output has 0 problem lines
    And fail-fast-frontmatter-plain-colon: the output does not mention "needs quotes"

  Scenario: An announcement whose author is an unquoted value such as `author: Team: Kogen` is checked
    Given fail-fast-frontmatter-plain-colon: a temporary content directory with empty notes and announcements folders
    And fail-fast-frontmatter-plain-colon: the temporary content file "announcements/team-credit.md" holds:
      """
      ---
      title: Title
      summary: Summary
      author: Team: Kogen
      status: draft
      ---
      Body
      """
    When fail-fast-frontmatter-plain-colon: I run the content check on the temporary content directory
    Then fail-fast-frontmatter-plain-colon: the exit status is 1
    And fail-fast-frontmatter-plain-colon: the output has a line for "announcements/team-credit.md" naming the field "author" and saying it needs quotes
    And fail-fast-frontmatter-plain-colon: the output has 1 problem line
