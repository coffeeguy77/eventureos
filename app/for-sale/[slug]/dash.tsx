"use client";

import { useMemo, useState } from "react";
import type { PublicDash, PublicYear } from "@/lib/sales/public";
import s from "./sale.module.css";

const money = (n: number) => `$${(Math.round(n) || 0).toLocaleString("en-AU")}`;   // "|| 0": no "$-0"
const num = (n: number) => Math.round(n).toLocaleString("en-AU");
const monthShort = (m: string) => new Date(`${m}T12:00:00Z`).toLocaleDateString("en-AU", { month: "short", timeZone: "UTC" });
const span = (from: string, to: string) => `${new Date(`${from}T12:00:00Z`).toLocaleDateString("en-AU", { month: "long", year: "numeric", timeZone: "UTC" })} to ${new Date(`${to}T12:00:00Z`).toLocaleDateString("en-AU", { month: "long", year: "numeric", timeZone: "UTC" })}`;

/** How each figure reads in the band: the number, then what it is. */
function show(k: string, v: number | string): [string, string] {
  switch (k) {
    case "coffees": return [num(Number(v)), "coffees poured"];
    case "coffee_sales": return [money(Number(v)), "in coffee sales"];
    case "sales": return [money(Number(v)), "total sales, ex GST"];
    case "orders": return [num(Number(v)), "customers served"];
    case "avg_sale": return [`$${Number(v).toFixed(2)}`, "average sale"];
    case "per_day": return [money(Number(v)), "on an average trading day"];
    case "best_day": return [String(v), "is the busiest day"];
    case "coffees_per_day": return [num(Number(v)), "coffees a trading day"];
    default: return [String(v), k];
  }
}
// total sales (Square + Xero income) leads
const ORDER = ["sales", "coffees", "coffee_sales", "orders", "coffees_per_day", "per_day", "avg_sale", "best_day"];

type Pnl = NonNullable<PublicYear["pnl"]>;
/** The P&L with the buyer's choices: areas left out (their income and costs come off) and jobs they'll do (wages added back). */
function view(p: Pnl, off: Set<string>, back: Set<string>) {
  const inc = (a: string) => !a || !off.has(a.toLowerCase());
  if (!p.byArea) return { ...p, gross: p.sales - p.cogs, adds: (p.addbacks ?? []).map((a) => ({ label: a.label, amount: a.amount })), adjusted: p.adjusted ?? p.profit, wagesBy: p.wagesBy ?? [] };
  const t = p.byArea.filter((a) => inc(a.area)).reduce((o, a) => ({ sales: o.sales + a.income, cogs: o.cogs + a.cogs, wages: o.wages + a.wages, overheads: o.overheads + a.overheads }), { sales: 0, cogs: 0, wages: 0, overheads: 0 });
  const profit = t.sales - t.cogs - t.wages - t.overheads;
  const tags = new Map<string, number>();
  for (const w of p.wagesBy ?? []) if (inc(w.area)) tags.set(w.label, (tags.get(w.label) ?? 0) + w.amount);
  const adds = [
    ...[...tags.entries()].filter(([l]) => back.has(l)).map(([l, amount]) => ({ label: `${l} wages`, amount })),
    ...(p.addbacks ?? []).filter((a) => a.kind === "expense" && inc(a.area)).map((a) => ({ label: a.label, amount: a.amount })),
  ].filter((a) => a.amount > 0);
  return { ...p, ...t, profit, gross: t.sales - t.cogs, margin: t.sales > 0 ? Math.round((profit / t.sales) * 1000) / 10 : null, adds, adjusted: profit + adds.reduce((x, a) => x + a.amount, 0),
    wagesBy: [...tags.entries()].map(([label, amount]) => ({ label, amount, addback: back.has(label), area: "" })).filter((w) => Math.abs(w.amount) >= 0.5).sort((a, b) => b.amount - a.amount) };
}

export function SaleDashboard({ dash, unlocked }: { dash: PublicDash; unlocked: boolean }) {
  const [i, setI] = useState(0);
  const areas = useMemo(() => [...new Set(dash.years.flatMap((yy) => (yy.pnl?.byArea ?? []).map((a) => a.area)).filter(Boolean))], [dash.years]);
  const tags = useMemo(() => [...new Set(dash.years.flatMap((yy) => (yy.pnl?.wagesBy ?? []).map((w) => w.label)))], [dash.years]);
  const [off, setOff] = useState<Set<string>>(new Set());
  const [back, setBack] = useState<Set<string>>(() => new Set(dash.years.flatMap((yy) => (yy.pnl?.wagesBy ?? []).filter((w) => w.addback).map((w) => w.label))));
  const flip = (set: Set<string>, v: string) => { const n = new Set(set); if (n.has(v)) n.delete(v); else n.add(v); return n; };
  const y = dash.years[i];
  if (!y) return null;
  const pv = y.pnl ? view(y.pnl, off, back) : null;
  const p0 = dash.years[0]?.pnl ? view(dash.years[0].pnl, off, back) : null;
  const val = dash.valuation && p0 ? (() => {
    const manual = dash.valuation.manual ?? [];
    const addbacks = [...manual, ...p0.adds];
    const adjusted = p0.profit + addbacks.reduce((x, a) => x + a.amount, 0);
    return { ...dash.valuation, profit: p0.profit, addbacks, adjusted, value: Math.max(0, adjusted) * dash.valuation.multiple + dash.valuation.equipment };
  })() : dash.valuation;
  const figs = ORDER.filter((k) => y.figures[k as keyof typeof y.figures] !== undefined).map((k) => [k, ...show(k, y.figures[k as keyof typeof y.figures]!)] as [string, string, string]);
  const [lead, ...rest] = figs;
  return (
    <>
      {figs.length > 0 && (
        <section className={s.band} aria-label="The numbers">
          <div className={s.wrap}>
            {dash.headline && <p className={s.bandHead}>{dash.headline}</p>}
            {dash.years.length > 1 && (
              <div className={s.years} role="tablist" aria-label="Choose a year">
                {dash.years.map((yy, j) => <button key={yy.from} type="button" role="tab" aria-selected={j === i} className={j === i ? s.yearOn : s.year} onClick={() => setI(j)}>{yy.label}{yy.complete ? "" : " (part year)"}</button>)}
              </div>
            )}
            <p className={s.bandSpan}>{span(y.from, y.to)}, from the point-of-sale system{y.breakdown ? " and invoices in Xero" : ""}</p>
            {lead && <div className={s.lead}><span className={s.leadNum}>{lead[1]}</span><span className={s.leadLab}>{lead[2]}</span></div>}
            {lead?.[0] === "sales" && y.breakdown && (
              <dl className={s.split} aria-label="Where the sales come from">
                {y.breakdown.square > 0 && <div><dt>Point of sale (Square)</dt><dd>{money(y.breakdown.square)}</dd></div>}
                {y.breakdown.lines.map((x) => <div key={x.name}><dt>{x.name}</dt><dd>{money(x.total)}</dd></div>)}
              </dl>
            )}
            {rest.length > 0 && <dl className={s.bandFigs}>{rest.map(([k, v, l]) => <div key={k}><dd className={s.bandNum}>{v}</dd><dt className={s.bandLab}>{l}</dt></div>)}</dl>}
          </div>
        </section>
      )}

      {unlocked && (y.charts || y.pnl) && (
        <div className={s.wrap}>
          {y.charts && y.charts.months.length > 0 && (
            <section className={s.sec}>
              <div><h2 className={s.secTitle}>Month by month</h2><p className={s.secSub}>Sales ex GST, point of sale and invoices; the line is coffees poured.</p></div>
              <MonthChart months={y.charts.months} />
            </section>
          )}
          {pv && (areas.length > 0 || tags.length > 0) && (
            <section className={s.sec}>
              <div><h2 className={s.secTitle}>Make it yours</h2><p className={s.secSub}>See the numbers for the business you&apos;d run. The profit and loss and the valuation change as you choose.</p></div>
              <div>
                {areas.length > 0 && (
                  <fieldset className={s.choiceGroup}><legend>Parts of the business to include</legend>
                    <div className={s.choices}>{areas.map((a) => <label key={a} className={s.choice}><input type="checkbox" checked={!off.has(a.toLowerCase())} onChange={() => setOff(flip(off, a.toLowerCase()))} />{a}</label>)}</div>
                  </fieldset>
                )}
                {tags.length > 0 && (
                  <fieldset className={s.choiceGroup}><legend>Jobs you&apos;ll do yourself (their wages are added back)</legend>
                    <div className={s.choices}>{tags.map((t) => <label key={t} className={s.choice}><input type="checkbox" checked={back.has(t)} onChange={() => setBack(flip(back, t))} />{t} wages</label>)}</div>
                  </fieldset>
                )}
                {areas.length > 0 && <p className={s.note}>Leaving a part out takes off its income and the costs and wages that belong to it. Costs shared by the whole business stay.</p>}
              </div>
            </section>
          )}
          {pv && (
            <section className={s.sec}>
              <div><h2 className={s.secTitle}>Profit and loss</h2><p className={s.secSub}>{span(y.from, y.to)}. Sales from Square and invoices in Xero; costs from the suppliers in Xero; wages from payroll and the standard crew.</p></div>
              <div className={s.tableWrap}><table className={s.table}><tbody>
                {([["Sales", pv.sales], ["Cost of goods", -pv.cogs], ["Gross profit", pv.gross], ["Wages and super", -pv.wages], ["Overheads", -pv.overheads], ["Profit", pv.profit]] as [string, number][]).map(([l, v]) => (
                  <tr key={l}><td>{l === "Profit" || l === "Gross profit" ? <b>{l}</b> : l}</td><td className={s.num}>{l === "Profit" || l === "Gross profit" ? <b>{v < 0 ? `−${money(-v)}` : money(v)}</b> : v < 0 ? `−${money(-v)}` : money(v)}</td></tr>
                ))}
                {pv.margin != null && <tr><td>Profit margin</td><td className={s.num}>{pv.margin}%</td></tr>}
                {pv.adds.map((a) => <tr key={a.label}><td>Add back: {a.label}</td><td className={s.num}>{money(a.amount)}</td></tr>)}
                {pv.adds.length > 0 && <tr><td><b>Adjusted profit</b></td><td className={s.num}><b>{pv.adjusted < 0 ? `−${money(-pv.adjusted)}` : money(pv.adjusted)}</b></td></tr>}
              </tbody></table></div>
              {pv.wagesBy.length > 0 && (
                <div className={s.tableWrap}><table className={s.table}>
                  <thead><tr><th>Wages</th><th className={s.num}>With super</th></tr></thead>
                  <tbody>{pv.wagesBy.map((w) => <tr key={w.label}><td>{w.label} wages{w.addback ? " (added back)" : ""}</td><td className={s.num}>{money(w.amount)}</td></tr>)}</tbody>
                </table></div>
              )}
            </section>
          )}
          {dash.crew && dash.crew.length > 0 && (
            <section className={s.sec}>
              <div><h2 className={s.secTitle}>The team it takes</h2><p className={s.secSub}>The standard crew, with super. Names are kept private.</p></div>
              <div className={s.tableWrap}><table className={s.table}>
                <thead><tr><th>Role</th><th className={s.num}>People</th><th className={s.num}>A year</th></tr></thead>
                <tbody>{dash.crew.map((c, j) => <tr key={j}><td>{c.role}{c.addback ? " (addback)" : ""}</td><td className={s.num}>{c.headcount}</td><td className={s.num}>{money(c.yearly)}</td></tr>)}</tbody>
              </table></div>
            </section>
          )}
          {y.charts && (
            <section className={s.sec}>
              <div><h2 className={s.secTitle}>What sells</h2><p className={s.secSub}>By Square category, and the ten best sellers by number sold.</p></div>
              <div className={s.twoCol}>
                <Bars rows={y.charts.categories.map((c) => ({ label: c.category, value: c.sales }))} fmt={money} />
                <ol className={s.topList}>{y.charts.bestSellers.map((b) => <li key={b.item}><span>{b.item}</span><span className={s.topNum}>{num(b.qty)}</span></li>)}</ol>
              </div>
            </section>
          )}
          {y.charts && (
            <section className={s.sec}>
              <div><h2 className={s.secTitle}>The week</h2><p className={s.secSub}>Average sales on each day of the week.</p></div>
              <Bars rows={y.charts.weekdays.map((w) => ({ label: w.label, value: w.avg }))} fmt={money} />
            </section>
          )}
          {val && (
            <section className={s.sec}>
              <div><h2 className={s.secTitle}>Valuation</h2><p className={s.secSub}>Adjusted profit for the last 12 months, times the multiple, plus the plant and equipment included.</p></div>
              <div>
                <div className={s.valFig}>{money(val.value)}</div>
                <div className={s.tableWrap}><table className={s.table}><tbody>
                  <tr><td>Profit, last 12 months</td><td className={s.num}>{money(val.profit)}</td></tr>
                  {val.addbacks.map((a) => <tr key={a.label}><td>Add back: {a.label}</td><td className={s.num}>{money(a.amount)}</td></tr>)}
                  <tr><td><b>Adjusted profit</b></td><td className={s.num}><b>{money(val.adjusted)}</b></td></tr>
                  <tr><td>× {val.multiple}</td><td className={s.num}>{money(Math.max(0, val.adjusted) * val.multiple)}</td></tr>
                  <tr><td>Plant and equipment (second-hand value)</td><td className={s.num}>{money(val.equipment)}</td></tr>
                </tbody></table></div>
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}

function MonthChart({ months }: { months: { month: string; sales: number; coffees: number; xero?: number }[] }) {
  const W = 760, H = 260, L = 60, R = 66, B = 30, T = 14;
  const tot = (m: { sales: number; xero?: number }) => m.sales + Math.max(0, m.xero ?? 0);
  const hasX = months.some((m) => (m.xero ?? 0) > 0);
  const maxS = Math.max(1, ...months.map(tot)), maxC = Math.max(1, ...months.map((m) => m.coffees));
  const step = (W - L - R) / months.length, bw = step * 0.6;
  const yS = (v: number) => T + (1 - v / maxS) * (H - T - B), yC = (v: number) => T + (1 - v / maxC) * (H - T - B);
  const line = months.map((m, j) => `${L + j * step + step / 2},${yC(m.coffees)}`).join(" ");
  const short = (v: number) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${Math.round(v)}`);
  return (
    <div className={s.chart}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={hasX ? "Monthly sales: point of sale and invoices, with coffees" : "Monthly sales and coffees"}>
        {[0, 0.5, 1].map((t) => <g key={t}><line className={s.grid} x1={L} x2={W - R} y1={yS(maxS * t)} y2={yS(maxS * t)} /><text className={s.axis} x={L - 8} y={yS(maxS * t) + 4} textAnchor="end">{short(maxS * t)}</text>{months.some((m) => m.coffees > 0) && <text className={s.axis} x={W - R + 8} y={yC(maxC * t) + 4}>{num(maxC * t)}</text>}</g>)}
        {months.map((m, j) => {
          const x = L + j * step + (step - bw) / 2, xv = Math.max(0, m.xero ?? 0);
          const hS = Math.max(0, yS(0) - yS(m.sales)), hX = Math.max(0, yS(0) - yS(xv));
          return (
            <g key={m.month}>
              <title>{`${monthShort(m.month)}: ${money(tot(m))}${hasX ? ` (point of sale ${money(m.sales)}, invoices ${money(xv)})` : ""}${m.coffees ? `, ${num(m.coffees)} coffees` : ""}`}</title>
              {hS > 0 && <rect className={s.bar} x={x} y={yS(0) - hS} width={bw} height={hS} rx={hX > 0 ? 0 : 3} />}
              {hX > 0 && <rect className={s.barX} x={x} y={yS(0) - hS - hX - (hS > 0 ? 2 : 0)} width={bw} height={Math.max(0, hX - (hS > 0 ? 0 : 0))} rx={3} />}
              {(months.length <= 12 || j % 2 === 0) && <text className={s.axis} x={L + j * step + step / 2} y={H - 8} textAnchor="middle">{monthShort(m.month)}</text>}
            </g>
          );
        })}
        {months.some((m) => m.coffees > 0) && <polyline points={line} fill="none" className={s.line} />}
      </svg>
      <p className={s.legend}><span className={s.keyBar} />{hasX ? "Point of sale" : "Sales"}{hasX && <> <span className={s.keyBarX} />Invoices (Xero)</>}{months.some((m) => m.coffees > 0) && <> <span className={s.keyLine} />Coffees poured</>}</p>
    </div>
  );
}

function Bars({ rows, fmt }: { rows: { label: string; value: number }[]; fmt: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className={s.hbars}>
      {rows.map((r) => (
        <li key={r.label}>
          <div className={s.hbarRow}><span>{r.label}</span><span className={s.topNum}>{fmt(r.value)}</span></div>
          <div className={s.hbarTrack}><div className={s.hbarFill} style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
