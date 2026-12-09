Feature: Fail-fast redirect source live check
  This feature covers the redirect check rejecting a source that is still the live address of a published article.

  Scenario: A redirect source that is the live address of a published note is rejected
    Given fail-fast-redirect-source-live: a temporary content directory with the file "notes/target.md" whose front matter lines are "title: Target | status: published | publishedAt: 2026-02-01"
    And fail-fast-redirect-source-live: a temporary content directory with the file "notes/old-note.md" whose front matter lines are "title: Old note | status: published | publishedAt: 2026-01-01"
    When fail-fast-redirect-source-live: I run the redirect check on the temporary content directory with the redirect "/notes/2026-01-01/old-note/" to "/notes/2026-02-01/target/"
    Then fail-fast-redirect-source-live: the exit status is 1
    And fail-fast-redirect-source-live: the output is one line mentioning "/notes/2026-01-01/old-note/" and "old-note.md"

  Scenario: A redirect source that is the live address of a published announcement is rejected
    Given fail-fast-redirect-source-live: a temporary content directory with the file "announcements/target.md" whose front matter lines are "title: Target | status: published | publishedAt: 2026-02-01"
    And fail-fast-redirect-source-live: a temporary content directory with the file "announcements/old-post.mdx" whose front matter lines are "title: Old post | status: published | publishedAt: 2026-01-01T09:30:00Z"
    When fail-fast-redirect-source-live: I run the redirect check on the temporary content directory with the redirect "/announcements/2026-01-01/old-post/" to "/announcements/2026-02-01/target/"
    Then fail-fast-redirect-source-live: the exit status is 1
    And fail-fast-redirect-source-live: the output is one line mentioning "/announcements/2026-01-01/old-post/" and "old-post.mdx"

  Scenario: A source whose slug is gone from the collection is accepted
    Given fail-fast-redirect-source-live: a temporary content directory with the file "notes/target.md" whose front matter lines are "title: Target | status: published | publishedAt: 2026-02-01"
    And fail-fast-redirect-source-live: a temporary content directory with the file "notes/draft.md" whose front matter lines are "title: Draft | status: draft | publishedAt: 2026-01-01"
    And fail-fast-redirect-source-live: a temporary content directory with the file "notes/moved.md" whose front matter lines are "title: Moved | status: published | publishedAt: 2026-03-05"
    And fail-fast-redirect-source-live: a temporary content directory with the file "notes/shared.md" whose front matter lines are "title: Shared | status: published | publishedAt: 2026-01-01"
    And fail-fast-redirect-source-live: a temporary content directory with the file "announcements/target.md" whose front matter lines are "title: Target | status: published | publishedAt: 2026-02-01"
    When fail-fast-redirect-source-live: I run the redirect check on the temporary content directory with the redirect "/notes/2026-01-01/gone/" to "/notes/2026-02-01/target/"
    Then fail-fast-redirect-source-live: the exit status is 0
    And fail-fast-redirect-source-live: the output is empty
    When fail-fast-redirect-source-live: I run the redirect check on the temporary content directory with the redirect "/notes/2026-01-01/draft/" to "/notes/2026-02-01/target/"
    Then fail-fast-redirect-source-live: the exit status is 0
    And fail-fast-redirect-source-live: the output is empty
    When fail-fast-redirect-source-live: I run the redirect check on the temporary content directory with the redirect "/notes/2026-01-01/moved/" to "/notes/2026-02-01/target/"
    Then fail-fast-redirect-source-live: the exit status is 0
    And fail-fast-redirect-source-live: the output is empty
    When fail-fast-redirect-source-live: I run the redirect check on the temporary content directory with the redirect "/announcements/2026-01-01/shared/" to "/announcements/2026-02-01/target/"
    Then fail-fast-redirect-source-live: the exit status is 0
    And fail-fast-redirect-source-live: the output is empty

  Scenario: The repository's own redirects still pass
    When fail-fast-redirect-source-live: I run the redirect check in the repository root
    Then fail-fast-redirect-source-live: the exit status is 0
    And fail-fast-redirect-source-live: the output is empty
    And fail-fast-redirect-source-live: the build script runs the redirect check before astro build
