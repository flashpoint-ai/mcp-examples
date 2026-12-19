// A scenario is one way to use Concept Check: who is deciding, what they test,
// the words the app uses, and the demo answers. The default is the Crunchwell
// pop-up tour. Each entry in lib/scenarios.ts adds one more, and the app switches
// between them with ?scenario=<name>. Every brand, person and number is made up.

import type { Concept } from "@/data/concepts";
import type { StudyStep } from "./study";

/** Canned agent replies for demo mode. */
export type MockPack = {
  /** Demographics line per city. */
  demographics: Record<string, string>;
  /** Local taste reply, ending in the local JSON block. */
  local: string;
  /** Draft survey reply. */
  design: string;
  /** Results reply, ending in the scorecard JSON block. */
  results: string;
  /** Real-respondent quote. */
  real: string;
  /** Ad or post test plan. */
  ads: string;
  deckTitle: string;
  /** One phrase about the synthetic panel's mix, e.g. "38% with kids at home". */
  panelNote: string;
};

export type Scenario = {
  id: string;
  /** Dropdown label. */
  label: string;
  /** Path of the interactive mock app for this scenario, if it has one. */
  interactive?: string;
  /** Line under the app title. */
  tagline: string;
  brief: { brand: string; objective: string; audience: string; budgetNote: string };
  cities: string;
  concepts: Concept[];
  words: {
    /** Plural noun for what is tested, e.g. "event concepts". */
    concepts: string;
    /** Who answers, plural, e.g. "shoppers". */
    people: string;
    conceptHint: string;
    detailsPlaceholder: string;
    local: {
      title: string;
      summary: string;
      /** Labels for the three lists in the local JSON (music, vibe, draws). */
      lists: [string, string, string];
      /** What people are asked to feel about in the local pulse. */
      feelingAbout: string;
    };
    metrics: { wouldVisit: string; purchaseIntent: string };
    /** Heading over the pitch line. */
    pitch: string;
  };
  /** Text that goes into the briefs sent to Flashpoint in live mode. */
  prompts: {
    /** The local pulse questions. Put them in this order: music, vibe, draws, feelings, timing. */
    localQuestions: string[];
    localGoal: string;
    /** The rating block for each concept in the test. */
    ratings: string;
    profile: string;
    segments: string;
    adsPlan: string;
    adsGoal: string;
    deckFor: string;
  };
  /** Step titles and help text that differ from the default. */
  steps?: Partial<Record<StudyStep, { title?: string; help?: string; button?: string }>>;
  mock: MockPack;
};
