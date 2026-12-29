export default function BriefReadyWorkspace() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-12 sm:px-10">
      <header className="flex items-center justify-between border-b border-ink/15 pb-6">
        <p className="font-label text-xs font-bold uppercase tracking-[0.22em]">BriefReady</p>
        <span className="rounded-full bg-lime px-3 py-1 font-label text-[10px] font-bold uppercase tracking-widest">Private by default</span>
      </header>
      <section className="grid flex-1 content-center gap-10 py-16 md:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <p className="font-label text-xs font-bold uppercase tracking-[0.24em] text-ink/60">Project brief review</p>
          <h1 className="font-heading text-5xl leading-[1.05] sm:text-7xl">Make the ask <span className="italic">clear.</span></h1>
          <p className="max-w-lg text-lg leading-8 text-ink/70">Turn a rough project request into a brief your team can confidently act on.</p>
          <div className="flex gap-3 pt-3"><span className="h-2 w-16 rounded-full bg-pink"/><span className="h-2 w-16 rounded-full bg-lime"/><span className="h-2 w-16 rounded-full bg-fog"/></div>
        </div>
        <div className="rounded-3xl border border-ink/10 bg-white p-6 shadow-sm sm:p-8">
          <label htmlFor="rawRequest" className="font-label text-xs font-bold uppercase tracking-widest">Your project request</label>
          <textarea id="rawRequest" className="mt-4 min-h-48 w-full resize-y rounded-2xl border border-ink/15 bg-fog/40 p-4 text-sm leading-6 outline-none focus:border-ink/50" placeholder="Paste or write a project request…" />
          <button type="button" disabled className="mt-4 w-full rounded-full bg-ink px-5 py-3 font-label text-xs font-bold uppercase tracking-widest text-white opacity-50">Review brief · coming soon</button>
          <p className="mt-4 text-xs leading-5 text-ink/55">Your request is processed for this session only and is not permanently stored by default.</p>
        </div>
      </section>
      <footer className="border-t border-ink/15 pt-5 font-label text-[10px] uppercase tracking-widest text-ink/55">Less guesswork. Better briefs.</footer>
    </main>
  );
}
