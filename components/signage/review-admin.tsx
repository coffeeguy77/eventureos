"use client";

import { Fragment, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Search } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { approveReview, rejectReview, runReview } from "@/app/(app)/printing/review/actions";

type Proposal = { key: string; label: string; group: string; from_cents: number; to_cents: number; change_pct: number; reason: string; accepted: boolean };
type Finding = { topic: string; change_pct: number | null; explanation: string; sources: { title: string; url: string }[] };
export interface ReviewRow { id: string; status: string; summary: string | null; findings: Finding[]; proposals: Proposal[]; version_id: string | null; created_at: string; decided_at: string | null }
const d = (c: number) => `$${(c / 100).toFixed(2)}`;
const TONE: Record<string, "amber" | "green" | "neutral" | "red"> = { ready: "amber", approved: "green", rejected: "neutral", failed: "red" };
const LABEL: Record<string, string> = { ready: "Waiting for your decision", approved: "Approved into a draft", rejected: "Rejected", failed: "Failed" };

function Review({ r }: { r: ReviewRow }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [keep, setKeep] = useState<Set<string>>(new Set(r.proposals.filter((p) => p.accepted).map((p) => p.key)));
  const groups = [...new Set(r.proposals.map((p) => p.group))];
  const open = r.status === "ready";
  const toggleGroup = (g: string, on: boolean) => { const n = new Set(keep); for (const p of r.proposals) if (p.group === g) { if (on) n.add(p.key); else n.delete(p.key); } setKeep(n); };
  return (
    <Card className="overflow-hidden">
      <div className="space-y-3 p-5">
        <div className="flex flex-wrap items-center gap-2"><h2 className="text-[1.0625rem] font-semibold text-ink">Review of {new Date(r.created_at).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}</h2><Badge tone={TONE[r.status] ?? "neutral"}>{LABEL[r.status] ?? r.status}</Badge></div>
        {r.summary && <p className="max-w-3xl text-[0.875rem] leading-relaxed text-ink">{r.summary}</p>}
        {r.findings.length > 0 && (
          <ul className="grid gap-3 md:grid-cols-2">
            {r.findings.map((f, i) => (
              <li key={i} className="rounded-lg bg-canvas p-3 ring-1 ring-line">
                <p className="text-[0.8125rem] font-semibold text-ink">{f.topic}{f.change_pct != null ? <span className="ml-2 font-normal text-ink-muted">{f.change_pct >= 0 ? "+" : ""}{f.change_pct}%</span> : null}</p>
                <p className="mt-1 text-[0.8125rem] text-ink-muted">{f.explanation}</p>
                {f.sources.length > 0 ? <ul className="mt-1.5 space-y-0.5">{f.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[0.75rem] text-brand-700 underline"><ExternalLink className="h-3 w-3" />{s.title}</a></li>)}</ul> : <p className="mt-1.5 text-[0.75rem] text-amber-800">No source found — treat with care.</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
      {r.proposals.length > 0 && (
        <div className="border-t border-line">
          <div className="flex flex-wrap items-center gap-2 px-5 py-3 text-[0.8125rem] text-ink-muted"><span>{r.proposals.length} proposed price changes · {keep.size} ticked</span></div>
          <ul className="divide-y divide-line">
            {groups.map((g) => {
              const ps = r.proposals.filter((p) => p.group === g);
              const all = ps.every((p) => keep.has(p.key));
              return (
                <Fragment key={g}>
                  <li className="flex flex-wrap items-center gap-2 bg-canvas px-5 py-2 text-[0.75rem] font-semibold text-ink-muted">
                    {open && <input type="checkbox" aria-label={`All of ${g}`} className="h-4 w-4 accent-brand-600" checked={all} onChange={(e) => toggleGroup(g, e.target.checked)} />}
                    <span className="flex-1">{g} — {ps[0].change_pct >= 0 ? "+" : ""}{ps[0].change_pct}%</span><span className="font-normal">{ps[0].reason}</span>
                  </li>
                  {ps.map((p) => (
                    <li key={p.key} className="flex flex-wrap items-center gap-3 px-5 py-2 text-[0.8125rem]">
                      {open ? <input type="checkbox" aria-label={`Accept ${p.label}`} className="h-4 w-4 accent-brand-600" checked={keep.has(p.key)} onChange={(e) => { const n = new Set(keep); if (e.target.checked) n.add(p.key); else n.delete(p.key); setKeep(n); }} /> : <span className="w-4">{p.accepted ? "✓" : ""}</span>}
                      <span className="min-w-0 flex-1 basis-56 text-ink">{p.label}</span>
                      <span className="tabular-nums text-ink-muted">{d(p.from_cents)} → <span className="font-semibold text-ink">{d(p.to_cents)}</span></span>
                    </li>
                  ))}
                </Fragment>
              );
            })}
          </ul>
        </div>
      )}
      {open && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
          <Button size="sm" variant="primary" disabled={busy} onClick={() => start(async () => { const x = await approveReview(r.id, [...keep]); if (!x.ok) setMsg({ ok: false, text: x.error }); else { setMsg({ ok: true, text: `${x.data.n} changes are in a draft price book. Check it, then publish it in Prices.` }); router.refresh(); } })}>Approve {keep.size} changes into a draft</Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => start(async () => { const x = await rejectReview(r.id); if (!x.ok) setMsg({ ok: false, text: x.error }); else router.refresh(); })}>Reject</Button>
        </div>
      )}
      {r.status === "approved" && <div className="border-t border-line px-5 py-3"><ButtonLink size="sm" href={`/printing/prices?v=${r.version_id}`}>Open the draft price book</ButtonLink></div>}
      {msg && <p role={msg.ok ? "status" : "alert"} className={`px-5 pb-3 text-[0.8125rem] ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}
    </Card>
  );
}

export function ReviewAdmin({ reviews, aiReady }: { reviews: ReviewRow[]; aiReady: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="space-y-5">
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <Button variant="primary" disabled={busy || !aiReady} onClick={() => start(async () => { setErr(null); const r = await runReview(); if (!r.ok) setErr(r.error); else router.refresh(); })}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}{busy ? "Researching — this takes a few minutes…" : "Run the price review"}
        </Button>
        <p className="text-[0.8125rem] text-ink-muted">{aiReady ? "Uses web search (about 10 searches). Only checked prices are reviewed." : "Needs the Claude API key (ANTHROPIC_API_KEY) set in Vercel."}</p>
        {err && <p role="alert" className="basis-full text-[0.8125rem] text-red-700">{err}</p>}
      </Card>
      {reviews.map((r) => <Review key={r.id} r={r} />)}
    </div>
  );
}
