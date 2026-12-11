/* Built-in letter writer: tailored drafts with no AI key, used in demo mode or when AI isn't connected. */

import type { Tone } from "./ai-templates";

type Item = { creditor: string; account: string; type: string; balance: number; reason: string; round: number };
type Input = { template: string; tone: Tone; notes: string; recipient: string; client: { name: string; goal?: string }; items: Item[] };

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

const OPEN: Record<Tone, string> = {
  Professional: "To whom it may concern,",
  Firm: "To whom it may concern,",
  Warm: "Dear Sir or Madam,",
};

const CLOSE: Record<Tone, string> = {
  Professional: "Please send me the written results of your investigation and an updated copy of my credit report. Thank you for your prompt attention to this matter.",
  Firm: "I expect the written results of your investigation within the time required by law, along with an updated copy of my credit report. I am keeping copies of this letter and all related correspondence.",
  Warm: "Thank you for taking the time to look into this. I would appreciate the written results and an updated copy of my credit report when your review is complete.",
};

function itemLine(i: Item, n: number, detail: (i: Item) => string) {
  const bal = i.balance ? `, reported balance ${money(i.balance)}` : "";
  return `${n + 1}. ${i.creditor}, account ${i.account} (${i.type.toLowerCase()}${bal}). ${detail(i)}`;
}

/** Plain-text letter body from the salutation to the last paragraph before "Sincerely". */
export function composeLetter({ template, tone, notes, recipient, items }: Input): string {
  const n = items.length;
  const facts = notes.trim() ? `\n\nAdditional details: ${notes.trim().replace(/\s+/g, " ")}` : "";
  const list = (detail: (i: Item) => string) => items.map((i, k) => itemLine(i, k, detail)).join("\n");
  const firm = tone === "Firm";
  const p: string[] = [OPEN[tone]];

  switch (template) {
    case "inaccurate":
      p.push(`I am writing to dispute ${n} ${plural(n, "item")} on my credit file that ${n === 1 ? "is" : "are"} inaccurate or incomplete. Under the Fair Credit Reporting Act, 15 U.S.C. § 1681i, ${firm ? "you are required to" : "I am asking you to"} conduct a reasonable investigation and correct or delete any information that cannot be verified.`);
      p.push(list((i) => `This item is reported inaccurately: ${i.reason.replace(/\.$/, "")}.`) + facts);
      p.push(CLOSE[tone]);
      break;
    case "not-mine":
      p.push(`I am writing because ${n === 1 ? "an account" : "accounts"} on my credit file ${n === 1 ? "does" : "do"} not belong to me. I do not recognize ${n === 1 ? "it" : "them"} and have no record of opening ${n === 1 ? "it" : "them"}. Under 15 U.S.C. § 1681i, please investigate and delete any account that cannot be verified as mine.`);
      p.push(list(() => "I do not recognize this account.") + facts);
      p.push(CLOSE[tone]);
      break;
    case "inquiry":
      p.push(`My credit file shows ${n === 1 ? "a hard inquiry" : `${n} hard inquiries`} that I did not authorize. A creditor needs a permissible purpose under 15 U.S.C. § 1681b to access my report. Please remove any inquiry for which a permissible purpose cannot be verified.`);
      p.push(list(() => "I did not apply for credit with this company or authorize this inquiry.") + facts);
      p.push(firm ? "Please confirm in writing that these inquiries have been removed, and send me an updated copy of my credit report." : CLOSE[tone]);
      break;
    case "duplicate":
      p.push(`My credit file contains information that is duplicated or belongs to someone else. Reporting the same debt more than once overstates what I owe and is inaccurate. Under 15 U.S.C. § 1681i, please correct my file so each debt appears only once and only my information remains.`);
      p.push(list((i) => `This appears to be duplicate or mixed reporting: ${i.reason.replace(/\.$/, "")}.`) + facts);
      p.push(CLOSE[tone]);
      break;
    case "mov":
      p.push(`I previously disputed the ${plural(n, "item")} below, and your response stated ${n === 1 ? "it was" : "they were"} verified. Under 15 U.S.C. § 1681i(a)(7), I am requesting a description of the procedure used to verify ${n === 1 ? "it" : "each one"}, including the name, address and telephone number of anyone you contacted.`);
      p.push(list(() => "Previously disputed and reported as verified.") + facts);
      p.push(`If ${n === 1 ? "this item" : "these items"} cannot be properly verified, please delete ${n === 1 ? "it" : "them"} and send me an updated copy of my credit report.${firm ? " A response stating only that the item was “verified” does not describe your procedure." : ""}`);
      break;
    case "late-response":
      p.push(`More than 30 days have passed since you received my dispute of the ${plural(n, "item")} below, and I have not received the results of your investigation. Under 15 U.S.C. § 1681i(a)(5), information that cannot be verified within the required time must be deleted.`);
      p.push(list(() => "Disputed with no response within 30 days.") + facts);
      p.push(firm ? "Please delete these items immediately and send me written confirmation with an updated copy of my credit report. I am keeping records of all correspondence, including mailing receipts." : "Please delete these items and send me written confirmation along with an updated copy of my credit report.");
      break;
    case "goodwill":
      p.push(`I am writing to ask for a goodwill adjustment on my account with ${recipient}. I have valued this account, and the late ${plural(n, "payment")} listed below happened during a difficult period that is now behind me.`);
      p.push(list(() => "Late payment reported.") + facts);
      p.push(tone === "Firm"
        ? "My account has been in good standing since. I respectfully ask that you remove the late payment notation from my credit reports as a goodwill gesture."
        : "My account has been in good standing since, and I would be grateful if you would consider removing the late payment notation from my credit reports as a gesture of goodwill. Thank you for your time and consideration.");
      break;
    case "validation":
      p.push(`I am writing about the account below that ${recipient} is reporting or attempting to collect. Under the Fair Debt Collection Practices Act, 15 U.S.C. § 1692g, I request validation of this debt, including the amount owed, the name and address of the original creditor, and proof that you are authorized to collect it.`);
      p.push(list(() => "Please validate this debt.") + facts);
      p.push(firm
        ? "Until this debt is validated, please stop all collection activity, and do not report it to any credit bureau as valid. Reporting a debt you cannot validate may violate federal law."
        : "Until this debt is validated, please pause collection activity and do not report it to any credit bureau as valid.");
      break;
    default: // custom
      p.push(`I am writing about the following ${plural(Math.max(n, 1), "matter")} on my credit file.`);
      if (n) p.push(list((i) => i.reason.replace(/\.$/, "") + "."));
      p.push(notes.trim() || "[Describe what you are asking for and why.]");
      p.push(CLOSE[tone]);
  }
  p.push("I have enclosed a copy of my photo ID and proof of address.");
  return p.join("\n\n");
}

/** Stream a finished string into a setter so the built-in writer feels as live as the AI. */
export async function typeOut(text: string, set: (s: string) => void, ms = 900) {
  const steps = 40;
  for (let k = 1; k <= steps; k++) {
    set(text.slice(0, Math.round((text.length * k) / steps)));
    await new Promise((r) => setTimeout(r, ms / steps));
  }
}
