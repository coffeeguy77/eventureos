import { type NextFetchEvent, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { customDomain } from "@/lib/site/host";

export async function middleware(request: NextRequest, event: NextFetchEvent) {
  // A business's own domain (www.example.com.au) → its pages and the SEO Saver's redirects
  const site = await customDomain(request, event);
  const res = site ?? await updateSession(request);
  // Remember a wholesale customer's link on this phone/computer, so their friendly address
  // (eventureos.com.au/<business>/<customer>) opens straight into their ordering portal next time.
  const tok = /^\/order\/([0-9a-f]{64})(?:\/|$)/.exec(request.nextUrl.pathname)?.[1];
  if (tok && res.status < 300) {
    const had = (request.cookies.get(WS_COOKIE)?.value ?? "").split(".").filter((t) => /^[0-9a-f]{64}$/.test(t) && t !== tok);
    res.cookies.set(WS_COOKIE, [tok, ...had].slice(0, 6).join("."), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 400 });
  }
  return res;
}

const WS_COOKIE = "eos_ws";

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|sh)$).*)"],
};
