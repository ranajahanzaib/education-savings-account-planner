import { eligibility } from "./categories";
import { packSchema } from "./schema";
export const statute = "https://tcss.legis.texas.gov/docs/ED/htm/ED.29.htm";
export const sources = {
  statute,
  families: "https://educationfreedom.texas.gov/families/",
  funding:
    "https://educationfreedom.texas.gov/newsupdates/funding-timelines-and-installments/",
  future:
    "https://educationfreedom.texas.gov/newsupdates/2027-28-funding-will-be-decided-by-the-legislature/",
  special:
    "https://educationfreedom.texas.gov/newsupdates/special-education-funding/",
};
const verified = "2026-12-19";
export const packs = ["2026-27", "2027-28"].map((year) =>
  packSchema.parse({
    state: "TX",
    program: "TEFA",
    year,
    version: "tx-2",
    published: null,
    effectiveFrom: "2025-09-01",
    effectiveTo: null,
    verified,
    categories: eligibility,
    awards: {
      standard: year === "2026-27" ? 1047400 : 1067300,
      home: 200000,
      iepMaximum: 3000000,
    },
    technology: { numerator: 1, denominator: 10, basis: "annual transfers" },
    application:
      year === "2027-28"
        ? {
            opens: "2026-12-08",
            closes: "2027-03-04",
            source: sources.families,
          }
        : null,
    installments:
      year === "2026-27"
        ? [
            { month: 7, share: 25 },
            { month: 10, share: 25 },
            { month: 2, share: 50 },
          ]
        : [],
    scheduleStatus: year === "2026-27" ? "verified" : "manual",
    carryover:
      "Remaining funds can carry forward while participation continues, subject to account closure rules.",
    related:
      "Payments to persons related within the third degree by blood or marriage are prohibited.",
    recertification: [
      "Confirm continuing participation",
      "Review current award",
      "Confirm educational setting",
      "Review current-year program requirements",
    ],
    sources: Object.values(sources),
    rules: [
      [
        "TX-359-8",
        "Technology is limited to 10% of annual transfers and must be required or prescribed for education.",
        "Texas Education Code §29.359(a)(8)",
      ],
      [
        "TX-359",
        "Expenses require an eligible purpose and preapproved provider or vendor. Therapy costs must not be covered by applicable insurance or public benefits.",
        "Texas Education Code §29.359(a)",
      ],
      [
        "TX-359-b",
        "Payments to persons related within the third degree by blood or marriage are prohibited.",
        "Texas Education Code §29.359(b)",
      ],
    ].map(([id, description, reference]) => ({
      id,
      description,
      reference,
      source: statute,
      status: "verified",
      year,
      jurisdiction: "TX",
      effective: "2025-09-01",
      verified,
      profiles: ["standard", "iep", "home"],
    })),
  }),
);
