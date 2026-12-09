Feature: Fail-fast tweet embed check
  This feature covers the tweet embed check that runs before the Astro build.

  Scenario: Given a content directory whose notes folder holds an MDX file that uses a Tweet element but has no import of the Tweet component from astro-tweet, running the new script fails
    Given fail-fast-tweet-embed-check: a temporary content directory with empty notes and announcements folders
    And fail-fast-tweet-embed-check: the temporary content file "notes/bare.mdx" holds:
      """
      ---
      title: Bare
      ---
      Look at this.

      <Tweet id="2114594000896176329" />
      """
    When fail-fast-tweet-embed-check: I run the tweet check on the temporary content directory
    Then fail-fast-tweet-embed-check: the exit status is 1
    And fail-fast-tweet-embed-check: the output has a line naming the file "bare.mdx" and mentioning "import"
    And fail-fast-tweet-embed-check: the output has 1 problem line

  Scenario: Given an MDX file that imports Tweet correctly but has a Tweet element with id set to a value containing a non-digit such as abc123, or with no id attribute, the script rejects it
    Given fail-fast-tweet-embed-check: a temporary content directory with empty notes and announcements folders
    And fail-fast-tweet-embed-check: the temporary content file "notes/bad-id.mdx" holds:
      """
      import Tweet from 'astro-tweet';

      <Tweet id="abc123" />
      """
    And fail-fast-tweet-embed-check: the temporary content file "notes/untagged.mdx" holds:
      """
      import Tweet from 'astro-tweet';

      <Tweet />
      """
    And fail-fast-tweet-embed-check: the temporary content file "notes/expression.mdx" holds:
      """
      import Tweet from 'astro-tweet';

      <Tweet id={2114594000896176329} />
      """
    And fail-fast-tweet-embed-check: the temporary content file "announcements/launch-bad.mdx" holds:
      """
      import Tweet from "astro-tweet";

      <Tweet id="2114x4" />
      """
    And fail-fast-tweet-embed-check: the temporary content file "notes/good.mdx" holds:
      """
      import Tweet from 'astro-tweet';

      <Tweet id="2114594000896176329" />
      """
    When fail-fast-tweet-embed-check: I run the tweet check on the temporary content directory
    Then fail-fast-tweet-embed-check: the exit status is 1
    And fail-fast-tweet-embed-check: the output has a line naming the file "bad-id.mdx" and mentioning "abc123"
    And fail-fast-tweet-embed-check: the output has a line naming the file "untagged.mdx" and mentioning "id"
    And fail-fast-tweet-embed-check: the output has a line naming the file "expression.mdx" and mentioning "2114594000896176329"
    And fail-fast-tweet-embed-check: the output has a line naming the file "launch-bad.mdx" and mentioning "2114x4"
    And fail-fast-tweet-embed-check: the output has no line naming the file "good.mdx"
    And fail-fast-tweet-embed-check: the output has 4 problem lines

  Scenario: Given a content directory where every MDX file imports Tweet from astro-tweet and uses only digit ids, including MDX files with no tweets at all and an announcements folder, the script accepts it
    Given fail-fast-tweet-embed-check: a temporary content directory with empty notes and announcements folders
    And fail-fast-tweet-embed-check: the temporary content file "notes/two-tweets.mdx" holds:
      """
      import Tweet from 'astro-tweet';

      <Tweet id="2114594000896176329" />

      Some text.

      <Tweet id='2113156432874918231' />
      """
    And fail-fast-tweet-embed-check: the temporary content file "notes/plain.mdx" holds:
      """
      ---
      title: Plain
      ---
      No tweets here.
      """
    And fail-fast-tweet-embed-check: the temporary content file "notes/imported-only.mdx" holds:
      """
      import Tweet from 'astro-tweet';

      No tweets here either.
      """
    And fail-fast-tweet-embed-check: the temporary content file "announcements/launch.mdx" holds:
      """
      import Tweet from 'astro-tweet';

      <Tweet id="2113156432874918231" />
      """
    And fail-fast-tweet-embed-check: the temporary content file "other/outside.mdx" holds:
      """
      <Tweet id="abc" />
      """
    When fail-fast-tweet-embed-check: I run the tweet check on the temporary content directory
    Then fail-fast-tweet-embed-check: the exit status is 0
    And fail-fast-tweet-embed-check: the output is empty

  Scenario: Running the build script in package.json with a bad tweet embed in src/content
    Given fail-fast-tweet-embed-check: a temporary copy of the project whose content file "src/content/notes/broken-tweet.mdx" holds:
      """
      ---
      title: Broken tweet
      status: draft
      ---
      <Tweet id="abc123" />
      """
    When fail-fast-tweet-embed-check: I run the build script of the temporary project copy
    Then fail-fast-tweet-embed-check: the exit status is 1
    And fail-fast-tweet-embed-check: the output has a line naming the file "broken-tweet.mdx" and mentioning "abc123"
    And fail-fast-tweet-embed-check: the Astro build did not start and no dist output exists

  Scenario: The real content passes and the check runs right after the image check
    When fail-fast-tweet-embed-check: I run the tweet check with no arguments
    Then fail-fast-tweet-embed-check: the exit status is 0
    And fail-fast-tweet-embed-check: the output is empty
    And fail-fast-tweet-embed-check: the build script runs the tweet check after the image check and before astro build
