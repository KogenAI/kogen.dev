Feature: Fail-fast agent site config check
  This feature covers the agent site config check that runs before the Astro build.

  Scenario: A config file without a whenToUse field is rejected before any build work
    Given fail-fast-agent-site-check: a copy of agent-site.json with the field "whenToUse" removed
    When fail-fast-agent-site-check: I run the agent site check on that config file
    Then fail-fast-agent-site-check: the exit status is 1
    And fail-fast-agent-site-check: the output mentions "whenToUse"

  Scenario: A config whose origin ends in a slash or uses http is rejected
    Given fail-fast-agent-site-check: a copy of agent-site.json with the field "origin" set to "https://kogen.dev/"
    When fail-fast-agent-site-check: I run the agent site check on that config file
    Then fail-fast-agent-site-check: the exit status is 1
    And fail-fast-agent-site-check: the output mentions "origin"
    Given fail-fast-agent-site-check: a copy of agent-site.json with the field "origin" set to "http://kogen.dev"
    When fail-fast-agent-site-check: I run the agent site check on that config file
    Then fail-fast-agent-site-check: the exit status is 1
    And fail-fast-agent-site-check: the output mentions "origin"

  Scenario: The real repository config passes
    When fail-fast-agent-site-check: I run the agent site check with no arguments in the repository root
    Then fail-fast-agent-site-check: the exit status is 0
    And fail-fast-agent-site-check: the output is empty

  Scenario: The npm build stops early on a broken config
    Then fail-fast-agent-site-check: the build script runs the agent site check right after the provider check and before astro build
    And fail-fast-agent-site-check: the build script commands before astro build stop with exit 1 naming whenToUse on a config without whenToUse and create no dist directory

  Scenario: A missing, unparseable or multiply broken config is rejected with one line per problem
    Given fail-fast-agent-site-check: a config file containing:
      """
      {
      """
    When fail-fast-agent-site-check: I run the agent site check on that config file
    Then fail-fast-agent-site-check: the exit status is 1
    And fail-fast-agent-site-check: the output has 1 non-empty line
    Given fail-fast-agent-site-check: no config file exists at the path
    When fail-fast-agent-site-check: I run the agent site check on that config file
    Then fail-fast-agent-site-check: the exit status is 1
    And fail-fast-agent-site-check: the output has 1 non-empty line
    Given fail-fast-agent-site-check: a copy of agent-site.json with the field "origin" set to "kogen.dev"
    When fail-fast-agent-site-check: I run the agent site check on that config file
    Then fail-fast-agent-site-check: the exit status is 1
    And fail-fast-agent-site-check: the output mentions "origin"
    Given fail-fast-agent-site-check: a config file containing:
      """
      {"origin": "https://kogen.dev", "name": "   ", "whenToUse": "Use it."}
      """
    When fail-fast-agent-site-check: I run the agent site check on that config file
    Then fail-fast-agent-site-check: the exit status is 1
    And fail-fast-agent-site-check: the output mentions "name"
    And fail-fast-agent-site-check: the output mentions "description"
    And fail-fast-agent-site-check: the output has 2 non-empty lines
