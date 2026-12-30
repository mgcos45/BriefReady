# BriefReady — Hackathon Disclosures

This log records the tools, reused material and AI assistance for Phase 1. Update it as the team completes work in later rounds.

## Frameworks and libraries
- Next.js App Router, React, TypeScript and Tailwind CSS.
- Google Gemini Node.js SDK (`@google/genai`) is installed for the planned analysis integration. The current API route validates input and returns HTTP 501 until analysis is implemented.
- ESLint is included for code checks.

## Boilerplate and templates
- The initial scaffold was generated with `create-next-app` using TypeScript, Tailwind CSS, ESLint, App Router and `src/` options.
- The workspace UI was AI-assisted. Its inline SVG icons and interface code are included in `src/components/BriefReadyWorkspace.tsx`.

## AI coding assistance
- OpenAI Codex assisted with repository setup and implementation.
- OpenAI Codex also generated the Phase 1 workspace component, including the responsive split-screen interface, sample requests, three-state findings, source-quote navigation, flagged wording, inline brief and checklist editing, and copy feedback.
- The component was updated in [commit 73839ae](https://github.com/mgcos45/BriefReady-phase-01/commit/73839aec5d671f3b22fa1151200c0c4f46c0e106). The exact model identifier was not recorded.
- Member 3 (Technical & AI Architect) was previously recorded as reviewing and validating the generated code and setup. Each member should report their own actual contribution.

## Runtime AI and current scope
- Gemini extraction and server-side quote verification are planned. The current `src/app/api/analyze/route.ts` is a validation stub and does not call Gemini.
- The workspace component imports `../lib/analyze`. That module is required for the UI to compile and was not present at `src/lib/analyze.ts` in the repository when this log was updated.
- No client data, API keys or private messages are included in this disclosure.

## Later rounds
Record additional AI tools, model identifiers, generated components, external services, reused code and human review as they are actually used. Keep development dates and commit history accurate and follow the event's official build-window rules.
