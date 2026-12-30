# BriefReady Phase 1

A responsive, interactive project-request workspace. The browser reviews pasted text locally, displays exact source evidence, and lets the user edit and copy the brief, checklist and client questions.

## Run

Use Node.js 22.18 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:3000. The fictional Freelance DM is loaded initially. Select Short request and press Load Sample Request to try the minimal example. Paste your own text and select Analyze Request to review it.

```sh
npm run typecheck
npm test
npm run build
```

## Files

- `components/BriefReadyWorkspace.tsx` contains the interactive workspace.
- `lib/analyze.ts` contains the deterministic extraction and question rules.
- `app/globals.css` contains the full responsive styling and Tailwind theme.
- `DESIGN-TOKENS.css` is the reusable theme snippet.
- `DESIGN-FLOW.md` contains the Mermaid flow and state specification.
- `AI-TOOL-DISCLOSURE.md` records the tools and assistance used.
- `tests/analyze.test.mjs` checks evidence integrity and common uncertainty cases.

## Scope and limitations

The analyzer is an offline, rule-based prototype. It recognizes common English project phrases and can miss unusual wording or misinterpret context. A source quote proves that text occurs in the request; it does not prove the interpretation. The user must review findings and confirm decisions with the client. No LLM, external integration, account, database, browser storage or analytics is used by the application. Reloading the page clears edits. Clipboard actions intentionally copy text to the operating system clipboard.

Commercial fonts are resolved locally if installed and fall back to system fonts. No font files are included.

## Event use

The problem statement requires meaningful development during the official build window. Use this draft only in accordance with the event rules and disclose the AI assistance and dependencies. Do not represent unperformed team contributions or pre-window work as work completed during the event.
