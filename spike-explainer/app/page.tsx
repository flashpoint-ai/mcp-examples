"use client";

import { useEffect, useRef, useState } from "react";
import { SAMPLE_WATCH } from "@/data/watch";
import type { Watch } from "@/lib/sources/types";
import type { WatchReport } from "@/lib/watch";
import type { ExplainStep, Explanation, StepResult } from "@/lib/explain";
import { ExplanationView, SeriesCard } from "./spike-view";

type Config = { mode: "mock" | "live"; liveData: boolean; maxPerSession: number };
type Flow = { conversationId?: string; surveyId?: string };

const STEPS: { id: ExplainStep; title: string; button: string; tool: string; help: string; safety: string }[] = [
  { id: "design", title: "Draft a \"why did you look?\" survey", button: "Draft survey", tool: "tool_survey", help: "Did they notice it, where, why they looked, how they feel, and what they'll do next. Nothing is sent.", safety: "Draft only" },
  { id: "synthetic", title: "Early read from synthetic people", button: "Run synthetic", tool: "panel", help: "AI personas built to match your audience answer in minutes.", safety: "No real people" },
  { id: "results", title: "Get the explanation", button: "Explain", tool: "tool_survey", help: "Why it spiked, who noticed, whether it will last, and what to do this week.", safety: "Read only" },
  { id: "real", title: "Ask real people", button: "Get quote", tool: "tool_survey", help: "The same survey with real people from your audience, back within a day. Quote only.", safety: "Quote only" },
];

const SOURCES: { key: keyof Watch; label: string; placeholder: string }[] = [
  { key: "github", label: "GitHub repo", placeholder: "owner/repo" },
  { key: "hn", label: "Hacker News words", placeholder: "next.js" },
  { key: "news", label: "News words (GDELT)", placeholder: "\"exact phrase\"" },
  { key: "wikipedia", label: "Wikipedia article", placeholder: "PostgreSQL" },
];

function summarize(text: string): string {
  const line = text.split("\n").map((l) => l.trim()).find((l) => l) ?? "";
  return line.length > 170 ? `${line.slice(0, 167)}...` : line;
}

export default function Home() {
  const [config, setConfig] = useState<Config | null>(null);
  const [watch, setWatch] = useState<Watch>(SAMPLE_WATCH);
  const [live, setLive] = useState(false);
  const [report, setReport] = useState<WatchReport>();
  const [flow, setFlow] = useState<Flow>({});
  const [results, setResults] = useState<Partial<Record<ExplainStep, StepResult>>>({});
  const [explanation, setExplanation] = useState<Explanation>();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("https://your-app.vercel.app");
  const xRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    fetch("/api/config")
      .then((r) => r.json())
      .then((c: Config) => {
        setConfig(c);
        setLive(c.liveData);
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (explanation) xRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [explanation]);

  const resetExplain = () => {
    setFlow({});
    setResults({});
    setExplanation(undefined);
  };
  const set = (patch: Partial<Watch>) => {
    setWatch((w) => ({ ...w, ...patch }));
    setReport(undefined);
    resetExplain();
  };

  async function checkSpikes(): Promise<WatchReport | null> {
    setBusy("check");
    setError(null);
    resetExplain();
    try {
      const res = await fetch("/api/spikes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ watch, live }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
      setReport(body);
      return body as WatchReport;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function run(step: ExplainStep, rep = report, state: Flow = flow): Promise<Flow | null> {
    if (!rep) return null;
    setBusy(step);
    setError(null);
    try {
      const res = await fetch(`/api/explain/${step}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ watch, spikes: rep.spikes, ...state }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
      const r = body as StepResult;
      setResults((p) => ({ ...p, [step]: r }));
      if (r.explanation) setExplanation(r.explanation);
      const next = { conversationId: r.conversationId ?? state.conversationId, surveyId: r.surveyId ?? state.surveyId };
      setFlow(next);
      return next;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function runAll() {
    const rep = await checkSpikes();
    if (!rep?.spikes.length) return;
    let state: Flow = {};
    for (const s of STEPS) {
      const next = await run(s.id, rep, state);
      if (!next) break;
      state = next;
    }
  }

  const mode = config?.mode ?? "mock";
  const doneIdx = STEPS.reduce((acc, s, i) => (results[s.id] ? i : acc), -1);
  const query = new URLSearchParams(
    Object.entries({ topic: watch.topic.split(",")[0], github: watch.github, hn: watch.hn, news: watch.news, wikipedia: watch.wikipedia, live: live ? "1" : "0" }).filter(
      (e): e is [string, string] => !!e[1],
    ),
  ).toString();

  return (
    <main>
      <header>
        <div>
          <h1>Spike Explainer</h1>
          <p className="tagline">Charts show that interest jumped. Real people tell you why, and whether it will last.</p>
        </div>
        <div className="header-actions">
          <span className={`badge${mode === "live" ? " live" : ""}`}>
            {live ? "Live data" : "Sample data"} · {mode === "live" ? `Flashpoint live, cap ${config?.maxPerSession} USDC` : "Flashpoint demo, no spend"}
          </span>
          <button onClick={runAll} disabled={!!busy}>
            {busy ? "Working..." : "Run the whole demo"}
          </button>
        </div>
      </header>

      <section className="card">
        <h2>1. What to watch</h2>
        <div className="grid tight">
          <label>
            Topic
            <input value={watch.topic} onChange={(e) => set({ topic: e.target.value })} />
          </label>
          <label>
            Who to ask
            <input value={watch.audience} onChange={(e) => set({ audience: e.target.value })} />
          </label>
        </div>
        <div className="source-grid">
          {SOURCES.map((s) => (
            <label key={s.key}>
              {s.label}
              <input value={String(watch[s.key] ?? "")} placeholder={s.placeholder} onChange={(e) => set({ [s.key]: e.target.value } as Partial<Watch>)} />
            </label>
          ))}
        </div>
        <div className="row spread">
          <label className="inline check">
            <input type="checkbox" checked={live} onChange={(e) => (setLive(e.target.checked), setReport(undefined), resetExplain())} />
            Use live data from the free APIs (no spend). Off = made-up sample numbers.
          </label>
          <button className={report ? "ghost" : ""} disabled={!!busy} onClick={checkSpikes}>
            {busy === "check" ? "Checking..." : "Check for spikes"}
          </button>
        </div>
        {live && watch.topic.startsWith("Driftwood") && <p className="hint">Driftwood is made up, so live sources will come back empty. Try a real repo or topic.</p>}
      </section>

      {error && <p className="error">{error}</p>}

      {report && (
        <section className="card">
          <div className="step-head">
            <h2>2. What the data shows</h2>
            <span className="muted">{report.live ? "Live data" : "Sample data (made up)"}, last {report.series[0]?.points.length ?? 0} days</span>
          </div>
          <p className="summary">
            {report.spikes.length
              ? `${report.spikes.length} of ${report.checks.length} sources spiked yesterday. That's the what. Flashpoint finds the why.`
              : "No spikes yesterday. Nothing to explain, so nothing is spent."}
          </p>
          <div className="series-grid">
            {report.series.map((s) => (
              <SeriesCard key={s.source} s={s} c={report.checks.find((c) => c.source === s.source)} />
            ))}
          </div>
          {report.errors.map((e) => (
            <p className="hint" key={e.source}>
              {e.source}: {e.error}
            </p>
          ))}
        </section>
      )}

      {report && report.spikes.length > 0 && (
        <section className="card">
          <h2>3. Ask people why</h2>
          <ol className="steps">
            {STEPS.map((s, i) => {
              const r = results[s.id];
              const isNext = !r && i === doneIdx + 1;
              return (
                <li key={s.id} className={r ? "done" : isNext ? "next" : ""}>
                  <div className="step-head">
                    <div>
                      <div className="step-title">
                        <strong>{s.title}</strong>
                        <span className="pill pill-safe">{s.safety}</span>
                        <code className="tool">{s.tool}</code>
                      </div>
                      {r ? <p className="step-summary">{summarize(r.text)}</p> : <p className="step-help">{s.help}</p>}
                    </div>
                    <button className={isNext ? "" : "ghost"} disabled={!!busy || (i > 0 && !flow.conversationId)} onClick={() => run(s.id)}>
                      {busy === s.id ? "Working..." : r ? "Run again" : s.button}
                    </button>
                  </div>
                  {r && (
                    <details>
                      <summary>Agent reply{r.mode === "live" ? `, ${r.costUsdc.toFixed(2)} USDC` : ""}</summary>
                      <pre>{r.text}</pre>
                      <details>
                        <summary>Brief sent to Flashpoint</summary>
                        <pre className="brief">{r.brief}</pre>
                      </details>
                    </details>
                  )}
                  {s.id === "results" && explanation && (
                    <div ref={xRef}>
                      <ExplanationView x={explanation} />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section className="card agent-box">
        <h2>Use it from an agent</h2>
        <p className="hint">The spike check is free and returns JSON. Only call Flashpoint when there&apos;s a spike.</p>
        <pre className="brief">{`curl "${origin}/api/spikes?${query}"

npm run watch -- --live --topic "Bun" --hn "bun" --wikipedia "Bun (software)" --explain --json`}</pre>
      </section>

      <footer>
        Built on the <a href="https://docs.flashpoint.ai">Flashpoint MCP</a>. Data from GitHub, Hacker News (Algolia), GDELT and Wikimedia public APIs. Demo mode uses made-up
        numbers and answers and spends nothing. Live mode never confirms a quote or recruits real people for you.
      </footer>
    </main>
  );
}
