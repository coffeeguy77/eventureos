import Link from "next/link";
import { canManage, requireOrg } from "@/lib/context";
import { Card, EmptyState } from "@/components/ui/card";
import { AddProductButton, ProductsEditor, type ProductRow } from "@/components/wholesale/products-editor";
import { readDefaultFavourites } from "@/lib/wholesale/favourites";
import { CategoriesEditor, PriceGroupsEditor } from "@/components/wholesale/lists-editor";
import { mergeNames, readWholesale } from "@/lib/wholesale/settings";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

const VIEWS = [{ k: "products", label: "Products" }, { k: "categories", label: "Categories" }, { k: "groups", label: "Price groups" }] as const;

export default async function WholesaleProductsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const sp = await searchParams;
  const view = VIEWS.find((v) => v.k === sp.view)?.k ?? "products";
  const { supabase, org, role } = await requireOrg();
  const ws = readWholesale(org.settings);
  const [{ data: ps }, { data: gp }, { data: cs }] = await Promise.all([
    supabase.from("wholesale_products").select("id, sku, name, description, category, unit_price, tax_rate, weight_kg, min_qty, active, position, image_url, sold_out").eq("organisation_id", org.id).order("active", { ascending: false }).order("category").order("position"),
    supabase.from("wholesale_group_prices").select("product_id, price_group, unit_price").eq("organisation_id", org.id),
    supabase.from("wholesale_customers").select("price_group").eq("organisation_id", org.id).not("price_group", "is", null),
  ]);
  const groupRows = (gp ?? []) as { product_id: string; price_group: string; unit_price: number }[];
  const customerGroups = ((cs ?? []) as { price_group: string | null }[]).map((c) => c.price_group);
  const groups = mergeNames(ws.priceGroups, groupRows.map((g) => g.price_group), customerGroups);
  const rows: ProductRow[] = ((ps ?? []) as { id: string; sku: string | null; name: string; description: string | null; category: string | null; unit_price: number; tax_rate: number; weight_kg: number | null; min_qty: number; active: boolean; image_url: string | null; sold_out: boolean | null }[]).map((p) => ({
    ...p, sold_out: !!p.sold_out, unit_price: Number(p.unit_price), tax_rate: Number(p.tax_rate), weight_kg: p.weight_kg == null ? null : Number(p.weight_kg),
    groupPrices: Object.fromEntries(groupRows.filter((g) => g.product_id === p.id).map((g) => [g.price_group, Number(g.unit_price)])),
  }));
  const categories = mergeNames(ws.categories, rows.map((r) => r.category));
  const edit = canManage(role);

  let body: React.ReactNode;
  if (view === "categories") {
    body = <CategoriesEditor canEdit={edit} rows={categories.map((name) => ({ name, products: rows.filter((r) => (r.category ?? "").toLowerCase() === name.toLowerCase()).length }))} />;
  } else if (view === "groups") {
    body = <PriceGroupsEditor canEdit={edit} currency={org.currency}
      rows={groups.map((name) => ({ name, customers: customerGroups.filter((g) => g === name).length, prices: groupRows.filter((g) => g.price_group === name).length }))}
      products={rows.map((r) => ({ id: r.id, name: r.name, category: r.category ?? null, unit_price: r.unit_price, active: r.active, groupPrices: r.groupPrices }))} />;
  } else {
    body = rows.length === 0 && !edit ? <Card><EmptyState title="No products yet" /></Card> : <ProductsEditor orgId={org.id} rows={rows} groups={groups} categories={categories} canEdit={edit} defaultFavs={readDefaultFavourites(org.settings)} />;
  }
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[1.875rem] font-bold tracking-tight text-ink sm:text-[2.5rem]">Products &amp; prices</h1>
          <p className="mt-1 max-w-2xl text-[0.9375rem] text-ink-muted">Your wholesale catalogue, prices before GST and what customers can see. Weights add up the kilos to roast and set how many box labels an order needs.</p>
        </div>
        {edit && view === "products" && <AddProductButton />}
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <Link key={v.k} href={v.k === "products" ? "/wholesale/products" : `/wholesale/products?view=${v.k}`} aria-current={v.k === view ? "page" : undefined}
            className={cn("inline-flex h-10 items-center rounded-full px-5 text-[0.875rem] font-medium", v.k === view ? "bg-ink text-surface" : "bg-surface text-ink ring-1 ring-line-strong hover:bg-zinc-50")}>{v.label}</Link>
        ))}
      </div>
      {body}
    </div>
  );
}
