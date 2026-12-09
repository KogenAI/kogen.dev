Feature: Reject duplicate provider names before the Astro build
  This feature covers the provider check reporting provider names listed more than once in the providers data file or in the CLI provider names file.

  Scenario: A providers data file lists the provider chatgpt twice, and the names file lists chatgpt once
    Given fail-fast-duplicate-provider-names: a temporary directory for the provider files
    And fail-fast-duplicate-provider-names: the providers data file lists these real providers in this order:
      """
      chatgpt
      chatgpt
      """
    And fail-fast-duplicate-provider-names: the CLI provider names file lists these names in this order:
      """
      chatgpt
      """
    When fail-fast-duplicate-provider-names: I run the provider check on the temporary files
    Then fail-fast-duplicate-provider-names: the exit status is 1
    And fail-fast-duplicate-provider-names: the output has a line naming "chatgpt" and the "providers data" file
    And fail-fast-duplicate-provider-names: the output has 1 problem line

  Scenario: The CLI provider names file lists the name chatgpt on two separate lines, and the providers data file has one valid chatgpt entry
    Given fail-fast-duplicate-provider-names: a temporary directory for the provider files
    And fail-fast-duplicate-provider-names: the providers data file lists these real providers in this order:
      """
      chatgpt
      """
    And fail-fast-duplicate-provider-names: the CLI provider names file lists these names in this order:
      """
      chatgpt
      chatgpt
      """
    When fail-fast-duplicate-provider-names: I run the provider check on the temporary files
    Then fail-fast-duplicate-provider-names: the exit status is 1
    And fail-fast-duplicate-provider-names: the output has a line naming "chatgpt" and the "CLI provider names" file
    And fail-fast-duplicate-provider-names: the output has 1 problem line

  Scenario: Both files list chatgpt twice and also contain a second, different duplicated provider
    Given fail-fast-duplicate-provider-names: a temporary directory for the provider files
    And fail-fast-duplicate-provider-names: the providers data file lists these real providers in this order:
      """
      chatgpt
      supergrok
      chatgpt
      supergrok
      supergrok
      """
    And fail-fast-duplicate-provider-names: the CLI provider names file lists these names in this order:
      """
      chatgpt
      supergrok
      chatgpt
      supergrok
      supergrok
      """
    When fail-fast-duplicate-provider-names: I run the provider check on the temporary files
    Then fail-fast-duplicate-provider-names: the exit status is 1
    And fail-fast-duplicate-provider-names: the output has a line naming "chatgpt" and the "providers data" file
    And fail-fast-duplicate-provider-names: the output has a line naming "chatgpt" and the "CLI provider names" file
    And fail-fast-duplicate-provider-names: the output has a line naming "supergrok" and the "providers data" file
    And fail-fast-duplicate-provider-names: the output has a line naming "supergrok" and the "CLI provider names" file
    And fail-fast-duplicate-provider-names: the output has 4 problem lines

  Scenario: The real /src/data/providers.json and /src/data/cli-provider-names.txt, each with every name listed once, are passed in
    When fail-fast-duplicate-provider-names: I run the provider check on the real provider files
    Then fail-fast-duplicate-provider-names: the exit status is 0
    And fail-fast-duplicate-provider-names: the output is empty
    And fail-fast-duplicate-provider-names: the script test file passes under node --test
    And fail-fast-duplicate-provider-names: the script test file runs the provider check script
