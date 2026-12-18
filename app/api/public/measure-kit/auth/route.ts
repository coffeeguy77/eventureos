import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Measure Kit (webculture.au/projects/measure-kit) sign-in: an emailed one-time code, so contractors can save jobs.
 * POST {email} sends the code · POST {email, code} signs in · GET says who is signed in · DELETE signs out.
 */
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function friendly(msg: string) {
  if (/security purposes|only request this after|rate limit/i.test(msg)) return "Please wait a minute before asking for another code.";
  if (/expired|invalid/i.test(msg)) return "That code didn't work. It may have expired, so check the latest email or ask for a new code.";
  if (/not authorized|signups not allowed/i.test(msg)) return "Sign-in by email isn't available right now. Please contact us.";
  return msg;
}
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return NextResponse.json({ email: user?.email ?? null });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { email?: unknown; code?: unknown } | null;
  const email = String(body?.email ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) return bad("Enter a valid email address.");
  const supabase = await createClient();
  if (body?.code == null) {
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    if (error) return bad(friendly(error.message));
    return NextResponse.json({ sent: true });
  }
  const token = String(body.code).replace(/\s+/g, "");
  if (!/^\d{6,10}$/.test(token)) return bad("Enter the code from the email (numbers only).");
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error || !data.user) return bad(friendly(error?.message ?? "That code didn't work."));
  return NextResponse.json({ email: data.user.email ?? email });
}

export async function DELETE() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
