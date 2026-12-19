"use client";

import { useState } from "react";
import type { Market } from "@/lib/markets";
import type { GapReport } from "@/lib/poll";

const SOURCE_LABEL: Record<Market["source"], string> = { polymarket: "Polymarket", kalshi: "Kalshi", sample: "Sample market" };

const fmtVol = (v?: number) =>
  v === undefined ? undefined : v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1_000 ? `${Math.round(v / 1_000)}K` : String(Math.round(v));

export function OddsCard({ m }: { m: Market }) {
  const vol = fmtVol(m.volume);
  return (
    <div className="odds">
      <div>
        <p className="eyebrow">{SOURCE_LABEL[m.source]}</p>
        <p className="odds-q">{m.question}</p>
        <p className="muted small">
          {[vol && `${vol} traded`, m.endDate && `settles ${m.endDate.slice(0, 10)}`].filter(Boolean).join(" · ")}
          {m.url && (
            <>
              {" · "}
              <a href={m.url} target="_blank" rel="noreferrer">
                See the market
              </a>
            </>
          )}
        </p>
        {m.note && <p className="hint">{m.note}</p>}
      </div>
      <div className="odds-num">
        <div className="kpi-value">{m.yesPct}%</div>
        <div className="kpi-label">
          market says yes
          {m.change24h !== undefined && m.change24h !== 0 && ` (${m.change24h > 0 ? "+" : ""}${m.change24h} today)`}
        </div>
      </div>
    </div>
  );
}

/** A 0 to 100 line with the market as a dark tick and Main Street as an orange dot. */
function Scale({ market, value, label, n, note, big }: { market: number; value: number; label: string; n?: number; note?: string; big?: boolean }) {
  const lo = Math.min(market, value);
  const hi = Math.max(market, value);
  return (
    <div className={`scale-row${big ? " big" : ""}`}>
      <div className="scale-label">
        <strong>{label}</strong>
        {n !== undefined && <span className="muted"> n={n}</span>}
        {note && <div className="muted small">{note}</div>}
      </div>
      <div className="scale" aria-label={`${label}: ${value}% vs market ${market}%`}>
        <span className="scale-gap" style={{ left: `${lo}%`, width: `${hi - lo}%` }} />
        <span className="scale-market" style={{ left: `${market}%` }} />
        <span className="scale-dot" style={{ left: `${value}%` }} />
      </div>
      <div className="scale-value">
        {value}% <span className={`delta ${value - market >= 0 ? "up" : "down"}`}>{value - market >= 0 ? "+" : ""}{Math.round((value - market) * 10) / 10}</span>
      </div>
    </div>
  );
}

export function GapView({ r }: { r: GapReport }) {
  const [copied, setCopied] = useState(false);
  const { poll, gap, market } = r;
  const yes = poll.reasons.filter((x) => x.side === "yes");
  const no = poll.reasons.filter((x) => x.side === "no");
  const bet = poll.wouldBet;
  return (
    <div className="feed scorecard">
      <div className="feed-head">
        <div>
          <p className="eyebrow">The gap</p>
          <div className="summary">{gap.sentence}</div>
        </div>
        <span className={`pill ${poll.source === "synthetic" ? "pill-warn" : "pill-safe"}`}>
          {poll.source === "synthetic" ? `Early read: ${poll.n} synthetic people` : `${poll.n} real people`}
        </span>
      </div>

      <div className="kpis">
        <div>
          <div className="kpi-value">{gap.market}%</div>
          <div className="kpi-label">the market ({SOURCE_LABEL[market.source]})</div>
        </div>
        <div>
          <div className="kpi-value accent">{gap.mainStreet}%</div>
          <div className="kpi-label">Main Street, their own average estimate ({poll.yesPct}% say yes outright)</div>
        </div>
        <div>
          <div className="kpi-value">
            {gap.points > 0 ? "+" : ""}
            {gap.points}
          </div>
          <div className="kpi-label">
            points apart. {gap.verdict === "agree" ? "Close enough to call it agreement." : `${poll.confident}% of people are fairly or very sure.`}
          </div>
        </div>
      </div>

      <div className="feed-section">
        <div className="step-head">
          <p className="eyebrow">Who disagrees with the market most</p>
          <span className="scale-legend muted small">
            <span className="scale-market inline" /> market <span className="scale-dot inline" /> people
          </span>
        </div>
        <div className="scale-rows">
          <Scale market={gap.market} value={gap.mainStreet} label="Everyone" n={poll.n} big />
          {poll.segments.map((s) => (
            <Scale key={s.segment} market={gap.market} value={s.avgChance} label={s.segment} n={s.n} note={s.note} />
          ))}
        </div>
      </div>

      <div className="why-grid feed-section">
        {[
          { title: "Why people say yes", rows: yes, cls: "theme-positive" },
          { title: "Why people say no", rows: no, cls: "theme-negative" },
        ].map((col) => (
          <div key={col.title}>
            <p className="eyebrow">{col.title}</p>
            <ul className="themes">
              {col.rows.map((x) => (
                <li key={x.reason} className={col.cls}>
                  <div className="theme-head">
                    <strong>{x.reason}</strong>
                    <span className="muted">{x.pct}%</span>
                  </div>
                  <blockquote>“{x.quote}”</blockquote>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="why-grid feed-section">
        <div>
          <p className="eyebrow">Would they put $10 on it?</p>
          <div className="bet">
            <span className="bet-yes" style={{ flex: bet.yes }}>{bet.yes}% yes</span>
            <span className="bet-no" style={{ flex: bet.no }}>{bet.no}% no</span>
            <span className="bet-none" style={{ flex: bet.neither }}>{bet.neither}% wouldn&apos;t bet</span>
          </div>
          <p className="hint">Hypothetical. Nobody bet anything. It shows how much people would back their own view.</p>
        </div>
        <div>
          <p className="eyebrow">What would change their mind</p>
          <ul className="tips">
            {poll.mindChangers.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="recap">
        <div className="step-head">
          <p className="eyebrow">For your agent</p>
          <button
            className="ghost small"
            onClick={() => {
              navigator.clipboard.writeText(JSON.stringify(r, null, 2));
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied" : "Copy JSON"}
          </button>
        </div>
        <p className="hint">The gap is computed in code from the two numbers above, not by the model. The JSON has the market, the poll and the gap.</p>
      </div>

      {poll.caveats.length > 0 && (
        <p className="feed-note">
          <em>Keep in mind:</em> {poll.caveats.join(" ")}
        </p>
      )}
    </div>
  );
}
