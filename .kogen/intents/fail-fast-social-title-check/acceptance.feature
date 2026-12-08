Feature: Fail-fast social card title check
  This feature covers the title check that runs before the Astro build.

  Scenario: A title needing a fourth line fails
    Given fail-fast-social-title-check: a content file "notes/demo.md" containing:
      """
      ---
      title: Alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike
      ---
      Body.
      """
    And fail-fast-social-title-check: a content file "notes/short-words.md" containing:
      """
      ---
      title: abcdefghijkl abcdefghijkl abcdefghijkl abcdefghijkl
      ---
      Body.
      """
    When fail-fast-social-title-check: I run the title check on the temporary content directory
    Then fail-fast-social-title-check: the exit status is 1
    And fail-fast-social-title-check: the output mentions "notes/demo.md"
    And fail-fast-social-title-check: the output mentions "Alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike"
    And fail-fast-social-title-check: the output mentions "notes/short-words.md"

  Scenario: A title fitting three lines passes quietly
    Given fail-fast-social-title-check: a content file "notes/short.md" containing:
      """
      ---
      title: Short title
      ---
      Body.
      """
    And fail-fast-social-title-check: a content file "announcements/eight-words.mdx" containing:
      """
      ---
      title: Alpha bravo charlie delta echo foxtrot golf hotel
      ---
      Body.
      """
    When fail-fast-social-title-check: I run the title check on the temporary content directory
    Then fail-fast-social-title-check: the exit status is 0
    And fail-fast-social-title-check: the output is empty

  Scenario: A quoted title is judged without its quotes
    Given fail-fast-social-title-check: a content file "announcements/quoted.md" containing:
      """
      ---
      title: "Alpha bravo charlie delta echo foxtrot golf hotel india"
      ---
      Body.
      """
    And fail-fast-social-title-check: a content file "notes/single-quoted.md" containing:
      """
      ---
      title: 'abcdefghij abcdefghij abcdefghij abcdefghij abcdefghij abcdefghij'
      ---
      Body.
      """
    When fail-fast-social-title-check: I run the title check on the temporary content directory
    Then fail-fast-social-title-check: the exit status is 0
    And fail-fast-social-title-check: the output is empty

  Scenario: The build script orders the title check correctly
    Then fail-fast-social-title-check: the build script runs the title check after the image check and before astro build
