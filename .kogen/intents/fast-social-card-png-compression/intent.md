# Compress social card PNGs at the fastest zlib

Slug: fast-social-card-png-compression
Model: not applicable — a stateless rendering function whose only change is one encoder option; no state machine or interacting rules
Acceptance:
- .kogen/intents/fast-social-card-png-compression/acceptance.feature
- features/steps/fast-social-card-png-compression__site.js
- features/steps/fast-social-card-png-compression__driver/main.mjs

The build renders one 1200 by 630 social card per note and announcement through the exported function `socialCard` in src/lib/social-card.ts, called from src/pages/notes/social/[slug].png.ts and src/pages/announcements/social/[slug].png.ts. `socialCard` ends by asking sharp for a PNG with its default zlib compression level of 6. Change only that PNG encoding call at the end of `socialCard` so that it passes an explicit compression level of 1. For a title of three twelve-letter words the returned buffer starts with the bytes 0x89 0x50 0x4E 0x47 and its first IDAT zlib stream starts with 0x78 0x01; for a title of four twelve-letter words `socialCard` rejects with a message starting with 'Social card title exceeds three lines'. Nothing is removed and nothing else is added.

## Decisions
- The PNG encoding call at the end of `socialCard` in src/lib/social-card.ts passes an explicit zlib compression level of 1, fixed as a constant in that call (no setting, flag or environment variable); the first IDAT chunk of the returned buffer then has a zlib stream starting with the bytes 0x78 0x01, where level 6 gives 0x78 0x9C and level 9 gives 0x78 0xDA. (decision: D1, round 1) (evidence: src/lib/social-card.ts; src/pages/notes/social/[slug].png.ts; src/pages/announcements/social/[slug].png.ts) (source: request)
- The decoded picture is unchanged: the returned buffer decodes with sharp to 1200 by 630 pixels with three or four channels, and its raw pixel bytes are identical to those of the same card rendered by the module as it was before this change; no palette, quantisation, colour depth or layout change is made to gain speed. (decision: D2, round 1) (evidence: src/lib/social-card.ts) (source: request)
- Only the PNG encoding call in src/lib/social-card.ts changes. A title of three twelve-letter words still resolves to a buffer whose first four bytes are 0x89 0x50 0x4E 0x47, and a title of four twelve-letter words still rejects with a message starting with 'Social card title exceeds three lines'. (decision: D3, round 1) (evidence: src/lib/social-card.ts) (source: request)
- Acceptance calls `socialCard` through a driver script run as a subprocess with the repository root as working directory, importing the TypeScript module directly through Node's built-in type stripping (Node 24 per .node-version and $KOGEN_NODE), the same way the existing cache-social-card-brand-assets acceptance does. The pre-change reference for the pixel comparison is a frozen copy of the module at HEAD, stored as baseline-social-card.ts in the Intent directory. (decision: D4, round 1) (evidence: features/steps/cache-social-card-brand-assets__site.js; features/steps/cache-social-card-brand-assets__driver/main.mjs; package.json) (assumption: the acceptance Node runs .ts files natively; observed locally with Node 24.21 only) (source: request)

## Source comparison
- Scenario "The card is encoded at the fastest zlib level" (title 'Short title', label 'Note'; first IDAT zlib stream starts 0x78 0x01, rejecting the default 0x78 0x9C and level 9's 0x78 0xDA): addressed by the scenario of the same name.
- Scenario "The decoded picture is unchanged" (title 'Short title', label 'Note', date '1 December 2026'; 1200 by 630, three or four channels, raw pixel bytes identical to the default-level card): addressed by the scenario of the same name; the reference is the frozen pre-change module, so palette or quantisation changes are rejected.
- Scenario "A title of three lines still renders" (three twelve-letter words; PNG signature 0x89 0x50 0x4E 0x47 and IDAT stream starting 0x78 0x01): addressed by the scenario of the same name.
- Scenario "A title of four lines still fails" (four twelve-letter words; rejection message starts with 'Social card title exceeds three lines'): addressed by the scenario of the same name.

## Tests
- The returned PNG's first IDAT zlib stream starts with 0x78 0x01: acceptance scenario "The card is encoded at the fastest zlib level" calling socialCard through the driver (integration)
- The decoded picture is unchanged: acceptance scenario "The decoded picture is unchanged" comparing decoded raw pixels with the frozen pre-change renderer (regression)
- A three-line title still renders as a PNG at level 1: acceptance scenario "A title of three lines still renders" (regression)
- A four-line title still rejects with the existing message: acceptance scenario "A title of four lines still fails" (regression)
- The build still produces the social card routes: the configured build check (existing)

## Feasibility
- none
