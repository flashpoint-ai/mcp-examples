import { SAMPLE_BRIEF, SAMPLE_CONCEPTS } from "@/data/concepts";
import { CRUNCHWELL_MOCK } from "./mock";
import type { Scenario } from "./scenario";

export const DEFAULT_SCENARIO: Scenario = {
  id: "pop-up-tour",
  label: "Brand pop-up tour (default)",
  tagline: "Plan pop-ups around what each market likes and how people feel, then pitch the concept that wins.",
  brief: SAMPLE_BRIEF,
  cities: "Denver, Houston, Phoenix, Minneapolis",
  concepts: SAMPLE_CONCEPTS,
  words: {
    concepts: "event concepts",
    people: "shoppers",
    conceptHint: "Use a concept board, render or sketch.",
    detailsPlaceholder: "Staffing, time per visitor, budget (for the agent)",
    local: {
      title: "Local taste, by market",
      summary: "How shoppers in each market feel about in-store events, and what would make them stop",
      lists: ["Music they'd want", "Vibe they'd stop for", "What makes them stop"],
      feelingAbout: "in-store events",
    },
    metrics: { wouldVisit: "Would stop by", purchaseIntent: "Would buy after visiting" },
    pitch: "Say this in the pitch",
  },
  prompts: {
    localQuestions: [
      "what music they'd want to hear at an in-store pop-up (pick up to 2 genres),",
      "what vibe they'd stop for (for example high energy, chill, hands-on, family friendly),",
      "what would make them stop (free product, a game, a local guest, a deal, nothing),",
      "how they feel about brands running events in stores, in their own words (open end), coded positive, neutral or negative,",
      "best day and time to catch them.",
    ],
    localGoal: "what they mean for an in-store pop-up concept",
    ratings:
      'rate appeal (1 to 5), would you stop by (5-point), purchase intent after visiting (5-point), new and different (1 to 5), one open-ended "how does this make you feel, and why?", and a pick-up-to-3 list of feeling words (for example fun, easy, generous, pushy, crowded, boring).',
    profile: "household (kids at home or not) and shopping-trip type",
    segments: "kids at home, city",
    adsPlan: "Meta Ads",
    adsGoal: 'which concept earns more clicks to an "RSVP for the pop-up" page, per dollar',
    deckFor: "a client pitch",
  },
  mock: CRUNCHWELL_MOCK,
};

export const SCENARIOS: Scenario[] = [DEFAULT_SCENARIO];

export function getScenario(id?: string | null): Scenario {
  return SCENARIOS.find((s) => s.id === id) ?? DEFAULT_SCENARIO;
}
