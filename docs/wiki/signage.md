# Signage showroom and quoting

A database-driven product showroom and quoting system for sign, print and 3D printing work, part of the **Printing**
app (switch it on per business). Web Culture sells to businesses; Bean Culture uses it for event and exhibition printing.
It is separate from the event quoting (and its AI) — no code or tables are shared.

## Where things are
| Area | Path |
|---|---|
| Customer showroom | `/signage/<business>` (on the business's own domain: `/signage`), `/signage/<business>/<category>`, `/<category>/<product>`, `/quote` |
| Catalogue admin (on/off at every level, icons, photos, SEO, order) | Printing → Signage catalogue (`/printing/catalogue`) |
| Price books (draft → check → publish; versions kept) | `/printing/prices` |
| 3D printers (Prusa MK4, Bambu Lab X1 Carbon) | `/printing/machines` |
| Annual price review | `/printing/review` |
| Public API (shared with other sites, e.g. a LeadPages signage site) | `/api/public/signage/<business>/catalog`, `/product/<slug>`, `/quote`, `/submit`, `/done`, `/model`, `/slice` |
| Pricing engines (pure, tested) | `lib/signage/engines.ts` (+ `engines.test.ts`) |
| Seed catalogue (18 categories, 82 products) | `lib/signage/data/catalogue.json`, loaded by `sg_seed_catalogue()` |
| Slicing service | `services/signage-slicer` (Railway) |

## Rules
- Customers are only ever quoted from the **published** price book, and only from prices marked **checked**. Anything
  unchecked or unpriced becomes "we'll confirm" — never a guessed number.
- Quote modes per product: instant, estimate (a range), manual (we'll quote).
- Every quote line stores the price book it was priced from and a frozen copy of its lines.
- Submitting creates a **print job** (never an event or enquiry) with the priced lines as extras, the details, and the
  artwork via one-time upload links; the business is notified (`printing.new`).
- Other websites can call the API only when listed in Catalogue → Showroom settings → allowed websites.

## Tables (0135)
`sg_categories`, `sg_subcategories`, `sg_products`, `sg_options`, `sg_price_versions`, `sg_prices`, `sg_quotes`,
`sg_quote_lines`, `sg_machines`, `sg_slices`, `sg_reviews`. Staff read, managers write (RLS); the public side goes
through the server with the service key. `print_price_items` / `print_price_categories` are untouched; their rows were
copied into price book 1 and Prices can bring later changes across.

## Environment
- `SIGNAGE_SLICER_URL`, `SIGNAGE_SLICER_KEY` — the slicing service (until set, 3D jobs are "we'll quote you").
- `ANTHROPIC_API_KEY` (already used) — the annual review's web research. Optional `SIGNAGE_REVIEW_MODEL`.
