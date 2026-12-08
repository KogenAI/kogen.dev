Feature: Astro build concurrency
  This feature covers the page rendering concurrency in the Astro configuration.

  Scenario: The build options in the Astro configuration set a concurrency of exactly four pages
    Given astro-build-concurrency: the Astro configuration is loaded
    Then astro-build-concurrency: the build option concurrency is 4
    And astro-build-concurrency: the build option inlineStylesheets is "always"
    And astro-build-concurrency: the other existing options are unchanged

  Scenario: A full build still succeeds with the new setting and produces the same pages
    Given astro-build-concurrency: the Astro configuration is loaded
    When astro-build-concurrency: I run the build command from the scripts section of package.json
    Then astro-build-concurrency: the build command exits with status 0
    And astro-build-concurrency: the built file "dist/index.html" exists
    And astro-build-concurrency: the built file "dist/get-started/index.html" exists
    And astro-build-concurrency: the built file "dist/notes/index.html" exists
    And astro-build-concurrency: the built file "dist/announcements/index.html" exists
    And astro-build-concurrency: the build option concurrency is 4
