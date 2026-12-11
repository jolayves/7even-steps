import { BRAND, OFFER } from "@/lib/brand";
import { Logo } from "@/components/Logo";
import { MotionBackground } from "@/components/MotionBackground";
import { CursorHalo } from "@/components/CursorHalo";
import { ScrollReveal } from "@/components/ScrollReveal";
import { ScoreGauge } from "@/components/ScoreGauge";
import { ConsultForm } from "@/components/ConsultForm";
import { BarSkyline, FloatingScores, LedgerGrid, WaveBand } from "@/components/Motifs";

const STEPS = [
  { n: "01", t: "Claim your spot", d: "Fill out the intake form. Founding spots are first come, first served." },
  { n: "02", t: "Send your documents", d: "A photo ID, one bill for proof of address, and your credit monitoring login." },
  { n: "03", t: "Full 3-bureau review", d: "Toni reviews your Equifax, Experian and TransUnion reports line by line." },
  { n: "04", t: "Clean up your info", d: "Outdated names, addresses and personal details get corrected." },
  { n: "05", t: "Dispute inaccuracies", d: "Disputes go out to the bureaus, and secondary agencies get opt-outs." },
  { n: "06", t: "Follow up, round by round", d: "Bureaus take 30–45 days per round. Toni tracks every response and keeps you updated." },
  { n: "07", t: "Build a stronger profile", d: "Habits, utilization and positive accounts that keep your progress going." },
];

const SERVICES = [
  { t: "3-bureau review", d: "All three reports reviewed, with inaccuracies identified and disputed.", i: "◎" },
  { t: "Information cleanup", d: "Correct old addresses, misspelled names and outdated personal details.", i: "◉" },
  { t: "Secondary agency opt-outs", d: "Opt out of the secondary agencies lenders quietly check.", i: "⊘" },
  { t: "Follow-up & updates", d: "Every round tracked, so you always know where things stand.", i: "◷" },
  { t: "Profile building", d: "Guidance to build a stronger credit profile as items clear.", i: "↗" },
  { t: "And more", d: "Every file is different. Toni tailors the plan to yours.", i: "✦" },
];

const STORIES = [
  { q: "I went from getting denied everywhere to holding the keys to my first condo. Toni explained every step.", n: "Client A.", r: "Homeowner" },
  { q: "Seeing items flip to deleted in the portal never got old. She kept me updated the whole way.", n: "Client B.", r: "Pre-approved" },
  { q: "Consistent, patient and honest about timelines. Worth it.", n: "Client C.", r: "Auto refi" },
];

const NEEDS = [
  { t: "Photo ID", d: "Driver's license, state ID or passport." },
  { t: "1 bill for proof of address", d: "Utility, phone or bank statement with your current address." },
  { t: "Credit monitoring login", d: "Sign-up options are on the intake form. Keep it active while we work, so Toni can track your reports." },
];

const FAQ = [
  { q: "Why is there a 3-month minimum?", a: "The credit bureaus typically take 30 to 45 days to investigate each round of disputes, so it usually takes 60 to 90 days to start seeing results. This work takes consistency and follow-up, and three months gives us time to do it right." },
  { q: "What does the founding offer include?", a: `$${OFFER.price} per month with a ${OFFER.minimumMonths}-month minimum. The ${OFFER.foundingSpots} founding clients stay at $${OFFER.price} per month. After the founding spots are filled, the monthly fee increases for new clients.` },
  { q: "What do I need to get started?", a: "A photo ID, 1 bill for proof of address, and your credit monitoring login. You'll find the sign-up options for credit monitoring on the intake form, and it needs to stay active for as long as we're repairing your credit." },
  { q: "How do I pay?", a: "Payment details are shared with you when you sign up." },
  { q: "Can you guarantee results?", a: "No. Results vary by person and report, and no specific deletion or score increase can be guaranteed. The bureaus control investigation timelines." },
  { q: "Is credit repair legal?", a: "Yes. The Fair Credit Reporting Act gives you the right to dispute inaccurate or unverifiable information on your reports. You can also dispute directly with the bureaus yourself, for free." },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-x-hidden">
      <MotionBackground />
      <CursorHalo />

      {/* NAV */}
      <nav className="sticky top-0 z-30">
        <div className="mx-auto mt-3 flex max-w-6xl items-center justify-between rounded-full px-5 py-3 glass sm:mx-auto sm:px-6" style={{ marginInline: "max(12px, calc((100% - 72rem) / 2))" }}>
          <a href="/" className="text-[color:var(--color-ink)]"><Logo size={30} className="max-sm:hidden" /><Logo size={30} wordmark={false} className="sm:hidden" /></a>
          <div className="hidden items-center gap-7 text-[14px] text-[color:var(--color-ink-soft)] md:flex">
            <a href="#how" className="hover:text-[color:var(--color-ink)]">How It Works</a>
            <a href="#services" className="hover:text-[color:var(--color-ink)]">Services</a>
            <a href="#pricing" className="hover:text-[color:var(--color-ink)]">Pricing</a>
            <a href="#faq" className="hover:text-[color:var(--color-ink)]">FAQ</a>
            <a href="/learn" className="hover:text-[color:var(--color-ink)]">Learn</a>
          </div>
          <div className="flex items-center gap-2 text-[14px]">
            <details className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[color:var(--color-ink-soft)] transition hover:text-[color:var(--color-ink)] sm:px-4 [&::-webkit-details-marker]:hidden">
                Log In
                <svg width="10" height="10" viewBox="0 0 10 10" className="transition group-open:rotate-180" aria-hidden><path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              </summary>
              <div className="absolute right-0 top-[calc(100%+10px)] z-40 grid w-[290px] max-sm:fixed max-sm:inset-x-3 max-sm:top-[78px] max-sm:w-auto gap-1 rounded-[22px] border border-white/70 bg-white/95 p-2 shadow-fluid-strong backdrop-blur-xl">
                <a href="/portal" className="group/i flex items-start gap-3 rounded-2xl p-3 transition hover:bg-[color:var(--color-paper)]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-sage-soft)] text-[15px] text-[#17675c]">↗</span>
                  <span>
                    <span className="block text-[14px] font-medium text-[color:var(--color-ink)]">Client Login</span>
                    <span className="block text-[12.5px] leading-snug text-[color:var(--color-ink-mute)]">See your progress and how to improve your credit</span>
                  </span>
                </a>
                <a href="/login" className="flex items-start gap-3 rounded-2xl p-3 transition hover:bg-[color:var(--color-paper)]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-ink)] text-[13px] text-[color:var(--color-mustard)]">✦</span>
                  <span>
                    <span className="block text-[14px] font-medium text-[color:var(--color-ink)]">CRM Login</span>
                    <span className="block text-[12.5px] leading-snug text-[color:var(--color-ink-mute)]">For Toni and the 7even Steps team</span>
                  </span>
                </a>
              </div>
            </details>
            <a href="#start" className="btn btn-ink whitespace-nowrap py-2 max-sm:px-3.5 max-sm:text-[13px]">Claim a spot →</a>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="spotlight relative z-10 mx-auto grid min-h-[88vh] max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-6 pb-20 pt-14 lg:grid-cols-[1.1fr_1fr]">
        <FloatingScores />
        <div className="text-center lg:text-left">
          <span className="mb-7 inline-flex items-center gap-2 rounded-full border border-[color:var(--color-line)] bg-[color:var(--color-surface-elev)]/80 px-4 py-1.5 text-[12px] text-[color:var(--color-ink-soft)] backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--color-sage)]" />
            Only {OFFER.foundingSpots} founding spots · ${OFFER.price}/mo
          </span>
          <h1 className="display text-[clamp(2.9rem,6.2vw,5.6rem)] leading-[0.98] tracking-[-0.03em]">
            <span className="sm:whitespace-nowrap">Seven steps to</span>
            <br />
            <span className="sm:whitespace-nowrap"><span className="display-italic shimmer pr-2">stronger</span> credit.</span>
          </h1>
          <p className="fluid-lede mx-auto mt-7 max-w-xl text-[color:var(--color-ink-soft)] lg:mx-0">
            Hi, I&apos;m {BRAND.founder}. I review all three of your reports, dispute what&apos;s inaccurate, clean up your
            information, and keep you updated every step of the way, with every result tracked in your own client portal.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
            <a href="#start" className="btn btn-ink px-6 py-3.5 text-[15px]">Claim a founding spot</a>
            <a href="#how" className="btn btn-ghost px-6 py-3.5 text-[15px]">See how it works</a>
          </div>
          <div className="mt-12 grid max-w-md grid-cols-3 gap-6 text-left max-lg:mx-auto">
            {[["3", "bureaus reviewed"], ["30–45", "days per dispute round"], [`$${OFFER.price}`, "per month, founding rate"]].map(([a, b]) => (
              <div key={b}>
                <div className="display tabular text-3xl">{a}</div>
                <div className="mt-1 text-[12px] text-[color:var(--color-ink-mute)]">{b}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Hero visual: gauge with orbiting bureau badges */}
        <div className="relative mx-auto flex h-[340px] w-[340px] items-center justify-center sm:h-[500px] sm:w-[500px]">
          <div className="absolute inset-2 rounded-full border border-dashed border-[color:var(--color-line-strong)] mb-arc-spin-slow" />
          <div className="absolute inset-16 rounded-full border border-[color:var(--color-line)]" />
          <div className="card-elev shadow-fluid-strong breathe relative z-10 flex flex-col items-center rounded-[36px] px-8 pb-6 pt-8">
            <ScoreGauge score={742} size={230} label="Your score" />
            <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[color:var(--color-sage-soft)] px-3 py-1 text-[12px] font-medium text-[#17675c]">
              Example progress
            </div>
          </div>
          {[
            { t: "Equifax", c: "var(--color-terracotta)", r: "238px", cls: "" },
            { t: "Experian", c: "var(--color-sage)", r: "238px", cls: "" },
            { t: "TransUnion", c: "var(--color-mustard)", r: "238px", cls: "" },
          ].map((b, i) => (
            <div key={b.t} className="absolute left-1/2 top-1/2 hidden h-0 w-0 sm:block">
              <div className={`orbit ${b.cls}`} style={{ ["--r" as string]: b.r, animationDelay: `${-i * (26 / 3)}s` }}>
                <span className="glass -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium shadow-fluid">
                  <span className="h-2 w-2 rounded-full" style={{ background: b.c }} /> {b.t}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="relative z-10 py-10">
        <WaveBand className="top-0" />
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-6 pt-16 text-[13px] tracking-[0.12em] text-[color:var(--color-ink-mute)] uppercase">
          <span>All 3 bureaus</span><span>·</span><span>Info cleanup</span><span>·</span><span>Secondary agency opt-outs</span><span>·</span><span>Personal follow-up</span>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="relative z-10 py-28">
        <LedgerGrid />
        <div className="relative mx-auto max-w-6xl px-6">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <span className="label" style={{ textTransform: "none", letterSpacing: "0.04em", fontSize: 14, color: "var(--color-ink-soft)", fontWeight: 500 }}>How It Works</span>
            <h2 className="display fluid-h2 mt-4">The <span className="display-italic shimmer">7even</span> steps.</h2>
          </ScrollReveal>
          <div className="relative mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-7 lg:items-end">
            {STEPS.map((s, i) => (
              <ScrollReveal key={s.n} delay={i * 110} className="card relative p-5" >
                <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden rounded-b-[24px] bg-gradient-to-t from-[color:var(--color-terracotta-soft)]/60 to-transparent lg:block" style={{ height: `${18 + i * 9}%` }} />
                <div className="relative lg:pt-[var(--step-pt)]" style={{ ["--step-pt" as string]: `${i * 22}px` }}>
                  <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl text-[12px] font-medium tabular ${i === 6 ? "bg-[color:var(--color-terracotta)] text-white" : "bg-[color:var(--color-ink)] text-[color:var(--color-paper)]"}`}>{s.n}</div>
                  <h3 className="display text-[17px] leading-tight">{s.t}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[color:var(--color-ink-soft)]">{s.d}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* PORTAL PREVIEW */}
      <section className="relative z-10 py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-2">
          <ScrollReveal>
            <span className="label">Your client portal</span>
            <h2 className="display fluid-h2 mt-4">Watch your progress <span className="display-italic shimmer inline-block whitespace-nowrap pr-[0.15em]">in real time.</span></h2>
            <p className="fluid-lede mt-6 text-[color:var(--color-ink-soft)]">
              No more wondering what&apos;s happening. Every client gets a private dashboard with their scores, every
              disputed item by bureau, documents, and a direct line to Toni.
            </p>
            <ul className="mt-8 grid gap-3 text-[15px]">
              {["Scores from all three bureaus, month over month", "Each item tracked: in dispute → deleted", "Secure document checklist", "Message Toni anytime"].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[color:var(--color-sage-soft)] text-[12px] text-[#17675c]">✓</span>
                  {t}
                </li>
              ))}
            </ul>
            <a href="/portal" className="btn btn-terra mt-9 px-6 py-3">Open the client portal →</a>
          </ScrollReveal>

          <ScrollReveal delay={150}>
            <div className="card-elev shadow-fluid-strong p-6 transition duration-500 hover:-translate-y-1">
              <div className="flex items-center justify-between">
                <div>
                  <div className="label">Welcome back</div>
                  <div className="display mt-1 text-2xl">Marcus</div>
                </div>
                <span className="pill" style={{ background: "rgba(47, 158, 143,0.18)", color: "#17675c" }}>Round 2 in progress</span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3">
                {[["Equifax", 642], ["Experian", 655], ["TransUnion", 629]].map(([b, v]) => (
                  <div key={b} className="rounded-2xl bg-[color:var(--color-paper-soft)] p-3 text-center">
                    <div className="text-[11px] text-[color:var(--color-ink-mute)]">{b}</div>
                    <div className="display tabular text-2xl">{v}</div>
                  </div>
                ))}
              </div>
              <div className="mt-5 grid gap-2">
                {[["Midland Credit Mgmt", "Deleted", "#17675c", "rgba(47, 158, 143,0.18)"], ["Capital One · late", "Updated", "#4c3f99", "rgba(124, 107, 196,0.16)"], ["Portfolio Recovery", "In dispute", "#80601a", "rgba(201, 162, 76,0.18)"]].map(([n, st, fg, bg]) => (
                  <div key={n} className="flex items-center justify-between rounded-xl border border-[color:var(--color-line)] px-4 py-3 text-[14px]">
                    {n}
                    <span className="pill" style={{ color: fg, background: bg }}>{st}</span>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* SERVICES */}
      <section id="services" className="relative z-10 overflow-hidden py-28">
        <BarSkyline />
        <div className="relative mx-auto max-w-6xl px-6">
          <ScrollReveal className="max-w-2xl">
            <span className="label">Services</span>
            <h2 className="display fluid-h2 mt-4">Here&apos;s what I&apos;ll do for you.</h2>
          </ScrollReveal>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s, i) => (
              <ScrollReveal key={s.t} delay={i * 80} className="glass rounded-3xl p-7 transition hover:-translate-y-1">
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-full bg-[color:var(--color-terracotta-soft)] text-lg text-[color:var(--color-terracotta-deep)]">{s.i}</div>
                <h3 className="display text-xl">{s.t}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--color-ink-soft)]">{s.d}</p>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* MEET TONI */}
      <section className="relative z-10 py-24">
        <div className="mx-auto max-w-5xl px-6">
          <ScrollReveal className="card-elev shadow-fluid grid items-center gap-10 overflow-hidden p-8 md:grid-cols-[260px_1fr] md:p-12">
            <div className="relative mx-auto flex h-60 w-60 items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[color:var(--color-terracotta-soft)] via-white to-[color:var(--color-mustard-soft)] breathe" />
              <div className="absolute inset-3 rounded-full border border-dashed border-[color:var(--color-terracotta)]/40 mb-arc-spin-fast" />
              <span className="display relative text-8xl text-[color:var(--color-terracotta-deep)]">7</span>
            </div>
            <div>
              <span className="label">Meet your specialist</span>
              <h2 className="display fluid-h3 mt-3">{BRAND.founder}</h2>
              <p className="mt-1 text-[14px] text-[color:var(--color-ink-mute)]">{BRAND.founderTitle}</p>
              <p className="mt-5 text-[16px] leading-relaxed text-[color:var(--color-ink-soft)]">
                Toni works every file herself. She reviews your reports, sends your disputes, follows up with the
                bureaus and keeps you updated. You always have a direct line to her at {BRAND.phone}.
              </p>
              <p className="display-italic mt-5 text-xl text-[color:var(--color-terracotta-deep)]">&ldquo;Thank you for trusting me with this part of your journey.&rdquo;</p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* STORIES */}
      <section className="relative z-10 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <ScrollReveal className="text-center">
            <span className="label">Client stories</span>
            <h2 className="display fluid-h2 mt-4">Real people. <span className="display-italic">Real</span> movement.</h2>
          </ScrollReveal>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {STORIES.map((s, i) => (
              <ScrollReveal key={s.n} delay={i * 120} className="card flex flex-col justify-between p-7">
                <p className="display text-[19px] leading-snug">&ldquo;{s.q}&rdquo;</p>
                <div className="mt-6 flex items-center justify-between text-[13px]">
                  <span className="font-medium">{s.n}</span>
                  <span className="text-[color:var(--color-sage)]">{s.r}</span>
                </div>
              </ScrollReveal>
            ))}
          </div>
          <p className="mt-6 text-center text-[12px] text-[color:var(--color-ink-mute)]">Placeholder stories for layout. Replace with real client testimonials (with permission). Results vary.</p>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="relative z-10 py-28">
        <LedgerGrid />
        <div className="relative mx-auto max-w-6xl px-6">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <span className="label">Founding offer</span>
            <h2 className="display fluid-h2 mt-4">Just <span className="display-italic shimmer">{OFFER.foundingSpots}</span> founding spots.</h2>
            <p className="fluid-lede mt-5 text-[color:var(--color-ink-soft)]">
              The {OFFER.foundingSpots} founding clients stay at ${OFFER.price} per month. After the founding spots are filled,
              the monthly fee increases for new clients.
            </p>
          </ScrollReveal>

          <div className="mt-14 grid gap-5 lg:grid-cols-[1.1fr_1fr]">
            <ScrollReveal className="relative overflow-hidden rounded-[32px] bg-[color:var(--color-ink)] p-9 text-[color:var(--color-paper)] shadow-fluid-strong">
              <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-dashed border-[color:var(--color-mustard)]/40 mb-arc-spin-fast" />
              <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[color:var(--color-terracotta)]/30 blur-3xl breathe" />
              <span className="pill border border-[color:var(--color-mustard)]/50 text-[color:var(--color-mustard)]">Founding rate · locked in</span>
              <div className="mt-6 flex items-baseline gap-2">
                <span className="display tabular text-7xl">${OFFER.price}</span>
                <span className="text-lg opacity-60">/ month</span>
              </div>
              <p className="mt-2 text-[15px] opacity-75">{OFFER.minimumMonths}-month minimum commitment</p>

              <div className="mt-8">
                <div className="mb-2 flex justify-between text-[12px] opacity-70">
                  <span>Founding spots</span><span>{OFFER.foundingSpots} total · first come, first served</span>
                </div>
                <div className="flex gap-1.5">
                  {Array.from({ length: OFFER.foundingSpots }).map((_, i) => (
                    <span key={i} className="h-2.5 flex-1 rounded-full bg-[color:var(--color-mustard)] breathe" style={{ animationDelay: `${i * 0.4}s` }} />
                  ))}
                </div>
              </div>

              <ul className="mt-8 grid gap-3 text-[15px]">
                {["Review all 3 reports and dispute inaccuracies", "Clean up your information and opt out of secondary agencies", "Follow up and keep you updated", "Help you build a stronger profile", "And more"].map((it) => (
                  <li key={it} className="flex gap-3"><span className="text-[color:var(--color-mustard)]">✓</span>{it}</li>
                ))}
              </ul>
              <a href="#start" className="btn btn-gold mt-9 w-full py-3.5 text-[15px]">Claim a founding spot →</a>
              <p className="mt-3 text-center text-[12px] opacity-60">Payment details are shared with you when you sign up.</p>
            </ScrollReveal>

            <div className="grid gap-5">
              <ScrollReveal delay={120} className="card-elev p-8">
                <span className="label">Why 3 months?</span>
                <p className="mt-3 text-[15px] leading-relaxed text-[color:var(--color-ink-soft)]">
                  The bureaus typically take 30 to 45 days to investigate each round of disputes, so it usually takes 60
                  to 90 days to start seeing results. Three months gives us time to do it right.
                </p>
                <div className="relative mt-7">
                  <div className="h-1.5 rounded-full bg-[color:var(--color-line-strong)]" />
                  <div className="absolute left-0 top-0 h-1.5 w-full rounded-full bg-gradient-to-r from-[color:var(--color-terracotta)] via-[color:var(--color-mustard)] to-[color:var(--color-sage)]" />
                  <span className="timeline-dot absolute -top-[5px] h-4 w-4 rounded-full border-2 border-[color:var(--color-surface-elev)] bg-[color:var(--color-sage)] shadow-fluid" />
                  <div className="mt-4 grid grid-cols-3 text-[12px]">
                    {[["Month 1", "Review + round 1"], ["Month 2", "Results + round 2"], ["Month 3", "Follow-up + build"]].map(([m, d]) => (
                      <div key={m}><div className="font-medium">{m}</div><div className="text-[color:var(--color-ink-mute)]">{d}</div></div>
                    ))}
                  </div>
                </div>
              </ScrollReveal>
              <ScrollReveal delay={220} className="card-elev p-8">
                <span className="label">What you&apos;ll need</span>
                <ul className="mt-4 grid gap-4">
                  {NEEDS.map((n, i) => (
                    <li key={n.t} className="flex gap-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-sage-soft)] text-[13px] font-medium text-[#17675c]">{i + 1}</span>
                      <div><div className="font-medium">{n.t}</div><div className="text-[13px] text-[color:var(--color-ink-soft)]">{n.d}</div></div>
                    </li>
                  ))}
                </ul>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="relative z-10 py-20">
        <div className="mx-auto max-w-3xl px-6">
          <ScrollReveal className="text-center">
            <span className="label">Questions</span>
            <h2 className="display fluid-h2 mt-4">Straight answers.</h2>
          </ScrollReveal>
          <div className="mt-12 grid gap-3">
            {FAQ.map((f) => (
              <details key={f.q} className="card group p-6 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-[17px] font-medium">
                  {f.q}
                  <span className="text-xl text-[color:var(--color-terracotta)] transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-4 text-[15px] leading-relaxed text-[color:var(--color-ink-soft)]">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA / FORM — full navy panel */}
      <section id="start" className="relative z-10 px-3 py-16 sm:px-6">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[40px] bg-[color:var(--color-ink)] px-6 py-20 text-white shadow-fluid-strong sm:px-12">
          <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.9) 1px, transparent 1px)", backgroundSize: "56px 56px" }} />
          <div className="pointer-events-none absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-[color:var(--color-terracotta)] opacity-40 blur-[110px] breathe" />
          <div className="pointer-events-none absolute -bottom-40 right-0 h-[380px] w-[380px] rounded-full bg-[color:var(--color-mustard)] opacity-20 blur-[110px] breathe" style={{ animationDelay: "2.5s" }} />
          <div className="pointer-events-none absolute right-[8%] top-10 h-72 w-72 rounded-full border border-dashed border-white/15 mb-arc-spin-fast" />
          <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full opacity-60" viewBox="0 0 1600 200" preserveAspectRatio="none" aria-hidden>
            <path className="score-path" d="M0 180 C 300 170, 420 120, 640 110 S 1000 60, 1200 40 S 1450 20, 1600 10" fill="none" stroke="rgba(201,162,76,0.7)" strokeWidth="2" />
          </svg>

          <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-2">
            <ScrollReveal>
              <span className="label !text-white/50">Founding spots · first come, first served</span>
              <h2 className="display fluid-h2 mt-4 text-white">Ready to claim one of the <span className="display-italic text-[color:var(--color-mustard)]">{OFFER.foundingSpots}</span> spots?</h2>
              <p className="fluid-lede mt-6 text-white/70">
                Complete the intake form and Toni will reach out personally to get you started.
              </p>
              <div className="mt-9 grid gap-3 text-[15px]">
                <a href={BRAND.phoneHref} className="glass-dark inline-flex w-fit items-center gap-3 rounded-full px-5 py-3 transition hover:bg-white/15">
                  <span className="h-2 w-2 rounded-full bg-[color:var(--color-mustard)]" /> {BRAND.phone}
                </a>
                <a href={`mailto:${BRAND.email}`} className="glass-dark inline-flex w-fit items-center gap-3 rounded-full px-5 py-3 transition hover:bg-white/15">
                  <span className="h-2 w-2 rounded-full bg-[color:var(--color-sky)]" /> {BRAND.email}
                </a>
                <a href="/check" className="glass-dark inline-flex w-fit items-center gap-3 rounded-full px-5 py-3 transition hover:bg-white/15">
                  <span className="h-2 w-2 rounded-full bg-[color:var(--color-sage)]" /> Not ready yet? Take the free credit check-up →
                </a>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={120} className="rounded-[28px] bg-white p-7 text-[color:var(--color-ink)] shadow-fluid-strong sm:p-9">
              <ConsultForm />
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 py-14">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <Logo size={28} />
            <div className="flex gap-6 text-[14px] text-[color:var(--color-ink-soft)]">
              <a href="/portal">Client Login</a>
              <a href="/login">CRM Login</a>
              <a href="#faq">FAQ</a>
            </div>
          </div>
          <p className="mt-10 max-w-4xl text-[12px] leading-relaxed text-[color:var(--color-ink-mute)]">
            Results vary by person and report, and no specific deletion or score increase can be guaranteed. The bureaus
            control investigation timelines. Educational information only, not legal or financial advice. You have the right
            to dispute inaccurate information in your credit report directly with the credit bureaus at no cost. Accurate,
            current and verifiable information cannot be removed from your credit report.
          </p>
          <p className="mt-4 text-[12px] text-[color:var(--color-ink-mute)]">© {new Date().getFullYear()} {BRAND.name} · A {BRAND.parent} company</p>
        </div>
      </footer>
    </main>
  );
}
