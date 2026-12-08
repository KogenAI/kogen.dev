Feature: Fail-fast article front matter and duplicate slug check
  This feature covers the content check that runs before the Astro build.

  Scenario: A published note without a date fails
    Given fail-fast-content-frontmatter-check: a temporary content directory with empty notes and announcements folders
    And fail-fast-content-frontmatter-check: the temporary content file "notes/undated.md" holds:
      """
      ---
      title: Undated
      summary: No date
      author: A
      status: published
      ---
      Body
      """
    When fail-fast-content-frontmatter-check: I run the content check on the temporary content directory
    Then fail-fast-content-frontmatter-check: the exit status is 1
    And fail-fast-content-frontmatter-check: the output has a line naming the file "undated.md" and mentioning "publishedAt"
    And fail-fast-content-frontmatter-check: the output has 1 problem line

  Scenario: A published note with an invalid date or an unknown status fails
    Given fail-fast-content-frontmatter-check: a temporary content directory with empty notes and announcements folders
    And fail-fast-content-frontmatter-check: the temporary content file "notes/bad-date.md" holds:
      """
      ---
      title: Bad date
      status: published
      publishedAt: not-a-date
      ---
      Body
      """
    And fail-fast-content-frontmatter-check: the temporary content file "announcements/odd-status.mdx" holds:
      """
      ---
      title: Odd status
      status: pending
      ---
      Body
      """
    When fail-fast-content-frontmatter-check: I run the content check on the temporary content directory
    Then fail-fast-content-frontmatter-check: the exit status is 1
    And fail-fast-content-frontmatter-check: the output has a line naming the file "bad-date.md" and mentioning "publishedAt"
    And fail-fast-content-frontmatter-check: the output has a line naming the file "odd-status.mdx" and mentioning "status"
    And fail-fast-content-frontmatter-check: the output has 2 problem lines

  Scenario: An update before publication is reported
    Given fail-fast-content-frontmatter-check: a temporary content directory with empty notes and announcements folders
    And fail-fast-content-frontmatter-check: the temporary content file "announcements/late-fix.md" holds:
      """
      ---
      title: Late fix
      status: published
      publishedAt: 2026-10-26T09:14:31Z
      updatedAt: 2026-10-01T00:00:00Z
      ---
      Body
      """
    When fail-fast-content-frontmatter-check: I run the content check on the temporary content directory
    Then fail-fast-content-frontmatter-check: the exit status is 1
    And fail-fast-content-frontmatter-check: the output has a line naming the file "late-fix.md" and mentioning "precedes"
    And fail-fast-content-frontmatter-check: the output has 1 problem line
    Given fail-fast-content-frontmatter-check: the temporary content file "announcements/late-fix.md" holds:
      """
      ---
      title: Late fix
      status: published
      publishedAt: 2026-10-26T09:14:31Z
      updatedAt: 2026-10-26T09:14:31Z
      ---
      Body
      """
    When fail-fast-content-frontmatter-check: I run the content check on the temporary content directory
    Then fail-fast-content-frontmatter-check: the exit status is 0
    And fail-fast-content-frontmatter-check: the output is empty

  Scenario: Two formats sharing one slug are reported
    Given fail-fast-content-frontmatter-check: a temporary content directory with empty notes and announcements folders
    And fail-fast-content-frontmatter-check: the temporary content file "notes/example.md" holds:
      """
      ---
      title: Example
      status: draft
      ---
      Body
      """
    And fail-fast-content-frontmatter-check: the temporary content file "notes/example.mdx" holds:
      """
      ---
      title: Example
      status: draft
      ---
      Body
      """
    When fail-fast-content-frontmatter-check: I run the content check on the temporary content directory
    Then fail-fast-content-frontmatter-check: the exit status is 1
    And fail-fast-content-frontmatter-check: the output has a line naming the files "example.md" and "example.mdx"
    And fail-fast-content-frontmatter-check: the output has 1 problem line

  Scenario: Valid front matter and out-of-scope files pass silently
    Given fail-fast-content-frontmatter-check: a temporary content directory with empty notes and announcements folders
    And fail-fast-content-frontmatter-check: the temporary content file "notes/quoted.md" holds:
      """
      ---
      title: "Quoted"
      status: "published"
      publishedAt: "2026-11-03"
      updatedAt: "2026-11-05"
      ---
      Body
      """
    And fail-fast-content-frontmatter-check: the temporary content file "notes/draft.mdx" holds:
      """
      ---
      title: Draft without a date
      ---
      Body
      """
    And fail-fast-content-frontmatter-check: the temporary content file "notes/archive/nested.md" holds:
      """
      ---
      title: Nested
      status: published
      ---
      Body
      """
    And fail-fast-content-frontmatter-check: the temporary content file "notes/readme.txt" holds:
      """
      ---
      status: published
      ---
      """
    And fail-fast-content-frontmatter-check: the temporary content file "notes/shared.md" holds:
      """
      ---
      title: Shared
      status: draft
      ---
      Body
      """
    And fail-fast-content-frontmatter-check: the temporary content file "announcements/shared.mdx" holds:
      """
      ---
      title: Shared
      status: draft
      ---
      Body
      """
    When fail-fast-content-frontmatter-check: I run the content check on the temporary content directory
    Then fail-fast-content-frontmatter-check: the exit status is 0
    And fail-fast-content-frontmatter-check: the output is empty

  Scenario: The real content passes and the check runs before Astro
    When fail-fast-content-frontmatter-check: I run the content check with no arguments
    Then fail-fast-content-frontmatter-check: the exit status is 0
    And fail-fast-content-frontmatter-check: the output is empty
    And fail-fast-content-frontmatter-check: the build script runs the content check after the social titles check and before astro build
