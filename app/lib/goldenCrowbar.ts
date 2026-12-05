import nomineeCopy2026 from "../../docs/golden-crowbar-2026-nominees.md?raw";

export interface GoldenCrowbarWinner {
  name: string;
  result: 1 | 2;
  /** Narrative summary (used when work is described in prose, e.g. 2026). */
  description?: string;
  /** Structured route list (used for 2025). */
  routes?: string[];
  /** Structured retrofit & maintenance list (used for 2025). */
  repairs?: string[];
}

export interface GoldenCrowbarAward {
  year: number;
  subtitle: string;
  winners: GoldenCrowbarWinner[];
  nominees: string[];
}

const [, ...nomineeSections2026] = nomineeCopy2026.split(/^## /m);
const NOMINEES_2026 = nomineeSections2026.map((section) => {
  const [name, ...description] = section.trim().split("\n");
  return { name: name.trim(), description: description.join("\n").trim() };
});

const DESCRIPTION_2026_BY_NAME = new Map(
  NOMINEES_2026.map((nominee) => [nominee.name, nominee.description] as const),
);

function require2026Description(name: string): string {
  const description = DESCRIPTION_2026_BY_NAME.get(name);
  if (!description) {
    throw new Error(`Missing 2026 Golden Crowbar description for ${name}`);
  }
  return description;
}

const WINNERS_2026: GoldenCrowbarWinner[] = [
  {
    name: "Rhys Beaudry & Joel Freund",
    result: 1,
    description: require2026Description("Rhys Beaudry & Joel Freund"),
  },
  {
    name: "Chris Perry",
    result: 2,
    description: require2026Description("Chris Perry"),
  },
];

const WINNER_NAMES_2026 = new Set(WINNERS_2026.map((winner) => winner.name));

export const AWARD_2026: GoldenCrowbarAward = {
  year: 2026,
  subtitle: `${NOMINEES_2026.length} nominees`,
  winners: WINNERS_2026,
  nominees: [
    ...WINNERS_2026.map((winner) => winner.name),
    ...NOMINEES_2026.map((nominee) => nominee.name).filter((name) => !WINNER_NAMES_2026.has(name)),
  ],
};

const WINNERS_2025: GoldenCrowbarWinner[] = [
  {
    name: "Matt Laird & Andrew Slootweg",
    result: 1,
    routes: [
      "Matt Laird & Andrew Slootweg: [Bastion – 5.10c](https://app.tabvar.org/topos/127#route-3685), 10 pitch bolted route on Lookout Tower, Castle Mountain",
      "Matt Laird: [Creature from the Black Lagoon – 5.11a](https://app.tabvar.org/topos/199#route-3670), 4 pitch bolted route on Mount McGillivray",
      "Matt Laird: [Macaroon – 5.10d](https://app.tabvar.org/topos/98#route-3780), 3 pitch route on Armadillo Buttress in Grotto Canyon",
    ],
    repairs: [
      "Retrofit of 6 routes at [Echo Canyon](https://app.tabvar.org/topos/100)",
    ],
  },
  {
    name: "Dan Padeanu",
    result: 2,
    routes: [
      "[Birdwatcher's Crag](https://app.tabvar.org/topos/180) – 11 new routes, 5.7 to 5.12a",
    ],
    repairs: [],
  },
];

const OTHER_NOMINEES_2025 = [
  "Grant Parkin",
  "Steve Fedyna",
  "Marcus Norman",
  "Chris Perry",
  "Ross Suchy",
  "Andy Genereux",
  "Adam Matias",
  "Brendan Clark",
  "Mirko Arcais & Michele Hueber",
  "Ben Firth",
];

export const AWARD_2025: GoldenCrowbarAward = {
  year: 2025,
  subtitle: `${WINNERS_2025.length + OTHER_NOMINEES_2025.length} nominees`,
  winners: WINNERS_2025,
  nominees: [...WINNERS_2025.map((winner) => winner.name), ...OTHER_NOMINEES_2025],
};

export const GOLDEN_CROWBAR_AWARDS: GoldenCrowbarAward[] = [AWARD_2026, AWARD_2025];
