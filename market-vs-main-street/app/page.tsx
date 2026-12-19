"use client";

import { useEffect, useRef, useState } from "react";
import { SAMPLE_MARKETS } from "@/data/markets";
import type { Market, MarketSource } from "@/lib/markets";
import type { GapReport, PollStep, StepResult } from "@/lib/poll";
import { GapView, OddsCard } from "./gap-view";

const SAMPLE_LABELS: Record<string, string> = {
  "sample-gas": "Gas above $3.50?",
  "sample-office": "4-day office mandates?",
  "sample-ai-coding": "Daily AI coding agents?",
};

type Config = { mode: "mock" | "live"; maxPerSession: number };
type Flow = { conversationId?: string; surveyId?: string };

const STEPS: { id: PollStep; title: string; button: string; tool: string; help: string; safety: string }[] = [
  { id: "design", title: "Draft the Main Street survey", button: "Draft survey", tool: "tool_survey", help: "Will it happen, their own chance, why, would they bet $10, what would change their mind. People never see the odds.", safety: "Draft only" },
  { id: "synthetic", title: "Early read from synthetic people", button: "Run synthetic", tool: "panel", help: "AI personas built to match your audience answer in minutes.", safety: "No real people" },
  { id: "results", title: "Get the gap", button: "Compare", tool: "tool_survey", help: "Main Street's number, who disagrees with the market most, and why.", safety: "Read only" },
  { id: "real", title: "Ask real people", button: "Get quote", tool: "tool_survey", help: "The same survey with real people before you publish the gap. Quote only.", safety: "Quote only" },
];

function summarize(text: string): string {
  const line = text.split("\n").map((l) => l.trim()).find((l) => l) ?? "";
  return line.length > 170 ? `${line.slice(0, 167)}...` : line;
}

export default function Home() {
  const [config, setConfig] = useState<Config | null>(null);
  const [source, setSource] = useState<MarketSource>("sample");
  const [id, setId] = useState(SAMPLE_MARKETS[0].id);
  const [market, setMarket] = useState<Market>();
  const [audience, setAudience] = useState(SAMPLE_MARKETS[0].audience ?? "");
  const [flow, setFlow] = useState<Flow>({});
  const [results, setResults] = useState<Partial<Record<PollStep, StepResult>>>({});
  const [report, setReport] = useState<GapReport>();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("https://your-app.vercel.app");
  const scoreRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const sec0Ref = useRef<HTMLElement>(null);
  const sec1Ref = useRef<HTMLElement>(null);
  // Scroll below the sticky bar. (window.scrollTo, not scrollIntoView, so it also behaves inside an iframe.)
  const jump = (el: HTMLElement | null) => {
    if (!el) return;
    const offset = (barRef.current?.offsetHeight ?? 0) + 24;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: "smooth" });
  };

  useEffect(() => {
    setOrigin(window.location.origin);
    fetch("/api/config")
      .then((r) => r.json())
      .then(setConfig)
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (report) jump(scoreRef.current);
  }, [report]);

  const resetPoll = () => {
    setFlow({});
    setResults({});
    setReport(undefined);
  };

  async function loadOdds(src = source, mid = id): Promise<Market | null> {
    setBusy("odds");
    setError(null);
    resetPoll();
    try {
      const res = await fetch(`/api/odds?${new URLSearchParams({ source: src, id: mid })}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
      const m = body as Market;
      setMarket(m);
      if (m.audience) setAudience(m.audience);
      return m;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setMarket(undefined);
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function run(step: PollStep, m = market, state: Flow = flow): Promise<Flow | null> {
    if (!m) return null;
    setBusy(step);
    setError(null);
    try {
      const res = await fetch(`/api/poll/${step}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ market: m, audience, ...state }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
      const r = body as StepResult;
      setResults((p) => ({ ...p, [step]: r }));
      if (r.report) setReport(r.report);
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
    const m = market ?? (await loadOdds());
    if (!m) return;
    let state: Flow = {};
    for (const s of STEPS) {
      const next = await run(s.id, m, state);
      if (!next) break;
      state = next;
    }
  }

  const pickSample = (sid: string) => {
    const s = SAMPLE_MARKETS.find((x) => x.id === sid)!;
    setSource("sample");
    setId(sid);
    setAudience(s.audience ?? "");
    void loadOdds("sample", sid);
  };

  const mode = config?.mode ?? "mock";
  const doneIdx = STEPS.reduce((acc, s, i) => (results[s.id] ? i : acc), -1);

  return (
    <main>
      <nav className="kit-bar" ref={barRef}>
        <div className="kit-brand">
          <span className="kit-dot" aria-hidden />
          Market vs Main Street
        </div>
        <ol className="kit-jump" aria-label="Jump to a section">
          <li>
            <button onClick={() => jump(sec0Ref.current)}>Market</button>
          </li>
          <li>
            <button onClick={() => jump(sec1Ref.current)}>Main Street</button>
          </li>
          <li className={report ? "done" : ""}>
            <button onClick={() => jump(scoreRef.current)} disabled={!report}>
              The gap
            </button>
          </li>
        </ol>
        <span className={`kit-mode${mode === "live" ? " live" : ""}`}>
          {mode === "live" ? (
            `Live, cap ${config?.maxPerSession} USDC`
          ) : (
            <>
              Demo<span className="kit-long">: made-up data</span>, no spend
            </>
          )}
        </span>
      </nav>

      <header className="card hero">
        <div>
          <h1>Market vs Main Street</h1>
          <p className="tagline">Traders put a price on what will happen. Real people tell you what they expect, and why. The gap is the story.</p>
        </div>
        <div className="header-actions">
          <button onClick={runAll} disabled={!!busy}>
            {busy ? "Working..." : "Run the whole demo"}
          </button>
        </div>
      </header>

      <section className="card" ref={sec0Ref}>
        <h2>Pick a market</h2>
        <div className="chips">
          {SAMPLE_MARKETS.map((s) => (
            <button key={s.id} className={`chip${source === "sample" && id === s.id ? " active" : ""}`} disabled={!!busy} onClick={() => pickSample(s.id)}>
              {SAMPLE_LABELS[s.id] ?? s.id}
            </button>
          ))}
        </div>
        <div className="market-pick">
          <label>
            Source
            <select value={source} onChange={(e) => (setSource(e.target.value as MarketSource), setMarket(undefined), resetPoll())}>
              <option value="sample">Sample (made up)</option>
              <option value="polymarket">Polymarket</option>
              <option value="kalshi">Kalshi</option>
            </select>
          </label>
          <label>
            {source === "kalshi" ? "Market ticker" : source === "polymarket" ? "Market link or slug" : "Sample id"}
            <input
              value={id}
              placeholder={source === "kalshi" ? "e.g. a ticker from the market page" : "https://polymarket.com/event/..."}
              onChange={(e) => (setId(e.target.value), setMarket(undefined), resetPoll())}
            />
          </label>
          <button className={market ? "ghost" : ""} disabled={!!busy || !id.trim()} onClick={() => loadOdds()}>
            {busy === "odds" ? "Loading..." : "Get the odds"}
          </button>
        </div>
        {source !== "sample" && <p className="hint">Odds come straight from the public {source === "kalshi" ? "Kalshi" : "Polymarket"} API. Free, no key, no spend.</p>}
        {market && <OddsCard m={market} />}
        <label>
          Who to ask (Main Street)
          <input value={audience} placeholder="e.g. US adults who drive at least once a week" onChange={(e) => (setAudience(e.target.value), resetPoll())} />
        </label>
      </section>

      {error && <p className="error">{error}</p>}

      {market && (
        <section className="card" ref={sec1Ref}>
          <h2>Ask Main Street</h2>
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
                    <button className={isNext ? "" : "ghost"} disabled={!!busy || !audience.trim() || (i > 0 && !flow.conversationId)} onClick={() => run(s.id)}>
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
                  {s.id === "results" && report && (
                    <div ref={scoreRef}>
                      <GapView r={report} />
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
        <p className="hint">Reading odds is free and returns JSON. The poll is the only paid part, and it runs only when you ask.</p>
        <pre className="brief">{`curl "${origin}/api/odds?source=${source}&id=${encodeURIComponent(id)}"

npm run gap -- --source polymarket --id <market link or slug> --audience "US adults who drive weekly" --json`}</pre>
      </section>

      <section className="card closing">
      <footer>
        Built on the <a href="https://docs.flashpoint.ai">Flashpoint MCP</a>. Odds from the public Polymarket and Kalshi APIs. Not financial advice, and not a trading tool: the
        point is what people believe and why. Demo mode uses made-up markets and answers and spends nothing. Live mode never confirms a quote or recruits real people for you.
      </footer>
      </section>
    </main>
  );
}
