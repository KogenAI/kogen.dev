Feature: Social card title check reads folded and commented titles
  This feature covers how the title check reads block scalar and commented frontmatter titles.

  Scenario: A folded block title needing a fourth line fails the check
    Given fail-fast-social-title-yaml-forms: a content file "notes/folded.md" containing:
      """
      ---
      title: >-
        Alpha bravo charlie delta echo foxtrot
        golf hotel india juliet kilo lima
      ---
      Body.
      """
    When fail-fast-social-title-yaml-forms: I run the title check on the temporary content directory
    Then fail-fast-social-title-yaml-forms: the exit status is 1
    And fail-fast-social-title-yaml-forms: the output is a single line naming "notes/folded.md"

  Scenario: A folded block title that fits three lines passes quietly
    Given fail-fast-social-title-yaml-forms: a content file "announcements/folded.mdx" containing:
      """
      ---
      title: >
        Short folded
        title here
      ---
      Body.
      """
    When fail-fast-social-title-yaml-forms: I run the title check on the temporary content directory
    Then fail-fast-social-title-yaml-forms: the exit status is 0
    And fail-fast-social-title-yaml-forms: the output is empty

  Scenario: A trailing comment on an unquoted title is not counted
    Given fail-fast-social-title-yaml-forms: a content file "notes/commented.md" containing:
      """
      ---
      title: Three short lines fit here # this comment is deliberately very long and would need a fourth line
      ---
      Body.
      """
    When fail-fast-social-title-yaml-forms: I run the title check on the temporary content directory
    Then fail-fast-social-title-yaml-forms: the exit status is 0
    And fail-fast-social-title-yaml-forms: the output is empty

  Scenario: A hash inside a quoted title is kept
    Given fail-fast-social-title-yaml-forms: a content file "notes/quoted-hash.md" containing:
      """
      ---
      title: "Alpha bravo charlie delta echo # foxtrot golf hotel india juliet kilo lima"
      ---
      Body.
      """
    When fail-fast-social-title-yaml-forms: I run the title check on the temporary content directory
    Then fail-fast-social-title-yaml-forms: the exit status is 1
    And fail-fast-social-title-yaml-forms: the output is a single line naming "notes/quoted-hash.md"
