import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MCP_ROLES } from "@/lib/mcp/context";
import { buttonClass } from "@/components/ui/button";
import { approve, deny } from "./actions";

export const metadata = { title: "Connect an AI app" };
export const dynamic = "force-dynamic";

const ACCESS = [
  "Read your businesses' enquiries, events, customers, quotes, invoices, payments, tasks, calendar, support tickets and history",
  "Read and search email in the Gmail accounts connected to EventureOS",
  "Add notes and tasks, log and update enquiries, turn enquiries into events and add notes to support tickets",
  "Send email replies from your connected Gmail — Claude asks you before it sends",
];

export default async function ConsentPage({ searchParams }: { searchParams: Promise<{ authorization_id?: string; error?: string }> }) {
  const sp = await searchParams;
  const id = sp.authorization_id ?? "";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/oauth/consent?authorization_id=${id}`)}`);

  if (!id) {
    return <Message title="Nothing to approve" body="This page opens when an AI app such as Claude asks to connect to EventureOS. Start the connection again from the app." />;
  }

  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
  if (error || !data) {
    return <Message title="This request has expired" body={`Start the connection again from the AI app. (${error?.message ?? "No details"})`} />;
  }
  // Already approved earlier for the same access: carry straight on
  if (!("authorization_id" in data)) redirect(data.redirect_url);

  const { data: rows } = await supabase
    .from("organisation_users")
    .select("role, organisation:organisations(name, slug, status)")
    .eq("user_id", user.id)
    .eq("status", "active");
  const orgs = ((rows ?? []) as unknown as { role: string; organisation: { name: string; slug: string; status: string } | null }[])
    .filter((r) => r.organisation?.status === "active" && (MCP_ROLES as readonly string[]).includes(r.role))
    .map((r) => ({ ...r.organisation!, role: r.role }));

  const appName = data.client.name || "An AI app";
  let callbackHost = "";
  try { callbackHost = new URL(data.redirect_uri).host; } catch { /* shown blank */ }

  return (
    <>
      <h1 className="text-[1.25rem] font-semibold tracking-tight lg:text-[1.375rem]">Allow {appName} to use EventureOS?</h1>
      <p className="mt-1 text-[0.8438rem] text-ink-muted lg:mt-1.5">
        Signed in as <span className="font-medium text-ink">{data.user.email}</span>. {appName} will act as you, only in the businesses below.
      </p>

      {sp.error && (
        <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-[0.8125rem] text-rose-700 ring-1 ring-inset ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30">
          {sp.error === "role" ? "Only an owner, admin or manager of a business can connect an AI app." : `That didn't work: ${sp.error}`}
        </p>
      )}

      <div className="mt-5 rounded-xl bg-canvas p-4 ring-1 ring-inset ring-line">
        <p className="text-[0.75rem] font-semibold uppercase tracking-wide text-ink-muted">Businesses</p>
        {orgs.length ? (
          <ul className="mt-2 space-y-1 text-[0.8438rem] text-ink">
            {orgs.map((o) => <li key={o.slug}>{o.name} <span className="text-ink-muted">· {o.slug} · {o.role}</span></li>)}
          </ul>
        ) : (
          <p className="mt-2 text-[0.8438rem] text-ink-muted">None — you need to be an owner, admin or manager of a business.</p>
        )}
        <p className="mt-4 text-[0.75rem] font-semibold uppercase tracking-wide text-ink-muted">What it can do</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.8125rem] text-ink">
          {ACCESS.map((a) => <li key={a}>{a}</li>)}
        </ul>
      </div>

      <p className="mt-4 text-[0.8125rem] text-ink-muted">
        After you allow it, you&apos;ll be sent back to <span className="font-medium text-ink">{callbackHost || "the app"}</span>. You can disconnect it any time in Settings → AI connector.
      </p>

      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <form action={deny}>
          <input type="hidden" name="authorization_id" value={data.authorization_id} />
          <button className={buttonClass("secondary", "md", "w-full sm:w-auto")}>Don&apos;t allow</button>
        </form>
        <form action={approve}>
          <input type="hidden" name="authorization_id" value={data.authorization_id} />
          <button disabled={!orgs.length} className={buttonClass("primary", "md", "w-full sm:w-auto")}>Allow</button>
        </form>
      </div>
    </>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <>
      <h1 className="text-[1.25rem] font-semibold tracking-tight lg:text-[1.375rem]">{title}</h1>
      <p className="mt-2 text-[0.8438rem] text-ink-muted">{body}</p>
    </>
  );
}
