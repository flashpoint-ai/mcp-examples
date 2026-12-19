// Canned answers shaped like Flashpoint's agent replies, used when
// FLASHPOINT_MODE=mock. No wallet, no network, no spend.
// Every number here is made up.

import type { PollResult } from "./poll";

type MockResult = { text: string; data?: Record<string, unknown>; conversationId?: string; surveyId?: string };

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const fakeId = (prefix: string) => `${prefix}_demo_${Math.random().toString(36).slice(2, 10)}`;
const questionFrom = (brief: string) => brief.match(/"([^"]+)"/)?.[1] ?? "this";

export async function mockCallTool(name: string, args: Record<string, unknown>): Promise<MockResult> {
  await delay(Number(process.env.MOCK_DELAY_MS ?? 700));
  const brief = String(args.brief ?? args.research_objective ?? "");

  if (name === "panel") {
    const size = Number(args.size ?? args.num_respondents ?? 150);
    return {
      text: `Synthetic panel created (panel_id: syn_demo_01): ${size} personas matching the audience, spread by age, region and income to match the target population. Fit score: 0.86.\nRan ${size} personas through survey ${String(args.survey_id ?? "srv_demo")}. ${size} completes, tagged source=synthetic. No real people were contacted.`,
    };
  }
  if (name !== "tool_survey") return { text: `(mock) ${name} called.` };

  const conversationId = (args.conversation_id as string) || fakeId("conv");
  const surveyId = (args.survey_id as string) || fakeId("srv");
  const q = questionFrom(brief);
  if (brief.startsWith("Market vs Main Street")) {
    return {
      conversationId,
      surveyId,
      text: `Draft ready: "What do you expect?" (8 questions, about 2 minutes). No odds or forecasts are shown to respondents. Nothing has been sent.\n\n1. Screener for the audience\n2. Do you think this will happen? "${q}"\n3. Your own chance estimate (0 to 100)\n4. How sure are you?\n5. Why do you think that? (open end)\n6. Would you put $10 on it? (hypothetical)\n7. What would change your mind? (open end)\n8. Age band, region, closeness to the topic\n\nsurveycheck: passed. Publish readiness: ready (draft, not published).\nsurvey_id: ${surveyId}`,
    };
  }
  if (brief.startsWith("Analyze the Main Street survey")) return { conversationId, surveyId, text: results(q) };
  if (brief.startsWith("We want real people")) {
    return {
      conversationId,
      surveyId,
      text: `Quote for 300 real respondents matching the audience, same survey:\n\n- Panel: Dynata (best reach for a general US audience)\n- Feasibility: high. Full sample in about 2 days\n- Estimated cost: $1,050 (incentives plus panel fee)\n\nThis is a quote only. Nothing has been confirmed or charged.`,
    };
  }
  return { conversationId, surveyId, text: "(mock) Done." };
}

function pick(q: string): { poll: PollResult; summary: string } {
  if (/gas/i.test(q)) {
    return {
      summary: "Most drivers expect prices to stay high. They anchor on what they paid last month and on headlines about refinery outages, not on futures prices.",
      poll: {
        source: "synthetic",
        n: 150,
        yesPct: 62,
        avgChance: 57,
        confident: 41,
        segments: [
          { segment: "Drive 100+ miles a week", avgChance: 66, n: 48, note: "Feel every price change. Most bearish on relief." },
          { segment: "Midwest and South", avgChance: 54, n: 71, note: "Pay less at the pump today, so $3.50 feels further away." },
          { segment: "West Coast", avgChance: 78, n: 31, note: "Already pay well above $3.50, and read that as the national price." },
          { segment: "Under 35", avgChance: 49, n: 44, note: "Least sure. Many said they were guessing." },
        ],
        reasons: [
          { side: "yes", reason: "Prices only go up", pct: 38, quote: "I've never seen it go back down for long. Why would spring be different?" },
          { side: "yes", reason: "What I paid recently", pct: 27, quote: "I paid $3.89 last week. That's my answer." },
          { side: "no", reason: "Prices dip after winter", pct: 19, quote: "It usually gets cheaper before the summer jump." },
          { side: "no", reason: "More supply coming", pct: 9, quote: "They keep saying production is up, so it should ease." },
        ],
        wouldBet: { yes: 31, no: 18, neither: 51 },
        mindChangers: ["Seeing prices fall at my own station for a few weeks", "News of a big oil price drop", "An election or policy change on gas taxes"],
        caveats: [
          "Demo answer with made-up numbers. Live mode asks Flashpoint panels.",
          "People mix up their local price with the national average. That's part of the finding, not a flaw.",
          "Synthetic personas are an early read. Use the real-people step before you publish the gap.",
        ],
      },
    };
  }
  if (/office days|office/i.test(q)) {
    return {
      summary: "Office workers expect less return-to-office than the market does. Many work at places that announced mandates and then didn't enforce them.",
      poll: {
        source: "synthetic",
        n: 150,
        yesPct: 36,
        avgChance: 39,
        confident: 52,
        segments: [
          { segment: "Managers", avgChance: 51, n: 38, note: "Closer to the market. They hear the plans before they're announced." },
          { segment: "Individual contributors", avgChance: 34, n: 112, note: "Have watched mandates slip before." },
          { segment: "Tech and finance", avgChance: 45, n: 57, note: "Already at 3 days, so 4 feels close." },
          { segment: "Commute over 45 minutes", avgChance: 28, n: 40, note: "Most doubtful. Also the most likely to say they would quit." },
        ],
        reasons: [
          { side: "no", reason: "Mandates get announced, then ignored", pct: 41, quote: "We've had three office policies in two years. Nobody checks badges." },
          { side: "no", reason: "Hiring would get harder", pct: 22, quote: "The good people would leave. Leadership knows that." },
          { side: "yes", reason: "Big names are already doing it", pct: 24, quote: "Once a few giants go to five days, everyone follows." },
          { side: "yes", reason: "Layoffs give companies leverage", pct: 13, quote: "Nobody's going to push back when jobs are tight." },
        ],
        wouldBet: { yes: 19, no: 37, neither: 44 },
        mindChangers: ["My own company enforcing badge swipes", "Several more big companies announcing 5 days", "Seeing coworkers actually let go over it"],
        caveats: [
          "Demo answer with made-up numbers. Live mode asks Flashpoint panels.",
          "Synthetic personas are an early read. Use the real-people step before you publish the gap.",
        ],
      },
    };
  }
  if (/developers|coding/i.test(q)) {
    return {
      summary: "Developers are about where the market is overall, but the split is huge: people already using agents think it's a sure thing, everyone else doubts it.",
      poll: {
        source: "synthetic",
        n: 150,
        yesPct: 49,
        avgChance: 50,
        confident: 47,
        segments: [
          { segment: "Already use an agent daily", avgChance: 78, n: 46, note: "See it as obvious. \"Everyone on my team already does.\"" },
          { segment: "Tried one, stopped", avgChance: 33, n: 39, note: "Hit quality or security limits and went back." },
          { segment: "Regulated industries", avgChance: 29, n: 27, note: "Expect policy to slow it down at work." },
          { segment: "Startups under 50 people", avgChance: 69, n: 38, note: "No approval process in the way." },
        ],
        reasons: [
          { side: "yes", reason: "My team already does", pct: 34, quote: "Half my team runs an agent on every ticket. A year is a long time." },
          { side: "yes", reason: "Tools are getting better fast", pct: 21, quote: "What I tried in spring is not what I use now." },
          { side: "no", reason: "Company policy and security", pct: 26, quote: "Legal still hasn't approved anything that touches our repos." },
          { side: "no", reason: "Quality isn't there for real work", pct: 19, quote: "Great for demos. I still rewrite most of it." },
        ],
        wouldBet: { yes: 34, no: 23, neither: 43 },
        mindChangers: ["My company approving an agent for production code", "A big security incident caused by an agent", "Seeing it work on our own codebase"],
        caveats: [
          "Demo answer with made-up numbers. Live mode asks Flashpoint panels.",
          "An average near the market hides a split. Read the groups, not just the gap.",
          "Synthetic personas are an early read. Use the real-people step before you publish the gap.",
        ],
      },
    };
  }
  return {
    summary: "People are split, and most say they're partly guessing. The reasons on each side are below.",
    poll: {
      source: "synthetic",
      n: 150,
      yesPct: 48,
      avgChance: 52,
      confident: 35,
      segments: [
        { segment: "Follow the topic closely", avgChance: 61, n: 42, note: "More sure either way." },
        { segment: "Don't follow it", avgChance: 47, n: 108, note: "Mostly guessing." },
      ],
      reasons: [
        { side: "yes", reason: "It's been heading that way", pct: 33, quote: "Everything I've read points that way." },
        { side: "no", reason: "These things usually get delayed", pct: 29, quote: "Big changes always take longer than people say." },
      ],
      wouldBet: { yes: 24, no: 21, neither: 55 },
      mindChangers: ["A clear news event either way"],
      caveats: ["Demo answer with made-up numbers for a market the demo has no script for. Live mode asks Flashpoint panels."],
    },
  };
}

function results(q: string): string {
  const { poll, summary } = pick(q);
  return `What Main Street expects (${poll.n} synthetic respondents).\n\n${summary}\n\n\`\`\`json\n${JSON.stringify(poll, null, 2)}\n\`\`\``;
}
