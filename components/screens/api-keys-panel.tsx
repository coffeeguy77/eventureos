"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, Copy, Key, Plus, Trash2 } from "lucide-react";
import type { CreateApiKeyResult } from "@/app/(app)/screens/actions";

type Row = {
  id: string;
  label: string;
  keyPrefix: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
};

type Actions = {
  createApiKey: (fd: FormData) => Promise<CreateApiKeyResult>;
  revokeApiKey: (fd: FormData) => Promise<void>;
};

/**
 * API keys for the Screens external-ingest endpoint. Shows the current keys (never the secret —
 * only the prefix), plus a form to mint new ones. When a key is created the plaintext is shown
 * exactly once; after that the UI lets you delete/revoke but never read it again.
 */
export function ApiKeysPanel({ keys, canManage, actions }: { keys: Row[]; canManage: boolean; actions: Actions }) {
  const [label, setLabel] = useState("");
  const [isPending, startTransition] = useTransition();
  const [created, setCreated] = useState<{ fullKey: string; label: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onCreate(fd: FormData) {
    setError(null);
    const r = await actions.createApiKey(fd);
    if (r.ok) {
      setCreated({ fullKey: r.full_key, label: r.label });
      setLabel("");
    } else {
      setError(r.error);
    }
  }

  async function copyFull() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.fullKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="grid gap-5">
      {/* Create form */}
      {canManage && (
        <form
          action={(fd) => startTransition(() => void onCreate(fd))}
          className="rounded-xl border border-line bg-surface p-4 sm:p-5"
        >
          <div className="mb-1 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
            <Key className="h-3.5 w-3.5" />
            Create key
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label className="grid flex-1 gap-1.5 sm:min-w-[320px]">
              <span className="text-[0.75rem] font-medium text-ink-muted">Label (shown in this list only)</span>
              <input
                name="label"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                maxLength={60}
                placeholder="Roastery OS integration"
                className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={isPending || !label.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-[0.875rem] font-semibold text-canvas hover:opacity-90 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Create key
            </button>
          </div>
          {error && <p className="mt-2 text-[0.8125rem] font-medium text-red-500">{error}</p>}
        </form>
      )}

      {/* One-time secret display */}
      {created && (
        <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-500" />
            <div className="flex-1">
              <div className="text-[0.9375rem] font-semibold text-ink">Copy this key now — it won't be shown again</div>
              <p className="mt-1 text-[0.8125rem] text-ink-muted">
                Label: <span className="font-semibold text-ink">{created.label}</span>. Store this somewhere safe (a
                password manager or the receiving system's config). You can always revoke it later.
              </p>
              <div className="mt-3 flex flex-wrap items-stretch gap-2">
                <input
                  readOnly
                  value={created.fullKey}
                  className="min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-[0.8125rem] text-ink focus:outline-none"
                />
                <button
                  type="button"
                  onClick={copyFull}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 text-[0.8125rem] font-medium text-ink hover:bg-surface"
                >
                  <Copy className="h-4 w-4" />
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={() => setCreated(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 text-[0.8125rem] font-medium text-ink-muted hover:text-ink"
                >
                  I've saved it
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* List */}
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="mb-3 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
          Keys · {keys.filter((k) => !k.revokedAt).length} active
        </div>
        {keys.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line/60 px-3 py-6 text-center text-[0.8125rem] text-ink-faint">
            No keys yet.
          </div>
        ) : (
          <ul className="grid gap-2">
            {keys.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-canvas p-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[0.9375rem] font-semibold text-ink">{k.label}</span>
                    {k.revokedAt && (
                      <span className="rounded-sm bg-red-500/20 px-1.5 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wider text-red-500">
                        Revoked
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[0.75rem] font-mono text-ink-muted">{k.keyPrefix}…</div>
                  <div className="mt-0.5 text-[0.6875rem] text-ink-faint">
                    {k.scopes.join(" · ")} · created {new Date(k.createdAt).toLocaleDateString("en-AU")} ·{" "}
                    {k.lastUsedAt ? `last used ${new Date(k.lastUsedAt).toLocaleString("en-AU")}` : "never used"}
                  </div>
                </div>
                {canManage && !k.revokedAt && (
                  <form
                    action={actions.revokeApiKey}
                    onSubmit={(e) => {
                      if (!confirm(`Revoke "${k.label}"? Anything using this key will stop working.`)) e.preventDefault();
                    }}
                  >
                    <input type="hidden" name="id" value={k.id} />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-surface px-2.5 py-1.5 text-[0.75rem] font-medium text-red-500/90 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Revoke
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* How-to */}
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="mb-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">How to use it</div>
        <p className="text-[0.8125rem] text-ink-muted">
          POST JSON to{" "}
          <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[0.8125rem] text-ink">
            https://www.eventureos.com.au/api/screens/ingest
          </code>
          {" "}with header{" "}
          <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[0.8125rem] text-ink">
            x-eventureos-key: eok_…
          </code>
          . Body is either a feed update or a pulse. Both examples:
        </p>
        <pre className="mt-3 overflow-auto rounded-lg border border-line bg-canvas p-3 text-[0.75rem] text-ink">{`// feed — updates a value row for the whole org
POST /api/screens/ingest
{
  "type": "feed",
  "kind": "coffee_of_the_day",
  "title": "Coffee of the day",
  "value_short": "Ethiopian Gedeb",
  "value_long": "Blueberry, jasmine, cold peach"
}

// pulse — brief flash on every screen (or specific ones via screen_ids)
POST /api/screens/ingest
{
  "type": "pulse",
  "kind": "roast",
  "message": "First crack · Colombian Supremo",
  "detail": "12 min in",
  "ttl_ms": 8000
}`}</pre>
      </div>
    </div>
  );
}
