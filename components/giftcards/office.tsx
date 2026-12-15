"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError, Input, Label } from "@/components/ui/form";
import { addGiftAccount, addGiftContact, removeGiftContact, syncGiftAccount, updateGiftAccount } from "@/app/(app)/gift-cards/actions";

export function AddGiftAccount() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ name: "", gan: "", contactName: "", phone: "", email: "" });
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!open) return <Button variant="primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add a client card</Button>;
  const f = (k: keyof typeof v, label: string, extra?: Record<string, string>) => (
    <div><Label htmlFor={`ga_${k}`}>{label}</Label><Input id={`ga_${k}`} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} {...extra} /></div>
  );
  return (
    <form className="grid gap-4 rounded-2xl bg-surface p-5 ring-1 ring-line" onSubmit={(e) => { e.preventDefault(); setErr(null); start(async () => { const r = await addGiftAccount(v); if (r.ok) router.push(`/gift-cards/${r.data}`); else setErr(r.error); }); }}>
      <div className="grid gap-4 sm:grid-cols-2">
        {f("name", "Client (company)", { placeholder: "Alert Force" })}
        {f("gan", "Square gift card number", { inputMode: "numeric", placeholder: "7782 7306 4942 7680" })}
        {f("contactName", "Who signs in", { placeholder: "Their name" })}
        {f("phone", "Their mobile", { inputMode: "tel" })}
        {f("email", "Their email", { type: "email" })}
      </div>
      <p className="text-[0.8125rem] text-ink-muted">We find the card in Square and copy the last 13 months of use. Sign-in codes go to this mobile/email. Leave them blank and they can sign in with the card number, then add their own details.</p>
      {err && <FormError message={err} />}
      <div className="flex gap-2"><Button variant="primary" disabled={pending}>{pending ? "Finding the card…" : "Add card"}</Button><Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button></div>
    </form>
  );
}

export function GiftAccountTools({ id, link, account, contacts, orgName }: {
  id: string; link: string; orgName: string; account: { name: string; active: boolean; monthly_email: boolean; notes: string | null };
  contacts: { id: string; name: string; phone: string | null; email: string | null; last_seen_at: string | null }[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [v, setV] = useState({ name: account.name, active: account.active, monthly_email: account.monthly_email, notes: account.notes ?? "" });
  const [c, setC] = useState({ name: "", phone: "", email: "" });
  const done = (r: { ok: boolean; error?: string; data?: unknown }, ok: string) => { setMsg(r.ok ? { ok: true, text: typeof r.data === "string" ? r.data : ok } : { ok: false, text: r.error ?? "Something went wrong." }); if (r.ok) router.refresh(); };
  return (
    <div className="grid gap-5">
      <div className="rounded-2xl bg-surface p-5 ring-1 ring-line">
        <p className="text-[0.9375rem] font-semibold text-ink">Their page</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-lg bg-canvas px-3 py-2 text-[0.8125rem] text-ink ring-1 ring-line">{link}</code>
          <Button variant="secondary" onClick={() => { void navigator.clipboard?.writeText(link); setMsg({ ok: true, text: "Link copied." }); }}><Copy className="h-4 w-4" />Copy</Button>
          <Button variant="secondary" disabled={pending} onClick={() => start(async () => done(await syncGiftAccount(id), "Updated."))}><RefreshCw className="h-4 w-4" />Update from Square</Button>
        </div>
        {msg && <p className={`mt-2 text-[0.875rem] ${msg.ok ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}`}>{msg.text}</p>}
      </div>

      <WelcomeMessage link={link} accountName={account.name} orgName={orgName} contacts={contacts} />

      <div className="rounded-2xl bg-surface p-5 ring-1 ring-line">
        <p className="text-[0.9375rem] font-semibold text-ink">Who can sign in</p>
        <ul className="mt-2 divide-y divide-line">
          {contacts.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-[0.875rem]">
              <span className="min-w-0"><span className="font-medium text-ink">{x.name}</span> <span className="text-ink-muted">{[x.phone, x.email].filter(Boolean).join(" · ")}{x.last_seen_at ? ` · last in ${new Date(x.last_seen_at).toLocaleDateString("en-AU")}` : " · not signed in yet"}</span></span>
              <button aria-label={`Remove ${x.name}`} className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted ring-1 ring-line hover:text-rose-700" onClick={() => start(async () => done(await removeGiftContact(id, x.id), "Removed."))}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <div><Label htmlFor="gc_n">Name</Label><Input id="gc_n" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></div>
          <div><Label htmlFor="gc_p">Mobile</Label><Input id="gc_p" inputMode="tel" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} /></div>
          <div><Label htmlFor="gc_e">Email</Label><Input id="gc_e" type="email" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} /></div>
          <Button variant="secondary" disabled={pending} onClick={() => start(async () => { const r = await addGiftContact(id, c); done(r, "Added."); if (r.ok) setC({ name: "", phone: "", email: "" }); })}>Add</Button>
        </div>
      </div>

      <div className="rounded-2xl bg-surface p-5 ring-1 ring-line">
        <p className="text-[0.9375rem] font-semibold text-ink">Account</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor="gc_name">Name</Label><Input id="gc_name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></div>
          <div className="grid content-end gap-2 text-[0.875rem] text-ink">
            <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={v.monthly_email} onChange={(e) => setV({ ...v, monthly_email: e.target.checked })} />Monthly summary email</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={v.active} onChange={(e) => setV({ ...v, active: e.target.checked })} />Page is on (untick to turn it off)</label>
          </div>
        </div>
        <div className="mt-3"><Label htmlFor="gc_notes" hint="only you see these">Notes</Label>
          <textarea id="gc_notes" rows={2} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} className="w-full rounded-lg bg-surface px-3 py-2 text-[0.9375rem] text-ink ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-brand-400" /></div>
        <Button className="mt-3" variant="primary" disabled={pending} onClick={() => start(async () => done(await updateGiftAccount(id, v), "Saved."))}>Save</Button>
      </div>
    </div>
  );
}

/** A ready-to-send welcome message with the link. Email and Text open the office's own mail or messages app. */
function WelcomeMessage({ link, accountName, orgName, contacts }: { link: string; accountName: string; orgName: string; contacts: { name: string; phone: string | null; email: string | null }[] }) {
  const first = contacts.find((c) => c.name && c.name !== "Card holder")?.name.split(" ")[0];
  const hasDetails = contacts.some((c) => c.phone || c.email);
  const text = `Hi${first ? ` ${first}` : ""},

You can now see everything about the ${accountName} gift card with ${orgName}:

${link}

${hasDetails ? "Enter your mobile, email or the card number and we'll send you a 6-digit code to sign in." : "The first time, sign in with the 16-digit gift card number, then add your mobile or email. After that we'll send you a code to sign in."}

You'll see:
- the balance and every use, day by day
- who's using it, from the name on each order (and likely matches for orders without a name)
- top-ups by card, including automatic top-ups when the balance gets low
- a monthly summary by email in months the card is used

Save the link so you can come back any time. Any questions, just reply.

${orgName}`;
  const [copied, setCopied] = useState(false);
  const email = contacts.find((c) => c.email)?.email ?? "";
  const phone = contacts.find((c) => c.phone)?.phone?.replace(/\s/g, "") ?? "";
  const btn = "inline-flex h-10 items-center gap-1.5 rounded-lg bg-canvas px-3 text-[0.875rem] font-medium text-ink ring-1 ring-line hover:ring-ink-muted";
  return (
    <div className="rounded-2xl bg-surface p-5 ring-1 ring-line">
      <p className="text-[0.9375rem] font-semibold text-ink">Welcome message</p>
      <p className="mt-1 text-[0.8125rem] text-ink-muted">Ready to send. Email and Text open your own mail or messages app with it filled in — nothing is sent until you press send there.</p>
      <textarea readOnly value={text} rows={14} className="mt-3 w-full rounded-lg bg-canvas p-3 text-[0.875rem] leading-relaxed text-ink ring-1 ring-line" />
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={() => { void navigator.clipboard?.writeText(text); setCopied(true); }}><Copy className="h-4 w-4" />{copied ? "Copied" : "Copy message"}</button>
        <a className={btn} href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Your ${accountName} gift card page`)}&body=${encodeURIComponent(text)}`}>Email it</a>
        <a className={btn} href={`sms:${phone}?&body=${encodeURIComponent(text)}`}>Text it</a>
      </div>
    </div>
  );
}
