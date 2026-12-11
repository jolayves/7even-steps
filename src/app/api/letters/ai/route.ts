import Anthropic from "@anthropic-ai/sdk";
import { cookies } from "next/headers";
import { AI_TEMPLATES, TONES } from "@/lib/ai-templates";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM = `You write credit dispute and creditor letters for a consumer, prepared by a credit repair specialist.

Rules:
- Write ONLY the body of the letter: from the salutation ("To whom it may concern," or "Dear ...,") through the closing request. Do not write the sender's address, the date, the recipient's address, a "Re:" line, the sign-off or the signature; those are added automatically.
- Write in the first person as the consumer.
- Use only the facts provided. Never invent account details, dates, amounts, events or documents. If a detail the letter needs is missing, write a clear placeholder in square brackets, e.g. [date of payment].
- Be accurate about the law. Cite statutes only where the instructions call for it, and never misstate what a law requires.
- Never threaten legal action, make false statements, or claim information is inaccurate beyond what the consumer reported.
- List each account on its own line as "• Creditor, account ending XXXX: <specific point>".
- Mention that a copy of the consumer's ID and proof of address is enclosed (bureau letters only).
- Keep it concise: 150 to 300 words. Plain text only, no markdown, no headings. Separate paragraphs with a blank line.`;

type Body = {
  template: string;
  tone: string;
  recipient: string;
  client: { name: string; goal?: string };
  items: { creditor: string; account: string; type: string; balance?: number; reason?: string; round?: number }[];
  notes?: string;
};

const clip = (s: unknown, n: number) => String(s ?? "").slice(0, n);

export async function POST(req: Request) {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return Response.json({ error: "Please sign in." }, { status: 401 });
  if (session.sub === "demo")
    return Response.json({ error: "AI writing is turned off in the demo. Sign in with the team account to use it." }, { status: 403 });
  if (!process.env.ANTHROPIC_API_KEY)
    return Response.json({ error: "AI writing isn't connected yet. Add an ANTHROPIC_API_KEY to the site's settings." }, { status: 503 });

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const tpl = AI_TEMPLATES.find((t) => t.key === body.template);
  if (!tpl) return Response.json({ error: "Unknown template." }, { status: 400 });
  const tone = (TONES as readonly string[]).includes(body.tone) ? body.tone : "Professional";
  const items = (body.items ?? []).slice(0, 25);

  const prompt = [
    `Letter type: ${tpl.name}`,
    `Instructions: ${tpl.instruction}`,
    `Tone: ${tone}`,
    `Recipient: ${clip(body.recipient, 120)}`,
    `Consumer: ${clip(body.client?.name, 80)}`,
    items.length
      ? `Accounts:\n${items
          .map((i) => `- ${clip(i.creditor, 80)}, account ${clip(i.account, 12)}, ${clip(i.type, 30)}${i.balance ? `, balance $${Number(i.balance) || 0}` : ""}${i.reason ? `. Consumer's reason: ${clip(i.reason, 200)}` : ""}${i.round ? `. Dispute round ${Number(i.round) || 1}` : ""}`)
          .join("\n")}`
      : "Accounts: none listed",
    body.notes ? `Specialist's notes (facts from the consumer):\n<notes>\n${clip(body.notes, 1500)}\n</notes>` : "",
  ].filter(Boolean).join("\n\n");

  const client = new Anthropic();
  const stream = client.beta.messages.stream({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    output_config: { effort: "low" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [{ role: "user", content: prompt }],
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") controller.enqueue(encoder.encode(event.delta.text));
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") controller.enqueue(encoder.encode("\n\n[The AI declined to write this letter. Try rewording the notes.]"));
      } catch (err) {
        const msg =
          err instanceof Anthropic.RateLimitError ? "The AI is busy right now. Try again in a minute." :
          err instanceof Anthropic.AuthenticationError ? "The AI key is invalid. Check ANTHROPIC_API_KEY." :
          err instanceof Anthropic.APIError ? "The AI service returned an error. Try again." :
          "Something went wrong while writing.";
        controller.enqueue(encoder.encode(`\n\n[${msg}]`));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(readable, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
