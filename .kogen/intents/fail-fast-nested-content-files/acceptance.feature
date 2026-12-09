Feature: Fail the content check for article files in a content subfolder
  This feature covers the content check reporting .md and .mdx files that sit in a subfolder of the notes or announcements content folder.

  Scenario: A valid note inside a notes subfolder fails the content check
    Given fail-fast-nested-content-files: a temporary content directory with empty notes and announcements folders
    And fail-fast-nested-content-files: the temporary content file "notes/archive/old.md" holds:
      """
      ---
      title: Old note
      summary: Kept for reference
      author: A
      status: draft
      ---
      Body
      """
    When fail-fast-nested-content-files: I run the content check on the temporary content directory
    Then fail-fast-nested-content-files: the exit status is 1
    And fail-fast-nested-content-files: the output has 1 line naming "notes/archive/old.md" and containing "must sit directly in the collection folder"
    And fail-fast-nested-content-files: the output has 1 problem line

  Scenario: A valid .mdx announcement two subfolders deep fails the content check
    Given fail-fast-nested-content-files: a temporary content directory with empty notes and announcements folders
    And fail-fast-nested-content-files: the temporary content file "notes/direct.md" holds:
      """
      ---
      title: Direct note
      summary: Sits in the folder
      author: A
      status: draft
      ---
      Body
      """
    And fail-fast-nested-content-files: the temporary content file "announcements/2026/spring/launch.mdx" holds:
      """
      ---
      title: Launch
      summary: Spring launch
      author: A
      status: draft
      ---
      Body
      """
    When fail-fast-nested-content-files: I run the content check on the temporary content directory
    Then fail-fast-nested-content-files: the exit status is 1
    And fail-fast-nested-content-files: the output has 1 line naming "announcements/2026/spring/launch.mdx" and containing "must sit directly in the collection folder"
    And fail-fast-nested-content-files: the output has 1 problem line

  Scenario: Non-article files in a subfolder do not fail the content check
    Given fail-fast-nested-content-files: a temporary content directory with empty notes and announcements folders
    And fail-fast-nested-content-files: the temporary content file "notes/direct.md" holds:
      """
      ---
      title: Direct note
      summary: Sits in the folder
      author: A
      status: draft
      ---
      Body
      """
    And fail-fast-nested-content-files: the temporary content file "announcements/direct.mdx" holds:
      """
      ---
      title: Direct announcement
      summary: Sits in the folder
      author: A
      status: draft
      ---
      Body
      """
    And fail-fast-nested-content-files: the temporary content file "notes/archive/cover.png" holds:
      """
      not really a png
      """
    And fail-fast-nested-content-files: the temporary content file "announcements/media/deep/readme.txt" holds:
      """
      plain text
      """
    When fail-fast-nested-content-files: I run the content check on the temporary content directory
    Then fail-fast-nested-content-files: the exit status is 0
    And fail-fast-nested-content-files: the output is empty

  Scenario: The repository's own content passes the content check
    When fail-fast-nested-content-files: I run the content check on "src/content"
    Then fail-fast-nested-content-files: the exit status is 0
    And fail-fast-nested-content-files: the output is empty
    And fail-fast-nested-content-files: the script test file passes under node --test
    And fail-fast-nested-content-files: the script test file has cases for files in subfolders
