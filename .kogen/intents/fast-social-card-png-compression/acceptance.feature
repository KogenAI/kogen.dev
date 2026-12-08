Feature: Social card PNGs use the fastest zlib level
  This feature covers the PNG that socialCard in src/lib/social-card.ts returns.

  Scenario: The card is encoded at the fastest zlib level
    Given fast-social-card-png-compression: the card title "Short title" with label "Note"
    When fast-social-card-png-compression: socialCard is called
    Then fast-social-card-png-compression: the first IDAT zlib stream starts with the bytes "0x78 0x01"

  Scenario: The decoded picture is unchanged
    Given fast-social-card-png-compression: the card title "Short title" with label "Note"
    And fast-social-card-png-compression: the card date "1 December 2026"
    When fast-social-card-png-compression: socialCard is called
    Then fast-social-card-png-compression: it decodes to a 1200 by 630 image with three or four channels
    And fast-social-card-png-compression: its raw pixel bytes equal those of the card rendered at the default zlib level

  Scenario: A title of three lines still renders
    Given fast-social-card-png-compression: the card title is 3 twelve-letter words with label "Note"
    When fast-social-card-png-compression: socialCard is called
    Then fast-social-card-png-compression: it returns a PNG buffer whose first four bytes are "0x89 0x50 0x4E 0x47"
    Then fast-social-card-png-compression: the first IDAT zlib stream starts with the bytes "0x78 0x01"

  Scenario: A title of four lines still fails
    Given fast-social-card-png-compression: the card title is 4 twelve-letter words with label "Note"
    When fast-social-card-png-compression: socialCard is called
    Then fast-social-card-png-compression: it rejects with a message starting with "Social card title exceeds three lines"
