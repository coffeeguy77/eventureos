"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/form";
import { saveNotices } from "@/app/(app)/nerd-herd/notices/actions";
import {
  blankNotice, presetToNotice, scheduleLabel, isActive, STYLE_LABEL, STYLE_SWATCH,
  type Notice, type NoticeStyle, type NoticesData,
} from "@/lib/nerdherd/notices";

const STYLES: NoticeStyle[] = ["navy", "gold", "red", "green", "light"];

/** One notice's live preview bar, coloured the way it will look on the site. */
function Preview({ n }: { n: Notice }) {
  const c = STYLE_SWATCH[n.style] ?? STYLE_SWATCH.navy;
  return (
    <div className="overflow-hidden rounded-md" style={{ background: c.bg, color: c.fg }}>
      <div className="flex items-center gap-3 px-4 py-2.5 text-[0.8125rem] leading-snug">
        <span className="min-w-0 flex-1">
          {n.title && <strong className="font-bold">{n.title} </strong>}
          <span>{n.body || "Your message will show here."}</span>
          {n.link_text && n.link_url && <span className="ml-1 font-semibold underline" style={{ color: c.link }}>{n.link_text}</span>}
        </span>
        {n.dismissible && <span aria-hidden className="text-lg leading-none opacity-80">×</span>}
      </div>
    </div>
  );
}

export function NoticesEditor({ websiteId, data, canManage }: { websiteId: string; data: NoticesData; canManage: boolean }) {
  const router = useRouter();
  const today = data.today;
  const [notices, setNotices] = useState<Notice[]>(data.notices ?? []);
  const [presetKey, setPresetKey] = useState("");
  const [saving, startSave] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const edit = (id: string, patch: Partial<Notice>) => setNotices((list) => list.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  const remove = (id: string) => setNotices((list) => list.filter((n) => n.id !== id));
  const addBlank = () => setNotices((list) => [...list, blankNotice()]);
  const addPreset = () => {
    const p = data.presets.find((x) => x.key === presetKey);
    if (!p) return;
    setNotices((list) => [...list, presetToNotice(p, today)]);
    setPresetKey("");
  };

  const save = () => {
    setMsg(null);
    startSave(async () => {
      const r = await saveNotices(websiteId, notices);
      if (r.ok) {
        setNotices(r.data.notices);
        setMsg({ ok: true, text: "Saved to the site." });
        router.refresh();
      } else {
        setMsg({ ok: false, text: r.error });
      }
    });
  };

  const liveCount = notices.filter((n) => isActive(n, today)).length;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Scheduled notices"
          subtitle={`Each notice shows on the site only between its start and end dates (site time), then turns off on its own. ${liveCount ? `${liveCount} showing now.` : "None showing right now."}`}
          action={canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              <Select value={presetKey} onChange={(e) => setPresetKey(e.target.value)} className="min-w-[180px]">
                <option value="">Add a ready message…</option>
                {data.presets.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
              </Select>
              <Button size="sm" variant="secondary" onClick={addPreset} disabled={!presetKey}><Calendar className="h-3.5 w-3.5" />Add</Button>
              <Button size="sm" variant="primary" onClick={addBlank}><Plus className="h-3.5 w-3.5" />New notice</Button>
            </div>
          ) : undefined}
        />
      </Card>

      {notices.length === 0 && (
        <Card className="px-5 py-8 text-center">
          <p className="text-[0.875rem] text-ink-muted">No notices yet. Add a ready-made message or start a new one — it will show on the site only during the dates you set.</p>
        </Card>
      )}

      {notices.map((n) => {
        const active = isActive(n, today);
        return (
          <Card key={n.id} className="overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[0.8125rem] font-medium text-ink">
                  <input type="checkbox" checked={n.enabled} disabled={!canManage} onChange={(e) => edit(n.id, { enabled: e.target.checked })} className="h-4 w-4 accent-brand-500" />
                  {n.enabled ? "On" : "Off"}
                </label>
                <Badge tone={active ? "green" : n.enabled ? "amber" : "neutral"}>{scheduleLabel(n, today)}</Badge>
              </div>
              {canManage && <button onClick={() => remove(n.id)} className="inline-flex items-center gap-1 text-[0.75rem] text-ink-muted hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" />Remove</button>}
            </div>

            <div className="space-y-4 px-5 py-4">
              <Preview n={n} />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor={`t-${n.id}`}>Headline</Label>
                  <Input id={`t-${n.id}`} value={n.title} disabled={!canManage} maxLength={120} placeholder="e.g. Christmas and New Year hours" onChange={(e) => edit(n.id, { title: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor={`b-${n.id}`}>Message</Label>
                  <Textarea id={`b-${n.id}`} value={n.body} disabled={!canManage} rows={3} maxLength={600} placeholder="The message visitors see." onChange={(e) => edit(n.id, { body: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor={`s-${n.id}`} hint="Leave blank to show from now">Start date</Label>
                  <Input id={`s-${n.id}`} type="date" value={n.start} disabled={!canManage} onChange={(e) => edit(n.id, { start: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor={`e-${n.id}`} hint="Turns off the morning after">End date</Label>
                  <Input id={`e-${n.id}`} type="date" value={n.end} disabled={!canManage} onChange={(e) => edit(n.id, { end: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor={`st-${n.id}`}>Colour</Label>
                  <Select id={`st-${n.id}`} value={n.style} disabled={!canManage} onChange={(e) => edit(n.id, { style: e.target.value as NoticeStyle })}>
                    {STYLES.map((s) => <option key={s} value={s}>{STYLE_LABEL[s]}</option>)}
                  </Select>
                </div>
                <div className="flex items-end">
                  <label className="inline-flex cursor-pointer items-center gap-2 pb-2 text-[0.8125rem] text-ink">
                    <input type="checkbox" checked={n.dismissible} disabled={!canManage} onChange={(e) => edit(n.id, { dismissible: e.target.checked })} className="h-4 w-4 accent-brand-500" />
                    Visitors can close it
                  </label>
                </div>
                <div>
                  <Label htmlFor={`lt-${n.id}`} hint="Optional">Link text</Label>
                  <Input id={`lt-${n.id}`} value={n.link_text} disabled={!canManage} maxLength={60} placeholder="e.g. See our hours" onChange={(e) => edit(n.id, { link_text: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor={`lu-${n.id}`} hint="Optional">Link address</Label>
                  <Input id={`lu-${n.id}`} type="url" value={n.link_url} disabled={!canManage} placeholder="https://…" onChange={(e) => edit(n.id, { link_url: e.target.value })} />
                </div>
              </div>
            </div>
          </Card>
        );
      })}

      {canManage && (
        <div className="flex items-center gap-3">
          <Button variant="primary" onClick={save} disabled={saving}>{saving ? <><Loader2 className="h-4 w-4 animate-spin" />Saving…</> : "Save to the site"}</Button>
          {msg && <span className={`text-[0.8125rem] ${msg.ok ? "text-emerald-600" : "text-rose-600"}`}>{msg.text}</span>}
        </div>
      )}
    </div>
  );
}
