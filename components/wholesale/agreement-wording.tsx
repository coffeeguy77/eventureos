"use client";

import { useState, useTransition } from "react";
import { FileSignature, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/form";
import { SettingsCard } from "@/components/wholesale/settings-form";
import { saveAgreementTemplate } from "@/app/(app)/wholesale/contract-actions";

/** The business's standard supply agreement — used for every customer's digital agreement until someone signs it. */
export function AgreementWording({ initial, canEdit }: { initial: { intro_md: string; terms_md: string; row_labels: string[] }; canEdit: boolean }) {
  const [intro, setIntro] = useState(initial.intro_md);
  const [terms, setTerms] = useState(initial.terms_md);
  const [labels, setLabels] = useState(initial.row_labels.join("\n"));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const ro = !canEdit;
  return (
    <SettingsCard icon={FileSignature} title="Supply agreement wording">
      <p className="-mt-2 mb-4 text-[0.8125rem] text-ink-muted">Every customer&apos;s digital agreement uses this wording with their own Schedule. Changes apply to agreements nobody has signed yet — signed ones keep the exact words they were signed with.</p>
      <div className="space-y-4">
        <div><Label htmlFor="ag-intro" hint="the opening paragraph, under the title">Opening</Label><Textarea id="ag-intro" rows={3} value={intro} disabled={ro} onChange={(e) => setIntro(e.target.value)} /></div>
        <div><Label htmlFor="ag-labels" hint="one per line, in order — Start Date and Initial Term fill themselves in">Schedule items</Label><Textarea id="ag-labels" rows={6} value={labels} disabled={ro} onChange={(e) => setLabels(e.target.value)} /></div>
        <div><Label htmlFor="ag-terms" hint="## headings, 1.1 clauses, (a) sub-clauses, **bold**">Terms</Label>
          <Textarea id="ag-terms" rows={18} value={terms} disabled={ro} onChange={(e) => setTerms(e.target.value)} className="font-mono text-[0.8125rem]" />
          <p className="mt-1 text-[0.75rem] text-ink-muted">{"{{term_months}}"} and {"{{notice_days}}"} are replaced with each agreement&apos;s term and notice period.</p></div>
      </div>
      {canEdit && <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled={pending} onClick={() => start(async () => { const r = await saveAgreementTemplate({ intro_md: intro, terms_md: terms, row_labels: labels }).catch(() => ({ ok: false as const, error: "Couldn't reach the server." })); setMsg(r.ok ? { ok: true, text: "Saved." } : { ok: false, text: r.error }); })}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Save wording</Button>
        {msg && <span role="status" className={msg.ok ? "text-[0.8125rem] text-emerald-700" : "text-[0.8125rem] text-rose-700"}>{msg.text}</span>}
      </div>}
    </SettingsCard>
  );
}
