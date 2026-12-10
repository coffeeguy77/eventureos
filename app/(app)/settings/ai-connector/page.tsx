import { headers } from "next/headers";
import { requireOrg } from "@/lib/context";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";
import { fmtDateTime } from "@/lib/format";
import { revokeAiApp } from "./actions";

export const metadata = { title: "AI connector" };

export default async function AiConnectorPage() {
  const { supabase, org } = await requireOrg();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "www.eventureos.com.au";
  const address = `https://${host}/api/mcp`;
  const { data: grants, error } = await supabase.auth.oauth.listGrants();

  return (
    <div className="space-y-5">
      <PageHeader title="AI connector" subtitle="Let Claude (or another AI app) read and work in EventureOS as you." />
      <Card>
        <CardHeader title="Connector address" subtitle="In Claude, add a custom connector with this address, then sign in and press Allow." />
        <div className="px-5 pb-5">
          <code className="block break-all rounded-lg bg-canvas px-3 py-2 text-[0.8125rem] text-ink ring-1 ring-inset ring-line">{address}</code>
          <p className="mt-3 text-[0.8125rem] text-ink-muted">
            Only owners, admins and managers can connect. The AI app sees the same businesses and records you do, and every change it makes is
            recorded in the history as yours, marked “via Claude”.
          </p>
        </div>
      </Card>
      <Card>
        <CardHeader title="Connected AI apps" subtitle="Apps you've allowed with your EventureOS login." />
        <div className="px-5 pb-5">
          {error ? (
            <p className="text-[0.8125rem] text-ink-muted">Couldn&apos;t load connected apps: {error.message}. The sign-in server may not be switched on yet.</p>
          ) : !grants?.length ? (
            <p className="text-[0.8125rem] text-ink-muted">None yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {grants.map((g) => (
                <li key={g.client.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-[0.8438rem] font-medium text-ink">{g.client.name || g.client.id}</p>
                    <p className="text-[0.75rem] text-ink-muted">Allowed {fmtDateTime(g.granted_at, org.timezone)}{g.scopes?.length ? ` · ${g.scopes.join(", ")}` : ""}</p>
                  </div>
                  <form action={revokeAiApp}>
                    <input type="hidden" name="client_id" value={g.client.id} />
                    <input type="hidden" name="client_name" value={g.client.name ?? ""} />
                    <button className={buttonClass("danger", "sm", "w-full sm:w-auto")}>Disconnect</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}
