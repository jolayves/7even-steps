import { admin, audit, currentTeam, fail, json, supabaseReady } from "@/lib/server/backend";

/** Team list. Anyone on the team can see it; only the owner can add or remove people. */
export async function GET() {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  const { data } = await admin().from("team_members").select("email, name, role, created_at").order("created_at");
  return json({ me: team, members: data ?? [] });
}

export async function POST(req: Request) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  if (team.role !== "owner") return fail("Only the owner can add teammates.", 403);
  const { email, name, role } = (await req.json().catch(() => ({}))) as { email?: string; name?: string; role?: string };
  const e = String(email ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return fail("Enter a valid email.");
  const r = role === "owner" ? "owner" : "staff";
  const { error } = await admin().from("team_members").upsert({ email: e, name: String(name ?? "").slice(0, 80), role: r });
  if (error) return fail(error.message, 500);
  await audit(team.email, "team.added", e, { role: r });
  return json({ ok: true });
}

export async function DELETE(req: Request) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  if (team.role !== "owner") return fail("Only the owner can remove teammates.", 403);
  const e = String(new URL(req.url).searchParams.get("email") ?? "").toLowerCase();
  if (e === team.email.toLowerCase()) return fail("You can't remove yourself.");
  await admin().from("team_members").delete().eq("email", e);
  await audit(team.email, "team.removed", e);
  return json({ ok: true });
}
