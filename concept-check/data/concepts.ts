// Made-up concepts for a made-up snack brand. Nothing here is a real client,
// retailer or campaign. Swap in your own concepts and images.

export type Concept = {
  id: string;
  name: string;
  oneLiner: string;
  details: string;
  /** Path under /public, or a full URL. */
  image: string;
};

export const SAMPLE_BRIEF = {
  brand: "Crunchwell (a made-up snack brand)",
  objective:
    "Pick one in-store pop-up concept for a 4-city spring tour that drives trial and purchase in the next 30 days.",
  audience: "US adults 21 to 44 who buy salty snacks at big-box stores at least twice a month, in Denver, Houston, Phoenix and Minneapolis",
  budgetNote: "Budget per stop is about the same for all three concepts.",
};

export const SAMPLE_CONCEPTS: Concept[] = [
  {
    id: "A",
    name: "Build-Your-Own Crunch Bar",
    oneLiner: "Mix your own snack cup from 8 flavors and toppings, then take home a full-size bag.",
    details: "Self-serve station, 2 staff, about 90 seconds per visitor. Coupon printed on the cup.",
    image: "/concepts/concept-a.svg",
  },
  {
    id: "B",
    name: "Crunch Arcade",
    oneLiner: "Three retro mini games. Every play wins a prize code; top scores win a year of snacks.",
    details: "2 arcade cabinets and a leaderboard screen, 3 staff, about 3 minutes per visitor. Prize code redeems in the aisle.",
    image: "/concepts/concept-b.svg",
  },
  {
    id: "C",
    name: "Chef's Crunch Kitchen",
    oneLiner: "A local chef turns Crunchwell into 3 quick recipes, with tastings and recipe cards.",
    details: "Demo counter with 20-minute shows on the hour, 2 staff plus a chef. Recipe card doubles as a coupon.",
    image: "/concepts/concept-c.svg",
  },
];
