"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { analyze, clientQuestions, SAMPLES, type Analysis, type Finding, type Kind, type State } from "../lib/analyze";
import type { AnalyzeResponse } from "../src/types/brief";
import { findExactSubstringRange } from "../src/lib/verifier";

type IconName = "logo" | "shield" | "spark" | "arrow" | "copy" | "edit" | "check" | "quote" | "alert" | "help" | "file" | "list" | "message" | "refresh" | "external" | "chevron";
const paths: Record<IconName, React.ReactNode> = {
  logo: <><path d="M7 4h10l3 3v12H7z"/><path d="M4 7v14h12M10 10h7M10 14h7M10 17h4"/></>,
  shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></>,
  spark: <><path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3z"/></>,
  arrow: <><path d="M4 12h15m-6-6 6 6-6 6"/></>,
  copy: <><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2"/></>,
  edit: <><path d="m4 20 4-1 12-12-3-3L5 16zM14 7l3 3"/></>,
  check: <path d="m4 12 5 5L20 6"/>,
  quote: <><path d="M10 6c-4 1-6 4-6 9h6v-5H7m14-4c-4 1-6 4-6 9h6v-5h-3"/></>,
  alert: <><path d="m12 3 10 18H2zM12 9v5m0 3v1"/></>,
  help: <><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01"/></>,
  file: <><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h7"/></>,
  list: <><path d="m3 7 2 2 3-4m3 3h10M3 16l2 2 3-4m3 3h10"/></>,
  message: <path d="M4 4h16v13H9l-5 4z"/>,
  refresh: <><path d="M20 8a8 8 0 1 0 0 8M20 3v5h-5"/></>,
  external: <><path d="M13 5h6v6m0-6-9 9M9 5H5v14h14v-4"/></>,
  chevron: <path d="m6 9 6 6 6-6"/>,
};
function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
const states: State[] = ["Confirmed", "Unclear", "Missing"];
const stateIcons: Record<State, IconName> = { Confirmed: "check", Unclear: "alert", Missing: "help" };
const fields: { kind: Kind; label: string }[] = [
  { kind: "Scope", label: "Project scope" }, { kind: "Features", label: "Features" },
  { kind: "Timeline", label: "Timeline" }, { kind: "Budget", label: "Budget" },
  { kind: "Responsibilities", label: "Responsibilities" }, { kind: "Acceptance", label: "Definition of done" },
];
type BriefField = { label: string; value: string };
type CheckItem = { id: string; text: string; done: boolean };
type Tab = "Brief" | "Checklist" | "Questions";

function makeFields(a: Analysis): BriefField[] {
  return fields.map(({ kind, label }) => {
    const values = a.findings.filter(f => f.state === "Confirmed" && f.kind === kind).map(f => f.quote!);
    const missing = a.findings.filter(f => f.state === "Missing" && f.kind === kind).map(f => f.label);
    const value = Array.from(new Set(values)).join("; ");
    const pending = missing.length ? missing.map(x => x + ": To be confirmed").join("; ") : "";
    return { label, value: [value, pending].filter(Boolean).join("; ") || "To be confirmed" };
  });
}
function makeChecks(a: Analysis): CheckItem[] {
  return a.findings.filter(f => f.state === "Confirmed" && (f.kind === "Scope" || f.kind === "Features") && !/^\d+\s+(pages?|screens?)$/i.test(f.label))
    .map((f, i) => ({ id: String(i + 1), text: f.label, done: false }));
}
function fromPipeline(source: string, response: AnalyzeResponse): Analysis {
  const kindFor = (category: AnalyzeResponse["items"][number]["category"], label: string): Kind => {
    if (category === "deliverable") return "Scope";
    if (category === "feature") return "Features";
    if (category === "date") return "Timeline";
    if (category === "responsibility") return "Responsibilities";
    return /budget|price|cost|fee/i.test(label) ? "Budget" : "Acceptance";
  };
  const findings: Finding[] = response.items.map(item => {
    const quote = item.verifiedBySubstring ? item.exactQuote : undefined;
    const range = quote ? findExactSubstringRange(source, quote) : null;
    return {
      id: item.id,
      state: item.status,
      kind: kindFor(item.category, item.label),
      label: item.label,
      quote: range ? quote : undefined,
      start: range?.start,
      end: range?.end,
      reason: item.reason ?? "",
      priority: item.status === "Missing" ? 1 : item.status === "Unclear" ? 2 : 5,
    };
  });
  const buzzwords = response.flaggedBuzzwords.flatMap(item => {
    const range = findExactSubstringRange(source, item.exactMatch);
    return range ? [{ quote: source.slice(range.start, range.end), ...range }] : [];
  });
  const priorities = { High: 1, Medium: 3, Low: 5 } as const;
  const questions = response.clientQuestions
    .slice()
    .sort((a, b) => priorities[a.priority] - priorities[b.priority])
    .map(item => item.question);
  return { source, findings, buzzwords, questions };
}
function Editable({ value, label, onSave }: { value: string; label: string; onSave: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  return editing ? <div className="edit-box">
    <textarea autoFocus aria-label={"Edit " + label} value={draft} onChange={e => setDraft(e.target.value)} rows={3}
      onKeyDown={e => { if (e.key === "Escape") setEditing(false); }} />
    <div className="edit-actions">
      <button className="mini solid" onClick={() => { if (draft.trim()) { onSave(draft.trim()); setEditing(false); } }} disabled={!draft.trim()}>Save</button>
      <button className="mini" onClick={() => setEditing(false)}>Cancel</button>
    </div>
  </div> : <div className="editable-value"><span>{value}</span>
    <button className="icon-button" aria-label={"Edit " + label} title={"Edit " + label} onClick={() => { setDraft(value); setEditing(true); }}><Icon name="edit" size={15}/></button>
  </div>;
}
async function copyText(value: string) {
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(value); return; } catch { /* Try the selection fallback. */ }
  }
  const el = document.createElement("textarea");
  el.value = value;
  el.style.position = "fixed"; el.style.opacity = "0";
  document.body.appendChild(el); el.select();
  const ok = document.execCommand("copy");
  el.remove();
  if (!ok) throw new Error("Clipboard unavailable");
}

export default function BriefReadyWorkspace() {
  const initial = useMemo(() => analyze(SAMPLES[1].text), []);
  const [source, setSource] = useState(SAMPLES[1].text);
  const [result, setResult] = useState<Analysis | null>(initial);
  const [brief, setBrief] = useState<BriefField[]>(() => makeFields(initial));
  const [checks, setChecks] = useState<CheckItem[]>(() => makeChecks(initial));
  const [sample, setSample] = useState(1);
  const [filter, setFilter] = useState<State | "All">("All");
  const [tab, setTab] = useState<Tab>("Brief");
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<{ start: number; end: number } | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (feedbackTimer.current) clearTimeout(feedbackTimer.current); }, []);

  function applyAnalysis(text: string) {
    const a = analyze(text);
    setResult(a); setBrief(makeFields(a)); setChecks(makeChecks(a));
    setFilter("All"); setExpanded(false); setTab("Brief"); setSelected(null); setCopied(""); setNotice("");
  }
  function changeSource(text: string) {
    setSource(text); setResult(null); setSelected(null); setNotice(""); setCopied("");
  }
  function loadSample() {
    setLoading(false); setSource(SAMPLES[sample].text); applyAnalysis(SAMPLES[sample].text);
  }
  async function runAnalysis() {
    if (!source.trim() || loading) return;
    if (source.length > 8000) {
      setNotice("Requests must be 8,000 characters or fewer to analyze.");
      return;
    }
    setLoading(true); setNotice("");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawRequest: source }),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(detail?.error || "Analysis is temporarily unavailable. Please try again.");
      }
      const data = await response.json() as AnalyzeResponse;
      const result = fromPipeline(source, data);
      setResult(result);
      setBrief(data.brief.map(({ label, value }) => ({ label, value })));
      setChecks(data.checklist.filter(item => item.confirmed).map((item, index) => ({ id: item.id || String(index + 1), text: item.text, done: false })));
      setFilter("All"); setExpanded(false); setTab("Brief"); setSelected(null); setCopied("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Analysis is temporarily unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  }
  function showQuote(f: Finding | { start: number; end: number }) {
    if (f.start === undefined || f.end === undefined) return;
    setSelected({ start: f.start, end: f.end });
    input.current?.focus();
    input.current?.setSelectionRange(f.start, f.end);
  }
  async function copy(which: string, value: string) {
    try {
      await copyText(value); setCopied(which); setNotice(which + " copied to clipboard.");
    } catch { setNotice("Clipboard unavailable. Select and copy the text manually."); setCopied(""); }
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    feedbackTimer.current = setTimeout(() => { setCopied(""); setNotice(""); }, 2600);
  }
  const questions = result ? clientQuestions(result) : [];
  const counts = Object.fromEntries(states.map(s => [s, result?.findings.filter(f => f.state === s).length ?? 0])) as Record<State, number>;
  const all = result?.findings ?? [];
  const ordered = filter === "All" ? [
    ...["Confirmed", "Unclear", "Missing"].flatMap(s => all.filter(f => f.state === s).slice(0, 1)),
    ...all.filter(f => !states.some(s => all.find(x => x.state === s)?.id === f.id)),
  ] : all.filter(f => f.state === filter);
  const visible = expanded || filter !== "All" ? ordered : ordered.slice(0, 4);
  const briefText = brief.map(f => f.label + ": " + f.value).join("\n");
  const checklistText = checks.map(c => `[${c.done ? "x" : " "}] ${c.text}`).join("\n");
  const questionsText = questions.map((q, i) => `${i + 1}. ${q}`).join("\n");
  function highlightedSource() {
    const marks = result?.buzzwords ?? [];
    const points = Array.from(new Set([0, source.length, ...marks.flatMap(m => [m.start, m.end]),
      ...(selected ? [selected.start, selected.end] : [])])).sort((a, b) => a - b);
    return points.slice(0, -1).map((start, i) => {
      const end = points[i + 1];
      const flagged = marks.some(m => start >= m.start && end <= m.end);
      const active = selected && start >= selected.start && end <= selected.end;
      return <span key={start} className={active ? "source-active" : flagged ? "source-flag" : undefined}>{source.slice(start, end)}</span>;
    });
  }

  return <main className="workspace min-h-screen">
    <header className="topbar">
      <div className="brand"><span className="brand-mark"><Icon name="logo" size={25}/></span><span>BriefReady</span><span className="brand-dot">.</span></div>
      <div className="session-pill"><span className="live-dot"/> Session workspace</div>
    </header>
    <div className="content">
      <section className="intro">
        <div className="eyebrow"><span className="eyebrow-line"/> PROJECT INTAKE</div>
        <h1>From request to <span>brief.</span></h1>
        <p>Turn a client message into a clear, editable brief. Every confirmed detail stays linked to its source.</p>
      </section>
      <div className="split">
        <section className="card source-card" aria-labelledby="source-title">
          <div className="card-head"><span className="step">01</span><div><div className="micro">INPUT</div><h2 id="source-title">Client request</h2></div><Icon name="message" size={22}/></div>
          <label className="field-label" htmlFor="source">Original message</label>
          <div className="source-editor">
            <div className="source-mirror" ref={mirror} aria-hidden="true">{highlightedSource()}{"\u200b"}</div>
            <textarea id="source" ref={input} className="source-input" value={source} maxLength={20000} disabled={loading}
              onScroll={e => { if (mirror.current) { mirror.current.scrollTop = e.currentTarget.scrollTop; mirror.current.scrollLeft = e.currentTarget.scrollLeft; } }}
              onChange={e => changeSource(e.target.value)} placeholder="Paste a client message from chat or email…"/>
          </div>
          <div className="input-meta"><span>Plain text</span><span>{source.length.toLocaleString()} / 20,000</span></div>
          <div className="sample-controls">
            <label className="sr-only" htmlFor="sample">Sample request type</label>
            <select id="sample" value={sample} onChange={e => setSample(Number(e.target.value))} disabled={loading}>
              {SAMPLES.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}
            </select>
            <button className="sample-button" onClick={loadSample} disabled={loading}><Icon name="refresh" size={15}/> Load Sample Request</button>
          </div>
          <button className="primary-button" onClick={runAnalysis} disabled={!source.trim() || loading}>
            {loading ? "Reviewing request…" : "Analyze Request"} <Icon name={loading ? "refresh" : "arrow"}/>
          </button>
          <div className="privacy"><Icon name="shield" size={20}/><div><strong>Stateless privacy</strong><p>Client chats are processed in-session with zero permanent storage by default.</p></div></div>
          {result && result.buzzwords.length > 0 && <div className="buzz">
            <div className="micro">FLAGGED LANGUAGE</div>
            <p>Select a term to locate it in the message.</p>
            <div className="buzz-list">{result.buzzwords.map(b => <button key={b.start} className={selected?.start === b.start ? "buzz-tag active" : "buzz-tag"} onClick={() => showQuote(b)}>{b.quote}</button>)}</div>
          </div>}
        </section>
        <div className="review-column">
          <section className="card review-card" aria-labelledby="review-title">
            <div className="card-head"><span className="step pink">02</span><div><div className="micro">EVIDENCE REVIEW</div><h2 id="review-title">Review findings</h2></div><Icon name="spark" size={22}/></div>
            {loading ? <div className="empty-state" role="status"><span className="spinner"/> Checking the request against the review rules…</div> :
              !result ? <div className="empty-state"><Icon name="quote" size={25}/><strong>{source.trim() ? "Request ready to analyze" : "Start with a client request"}</strong><p>{source.trim() ? "Analyze the updated message to generate fresh findings." : "Paste a message or load a sample to see its evidence and open questions."}</p></div> :
              <>
                <div className="state-grid" aria-label="Filter findings">
                  {states.map(s => <button key={s} className={`state-tile ${s.toLowerCase()} ${filter === s ? "chosen" : ""}`}
                    aria-pressed={filter === s} onClick={() => { setFilter(filter === s ? "All" : s); setExpanded(false); }}>
                    <span className="tile-top"><Icon name={stateIcons[s]} size={17}/><span>{s}</span></span>
                    <span className="tile-count">{counts[s]}</span>
                  </button>)}
                </div>
                <div className="list-heading"><span className="micro">{filter === "All" ? "EVIDENCE & OPEN DECISIONS" : filter.toUpperCase() + " FINDINGS"}</span>
                  {filter !== "All" && <button className="text-button" onClick={() => { setFilter("All"); setExpanded(false); }}>Show all states</button>}</div>
                <div className="findings">
                  {visible.map(f => <article className="finding" key={f.id}>
                    <div className="finding-top"><span className={`badge ${f.state.toLowerCase()}`}><Icon name={stateIcons[f.state]} size={13}/>{f.state}</span><span className="kind">{f.kind}</span></div>
                    <strong>{f.label}</strong>
                    {f.quote && <button className="quote-link" onClick={() => showQuote(f)} title="Locate exact quote in original message"><Icon name="quote" size={15}/><span className="quote-caption">SOURCE</span><span>“{f.quote}”</span><Icon name="external" size={13}/></button>}
                    {f.state !== "Confirmed" && <p className="reason">{f.reason}</p>}
                  </article>)}
                  {visible.length === 0 && <p className="muted">No findings in this category.</p>}
                </div>
                {filter === "All" && ordered.length > 4 && <button className="expand-button" onClick={() => setExpanded(!expanded)}>
                  {expanded ? "Show fewer findings" : `Show all ${ordered.length} findings`} <Icon name="chevron" size={16}/>
                </button>}
              </>}
          </section>
          {result && !loading && <section className="card output-card" aria-labelledby="output-title">
            <div className="card-head"><span className="step">03</span><div><div className="micro">WORKING DOCUMENT</div><h2 id="output-title">Brief & handoff</h2></div><Icon name="file" size={22}/></div>
            <div className="tabs" role="tablist" aria-label="Output type">
              {(["Brief", "Checklist", "Questions"] as Tab[]).map((t, i) => <button key={t} role="tab" aria-selected={tab === t} tabIndex={tab === t ? 0 : -1} aria-controls="output-panel" id={"tab-" + t} onClick={() => setTab(t)}
                onKeyDown={e => {
                  const tabs: Tab[] = ["Brief", "Checklist", "Questions"];
                  const next = e.key === "ArrowRight" ? (i + 1) % 3 : e.key === "ArrowLeft" ? (i + 2) % 3 : e.key === "Home" ? 0 : e.key === "End" ? 2 : -1;
                  if (next >= 0) { e.preventDefault(); setTab(tabs[next]); document.getElementById("tab-" + tabs[next])?.focus(); }
                }}>
                <Icon name={t === "Brief" ? "file" : t === "Checklist" ? "list" : "message"} size={16}/>{t}
                {i > 0 && <span className="tab-count">{i === 1 ? checks.length : questions.length}</span>}
              </button>)}
            </div>
            <div id="output-panel" role="tabpanel" aria-labelledby={"tab-" + tab}>
              {tab === "Brief" && <><p className="section-hint">Only source-supported details are filled in. Edit any field before sharing.</p>
                <div className="fields">{brief.map((f, i) => <div className="brief-field" key={f.label}><div className="field-label">{f.label}</div>
                  <Editable value={f.value} label={f.label} onSave={v => setBrief(prev => prev.map((x, j) => j === i ? { ...x, value: v } : x))}/>
                </div>)}</div>
                <button className="copy-button" onClick={() => copy("Brief", briefText)}><Icon name={copied === "Brief" ? "check" : "copy"}/>{copied === "Brief" ? "Copied!" : "Copy Brief"}</button>
              </>}
              {tab === "Checklist" && <><p className="section-hint">Deliverables from confirmed scope and features. Check off or edit each item.</p>
                <div className="fields">{checks.map(c => <div className="check-row" key={c.id}>
                  <input type="checkbox" aria-label={"Complete " + c.text} checked={c.done} onChange={e => setChecks(prev => prev.map(x => x.id === c.id ? { ...x, done: e.target.checked } : x))}/>
                  <div className={c.done ? "check-done" : ""}><Editable value={c.text} label={"checklist item " + c.id} onSave={v => setChecks(prev => prev.map(x => x.id === c.id ? { ...x, text: v } : x))}/></div>
                </div>)}</div>
                {checks.length === 0 && <p className="muted">No confirmed deliverables found. Add an item after reviewing the request.</p>}
                <button className="text-button add-item" onClick={() => setChecks(prev => [...prev, { id: String(Math.max(0, ...prev.map(x => Number(x.id) || 0)) + 1), text: "New item", done: false }])}>+ Add checklist item</button>
                <button className="copy-button" onClick={() => copy("Checklist", checklistText)} disabled={!checks.length}><Icon name={copied === "Checklist" ? "check" : "copy"}/>{copied === "Checklist" ? "Copied!" : "Copy Checklist"}</button>
              </>}
              {tab === "Questions" && <><p className="section-hint">Prioritized questions for the client, based on unclear and missing decisions.</p>
                <ol className="questions">{questions.map(q => <li key={q}>{q}</li>)}</ol>
                {!questions.length && <p className="muted">No questions were generated. Review the brief for gaps.</p>}
                <button className="copy-button" onClick={() => copy("Questions", questionsText)} disabled={!questions.length}><Icon name={copied === "Questions" ? "check" : "copy"}/>{copied === "Questions" ? "Copied!" : "Copy Questions for Client"}</button>
              </>}
            </div>
          </section>}
        </div>
      </div>
      <footer><span>BriefReady workspace</span><span>Evidence first · Human reviewed</span></footer>
    </div>
    <div className={notice ? "toast show" : "toast"} role="status" aria-live="polite">{notice}</div>
  </main>;
}
