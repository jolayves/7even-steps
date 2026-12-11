// AI letter templates. Shared by the Letters UI (labels) and the API route (instructions).
export type AiGroup = "bureau" | "creditor";
export type AiTemplate = {
  key: string;
  name: string;
  blurb: string;
  group: AiGroup;
  round?: number; // bureau letters that start a dispute clock when mailed
  instruction: string;
};

export const AI_TEMPLATES: AiTemplate[] = [
  {
    key: "inaccurate", name: "Inaccurate reporting", group: "bureau", round: 1,
    blurb: "Wrong balance, status, dates or payment history.",
    instruction: "Dispute each listed item as inaccurate or incomplete under FCRA § 611 (15 U.S.C. § 1681i). For each item, state specifically what appears wrong using only the facts provided, and request correction or deletion if it cannot be verified.",
  },
  {
    key: "not-mine", name: "Not my account", group: "bureau", round: 1,
    blurb: "Accounts the client doesn't recognize or never opened.",
    instruction: "The consumer states they do not recognize these accounts. Dispute them under FCRA § 611 and request deletion if they cannot be verified as belonging to the consumer. Do NOT allege identity theft unless the notes explicitly say so; if they do, also reference FCRA § 605B and mention the enclosed identity theft report.",
  },
  {
    key: "inquiry", name: "Unauthorized inquiry", group: "bureau", round: 1,
    blurb: "Hard inquiries the client didn't authorize.",
    instruction: "Dispute the listed hard inquiries as not authorized by the consumer and request removal unless the bureau can verify a permissible purpose under FCRA § 604.",
  },
  {
    key: "duplicate", name: "Duplicate or mixed file", group: "bureau", round: 1,
    blurb: "The same debt reported twice, or someone else's info.",
    instruction: "Dispute the listed items as duplicate reporting of the same debt and/or information that belongs to another person, and request that the file be corrected so each debt appears once and only the consumer's information remains.",
  },
  {
    key: "mov", name: "Method of verification", group: "bureau", round: 2,
    blurb: "Round 2: ask how a 'verified' item was checked.",
    instruction: "These items were previously disputed and the bureau responded that they were verified. Request the method of verification under FCRA § 611(a)(7), including the name, address and phone number of anyone contacted, and request deletion of anything that cannot be properly verified.",
  },
  {
    key: "late-response", name: "Missed 30-day window", group: "bureau", round: 3,
    blurb: "The bureau didn't answer within 30 days.",
    instruction: "These items were disputed more than 30 days ago without a response (or the response was incomplete). Point out the FCRA § 611(a)(1) investigation timeline and request that any information that was not verified in time be deleted, with written results and an updated report.",
  },
  {
    key: "goodwill", name: "Goodwill request", group: "creditor",
    blurb: "Ask a creditor to forgive a late payment.",
    instruction: "Write a warm, sincere, humble goodwill letter to the original creditor asking them to remove the late payment notation as a courtesy. Acknowledge responsibility, briefly explain the circumstances using only the notes provided, and highlight the positive history since. Do not cite laws or make demands.",
  },
  {
    key: "validation", name: "Debt validation", group: "creditor",
    blurb: "Ask a collector to prove the debt.",
    instruction: "Request validation of the debt from the collection agency under FDCPA § 809 (15 U.S.C. § 1692g): amount owed and how it was calculated, the original creditor's name, and proof of authority to collect. Ask them to pause collection and not report the debt as valid until it is validated. Do not admit that the debt is owed.",
  },
  {
    key: "custom", name: "Custom letter", group: "bureau",
    blurb: "Describe exactly what you need.",
    instruction: "Write the letter described in the consumer's notes, keeping it accurate, professional and appropriate for the recipient.",
  },
];

export const TONES = ["Professional", "Firm", "Warm"] as const;
export type Tone = (typeof TONES)[number];
