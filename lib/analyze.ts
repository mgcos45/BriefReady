export type State = "Confirmed" | "Unclear" | "Missing";
export type Kind = "Scope" | "Features" | "Timeline" | "Budget" | "Responsibilities" | "Acceptance";
export type Finding = {
  id: string; state: State; kind: Kind; label: string; quote?: string;
  start?: number; end?: number; reason: string; question?: string; priority: number;
};
export type Analysis = {
  source: string;
  findings: Finding[];
  buzzwords: { quote: string; start: number; end: number }[];
  questions?: string[];
};

export const SAMPLES = [
  { name: "Short request", text: "Build a modern website quickly" },
  { name: "Freelance DM", text: "Build a modern portfolio website with a contact form. I will provide the photos and written content. Please launch by January 20, 2027. My budget is $800. Keep it simple." },
];
const vague = /\b(?:modern|clean|high-end|ASAP|urgent|quick turnaround|bare bones|small|simple|work satisfaction|reasonable tweaks|quickly)\b/gi;
const uncertain = /\b(?:maybe|perhaps|possibly|might|could|not|no|never|without|unsure|if|either|or)\b|\b(?:don['’]t|won['’]t|can['’]t)\b/i;
const rules: { kind: Kind; pattern: RegExp; label?: string }[] = [
  { kind: "Scope", pattern: /\b(?:portfolio website|e-commerce website|ecommerce website|business website|blog website|landing page|website|mobile app|web app|dashboard|online store|blog)\b/gi },
  { kind: "Features", pattern: /\b(?:contact form|booking system|payment integration|search bar|user login|login page|shopping cart|product catalog|responsive design|newsletter signup)\b/gi },
  { kind: "Timeline", pattern: /\b(?:by|before|on)\s+(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2}(?:,?\s+\d{4})?\b|\b(?:by|before|on)\s+\d{4}-\d{2}-\d{2}\b/gi },
  { kind: "Budget", pattern: /(?:\bbudget\s*(?:is|of|:)?\s*)?(?:\$|£|€|\bINR\s*|\bUSD\s*|\bGBP\s*|\bEUR\s*)\d[\d,]*(?:\.\d{1,2})?\b/gi },
  { kind: "Responsibilities", pattern: /\b(?:I|we|the client|client|our team)\s+will\s+(?:provide|supply|deliver|write|create)\s+(?:the\s+)?[^.!?\n]+/gi },
  { kind: "Scope", pattern: /\b\d+\s+(?:pages?|screens?)\b/gi },
  { kind: "Acceptance", pattern: /\b(?:done when|accepted when|acceptance criteria:)\s*[^.!?\n]+/gi },
];

export function analyze(source: string): Analysis {
  const findings: Finding[] = [];
  const buzzwords = Array.from(source.matchAll(vague), m => ({
    quote: m[0], start: m.index!, end: m.index! + m[0].length,
  }));
  const add = (f: Omit<Finding, "id">) => findings.push({ ...f, id: `f${findings.length + 1}` });
  const sentences = Array.from(source.matchAll(/(?:[^.!?\n]|\.(?=\d))+(?:[.!?]+|(?=\n|$))/g));
  for (const sentence of sentences) {
    const raw = sentence[0];
    const base = sentence.index!;
    if (uncertain.test(raw) || raw.trimEnd().endsWith("?")) {
      const quote = raw.trim();
      const start = base + raw.indexOf(quote);
      add({ state: "Unclear", kind: "Scope", label: "Conditional or conflicting wording", quote,
        start, end: start + quote.length, reason: "This wording may qualify or contradict a requirement. Review it with the client.",
        question: "Could you clarify this statement: " + quote, priority: 1 });
      continue;
    }
    const before = findings.length;
    for (const rule of rules) {
      for (const match of raw.matchAll(rule.pattern)) {
        // Require a request cue for noun matches so a passing mention is not treated as a commitment.
        if ((rule.kind === "Scope" || rule.kind === "Features") &&
          !/\b(?:build|create|design|develop|need|want|include|add|require|must|deliver|pages?|screens?)\b/i.test(raw)) continue;
        if (rule.kind === "Budget" && !/\b(?:budget|cost|spend|price|pay|priced|fee)\b/i.test(raw)) continue;
        if (rule.kind === "Timeline" && !/\b(?:launch|deadline|due|deliver|finish|ready|complete|need|want)\b/i.test(raw)) continue;
        const quote = match[0].trim();
        const start = base + match.index! + match[0].indexOf(quote);
        if (findings.some(f => f.start !== undefined && f.end !== undefined && start < f.end && start + quote.length > f.start)) continue;
        add({ state: "Confirmed", kind: rule.kind, label: quote, quote, start, end: start + quote.length,
          reason: "Explicit wording in the request. Verify its context before committing.", priority: 5 });
      }
    }
    if (findings.length === before && /^\s*(?:please\s+)?(?:build|create|design|develop|add|include|deliver|I need|I want|we need|we want)\b/i.test(raw) && !vague.test(raw)) {
      const quote = raw.trim();
      const start = base + raw.indexOf(quote);
      add({ state: "Confirmed", kind: "Scope", label: quote, quote, start, end: start + quote.length,
        reason: "Explicit request wording. Verify its context before committing.", priority: 5 });
    }
    vague.lastIndex = 0;
    const hasBuzz = buzzwords.some(b => b.start >= base && b.end <= base + raw.length);
    if (findings.length === before && !hasBuzz && !/^\s*(?:hi|hello|hey|thanks|thank you)[.!\s]*$/i.test(raw) && raw.trim().length > 3) {
      const quote = raw.trim();
      const start = base + raw.indexOf(quote);
      add({ state: "Unclear", kind: "Scope", label: "Review this wording", quote, start, end: start + quote.length,
        reason: "The review rules could not confidently classify this statement.",
        question: "Could you clarify what is required in this statement: " + quote, priority: 3 });
    }
  }
  for (const b of buzzwords) {
    const isTime = /^(ASAP|urgent|quick turnaround|quickly)$/i.test(b.quote);
    add({ state: "Unclear", kind: isTime ? "Timeline" : "Scope", label: `“${b.quote}”`, quote: b.quote,
      start: b.start, end: b.end, reason: isTime ? "No precise date is given by this term." : "This term needs a measurable or visual definition.",
      question: isTime ? "What exact launch date should we plan for?" : `What does “${b.quote}” mean for this project? Could you share an example or acceptance criteria?`, priority: isTime ? 2 : 4 });
  }
  for (const kind of ["Timeline", "Budget"] as Kind[]) {
    const candidates = findings.filter(f => f.state === "Confirmed" && f.kind === kind);
    const normalize = (s: string) => s.toLowerCase().replace(/^(?:budget\s*(?:is|of|:)?\s*|by\s+|before\s+|on\s+)/, "").trim();
    if (new Set(candidates.map(f => normalize(f.quote!))).size > 1) {
      for (const f of candidates) {
        f.state = "Unclear";
        f.reason = "Different values appear in the request. Confirm which applies.";
        f.question = kind === "Timeline" ? "Which launch date should we use?" : "Which budget should we use?";
        f.priority = 1;
      }
    }
  }
  // Only explicit evidence can satisfy a decision. Missing items have no fabricated quote.
  const confirmed = findings.filter(f => f.state === "Confirmed");
  const has = (kind: Kind) => confirmed.some(f => f.kind === kind);
  const joined = confirmed.map(f => f.quote).join(" ");
  const isWeb = /\b(?:website|landing page|online store|blog|web app)\b/i.test(source);
  const decisions: { kind: Kind; label: string; present: boolean; question: string; priority: number }[] = [
    { kind: "Scope", label: "Project deliverables", present: has("Scope"), question: "What deliverables should be included?", priority: 1 },
    ...(isWeb ? [{ kind: "Scope" as Kind, label: "Page count", present: /\b\d+\s+pages?\b/i.test(joined), question: "How many pages are needed, and which ones?", priority: 2 }] : []),
    { kind: "Timeline", label: "Launch date", present: has("Timeline"), question: "What is the exact deadline or launch date?", priority: 1 },
    { kind: "Responsibilities", label: "Content and asset ownership", present: /\b(?:content|copy|text)\b/i.test(joined) && /\b(?:photos|images|assets|pictures|graphics)\b/i.test(joined) && has("Responsibilities"), question: "Who will provide the written content and visual assets?", priority: 3 },
    { kind: "Budget", label: "Budget", present: has("Budget"), question: "What budget range should the work fit within?", priority: 4 },
    { kind: "Acceptance", label: "Definition of done", present: has("Acceptance"), question: "How will we know the project is complete and accepted?", priority: 2 },
  ];
  for (const d of decisions) if (!d.present) {
    add({ state: "Missing", kind: d.kind, label: d.label, reason: "The request does not clearly settle this decision.", question: d.question, priority: d.priority });
  }
  return { source, findings, buzzwords };
}

export function clientQuestions(analysis: Analysis): string[] {
  if (analysis.questions) return analysis.questions;
  const questions = analysis.findings.filter(f => f.question).sort((a, b) => a.priority - b.priority);
  return Array.from(new Set(questions.map(f => f.question!))).slice(0, 6);
}
