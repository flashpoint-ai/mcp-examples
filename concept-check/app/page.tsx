"use client";

import { useEffect, useRef, useState } from "react";
import type { Concept } from "@/data/concepts";
import { SCENARIOS, getScenario, DEFAULT_SCENARIO } from "@/lib/scenarios";
import type { Scenario } from "@/lib/scenario";
import type { StepResult, StudyStep } from "@/lib/study";
import type { Scorecard } from "@/lib/scorecard";
import { ScorecardView } from "./scorecard-view";
import { LocalTasteView } from "./local-view";
import type { LocalTaste } from "@/lib/local";

type RunState = { conversationId?: string; surveyId?: string; scorecard?: Scorecard; localTaste?: LocalTaste };
type Config = { mode: "mock" | "live"; imagesHosted: boolean; maxPerSession: number };
type Safety = { label: string; tone: "safe" | "warn" };
const SAFE = (label: string): Safety => ({ label, tone: "safe" });

const STEPS: { id: StudyStep; title: string; button: string; help: string; tool: string; safety: Safety; optional?: boolean }[] = [
  { id: "local", title: "Read the local taste", button: "Read markets", tool: "demographics + panel", help: "Before any concept: who lives in each market, what music and vibe they want, what makes them stop, and how they feel about in-store events.", safety: SAFE("No real people") },
  { id: "design", title: "Design the concept test", button: "Draft test", tool: "tool_survey", help: "Each concept is shown as a picture, rated, explained in their own words, then compared head to head. Nothing is sent.", safety: SAFE("Draft only") },
  { id: "synthetic", title: "Early read from synthetic shoppers", button: "Run synthetic", tool: "panel", help: "AI personas built to match your audience take the test in minutes. Good for a fast read and fixing the survey.", safety: SAFE("No real people") },
  { id: "results", title: "Score the concepts", button: "Get scorecard", tool: "tool_survey", help: "Winner, scores by concept, who each one works for, and the why with quotes.", safety: SAFE("Read only") },
  { id: "real", title: "Confirm with real shoppers", button: "Get quote", tool: "tool_survey", help: "Real people in the tour markets take the same test, so the pitch can quote real numbers. Quote only.", safety: SAFE("Quote only") },
  { id: "ads", title: "Test the top 2 as ads", button: "Plan ad test", tool: "chat", help: "A small Meta ad test measures what people actually click, not just what they say. Plan only.", safety: SAFE("Plan only"), optional: true },
  { id: "deck", title: "Pitch slides", button: "Make slides", tool: "presentation", help: "A 4-slide editable PowerPoint from the scorecard, for the client pitch.", safety: SAFE("Read only"), optional: true },
];

type Step = (typeof STEPS)[number];
const stepsFor = (sc: Scenario): Step[] => STEPS.map((s) => ({ ...s, ...(sc.steps?.[s.id] ?? {}) }));

const THEME = process.env.NEXT_PUBLIC_THEME?.replace(/[^a-z0-9-]/gi, "");
const THEME_LOGO = THEME && process.env.NEXT_PUBLIC_THEME_LOGO === "1" ? `/themes/${THEME}/logo.svg` : "";

function summarize(text: string): string {
  const lines = text.split("\n").map((l) => l.trim().replace(/^[-*\d.)\s]+(?=\S)/, "")).filter((l) => l && !/^\(demo/i.test(l));
  let line = lines[0] ?? "";
  if (line.endsWith(":") && lines[1]) line = `${line} ${lines[1]}`;
  return line.length > 170 ? `${line.slice(0, 167)}...` : line;
}

export default function Home() {
  const [config, setConfig] = useState<Config | null>(null);
  const [scenario, setScenario] = useState<Scenario>(DEFAULT_SCENARIO);
  const [brand, setBrand] = useState(DEFAULT_SCENARIO.brief.brand);
  const [objective, setObjective] = useState(DEFAULT_SCENARIO.brief.objective);
  const [audience, setAudience] = useState(DEFAULT_SCENARIO.brief.audience);
  const [budgetNote, setBudgetNote] = useState(DEFAULT_SCENARIO.brief.budgetNote);
  const [concepts, setConcepts] = useState<Concept[]>(DEFAULT_SCENARIO.concepts);
  const [syntheticSize, setSyntheticSize] = useState(150);
  const [conversationId, setConversationId] = useState<string>();
  const [surveyId, setSurveyId] = useState<string>();
  const [scorecard, setScorecard] = useState<Scorecard>();
  const [localTaste, setLocalTaste] = useState<LocalTaste>();
  const [cities, setCities] = useState(DEFAULT_SCENARIO.cities);
  const [results, setResults] = useState<Partial<Record<StudyStep, StepResult>>>({});
  const [busy, setBusy] = useState<StudyStep | null>(null);
  const [runningAll, setRunningAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scoreRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const briefRef = useRef<HTMLElement>(null);
  const conceptsRef = useRef<HTMLElement>(null);
  const testRef = useRef<HTMLElement>(null);
  // Scroll below the sticky bar. (window.scrollTo, not scrollIntoView, so it also behaves inside an iframe.)
  const jump = (el: HTMLElement | null) => {
    if (!el) return;
    const offset = (barRef.current?.offsetHeight ?? 0) + 24;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: "smooth" });
  };

  const steps = stepsFor(scenario);
  const words = scenario.words;

  // Load one scenario's brief and concepts, and clear any results.
  const applyScenario = (sc: Scenario) => {
    setScenario(sc);
    setBrand(sc.brief.brand);
    setObjective(sc.brief.objective);
    setAudience(sc.brief.audience);
    setBudgetNote(sc.brief.budgetNote);
    setConcepts(sc.concepts);
    setCities(sc.cities);
    reset();
  };

  const pickScenario = (id: string) => {
    const sc = getScenario(id);
    applyScenario(sc);
    const url = new URL(window.location.href);
    if (sc.id === DEFAULT_SCENARIO.id) url.searchParams.delete("scenario");
    else url.searchParams.set("scenario", sc.id);
    window.history.replaceState(null, "", url);
  };

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("scenario");
    if (id && id !== DEFAULT_SCENARIO.id) applyScenario(getScenario(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetch("/api/config").then((r) => r.json()).then(setConfig).catch(() => {});
  }, []);

  useEffect(() => {
    if (scorecard) jump(scoreRef.current);
  }, [scorecard]);

  const reset = () => {
    setResults({});
    setConversationId(undefined);
    setSurveyId(undefined);
    setScorecard(undefined);
    setLocalTaste(undefined);
    setError(null);
  };

  const updateConcept = (i: number, patch: Partial<Concept>) => {
    setConcepts((cs) => cs.map((c, j) => (j === i ? { ...c, ...patch } : c)));
    reset();
  };

  const onImage = (i: number, file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateConcept(i, { image: String(reader.result) });
    reader.readAsDataURL(file);
  };

  const doneIdx = steps.reduce((acc, s, i) => (results[s.id] ? i : acc), -1);
  const nextIdx = Math.min(doneIdx + 1, steps.length - 1);

  async function run(step: StudyStep, state: RunState = { conversationId, surveyId, scorecard, localTaste }): Promise<RunState | null> {
    setBusy(step);
    setError(null);
    try {
      const res = await fetch(`/api/study/${step}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ scenario: scenario.id, brand, objective, audience, cities, budgetNote, concepts: concepts.map((c) => ({ ...c, image: c.image.startsWith("data:") ? "" : c.image })), syntheticSize, ...state }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
      const r = body as StepResult;
      setResults((prev) => ({ ...prev, [step]: r }));
      if (r.conversationId) setConversationId(r.conversationId);
      if (r.surveyId) setSurveyId(r.surveyId);
      if (r.scorecard) setScorecard(r.scorecard);
      if (r.localTaste) setLocalTaste(r.localTaste);
      return {
        conversationId: r.conversationId ?? state.conversationId,
        surveyId: r.surveyId ?? state.surveyId,
        scorecard: r.scorecard ?? state.scorecard,
        localTaste: r.localTaste ?? state.localTaste,
      };
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function runAll() {
    reset();
    setRunningAll(true);
    let state: RunState = {};
    for (const s of steps) {
      const next = await run(s.id, state);
      if (!next) break;
      state = next;
    }
    setRunningAll(false);
  }

  const mode = config?.mode ?? "mock";

  return (
    <main>
      <nav className="kit-bar" ref={barRef}>
        <div className="kit-brand">
          <span className="kit-dot" aria-hidden />
          Concept Check
        </div>
        <ol className="kit-jump" aria-label="Jump to a section">
          <li>
            <button onClick={() => jump(briefRef.current)}>Brief</button>
          </li>
          <li>
            <button onClick={() => jump(conceptsRef.current)}>Concepts</button>
          </li>
          <li className={Object.keys(results).length ? "done" : ""}>
            <button onClick={() => jump(testRef.current)}>Test</button>
          </li>
          <li className={scorecard ? "done" : ""}>
            <button onClick={() => jump(scoreRef.current)} disabled={!scorecard}>
              Results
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
          {THEME_LOGO && <img className="brand-logo" src={THEME_LOGO} alt="" />}
          <h1>Concept Check</h1>
          <p className="tagline">{scenario.tagline}</p>
          {SCENARIOS.length > 1 && (
          <label className="inline scenario-pick">
            Example
            <select value={scenario.id} onChange={(e) => pickScenario(e.target.value)} disabled={!!busy}>
              {SCENARIOS.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.label}
                </option>
              ))}
            </select>
          </label>
          )}
          {scenario.interactive && (
            <a className="try-mock" href={scenario.interactive}>
              Try the interactive version →
            </a>
          )}
        </div>
        <div className="header-actions">
          <button onClick={runAll} disabled={!!busy}>
            {runningAll ? "Running..." : "Run the whole demo"}
          </button>
        </div>
      </header>

      <section className="card" ref={briefRef}>
        <h2>The brief</h2>
        <div className="grid tight">
          <label>
            Brand
            <input value={brand} onChange={(e) => (setBrand(e.target.value), reset())} />
          </label>
          <label>
            Note for the agent
            <input value={budgetNote} onChange={(e) => (setBudgetNote(e.target.value), reset())} />
          </label>
        </div>
        <label>
          What are you deciding?
          <textarea rows={2} value={objective} onChange={(e) => (setObjective(e.target.value), reset())} />
        </label>
        <label>
          Who should answer?
          <textarea rows={2} value={audience} onChange={(e) => (setAudience(e.target.value), reset())} />
        </label>
        <label>
          Markets
          <input value={cities} onChange={(e) => (setCities(e.target.value), reset())} />
        </label>
      </section>

      <section className="card" ref={conceptsRef}>
        <div className="step-head">
          <h2>The concepts</h2>
          <div className="row">
            {concepts.length < 4 && (
              <button
                className="ghost small"
                onClick={() => {
                  const id = String.fromCharCode(65 + concepts.length);
                  setConcepts([...concepts, { id, name: `Concept ${id}`, oneLiner: "", details: "", image: "" }]);
                  reset();
                }}
              >
                Add concept
              </button>
            )}
          </div>
        </div>
        <p className="hint">2 to 4 concepts. Each is shown to people as a picture with one line. {words.conceptHint}</p>
        <div className="concept-edit">
          {concepts.map((c, i) => (
            <div className="concept-card" key={c.id}>
              <div className="concept-img">
                {c.image ? <img src={c.image} alt={`Concept ${c.id} board`} /> : <span className="empty">No picture yet</span>}
              </div>
              <div className="step-head">
                <strong>Concept {c.id}</strong>
                <div className="row">
                  <label className="file small">
                    Picture
                    <input type="file" accept="image/*" onChange={(e) => onImage(i, e.target.files?.[0])} />
                  </label>
                  {concepts.length > 2 && (
                    <button
                      className="ghost small"
                      onClick={() => {
                        setConcepts(concepts.filter((_, j) => j !== i).map((x, j) => ({ ...x, id: String.fromCharCode(65 + j) })));
                        reset();
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
              <input aria-label="Name" value={c.name} onChange={(e) => updateConcept(i, { name: e.target.value })} />
              <textarea aria-label="One line" rows={2} value={c.oneLiner} placeholder="One line people will read" onChange={(e) => updateConcept(i, { oneLiner: e.target.value })} />
              <textarea aria-label="Details" rows={2} value={c.details} placeholder={words.detailsPlaceholder} onChange={(e) => updateConcept(i, { details: e.target.value })} />
            </div>
          ))}
        </div>
        {mode === "live" && !config?.imagesHosted && (
          <p className="hint">
            Live tip: set <code>CONCEPT_IMAGE_BASE_URL</code> to where these pictures are hosted, or attach them in the Flashpoint builder before fielding.
          </p>
        )}
      </section>

      <section className="card" ref={testRef}>
        <div className="step-head">
          <h2>Plan and test</h2>
          <label className="inline">
            Synthetic {words.people}
            <input type="number" min={20} max={200} value={syntheticSize} onChange={(e) => setSyntheticSize(Math.max(20, Math.min(200, Number(e.target.value) || 150)))} />
          </label>
        </div>
        {error && <p className="error">{error}</p>}
        <ol className="steps">
          {steps.map((s, i) => {
            const r = results[s.id];
            const isNext = !r && i === nextIdx;
            const blocked = i > 1 && !conversationId;
            return (
              <li key={s.id} className={r ? "done" : isNext ? "next" : ""}>
                <div className="step-head">
                  <div>
                    <div className="step-title">
                      <strong>{s.title}</strong>
                      <span className={`pill pill-${s.safety.tone}`}>{s.safety.label}</span>
                      {s.optional && <span className="pill">Optional</span>}
                      <code className="tool">{s.tool}</code>
                    </div>
                    {r ? <p className="step-summary">{summarize(r.text)}</p> : <p className="step-help">{s.help}</p>}
                  </div>
                  <button className={isNext ? "" : "ghost"} disabled={!!busy || blocked || (s.id === "deck" && !scorecard)} onClick={() => run(s.id)}>
                    {busy === s.id ? "Working..." : r ? "Run again" : s.button}
                  </button>
                </div>
                {r && (
                  <details>
                    <summary>
                      Agent reply{r.mode === "live" ? `, ${r.costUsdc.toFixed(2)} USDC` : ""}
                    </summary>
                    <pre>{r.text}</pre>
                    <details>
                      <summary>Brief sent to Flashpoint</summary>
                      <pre className="brief">{r.brief}</pre>
                    </details>
                  </details>
                )}
                {s.id === "local" && localTaste && <LocalTasteView local={localTaste} words={words.local} />}
                {s.id === "results" && scorecard && (
                  <div ref={scoreRef}>
                    <ScorecardView scorecard={scorecard} concepts={concepts} words={words} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="card closing">
      <footer>
        Built on the <a href="https://docs.flashpoint.ai">Flashpoint MCP</a>. Demo mode uses made-up data and makes no calls. Live mode never confirms a quote, launches ads or
        recruits real people for you.
      </footer>
      </section>
    </main>
  );
}
