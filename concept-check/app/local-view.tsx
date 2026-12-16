"use client";

import type { LocalTaste, Share } from "@/lib/local";

export function SentimentBar({ s, label }: { s: { positive: number; neutral: number; negative: number }; label?: string }) {
  return (
    <div className="senti" aria-label={`${label ? `${label}: ` : ""}${s.positive}% positive, ${s.neutral}% neutral, ${s.negative}% negative`}>
      <div className="senti-track">
        <span className="senti-pos" style={{ width: `${s.positive}%` }} />
        <span className="senti-neu" style={{ width: `${s.neutral}%` }} />
        <span className="senti-neg" style={{ width: `${s.negative}%` }} />
      </div>
      <div className="senti-legend">
        <span>
          <b>{s.positive}%</b> positive
        </span>
        <span>{s.neutral}% neutral</span>
        <span>
          <b>{s.negative}%</b> negative
        </span>
      </div>
    </div>
  );
}

function Top({ title, items }: { title: string; items: Share[] }) {
  return (
    <div className="taste-list">
      <div className="why-label">{title}</div>
      {items.slice(0, 3).map((m, i) => (
        <div className={`bar-row compact${i === 0 ? " top" : ""}`} key={m.label}>
          <span className="bar-label">{m.label}</span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${m.pct}%` }} />
          </span>
          <span className="bar-value">{m.pct}%</span>
        </div>
      ))}
    </div>
  );
}

export function LocalTasteView({ local }: { local: LocalTaste }) {
  return (
    <div className="feed">
      <div className="feed-head">
        <div>
          <p className="eyebrow">Local taste, by market</p>
          <div className="summary">How shoppers in each market feel about in-store events, and what would make them stop</div>
        </div>
        <span className={`pill ${local.source === "synthetic" ? "pill-warn" : "pill-safe"}`}>
          {local.source === "synthetic" ? "Planning read: synthetic locals" : "Real locals"}
        </span>
      </div>
      <div className="city-cols">
        {local.cities.map((c) => (
          <div className="city-col" key={c.city}>
            <div className="concept-col-head">
              <strong>{c.city}</strong>
              <span className="muted">n={c.n}</span>
            </div>
            <p className="muted city-note">
              Median age {c.people.medianAge}, {c.people.householdsWithKids}% with kids. {c.people.note}
            </p>
            <SentimentBar s={c.sentiment} label={c.city} />
            <p className="feelings">{c.feelings.map((f) => <span className="tag" key={f}>{f}</span>)}</p>
            <Top title="Music they'd want" items={c.music} />
            <Top title="Vibe they'd stop for" items={c.vibe} />
            <Top title="What makes them stop" items={c.draws} />
            <blockquote>“{c.quote}”</blockquote>
          </div>
        ))}
      </div>
      {local.implications.length > 0 && (
        <div className="feed-section">
          <p className="eyebrow">What it means for the concepts</p>
          <ul className="drivers">
            {local.implications.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </div>
      )}
      {local.caveats.length > 0 && (
        <p className="feed-note">
          <em>Read with care:</em> {local.caveats.join(" ")}
        </p>
      )}
    </div>
  );
}
