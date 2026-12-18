"use client";

import { useEffect, useRef } from "react";
import { KIT_CSS, KIT_HTML, mountKit } from "./measure-kit-core";

const API = "/api/public/measure-kit";

async function call(path: string, init?: RequestInit) {
  const res = await fetch(`${API}${path}`, { cache: "no-store", ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) } });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw Object.assign(new Error(typeof body.error === "string" ? body.error : "Something went wrong. Try again."), { status: res.status });
  return body;
}

/** Where Measure Kit keeps jobs: the signed-in person's own rows in EventureOS. */
function makeStore(email: string | null, org: string) {
  const store = {
    user: email,
    ready: Promise.resolve(),
    label: "Saved to your account",
    async list(kind = "balustrade") {
      if (!store.user) return [];
      try { return ((await call(`/jobs?kind=${encodeURIComponent(kind)}`)).jobs as unknown[]) ?? []; }
      catch (e) { if ((e as { status?: number }).status === 401) { store.user = null; return []; } throw e; }
    },
    async save(job: { id: string }, kind = "balustrade") { await call("/jobs", { method: "POST", body: JSON.stringify({ job, kind }) }); },
    async remove(id: string) { await call(`/jobs?ref=${encodeURIComponent(id)}`, { method: "DELETE" }); },
    async signIn(addr: string) { await call("/auth", { method: "POST", body: JSON.stringify({ email: addr }) }); },
    async verify(addr: string, code: string) { const r = await call("/auth", { method: "POST", body: JSON.stringify({ email: addr, code }) }); store.user = (r.email as string) || addr; },
    async signOut() { await call("/auth", { method: "DELETE" }); store.user = null; },
    /** the business's shared price book: { prices, updatedAt, canEdit } */
    async getPrices() { return call(`/prices?org=${encodeURIComponent(org)}`); },
    async savePrices(prices: Record<string, number | string>) { return call("/prices", { method: "PUT", body: JSON.stringify({ org, prices }) }); },
  };
  return store;
}

/** Measure Kit runs in a shadow root, so its own styles and the website's never mix. */
export function MeasureKit({ email, org }: { email: string | null; org: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const root = el.shadowRoot ?? el.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${KIT_CSS}</style>${KIT_HTML}`;
    const stop = mountKit(root, makeStore(email, org));
    return () => { stop?.(); root.innerHTML = ""; };
  }, [email, org]);
  return (
    <>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap" precedence="default" />
      <div ref={host} id="kit" className="scroll-mt-24">
        <noscript>Measure Kit needs JavaScript turned on.</noscript>
      </div>
    </>
  );
}
