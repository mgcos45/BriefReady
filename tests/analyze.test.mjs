import test from "node:test";
import assert from "node:assert/strict";
import { analyze, clientQuestions, SAMPLES } from "../lib/analyze.ts";

test("every cited finding is an exact source substring", () => {
  for (const { text } of SAMPLES) {
    const result = analyze(text);
    for (const f of result.findings) {
      if (f.state === "Missing") assert.equal(f.quote, undefined);
      else {
        assert.ok(f.quote);
        assert.equal(text.slice(f.start, f.end), f.quote);
      }
    }
  }
});
test("short request leaves decisions open and flags vague wording", () => {
  const a = analyze(SAMPLES[0].text);
  assert.ok(a.findings.some(f => f.state === "Confirmed" && f.quote === "website"));
  assert.ok(a.findings.some(f => f.state === "Unclear" && f.quote === "modern"));
  assert.ok(a.findings.some(f => f.state === "Missing" && f.label === "Page count"));
  assert.ok(a.findings.some(f => f.state === "Missing" && f.label === "Launch date"));
  assert.ok(clientQuestions(a).length > 0);
});
test("detailed sample preserves explicit details", () => {
  const a = analyze(SAMPLES[1].text);
  for (const kind of ["Scope", "Features", "Timeline", "Budget", "Responsibilities"]) {
    assert.ok(a.findings.some(f => f.state === "Confirmed" && f.kind === kind), kind);
  }
  assert.ok(!a.findings.some(f => f.state === "Missing" && f.label === "Content and asset ownership"));
});
test("negation and questions do not become confirmed requirements", () => {
  for (const source of ["We do not need a website.", "Do you need a website?", "Maybe build a website."]) {
    const a = analyze(source);
    assert.equal(a.findings.filter(f => f.state === "Confirmed").length, 0);
  }
});
test("conflicting dates and budgets are sent for clarification", () => {
  const a = analyze("Please launch by January 20, 2027. Please launch by February 20, 2027. Budget is $800. Budget is $900.");
  assert.equal(a.findings.filter(f => f.state === "Confirmed" && ["Timeline", "Budget"].includes(f.kind)).length, 0);
  assert.ok(a.findings.some(f => f.state === "Unclear" && f.kind === "Timeline"));
});
test("all requested buzzwords are detected case-insensitively", () => {
  const a = analyze("Modern clean high-end ASAP urgent quick turnaround bare bones small simple work satisfaction reasonable tweaks");
  assert.equal(a.buzzwords.length, 11);
});
