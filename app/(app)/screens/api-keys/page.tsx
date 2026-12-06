import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { listApiKeys } from "@/lib/screens/api-keys";
import { PageHeader } from "@/components/ui/page-header";
import { ApiKeysPanel } from "@/components/screens/api-keys-panel";
import { createApiKey, revokeApiKey } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Screens API keys" };

export default async function ApiKeysPage() {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") redirect("/dashboard");

  const keys = await listApiKeys(supabase, org.id);
  const canManage = role === "owner" || role === "admin" || role === "manager";

  return (
    <>
      <div className="mb-3">
        <Link
          href="/screens"
          className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-ink-muted hover:text-ink"
        >
          <ChevronLeft className="h-4 w-4" />
          All screens
        </Link>
      </div>
      <PageHeader
        eyebrow="Screens"
        title="External ingest API keys"
        subtitle="Keys for other systems — Roastery OS, Zapier, scripts — to push live feeds and fire pulses onto your screens."
      />

      <ApiKeysPanel
        keys={keys.map((k) => ({
          id: k.id,
          label: k.label,
          keyPrefix: k.key_prefix,
          scopes: k.scopes,
          createdAt: k.created_at,
          lastUsedAt: k.last_used_at,
          revokedAt: k.revoked_at,
        }))}
        canManage={canManage}
        actions={{ createApiKey, revokeApiKey }}
      />
    </>
  );
}
