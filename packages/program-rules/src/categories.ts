export const eligibility: Record<
  string,
  { reference: string; conditions: string; subcategories: string[] }
> = {
  Tuition: {
    reference: "29.359(a)(1)",
    conditions:
      "Participating private school, higher education provider, online course or approved credential program.",
    subcategories: [
      "Private school",
      "Online course",
      "Higher education",
      "Credential training",
    ],
  },
  Tutoring: {
    reference: "29.359(a)(5)",
    conditions:
      "Private tutor or teaching service from a preapproved provider.",
    subcategories: ["Private tutoring", "Teaching service"],
  },
  Therapies: {
    reference: "29.359(a)(7)",
    conditions:
      "Educational therapy from an approved provider; costs must not be covered by public benefits or the child’s private insurance.",
    subcategories: ["Educational therapy"],
  },
  Materials: {
    reference: "29.359(a)(2)",
    conditions:
      "Textbooks, materials or uniforms required by the enrolled school, provider or course.",
    subcategories: [
      "Textbooks",
      "Instructional materials",
      "Required uniforms",
    ],
  },
  Transportation: {
    reference: "29.359(a)(6)",
    conditions:
      "Fee for service transportation to or from a preapproved provider or vendor.",
    subcategories: ["Qualifying transport"],
  },
  Technology: {
    reference: "29.359(a)(8)",
    conditions:
      "Required by an education service provider or vendor, or prescribed by a physician to facilitate education.",
    subcategories: ["Hardware", "Software", "Other devices"],
  },
  Other: {
    reference: "29.359(a)(3),(4),(9)",
    conditions:
      "Academic assessment, qualifying district classes, or private school breakfast or lunch during the school day.",
    subcategories: ["Academic assessment", "District class", "School meals"],
  },
};
