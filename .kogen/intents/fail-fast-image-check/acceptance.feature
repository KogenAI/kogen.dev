Feature: Fail-fast local image check
  This feature covers the image check that runs before the Astro build.

  Scenario: A missing Markdown image fails the check
    Given fail-fast-image-check: a content file "notes/demo.md" containing:
      """
      ---
      title: Demo
      ---
      A screenshot.

      ![Demo shot](/notes/demo/shot.png)
      """
    When fail-fast-image-check: I run the image check on the temporary content and public directories
    Then fail-fast-image-check: the exit status is 1
    And fail-fast-image-check: the output mentions "notes/demo.md"
    And fail-fast-image-check: the output mentions "/notes/demo/shot.png"

  Scenario: A missing mdx img tag source fails the check
    Given fail-fast-image-check: a content file "notes/demo.md" containing:
      """
      ![Demo shot](/notes/demo/shot.png)
      """
    And fail-fast-image-check: a content file "announcements/flow.mdx" containing:
      """
      ---
      title: Flow
      ---
      <figure><img src="/announcements/demo/flow.svg" alt="Flow" width="560" /></figure>
      """
    When fail-fast-image-check: I run the image check on the temporary content and public directories
    Then fail-fast-image-check: the exit status is 1
    And fail-fast-image-check: the output mentions "announcements/flow.mdx"
    And fail-fast-image-check: the output mentions "/announcements/demo/flow.svg"

  Scenario: Present local images and external URLs pass quietly
    Given fail-fast-image-check: a public file "notes/demo/here.png"
    And fail-fast-image-check: a public file "announcements/demo/there.svg"
    And fail-fast-image-check: a content file "notes/demo.md" containing:
      """
      ![Local](/notes/demo/here.png)

      ![Remote](https://example.com/remote.png)
      """
    And fail-fast-image-check: a content file "announcements/flow.mdx" containing:
      """
      <img src="/announcements/demo/there.svg" alt="Local" />
      <img src="http://example.com/remote.gif" alt="Remote" />
      """
    When fail-fast-image-check: I run the image check on the temporary content and public directories
    Then fail-fast-image-check: the exit status is 0
    And fail-fast-image-check: the output is empty

  Scenario: The build script runs the image check in the right order
    Then fail-fast-image-check: the build script runs the image check after the provider check and before astro build
