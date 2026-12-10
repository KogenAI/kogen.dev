# Preserve code and list structure in exports

Slug: preserve-code-and-list-structure-in-exported
Model: not applicable — a stateless transformation of built HTML into Markdown files
Acceptance:
- .kogen/intents/preserve-code-and-list-structure-in-exported/acceptance.feature
- features/steps/preserve-code-and-list-structure-in-exported__site.js

`scripts/build-agent-content.py` renders each built page to Markdown for `dist/agent-content`. After rendering, it strips leading whitespace from every line of the whole document, which also flattens the indentation inside fenced code blocks, and its list renderer writes every list item with a dash bullet, even inside ordered lists. Indented code and numbered instructions therefore change meaning in the exported Markdown.

This change keeps the indentation of lines inside fenced code blocks when the rendered page Markdown is normalized (lines outside fences are still stripped of leading whitespace), and renders items of an ordered HTML list as numbered Markdown items (`1.`, `2.`, and so on) in source order while items of an unordered list stay dash bullets. Nothing else in the export changes, and nothing is removed.

## Decisions
- Only `scripts/build-agent-content.py` changes. The leading-whitespace normalization of the rendered page Markdown becomes fence-aware: lines between an opening and a closing ``` fence keep their leading whitespace, and every line outside a fence is still stripped of leading spaces and tabs. (evidence: scripts/build-agent-content.py; package.json) (source: request)
- Items of an `ol` are written `1. `, `2. `, `3. ` and so on, counting from 1 in source order; items of a `ul` are written `- `. The request does not mention a `start` attribute, so it is not interpreted. (evidence: scripts/build-agent-content.py) (assumption: the HTML `start` attribute and reversed ordered lists are not honored; numbering always begins at 1) (source: request)
- Acceptance runs the real `scripts/build-agent-content.py` through python3 in a temporary site directory holding copies of `agent-site.json` and `lib/article-redirects.json` plus a hand-written built page under `dist`, instead of running the whole Astro build; the script reads only those relative paths and `dist`. (evidence: scripts/build-agent-content.py; agent-site.json; lib/article-redirects.json; package.json) (source: request)
- Blank-line collapsing of three or more newlines is unchanged and still applies inside fences; the request only concerns leading whitespace. (decision: D4, round 1) (evidence: scripts/build-agent-content.py) (source: request)
- Only scripts/build-agent-content.py changes. The leading-whitespace normalization of the rendered page Markdown becomes fence-aware: lines between an opening and a closing ``` fence keep their leading whitespace, and every line outside a fence is still stripped of leading spaces and tabs. (decision: D1, round 1) (evidence: scripts/build-agent-content.py; package.json) (source: request)
- Items of an ol are written 1. , 2. , 3. and so on, counting from 1 in source order; items of a ul are written - . The request does not mention a start attribute, so it is not interpreted. (decision: D2, round 1) (evidence: scripts/build-agent-content.py) (assumption: the HTML start attribute and reversed ordered lists are not honored; numbering always begins at 1) (source: request)
- Acceptance runs the real scripts/build-agent-content.py through python3 in a temporary site directory holding copies of agent-site.json and lib/article-redirects.json plus a hand-written built page under dist, instead of running the whole Astro build; the script reads only those relative paths and dist. (decision: D3, round 1) (evidence: scripts/build-agent-content.py; agent-site.json; lib/article-redirects.json; package.json) (source: request)

## Source comparison
- Fenced code keeps its indentation, lines outside fences are still stripped (Build 1, Acceptance 1): addressed by scenario "A page with indented code is exported", which checks that a preformatted block's second line, indented by four spaces, keeps those four spaces inside the fence, and that indented lines before and after the block are still stripped.
- Ordered lists become `1. `, `2. `, `3. ` in source order and not dash bullets (Build 2, Acceptance 2): addressed by scenario "A page with an ordered list is exported".
- Unordered lists stay dash bullets next to an ordered list, so numbering every list is rejected (Build 2, Acceptance 3): addressed by scenario "A page with an unordered list is exported next to an ordered one".

## Tests
- Fenced code keeps leading whitespace and other lines are still stripped: acceptance scenario exporting a page with a `pre` block and indented lines around it (scenario)
- Ordered list items are numbered in source order and not dash bullets: acceptance scenario exporting a three-item `ol` (scenario)
- Unordered list items stay dash bullets beside a numbered list: acceptance scenario exporting a `ul` and an `ol` on one page (scenario)

## Feasibility
- none
