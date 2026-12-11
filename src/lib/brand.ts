/** One place to rebrand. Details come from Toni's 7even Steps intro letter. */
export const BRAND = {
  name: "7even Steps Credit Repair",
  short: "7even Steps",
  parent: "TTLBSeven, LLC",
  wordmark: "7EVEN STEPS",
  sub: "CREDIT REPAIR",
  founder: "Toni Bates",
  founderTitle: "Founder · 7even Steps Credit Repair",
  phone: "754-319-6060",
  phoneHref: "tel:+17543196060",
  email: "info@ttlbseven.com",
  tagline: "Seven steps to stronger credit.",
};

/** Founding offer, from Toni's intro letter. */
export const OFFER = {
  price: 99,
  minimumMonths: 3,
  foundingSpots: 5,
};
export const BUREAUS = {
  EQ: {
    name: "Equifax",
    address: ["Equifax Information Services LLC", "P.O. Box 740256", "Atlanta, GA 30374"],
  },
  EX: {
    name: "Experian",
    address: ["Experian", "P.O. Box 4500", "Allen, TX 75013"],
  },
  TU: {
    name: "TransUnion",
    address: ["TransUnion LLC Consumer Dispute Center", "P.O. Box 2000", "Chester, PA 19016"],
  },
} as const;

export type BureauKey = keyof typeof BUREAUS;
export const BUREAU_KEYS: BureauKey[] = ["EQ", "EX", "TU"];
