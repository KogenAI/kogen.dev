# Read social card brand images once per build

Slug: cache-social-card-brand-assets
Model: not applicable — a stateless rendering function with one memoized input; no state machine or interacting rules
Acceptance:
- .kogen/intents/cache-social-card-brand-assets/acceptance.feature
- features/steps/cache-social-card-brand-assets__site.js
- features/steps/cache-social-card-brand-assets__driver/main.mjs

src/lib/social-card.ts currently reads public/brand/kogen-kit-black.svg and public/brand/kogen-wordmark-black.svg and base64-encodes both inside `socialCard`, which runs once per published note and once per announcement. Change only src/lib/social-card.ts so that the two brand files are read and base64-encoded once, at first use, and every later card in the same build reuses the same encoded values, including cards rendered concurrently. The card layout and the PNG bytes stay as they are. The in-function reads are replaced by the shared loader; nothing else is removed or added.

## Decisions
- The two brand files are read and base64-encoded once, at first use, and the same encoded values are reused by every later card in the same build, including when cards are rendered concurrently: concurrent first-use renders share one in-flight load, so each brand file is read exactly once. (decision: D1, round 1) (evidence: src/lib/social-card.ts; src/pages/notes/social/[slug].png.ts; src/pages/announcements/social/[slug].png.ts) (source: request)
- The `socialCard` function body contains no file read; the reads of public/brand/kogen-kit-black.svg and public/brand/kogen-wordmark-black.svg live elsewhere in the module. (decision: D2, round 1) (evidence: src/lib/social-card.ts) (source: request)
- A failed read is not remembered: when a load rejects, the next card render reads the files again instead of reusing the rejected result. (decision: D3, round 1) (evidence: src/lib/social-card.ts) (source: request)
- The load happens at first use, not at module import: importing the module reads no brand file before the first card is rendered. (decision: D4, round 1) (evidence: src/lib/social-card.ts) (source: request)
- Only src/lib/social-card.ts changes; the SVG layout, the card text handling and the PNG bytes are unchanged, and the exported `socialCard` signature stays the same so the two page routes need no edit. (decision: D5, round 1) (evidence: src/lib/social-card.ts; src/pages/notes/social/[slug].png.ts; src/pages/announcements/social/[slug].png.ts) (source: request)
- Acceptance observes reads by wrapping Node's file reading functions in a driver script run with the repository root as working directory, and imports the TypeScript module directly through Node's built-in TypeScript type stripping (Node 24 per .node-version and $KOGEN_NODE). (decision: D6, round 1) (evidence: package.json; features/steps/README.md) (assumption: the acceptance Node runs .ts files natively; observed locally with Node 24.21 only) (source: request)
- After npm run build, every PNG under dist/notes/social (and, as the same renderer serves them, dist/announcements/social) holds a 1200 by 630 PNG byte-identical to the PNG the same page produced before this change. Acceptance runs `npm run build` on a temporary copy of the repository as it is and on a second temporary copy whose src/lib/social-card.ts is replaced by the frozen pre-change module (baseline-social-card.ts in the Intent directory, identical to the module at the base commit), then compares the PNG files byte for byte and checks their dimensions. A full local build takes about 6 seconds, so both builds fit the per-step limit; the working tree's dist/ is not touched. (decision: D7, round 1) (evidence: package.json; src/pages/notes/social/[slug].png.ts; src/pages/announcements/social/[slug].png.ts; src/lib/social-card.ts) (source: request)

## Source comparison
- Acceptance 1 (renderer body has no file read, reads still appear elsewhere): addressed by scenario "The renderer function in src/lib/social-card.ts no longer reads brand files itself".
- Acceptance 2 (five concurrent cards read each file exactly once): addressed by scenario "Rendering several cards reads each brand file at most once", which also asserts no read at import.
- Acceptance 3 (after npm run build the dist social PNGs are 1200 by 630 and byte-identical to the previous commit's): addressed by scenario "The cached values do not change the picture", which runs npm run build on a copy of the current tree and on a copy with the pre-change module and compares every PNG under dist/notes/social and dist/announcements/social; the same scenario also renders every note and announcement title in-process and asserts each brand file is read at most once, so it distinguishes the new code from the old.
- Acceptance 4 (failed read not remembered): addressed by scenario "A failed read is not remembered"; the failure is injected by making the first read of the kit file reject through the wrapped read function rather than moving the file, and a third render asserts no further reads after recovery.

## Tests
- Brand file reads happen outside the card-rendering function: acceptance scenario reading src/lib/social-card.ts (scenario)
- Each brand file is read exactly once across concurrent renders and not at import: acceptance scenario running the driver with counted reads (integration)
- The built social PNGs are byte-identical to the pre-change build and each brand file is read at most once across all titles: acceptance scenario running npm run build on two copies (regression)
- A rejected read is not cached and recovery reuses the cache: acceptance scenario with an injected first-read failure (integration)

## Feasibility
- none
