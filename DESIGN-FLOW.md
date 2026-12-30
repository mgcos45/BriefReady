# BriefReady Phase 1 user flow

The initial view opens with the fictional Freelance DM loaded and reviewed so the interaction can be explored immediately. Replace the text or select the short sample to exercise the other states.

```mermaid
flowchart TD
  A[Open workspace with sample] --> B[Edit or paste request]
  A --> S[Load Sample Request]
  S --> R[Split-screen review]
  B -->|Empty| E[Empty state: paste or load sample]
  E --> B
  B -->|Nonempty| P[Ready to analyze]
  P --> L[Loading / verifying]
  L --> R
  R --> F[Filter Confirmed / Unclear / Missing]
  F --> R
  R --> Q[Select source quote or flagged term]
  Q --> R
  R --> D[Brief / Checklist / Questions]
  D --> I[Inline edit]
  I -->|Save or cancel| D
 D --> C[Copy selected output]
  C --> T[Copied feedback]
  T --> D
  R -->|Change original text| P
```

## Screen behavior

| State | Interaction and result |
| --- | --- |
| Empty | Clear the input. The review asks for a request and Analyze is disabled. |
| Loading / verifying | Analyze briefly shows a checking state. Input is locked until the local review completes. |
| Split-screen review | The original remains visible in the left panel on desktop. The right panel shows three filterable states, source quotes and unresolved decisions. Selecting a quote focuses and selects its exact source range. |
| Inline edit | Use the pencil on any brief field or checklist item. Save commits the edit to the current session; Cancel or Escape discards it. |
| Copied | Each copy action shows a success message and temporary button feedback. Clipboard failure shows a manual-copy message. |
| Mobile | Panels stack with the request above the review. Tabs, filters and editing remain available. |

## Evidence rules

Confirmed and Unclear findings carry exact source offsets and quotes. Missing decisions carry no invented quote. The deterministic rules recognize a limited set of phrases and route uncertain or conflicting statements to review. Users must verify the interpretation and resolve open decisions with the client. Editing the original invalidates the previous review.
