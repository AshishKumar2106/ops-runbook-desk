# Ops Runbook Desk

An offline search and incident worksheet for routine ERP operations. Search six original, fictional Markdown runbooks, inspect the exact cited lines, and export a shift handoff with your notes and pinned sources.

## Run it

Open `index.html` directly in a modern browser, or serve the repo root as a static site. No install, network, API key or account is required to use the app.

1. Try **Duplicate CSV rows** or **Mismatched totals**.
2. Read a quoted excerpt and open its full source to see its line numbers.
3. Pin the relevant section, complete the incident worksheet and export it as Markdown.

## How search works

This is deterministic local retrieval, not a chatbot. The index splits Markdown into source sections. Search normalizes a small set of ERP vocabulary, then weights matches in section titles and headings above body matches. Specific terms receive more weight than generic ones. A query needs at least two concrete tokens and matching evidence above a minimum score; otherwise the desk asks for a stronger query. Quotes are verbatim excerpts, never generated instructions.

The six bundled runbooks cover report totals, duplicate imports, pending approval, missed scheduled exports, posting periods, and reserved stock. All examples are synthetic: they contain no account details, system URLs or proprietary data.

## Develop

Requires Node.js 18 or later for tests and rebuilding the bundle; there are no dependencies to install.

```sh
npm run build  # only after changing runbooks/*.md
npm test
```

The build converts local Markdown to `corpus.js` so the site can open without a server. Tests verify that the bundle agrees with source Markdown and check ranking, evidence grounding, abstention, handoff export and core UI interactions.

## Data handling

The app never sends your queries or notes anywhere. One worksheet is stored in this browser when local storage is available. Clearing the worksheet resets it; exported files remain on your device. Do not paste credentials or personal data. Search is lexical, not semantic, and the runbooks are examples, not approval to perform actions in a real ERP system.
