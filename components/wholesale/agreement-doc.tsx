import { Fragment, type ReactNode } from "react";

/**
 * Shows a supply agreement written in the small Markdown subset built by lib/wholesale/agreement.ts:
 * # / ## / ### headings, paragraphs, **bold**, [links](https://…), pipe tables, "1.1 " clauses, "(a) " sub-clauses, "- " bullets.
 * Plain text only — nothing in the agreement is treated as HTML. Uses theme tokens so it reads in light and dark.
 */
function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;
  let last = 0, m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    if (m[1] !== undefined) out.push(<strong key={k++} className="font-semibold text-ink">{m[1]}</strong>);
    else out.push(<a key={k++} href={m[3]} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{m[2]}</a>);
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

const cells = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

export function AgreementDoc({ md, className }: { md: string; className?: string }) {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0, k = 0;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) { i++; continue; }
    if (t.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) { const r = cells(lines[i]); if (!r.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(r); i++; }
      const [head, ...body] = rows;
      blocks.push(
        <div key={k++} className="my-4 overflow-x-auto rounded-xl ring-1 ring-line print:overflow-visible">
          <table className="w-full min-w-[28rem] border-collapse text-left text-[0.875rem] print:min-w-0">
            <thead><tr className="bg-zinc-50">{head.map((c, j) => <th key={j} className="border-b border-line px-3 py-2 align-top font-semibold text-ink">{inline(c)}</th>)}</tr></thead>
            <tbody>{body.map((r, ri) => <tr key={ri} className="border-t border-line first:border-t-0">{r.map((c, j) => <td key={j} className="px-3 py-2 align-top text-ink">{c.trim() ? inline(c) : <span className="text-ink-faint">—</span>}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    let m: RegExpMatchArray | null;
    if ((m = t.match(/^(#{1,3})\s+(.*)$/))) {
      const lvl = m[1].length;
      blocks.push(lvl === 1
        ? <h1 key={k++} className="mb-4 text-[1.75rem] font-bold leading-tight tracking-tight text-ink">{inline(m[2])}</h1>
        : lvl === 2
          ? <h2 key={k++} className="mb-2 mt-7 text-[1.1875rem] font-bold tracking-tight text-ink [break-after:avoid]">{inline(m[2])}</h2>
          : <h3 key={k++} className="mb-1 mt-5 text-[1rem] font-semibold text-ink [break-after:avoid]">{inline(m[2])}</h3>);
      i++; continue;
    }
    if ((m = t.match(/^(\d+\.\d+)\s+(.*)$/))) {
      blocks.push(<p key={k++} className="my-1.5 grid grid-cols-[2.5rem_minmax(0,1fr)] gap-1 leading-relaxed text-ink"><span className="tabular-nums text-ink-muted">{m[1]}</span><span>{inline(m[2])}</span></p>);
      i++; continue;
    }
    if ((m = t.match(/^\(([a-z]{1,4})\)\s+(.*)$/))) {
      blocks.push(<p key={k++} className="my-1 grid grid-cols-[2rem_minmax(0,1fr)] gap-1 pl-10 leading-relaxed text-ink"><span className="text-ink-muted">({m[1]})</span><span>{inline(m[2])}</span></p>);
      i++; continue;
    }
    if (t.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("- ")) { items.push(lines[i].trim().slice(2)); i++; }
      blocks.push(<ul key={k++} className="my-2 list-disc space-y-1 pl-6 leading-relaxed text-ink">{items.map((x, j) => <li key={j}>{inline(x)}</li>)}</ul>);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(\||#{1,3}\s|\d+\.\d+\s|\([a-z]{1,4}\)\s|- )/.test(lines[i].trim())) { para.push(lines[i].trim()); i++; }
    blocks.push(<p key={k++} className="my-2 leading-relaxed text-ink">{para.map((x, j) => <Fragment key={j}>{j > 0 && <br />}{inline(x)}</Fragment>)}</p>);
  }
  return <div className={className ?? "text-[0.9375rem]"}>{blocks}</div>;
}
