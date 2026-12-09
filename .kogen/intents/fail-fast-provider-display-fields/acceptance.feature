Feature: Reject missing or unusable provider display fields before the Astro build
  This feature covers the provider check reporting a missing or blank account, kind, instructions label or instructions link, and an instructions link that is not an absolute https or relative-root URL.

  Scenario: A provider with no instructions object is reported before the Astro build
    Given fail-fast-provider-display-fields: a temporary directory for the provider files
    And fail-fast-provider-display-fields: the providers data file lists the real provider "chatgpt"
    And fail-fast-provider-display-fields: the providers data file lists the real provider "anthropic" without its "instructions"
    And fail-fast-provider-display-fields: the CLI provider names file lists the providers of the data file
    When fail-fast-provider-display-fields: I run the provider check on the temporary files
    Then fail-fast-provider-display-fields: the exit status is 1
    And fail-fast-provider-display-fields: one output line names the provider "anthropic" and the field "instructions"
    And fail-fast-provider-display-fields: the output has 1 problem line

  Scenario: A provider with a blank account or kind is reported
    Given fail-fast-provider-display-fields: a temporary directory for the provider files
    And fail-fast-provider-display-fields: the providers data file lists the real provider "chatgpt" with its "account" set to ""
    And fail-fast-provider-display-fields: the providers data file lists the real provider "supergrok" without its "kind"
    And fail-fast-provider-display-fields: the providers data file lists the real provider "anthropic" with its "instructions.label" set to "   "
    And fail-fast-provider-display-fields: the CLI provider names file lists the providers of the data file
    When fail-fast-provider-display-fields: I run the provider check on the temporary files
    Then fail-fast-provider-display-fields: the exit status is 1
    And fail-fast-provider-display-fields: one output line names the provider "chatgpt" and the field "account"
    And fail-fast-provider-display-fields: one output line names the provider "supergrok" and the field "kind"
    And fail-fast-provider-display-fields: one output line names the provider "anthropic" and the field "label"
    And fail-fast-provider-display-fields: the output has 3 problem lines

  Scenario: A provider whose instructions link is not a usable URL is reported
    Given fail-fast-provider-display-fields: a temporary directory for the provider files
    And fail-fast-provider-display-fields: the providers data file lists the real provider "chatgpt" with its "instructions.href" set to "docs"
    And fail-fast-provider-display-fields: the providers data file lists the real provider "supergrok" with its "instructions.href" set to "http://example.com/setup"
    And fail-fast-provider-display-fields: the providers data file lists the real provider "anthropic" with its "instructions.href" set to "https://example.com/setup"
    And fail-fast-provider-display-fields: the providers data file lists the real provider "claude-code" with its "instructions.href" set to "/get-started/#claude"
    And fail-fast-provider-display-fields: the providers data file lists the real provider "opencode-go" without its "instructions.href"
    And fail-fast-provider-display-fields: the CLI provider names file lists the providers of the data file
    When fail-fast-provider-display-fields: I run the provider check on the temporary files
    Then fail-fast-provider-display-fields: the exit status is 1
    And fail-fast-provider-display-fields: one output line names the provider "chatgpt" and the field "href"
    And fail-fast-provider-display-fields: one output line names the provider "supergrok" and the field "href"
    And fail-fast-provider-display-fields: one output line names the provider "opencode-go" and the field "href"
    And fail-fast-provider-display-fields: the output has 3 problem lines

  Scenario: The real data still passes
    When fail-fast-provider-display-fields: I run the provider check on the committed provider files
    Then fail-fast-provider-display-fields: the exit status is 0
    And fail-fast-provider-display-fields: the output is empty
    And fail-fast-provider-display-fields: the script test file passes under node --test
    And fail-fast-provider-display-fields: the script test file runs the provider check script on a provider without instructions and on the hrefs "docs" and "http://example.com/setup"
