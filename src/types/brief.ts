export type RequirementStatus = "Confirmed" | "Unclear" | "Missing";

export interface ExtractedItem {
  id: string;
  category: "deliverable" | "feature" | "constraint" | "date" | "responsibility";
  label: string;
  status: RequirementStatus;
  exactQuote?: string;
  reason?: string;
  verifiedBySubstring: boolean;
}

export interface FlaggedBuzzword {
  term: string;
  category: "Visual Quality" | "Timeline Urgency" | "Scope Minimizers" | "Subjective Acceptance";
  exactMatch: string;
}

export interface BriefField {
  key: string;
  label: string;
  value: string;
}

export interface AnalyzeResponse {
  items: ExtractedItem[];
  flaggedBuzzwords: FlaggedBuzzword[];
  brief: BriefField[];
  checklist: { id: string; text: string; confirmed: boolean }[];
  clientQuestions: { id: string; priority: "High" | "Medium" | "Low"; question: string }[];
  verificationStats: {
    totalExtracted: number;
    verifiedQuotes: number;
    downgradedClaims: number;
  };
}
