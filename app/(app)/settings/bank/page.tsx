import Link from "next/link";
import { canManage, requireOrg } from "@/lib/context";
import { readBankAccounts } from "@/lib/accounts/core";
import { BankAccountsForm } from "@/components/accounts/bank-accounts-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bank accounts" };

/** The bank accounts customers pay into, and which kinds of work each one takes. */
export default async function BankSettingsPage() {
  const { supabase, org, role } = await requireOrg();
  const { data: o } = await supabase.from("organisations").select("settings").eq("id", org.id).single();
  return (
    <div className="space-y-4">
      <BankAccountsForm initial={readBankAccounts(o?.settings)} canEdit={canManage(role)} business={org.name} />
      <p className="px-1 text-[0.8125rem] text-ink-muted">Fees on overdue invoices and your terms and conditions are in <Link href="/accounts/terms" className="font-medium text-brand-700 hover:underline">Accounts → Fees &amp; terms</Link>.</p>
    </div>
  );
}
