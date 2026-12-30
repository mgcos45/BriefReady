import type { AnalyzeResponse, ExtractedItem, FlaggedBuzzword } from "../types/brief";

const smartQuoteMap: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201a": "'",
  "\u201b": "'",
  "\u201c": '"',
  "\u201d": '"',
  "\u201e": '"',
  "\u201f": '"',
};

function normalizeEvidenceText(value: string): string {
  return Array.from(value, character => smartQuoteMap[character] ?? character)
    .join("")
    .replace(/\s+/gu, " ")
    .trim();
}

/** Finds a quote while allowing whitespace and smart-quote normalization only. */
export function findExactSubstringRange(
  rawRequest: string,
  exactQuote: string,
): { start: number; end: number } | null {
  const needle = normalizeEvidenceText(exactQuote);
  if (!needle) return null;

  let normalized = "";
  const starts: number[] = [];
  const ends: number[] = [];
  let sourceIndex = 0;

  for (const sourceCharacter of rawRequest) {
    const start = sourceIndex;
    sourceIndex += sourceCharacter.length;
    let character = smartQuoteMap[sourceCharacter] ?? sourceCharacter;

    if (/\s/u.test(character)) {
      character = " ";
      if (!normalized.length) continue;
      if (normalized.endsWith(" ")) {
        ends[ends.length - 1] = sourceIndex;
        continue;
      }
    }

    normalized += character;
    for (let i = 0; i < character.length; i += 1) {
      starts.push(start);
      ends.push(sourceIndex);
    }
  }

  let first = 0;
  let last = normalized.length;
  while (first < last && normalized[first] === " ") first += 1;
  while (last > first && normalized[last - 1] === " ") last -= 1;
  normalized = normalized.slice(first, last);

  const index = normalized.indexOf(needle);
  if (index < 0) return null;
  return { start: starts[first + index], end: ends[first + index + needle.length - 1] };
}

const buzzwordRules: {
  term: string;
  category: FlaggedBuzzword["category"];
  pattern: RegExp;
}[] = [
  { term: "modern", category: "Visual Quality", pattern: /\bmodern\b/giu },
  { term: "clean", category: "Visual Quality", pattern: /\bclean\b/giu },
  { term: "high-end", category: "Visual Quality", pattern: /\bhigh-end\b/giu },
  { term: "ASAP", category: "Timeline Urgency", pattern: /\bASAP\b/giu },
  { term: "urgent", category: "Timeline Urgency", pattern: /\burgent\b/giu },
  { term: "quick turnaround", category: "Timeline Urgency", pattern: /\bquick\s+turnaround\b/giu },
  { term: "bare bones", category: "Scope Minimizers", pattern: /\bbare\s+bones\b/giu },
  { term: "small", category: "Scope Minimizers", pattern: /\bsmall\b/giu },
  { term: "simple", category: "Scope Minimizers", pattern: /\bsimple\b/giu },
  { term: "work satisfaction", category: "Subjective Acceptance", pattern: /\bwork\s+satisfaction\b/giu },
  { term: "reasonable tweaks", category: "Subjective Acceptance", pattern: /\breasonable\s+tweaks\b/giu },
];

function findBuzzwords(rawRequest: string): FlaggedBuzzword[] {
  const found: FlaggedBuzzword[] = [];
  const seen = new Set<string>();

  for (const rule of buzzwordRules) {
    for (const match of rawRequest.matchAll(rule.pattern)) {
      const key = `${rule.category}:${rule.term.toLocaleLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      found.push({ term: rule.term, category: rule.category, exactMatch: match[0] });
    }
  }

  return found;
}

function mergeBuzzwords(rawRequest: string, proposed: FlaggedBuzzword[]): FlaggedBuzzword[] {
  const deterministic = findBuzzwords(rawRequest);
  const knownCategories = new Map(deterministic.map(item => [item.term.toLocaleLowerCase(), item.category]));
  const merged: FlaggedBuzzword[] = [];
  const seen = new Set<string>();

  const add = (item: FlaggedBuzzword) => {
    const key = `${item.category}:${normalizeEvidenceText(item.term).toLocaleLowerCase()}`;
    if (!item.term.trim() || seen.has(key)) return;
    seen.add(key);
    merged.push(item);
  };

  for (const item of proposed) {
    if (!findExactSubstringRange(rawRequest, item.exactMatch)) continue;
    const expectedCategory = knownCategories.get(normalizeEvidenceText(item.term).toLocaleLowerCase());
    if (expectedCategory && expectedCategory !== item.category) continue;
    add(item);
  }
  for (const item of deterministic) add(item);
  return merged;
}

function withVerificationNote(reason: string | undefined): string {
  const note = "The quote could not be verified verbatim against the original request.";
  return reason?.trim() ? `${reason.trim()} ${note}` : note;
}

function hasConfirmedBacking(rawRequest: string, value: string, items: ExtractedItem[]): boolean {
  const normalizedValue = normalizeEvidenceText(value);
  if (!normalizedValue || normalizedValue.toLocaleLowerCase() === "to be confirmed") return false;
  if (!findExactSubstringRange(rawRequest, value)) return false;

  return items.some(item => {
    if (item.status !== "Confirmed" || !item.verifiedBySubstring || !item.exactQuote) return false;
    return normalizeEvidenceText(item.exactQuote).includes(normalizedValue);
  });
}

/**
 * Enforces evidence rules without making network calls or semantic judgments.
 * The input object is not mutated.
 */
export function verifyAnalyzeResponse(rawRequest: string, aiOutput: AnalyzeResponse): AnalyzeResponse {
  let verifiedQuotes = 0;
  let downgradedClaims = 0;

  const items = aiOutput.items.map(item => {
    if (item.status === "Missing") {
      return { ...item, exactQuote: undefined, verifiedBySubstring: false };
    }

    const range = item.exactQuote ? findExactSubstringRange(rawRequest, item.exactQuote) : null;
    if (range) {
      verifiedQuotes += 1;
      return { ...item, verifiedBySubstring: true };
    }

    if (item.status === "Confirmed") {
      downgradedClaims += 1;
      return {
        ...item,
        status: item.exactQuote ? "Unclear" as const : "Missing" as const,
        exactQuote: undefined,
        reason: withVerificationNote(item.reason),
        verifiedBySubstring: false,
      };
    }

    return {
      ...item,
      exactQuote: undefined,
      reason: withVerificationNote(item.reason),
      verifiedBySubstring: false,
    };
  });

  const verifiedItems = items;
  const brief = aiOutput.brief.map(field => ({
    ...field,
    value: hasConfirmedBacking(rawRequest, field.value, verifiedItems) ? field.value : "To be confirmed",
  }));
  const checklist = aiOutput.checklist
    .filter(item => hasConfirmedBacking(rawRequest, item.text, verifiedItems))
    .map(item => ({ ...item, confirmed: true }));

  return {
    ...aiOutput,
    items,
    flaggedBuzzwords: mergeBuzzwords(rawRequest, aiOutput.flaggedBuzzwords),
    brief,
    checklist,
    verificationStats: {
      totalExtracted: items.length,
      verifiedQuotes,
      downgradedClaims,
    },
  };
}
