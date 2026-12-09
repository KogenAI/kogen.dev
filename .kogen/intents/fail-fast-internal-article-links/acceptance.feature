Feature: Fail-fast internal article link check
  This feature covers the internal article link check that runs before the Astro build.

  Scenario: A link to a note whose date segment differs from the target's publishedAt is reported
    Given fail-fast-internal-article-links: a temporary content directory with empty notes and announcements folders
    And fail-fast-internal-article-links: the temporary content file "notes/target.md" holds:
      """
      ---
      title: Target
      summary: A target note.
      author: Someone
      status: published
      publishedAt: 2026-02-02
      ---
      The target body.
      """
    And fail-fast-internal-article-links: the temporary content file "announcements/linker.md" holds:
      """
      ---
      title: Linker
      summary: Links to the target note with a stale date.
      author: Someone
      status: published
      publishedAt: 2026-03-01
      ---
      Read [the target](/notes/2026-01-01/target/) for details.
      """
    When fail-fast-internal-article-links: I run the internal link check on the temporary content directory
    Then fail-fast-internal-article-links: the exit status is 1
    And fail-fast-internal-article-links: the output has a line naming the file "linker.md" and mentioning "/notes/2026-01-01/target/"
    And fail-fast-internal-article-links: the output has 1 problem line

  Scenario: A link to a slug with no matching file is reported
    Given fail-fast-internal-article-links: a temporary content directory with empty notes and announcements folders
    And fail-fast-internal-article-links: the temporary content file "announcements/other.md" holds:
      """
      ---
      title: Other
      summary: An announcement with another slug.
      author: Someone
      status: published
      publishedAt: 2026-03-03
      ---
      Some text.
      """
    And fail-fast-internal-article-links: the temporary content file "notes/linker.md" holds:
      """
      ---
      title: Linker
      summary: Links to an announcement that does not exist.
      author: Someone
      status: published
      publishedAt: 2026-03-04
      ---
      See [the announcement](/announcements/2026-03-03/missing-slug/).
      """
    When fail-fast-internal-article-links: I run the internal link check on the temporary content directory
    Then fail-fast-internal-article-links: the exit status is 1
    And fail-fast-internal-article-links: the output has a line naming the file "linker.md" and mentioning "/announcements/2026-03-03/missing-slug/"
    And fail-fast-internal-article-links: the output has 1 problem line

  Scenario: Valid dated links, index links and external links pass quietly
    Given fail-fast-internal-article-links: a temporary content directory with empty notes and announcements folders
    And fail-fast-internal-article-links: the temporary content file "notes/target.md" holds:
      """
      ---
      title: Target
      summary: A target note.
      author: Someone
      status: published
      publishedAt: 2026-01-01
      ---
      The target body.
      """
    And fail-fast-internal-article-links: the temporary content file "announcements/news.mdx" holds:
      """
      ---
      title: News
      summary: An announcement written in MDX.
      author: Someone
      status: published
      publishedAt: "2026-04-05T10:00:00Z"
      ---
      The news body.
      """
    And fail-fast-internal-article-links: the temporary content file "notes/linker.md" holds:
      """
      ---
      title: Linker
      summary: Links that are all fine.
      author: Someone
      status: published
      publishedAt: 2026-05-05
      ---
      A [valid note link](/notes/2026-01-01/target/), a [valid announcement link](/announcements/2026-04-05/news/),
      the [notes index](/notes/), the [announcements index](/announcements/) and an
      [external page](https://example.com/notes/2026-01-01/x/).
      """
    When fail-fast-internal-article-links: I run the internal link check on the temporary content directory
    Then fail-fast-internal-article-links: the exit status is 0
    And fail-fast-internal-article-links: the output is empty

  Scenario: The build script runs the link check in the right order
    When fail-fast-internal-article-links: I read the build script of package.json
    Then fail-fast-internal-article-links: the build script runs the internal link check after the image check and before astro build
