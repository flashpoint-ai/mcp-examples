"use client";

import { useEffect, useRef, useState } from "react";
import { SAMPLE, type LoopBrief } from "@/data/sample";
import type { RoundOutput, RoundResult } from "@/lib/loop";
import { ClimbChart, Lineage, RoundView } from "./loop-view";

type Config = { mode: "mock" | "live"; maxPerSession: number; loopCap: number };
type Extra = { kind: "real" | "ads"; tool: string; brief: string; text: string; costUsdc: number; mode: "mock" | "live" };

const ROUND_STEPS = [
  { tool: "chat", label: "Write new ads" },
  { tool: "tool_survey", label: "Draft the ad test" },
  { tool: "panel", label: "Run synthetic people" },
  { tool: "tool_survey", label: "Score and pick the winner" },
];

export default function Home() {
  const [config, setConfig] = useState<Config | null>(null);
  const [brief, setBrief] = useState<LoopBrief>(SAMPLE);
  const [rounds, setRounds] = useState<RoundResult[]>([]);
  const [outputs, setOutputs] = useState<RoundOutput[]>([]);
  const [conversationId, setConversationId] = useState<string>();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [extras, setExtras] = useState<Partial<Record<"real" | "ads", Extra>>>({});
  const [copied, setCopied] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/config").then((r) => r.json()).then(setConfig).catch(() => {});
  }, []);

  useEffect(() => {
    if (rounds.length) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [rounds.length]);

  const set = (patch: Partial<LoopBrief>) => {
    setBrief((b) => ({ ...b, ...patch }));
    reset();
  };
  const reset = () => {
    setRounds([]);
    setOutputs([]);
    setConversationId(undefined);
    setExtras({});
    setError(null);
  };

  const done = rounds.length >= brief.rounds;
  const spent = outputs.reduce((a, o) => a + o.costUsdc, 0);
  const mode = config?.mode ?? "mock";

  async function nextRound(history: RoundResult[], conv?: string): Promise<{ history: RoundResult[]; conv?: string } | null> {
    setBusy(`Round ${history.length + 1}`);
    setError(null);
    try {
      const res = await fetch("/api/round", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ brief, history, conversationId: conv }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
      const out = body as RoundOutput;
      const h = [...history, out.result];
      setRounds(h);
      setOutputs((o) => [...o, out]);
      setConversationId(out.conversationId);
      return { history: h, conv: out.conversationId };
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function runAll() {
    let state: { history: RoundResult[]; conv?: string } | null = { history: rounds, conv: conversationId };
    if (done) {
      reset();
      state = { history: [] };
    }
    while (state && state.history.length < brief.rounds) state = await nextRound(state.history, state.conv);
  }

  async function extra(kind: "real" | "ads") {
    setBusy(kind);
    setError(null);
    try {
      const res = await fetch(`/api/extra/${kind}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ brief, history: rounds, conversationId }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
      setExtras((x) => ({ ...x, [kind]: body as Extra }));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  const last = rounds.at(-1);
  const winner = last?.ads.find((a) => a.id === last.winnerId);

  return (
    <main>
      <header>
        <div>
          <h1>Ad Creative Loop</h1>
          <p className="tagline">An agent writes ads, tests them with your audience, keeps the winner and tries again.</p>
        </div>
        <div className="header-actions">
          <span className={`badge${mode === "live" ? " live" : ""}`}>
            {mode === "live" ? `Live: about 1.61 USDC a round, cap ${config?.loopCap} USDC` : "Demo mode: no spend, made-up data"}
          </span>
          <button onClick={runAll} disabled={!!busy}>
            {busy?.startsWith("Round") ? `${busy}...` : done ? "Run it again" : rounds.length ? "Finish the loop" : "Run the whole loop"}
          </button>
        </div>
      </header>

      <section className="card">
        <h2>1. The brief</h2>
        <div className="grid tight">
          <label>
            Brand
            <input value={brief.brand} onChange={(e) => set({ brand: e.target.value })} />
          </label>
          <label>
            Goal
            <input value={brief.goal} onChange={(e) => set({ goal: e.target.value })} />
          </label>
        </div>
        <label>
          What you&apos;re advertising
          <textarea rows={2} value={brief.product} onChange={(e) => set({ product: e.target.value })} />
        </label>
        <label>
          Who should see it?
          <textarea rows={2} value={brief.audience} onChange={(e) => set({ audience: e.target.value })} />
        </label>
        <label>
          Rules for the writer
          <input value={brief.rules ?? ""} onChange={(e) => set({ rules: e.target.value })} />
        </label>
        <div className="row">
          <label className="inline">
            Rounds
            <input type="number" min={1} max={6} value={brief.rounds} onChange={(e) => set({ rounds: Math.max(1, Math.min(6, Number(e.target.value) || 3)) })} />
          </label>
          <label className="inline">
            Ads per round
            <input type="number" min={2} max={6} value={brief.perRound} onChange={(e) => set({ perRound: Math.max(2, Math.min(6, Number(e.target.value) || 4)) })} />
          </label>
        </div>
      </section>

      <section className="card">
        <div className="step-head">
          <h2>2. The loop</h2>
          {!done && (
            <button className="ghost small" disabled={!!busy} onClick={() => nextRound(rounds, conversationId)}>
              {rounds.length ? `Run round ${rounds.length + 1} only` : "Run round 1 only"}
            </button>
          )}
        </div>
        <p className="hint">Each round makes four Flashpoint calls. From round 2 on, last round&apos;s winner stays in the test as a control.</p>
        <div className="round-steps">
          {ROUND_STEPS.map((s, i) => (
            <span key={i}>
              {i + 1}. {s.label} <code className="tool">{s.tool}</code>
            </span>
          ))}
        </div>
        {error && <p className="error">{error}</p>}
        {busy?.startsWith("Round") && <p className="hint">{busy}: writing, testing and scoring...</p>}

        {rounds.length > 0 && (
          <div className="feed">
            <div className="climb-wrap">
              <div>
                <p className="eyebrow">Would click, best ad per round</p>
                <ClimbChart rounds={rounds} total={brief.rounds} />
              </div>
              <div>
                <p className="eyebrow">How the winner got here</p>
                <Lineage rounds={rounds} />
              </div>
            </div>
          </div>
        )}

        {rounds.map((r, i) => (
          <div className="feed" key={r.round}>
            <RoundView r={r} />
            <details>
              <summary>Agent calls and briefs{outputs[i]?.mode === "live" ? `, ${outputs[i].costUsdc.toFixed(2)} USDC` : ""}</summary>
              {outputs[i]?.calls.map((c, j) => (
                <details key={j}>
                  <summary>
                    {c.step} <code className="tool">{c.tool}</code>
                  </summary>
                  <pre>{c.text}</pre>
                  <pre className="brief">{c.brief}</pre>
                </details>
              ))}
            </details>
          </div>
        ))}
        <div ref={endRef} />
      </section>

      {done && winner && (
        <section className="card">
          <h2>3. Before you spend on ads</h2>
          <div className="recap">
            <div className="step-head">
              <p className="eyebrow">The winner after {rounds.length} rounds</p>
              <button
                className="ghost small"
                onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify({ brand: brief.brand, goal: brief.goal, winner, rounds }, null, 2));
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? "Copied" : "Copy JSON"}
              </button>
            </div>
            <p>
              <strong>{winner.headline}</strong> {winner.body}
            </p>
          </div>
          <ol className="steps">
            {(
              [
                { kind: "real", title: "Confirm with real people", tool: "tool_survey", pill: "Quote only", help: "Real people from your audience take the last ad test, so you're not betting on synthetic answers." },
                { kind: "ads", title: "Plan a real ad test of the top 2", tool: "chat", pill: "Plan only", help: "A small Meta test measures what people actually click, per dollar." },
              ] as const
            ).map((s) => {
              const x = extras[s.kind];
              return (
                <li key={s.kind} className={x ? "done" : ""}>
                  <div className="step-head">
                    <div>
                      <div className="step-title">
                        <strong>{s.title}</strong>
                        <span className="pill pill-safe">{s.pill}</span>
                        <span className="pill">Optional</span>
                        <code className="tool">{s.tool}</code>
                      </div>
                      <p className="step-help">{s.help}</p>
                    </div>
                    <button className="ghost" disabled={!!busy} onClick={() => extra(s.kind)}>
                      {busy === s.kind ? "Working..." : x ? "Run again" : s.kind === "real" ? "Get quote" : "Plan test"}
                    </button>
                  </div>
                  {x && <pre>{x.text}</pre>}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <footer>
        Built on the <a href="https://docs.flashpoint.ai">Flashpoint MCP</a>. Demo mode uses made-up data and makes no calls.
        {mode === "live" && ` Spent so far: ${spent.toFixed(2)} USDC.`} Live mode never launches ads, confirms a quote or recruits real people for you.
      </footer>
    </main>
  );
}
