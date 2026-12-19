// Canned answers shaped like Flashpoint's agent replies, used when
// FLASHPOINT_MODE=mock. No wallet, no network, no spend.
// Every name and number here is made up.

import type { MockPack } from "./scenario";

type MockResult = { text: string; data?: Record<string, unknown>; conversationId?: string; surveyId?: string };

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const fakeId = (prefix: string) => `${prefix}_demo_${Math.random().toString(36).slice(2, 10)}`;

export async function mockCallTool(name: string, args: Record<string, unknown>, pack: MockPack = CRUNCHWELL_MOCK): Promise<MockResult> {
  await delay(Number(process.env.MOCK_DELAY_MS ?? 900));
  const brief = String(args.brief ?? args.research_objective ?? "");

  if (name === "demographics") {
    const loc = String(args.location ?? "the area");
    const d = pack.demographics[loc] ?? "Median age 35, 34% of households with kids under 18, median household income near the US median.";
    return { text: `${d} (${loc} metro, demo figures)` };
  }
  if (name === "panel" && brief.startsWith("Planning research")) return { text: pack.local };
  if (name === "panel") {
    const size = Number(args.size ?? args.num_respondents ?? 150);
    return {
      text: `Synthetic panel created (panel_id: syn_demo_01): ${size} personas matching the audience, about ${Math.round(size / 4)} per city, ${pack.panelNote}. Fit score vs target population: 0.86.\nRan ${size} personas through survey ${String(args.survey_id ?? "srv_demo")}. ${size} completes, tagged source=synthetic. No real people were contacted.`,
    };
  }
  if (name === "chat") return { conversationId: fakeId("irm"), text: pack.ads };
  if (name === "presentation") {
    return { text: `Deck ready: "${pack.deckTitle}" (4 slides, editable charts).\nDownload: https://example.com/demo-deck.pptx (demo link)\n\n(Demo deck.)` };
  }
  if (name !== "tool_survey") return { text: `(mock) ${name} called.` };

  const conversationId = (args.conversation_id as string) || fakeId("conv");
  const surveyId = (args.survey_id as string) || fakeId("srv");
  if (brief.startsWith("Brand:")) return { conversationId, surveyId, text: pack.design };
  if (brief.startsWith("Analyze the concept test")) return { conversationId, surveyId, text: pack.results };
  if (brief.startsWith("Before we pitch")) return { conversationId, surveyId, text: pack.real };
  return { conversationId, surveyId, text: "(mock) Done." };
}

const DEMO: Record<string, string> = {
  Denver: "Median age 35, 33% of households with kids under 18, fast-growing younger professional population.",
  Houston: "Median age 34, 31% of households with kids under 18, large share of adults 25 to 39.",
  Phoenix: "Median age 33, 37% of households with kids under 18, the youngest and most family-heavy of the four.",
  Minneapolis: "Median age 32, 30% of households with kids under 18, large student and young-adult population.",
};

const LOCAL_JSON = {
  source: "synthetic",
  cities: [
    {
      city: "Denver", n: 50,
      people: { medianAge: 35, householdsWithKids: 33, note: "Younger professionals, lots of recent movers." },
      music: [{ label: "Pop", pct: 34 }, { label: "Hip-hop / R&B", pct: 29 }, { label: "Country", pct: 18 }],
      vibe: [{ label: "Chill, hang-out", pct: 38 }, { label: "Hands-on, make something", pct: 31 }, { label: "High energy", pct: 19 }],
      draws: [{ label: "Free full-size product", pct: 48 }, { label: "A deal I can use today", pct: 27 }, { label: "A game or prize", pct: 15 }],
      sentiment: { positive: 61, neutral: 26, negative: 13 },
      feelings: ["fun", "welcome break", "pushy if they chase you"],
      quote: "If it's quick and I leave with something, I'm in. Don't make me fill out a form.",
    },
    {
      city: "Houston", n: 50,
      people: { medianAge: 34, householdsWithKids: 31, note: "Big 25 to 39 group, strong local music scene." },
      music: [{ label: "Hip-hop / R&B", pct: 52 }, { label: "Pop", pct: 21 }, { label: "Afrobeats", pct: 12 }],
      vibe: [{ label: "High energy", pct: 41 }, { label: "Chill, hang-out", pct: 30 }, { label: "Hands-on, make something", pct: 18 }],
      draws: [{ label: "A local DJ or guest", pct: 36 }, { label: "Free full-size product", pct: 34 }, { label: "A game or prize", pct: 18 }],
      sentiment: { positive: 67, neutral: 21, negative: 12 },
      feelings: ["fun", "hype", "worth a stop"],
      quote: "Put a local DJ on it and I'll stop. Generic store music, I keep walking.",
    },
    {
      city: "Phoenix", n: 50,
      people: { medianAge: 33, householdsWithKids: 37, note: "Youngest and most family-heavy market of the four." },
      music: [{ label: "Country", pct: 31 }, { label: "Hip-hop / R&B", pct: 28 }, { label: "Tejano / Latin", pct: 22 }],
      vibe: [{ label: "Family friendly", pct: 39 }, { label: "High energy", pct: 33 }, { label: "Chill, hang-out", pct: 16 }],
      draws: [{ label: "Something for the kids", pct: 41 }, { label: "Free full-size product", pct: 33 }, { label: "A deal I can use today", pct: 17 }],
      sentiment: { positive: 58, neutral: 25, negative: 17 },
      feelings: ["family time", "fun", "crowded"],
      quote: "Saturday with the kids, if there's something for them to do I'll actually stay.",
    },
    {
      city: "Minneapolis", n: 50,
      people: { medianAge: 32, householdsWithKids: 30, note: "Large student and young-adult population." },
      music: [{ label: "Indie / alternative", pct: 33 }, { label: "Pop", pct: 27 }, { label: "Hip-hop / R&B", pct: 24 }],
      vibe: [{ label: "Hands-on, make something", pct: 36 }, { label: "Chill, hang-out", pct: 32 }, { label: "High energy", pct: 20 }],
      draws: [{ label: "Free full-size product", pct: 51 }, { label: "Something I can post", pct: 22 }, { label: "A deal I can use today", pct: 18 }],
      sentiment: { positive: 52, neutral: 29, negative: 19 },
      feelings: ["free stuff", "fun", "salesy"],
      quote: "Honestly, free snacks. Make it look good enough to post and it sells itself.",
    },
  ],
  implications: [
    "A free full-size product is the top draw in 3 of 4 markets, which favors a take-home concept like the snack bar.",
    "Phoenix wants something for kids (41%): a family element could swing that stop.",
    "Houston responds to a local DJ or guest (36%): localize the music, not just the playlist.",
    "Minneapolis leans hands-on and shareable: a make-your-own station with a photo moment fits.",
    "Negative feelings are about being chased or sold to, in every market. Keep staff low-pressure.",
  ],
  caveats: ["Synthetic personas matched to each market's demographics. A fast planning read: confirm key calls with real locals before committing budget."],
};

const LOCAL = `Local taste pulse: 200 synthetic personas, 50 per market, matched to each market's demographics. No real people contacted.

People feel good about in-store brand events in all four markets (52% to 67% positive). The negatives are about being chased or sold to, not the events themselves.
- Houston is the warmest (67% positive) and wants high energy and a local DJ or guest.
- Phoenix is the most family-driven: 41% would stop for something for the kids.
- Denver and Minneapolis want a free full-size product first; Minneapolis also wants something hands-on and shareable.
- Music differs a lot by market: hip-hop/R&B leads in Houston, country in Phoenix, indie in Minneapolis, pop in Denver.

\`\`\`json
${JSON.stringify(LOCAL_JSON, null, 2)}
\`\`\``;

const DESIGN = `Draft concept test created (DRAFT, not published). 11 questions, about 5 minutes.

Screener
S1. How often do you buy salty snacks at a big-box store? (terminate if less than twice a month)
S2. Which city do you live in or near? (Denver / Houston / Phoenix / Minneapolis / Other: terminate)
S3. Age (21 to 44 only)

Concept blocks (one per concept, order randomized; picture shown at "wide" size)
Q1. How appealing is this event? (1 to 5)
Q2. If you saw this in your store, how likely are you to stop by? (5-point)
Q3. After visiting, how likely would you be to buy Crunchwell in the next 30 days? (5-point)
Q4. How new and different is this? (1 to 5)
Q5. How does this make you feel, and why? (open end)
Q5b. Pick up to 3 words for how it makes you feel (fun / easy / generous / pushy / crowded / boring / ...)

Head to head
Q6. Image comparison (MaxDiff, image_compare, 2 per set): which would you rather visit?
Q7. Image carousel: if only one came to your store, which should it be?

Profile
Q8. Kids under 18 at home? Q9. Usual trip type (stock-up / quick trip / with kids)

surveycheck: passed. Publish readiness: ready once each concept image is attached (3 of 3 attached).`;

const SCORECARD = {
  winner: {
    id: "A",
    name: "Build-Your-Own Crunch Bar",
    why: "Warmest reaction (66% positive, 13% negative), highest preference (64) and purchase intent (52%), and the only concept that leads with both quick-trip and stock-up shoppers.",
  },
  results: [
    {
      source: "synthetic",
      label: "Synthetic target shoppers",
      n: 150,
      concepts: [
        { id: "A", name: "Build-Your-Own Crunch Bar", appeal: 68, wouldVisit: 61, purchaseIntent: 52, uniqueness: 44, preference: 64, firstChoice: 45, sentiment: { positive: 66, neutral: 21, negative: 13 }, feelings: ["easy", "generous", "fun"] },
        { id: "B", name: "Crunch Arcade", appeal: 59, wouldVisit: 54, purchaseIntent: 38, uniqueness: 57, preference: 55, firstChoice: 33, sentiment: { positive: 54, neutral: 19, negative: 27 }, feelings: ["fun", "loud", "gimmicky"] },
        { id: "C", name: "Chef's Crunch Kitchen", appeal: 51, wouldVisit: 33, purchaseIntent: 41, uniqueness: 62, preference: 31, firstChoice: 22, sentiment: { positive: 47, neutral: 31, negative: 22 }, feelings: ["inspiring", "slow", "useful"] },
      ],
    },
  ],
  segments: [
    { segment: "No kids at home", n: 93, winnerId: "A", note: "Wins by 21 points: fast, and you leave with a full bag." },
    { segment: "Kids at home", n: 57, winnerId: "B", note: "Arcade edges the snack bar (49% vs 43% first choice). Kids pull parents in." },
    { segment: "Phoenix", n: 38, winnerId: "B", note: "Arcade leads here, matching Phoenix's pull toward high-energy events in the local taste read." },
    { segment: "Quick-trip shoppers", n: 64, winnerId: "A", note: "Chef demo drops to 18% would-visit: shows on the hour don't fit a 10-minute trip." },
  ],
  themes: [
    { conceptId: "A", theme: "Quick, and I leave with something", mentions: 47, tone: "positive", quote: "I can do it in a minute and I get a whole bag. Easy yes." },
    { conceptId: "A", theme: "Hygiene of self-serve bins", mentions: 19, tone: "negative", quote: "Lots of hands in the same bins. I'd want someone scooping." },
    { conceptId: "B", theme: "Fun for the kids", mentions: 33, tone: "positive", quote: "My kids would drag me over there, honestly." },
    { conceptId: "B", theme: "Prize feels like a gimmick", mentions: 21, tone: "negative", quote: "A code for a coupon isn't really a prize." },
    { conceptId: "C", theme: "Actually useful recipes", mentions: 28, tone: "positive", quote: "I'd keep the recipe card. That's the one I'd remember." },
    { conceptId: "C", theme: "I'm not waiting for a show", mentions: 36, tone: "negative", quote: "I'm not hanging around for 20 minutes in a store." },
  ],
  improvements: [
    "Staff-scooped bins instead of self-serve (fixes the top negative for A).",
    "Add a 60-second kids' mini game next to the snack bar to win back parents.",
    "Put one recipe card in every take-home bag, borrowing C's most-loved element.",
  ],
  pitchLine: "Before this meeting we ran all three concepts past a simulated panel of your target shoppers. The snack bar won on preference and purchase intent, here is how we made it stronger, and real shoppers in all four cities can confirm it within a day.",
  caveats: [
    "These are synthetic personas: a fast early read. Confirm with real shoppers (next step) before quoting numbers to the client.",
    "Kids-at-home split is 57 personas; treat that segment as directional.",
  ],
};

const RESULTS = `Concept test results: 150 synthetic completes (no real respondents yet).

How people feel: the snack bar gets the warmest reaction (66% positive, 13% negative: "easy", "generous"). The arcade is fun but splits people (27% negative: "loud", "gimmicky").
Winner: Concept A, Build-Your-Own Crunch Bar. Preference 64 vs 55 (Arcade) and 31 (Chef). Purchase intent 52% vs 38% and 41%.
- The Arcade wins with parents of kids at home (49% first choice), so it is a strong option for a family-focused leg.
- The Chef concept is the most "new and different" (62%) but the fewest would stop by (33%), because shows run on the hour.
- Top negative for A is self-serve hygiene (19 mentions). Easy fix: staff-scooped bins.

Caveat: synthetic results are directional. Confirm with real shoppers before sharing numbers with the client.

\`\`\`json
${JSON.stringify(SCORECARD, null, 2)}
\`\`\``;

const REAL = `Quote (nothing charged):
- Audience: 200 real US adults 21 to 44 who buy salty snacks at big-box stores twice a month or more, 50 each in Denver, Houston, Phoenix and Minneapolis.
- Provider: Prolific. Feasibility: high. Estimated field time: under 24 hours.
- Price: per completed response, shown before checkout, plus a 0.50 USDC tool fee.

Results will sit next to the synthetic run, so you can see where they agree before the pitch.

Reply "confirm" on this conversation to get a checkout link. Not confirmed.

(Demo quote.)`;

const ADS = `Market experiment plan (not launched, nothing spent).

Test: Concept A (Build-Your-Own Crunch Bar) vs Concept B (Crunch Arcade) on Meta Ads.
Variants: 2 per concept (image + headline), 4 ads total.
- A1 "Mix your own. Take home a bag." / A2 "Your snack, your way, this Saturday."
- B1 "Play. Win. Snack." / B2 "Beat the high score at your store."
Synthetic pre-test: A1 and B1 read clearest; A2 dropped (people missed the take-home bag).
Audience: adults 21 to 44 within 10 miles of the 4 stores, interest in snacks and family activities.
Goal: cost per click to an RSVP page, plus RSVP rate.
Suggested budget: about $400 total ($100 per city) over 5 days. You approve and pay in Meta; Flashpoint reads the results back.
How to read it: a gap of 20% or more in cost per RSVP is a clear winner; smaller means pitch both.

Reply "launch" to set it up. Not launched.

(Demo plan.)`;

// The default demo (Crunchwell pop-up tour). Add more scenarios in lib/scenarios.ts.
export const CRUNCHWELL_MOCK: MockPack = {
  demographics: DEMO,
  local: LOCAL,
  design: DESIGN,
  results: RESULTS,
  real: REAL,
  ads: ADS,
  deckTitle: "Spring pop-up concept test",
  panelNote: "38% with kids at home",
};

/** Prose followed by one ```json block, the shape the agent is asked to reply in. */
export const withJson = (text: string, data: unknown) => `${text}\n\n\`\`\`json\n${JSON.stringify(data, null, 2)}\n\`\`\``;
