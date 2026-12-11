/* The client education library: short, plain-English lessons shown on the public site (/learn),
   recommended inside each client's portal, and shareable from the CRM.
   Careful wording on purpose: general education, never legal advice, never a promised result (CROA). */
import type { Client } from "./store";

export type Topic = "basics" | "rights" | "building" | "goals" | "protect";
export const TOPICS: { key: Topic; title: string; blurb: string }[] = [
  { key: "basics", title: "Credit basics", blurb: "What a score is made of and how to read your report." },
  { key: "rights", title: "Your rights", blurb: "The laws that let you dispute errors and push back on collectors." },
  { key: "building", title: "Building credit", blurb: "The habits that raise scores and keep them there." },
  { key: "goals", title: "Life goals", blurb: "Getting ready for a home, a car or an apartment." },
  { key: "protect", title: "Protect yourself", blurb: "Identity theft, freezes and spotting scams." },
];

export type Lesson = {
  slug: string;
  topic: Topic;
  title: string;
  mins: number;
  summary: string;
  sections: { h: string; p: string[] }[];
  takeaways: string[];
  quiz: { q: string; options: string[]; answer: number; why: string };
};

export const LESSONS: Lesson[] = [
  {
    slug: "how-credit-scores-work", topic: "basics", mins: 4,
    title: "How credit scores actually work",
    summary: "The five things that make up your score, and which ones move it the most.",
    sections: [
      { h: "One number, five ingredients", p: [
        "Most lenders use a FICO score, which runs from 300 to 850. It's built from five parts of your credit report: payment history (about 35%), amounts owed (30%), length of credit history (15%), new credit (10%) and credit mix (10%).",
        "VantageScore, the score many free apps show, uses the same information with slightly different weights. Your numbers can differ between apps and bureaus, and that's normal.",
      ] },
      { h: "What moves it fastest", p: [
        "Payment history and amounts owed are about two-thirds of the score. A single 30-day late payment can drop a good score sharply, and high card balances pull it down every month they're reported.",
        "The good news: balances are recalculated every month, so paying cards down is one of the quickest ways to see a change.",
      ] },
      { h: "Three bureaus, three reports", p: [
        "Equifax, Experian and TransUnion each keep their own report on you. Not every lender reports to all three, so an error can show up on one and not the others. That's why every report gets reviewed separately.",
      ] },
    ],
    takeaways: ["Pay every bill on time: it's the biggest factor.", "Keep card balances low relative to limits.", "Each bureau's report can be different."],
    quiz: { q: "Which factor counts the most in a FICO score?", options: ["Credit mix", "Payment history", "New credit"], answer: 1, why: "Payment history is about 35% of a FICO score, the largest single factor." },
  },
  {
    slug: "read-your-credit-report", topic: "basics", mins: 4,
    title: "How to read your credit report",
    summary: "Get all three reports for free and know what to look for, line by line.",
    sections: [
      { h: "Get your reports free", p: [
        "You can get free reports from all three bureaus every week at AnnualCreditReport.com, the official site. Checking your own report never hurts your score.",
      ] },
      { h: "What's on it", p: [
        "Personal information (names, addresses, employers), accounts (called tradelines), public records, collections and inquiries. Each account shows the creditor, the dates it was opened and last active, the balance, the limit and a month-by-month payment history.",
      ] },
      { h: "Red flags to look for", p: [
        "Accounts you don't recognize. Late payments you know were on time. Balances that don't match your statements. The same debt listed twice. A date of first delinquency that's wrong, which can keep a negative item on your report longer than allowed. Old addresses or name misspellings you never used.",
        "Write down anything that looks off. Those notes are the starting point for disputes.",
      ] },
    ],
    takeaways: ["AnnualCreditReport.com is the official free source.", "Checking your own report is a soft pull and never affects your score.", "Compare all three reports: errors are often on just one."],
    quiz: { q: "Does checking your own credit report lower your score?", options: ["Yes, a little each time", "No, never", "Only if you check weekly"], answer: 1, why: "Checking your own report is a soft inquiry. Soft inquiries don't affect scores." },
  },
  {
    slug: "your-right-to-dispute", topic: "rights", mins: 5,
    title: "Your right to dispute errors (FCRA)",
    summary: "What the Fair Credit Reporting Act gives you, and how a dispute really works.",
    sections: [
      { h: "The law on your side", p: [
        "The Fair Credit Reporting Act (FCRA) says information on your report must be accurate, complete and verifiable. If you dispute something, the bureau generally has 30 days to investigate (45 in some cases) and must tell you the result within 5 business days of finishing.",
        "If the information can't be verified, it has to be corrected or deleted.",
      ] },
      { h: "What a good dispute looks like", p: [
        "Specific beats vague. A good dispute names the account, says exactly what's wrong (the date, the balance, the status) and includes proof when you have it, like a bank statement or payment confirmation. Sending by certified mail gives you proof of the date it arrived.",
      ] },
      { h: "You can do this yourself", p: [
        "Disputing with the bureaus is free, and you can always do it on your own. A credit repair company organizes the process, writes the letters, tracks every deadline and follows up round after round.",
      ] },
    ],
    takeaways: ["Inaccurate or unverifiable information must be fixed or removed.", "Bureaus generally have 30 days to investigate.", "Be specific, include proof, and keep copies."],
    quiz: { q: "How long does a bureau generally have to investigate a dispute?", options: ["7 days", "30 days", "6 months"], answer: 1, why: "Under the FCRA, bureaus generally have 30 days, extended to 45 in some situations." },
  },
  {
    slug: "how-long-negative-items-last", topic: "basics", mins: 3,
    title: "How long negative items stay on your report",
    summary: "Most negative items have an expiration date. Here's when they fall off.",
    sections: [
      { h: "The timelines", p: [
        "Late payments, collections and charge-offs: up to 7 years from the date of first delinquency. Chapter 7 bankruptcy: up to 10 years. Chapter 13 bankruptcy: usually 7 years. Hard inquiries: 2 years, and FICO only counts the last 12 months.",
        "Paying a collection doesn't restart the 7-year clock. The date that matters is when you first fell behind.",
      ] },
      { h: "Medical debt", p: [
        "The three bureaus no longer report paid medical collections or medical collections under $500, and new medical collections don't appear until they're a year old. If you see one that shouldn't be there, it can be disputed.",
      ] },
      { h: "Old doesn't mean harmless, but it fades", p: [
        "The older a negative item is, the less it weighs on your score. Recent on-time payments steadily outweigh old mistakes.",
      ] },
    ],
    takeaways: ["Most negatives last up to 7 years from first delinquency.", "Paying an old debt doesn't reset the clock.", "Older items hurt less than recent ones."],
    quiz: { q: "Does paying a collection restart its 7-year reporting clock?", options: ["Yes", "No"], answer: 1, why: "The 7-year period runs from the original date of delinquency, not the payment date." },
  },
  {
    slug: "collections-and-debt-validation", topic: "rights", mins: 5,
    title: "Collections and debt validation (FDCPA)",
    summary: "How to make a collector prove a debt, and what they can't do to you.",
    sections: [
      { h: "Ask them to prove it", p: [
        "Under the Fair Debt Collection Practices Act (FDCPA), a collector has to send you a validation notice that says who they are, how much they say you owe and who the original creditor was. If you dispute the debt in writing within 30 days of getting that notice, they must stop collecting until they verify it.",
        "Collectors often buy old debts in bulk with incomplete records. Asking for validation is how you find out whether they can back it up.",
      ] },
      { h: "What collectors can't do", p: [
        "They can't threaten you, lie about what you owe, call at unusual times (generally before 8 a.m. or after 9 p.m.), or tell your family or employer about the debt. You can ask them in writing to stop contacting you.",
      ] },
      { h: "Before you pay", p: [
        "Paying a collection can help with some lenders, but it doesn't erase the account from your report on its own. If you plan to pay, get any agreement in writing first. Talk with Toni before you pay an old debt so it fits your plan.",
      ] },
    ],
    takeaways: ["Dispute in writing within 30 days to make them validate the debt.", "Collectors must follow strict rules about contact.", "Get any payment agreement in writing before paying."],
    quiz: { q: "What happens if you dispute a debt in writing within 30 days of the validation notice?", options: ["Nothing changes", "The collector must pause collection until it verifies the debt", "The debt is automatically deleted"], answer: 1, why: "The FDCPA requires the collector to stop collecting until it provides verification." },
  },
  {
    slug: "credit-utilization", topic: "building", mins: 3,
    title: "Credit utilization: the fastest win",
    summary: "Why card balances matter so much and the simple math to lower them.",
    sections: [
      { h: "What utilization is", p: [
        "Utilization is your card balances divided by your card limits. $300 on a $1,000 limit is 30%. Scores look at it overall and card by card.",
      ] },
      { h: "The targets", p: [
        "Under 30% is good. Under 10% is where scores are usually strongest. Zero on every card can score slightly lower than a small balance on one card.",
        "Most cards report your statement balance, not what you owe on the due date. Paying before the statement closes lowers the number that gets reported.",
      ] },
      { h: "Ways to bring it down", p: [
        "Pay down the cards with the highest utilization first. Make two smaller payments a month. Ask for a credit limit increase on a card in good standing (ask whether it needs a hard pull). Keep old cards open: closing one shrinks your total limit.",
      ] },
    ],
    takeaways: ["Aim for under 30% overall, ideally under 10%.", "Pay before the statement date to lower what's reported.", "Don't close old cards you don't use."],
    quiz: { q: "You have a $2,000 total limit. What balance keeps you under 10% utilization?", options: ["Under $200", "Under $600", "Under $1,000"], answer: 0, why: "10% of $2,000 is $200." },
  },
  {
    slug: "build-credit-from-scratch", topic: "building", mins: 4,
    title: "Building positive credit",
    summary: "Secured cards, credit-builder loans and authorized-user accounts, explained.",
    sections: [
      { h: "Why positive accounts matter", p: [
        "Removing errors is half the job. The other half is adding a steady record of on-time payments, which is what scores reward most.",
      ] },
      { h: "Three good tools", p: [
        "Secured credit card: you put down a deposit that becomes your limit. Use it for one small bill and pay it in full each month. Credit-builder loan: the lender holds the loan in savings while you make payments, then releases the money at the end. Authorized user: someone with a long, clean card history adds you to their account.",
        "Make sure any product reports to all three bureaus before you sign up.",
      ] },
      { h: "Set it and forget it", p: [
        "Turn on autopay for at least the minimum payment on every account. One missed payment can undo months of progress.",
      ] },
    ],
    takeaways: ["Add positive accounts while negatives are being disputed.", "Choose products that report to all three bureaus.", "Autopay protects your payment history."],
    quiz: { q: "What's the most important thing to do with a new secured card?", options: ["Max it out to show you use it", "Pay on time every month and keep the balance low", "Open several at once"], answer: 1, why: "On-time payments and low utilization are what build a score." },
  },
  {
    slug: "hard-inquiries", topic: "building", mins: 3,
    title: "Hard inquiries and rate shopping",
    summary: "When applying for credit costs points, and how to shop without the damage.",
    sections: [
      { h: "Hard vs. soft", p: [
        "A hard inquiry happens when you apply for credit and the lender pulls your report. It can cost a few points and stays for 2 years, but FICO only counts it for 12 months. Soft inquiries, like checking your own report or pre-approval offers, don't affect your score.",
      ] },
      { h: "Rate shopping is protected", p: [
        "Multiple mortgage, auto or student-loan inquiries within a short window (14 to 45 days depending on the score model) count as one. Shop for the best rate in a tight window.",
      ] },
      { h: "Inquiries you didn't authorize", p: [
        "A hard inquiry from a lender you never applied with can be disputed. It may also be a sign of identity theft, so check the rest of your report too.",
      ] },
    ],
    takeaways: ["Only apply for credit you really need while rebuilding.", "Shop for loans within a 14-day window.", "Unauthorized inquiries can be disputed."],
    quiz: { q: "How long does FICO count a hard inquiry in your score?", options: ["12 months", "5 years", "Forever"], answer: 0, why: "Inquiries stay on the report for 2 years, but FICO scores only count the last 12 months." },
  },
  {
    slug: "late-payments-and-goodwill", topic: "rights", mins: 3,
    title: "Late payments and goodwill letters",
    summary: "Disputing late payments that are wrong, and asking nicely about ones that aren't.",
    sections: [
      { h: "If it's wrong, dispute it", p: [
        "A late payment reported for a month you paid on time, the wrong number of days late, or a late reported during an approved forbearance can be disputed with the bureau and the creditor.",
      ] },
      { h: "If it's right, ask for goodwill", p: [
        "A goodwill letter asks the original creditor to remove an accurate late payment as a courtesy. It works best when the late was a one-time mistake, there was a real reason (illness, job loss, a billing mix-up), and the account has been in good standing since. Creditors don't have to agree, but some do.",
      ] },
      { h: "Stop the next one", p: [
        "Lates are usually reported once you're 30 days past due. If you're going to miss a due date, pay before day 30 and call the creditor. A payment a few days late often never reaches your report.",
      ] },
    ],
    takeaways: ["Inaccurate lates can be disputed.", "Goodwill letters ask for removal of accurate lates as a courtesy.", "Lates generally hit your report at 30 days past due."],
    quiz: { q: "When is a late payment usually reported to the bureaus?", options: ["1 day late", "30 days late", "1 year late"], answer: 1, why: "Creditors generally report a late payment once it's 30 days past due." },
  },
  {
    slug: "getting-mortgage-ready", topic: "goals", mins: 5,
    title: "Getting mortgage-ready",
    summary: "What mortgage lenders look at, and a timeline to get there.",
    sections: [
      { h: "What lenders look at", p: [
        "Your middle score of the three bureaus, your payment history over the last 12 to 24 months, your debt-to-income ratio, and your down payment. FHA loans allow 3.5% down with a score of 580 or higher. Requirements for other loan types vary by lender, so talk with a loan officer early.",
      ] },
      { h: "A 6-month game plan", p: [
        "Months 1–3: dispute errors and bring card utilization under 30%, then under 10%. Months 3–6: keep every payment on time, avoid new credit, and save for the down payment and closing costs. Get pre-approved only when you're ready, and shop lenders within a 14-day window.",
      ] },
      { h: "Don't rock the boat", p: [
        "Between pre-approval and closing, don't open new cards, finance furniture, change jobs or move large sums without a paper trail. Lenders often re-check credit right before closing.",
      ] },
    ],
    takeaways: ["Lenders use your middle score of the three.", "Utilization and recent payment history matter most in the months before applying.", "No new credit between pre-approval and closing."],
    quiz: { q: "Which score do most mortgage lenders use when you have three?", options: ["The highest", "The middle one", "The lowest"], answer: 1, why: "Most mortgage lenders pull all three scores and use the middle one." },
  },
  {
    slug: "car-loans-and-renting", topic: "goals", mins: 3,
    title: "Car loans and renting with rebuilding credit",
    summary: "How to avoid the worst rates and get approved for an apartment.",
    sections: [
      { h: "Car loans", p: [
        "Get pre-approved by a credit union or bank before you walk into a dealership, so you know your real rate. Keep the loan term as short as you can afford, and watch for add-ons rolled into the loan. Even a 30 to 40 point gain can change your rate tier.",
      ] },
      { h: "Renting", p: [
        "Landlords often look at your report for evictions, collections from past landlords and your payment pattern. A letter explaining your progress, proof of income at about three times the rent, or a larger deposit can help. Ask whether they use a tenant-screening report so you can check it for errors too.",
      ] },
    ],
    takeaways: ["Get pre-approved before visiting a dealer.", "Small score gains can move you into a better rate tier.", "Tenant-screening reports can be disputed too."],
    quiz: { q: "What should you do before shopping at a car dealership?", options: ["Get pre-approved by a bank or credit union", "Apply at several dealers", "Close an old credit card"], answer: 0, why: "A pre-approval shows your real rate, so you can compare dealer financing." },
  },
  {
    slug: "identity-theft-and-freezes", topic: "protect", mins: 4,
    title: "Identity theft, freezes and fraud alerts",
    summary: "Lock your credit for free and what to do if someone opened accounts in your name.",
    sections: [
      { h: "Freeze your credit for free", p: [
        "A credit freeze stops new lenders from pulling your report, which blocks most new-account fraud. It's free at Equifax, Experian and TransUnion, doesn't affect your score, and you can lift it temporarily when you apply for credit.",
      ] },
      { h: "Fraud alerts", p: [
        "A fraud alert tells lenders to verify it's really you. An initial alert lasts one year and you only need to place it with one bureau, which tells the other two. Identity theft victims can get an extended alert for 7 years.",
      ] },
      { h: "If it already happened", p: [
        "Report it at IdentityTheft.gov to get an FTC identity theft report and a recovery plan. That report lets you block fraudulent accounts from your credit reports. Then tell Toni so the accounts are disputed as identity theft.",
      ] },
    ],
    takeaways: ["Freezes are free and don't hurt your score.", "IdentityTheft.gov gives you an official report and a plan.", "Fraudulent accounts can be blocked from your report."],
    quiz: { q: "Does freezing your credit lower your score?", options: ["Yes", "No"], answer: 1, why: "A freeze only limits who can pull your report. It has no effect on your score." },
  },
  {
    slug: "credit-repair-what-to-expect", topic: "rights", mins: 3,
    title: "What legitimate credit repair can and can't do",
    summary: "Your rights under the Credit Repair Organizations Act, and the red flags of a scam.",
    sections: [
      { h: "Your rights (CROA)", p: [
        "A credit repair company must give you a written contract and a statement of your rights, let you cancel within 3 business days, and can't charge you until the services are performed. That's why 7even Steps bills each month only after that month's work is done.",
      ] },
      { h: "Red flags", p: [
        "Anyone who asks for payment up front, guarantees a specific score or deletion, tells you to dispute accurate information as wrong, or suggests creating a \"new identity\" with an EIN or CPN. Those are signs of a scam, and some are illegal.",
      ] },
      { h: "What to expect", p: [
        "Honest work takes rounds: about 30 to 45 days per round, with first results often in 60 to 90 days. Results depend on what's on your reports and no specific outcome can be guaranteed.",
      ] },
    ],
    takeaways: ["No payment before the work is done.", "3 business days to cancel.", "No one can legally guarantee results."],
    quiz: { q: "Under CROA, when can a credit repair company charge you?", options: ["Before starting", "After the services are performed", "Whenever the contract says"], answer: 1, why: "CROA bans charging for credit repair services before they're fully performed." },
  },
];

export const lessonBySlug = (slug: string) => LESSONS.find((l) => l.slug === slug);
export const lessonKey = (slug: string) => `lesson:${slug}`;
export const lessonsDone = (c: Pick<Client, "habits">) => LESSONS.filter((l) => c.habits?.[lessonKey(l.slug)]).length;

/**
 * Lessons picked for one client from what's on their report and what they're working toward.
 * The basics come first, then what fits their items, then their goal. Completed lessons sink to the end.
 */
export function recommendLessons(c: Pick<Client, "items" | "goal" | "habits"> & { accounts?: Client["accounts"] }, max = 5): Lesson[] {
  const want: string[] = ["how-credit-scores-work", "your-right-to-dispute"];
  const types = new Set(c.items.map((i) => i.type));
  if (types.has("Collection") || types.has("Charge-off")) want.push("collections-and-debt-validation");
  if (types.has("Late payment")) want.push("late-payments-and-goodwill");
  if (types.has("Hard inquiry")) want.push("hard-inquiries");
  if (types.has("Personal info")) want.push("identity-theft-and-freezes");
  const revolving = (c.accounts ?? []).filter((a) => a.kind === "Revolving" && a.status === "Open");
  const limit = revolving.reduce((n, a) => n + a.limit, 0);
  const bal = revolving.reduce((n, a) => n + a.balance, 0);
  if (!limit || bal / limit >= 0.3) want.push("credit-utilization");
  const g = c.goal.toLowerCase();
  if (/home|house|mortgage|condo/.test(g)) want.push("getting-mortgage-ready");
  if (/car|auto|apartment|rent/.test(g)) want.push("car-loans-and-renting");
  want.push("build-credit-from-scratch", "how-long-negative-items-last", "read-your-credit-report");
  const picked = [...new Set(want)].map(lessonBySlug).filter((l): l is Lesson => !!l);
  const done = (l: Lesson) => !!c.habits?.[lessonKey(l.slug)];
  return [...picked.filter((l) => !done(l)), ...picked.filter(done)].slice(0, max);
}
