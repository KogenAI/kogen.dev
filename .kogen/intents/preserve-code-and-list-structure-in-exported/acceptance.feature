Feature: Preserve code and list structure in exported agent Markdown
  This feature covers the Markdown page twins that the agent content build exports under dist/agent-content.

  Scenario: A page with indented code is exported
    Given preserve-code-and-list-structure-in-exported: a built page "/code" whose main content is:
      """
      <h1>Code sample</h1>
      <p>Before<br>   outside line</p>
      <pre>if ok:
          run()</pre>
      <p>After<br>   trailing line</p>
      """
    When preserve-code-and-list-structure-in-exported: the agent Markdown is generated from the built pages
    Then preserve-code-and-list-structure-in-exported: the exported Markdown for "/code" contains these consecutive lines:
      """
      ```
      if ok:
          run()
      ```
      """
    And preserve-code-and-list-structure-in-exported: the exported Markdown for "/code" contains the line "outside line"
    And preserve-code-and-list-structure-in-exported: the exported Markdown for "/code" contains the line "trailing line"

  Scenario: A page with an ordered list is exported
    Given preserve-code-and-list-structure-in-exported: a built page "/steps" whose main content is:
      """
      <h1>Steps</h1>
      <ol><li>Install</li><li>Configure</li><li>Run</li></ol>
      """
    When preserve-code-and-list-structure-in-exported: the agent Markdown is generated from the built pages
    Then preserve-code-and-list-structure-in-exported: the exported Markdown for "/steps" contains these lines in order:
      """
      1. Install
      2. Configure
      3. Run
      """
    And preserve-code-and-list-structure-in-exported: the exported Markdown for "/steps" has no line starting with "- "

  Scenario: A page with an unordered list is exported next to an ordered one
    Given preserve-code-and-list-structure-in-exported: a built page "/mixed" whose main content is:
      """
      <h1>Mixed</h1>
      <ul><li>Apples</li><li>Pears</li></ul>
      <ol><li>Install</li><li>Configure</li></ol>
      """
    When preserve-code-and-list-structure-in-exported: the agent Markdown is generated from the built pages
    Then preserve-code-and-list-structure-in-exported: the exported Markdown for "/mixed" contains these lines in order:
      """
      - Apples
      - Pears
      1. Install
      2. Configure
      """
    And preserve-code-and-list-structure-in-exported: the exported Markdown for "/mixed" has no line starting with "1. Apples"
