"use client";

import { useState } from "react";
import type { Concept } from "@/data/concepts";
import type { Scorecard, ConceptScore } from "@/lib/scorecard";
import { SentimentBar } from "./local-view";
import type { Scenario } from "@/lib/scenario";

const metricsFor = (w: Scenario["words"]): { key: keyof ConceptScore; label: string; unit: string }[] => [
  { key: "preference", label: "Head-to-head preference", unit: "" },
  { key: "firstChoice", label: "First choice", unit: "%" },
  { key: "purchaseIntent", label: w.metrics.purchaseIntent, unit: "%" },
  { key: "wouldVisit", label: w.metrics.wouldVisit, unit: "%" },
  { key: "appeal", label: "Appeal", unit: "%" },
  { key: "uniqueness", label: "New and different", unit: "%" },
];

export function ScorecardView({ scorecard, concepts, words }: { scorecard: Scorecard; concepts: Concept[]; words: Scenario["words"] }) {
  const METRICS = metricsFor(words);
  const [copied, setCopied] = useState(false);
  const [sourceIdx, setSourceIdx] = useState(scorecard.results.length - 1);
  const result = scorecard.results[sourceIdx];
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const winner = scorecard.winner;

  return (
    <div className="feed scorecard">
      <div className="feed-head">
        <div>
          <p className="eyebrow">Concept scorecard</p>
          <div className="summary">
            Winner: Concept {winner.id}, {winner.name}
          </div>
          <div className="muted">{winner.why}</div>
        </div>
        <div className="header-actions">
          {scorecard.results.length > 1 && (
            <div className="chips">
              {scorecard.results.map((r, i) => (
                <button key={r.source} className={`chip${i === sourceIdx ? " active" : ""}`} onClick={() => setSourceIdx(i)}>
                  {r.label}
                </button>
              ))}
            </div>
          )}
          <span className={`pill ${result.source === "synthetic" ? "pill-warn" : "pill-safe"}`}>
            {result.source === "synthetic" ? `Early read: ${result.n} synthetic ${words.people}` : `${result.n} real ${words.people}`}
          </span>
        </div>
      </div>

      {result.concepts.some((c) => c.sentiment) && (
        <div className="feed-section">
          <p className="eyebrow">How people feel about each concept</p>
          <div className="senti-rows">
            {[...result.concepts]
              .sort((a, b) => (b.sentiment?.positive ?? 0) - (b.sentiment?.negative ?? 0) - ((a.sentiment?.positive ?? 0) - (a.sentiment?.negative ?? 0)))
              .map((c) =>
                c.sentiment ? (
                  <div className="senti-row" key={c.id}>
                    <div>
                      <strong>
                        {c.id}. {c.name}
                      </strong>
                      <div className="feelings">{(c.feelings ?? []).map((f) => <span className="tag" key={f}>{f}</span>)}</div>
                    </div>
                    <SentimentBar s={c.sentiment} label={c.name} />
                  </div>
                ) : null,
              )}
          </div>
        </div>
      )}

      <div className="feed-section">
        <p className="eyebrow">Scores</p>
        <div className="concept-cols">
          {[...result.concepts]
            .sort((a, b) => b.preference - a.preference)
            .map((c, rank) => {
              const meta = byId.get(c.id);
              return (
                <div className={`concept-col${c.id === winner.id ? " winner" : ""}`} key={c.id}>
                  {meta?.image && <img src={meta.image} alt={`Concept ${c.id} board: ${c.name}`} />}
                  <div className="concept-col-head">
                    <span className="rank">#{rank + 1}</span>
                    <strong>
                      {c.id}. {c.name}
                    </strong>
                    {c.id === winner.id && <span className="pill pill-done">Winner</span>}
                  </div>
                  {METRICS.map((m) => {
                    const v = Number(c[m.key]);
                    const best = Math.max(...result.concepts.map((x) => Number(x[m.key])));
                    return (
                      <div className={`bar-row compact${v === best ? " top" : ""}`} key={m.key}>
                        <span className="bar-label">{m.label}</span>
                        <span className="bar-track">
                          <span className="bar-fill" style={{ width: `${Math.min(100, v)}%` }} />
                        </span>
                        <span className="bar-value">
                          {v}
                          {m.unit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
        </div>
      </div>

      {scorecard.segments.length > 0 && (
        <div className="feed-section">
          <p className="eyebrow">Who it works for</p>
          <div className="table-wrap">
            <table className="mini">
              <thead>
                <tr>
                  <th>Segment</th>
                  <th>n</th>
                  <th>Winner</th>
                  <th>Why</th>
                </tr>
              </thead>
              <tbody>
                {scorecard.segments.map((s) => (
                  <tr key={s.segment}>
                    <td>{s.segment}</td>
                    <td>{s.n}</td>
                    <td>
                      <strong>{s.winnerId}</strong>
                      {s.winnerId !== winner.id && <span className="tag">differs</span>}
                    </td>
                    <td>{s.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {scorecard.themes.length > 0 && (
        <div className="feed-section">
          <p className="eyebrow">Why they feel that way, in their words</p>
          <div className="theme-cols">
            {result.concepts.map((c) => (
              <ul className="themes" key={c.id}>
                {scorecard.themes
                  .filter((t) => t.conceptId === c.id)
                  .map((t) => (
                    <li key={t.theme} className={`theme-${t.tone}`}>
                      <div className="theme-head">
                        <strong>
                          {c.id}: {t.theme}
                        </strong>
                        <span className="muted">
                          {t.tone === "positive" ? "+" : "−"} {t.mentions}
                        </span>
                      </div>
                      <blockquote>“{t.quote}”</blockquote>
                    </li>
                  ))}
              </ul>
            ))}
          </div>
        </div>
      )}

      {scorecard.improvements.length > 0 && (
        <div className="feed-section">
          <p className="eyebrow">Make the winner stronger</p>
          <ul className="drivers">
            {scorecard.improvements.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </div>
      )}

      {scorecard.pitchLine && (
        <div className="recap">
          <div className="step-head">
            <p className="eyebrow">{words.pitch}</p>
            <button
              className="ghost small"
              onClick={() => {
                navigator.clipboard.writeText(JSON.stringify(scorecard, null, 2));
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? "Copied" : "Copy JSON"}
            </button>
          </div>
          <p>{scorecard.pitchLine}</p>
        </div>
      )}

      {scorecard.caveats.length > 0 && (
        <p className="feed-note">
          <em>Read with care:</em> {scorecard.caveats.join(" ")}
        </p>
      )}
      <p className="feed-note">
        The same JSON is at <code>GET /api/feed</code>, so a dashboard or planning tool can store and chart it.
      </p>
    </div>
  );
}
