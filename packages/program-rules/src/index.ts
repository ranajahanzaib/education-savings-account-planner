export const statute = "https://tcss.legis.texas.gov/docs/ED/htm/ED.29.htm";
export const sources = {
  statute,
  families: "https://educationfreedom.texas.gov/families/",
  funding:
    "https://educationfreedom.texas.gov/newsupdates/funding-timelines-and-installments/",
  future:
    "https://educationfreedom.texas.gov/newsupdates/2027-28-funding-will-be-decided-by-the-legislature/",
};
export const packs = ["2026-27", "2027-28"].map((year) => ({
  state: "TX",
  year,
  version: "tx-1",
  verified: "2026-12-19",
  rules: [
    {
      id: "TX-359-8",
      description:
        "Technology is limited to 10% of annual transfers and must be required or prescribed for education.",
      reference: "Texas Education Code §29.359(a)(8)",
      source: statute,
      status: "verified",
      year,
      effective: "2025-09-01",
      profiles: ["standard", "iep", "home"],
    },
    {
      id: "TX-359",
      description:
        "Expenses require an eligible purpose and preapproved provider or vendor. Therapy must not be covered by applicable insurance or public benefits.",
      reference: "Texas Education Code §29.359(a)",
      source: statute,
      status: "verified",
      year,
      effective: "2025-09-01",
      profiles: ["standard", "iep", "home"],
    },
    {
      id: "TX-359-b",
      description:
        "Payments to a person related within the third degree by blood or marriage are prohibited.",
      reference: "Texas Education Code §29.359(b)",
      source: statute,
      status: "verified",
      year,
      effective: "2025-09-01",
      profiles: ["standard", "iep", "home"],
    },
  ],
}));
