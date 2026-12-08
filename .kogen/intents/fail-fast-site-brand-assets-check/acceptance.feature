Feature: Fail-fast check of the site's fixed public images
  This feature covers the image check that runs before the Astro build and the four fixed public files the site code needs on every build.

  Scenario: Running the image check with a public directory that lacks the wordmark SVG in its brand folder fails
    Given fail-fast-site-brand-assets-check: a public directory containing the four fixed files
    And fail-fast-site-brand-assets-check: the public file "brand/kogen-wordmark-black.svg" is removed
    When fail-fast-site-brand-assets-check: I run the image check on the temporary content and public directories
    Then fail-fast-site-brand-assets-check: the exit status is 1
    And fail-fast-site-brand-assets-check: a line of the output mentions "brand/kogen-wordmark-black.svg" and the temporary public directory

  Scenario: When the public directory lacks the kit SVG, the favicon and the default social image all at once, the check reports every one of them
    Given fail-fast-site-brand-assets-check: a public directory containing the four fixed files
    And fail-fast-site-brand-assets-check: the public file "brand/kogen-kit-black.svg" is removed
    And fail-fast-site-brand-assets-check: the public file "favicon.svg" is removed
    And fail-fast-site-brand-assets-check: the public file "og.png" is removed
    When fail-fast-site-brand-assets-check: I run the image check on the temporary content and public directories
    Then fail-fast-site-brand-assets-check: the exit status is 1
    And fail-fast-site-brand-assets-check: the output has exactly 3 problem lines
    And fail-fast-site-brand-assets-check: a line of the output mentions "brand/kogen-kit-black.svg" and the temporary public directory
    And fail-fast-site-brand-assets-check: a line of the output mentions "favicon.svg" and the temporary public directory
    And fail-fast-site-brand-assets-check: a line of the output mentions "og.png" and the temporary public directory

  Scenario: A public directory containing all four fixed files and a content directory with no missing images passes cleanly
    Given fail-fast-site-brand-assets-check: a public directory containing the four fixed files
    And fail-fast-site-brand-assets-check: a public file "notes/demo/here.png"
    And fail-fast-site-brand-assets-check: a content file "notes/demo.md" containing:
      """
      ![Local](/notes/demo/here.png)
      """
    When fail-fast-site-brand-assets-check: I run the image check on the temporary content and public directories
    Then fail-fast-site-brand-assets-check: the exit status is 0
    And fail-fast-site-brand-assets-check: the output is empty
    When fail-fast-site-brand-assets-check: I remove the public file "og.png" and run the image check again
    Then fail-fast-site-brand-assets-check: the exit status is 1
    And fail-fast-site-brand-assets-check: a line of the output mentions "og.png" and the temporary public directory

  Scenario: A missing fixed file combined with a missing content image is reported together
    Given fail-fast-site-brand-assets-check: a public directory containing the four fixed files
    And fail-fast-site-brand-assets-check: the public file "og.png" is removed
    And fail-fast-site-brand-assets-check: a content file "notes/demo.md" containing:
      """
      ![Demo shot](/notes/demo/shot.png)
      """
    When fail-fast-site-brand-assets-check: I run the image check on the temporary content and public directories
    Then fail-fast-site-brand-assets-check: the exit status is 1
    And fail-fast-site-brand-assets-check: a line of the output mentions "notes/demo.md" and "/notes/demo/shot.png"
    And fail-fast-site-brand-assets-check: the output mentions "/notes/demo/shot.png"
    And fail-fast-site-brand-assets-check: a line of the output mentions "og.png" and the temporary public directory
