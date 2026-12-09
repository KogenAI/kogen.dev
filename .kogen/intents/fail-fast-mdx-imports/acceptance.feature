Feature: Fail the build early on unresolved MDX imports
  This feature covers the check that reads the MDX articles in the notes and announcements content folders and reports relative imports whose target file does not exist.

  Scenario: An article in a temporary content directory imports a relative path that does not exist
    Given fail-fast-mdx-imports: a temporary content directory with empty notes and announcements folders
    And fail-fast-mdx-imports: the temporary content file "notes/broken.mdx" holds:
      """
      ---
      title: Broken
      ---
      import Chart from './missing-chart.js'

      Body
      """
    And fail-fast-mdx-imports: the temporary content file "announcements/broken-data.mdx" holds:
      """
      ---
      title: Broken data
      ---
      import {
        rows,
      } from "../shared/missing-data.json"
      import Tweet from 'astro-tweet';
      import './Panel'

      Body
      """
    And fail-fast-mdx-imports: the temporary content file "announcements/Panel.astro" holds:
      """
      <div />
      """
    When fail-fast-mdx-imports: I run the import check on the temporary content directory
    Then fail-fast-mdx-imports: the exit status is 1
    And fail-fast-mdx-imports: exactly 1 output line names the article "notes/broken.mdx" and the missing import "./missing-chart.js"
    And fail-fast-mdx-imports: exactly 1 output line names the article "announcements/broken-data.mdx" and the missing import "../shared/missing-data.json"
    And fail-fast-mdx-imports: exactly 1 output line names the article "announcements/broken-data.mdx" and the missing import "./Panel"
    And fail-fast-mdx-imports: the output has 3 problem lines

  Scenario: An article imports a relative file that exists, and another only imports astro-tweet
    Given fail-fast-mdx-imports: a temporary content directory with empty notes and announcements folders
    And fail-fast-mdx-imports: the temporary content file "notes/Chart.astro" holds:
      """
      <div />
      """
    And fail-fast-mdx-imports: the temporary content file "shared/data.json" holds:
      """
      {}
      """
    And fail-fast-mdx-imports: the temporary content file "notes/with-chart.mdx" holds:
      """
      ---
      title: With chart
      ---
      import Chart from './Chart.astro'
      import data from '../shared/data.json'

      Body
      """
    And fail-fast-mdx-imports: the temporary content file "announcements/tweet-only.mdx" holds:
      """
      ---
      title: Tweet only
      ---
      import Tweet from 'astro-tweet';

      <Tweet id="2114594000896176329" />
      """
    When fail-fast-mdx-imports: I run the import check on the temporary content directory
    Then fail-fast-mdx-imports: the exit status is 0
    And fail-fast-mdx-imports: the output is empty

  Scenario: A commented-out or code-fenced example line starting with import and a missing relative path sits inside an article body
    Given fail-fast-mdx-imports: a temporary content directory with empty notes and announcements folders
    And fail-fast-mdx-imports: the temporary content file "notes/fenced.mdx" holds:
      """
      ---
      title: Fenced
      ---
      Write it like this:

      ```mdx
      import Example from './not-a-real-file.astro'
      ```

      or like this:

      ~~~
      import Other from '../not-a-real-folder/other.astro'
      ~~~
      """
    And fail-fast-mdx-imports: the temporary content file "announcements/commented.mdx" holds:
      """
      ---
      title: Commented
      ---
      <!--
      import Old from './commented-out.astro'
      -->

      {/*
      import Older from './jsx-commented-out.astro'
      */}

      Body
      """
    When fail-fast-mdx-imports: I run the import check on the temporary content directory
    Then fail-fast-mdx-imports: the exit status is 0
    And fail-fast-mdx-imports: the output is empty

  Scenario: The scripts entry named build in package.json is read
    When fail-fast-mdx-imports: I run the import check on "src/content"
    Then fail-fast-mdx-imports: the build script runs the import check before astro build
    And fail-fast-mdx-imports: the exit status is 0
    And fail-fast-mdx-imports: the output is empty
    And fail-fast-mdx-imports: the script test file passes under node --test
