import "server-only";
import type { SyncContext } from "@/lib/integrations/runtime";
import { xeroGet } from "@/lib/integrations/xero";

/**
 * xeroGet, kept under Xero's limit of 60 calls a minute per organisation (Business Sales pulls up to 3 years of
 * invoices, bank transactions and bills in one go). Calls are spaced so no more than 50 land in any 60 seconds.
 */
const recent = new Map<string, number[]>();
export async function xeroGetPaced<T>(ctx: SyncContext, path: string, params: Record<string, string> = {}): Promise<T> {
  const key = ctx.org.id;
  const now = Date.now();
  const list = (recent.get(key) ?? []).filter((t) => now - t < 60_000);
  if (list.length >= 50) await new Promise((r) => setTimeout(r, 60_000 - (now - list[0]) + 250));
  list.push(Date.now());
  recent.set(key, list.filter((t) => Date.now() - t < 60_000));
  return xeroGet<T>(ctx, path, params) as Promise<T>;
}
