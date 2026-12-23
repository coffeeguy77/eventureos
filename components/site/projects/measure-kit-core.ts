// @ts-nocheck
/* eslint-disable */
/**
 * Measure Kit — Web Culture's on-site set-out tools (Stud Spacer, Glass Balustrade, Balustrade Plan, Deck Planner, Pergola Planner).
 * Plain DOM code that runs inside a shadow root so its styles never touch the website around it.
 * Generated from the standalone kit; edit here directly from now on.
 */
export const KIT_CSS = `
/* Layout: a home menu of measuring tools; each tool is one column — inputs → option cards → dimensioned drawing → mark-out table */
:host{display:block;
  --bg:#f3f2ee; --surface:#ffffff; --sunk:#f7f6f2; --fg:#1d1f1c; --muted:#666a60; --line:#d9d8cf;
  --tape:#f2c230; --tape-ink:#1d1f1c; --timber:#d9b382; --timber-edge:#a9814f; --new:#f2c230;
  --glass:#9cc9d9; --glass-edge:#4f8aa0; --steel:#4a4f55; --floor:#b9b6aa;
  --datum:#d1452f; --dim:#2f5fa8; --rec:#2f6b3a; --bad:#c2372b;
  --display:"Barlow Condensed","Arial Narrow",sans-serif;
  --body:"Barlow",system-ui,sans-serif;
  --mono:"JetBrains Mono",ui-monospace,Menlo,monospace;
}
@media (prefers-color-scheme:dark){:host{
  --bg:#171815; --surface:#22241f; --sunk:#1b1d19; --fg:#ecebe4; --muted:#a3a698; --line:#383a33;
  --tape:#f2c230; --tape-ink:#1d1f1c; --timber:#b98f5c; --timber-edge:#7d5c35; --new:#e0b22a;
  --glass:#3f6f80; --glass-edge:#7fc0d6; --steel:#c9ced3; --floor:#55574f;
  --datum:#ff7a63; --dim:#7fb0ff; --rec:#7cc38a; --bad:#ff6b5e; color-scheme:dark}}
*{box-sizing:border-box}
[hidden]{display:none!important}
.mkb{background:var(--bg);border-radius:16px;color:var(--fg);font-family:var(--body);font-size:16px;line-height:1.45;}
.wrap{max-width:820px;margin:0 auto;padding-inline:16px;padding-block:20px 40px;display:flex;flex-direction:column;gap:18px}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
h1{font-family:var(--display);font-weight:700;font-size:2.1rem;letter-spacing:.01em;margin:0;text-transform:uppercase;line-height:1.1}
h1 span{background:var(--tape);color:var(--tape-ink);padding:0 .25em}
.sub{color:var(--muted);font-size:.9rem;margin:0}
.back{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:99px;padding:7px 14px 7px 10px;font:600 .9rem var(--body);text-decoration:none}
.back:hover{border-color:var(--muted)}
.lbl{display:block;font-size:.75rem;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:6px}
.inputs{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:16px;display:flex;flex-direction:column;gap:16px}
.gapbox{display:flex;align-items:center;border:2px solid var(--fg);border-radius:8px;overflow:hidden;background:var(--bg)}
.gapbox input[type=number]{flex:1;min-width:0;border:0;border-radius:0;background:transparent;color:var(--fg);font-family:var(--mono);font-weight:700;font-size:2rem;padding:8px 12px;outline:none}
.gapbox span{font-family:var(--mono);color:var(--muted);padding-right:14px;font-size:1.1rem}
.gapbox:focus-within{box-shadow:0 0 0 3px var(--tape)}
input[type=number]{font:500 1rem var(--mono);padding:9px 10px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--fg);width:100%;min-width:0}
input:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid var(--tape);outline-offset:1px}
.field{display:flex;flex-direction:column;min-width:0}
.unit{position:relative;display:flex;align-items:center}
.unit input{padding-right:38px}
.unit i{position:absolute;right:10px;font-style:normal;font-family:var(--mono);font-size:.8rem;color:var(--muted);pointer-events:none}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}

/* home */
.menu{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.tool{display:flex;flex-direction:column;gap:10px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px;text-decoration:none;color:var(--fg)}
.tool:hover{border-color:var(--fg)}
.tool svg{width:100%;height:auto;display:block;background:var(--sunk);border-radius:8px}
.tool b{font-family:var(--display);font-size:1.5rem;text-transform:uppercase;letter-spacing:.01em;line-height:1}
.tool small{color:var(--muted);font-size:.88rem}
.tape{height:14px;border-radius:3px;background:repeating-linear-gradient(90deg,var(--tape-ink) 0 1px,transparent 1px 10px),var(--tape);opacity:.9}

/* picture choices */
.opts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.opt{border:1px solid var(--line);background:var(--sunk);border-radius:8px;padding:8px 8px 10px;cursor:pointer;color:var(--fg);font:600 .88rem var(--body);display:flex;flex-direction:column;gap:6px;align-items:stretch;text-align:center}
.opt svg{width:100%;height:auto;display:block}
.opt[aria-pressed=true]{border:2px solid var(--fg);padding:7px 7px 9px;background:var(--surface)}
.opt small{font-weight:500;color:var(--muted);font-size:.75rem;line-height:1.25}
.chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.chip{border:1px solid var(--line);background:var(--sunk);border-radius:99px;padding:8px 14px;font:600 .9rem var(--body);color:var(--fg);cursor:pointer}
.chip[aria-pressed=true]{background:var(--fg);color:var(--bg);border-color:var(--fg)}
.customT{display:flex;align-items:center;gap:6px}
.customT input{width:104px}
.customT span{font-family:var(--mono);color:var(--muted);font-size:.85rem}
.seg{display:flex;border:1px solid var(--line);border-radius:6px;overflow:hidden;max-width:460px}
.seg button{flex:1;border:0;background:var(--sunk);color:var(--fg);font:600 .85rem var(--body);padding:10px 6px;cursor:pointer}
.seg button[aria-pressed=true]{background:var(--fg);color:var(--bg)}
.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}

.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:12px;text-align:left;cursor:pointer;color:var(--fg);font-family:var(--body);display:flex;flex-direction:column;gap:2px;position:relative}
.card[aria-pressed=true]{border:2px solid var(--fg);padding:11px}
.card .k{font-size:.72rem;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}
.card .n{font-family:var(--display);font-weight:700;font-size:2.2rem;line-height:1}
.card .n small{font-family:var(--body);font-size:.8rem;font-weight:500;color:var(--muted);margin-left:4px}
.card .s{font-family:var(--mono);font-size:.85rem}
.card .s em{font-style:normal;color:var(--muted)}
.card.off{opacity:.6}
.badge{position:absolute;top:-9px;right:8px;background:var(--rec);color:var(--surface);font-size:.65rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;padding:2px 6px;border-radius:4px}
.badge.alt{background:var(--muted)}
.custom input{font:700 1.6rem var(--display);padding:2px 8px;margin:2px 0}

.panel{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:16px;display:flex;flex-direction:column;gap:14px}
.summary{display:flex;gap:18px;flex-wrap:wrap}
.summary div{display:flex;flex-direction:column}
.summary b{font-family:var(--mono);font-size:1.25rem}
.summary span{font-size:.72rem;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);font-weight:600}
.strip{overflow-x:auto;border:1px solid var(--line);border-radius:8px;background:var(--sunk)}
.strip svg{display:block;height:auto}
.key{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:.82rem;color:var(--muted)}
.key i{display:inline-block;width:14px;height:3px;vertical-align:4px;margin-right:6px}
.shop{display:flex;flex-wrap:wrap;gap:8px}
.shop span{background:var(--sunk);border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:.9rem}
.shop b{font-family:var(--mono);margin-right:6px}

/* svg */
.sv-plate{fill:var(--timber);stroke:var(--timber-edge)}
.sv-end{fill:var(--timber-edge);stroke:var(--timber-edge)}
.sv-new{fill:var(--new);stroke:var(--timber-edge)}
.sv-glass{fill:var(--glass);fill-opacity:.55;stroke:var(--glass-edge);stroke-width:1.2}
.sv-spig{fill:var(--steel)}
.sv-floor{fill:var(--floor)}
.sv-wall{fill:var(--floor);opacity:.6}
.sv-datum{stroke:var(--datum);stroke-width:2}
.sv-datumt{fill:var(--datum);font:700 11px var(--body)}
.sv-dim{stroke:var(--dim);stroke-width:1}
.sv-ext{stroke:var(--dim);stroke-width:.75;stroke-dasharray:2 2;opacity:.8}
.sv-dimt{fill:var(--dim);font:600 11px var(--mono)}
.sv-meas{stroke:var(--fg);stroke-width:1.5}
.sv-meast{fill:var(--fg);font:700 12px var(--mono)}
.sv-cap{fill:var(--muted);font:600 10px var(--body);letter-spacing:.06em;text-transform:uppercase}
.sv-num{fill:var(--fg);font:700 10px var(--body)}
.sv-big{fill:var(--fg);font:700 13px var(--mono)}

table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th{font-size:.72rem;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);text-align:left;padding:6px 8px;border-bottom:1px solid var(--line);white-space:nowrap}
td{font-family:var(--mono);padding:7px 8px;border-bottom:1px solid var(--line);white-space:nowrap}
td:first-child{font-family:var(--body);color:var(--muted)}
td.hl{font-weight:700;color:var(--fg)}
tr.end td{color:var(--muted)}
.tablewrap{overflow-x:auto}
.note{font-size:.84rem;color:var(--muted);margin:0}
.warn{background:var(--tape);color:var(--tape-ink);border-radius:6px;padding:8px 10px;font-size:.9rem;font-weight:500}
@media (max-width:620px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.two{grid-template-columns:1fr}.opts{gap:6px}.opt{font-size:.8rem}td,th{padding:6px 5px;font-size:.82rem}th{font-size:.64rem}}

/* ---- Balustrade Plan ---- */
.btn{border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:8px;padding:9px 14px;font:600 .9rem var(--body);cursor:pointer;white-space:nowrap}
.btn:hover{border-color:var(--muted)}
.btn.small{padding:6px 10px;font-size:.82rem}
.btn.ghost{background:transparent}
.btn.primary{background:var(--tape);border-color:var(--tape);color:var(--tape-ink)}
.btn.danger{color:var(--bad)}
.btn.danger.armed{background:var(--bad);border-color:var(--bad);color:var(--surface)}
select,input[type=text],input[type=email]{font:500 1rem var(--body);padding:9px 10px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--fg);width:100%;min-width:0}
.jobbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.jobbar select{width:auto;min-width:0;max-width:260px;flex:1 1 180px}
.status{font-size:.82rem;color:var(--muted)}
.banner{background:var(--tape);color:var(--tape-ink);border-radius:10px;padding:10px 14px;display:flex;gap:10px 16px;align-items:center;flex-wrap:wrap;font-weight:500}
.banner p{margin:0;flex:1 1 260px}
.banner .btn{background:var(--tape-ink);color:var(--tape);border-color:var(--tape-ink)}
.jobhead{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,2fr) auto;gap:12px;align-items:end}
.schedtop{display:flex;justify-content:space-between;align-items:baseline;gap:8px 12px;flex-wrap:wrap}
.schedtop h2{font-family:var(--display);font-size:1.5rem;text-transform:uppercase;margin:0;line-height:1}
.planwrap svg{display:block;width:100%;height:auto;max-height:60vh;touch-action:manipulation}
.pl-deck{fill:var(--timber);fill-opacity:.18;stroke:none}
.pl-edge{stroke:var(--muted);stroke-width:1.5;stroke-dasharray:6 5;fill:none}
.pl-edge.on{stroke:var(--fg)}
.pl-glass{stroke:var(--glass-edge);stroke-width:6;stroke-linecap:butt;opacity:.65}
.pl-glass.on{opacity:1;stroke-width:8}
.pl-spig{fill:var(--steel)}
.pl-post{fill:var(--fg)}
.pl-wall{stroke:var(--floor);stroke-width:10}
.pl-house{stroke:var(--floor);stroke-width:12;opacity:.8}
.pl-lbl{fill:var(--muted);font-family:var(--body);font-weight:600}
.pl-name{fill:var(--muted);font-family:var(--display);font-weight:700;text-transform:uppercase}
.pl-name.on{fill:var(--fg)}
.pl-len{fill:var(--dim);font-family:var(--mono);font-weight:600}
.pl-hit{stroke:transparent;fill:none;cursor:pointer}
.pl-start{fill:var(--datum)}
.sidetabs .chip{font-size:.85rem}
.chip.add{border-style:dashed;color:var(--muted)}
.chip.off{opacity:.65}
.sideed{display:flex;flex-direction:column;gap:12px}
.subhead{display:flex;align-items:baseline;gap:6px 12px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:12px}
.subhead h3{margin:0;font-size:1rem}
.postrow{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:10px;align-items:end}
.actions{display:flex;gap:8px;flex-wrap:wrap}
.bays{display:flex;flex-direction:column;gap:10px;border-top:1px solid var(--line);padding-top:12px}
.bay .bayhead{margin:0 0 6px;font-size:.92rem}
.bay .chip{font-size:.82rem;padding:7px 12px}
.mono{font-family:var(--mono)}
.sv-post{fill:var(--steel)}
.rules>summary{cursor:pointer;font-family:var(--display);font-size:1.3rem;text-transform:uppercase;list-style:none}
.rules>summary::-webkit-details-marker{display:none}
.rules>summary::after{content:" +";color:var(--muted)}
.rules[open]>summary::after{content:" –"}
.rulesbody{display:flex;flex-direction:column;gap:14px;margin-top:12px}
.acct{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:12px 14px;display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center}
.acct p{margin:0;flex:1 1 240px;font-size:.92rem}
.acct form{display:flex;flex-wrap:wrap;gap:8px;flex:1 1 320px}
.acct form input{flex:1 1 180px;width:auto}
.acct .err{color:var(--bad);font-size:.85rem;flex-basis:100%}
.acct.need{box-shadow:0 0 0 3px var(--tape)}
@media (max-width:620px){.jobhead{grid-template-columns:1fr}.postrow{grid-template-columns:1fr 1fr}.postrow .btn{grid-column:1/-1;justify-self:start}}

/* ---- Deck Planner ---- */
.dgrp{display:flex;flex-direction:column;gap:8px}
.dgrp+.dgrp{border-top:1px solid var(--line);padding-top:14px}
.dgh{font-size:.85rem;color:var(--fg)}
.dviews{max-width:none}
.dviews button{font-size:.82rem;padding:10px 4px}
.dwarn{display:flex;flex-direction:column;gap:8px}
.dwarn:empty{display:none}
.dk-area{fill:var(--timber);fill-opacity:.12;stroke:var(--muted);stroke-dasharray:5 4}
.dk-bearer{fill:var(--timber-edge)}
.dk-ledger{fill:var(--timber-edge);opacity:.75}
.dk-joist{fill:var(--new);stroke:var(--timber-edge);stroke-width:.5}
.dk-post{fill:var(--steel)}
.dk-board{fill:var(--timber);stroke:var(--timber-edge);stroke-width:.4}
.dk-join{stroke:var(--datum);stroke-width:2}
.faint{opacity:.28}
.itn{font-weight:600}
.unit.pr input{width:110px;padding-right:10px}
.blink{color:var(--dim);font-weight:600;font-size:.85rem;text-decoration:none;white-space:nowrap}
.blink:hover{text-decoration:underline}
tfoot td{border-top:2px solid var(--line);border-bottom:0}
td .note{font-family:var(--body);font-size:.78rem}
@media (max-width:620px){.dviews button{font-size:.74rem;padding:9px 2px}}
.spanchk{display:flex;flex-direction:column;gap:6px;background:var(--sunk);border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin-bottom:10px;font-size:.88rem}
.spanchk .ok::before{content:"✓ ";color:var(--rec);font-weight:700}
.spanchk .bad{color:var(--bad)}
.spanchk .bad::before{content:"✗ ";font-weight:700}
.spanchk small{color:var(--muted)}
.dgrp>.btn{align-self:flex-start}
.stepper{display:flex;align-items:center;border:1px solid var(--line);border-radius:6px;overflow:hidden;background:var(--bg);width:max-content}
.stepper button{border:0;background:var(--sunk);color:var(--fg);font:700 1.2rem var(--body);width:44px;height:40px;cursor:pointer}
.stepper button:disabled{opacity:.35;cursor:default}
.stepper b{min-width:48px;text-align:center;font-family:var(--mono);font-size:1.1rem}
.hintx{font-size:.74rem;color:var(--muted);margin-top:4px}
.tbh{font-size:.95rem;margin:16px 0 6px;display:flex;gap:8px;align-items:center}
.pill{font-size:.7rem;font-weight:700;background:var(--rec);color:var(--surface);border-radius:4px;padding:1px 6px}
.spt td,.spt th{padding:5px 8px}
.spt tr.cur td{background:color-mix(in srgb,var(--tape) 22%,transparent);font-weight:700}
.spt .curc{outline:1px solid var(--dim);outline-offset:-1px}
.okm{color:var(--rec);font-size:.8rem;font-weight:600}.badm{color:var(--muted);font-size:.8rem}
.booktag{display:inline-block;margin-left:6px;font-size:.68rem;font-weight:700;color:var(--dim);border:1px solid var(--dim);border-radius:4px;padding:0 4px;vertical-align:2px}
.bookbox{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;border:1px dashed var(--line);border-radius:10px;padding:12px;margin-top:10px}
.bookbox.open{flex-direction:column;align-items:stretch;border-style:solid}
.bookgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.bookbox .err{color:var(--bad);font-size:.85rem}
.dk-frame{fill:var(--timber-edge);stroke:var(--timber-edge);stroke-width:.4}
.spanchk .chips{margin:4px 0}
.spanchk .chip{font-size:.8rem;padding:6px 10px}
.dk-joist.dbl{stroke:var(--datum);stroke-width:1.5}
.dk-divghost{fill:var(--timber-edge);opacity:.25}
.costcmp span{font-size:.88rem}
.costcmp b.mono{color:var(--fg)}
.chip b.mono{margin-left:4px}
/* ---- Pergola Planner ---- */
.pg-roof{fill:var(--glass);fill-opacity:.18;stroke:var(--muted);stroke-dasharray:5 4}
.pg-beam{fill:var(--timber-edge)}
.pg-rafter{fill:var(--new);stroke:var(--timber-edge);stroke-width:.5}
.pg-batten{fill:var(--timber-edge);opacity:.8}
.pg-sheet{stroke:var(--muted);stroke-width:1;stroke-dasharray:4 4}
.pg-hip{fill:none;stroke:var(--datum);stroke-width:2}
.pg-fascia{fill:var(--datum)}
.pg-riser{fill:var(--datum)}
.pg-rafline{fill:none;stroke:var(--new);stroke-linejoin:round}
.pg-sheetline{fill:none;stroke:var(--steel);stroke-width:3;stroke-linejoin:round}
.key .sw{display:inline-block;width:12px;height:12px;border-radius:2px;margin-right:6px;vertical-align:-1px}
.pg-tie{fill:var(--muted);opacity:.85}
.pg-king{fill:var(--muted);stroke:var(--fg);stroke-width:1}
.pg-face{fill:var(--steel);fill-opacity:.22;stroke:var(--steel);stroke-width:1.5}
.pg-gablet{fill:var(--timber-edge);fill-opacity:.35;stroke:var(--timber-edge);stroke-width:1.5}
.dk-post.faint{opacity:.35}
.cornerbox{margin-top:10px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--sunk);display:grid;gap:6px}
.cornerrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
`;

export const KIT_HTML = `<div class="mkb">

<!-- HOME -->
<div class="wrap" id="v-home">
  <header>
    <h1><span>Measure</span> Kit</h1>
    <p class="sub">Set-out calculators for site. All sizes in mm.</p>
  </header>
  <div class="tape" aria-hidden="true"></div>
  <nav class="menu" aria-label="Tools">
    <a class="tool" href="#studs">
      <svg viewBox="0 0 220 90" aria-hidden="true"><rect x="16" y="14" width="188" height="7" class="sv-plate"/><rect x="16" y="69" width="188" height="7" class="sv-plate"/><rect x="16" y="21" width="8" height="48" class="sv-end"/><rect x="196" y="21" width="8" height="48" class="sv-end"/><rect x="60" y="21" width="8" height="48" class="sv-new"/><rect x="106" y="21" width="8" height="48" class="sv-new"/><rect x="152" y="21" width="8" height="48" class="sv-new"/><line x1="20" y1="84" x2="200" y2="84" class="sv-dim"/></svg>
      <b>Stud Spacer</b>
      <small>Even stud centres for any gap, with marks from where your tape is hooked.</small>
    </a>
    <a class="tool" href="#glass">
      <svg viewBox="0 0 220 90" aria-hidden="true"><rect x="6" y="10" width="6" height="70" class="sv-wall"/><rect x="6" y="76" width="208" height="6" class="sv-floor"/><rect x="18" y="14" width="56" height="54" class="sv-glass"/><rect x="82" y="14" width="56" height="54" class="sv-glass"/><rect x="146" y="14" width="56" height="54" class="sv-glass"/><rect x="26" y="64" width="7" height="12" class="sv-spig"/><rect x="59" y="64" width="7" height="12" class="sv-spig"/><rect x="90" y="64" width="7" height="12" class="sv-spig"/><rect x="123" y="64" width="7" height="12" class="sv-spig"/><rect x="154" y="64" width="7" height="12" class="sv-spig"/><rect x="187" y="64" width="7" height="12" class="sv-spig"/></svg>
      <b>Glass Balustrade</b>
      <small>Best panel sizes for a run, the gaps, and where every spigot (foot) goes.</small>
    </a>
    <a class="tool" href="#plan">
      <svg viewBox="0 0 220 90" aria-hidden="true"><path d="M30 12 V74 H190 V12" fill="none" stroke="var(--glass-edge)" stroke-width="6"/><line x1="20" y1="12" x2="200" y2="12" class="pl-house"/><rect x="104" y="68" width="12" height="12" class="pl-post"/><circle cx="30" cy="12" r="5" class="pl-start"/></svg>
      <b>Balustrade Plan</b>
      <small>Draw a deck side by side, add posts, and get the glass and spigots for every space. Save jobs.</small>
    </a>
    <a class="tool" href="#deck">
      <svg viewBox="0 0 220 90" aria-hidden="true"><rect x="20" y="10" width="180" height="70" class="dk-area"/><rect x="20" y="40" width="180" height="6" class="dk-bearer"/><rect x="20" y="72" width="180" height="6" class="dk-bearer"/><rect x="20" y="10" width="4" height="70" class="dk-joist"/><rect x="42" y="10" width="4" height="70" class="dk-joist"/><rect x="64" y="10" width="4" height="70" class="dk-joist"/><rect x="86" y="10" width="4" height="70" class="dk-joist"/><rect x="108" y="10" width="4" height="70" class="dk-joist"/><rect x="130" y="10" width="4" height="70" class="dk-joist"/><rect x="152" y="10" width="4" height="70" class="dk-joist"/><rect x="174" y="10" width="4" height="70" class="dk-joist"/><rect x="196" y="10" width="4" height="70" class="dk-joist"/><rect x="20" y="38" width="9" height="9" class="dk-post"/><rect x="105" y="38" width="9" height="9" class="dk-post"/><rect x="191" y="38" width="9" height="9" class="dk-post"/></svg>
      <b>Deck Planner</b>
      <small>Bearers, joists, decking and heights for a deck, with a priced materials list. Save jobs.</small>
    </a>
    <a class="tool" href="#pergola">
      <svg viewBox="0 0 220 90" aria-hidden="true"><path d="M20 40 L110 12 L200 40" fill="none" stroke="var(--timber-edge)" stroke-width="6" stroke-linejoin="round"/><rect x="28" y="40" width="8" height="44" class="dk-post"/><rect x="106" y="40" width="8" height="44" class="dk-post"/><rect x="184" y="40" width="8" height="44" class="dk-post"/><rect x="20" y="36" width="180" height="7" class="dk-bearer"/></svg>
      <b>Pergola Planner</b>
      <small>Flat, skillion, gable or Dutch gable roofs. Posts, beams, rafters and roofing from span tables, priced. Save jobs.</small>
    </a>
  </nav>
</div>

<!-- PLAN -->
<div class="wrap" id="v-plan" hidden>
  <header>
    <h1><span>Balustrade</span> Plan</h1>
    <a class="back" href="#tools">← All tools</a>
  </header>

  <section class="acct" id="pAcct"></section>

  <div class="jobbar">
    <label class="lbl" for="pJobSel" style="margin:0">Job</label>
    <select id="pJobSel"></select>
    <button class="btn" type="button" id="pNewJob">New job</button>
    <span class="status" id="pStatus" aria-live="polite"></span>
  </div>
  <div class="banner" id="pBanner" hidden>
    <p>This is an example deck with made-up measurements. Change it to suit, or keep it as your own job.</p>
    <button class="btn" type="button" id="pKeep">Keep as a job</button>
  </div>
  <section class="jobhead">
    <label class="field"><span class="lbl">Job name</span><input type="text" id="pJobName"></label>
    <label class="field"><span class="lbl">Client / address</span><input type="text" id="pJobAddr" placeholder="Optional"></label>
    <button class="btn danger" type="button" id="pDelJob">Delete job</button>
  </section>

  <section class="panel">
    <div class="schedtop"><h2>Plan</h2><span class="note">Tap a side to work on it. The dot marks where side 1 starts.</span></div>
    <div class="planwrap" id="pPlan"></div>
    <div class="chips sidetabs" id="pTabs"></div>
  </section>

  <section class="panel">
    <div class="schedtop"><h2 id="pSideTitle">Side</h2></div>
    <div class="sideed" id="pSideEd"></div>
    <div class="bays" id="pBays"></div>
    <div class="strip" id="pElev"></div>
    <div class="key">
      <span><i style="background:var(--fg)"></i>Panels, posts and gaps</span>
      <span><i style="background:var(--datum)"></i>Tape zero (start of this side)</span>
      <span><i style="background:var(--dim)"></i>Spigot and post (P) centres from zero</span>
    </div>
    <div class="tablewrap"><table><thead id="pHead"></thead><tbody id="pRows"></tbody></table></div>
  </section>

  <details class="panel rules">
    <summary>Glass rules for this job</summary>
    <div class="rulesbody" id="pRulesBody"></div>
  </details>

  <section class="panel">
    <div class="schedtop"><h2>Job totals</h2><button class="btn small" type="button" id="pCopy">Copy cut list</button></div>
    <div class="shop" id="pTotals"></div>
    <p class="note">Every position is measured from the start of its side, to the centre of the spigot or post. Each side's length runs along the glass line, corner point to corner point. Starting rules follow supplier guides (40–50 mm gaps, never over 100 mm on a pool fence, typical spigot set-ins). Your glass supplier's drawings and AS 1926 for pool fences win over these.</p>
  </section>
</div>

<!-- DECK -->
<div class="wrap" id="v-deck" hidden>
  <header>
    <h1><span>Deck</span> Planner</h1>
    <a class="back" href="#tools">← All tools</a>
  </header>

  <section class="acct" id="dAcct"></section>

  <div class="jobbar">
    <label class="lbl" for="dJobSel" style="margin:0">Job</label>
    <select id="dJobSel"></select>
    <button class="btn" type="button" id="dNewJob">New job</button>
    <span class="status" id="dStatus" aria-live="polite"></span>
  </div>
  <div class="banner" id="dBanner" hidden>
    <p>This is an example deck. Change the sizes to suit, or keep it as your own job.</p>
    <button class="btn" type="button" id="dKeep">Keep as a job</button>
  </div>
  <section class="jobhead">
    <label class="field"><span class="lbl">Job name</span><input type="text" id="dJobName"></label>
    <label class="field"><span class="lbl">Client / address</span><input type="text" id="dJobAddr" placeholder="Optional"></label>
    <button class="btn danger" type="button" id="dDelJob">Delete job</button>
  </section>

  <section class="inputs" id="dInputs"></section>

  <section class="panel">
    <div class="seg dviews" id="dView"></div>
    <div class="summary" id="dSummary"></div>
    <div class="dwarn" id="dWarn"></div>
    <div class="strip" id="dDraw"></div>
    <div class="key" id="dKey"></div>
    <div id="dDetail"></div>
  </section>

  <p class="note">Starting values follow decking suppliers' installation guides: joists at 450 mm centres for 19 mm boards, gaps of 4.5 mm for 90 mm boards and 7 mm for 140 mm boards, at least 400 mm ground clearance, and 10% extra decking for offcuts. Bearer and joist spans depend on the timber's size and grade, so check them against the span tables for your timber (AS 1684) before you buy. A deck more than 1 m off the ground needs a balustrade.</p>
</div>

<!-- PERGOLA -->
<div class="wrap" id="v-pergola" hidden>
  <header>
    <h1><span>Pergola</span> Planner</h1>
    <a class="back" href="#tools">← All tools</a>
  </header>

  <section class="acct" id="pgAcct"></section>

  <div class="jobbar">
    <label class="lbl" for="pgJobSel" style="margin:0">Job</label>
    <select id="pgJobSel"></select>
    <button class="btn" type="button" id="pgNewJob">New job</button>
    <span class="status" id="pgStatus" aria-live="polite"></span>
  </div>
  <div class="banner" id="pgBanner" hidden>
    <p>This is an example pergola. Change the sizes to suit, or keep it as your own job.</p>
    <button class="btn" type="button" id="pgKeep">Keep as a job</button>
  </div>
  <section class="jobhead">
    <label class="field"><span class="lbl">Job name</span><input type="text" id="pgJobName"></label>
    <label class="field"><span class="lbl">Client / address</span><input type="text" id="pgJobAddr" placeholder="Optional"></label>
    <button class="btn danger" type="button" id="pgDelJob">Delete job</button>
  </section>

  <section class="inputs" id="pgInputs"></section>

  <section class="panel">
    <div class="seg dviews" id="pgView"></div>
    <div class="summary" id="pgSummary"></div>
    <div class="dwarn" id="pgWarn"></div>
    <div class="strip" id="pgDraw"></div>
    <div class="key" id="pgKey"></div>
    <div id="pgDetail"></div>
  </section>

  <p class="note">Member sizes come from published span tables: Timber Queensland's pergola data sheet for flat and skillion roofs, Woodhouse tables for gable roofs up to 25°, and DuraGal tables for steel beams. Roof sheet supports follow the roofing makers' guides. Wind class matters: check yours (AS 4055) before you buy. Attaching to a house means checking the house frame can take the extra load. A certifier or engineer has the final say.</p>
</div>

<!-- STUDS -->
<div class="wrap" id="v-studs" hidden>
  <header>
    <h1><span>Stud</span> Spacer</h1>
    <a class="back" href="#tools">← All tools</a>
  </header>
  <section class="inputs">
    <div>
      <label class="lbl" for="gap">Your measurement</label>
      <div class="gapbox"><input id="gap" type="number" inputmode="decimal" min="0" value="3200"><span>mm</span></div>
    </div>
    <div>
      <span class="lbl">What did you measure?</span>
      <div class="opts" id="measOpts"></div>
    </div>
    <div class="two">
      <div>
        <span class="lbl">Stud thickness</span>
        <div class="chips" id="thickChips"></div>
      </div>
      <div>
        <span class="lbl">Tape hooked on</span>
        <div class="seg" id="datumSeg"></div>
        <span class="lbl" style="margin-top:12px">Mark each stud at</span>
        <div class="seg" id="markSeg"></div>
      </div>
    </div>
  </section>
  <section class="cards" id="cards"></section>
  <section class="panel">
    <div class="summary" id="summary"></div>
    <div class="strip" id="strip"></div>
    <div class="key">
      <span><i style="background:var(--fg)"></i>What you measured</span>
      <span><i style="background:var(--datum)"></i>Tape zero</span>
      <span><i style="background:var(--dim)"></i>Marks from tape zero, and centre to centre</span>
    </div>
    <div class="tablewrap"><table><thead id="markHead"></thead><tbody id="marks"></tbody></table></div>
    <p class="note" id="markNote"></p>
    <p class="note">Recommended uses the fewest studs at 450 mm max centres. Confirm the maximum spacing for your wall against your plans or AS 1684 before cutting.</p>
  </section>
</div>

<!-- GLASS -->
<div class="wrap" id="v-glass" hidden>
  <header>
    <h1><span>Glass</span> Balustrade</h1>
    <a class="back" href="#tools">← All tools</a>
  </header>
  <section class="inputs">
    <div>
      <label class="lbl" for="gLen">Length of the run</label>
      <div class="gapbox"><input id="gLen" type="number" inputmode="decimal" min="0" value="4800"><span>mm</span></div>
    </div>
    <div>
      <span class="lbl">What's at each end?</span>
      <div class="opts" id="gEnds"></div>
    </div>
    <div class="two">
      <div>
        <span class="lbl">Panel sizes</span>
        <div class="seg" id="gFit"></div>
      </div>
      <div id="gWallWrap">
        <span class="lbl">Gaps at the wall / post</span>
        <div class="seg" id="gWall"></div>
      </div>
    </div>
    <div class="row">
      <label class="field" id="gEndGapWrap"><span class="lbl">Gap at wall / post</span><span class="unit"><input id="gEndGap" type="number" min="0" value="20"><i>mm</i></span></label>
      <label class="field"><span class="lbl">Gap between panels, min</span><span class="unit"><input id="gMin" type="number" min="0" value="30"><i>mm</i></span></label>
      <label class="field"><span class="lbl">Gap between panels, max</span><span class="unit"><input id="gMax" type="number" min="0" value="50"><i>mm</i></span></label>
    </div>
    <div class="two">
      <div>
        <span class="lbl">Glass sizes come in steps of</span>
        <div class="seg" id="gStep"></div>
        <div class="row" style="margin-top:12px">
          <label class="field"><span class="lbl">Smallest panel</span><span class="unit"><input id="gMinW" type="number" min="50" value="200"><i>mm</i></span></label>
          <label class="field"><span class="lbl">Largest panel</span><span class="unit"><input id="gMaxW" type="number" min="100" value="1200"><i>mm</i></span></label>
        </div>
      </div>
      <div>
        <span class="lbl">Spigots per panel</span>
        <div class="seg" id="gSpigN"></div>
        <span class="lbl" style="margin-top:12px">Spigot centre in from glass edge</span>
        <div class="seg" id="gSetMode"></div>
        <label class="field" id="gSetWrap" style="margin-top:8px" hidden><span class="unit"><input id="gSet" type="number" min="0" value="150" aria-label="Spigot set-in from glass edge"><i>mm</i></span></label>
      </div>
    </div>
  </section>

  <section class="cards" id="gCards"></section>

  <section class="panel">
    <div class="summary" id="gSummary"></div>
    <div class="strip" id="gStrip"></div>
    <div class="key">
      <span><i style="background:var(--fg)"></i>Panels and gaps</span>
      <span><i style="background:var(--datum)"></i>Tape zero (start of the run)</span>
      <span><i style="background:var(--dim)"></i>Spigot centres from tape zero</span>
    </div>
    <div class="shop" id="gShop"></div>
    <div class="tablewrap"><table><thead id="gHead"></thead><tbody id="gRows"></tbody></table></div>
    <p class="note" id="gNote"></p>
    <p class="note">Starting values follow supplier guides: 40–50 mm between panels, never over 100 mm for a pool fence, and spigot set-ins of about 75 mm on narrow panels up to about 200 mm on wide ones. Your glass supplier's drawing for the exact panel and spigot wins over these. Check panel sizes, spigot count and wind rating with them, and against AS 1926 for pool fences.</p>
  </section>
</div>

</div>`;

export function mountKit(root, saveStore) {
  const MK_STORE = saveStore;

const $=id=>root.getElementById(id);
const r1=v=>(Math.round(v*10)/10).toLocaleString('en-AU',{maximumFractionDigits:1});
const r0=v=>Math.round(v).toLocaleString('en-AU');
function tick(x,y,cls){ return `<line x1="${x-4}" y1="${y+4}" x2="${x+4}" y2="${y-4}" class="${cls}" style="stroke-width:1.6"/>`; }
function segBuild(el,obj,key,opts,cb){
  const e=$(el); e.innerHTML='';
  opts.forEach(([v,t])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-pressed',String(obj[key])===String(v));
    b.onclick=()=>{obj[key]=v;segBuild(el,obj,key,opts,cb);cb();};e.appendChild(b);});
}
const store={get(k,d){try{const v=localStorage.getItem('mk.'+k);return v==null?d:JSON.parse(v);}catch{return d;}},set(k,v){try{localStorage.setItem('mk.'+k,JSON.stringify(v));}catch{}}};

/* ================= ROUTER ================= */
function route(e){
  const h=(location.hash||'').replace('#','');
  const v=['studs','glass','plan','deck','pergola'].includes(h)?h:'home';
  ['home','studs','glass','plan','deck','pergola'].forEach(k=>$('v-'+k).hidden=k!==v);
  if(e&&root.host&&root.host.scrollIntoView) root.host.scrollIntoView({block:'start',behavior:'smooth'});
}
window.addEventListener('hashchange',route);

/* ================= STUD SPACER ================= */
const st=Object.assign({meas:'inside',t:45,customT:'',datum:'outside',mark:'edge',pick:'450',count:8},store.get('studs',{}));
function pic(kind){
  const y=10,h=30,t=8,L=14,R=106;
  let s=`<svg viewBox="0 0 120 58" aria-hidden="true">`;
  s+=`<rect x="${L}" y="${y}" width="${t}" height="${h}" class="sv-end"/><rect x="${R-t}" y="${y}" width="${t}" height="${h}" class="sv-end"/>`;
  s+=`<rect x="${L}" y="${y-3}" width="${R-L}" height="3" class="sv-plate"/><rect x="${L}" y="${y+h}" width="${R-L}" height="3" class="sv-plate"/>`;
  const [a,b]=kind==='inside'?[L+t,R-t]:kind==='outside'?[L,R]:[L+t/2,R-t/2];
  s+=`<line x1="${a}" y1="${y-3}" x2="${a}" y2="52" class="sv-meas" stroke-dasharray="2 2"/><line x1="${b}" y1="${y-3}" x2="${b}" y2="52" class="sv-meas" stroke-dasharray="2 2"/>`;
  s+=`<line x1="${a}" y1="49" x2="${b}" y2="49" class="sv-meas"/><path d="M${a} 49l5 -3v6z M${b} 49l-5 -3v6z" fill="var(--fg)"/>`;
  return s+`</svg>`;
}
const MEAS=[['inside','Inside to inside','Clear gap between end studs'],['outside','Outside to outside','Overall, both end studs included'],['centre','Centre to centre','Middle of one end stud to the other']];
function drawMeasOpts(){
  $('measOpts').innerHTML='';
  MEAS.forEach(([v,t,sm])=>{const b=document.createElement('button');b.type='button';b.className='opt';b.setAttribute('aria-pressed',st.meas===v);
    b.innerHTML=pic(v)+`<span>${t}</span><small>${sm}</small>`;b.onclick=()=>{st.meas=v;drawMeasOpts();render();};$('measOpts').appendChild(b);});
}
function drawThick(){
  const c=$('thickChips'); c.innerHTML='';
  [35,45,70,90].forEach(v=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=v;
    b.setAttribute('aria-pressed',st.customT===''&&st.t===v);b.onclick=()=>{st.t=v;st.customT='';drawThick();render();};c.appendChild(b);});
  const w=document.createElement('label');w.className='customT';
  w.innerHTML=`<input id="tCustom" type="number" inputmode="decimal" min="1" step="0.5" placeholder="Custom" aria-label="Custom stud thickness" value="${st.customT}"><span>mm</span>`;
  c.appendChild(w);
  const inp=w.querySelector('input');
  inp.oninput=()=>{const v=parseFloat(inp.value);st.customT=inp.value;if(v>0)st.t=v;c.querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed','false'));if(!inp.value){st.t=45;drawThick();$('tCustom').focus();}render();};
}
const DATUM=[['outside','End of frame'],['inside','Inside face'],['centre','End stud centre']];
const MARK=[['edge','Near edge'],['centre','Centre']];
function frame(M,t){const O=st.meas==='inside'?M+2*t:st.meas==='outside'?M:M+t;return {O,Lc:O-t,clear:O-2*t};}
function plan(M,t,o){
  const f=frame(M,t); if(!(f.clear>0)) return null;
  const n=o.max?Math.max(0,Math.ceil(f.Lc/o.max)-1):Math.max(0,Math.floor(o.count||0));
  const ctc=f.Lc/(n+1), studs=[];
  for(let i=0;i<=n+1;i++){const c=t/2+i*ctc;studs.push({i,c,l:c-t/2,r:c+t/2,end:i===0||i===n+1});}
  return Object.assign(f,{n,ctc,between:ctc-t,studs});
}
const datumX=t=>st.datum==='outside'?0:st.datum==='inside'?t:t/2;
const datumName=()=>({outside:'the end of the frame (outside face of the end stud)',inside:'the inside face of the end stud',centre:'the centre of the end stud'})[st.datum];
function render(){
  const M=parseFloat($('gap').value), t=st.t;
  store.set('studs',Object.assign({},st,{gap:$('gap').value}));
  const P={'300':plan(M,t,{max:300}),'450':plan(M,t,{max:450}),'600':plan(M,t,{max:600}),custom:plan(M,t,{count:st.count})};
  const cards=$('cards'); cards.innerHTML='';
  if(!P['450']){cards.innerHTML='<div class="warn" style="grid-column:1/-1">The measurement is too small for two end studs of this thickness.</div>';['summary','strip','marks','markHead'].forEach(i=>$(i).innerHTML='');$('markNote').textContent='';return;}
  ['300','450','600'].forEach(k=>{const p=P[k];const b=document.createElement('button');b.type='button';b.className='card';b.setAttribute('aria-pressed',st.pick===k);
    b.innerHTML=(k==='450'?'<span class="badge">Recommended</span>':'')+`<span class="k">${k} max</span><span class="n">${p.n}<small>new stud${p.n===1?'':'s'}</small></span><span class="s">${r1(p.ctc)} <em>ctrs</em></span>`;
    b.onclick=()=>{st.pick=k;render();};cards.appendChild(b);});
  const c=document.createElement('div');c.className='card custom';c.setAttribute('aria-pressed',st.pick==='custom');
  c.innerHTML=`<span class="k">Set count</span><input id="cnt" type="number" min="0" max="200" value="${st.count}" aria-label="Number of new studs"><span class="s">${r1(P.custom.ctc)} <em>ctrs</em></span>`;
  c.onclick=()=>{if(st.pick!=='custom'){st.pick='custom';render();setTimeout(()=>$('cnt').focus(),0);}};
  cards.appendChild(c);
  $('cnt').oninput=e=>{const v=parseInt(e.target.value);if(v>=0&&v<=200){st.count=v;st.pick='custom';render();$('cnt').focus();}};
  const p=P[st.pick], d=datumX(t);
  $('summary').innerHTML=`<div><b>${p.n}</b><span>New studs</span></div><div><b>${r1(p.ctc)}</b><span>Centres</span></div><div><b>${r1(p.between)}</b><span>Clear between</span></div><div><b>${r1(p.clear)}</b><span>Inside to inside</span></div><div><b>${r1(p.O)}</b><span>Overall frame</span></div>`;
  if(p.between<0) $('summary').insertAdjacentHTML('beforeend','<div class="warn" style="flex-basis:100%">Too many studs for this gap. They would overlap.</div>');
  drawStrip(p,t,d,M);
  $('markHead').innerHTML=`<tr><th>Stud</th><th>${st.mark==='edge'?'Near edge ★':'Near edge'}</th><th>${st.mark==='centre'?'Centre ★':'Centre'}</th><th>Far edge</th><th>Gap to next</th></tr>`;
  $('marks').innerHTML=p.studs.map((s,k)=>{const nx=p.studs[k+1];const name=s.i===0?'Left end':s.end?'Right end':'Stud '+s.i;
    return `<tr class="${s.end?'end':''}"><td>${name}</td><td class="${st.mark==='edge'&&!s.end?'hl':''}">${r1(s.l-d)}</td><td class="${st.mark==='centre'&&!s.end?'hl':''}">${r1(s.c-d)}</td><td>${r1(s.r-d)}</td><td>${nx?r1(nx.l-s.r):'–'}</td></tr>`;}).join('');
  $('markNote').textContent=`All figures are measured from ${datumName()}, which is tape zero. "Near edge" is the face of the stud closest to tape zero: square a line there and put an X on the side the stud goes. ★ marks the column shown on the drawing.`;
}
function drawStrip(p,t,d,M){
  const nStuds=p.studs.length,padL=46,padR=46,W=Math.max(720,(nStuds-1)*64+padL+padR),H=360;
  const sc=(W-padL-padR)/p.O, X=mm=>padL+mm*sc, yT=74, yB=184, pl=10;
  let s=`<svg viewBox="0 0 ${W} ${H}" width="${W}" style="width:${W>760?W+'px':'100%'};min-width:${Math.min(W,560)}px" role="img" aria-label="Frame drawing with dimensions">`;
  const [ma,mb]=st.meas==='inside'?[t,p.O-t]:st.meas==='outside'?[0,p.O]:[t/2,p.O-t/2], ym=34;
  s+=`<line x1="${X(ma)}" y1="${ym-6}" x2="${X(ma)}" y2="${yT}" class="sv-meas" stroke-dasharray="3 2"/><line x1="${X(mb)}" y1="${ym-6}" x2="${X(mb)}" y2="${yT}" class="sv-meas" stroke-dasharray="3 2"/>`;
  s+=`<line x1="${X(ma)}" y1="${ym}" x2="${X(mb)}" y2="${ym}" class="sv-meas"/>`+tick(X(ma),ym,'sv-meas')+tick(X(mb),ym,'sv-meas');
  s+=`<rect x="${(X(ma)+X(mb))/2-118}" y="${ym-21}" width="236" height="16" fill="var(--sunk)"/>`;
  s+=`<text x="${(X(ma)+X(mb))/2}" y="${ym-8}" text-anchor="middle" class="sv-meast">Your measurement ${r1(M)} (${({inside:'inside to inside',outside:'outside to outside',centre:'centre to centre'})[st.meas]})</text>`;
  s+=`<rect x="${X(0)}" y="${yT-pl}" width="${p.O*sc}" height="${pl}" class="sv-plate"/><rect x="${X(0)}" y="${yB}" width="${p.O*sc}" height="${pl}" class="sv-plate"/>`;
  p.studs.forEach(q=>{s+=`<rect x="${X(q.l)}" y="${yT}" width="${Math.max(2,t*sc)}" height="${yB-yT}" class="${q.end?'sv-end':'sv-new'}"/>`;
    if(!q.end) s+=`<text x="${X(q.c)}" y="${(yT+yB)/2}" text-anchor="middle" class="sv-num" transform="rotate(-90 ${X(q.c)} ${(yT+yB)/2})">${q.i}</text>`;});
  const yo=232;
  s+=`<line x1="${X(d)}" y1="${yT-pl-4}" x2="${X(d)}" y2="${H-14}" class="sv-datum"/><text x="${X(d)+4}" y="${H-4}" class="sv-datumt">0 · tape hooked here</text>`;
  s+=`<text x="${X(d)+4}" y="${yo-24}" class="sv-cap" style="fill:var(--dim)">Mark ${st.mark==='edge'?'near edge':'centre'} from 0</text><line x1="${X(d)}" y1="${yo}" x2="${X(p.O)}" y2="${yo}" class="sv-dim"/>`;
  p.studs.forEach(q=>{if(q.end)return;const mx=st.mark==='edge'?q.l:q.c;
    s+=`<line x1="${X(mx)}" y1="${yB+pl}" x2="${X(mx)}" y2="${yo+4}" class="sv-ext"/>`+tick(X(mx),yo,'sv-dim')+`<text x="${X(mx)+4}" y="${yo+8}" class="sv-dimt" transform="rotate(90 ${X(mx)+4} ${yo+8})">${r1(mx-d)}</text>`;});
  const yc=316, bayPx=p.ctc*sc;
  s+=`<text x="${X(0)}" y="${yc-14}" class="sv-cap" style="fill:var(--dim)">Centre to centre</text>`;
  for(let k=0;k<p.studs.length-1;k++){const a=X(p.studs[k].c),b=X(p.studs[k+1].c);
    s+=`<line x1="${a}" y1="${yc}" x2="${b}" y2="${yc}" class="sv-dim"/>`+tick(a,yc,'sv-dim')+tick(b,yc,'sv-dim');
    if(bayPx>=44) s+=`<text x="${(a+b)/2}" y="${yc+14}" text-anchor="middle" class="sv-dimt">${r1(p.ctc)}</text>`;}
  if(bayPx<44) s+=`<text x="${(X(p.studs[0].c)+X(p.studs.at(-1).c))/2}" y="${yc+14}" text-anchor="middle" class="sv-dimt">all ${r1(p.ctc)}</text>`;
  $('strip').innerHTML=s+`</svg>`;
}
(function initStuds(){
  const saved=store.get('studs',{}); if(saved.gap) $('gap').value=saved.gap;
  $('gap').oninput=render; drawMeasOpts(); drawThick();
  segBuild('datumSeg',st,'datum',DATUM,render); segBuild('markSeg',st,'mark',MARK,render);
  render();
})();

/* ================= GLASS BALUSTRADE ================= */
const gs=Object.assign({ends:'both',fit:'best',wall:'fixed',step:100,spigN:2,setMode:'auto',pick:0},store.get('glass',{}));
const G_IDS=['gLen','gEndGap','gMin','gMax','gMinW','gMaxW','gSet'];
function autoSet(w){ return w<=400?75:w<=700?100:w<=900?150:200; }
function gPic(kind){
  let s=`<svg viewBox="0 0 120 50" aria-hidden="true"><rect x="4" y="40" width="112" height="5" class="sv-floor"/>`;
  if(kind!=='none') s+=`<rect x="4" y="4" width="6" height="36" class="sv-wall"/>`;
  if(kind==='both') s+=`<rect x="110" y="4" width="6" height="36" class="sv-wall"/>`;
  const x0=kind==='none'?6:15, x1=kind==='both'?105:114, w=(x1-x0-6)/2;
  s+=`<rect x="${x0}" y="8" width="${w}" height="28" class="sv-glass"/><rect x="${x0+w+6}" y="8" width="${w}" height="28" class="sv-glass"/>`;
  return s+`</svg>`;
}
const ENDS=[['both','Wall or post both ends','Gap at each end'],['start','Wall at the start only','Other end finishes open'],['none','Open both ends','Glass to the ends of the run']];
function drawEnds(){
  const e=$('gEnds'); e.innerHTML='';
  ENDS.forEach(([v,t,sm])=>{const b=document.createElement('button');b.type='button';b.className='opt';b.setAttribute('aria-pressed',gs.ends===v);
    b.innerHTML=gPic(v)+`<span>${t}</span><small>${sm}</small>`;b.onclick=()=>{gs.ends=v;gs.pick=0;drawEnds();gRender();};e.appendChild(b);});
}
const num=id=>parseFloat($(id).value);

/* ---- shared glass fitting core (used by Glass Balustrade and Balustrade Plan) ----
   L: clear length of the space. s/e: {open, gap} for each end. c: rules. */
const range=n=>Array.from({length:n},(_,i)=>i);
function fitBay(L,s,e,c){
  const E=(s.open?0:1)+(e.open?0:1), even=c.wall==='even'&&E>0, same=c.fit==='same';
  const gmin=c.gmin, gmax=Math.max(c.gmin,c.gmax), step=+c.step;
  const minW=Math.max(step,c.minW||step), maxW=Math.max(minW,c.maxW||minW);
  const hiGap=same?Math.max(gmax,100):gmax;
  const fixed=even?0:(s.open?0:s.gap)+(e.open?0:e.gap);
  if(!(L>0)) return {err:'This space has no length.'};
  if(!(L-fixed>minW*0.5)) return {err:'Too short for the smallest panel.'};
  const ideal=(gmin+gmax)/2, out=[];
  const sizes=[]; for(let w=Math.ceil(minW/step)*step;w<=maxW+0.01;w+=step) sizes.push(w);
  function evalC(n,w,k){
    const glass=n*w+k*step; let gap=0, sG=s.open?0:s.gap, eG=e.open?0:e.gap;
    if(even){ const slots=n-1+E; gap=(L-glass)/slots; if(!s.open) sG=gap; if(!e.open) eG=gap; }
    else if(n===1){ const extra=L-fixed-glass; if(E===0){ if(Math.abs(extra)>0.5) return null; } else { if(!s.open) sG+=extra/E; if(!e.open) eG+=extra/E; } }
    else gap=(L-fixed-glass)/(n-1);
    if(gap<-0.01||sG<-0.01||eG<-0.01) return null;
    const single=n===1&&!even, g=single?Math.max(s.open?0:sG,e.open?0:eG):gap;
    const ok=single?(E===0||g<=hiGap+0.01):(g>=gmin-0.01&&g<=hiGap+0.01);
    return {n,w,k,step,gap,sG,eG,endGap:s.open?eG:sG,E,sOpen:s.open,eOpen:e.open,L,ok,wide:g>gmax+0.01,score:Math.abs(g-ideal)+(k>0?6:0),mixed:k>0};
  }
  const nLo=Math.max(1,Math.ceil((L-fixed+gmin)/(maxW+hiGap))), nHi=Math.max(nLo,Math.ceil((L-fixed+gmin)/(minW+gmin)));
  for(let n=nLo;n<=Math.min(nHi,nLo+4);n++){
    let best=null, eq=null;
    sizes.forEach(w=>{
      (same?[0]:[0,...range(n-1).map(i=>i+1)]).forEach(k=>{ if(k>0&&w+step>maxW) return; const c2=evalC(n,w,k); if(!c2) return;
        if(!best||(c2.ok&&!best.ok)||(c2.ok===best.ok&&c2.score<best.score)) best=c2;
        if(k===0&&(!eq||(c2.ok&&!eq.ok)||(c2.ok===eq.ok&&c2.score<eq.score))) eq=c2; });
    });
    if(best) out.push(best);
    if(best&&best.mixed&&eq&&eq.ok) out.push(eq);
  }
  out.sort((a,b)=>(b.ok-a.ok)||(a.wide-b.wide)||(a.n-b.n)||(a.mixed-b.mixed));
  const okOnes=out.filter(o=>o.ok);
  if(!out.length) return {err:'No panel layout fits this space.'};
  return {list:(okOnes.length?okOnes:out).slice(0,4),anyOk:okOnes.length>0,gmin,gmax};
}
function layoutBay(o,x0,c){
  // bigger panels (two-size layouts) go in the middle so the run looks balanced
  const big=new Set(); if(o.k>0){ const order=range(o.n).sort((a,b)=>Math.abs(a-(o.n-1)/2)-Math.abs(b-(o.n-1)/2)); for(let i=0;i<o.k;i++) big.add(order[i]); }
  const panels=[]; let x=x0+(o.sOpen?0:o.sG);
  for(let i=0;i<o.n;i++){
    const w=o.w+(big.has(i)?o.step:0), si=c.setMode==='custom'?Math.max(0,+c.set||0):autoSet(w);
    const sp=[x+si,x+w-si]; if(+c.spigN===3) sp.splice(1,0,x+w/2);
    panels.push({i,x,w,si,sp}); x+=w+(i<o.n-1?o.gap:0);
  }
  return panels;
}
const sizeTxt=o=>o.k?`${o.n-o.k}×${o.w} + ${o.k}×${o.w+o.step}`:`${o.n}×${o.w}`;

/* ---- Glass Balustrade tool wrappers ---- */
function gCfg(){ return {gmin:Math.max(0,num('gMin')||0),gmax:Math.max(0,num('gMax')||0),step:+gs.step,minW:num('gMinW'),maxW:num('gMaxW'),fit:gs.fit,wall:gs.wall,spigN:+gs.spigN,setMode:gs.setMode,set:num('gSet')}; }
function gOptions(){
  const eg=Math.max(0,num('gEndGap')||0);
  return fitBay(num('gLen'),{open:gs.ends==='none',gap:eg},{open:gs.ends!=='both',gap:eg},gCfg());
}
function layout(o){ return {panels:layoutBay(o,0,gCfg())}; }
function gRender(){
  const saved={}; G_IDS.forEach(id=>saved[id]=$(id).value); store.set('glass',Object.assign({},gs,{vals:saved}));
  $('gSetWrap').hidden=gs.setMode!=='custom';
  $('gWallWrap').hidden=gs.ends==='none';
  $('gEndGapWrap').hidden=gs.ends==='none'||gs.wall==='even';
  const R=gOptions(), cards=$('gCards'); cards.innerHTML='';
  if(R.err||!R.list.length){ cards.innerHTML=`<div class="warn" style="grid-column:1/-1">${R.err||'No panel layout fits. Try a wider gap range or different panel sizes.'}</div>`; ['gSummary','gStrip','gRows','gHead','gShop'].forEach(i=>$(i).innerHTML=''); $('gNote').textContent=''; return; }
  if(gs.pick>=R.list.length) gs.pick=0;
  R.list.forEach((o,idx)=>{
    const b=document.createElement('button');b.type='button';b.className='card'+(o.ok?'':' off');b.setAttribute('aria-pressed',idx===gs.pick);
    const sizeTxt=o.k?`${o.n-o.k}×${o.w} + ${o.k}×${o.w+o.step}`:`${o.n}×${o.w}`;
    const badge=idx===0&&o.ok?'<span class="badge">Recommended</span>':!o.ok?'<span class="badge alt">Outside gap range</span>':o.wide?'<span class="badge alt">Wider than your max</span>':'';
    b.innerHTML=badge+`<span class="k">${o.mixed?'Two sizes':'All the same'}</span><span class="n">${o.n}<small>panel${o.n>1?'s':''}</small></span><span class="s">${sizeTxt}</span><span class="s">${o.n>1?r1(o.gap):r1(o.endGap)} <em>${o.n>1?'gaps':'end gaps'}</em></span>`;
    b.onclick=()=>{gs.pick=idx;gRender();};cards.appendChild(b);
  });
  const o=R.list[gs.pick], Ly=layout(o);
  const spigTotal=Ly.panels.reduce((a,p)=>a+p.sp.length,0);
  $('gSummary').innerHTML=`<div><b>${o.n}</b><span>Panels</span></div><div><b>${o.n>1?r1(o.gap):'–'}</b><span>Gap between</span></div><div><b>${o.E?r1(o.E===1&&o.n>0?o.endGap:o.endGap):'0'}</b><span>Gap at wall</span></div><div><b>${spigTotal}</b><span>Spigots</span></div><div><b>${r0(o.L)}</b><span>Run length</span></div>`;
  if(o.ok&&o.wide) $('gSummary').insertAdjacentHTML('beforeend',`<div class="warn" style="flex-basis:100%">These gaps are wider than your ${r0(R.gmax)} mm max to keep every panel the same size. They're still under the 100 mm pool fence limit.</div>`);
  if(!o.ok) $('gSummary').insertAdjacentHTML('beforeend',`<div class="warn" style="flex-basis:100%">No layout keeps the gaps between ${r0(R.gmin)} and ${r0(R.gmax)} mm with these panel sizes. This is the closest.${o.gap>100?' The gap is over 100 mm, which is not allowed on a pool fence.':''}</div>`);
  const tally={}; Ly.panels.forEach(p=>tally[p.w]=(tally[p.w]||0)+1);
  $('gShop').innerHTML=Object.entries(tally).sort((a,b)=>b[0]-a[0]).map(([w,c])=>`<span><b>${c}×</b>${w} mm panel</span>`).join('')+`<span><b>${spigTotal}×</b>spigot</span>`;
  gDraw(o,Ly);
  const maxSp=+gs.spigN;
  $('gHead').innerHTML=`<tr><th>Panel</th><th>Width</th><th>Glass starts</th><th>Glass ends</th>${range(maxSp).map(i=>`<th>Spigot ${i+1} ★</th>`).join('')}<th>Set-in</th></tr>`;
  $('gRows').innerHTML=Ly.panels.map(p=>`<tr><td>Panel ${p.i+1}</td><td>${r0(p.w)}</td><td>${r1(p.x)}</td><td>${r1(p.x+p.w)}</td>${p.sp.map(v=>`<td class="hl">${r1(v)}</td>`).join('')}<td>${r0(p.si)}</td></tr>`).join('');
  const startTxt=o.E>0?'the face of the wall or post at the start':'the start of the run';
  $('gNote').textContent=`All positions are measured from ${startTxt}, which is tape zero. ★ Spigot positions are to the centre of each spigot. Spigot-to-spigot across a gap is the set-in on each side plus the gap.`;
}
function gDraw(o,Ly){
  const padL=40,padR=40,W=Math.max(720,o.n*150+padL+padR),H=360;
  const sc=(W-padL-padR)/o.L, X=mm=>padL+mm*sc;
  const yTop=58, yBot=168, yFloor=188;
  let s=`<svg viewBox="0 0 ${W} ${H}" width="${W}" style="width:${W>760?W+'px':'100%'};min-width:${Math.min(W,560)}px" role="img" aria-label="Glass balustrade elevation with dimensions">`;
  // overall
  const ym=26;
  s+=`<line x1="${X(0)}" y1="${ym}" x2="${X(o.L)}" y2="${ym}" class="sv-meas"/>`+tick(X(0),ym,'sv-meas')+tick(X(o.L),ym,'sv-meas');
  s+=`<rect x="${X(o.L/2)-90}" y="${ym-19}" width="180" height="15" fill="var(--sunk)"/><text x="${X(o.L/2)}" y="${ym-7}" text-anchor="middle" class="sv-meast">Run length ${r0(o.L)}</text>`;
  // floor + walls
  s+=`<rect x="${X(0)-8}" y="${yFloor}" width="${o.L*sc+16}" height="8" class="sv-floor"/>`;
  if(o.E>=1) s+=`<rect x="${X(0)-12}" y="${yTop-14}" width="12" height="${yFloor-yTop+14}" class="sv-wall"/>`;
  if(o.E===2) s+=`<rect x="${X(o.L)}" y="${yTop-14}" width="12" height="${yFloor-yTop+14}" class="sv-wall"/>`;
  // panels
  Ly.panels.forEach(p=>{
    s+=`<rect x="${X(p.x)}" y="${yTop}" width="${p.w*sc}" height="${yBot-yTop}" class="sv-glass"/>`;
    s+=`<text x="${X(p.x+p.w/2)}" y="${(yTop+yBot)/2+4}" text-anchor="middle" class="sv-big">${r0(p.w)}</text>`;
    p.sp.forEach(v=>s+=`<rect x="${X(v)-5}" y="${yBot-14}" width="10" height="${yFloor-yBot+14}" class="sv-spig"/>`);
  });
  // chain: end gap | panel | gap ...
  const yc=226; const segs=[];
  if(o.E>0) segs.push([0,Ly.panels[0].x,'gap']);
  Ly.panels.forEach((p,i)=>{segs.push([p.x,p.x+p.w,'panel']); if(i<Ly.panels.length-1) segs.push([p.x+p.w,Ly.panels[i+1].x,'gap']);});
  const last=Ly.panels.at(-1); if(o.L-(last.x+last.w)>0.4) segs.push([last.x+last.w,o.L,'gap']);
  s+=`<text x="${X(0)+4}" y="${yc-20}" class="sv-cap" style="fill:var(--fg)">Panels and gaps</text>`;
  segs.forEach(([a,b,k])=>{ s+=`<line x1="${X(a)}" y1="${yc}" x2="${X(b)}" y2="${yc}" class="sv-meas" style="stroke-width:1"/>`+tick(X(a),yc,'sv-meas')+tick(X(b),yc,'sv-meas');
    const wpx=(b-a)*sc, val=r1(b-a);
    if(k==='gap'){ s+=`<text x="${X((a+b)/2)}" y="${yc+14}" text-anchor="middle" class="sv-dimt" style="fill:var(--fg)">${val}</text>`; }
    else if(wpx>40) s+=`<text x="${X((a+b)/2)}" y="${yc-3}" text-anchor="middle" class="sv-dimt" style="fill:var(--fg)">${val}</text>`; });
  // datum
  s+=`<line x1="${X(0)}" y1="${yTop-20}" x2="${X(0)}" y2="${H-14}" class="sv-datum"/><text x="${X(0)+4}" y="${H-4}" class="sv-datumt">0 · tape hooked here</text>`;
  // spigot ordinates
  const yo=262;
  s+=`<text x="${X(0)+4}" y="${yo-22}" class="sv-cap" style="fill:var(--dim)">Spigot centres from 0</text><line x1="${X(0)}" y1="${yo}" x2="${X(o.L)}" y2="${yo}" class="sv-dim"/>`;
  Ly.panels.forEach(p=>p.sp.forEach(v=>{
    s+=`<line x1="${X(v)}" y1="${yFloor+8}" x2="${X(v)}" y2="${yo+4}" class="sv-ext"/>`+tick(X(v),yo,'sv-dim')+`<text x="${X(v)+4}" y="${yo+8}" class="sv-dimt" transform="rotate(90 ${X(v)+4} ${yo+8})">${r1(v)}</text>`;
  }));
  $('gStrip').innerHTML=s+`</svg>`;
}
(function initGlass(){
  const saved=store.get('glass',{}); if(saved.vals) G_IDS.forEach(id=>{ if(saved.vals[id]!=null&&saved.vals[id]!=='') $(id).value=saved.vals[id]; });
  drawEnds();
  segBuild('gStep',gs,'step',[[50,'50 mm'],[100,'100 mm']],()=>{gs.pick=0;gRender();});
  segBuild('gSpigN',gs,'spigN',[[2,'2'],[3,'3']],gRender);
  segBuild('gFit',gs,'fit',[['best','Best fit (may mix 2 sizes)'],['same','All the same, even gaps']],()=>{gs.pick=0;gRender();});
  segBuild('gWall',gs,'wall',[['fixed','Fixed size'],['even','Same as panel gaps']],()=>{gs.pick=0;gRender();});
  segBuild('gSetMode',gs,'setMode',[['auto','Typical for size'],['custom','Set my own']],gRender);
  G_IDS.forEach(id=>$(id).addEventListener('input',()=>{ if(id!=='gSet') gs.pick=0; gRender(); }));
  gRender();
})();

/* ================= BALUSTRADE PLAN =================
   Needs: $, r0, r1, tick, segBuild, fitBay, layoutBay, sizeTxt, range from the kit.
   Storage goes through MK_STORE = {ready:Promise, list():Promise<job[]>, save(job), remove(id), label:string, signedIn:bool}
*/
const PL={jobs:{},cur:null,isEx:true,sel:0,dirty:new Set(),loaded:false};
const END_TYPES=[['wall','Wall'],['post','Post'],['corner','Corner'],['open','Open end']];
const TURNS=[['left','Turn left'],['right','Turn right'],['straight','Straight on'],['angle','Set angle']];
const pid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const pclone=o=>JSON.parse(JSON.stringify(o));
function pCfgDefault(){return {gmin:30,gmax:50,step:100,minW:200,maxW:1200,fit:'best',wall:'fixed',spigN:2,setMode:'auto',set:150,wallGap:20,cornerGap:20,postSize:65};}
function pSide(name,len,turn,start,end){return {id:pid(),name,len,turn,ang:90,start,end,posts:[],picks:{}};}
function pNewJob(name){const j={id:pid(),name:name||'New job',addr:'',updated:Date.now(),cfg:pCfgDefault(),sides:[pSide('Side 1',3000,'left','wall','open')]};return j;}
function pExample(){
  const j={id:'example',name:'Example deck',addr:'',updated:0,cfg:pCfgDefault(),sides:[
    pSide('Left side',3600,'left','wall','corner'),
    pSide('Front',5400,'left','corner','corner'),
    pSide('Right side',3600,'left','corner','wall')]};
  j.sides[1].posts.push({id:pid(),at:2700,size:65});
  return j;
}

/* ---- geometry ---- */
function pBays(side,c){
  const ps=+c.postSize||0, gapFor=t=>t==='corner'?+c.cornerGap||0:+c.wallGap||0;
  const posts=[...side.posts].filter(p=>p.at>0&&p.at<side.len).sort((a,b)=>a.at-b.at);
  const marks=[];  // every post along the side, ends included
  let a=side.start==='post'?ps/2:0, aType=side.start;
  if(side.start==='post') marks.push({at:0,size:ps,end:true});
  const bays=[];
  const push=(b,bType)=>{const L=b-a, s={open:aType==='open',gap:gapFor(aType)}, e={open:bType==='open',gap:gapFor(bType)};
    const fit=fitBay(L,s,e,c); const i=bays.length; let idx=+(side.picks[i]||0); if(fit.list&&idx>=fit.list.length) idx=0;
    const o=fit.list?fit.list[idx]:null; bays.push({i,a,b,L,aType,bType,fit,idx,o,panels:o?layoutBay(o,a,c):[]});};
  posts.forEach(p=>{const sz=+p.size||ps; push(p.at-sz/2,'post'); marks.push({at:p.at,size:sz,id:p.id}); a=p.at+sz/2; aType='post';});
  const bEnd=side.end==='post'?side.len-ps/2:side.len;
  push(bEnd,side.end);
  if(side.end==='post') marks.push({at:side.len,size:ps,end:true});
  return {bays,marks};
}
function pVerts(job){
  let x=0,y=0,th=90; const v=[{x,y}], dirs=[];
  job.sides.forEach((s,i)=>{
    if(i>0){ if(s.turn==='left') th-=90; else if(s.turn==='right') th+=90; else if(s.turn==='angle') th-=(+s.ang||0); }
    const r=th*Math.PI/180, d={x:Math.cos(r),y:Math.sin(r)}; dirs.push(d);
    x+=d.x*(+s.len||0); y+=d.y*(+s.len||0); v.push({x,y});
  });
  return {v,dirs};
}

/* ---- rendering ---- */
function pRenderAll(){ pJobBar(); pTabs(); pSideEditor(); pRules(); pChanged(true); }
function pChanged(noSave){ pPlan(); pTabs(); pSideView(); pTotals(); if(!noSave) pTouch(); }
const pc=()=>PL.cur;
function pJobBar(){
  const s=$('pJobSel'); s.innerHTML='';
  const list=Object.values(PL.jobs).sort((a,b)=>(b.updated||0)-(a.updated||0));
  if(PL.isEx){const o=document.createElement('option');o.value='example';o.textContent='Example (not saved)';o.selected=true;s.appendChild(o);}
  list.forEach(j=>{const o=document.createElement('option');o.value=j.id;o.textContent=j.name||'Untitled job';o.selected=!PL.isEx&&j.id===pc().id;s.appendChild(o);});
  $('pBanner').hidden=!PL.isEx; $('pJobName').value=pc().name||''; $('pJobAddr').value=pc().addr||''; $('pDelJob').hidden=PL.isEx;
}
function pTabs(){
  const t=$('pTabs'); t.innerHTML='';
  pc().sides.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.className='chip';b.setAttribute('aria-pressed',i===PL.sel);
    b.textContent=`${s.name||'Side '+(i+1)} · ${r0(s.len)}`; b.onclick=()=>{PL.sel=i;pRenderAll();}; t.appendChild(b);});
  const add=document.createElement('button');add.type='button';add.className='chip add';add.textContent='+ Add side';
  add.onclick=()=>{const S=pc().sides, last=S[S.length-1]; if(last&&last.end==='wall'||last&&last.end==='open') last.end='corner';
    S.push(pSide('Side '+(S.length+1),3000,'left',last?(last.end==='post'?'post':'corner'):'wall','open')); PL.sel=S.length-1; pRenderAll(); pTouch();};
  t.appendChild(add);
}
function pPlan(){
  const J=pc(), c=J.cfg, {v,dirs}=pVerts(J);
  const xs=v.map(p=>p.x), ys=v.map(p=>p.y), minX=Math.min(...xs), maxX=Math.max(...xs), minY=Math.min(...ys), maxY=Math.max(...ys);
  const span=Math.max(maxX-minX,maxY-minY,1000), pad=span*0.16, fs=span*0.034;
  const W=maxX-minX+2*pad, H=maxY-minY+2*pad;
  const cx=xs.reduce((a,b)=>a+b,0)/xs.length, cy=ys.reduce((a,b)=>a+b,0)/ys.length;
  let s=`<svg viewBox="${minX-pad} ${minY-pad} ${W} ${H}" role="img" aria-label="Plan of the balustrade">`;
  s+=`<polygon points="${v.map(p=>p.x+','+p.y).join(' ')}" class="pl-deck"/>`;
  // house line when it starts and ends at a wall
  const S=J.sides;
  if(S.length>1&&S[0].start==='wall'&&S[S.length-1].end==='wall'){const a=v[0],b=v[v.length-1];
    s+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="pl-house" vector-effect="non-scaling-stroke"/><text x="${(a.x+b.x)/2}" y="${(a.y+b.y)/2-fs*0.6}" text-anchor="middle" class="pl-lbl" font-size="${fs*0.9}">House / wall</text>`;}
  S.forEach((side,i)=>{
    const p0=v[i], d=dirs[i], P=t=>({x:p0.x+d.x*t,y:p0.y+d.y*t}), p1=v[i+1];
    const sel=i===PL.sel, {bays,marks}=pBays(side,c);
    s+=`<line x1="${p0.x}" y1="${p0.y}" x2="${p1.x}" y2="${p1.y}" class="pl-edge${sel?' on':''}" vector-effect="non-scaling-stroke"/>`;
    bays.forEach(b=>b.panels.forEach(pn=>{const a=P(pn.x),e=P(pn.x+pn.w);
      s+=`<line x1="${a.x}" y1="${a.y}" x2="${e.x}" y2="${e.y}" class="pl-glass${sel?' on':''}" vector-effect="non-scaling-stroke"/>`;
      pn.sp.forEach(t=>{const q=P(t); s+=`<circle cx="${q.x}" cy="${q.y}" r="${span*0.006}" class="pl-spig"/>`;});}));
    marks.forEach(m=>{const q=P(m.at), h=Math.max(m.size,span*0.012)/2; s+=`<rect x="${q.x-h}" y="${q.y-h}" width="${2*h}" height="${2*h}" class="pl-post"/>`;});
    ['start','end'].forEach(k=>{ if(side[k]!=='wall') return; const q=k==='start'?p0:p1, n={x:-d.y,y:d.x}, L=span*0.05;
      s+=`<line x1="${q.x-n.x*L}" y1="${q.y-n.y*L}" x2="${q.x+n.x*L}" y2="${q.y+n.y*L}" class="pl-wall" vector-effect="non-scaling-stroke"/>`; });
    // label outside the shape
    const m=P(side.len/2); let n={x:-d.y,y:d.x}; if((m.x-cx)*n.x+(m.y-cy)*n.y<0) n={x:-n.x,y:-n.y};
    const off=fs*2.4, lx=m.x+n.x*off, ly=m.y+n.y*off;
    s+=`<text x="${lx}" y="${ly}" text-anchor="middle" class="pl-name${sel?' on':''}" font-size="${fs}">${esc(side.name||'Side '+(i+1))}</text>`;
    s+=`<text x="${lx}" y="${ly+fs*1.1}" text-anchor="middle" class="pl-len" font-size="${fs*0.85}">${r0(side.len)}</text>`;
    s+=`<line x1="${p0.x}" y1="${p0.y}" x2="${p1.x}" y2="${p1.y}" class="pl-hit" data-side="${i}" stroke-width="${span*0.05}"/>`;
  });
  // start marker
  s+=`<circle cx="${v[0].x}" cy="${v[0].y}" r="${span*0.012}" class="pl-start"/>`;
  $('pPlan').innerHTML=s+'</svg>';
}
function esc(t){return String(t??'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));}

function pField(label,obj,key,{unit='mm',step=1,min=0,structural=false,text=false,ph=''}={}){
  const wrap=document.createElement('label'); wrap.className='field';
  wrap.innerHTML=`<span class="lbl">${label}</span>`+(text?`<input type="text" placeholder="${ph}">`:`<span class="unit"><input type="number" inputmode="decimal" min="${min}" step="${step}"><i>${unit}</i></span>`);
  const inp=wrap.querySelector('input'); inp.value=obj[key]??'';
  inp.addEventListener('input',()=>{ if(text){obj[key]=inp.value;} else {const v=parseFloat(inp.value); if(isNaN(v)) return; obj[key]=v;} structural?(pRenderAll(),pTouch()):pChanged(); });
  return wrap;
}
function pSelect(label,obj,key,opts,after){
  const wrap=document.createElement('label'); wrap.className='field';
  wrap.innerHTML=`<span class="lbl">${label}</span><select>${opts.map(([v,t])=>`<option value="${v}"${String(obj[key])===v?' selected':''}>${t}</option>`).join('')}</select>`;
  const s=wrap.querySelector('select'); s.onchange=()=>{obj[key]=s.value; after&&after(s.value); pRenderAll(); pTouch();};
  return wrap;
}
function pSideEditor(){
  const J=pc(), i=Math.min(PL.sel,J.sides.length-1); PL.sel=i; const side=J.sides[i], box=$('pSideEd'); box.innerHTML='';
  const prev=J.sides[i-1], next=J.sides[i+1];
  const r1_=document.createElement('div'); r1_.className='row';
  r1_.append(pField('Side name',side,'name',{text:true}), pField('Length of this side',side,'len',{min:100}));
  if(i>0){ r1_.append(pSelect('From the last side',side,'turn',TURNS)); if(side.turn==='angle') r1_.append(pField('Angle (left is +)',side,'ang',{unit:'°',min:-180})); }
  const r2=document.createElement('div'); r2.className='row';
  r2.append(pSelect('Starts at',side,'start',END_TYPES,v=>{ if(prev&&(v==='corner'||v==='post')) prev.end=v; }),
            pSelect('Ends at',side,'end',END_TYPES,v=>{ if(next&&(v==='corner'||v==='post')) next.start=v; }));
  box.append(r1_,r2);
  // posts
  const ph=document.createElement('div'); ph.className='subhead';
  ph.innerHTML=`<h3>Posts along this side</h3><span class="note">Centre measured from the start of the side</span>`;
  box.append(ph);
  side.posts.forEach((p,k)=>{const row=document.createElement('div'); row.className='postrow';
    row.append(pField('Post '+(k+1)+' centre',p,'at'), pField('Post size',p,'size',{min:10}));
    const del=document.createElement('button'); del.type='button'; del.className='btn small ghost'; del.textContent='Remove';
    del.onclick=()=>{side.posts.splice(k,1); side.picks={}; pRenderAll(); pTouch();}; row.append(del); box.append(row);});
  const acts=document.createElement('div'); acts.className='actions';
  const addP=document.createElement('button'); addP.type='button'; addP.className='btn small'; addP.textContent='+ Add post';
  addP.onclick=()=>{ const {bays}=pBays(side,J.cfg); const big=bays.reduce((a,b)=>b.L>a.L?b:a,bays[0]); side.posts.push({id:pid(),at:Math.round((big.a+big.b)/2),size:+J.cfg.postSize||65}); side.picks={}; pRenderAll(); pTouch(); };
  acts.append(addP);
  if(J.sides.length>1){ const del=document.createElement('button'); del.type='button'; del.className='btn small danger'; del.textContent='Delete this side'; let t=null;
    del.onclick=()=>{ if(!del.classList.contains('armed')){del.classList.add('armed');del.textContent='Tap again to delete';t=setTimeout(()=>{del.classList.remove('armed');del.textContent='Delete this side';},3000);return;}
      clearTimeout(t); J.sides.splice(i,1); PL.sel=Math.max(0,i-1); pRenderAll(); pTouch(); }; acts.append(del); }
  box.append(acts);
}
function pRules(){
  const c=pc().cfg, b=$('pRulesBody'); b.innerHTML='';
  const r=document.createElement('div'); r.className='row';
  r.append(pField('Gap at wall / post',c,'wallGap'),pField('Gap at a corner',c,'cornerGap'),pField('Gap between panels, min',c,'gmin'),pField('Gap between panels, max',c,'gmax'));
  const r2=document.createElement('div'); r2.className='row';
  r2.append(pField('Smallest panel',c,'minW',{min:50}),pField('Largest panel',c,'maxW',{min:100}),pField('Standard post size',c,'postSize',{min:10}));
  if(c.setMode==='custom') r2.append(pField('Spigot set-in',c,'set'));
  const segs=document.createElement('div'); segs.className='two';
  const mk=(label,id)=>{const d=document.createElement('div'); d.innerHTML=`<span class="lbl">${label}</span><div class="seg" id="${id}"></div>`; return d;};
  segs.append(mk('Panel sizes','pFit'),mk('Gaps at wall / post / corner','pWall'),mk('Glass sizes come in steps of','pStep'),mk('Spigots per panel','pSpN'),mk('Spigot centre in from glass edge','pSet'));
  b.append(segs,r,r2);
  const re=()=>{ Object.values(pc().sides).forEach(s=>s.picks={}); pChanged(); };
  segBuild('pFit',c,'fit',[['best','Best fit (may mix 2 sizes)'],['same','All the same, even gaps']],re);
  segBuild('pWall',c,'wall',[['fixed','Fixed size'],['even','Same as panel gaps']],re);
  segBuild('pStep',c,'step',[[50,'50 mm'],[100,'100 mm']],re);
  segBuild('pSpN',c,'spigN',[[2,'2'],[3,'3']],()=>pChanged());
  segBuild('pSet',c,'setMode',[['auto','Typical for size'],['custom','Set my own']],()=>{pRules();pChanged();});
}
const TYPE_NAME={wall:'wall',post:'post',corner:'corner',open:'open end'};
function pSideView(){
  const J=pc(), side=J.sides[PL.sel], c=J.cfg, {bays,marks}=pBays(side,c);
  $('pSideTitle').textContent=side.name||'Side '+(PL.sel+1);
  // bay option chips
  const bx=$('pBays'); bx.innerHTML='';
  bays.forEach(b=>{
    const d=document.createElement('div'); d.className='bay';
    d.innerHTML=`<p class="bayhead"><b>Space ${b.i+1}</b> · ${TYPE_NAME[b.aType]} to ${TYPE_NAME[b.bType]} · <span class="mono">${r1(b.L)} mm</span></p>`;
    const chips=document.createElement('div'); chips.className='chips';
    if(b.fit.err){ chips.innerHTML=`<span class="warn">${b.fit.err}</span>`; }
    else b.fit.list.forEach((o,idx)=>{const btn=document.createElement('button');btn.type='button';btn.className='chip'+(o.ok?'':' off');btn.setAttribute('aria-pressed',idx===b.idx);
      const g=o.n>1?r1(o.gap):r1(o.endGap);
      btn.innerHTML=`${sizeTxt(o)} <span class="mono">· ${g} gap${o.n>1?'s':''}</span>${idx===0&&o.ok?' ★':''}${o.wide?' (wide)':''}${!o.ok?' (out of range)':''}`;
      btn.onclick=()=>{side.picks[b.i]=idx; pChanged();}; chips.appendChild(btn);});
    d.appendChild(chips); bx.appendChild(d);
  });
  pElev(side,bays,marks);
  // table
  const sp=+c.spigN;
  $('pHead').innerHTML=`<tr><th>Space</th><th>Panel</th><th>Width</th><th>Glass starts</th><th>Glass ends</th>${range(sp).map(k=>`<th>Spigot ${k+1}</th>`).join('')}</tr>`;
  let rows='', n=0;
  bays.forEach(b=>{ b.panels.forEach(p=>{n++; rows+=`<tr><td>${b.i+1}</td><td>${n}</td><td>${r0(p.w)}</td><td>${r1(p.x)}</td><td>${r1(p.x+p.w)}</td>${p.sp.map(v=>`<td class="hl">${r1(v)}</td>`).join('')}</tr>`;}); });
  marks.forEach((m,k)=>rows+=`<tr class="end"><td colspan="2">Post</td><td>${r0(m.size)} sq</td><td colspan="${2+sp}">Centre at <b class="mono">${r1(m.at)}</b></td></tr>`);
  $('pRows').innerHTML=rows||`<tr><td colspan="${5+sp}">No glass fits on this side yet.</td></tr>`;
}
function pElev(side,bays,marks){
  const L=Math.max(+side.len||1,1), panels=bays.flatMap(b=>b.panels), padL=40,padR=40, W=Math.max(720,(panels.length+marks.length)*120+padL+padR), H=372;
  const sc=(W-padL-padR)/L, X=mm=>padL+mm*sc, yTop=58,yBot=168,yFloor=188;
  let s=`<svg viewBox="0 0 ${W} ${H}" width="${W}" style="width:${W>760?W+'px':'100%'};min-width:${Math.min(W,560)}px" role="img" aria-label="Side elevation with dimensions">`;
  const ym=26;
  s+=`<line x1="${X(0)}" y1="${ym}" x2="${X(L)}" y2="${ym}" class="sv-meas"/>`+tick(X(0),ym,'sv-meas')+tick(X(L),ym,'sv-meas');
  s+=`<rect x="${X(L/2)-90}" y="${ym-19}" width="180" height="15" fill="var(--sunk)"/><text x="${X(L/2)}" y="${ym-7}" text-anchor="middle" class="sv-meast">Side length ${r0(L)}</text>`;
  s+=`<rect x="${X(0)-8}" y="${yFloor}" width="${L*sc+16}" height="8" class="sv-floor"/>`;
  if(side.start==='wall') s+=`<rect x="${X(0)-12}" y="${yTop-14}" width="12" height="${yFloor-yTop+14}" class="sv-wall"/>`;
  if(side.end==='wall') s+=`<rect x="${X(L)}" y="${yTop-14}" width="12" height="${yFloor-yTop+14}" class="sv-wall"/>`;
  ['start','end'].forEach(k=>{ if(side[k]==='corner'){ const x=k==='start'?X(0):X(L); s+=`<line x1="${x}" y1="${yTop-14}" x2="${x}" y2="${yFloor}" class="sv-meas" stroke-dasharray="4 3"/><text x="${x}" y="${yTop-18}" text-anchor="middle" class="sv-cap">corner</text>`; }});
  marks.forEach(m=>s+=`<rect x="${X(m.at-m.size/2)}" y="${yTop-10}" width="${Math.max(4,m.size*sc)}" height="${yFloor-yTop+10}" class="sv-post"/>`);
  panels.forEach(p=>{ s+=`<rect x="${X(p.x)}" y="${yTop}" width="${p.w*sc}" height="${yBot-yTop}" class="sv-glass"/><text x="${X(p.x+p.w/2)}" y="${(yTop+yBot)/2+4}" text-anchor="middle" class="sv-big">${r0(p.w)}</text>`;
    p.sp.forEach(v=>s+=`<rect x="${X(v)-5}" y="${yBot-14}" width="10" height="${yFloor-yBot+14}" class="sv-spig"/>`); });
  // chain of everything along the side
  const occ=[...panels.map(p=>[p.x,p.x+p.w,'panel']),...marks.map(m=>[Math.max(0,m.at-m.size/2),Math.min(L,m.at+m.size/2),'post'])].sort((a,b)=>a[0]-b[0]);
  const segs=[]; let cur=0; occ.forEach(o=>{ if(o[0]-cur>0.4) segs.push([cur,o[0],'gap']); segs.push(o); cur=Math.max(cur,o[1]); }); if(L-cur>0.4) segs.push([cur,L,'gap']);
  const yc=226;
  s+=`<text x="${X(0)+4}" y="${yc-20}" class="sv-cap" style="fill:var(--fg)">Panels, posts and gaps</text>`;
  segs.forEach(([a,b,k])=>{ s+=`<line x1="${X(a)}" y1="${yc}" x2="${X(b)}" y2="${yc}" class="sv-meas" style="stroke-width:1"/>`+tick(X(a),yc,'sv-meas')+tick(X(b),yc,'sv-meas');
    const wpx=(b-a)*sc; if(k==='gap'||k==='post') s+=`<text x="${X((a+b)/2)}" y="${yc+14}" text-anchor="middle" class="sv-dimt" style="fill:var(--fg)">${r1(b-a)}</text>`;
    else if(wpx>40) s+=`<text x="${X((a+b)/2)}" y="${yc-3}" text-anchor="middle" class="sv-dimt" style="fill:var(--fg)">${r1(b-a)}</text>`; });
  s+=`<line x1="${X(0)}" y1="${yTop-20}" x2="${X(0)}" y2="${H-14}" class="sv-datum"/><text x="${X(0)+4}" y="${H-4}" class="sv-datumt">0 · start of ${esc(side.name||'side')}</text>`;
  const yo=268;
  s+=`<text x="${X(0)+4}" y="${yo-22}" class="sv-cap" style="fill:var(--dim)">Spigot and post centres from 0</text><line x1="${X(0)}" y1="${yo}" x2="${X(L)}" y2="${yo}" class="sv-dim"/>`;
  const ord=[...panels.flatMap(p=>p.sp.map(v=>[v,'s'])),...marks.map(m=>[m.at,'p'])];
  ord.forEach(([v,k])=>{ s+=`<line x1="${X(v)}" y1="${yFloor+8}" x2="${X(v)}" y2="${yo+4}" class="sv-ext"/>`+tick(X(v),yo,'sv-dim')+`<text x="${X(v)+4}" y="${yo+8}" class="sv-dimt" style="${k==='p'?'fill:var(--fg);font-weight:700':''}" transform="rotate(90 ${X(v)+4} ${yo+8})">${r1(v)}${k==='p'?' P':''}</text>`; });
  $('pElev').innerHTML=s+'</svg>';
}
function pAllPosts(J){
  let n=0; J.sides.forEach((s,i)=>{ n+=s.posts.filter(p=>p.at>0&&p.at<s.len).length; if(s.start==='post'&&!(i>0&&J.sides[i-1].end==='post')) n++; if(s.end==='post') n++; });
  return n;
}
function pTotals(){
  const J=pc(), tally={}; let spig=0, metres=0;
  J.sides.forEach(s=>{ metres+=+s.len||0; pBays(s,J.cfg).bays.forEach(b=>b.panels.forEach(p=>{tally[p.w]=(tally[p.w]||0)+1; spig+=p.sp.length;})); });
  const posts=pAllPosts(J);
  $('pTotals').innerHTML=Object.entries(tally).sort((a,b)=>b[0]-a[0]).map(([w,c])=>`<span><b>${c}×</b>${w} mm panel</span>`).join('')+`<span><b>${spig}×</b>spigot</span>`+(posts?`<span><b>${posts}×</b>post</span>`:'')+`<span><b>${(metres/1000).toFixed(2)}</b>m of balustrade</span>`;
}
function pCopyText(){
  const J=pc(), L=[`${J.name}${J.addr?' – '+J.addr:''}`, 'All positions from the start of each side, to centres. mm.'];
  J.sides.forEach((s,i)=>{ const {bays,marks}=pBays(s,J.cfg); L.push('',`${s.name||'Side '+(i+1)} (${r0(s.len)}, ${TYPE_NAME[s.start]} to ${TYPE_NAME[s.end]})`);
    let n=0; bays.forEach(b=>b.panels.forEach(p=>{n++; L.push(`  Panel ${n}: ${r0(p.w)} wide, glass ${r1(p.x)}–${r1(p.x+p.w)}, spigots at ${p.sp.map(r1).join(', ')}`);}));
    marks.forEach(m=>L.push(`  Post ${r0(m.size)} sq at ${r1(m.at)}`)); });
  return L.join('\n');
}

/* ---- jobs + saving ---- */
function pStatus(t){ $('pStatus').textContent=t; }
let pSaveT=null, pChain=Promise.resolve();
function pTouch(){
  if(PL.isEx) return;
  const J=pc(); J.updated=Date.now(); PL.jobs[J.id]=J; PL.dirty.add(J.id);
  pStatus('Saving…'); clearTimeout(pSaveT); pSaveT=setTimeout(pFlush,900);
}
function pFlush(){
  const ids=[...PL.dirty]; PL.dirty.clear(); const st=MK_STORE;
  ids.forEach(id=>{ const j=PL.jobs[id]; if(!j) return; const body=pclone(j);
    pChain=pChain.then(async()=>{ try{ await st.save(body,'balustrade'); pStatus(st.label||'Saved'); }
      catch(e){ PL.dirty.add(id); pStatus(e&&e.message?e.message:'Not saved yet, retrying'); clearTimeout(pSaveT); pSaveT=setTimeout(pFlush,5000); } }); });
}
async function pLoad(){
  const st=MK_STORE; if(!st) return;
  try{ await st.ready; const list=await st.list('balustrade'); list.forEach(j=>{ if(j&&j.id&&Array.isArray(j.sides)) PL.jobs[j.id]=j; });
    const sorted=Object.values(PL.jobs).sort((a,b)=>(b.updated||0)-(a.updated||0));
    if(PL.isEx&&sorted.length){ PL.cur=sorted[0]; PL.isEx=false; PL.sel=0; }
    pStatus(st.signedIn===false?'':''); pRenderAll(); if(window.MK_AFTER_LOAD) window.MK_AFTER_LOAD();
  }catch(e){ pStatus('Saved jobs can\'t be reached right now'); }
}
function pInit(){
  PL.cur=pExample(); PL.isEx=true;
  $('pPlan').addEventListener('click',e=>{const t=e.target.closest('[data-side]'); if(!t) return; PL.sel=+t.dataset.side; pRenderAll();});
  $('pJobSel').addEventListener('change',e=>{const id=e.target.value; if(!PL.jobs[id]) return; PL.cur=PL.jobs[id]; PL.isEx=false; PL.sel=0; pRenderAll();});
  $('pJobName').addEventListener('input',e=>{pc().name=e.target.value; pTouch(); clearTimeout(window._pjn); window._pjn=setTimeout(pJobBar,600);});
  $('pJobAddr').addEventListener('input',e=>{pc().addr=e.target.value; pTouch();});
  const needSave=()=>{ if(MK_STORE&&MK_STORE.user) return true; acctAsk('pAcct'); return false; };
  $('pNewJob').addEventListener('click',()=>{ if(!needSave()) return; const j=pNewJob('Job '+(Object.keys(PL.jobs).length+1)); PL.jobs[j.id]=j; PL.cur=j; PL.isEx=false; PL.sel=0; pRenderAll(); pTouch(); $('pJobName').focus(); $('pJobName').select(); });
  $('pKeep').addEventListener('click',()=>{ if(!needSave()) return; const j=pclone(pc()); j.id=pid(); j.name='My deck'; PL.jobs[j.id]=j; PL.cur=j; PL.isEx=false; pRenderAll(); pTouch(); });
  (()=>{const b=$('pDelJob'); let t=null; b.addEventListener('click',async()=>{ if(!b.classList.contains('armed')){b.classList.add('armed');b.textContent='Tap again to delete job';t=setTimeout(()=>{b.classList.remove('armed');b.textContent='Delete job';},3000);return;}
    clearTimeout(t); b.classList.remove('armed'); b.textContent='Delete job'; const id=pc().id; delete PL.jobs[id]; PL.dirty.delete(id);
    try{ await MK_STORE.remove(id); }catch{}
    const rest=Object.values(PL.jobs).sort((a,b)=>(b.updated||0)-(a.updated||0)); if(rest.length){PL.cur=rest[0];PL.isEx=false;}else{PL.cur=pExample();PL.isEx=true;} PL.sel=0; pRenderAll(); pStatus('Job deleted'); });})();
  $('pCopy').addEventListener('click',async()=>{const b=$('pCopy'); try{await navigator.clipboard.writeText(pCopyText()); b.textContent='Copied';}catch{b.textContent='Copy blocked';} setTimeout(()=>b.textContent='Copy cut list',1800);});
  pAcct(); pRenderAll(); pLoad();
}

/* ---- account strip (shared by Balustrade Plan and Deck Planner): sign in with an emailed code so jobs save ---- */
let acctStep='email', acctEmail='', acctMsg={};
const ACCTS=[['pAcct','p'],['dAcct','d'],['pgAcct','pg']];
function acctAsk(id){ acctMsg[id]='Sign in first, then your jobs save to your account.'; acctRender(); const a=$(id); if(!a) return; a.classList.add('need'); a.scrollIntoView({block:'center',behavior:'smooth'}); setTimeout(()=>{const i=a.querySelector('input'); i&&i.focus();},300); }
function pAcct(msg){ if(msg) acctMsg.pAcct=msg; acctRender(); }
function acctRender(){
  const st=MK_STORE;
  ACCTS.forEach(([id,px])=>{
    const a=$(id); if(!a) return;
    if(!st||!st.signIn){ a.hidden=true; return; }
    const msg=acctMsg[id]; a.classList.toggle('need',!!msg);
    if(st.user){
      a.innerHTML=`<p>Signed in as <b>${esc(st.user)}</b>. Your jobs save to your account as you work.</p><button class="btn small ghost" type="button" id="${px}Out">Sign out</button>`;
      $(px+'Out').onclick=async()=>{ try{ await st.signOut(); }catch{} PL.jobs={}; PL.cur=pExample(); PL.isEx=true; PL.sel=0; if(typeof DK!=='undefined'){ DK.jobs={}; DK.cur=dExample(); DK.isEx=true; dRenderAll(); } if(typeof PG!=='undefined'){ PG.jobs={}; PG.cur=pgExample(); PG.isEx=true; pgRenderAll(); } acctStep='email'; acctMsg={}; acctRender(); pRenderAll(); pStatus(''); };
      return;
    }
    if(acctStep==='email'){
      a.innerHTML=`<p><b>Save your jobs.</b> Sign in with your email and we'll send you a one-time code. No password.</p>
        <form id="${px}AF"><input type="email" id="${px}AE" placeholder="you@business.com.au" autocomplete="email" required value="${esc(acctEmail)}"><button class="btn primary" type="submit">Email me a code</button>${msg?`<span class="err">${esc(msg)}</span>`:''}</form>`;
      $(px+'AF').onsubmit=async e=>{ e.preventDefault(); acctEmail=$(px+'AE').value.trim(); const b=e.target.querySelector('button'); b.disabled=true; b.textContent='Sending…';
        try{ await st.signIn(acctEmail); acctStep='code'; acctMsg={}; acctRender(); setTimeout(()=>{const i=$(px+'AC'); i&&i.focus();},50); }catch(err){ acctMsg[id]=err.message||'That didn\'t send. Try again.'; acctRender(); } };
    } else {
      a.innerHTML=`<p>We've emailed a code to <b>${esc(acctEmail)}</b>. Type it here.</p>
        <form id="${px}AF"><input type="text" id="${px}AC" inputmode="numeric" autocomplete="one-time-code" placeholder="Code" required><button class="btn primary" type="submit">Sign in</button><button class="btn small ghost" type="button" id="${px}ABack">Use a different email</button>${msg?`<span class="err">${esc(msg)}</span>`:''}</form>`;
      $(px+'ABack').onclick=()=>{acctStep='email'; acctMsg={}; acctRender();};
      $(px+'AF').onsubmit=async e=>{ e.preventDefault(); const b=e.target.querySelector('button'); b.disabled=true; b.textContent='Checking…';
        try{ await st.verify(acctEmail,$(px+'AC').value); acctStep='email'; acctMsg={}; acctRender(); pStatus('Signed in'); await pLoad(); if(typeof dLoad==='function') await dLoad(); if(typeof pgLoad==='function') await pgLoad(); if(typeof dLoadBook==='function') await dLoadBook(); }catch(err){ acctMsg[id]=err.message||'That code didn\'t work.'; acctRender(); } };
    }
  });
}

/* ================= DECK PLANNER =================
   A rectangular deck: bearers on posts, joists, decking boards, heights and a priced materials list.
   x runs along the house (deck width W), y runs out from the house (deck depth D). mm throughout. */
const DK={jobs:{},cur:null,isEx:true,view:'bearers',dirty:new Set(),book:{prices:{},updatedAt:null,canEdit:false,loaded:false},bookEdit:false};
const SIZES=['70x35','90x35','90x45','120x45','140x45','190x45','240x45'];
const STOCK=[2400,2700,3000,3600,4200,4800,5400,6000];
const BOARD_STOCK=[2400,2700,3000,3600,4200,4800,5400,5700,6000];
const dim=s=>{const m=String(s).match(/^(\d+)x(\d+)$/); return m?{d:+m[1],w:+m[2]}:{d:90,w:45};};
function dCfgDefault(){ return {w:4800,d:3600,h:600,attach:'ledger',sys:'over',timber:'mgp10',design:'auto',lead:'joist',bearerN:0,postLead:'bearer',postN:0,
  boardW:90,boardT:19,gap:4.5,boardDir:'along',boardStock:'auto',
  joistSize:'90x45',joistSp:450,joistStock:'auto',
  bearerSize:'140x45',bearerSp:1800,postSp:1400,bearerStock:'auto',inset:0,
  postSize:90,inGround:0,postStock:'auto',kerf:5,frame:0,dividers:0,buy:'set',wallGap:10,waste:10,screwBox:500,bags:2,prices:{}}; }
function dNewJob(name){ const prices=store.get('deckPrices',{}); const c=dCfgDefault(); c.prices=Object.assign({},prices); return {id:pid(),kind:'deck',name:name||'New deck',addr:'',updated:Date.now(),cfg:c}; }
function dExample(){ const j=dNewJob('Example deck'); j.id='example'; j.cfg.h=800; return j; }
const dc=()=>DK.cur.cfg;

/* ---- the layout ---- */
function dCalc(c){
  const T=SPAN[c.timber]||null, auto=!!T&&c.design==='auto';
  const W=Math.max(300,+c.w||0), D=Math.max(300,+c.d||0), J=dim(c.joistSize), Bm=dim(c.bearerSize), ps=Math.max(20,+c.postSize||90);
  const B={d:Bm.d,w:Bm.w*(T&&T.double?2:1)};  // F17 bearers are two members nail-laminated together
  const along=c.boardDir!=='out';               // boards parallel to the house
  const ledger=c.attach==='ledger'&&along;       // a ledger on the house wall is the first support for the joists
  // joists: run across the boards; spaced along the board run
  const Lj=along?D:W, Lp=along?W:D;              // joist length, and the length they're spread along
  const jn=Math.max(2,Math.ceil((Lp-J.w)/Math.max(100,+c.joistSp||450))+1);
  let joists=range(jn).map(i=>J.w/2+(Lp-J.w)*i/(jn-1));
  let jGap=(Lp-J.w)/(jn-1), doubleJ=[];
  // supports for the joists (ledger + bearers), spread along the joist length
  const start=ledger?J.w/2:B.w/2+(+c.inset||0), end=Lj-B.w/2-(+c.inset||0);
  const inset=+c.inset||0, jOne=oneLen(Lj,c.joistStock);
  const jCheck=n=>{ const span=(end-start)/(n-1), cont=n>=3&&jOne; const a=jAllow(c,c.joistSize,cont)||(cont?jAllow(c,c.joistSize,false):null); return {span,cont:!!(a&&a.cont),allow:a?a.span:null,cant:a?a.cant:null,ok:!!a&&span<=a.span+0.5}; };
  let sn=Math.max(2,Math.ceil((end-start)/Math.max(300,+c.bearerSp||1800))+1), fitJ=true;
  if(auto&&c.lead==='bearers'&&+c.bearerN>=1){ sn=Math.max(2,Math.round(+c.bearerN)+(ledger?1:0)); fitJ=jCheck(sn).ok; }
  else if(auto){ fitJ=false; for(let n=2;n<=60;n++){ if(jCheck(n).ok){ sn=n; fitJ=true; break; } } }
  const supports=range(sn).map(i=>start+(end-start)*i/(sn-1));
  const bearers=ledger?supports.slice(1):supports;
  const Lb=Lp;                                    // bearers run the same way as the board run
  // the load each bearer carries: half the joist span each side, plus any overhang past the outer bearer
  const jSpan=(end-start)/(sn-1), flw=sn>=3?Math.max(jSpan,jSpan/2+inset):jSpan/2+inset, bOne=oneLen(Lb,c.bearerStock);
  const bCheck=n=>{ const span=(Lb-ps)/(n-1), cont=n>=3&&bOne; const a=bAllow(c,c.bearerSize,flw,cont)||(cont?bAllow(c,c.bearerSize,flw,false):null); return {span,cont:!!(a&&a.cont),allow:a?a.span:null,col:a?a.col:null,ok:!!a&&span<=a.span+0.5}; };
  let pn=Math.max(2,Math.ceil((Lb-ps)/Math.max(300,+c.postSp||1400))+1), fitB=true;
  if(auto&&c.postLead==='posts'&&+c.postN>=2){ pn=Math.round(+c.postN); fitB=bCheck(pn).ok; }
  else if(auto){ fitB=false; for(let n=2;n<=80;n++){ if(bCheck(n).ok){ pn=n; fitB=true; break; } } }
  const posts=range(pn).map(i=>ps/2+(Lb-ps)*i/(pn-1));
  // decking
  const wg=c.attach==='ledger'?(+c.wallGap||0):0;  // boards stop short of the house wall
  const Lrun=along?W:D-wg, Lcover=along?D-wg:W;
  const bw=Math.max(20,+c.boardW||90), gap=Math.max(0,+c.gap||0);
  // full boards that fit, then whatever is left is a ripped board (or just a slightly wider edge gap)
  // picture frame (border boards round the edge) and middle dividers (breaker boards across the run)
  const fr=Math.max(0,Math.min(3,Math.round(+c.frame||0))), dv=Math.max(0,Math.min(12,Math.round(+c.dividers||0)));
  const pitch=bw+gap, F=fr*pitch, dvB=Math.max(1,fr), Dw=dvB*bw+(dvB-1)*gap;
  const run0=along?0:wg, run1=along?W:D, cov0=along?wg:0, cov1=along?D:W;
  const fRun0=run0+F, fRun1=run1-F, fCov0=cov0+F, fCov1=cov1-F, fieldCover=fCov1-fCov0, k=dv+1;
  const Ls=((fRun1-fRun0)-dv*(Dw+2*gap))/k;
  const secs=range(k).map(i=>fRun0+i*(Ls+Dw+2*gap));
  const divs=range(dv).map(i=>fRun0+(i+1)*Ls+i*(Dw+2*gap)+gap);
  // joist layout for a picture frame / dividers: doubled joists under each divider and under the frame at each end,
  // then the joists in each section spread evenly at no more than the joist centres
  if(fr||dv){
    const jw=J.w, sp=Math.max(100,+c.joistSp||450), groups=[];
    groups.push(fr?[jw/2,jw*1.5]:[jw/2]);
    divs.forEach(d=>{ const mid=d+Dw/2; groups.push([mid-jw/2,mid+jw/2]); });
    groups.push(fr?[Lp-jw*1.5,Lp-jw/2]:[Lp-jw/2]);
    const all=[];
    groups.forEach((g,i)=>{ all.push(...g); if(g.length>1) doubleJ.push(...g); const nx=groups[i+1]; if(!nx) return;
      const a=Math.max(...g), b=Math.min(...nx), n=Math.max(0,Math.ceil((b-a)/sp)-1); for(let j=1;j<=n;j++) all.push(a+(b-a)*j/(n+1)); });
    joists=[...new Set(all.map(x=>Math.round(x*10)/10))].sort((a,b)=>a-b);
    jGap=Math.max(...joists.slice(1).map((x,i)=>x-joists[i]));
  }
  const full=Math.max(1,Math.floor((fieldCover+gap)/(bw+gap)));
  const left=fieldCover-(full*bw+(full-1)*gap);
  const extra=left>gap+1;
  const rows=full+(extra?1:0), rip=extra?left-gap:bw, edge=extra?0:Math.max(0,left);
  const lm=rows*k*Math.max(0,Ls)/1000;  // field boards only; frame and dividers are added in the materials
  // heights
  const flush=c.sys==='flush';
  const stack=(+c.boardT||19)+(flush?Math.max(B.d,J.d):J.d+B.d);
  const postAbove=(+c.h||0)-stack;
  const clearance=(+c.h||0)-(+c.boardT||19)-(flush?Math.max(B.d,J.d):J.d+B.d);
  const jc=T?jCheck(sn):null, bc=T?bCheck(pn):null;
  const cantOk=!inset||(jc&&jc.cant!=null&&inset<=jc.cant+0.5&&inset<=jSpan*0.5+0.5);
  const check=T?{joist:jc,bearer:bc,flw,fitJ,fitB,inset,cantOk,timber:T}:null;
  return {doubleJ,fr,dv,dvB,F,Dw,pitch,run0,run1,cov0,cov1,fRun0,fRun1,fCov0,fCov1,fieldCover,k,Ls,secs,divs,check,auto,T,edge,wg,W,D,J,B,ps,along,ledger,Lj,Lp,joists,jGap,supports,bearers,Lb,posts,Lrun,Lcover,bw,gap,rows,rip,lm,flush,stack,postAbove,clearance,
    postGap:(Lb-ps)/(pn-1), supGap:(end-start)/(sn-1)};
}
/* board joins: each row is made of stock lengths that end on a joist; rows alternate so joins don't line up */
function dRows(c,L,S){
  const stock=S||+c.boardStock||5400, out=[];
  const centres=L.joists;
  for(let r=0;r<L.rows;r++){
    const joins=[]; let pos=0, first=true;
    while(L.Lrun-pos>stock){
      const lim=pos+(first&&r%2?stock/2:stock);
      const ok=centres.filter(cx=>cx>pos+L.J.w&&cx<=lim);
      if(!ok.length) break;
      pos=ok[ok.length-1]; joins.push(pos); first=false;
    }
    out.push(joins);
  }
  return out;
}

/* ---- materials ---- */
function dMaterials(c,L){
  const waste=1+(+c.waste||0)/100, J=L.J, B=L.B, kerf0=Math.max(0,+c.kerf||0);
  // how many lengths to buy for one member, and which length: 'auto' picks the shortest standard length that covers it
  const buy=(len,stock)=>{ if(stock==='auto'){ const fit=STOCK.find(v=>v>=len); return fit?{n:1,len:fit}:{n:Math.ceil(len/STOCK[STOCK.length-1]),len:STOCK[STOCK.length-1]}; } const s2=Math.max(600,+stock||5400); return {n:Math.ceil(len/s2),len:s2}; };
  const per=(len,stock)=>buy(len,stock).n, lenOf=(len,stock)=>`× ${(buy(len,stock).len/1000).toFixed(1)} m`;
  const mixed=c.buy==='mixed', bestFit=c.boardStock==='auto', MAXB=BOARD_STOCK[BOARD_STOCK.length-1];
  // pack cuts into boards of one length (longest first, saw cut between); cuts longer than the board are joined
  const pack=(pcs,S)=>{ const bins=[]; let joins=0;
    pcs.flatMap(pc=>{ if(pc<=S+0.5) return [pc]; const n=Math.ceil(pc/S); joins+=n-1; return range(n).map(()=>pc/n); }).sort((a,b)=>b-a)
      .forEach(pc=>{ let i=-1, room=1e9; bins.forEach((x,j)=>{ const left=S-x-kerf0-pc; if(left>=-0.5&&left<room){ room=left; i=j; } }); if(i>=0) bins[i]+=pc+kerf0; else bins.push(pc); });
    return {S,n:bins.length,m:bins.length*S,off:bins.reduce((a,b)=>a+(S-b),0),joins}; };
  // best length for a group of cuts: the one that buys the fewest metres (ties: fewer boards)
  const choose=pcs=>{ if(!pcs.length) return null; if(!bestFit) return pack(pcs,+c.boardStock||5400); const longest=Math.max(...pcs);
    let best=null; BOARD_STOCK.forEach(S=>{ if(S<Math.min(longest,MAXB)-0.5) return; const r=pack(pcs,S); if(!best||r.m<best.m-0.5||(Math.abs(r.m-best.m)<=0.5&&r.n<best.n)) best=r; }); return best; };
  // the cuts: field boards (each section, or whole rows with joins on joists), the frame rings, the dividers
  let fieldS=bestFit?null:(+c.boardStock||5400), rowsJ=dRows(c,L,fieldS||MAXB), field;
  if(L.fr===0&&L.dv===0){
    const rowCuts=S=>{ const rj=dRows(c,L,S); const pc=[]; rj.forEach(js=>{ const cuts=[0,...js,L.Lrun]; for(let i=1;i<cuts.length;i++) pc.push(cuts[i]-cuts[i-1]); }); return {rj,pc}; };
    if(bestFit){ let best=null; BOARD_STOCK.forEach(S=>{ const {rj,pc}=rowCuts(S); if(Math.max(...pc)>S+0.5) return; const r=pack(pc,S); if(!best||r.m<best.r.m-0.5||(Math.abs(r.m-best.r.m)<=0.5&&r.n<best.r.n)) best={r,rj,pc}; });
      field={cuts:best.pc,r:best.r}; rowsJ=best.rj; fieldS=best.r.S; }
    else { const {rj,pc}=rowCuts(fieldS); rowsJ=rj; field={cuts:pc,r:pack(pc,fieldS)}; }
  } else { const pc=[]; for(let r=0;r<L.rows;r++) for(let i=0;i<L.k;i++) pc.push(L.Ls); field={cuts:pc,r:choose(pc)}; fieldS=field.r&&field.r.S; }
  const ringPc=[]; for(let i=0;i<L.fr;i++){ const o=i*L.pitch; ringPc.push(L.run1-L.run0-2*o,L.run1-L.run0-2*o,L.cov1-L.cov0-2*o,L.cov1-L.cov0-2*o); }
  const divPc=range(L.dv*L.dvB).map(()=>L.fieldCover);
  // with best fit, each different cut length gets its own best board (e.g. frame sides on 4.8 m, frame ends on 3.6 m)
  const split=(name,pcs)=>{ if(!bestFit) return [{name,cuts:pcs,r:choose(pcs)}]; const by={}; pcs.forEach(x=>{ const k=Math.round(x); (by[k]=by[k]||[]).push(x); });
    return Object.values(by).map(g=>({name,cuts:g,r:choose(g)})); };
  const groups=[{name:L.dv?'field sections':'field boards',cuts:field.cuts,r:field.r},...split('picture frame',ringPc),...split('dividers',divPc)].filter(g=>g.cuts.length&&g.r);
  const pieces=groups.flatMap(g=>g.cuts);
  const boardLm=pieces.reduce((a,b)=>a+b,0)/1000;
  const boards=mixed?Math.ceil(boardLm*waste*10)/10:groups.reduce((a,g)=>a+g.r.n,0);
  const boardOff=mixed?0:groups.reduce((a,g)=>a+g.r.off,0)/1000;
  // one materials line per board length (groups that share a length are combined)
  const byLen={}; groups.forEach(g=>{ const S=g.r.S; (byLen[S]=byLen[S]||{S,n:0,off:0,joins:0,parts:[]}); const o=byLen[S]; o.n+=g.r.n; o.off+=g.r.off; o.joins+=g.r.joins;
    const per=g.cuts.length&&g.r.n?Math.round(g.cuts.length/g.r.n*10)/10:0; o.parts.push(`${g.name}: ${g.cuts.length} cut${g.cuts.length>1?'s':''} of ${r0(Math.min(...g.cuts))}${Math.max(...g.cuts)-Math.min(...g.cuts)>1?`–${r0(Math.max(...g.cuts))}`:''}${per>1?`, ${per} per board`:''}`); });
  const deckItems=mixed?[{k:'board',bk:`deck:${L.bw}x${c.boardT}`,per:'m',len:1,name:`Decking ${L.bw} × ${c.boardT} mm`,qty:boards,unit:'lm',note:`${boardLm.toFixed(1)} lm of cuts + ${c.waste}% for offcuts, supplied in mixed lengths`,q:`decking ${L.bw} x ${c.boardT}`}]
    :Object.values(byLen).sort((a,b)=>b.S-a.S).map(o=>({k:'board'+o.S,bk:`deck:${L.bw}x${c.boardT}`,per:'m',len:o.S/1000,name:`Decking ${L.bw} × ${c.boardT} mm`,qty:o.n,unit:`× ${(o.S/1000).toFixed(1)} m`,
      note:`${o.parts.join('; ')}. ${(o.off/1000).toFixed(1)} m of offcuts${o.joins?`, ${o.joins} joins`:''}`,q:`decking ${L.bw} x ${c.boardT}`}));
  const extraJ=0;  // doubled joists for the frame and dividers are already in the joist layout
  const joistLen=per(L.Lj,c.joistStock)*(L.joists.length+extraJ);
  const dbl=L.T&&L.T.double?2:1, tn=L.T?` ${L.T.short}`:'';
  const bearerLen=per(L.Lb,c.bearerStock)*L.bearers.length*dbl;
  const postCount=L.bearers.length*L.posts.length;
  const postLen=Math.max(0,L.postAbove)+(+c.inGround||0);
  // posts are cut from stock lengths: work out how many come out of each length, and pick the length that wastes least
  const POST_STOCK=[2400,2700,3000,3600,4800,5400], kerf=Math.max(0,+c.kerf||0);
  const postPlan=(stock)=>{ const per=postLen>0?Math.floor((stock+kerf)/(postLen+kerf)):0; return per>0?{stock,per,n:Math.ceil(postCount/per)}:null; };
  let pp=null;
  if(postLen>0&&postCount>0){
    if(c.postStock!=='auto') pp=postPlan(+c.postStock);
    if(!pp){ POST_STOCK.forEach(st=>{ const q=postPlan(st); if(q&&(!pp||q.n*q.stock<pp.n*pp.stock||(q.n*q.stock===pp.n*pp.stock&&q.n<pp.n))) pp=q; }); }
  }
  const postOff=pp?pp.stock-pp.per*postLen-(pp.per-1)*kerf:0;
  const crossings=(L.joists.length+extraJ)*L.supports.length;
  const nJ=L.joists.length, fix=Math.ceil;
  const screws=Math.ceil(2*(L.rows*nJ+L.fr*2*nJ+L.fr*2*fix((L.cov1-L.cov0)/450)+L.dv*L.dvB*fix(L.fieldCover/450))*waste);
  const items=[
    ...deckItems,
    {k:'joist',bk:`${c.timber}:${c.joistSize}`,per:'m',len:buy(L.Lj,c.joistStock).len/1000,name:`Joists ${c.joistSize}${tn}`,qty:joistLen,unit:lenOf(L.Lj,c.joistStock),note:`${L.joists.length} joists, ${r0(L.Lj)} long`,q:`${c.joistSize.replace('x',' x ')} ${c.timber==='f17'?'hardwood F17':'H3 treated pine'}`},
    {k:'bearer',bk:`${c.timber}:${c.bearerSize}`,per:'m',len:buy(L.Lb,c.bearerStock).len/1000,name:`Bearers ${dbl>1?'2 / ':''}${c.bearerSize}${tn}`,qty:bearerLen,unit:lenOf(L.Lb,c.bearerStock),note:`${L.bearers.length} bearers, ${r0(L.Lb)} long${dbl>1?', each two members nail-laminated':''}`,q:`${c.bearerSize.replace('x',' x ')} ${c.timber==='f17'?'hardwood F17':'H3 treated pine'}`},
  ];
  if(L.ledger) items.push({k:'ledger',bk:`${c.timber}:${c.bearerSize}`,per:'m',len:buy(L.Lb,c.bearerStock).len/1000,name:`Ledger ${c.bearerSize}${tn}`,qty:per(L.Lb,c.bearerStock),unit:lenOf(L.Lb,c.bearerStock),note:'fixed to the house wall',q:`${c.bearerSize.replace('x',' x ')} treated pine`});
  items.push(
    {k:'post',bk:`post:${c.postSize}`,per:'m',len:pp?pp.stock/1000:postLen/1000,name:`Posts ${c.postSize} × ${c.postSize}`,qty:pp?pp.n:postCount,unit:pp?`× ${(pp.stock/1000).toFixed(1)} m`:`× ${r0(postLen)} mm`,
      note:L.postAbove<0?'not enough height':pp?`${postCount} posts cut ${r0(postLen)} long, ${pp.per} from each length (${r0(postOff)} offcut)`:`${r0(Math.max(0,L.postAbove))} above ground`,q:`${c.postSize} x ${c.postSize} post H4`},
    {k:'anchor',bk:'anchor',per:'each',len:1,name:'Post anchors / stirrups',qty:postCount,unit:'each',note:'one per post',q:'post anchor stirrup'},
    {k:'concrete',bk:'concrete',per:'bag',len:1,name:'Concrete for footings',qty:postCount*(+c.bags||0),unit:'bags',note:`${c.bags} per footing`,q:'concrete mix 20kg'},
    {k:'bracket',bk:L.flush?'hanger':'bracket',per:'each',len:1,name:L.flush?'Joist hangers':'Joist brackets (triple grips)',qty:crossings,unit:'each',note:'one at every joist and support crossing',q:L.flush?'joist hanger':'triple grip'},
    {k:'screws',bk:'screws',per:'box',len:1,name:'Decking screws',qty:Math.ceil(screws/Math.max(1,+c.screwBox||200)),unit:`boxes of ${c.screwBox}`,note:`${screws} screws (2 per board per joist)`,q:'decking screws'},
  );
  const book=DK.book.prices||{};
  if(mixed) items.forEach(it=>{ // timber yards: priced by the lineal metre, delivered as a mixed bundle
    if(it.k==='joist'){ it.qty=Math.ceil(L.Lj*(L.joists.length+extraJ)/100)/10; }
    else if(it.k==='bearer'){ it.qty=Math.ceil(L.Lb*L.bearers.length*dbl/100)/10; }
    else if(it.k==='ledger'){ it.qty=Math.ceil(L.Lb/100)/10; }
    else if(it.k==='post'){ it.qty=Math.ceil(postCount*postLen/100)/10; it.note=`${postCount} posts × ${r0(postLen)}`; }
    else return;
    it.len=1; it.unit='lm';
  });
  items.forEach(it=>{ const p=c.prices[it.k], b=book[it.bk];
    it.bookEach=b==null||b===''?null:Math.round(+b*it.len*100)/100;   // book prices are per metre for timber, per item otherwise
    it.own=!(p===''||p==null); it.price=it.own?+p:it.bookEach; it.src=it.own?'job':(it.bookEach!=null?'book':null);
    it.cost=it.price==null?null:it.price*it.qty; });
  return {fieldS,groups,items,total:items.reduce((a,i)=>a+(i.cost||0),0),priced:items.filter(i=>i.cost!=null).length,rowsJ};
}

/* ---- inputs ---- */
function dFixSizes(c){ if(!SPAN[c.timber]) return; const js=joistSizes(c), bs=bearerSizes(c); if(!js.includes(c.joistSize)) c.joistSize=js.find(v=>dim(v).d>=90)||js[0]; if(!bs.includes(c.bearerSize)) c.bearerSize=bs.find(v=>dim(v).d>=120)||bs[bs.length-1]; }
function dInputs(){
  const c=dc(), box=$('dInputs'); box.innerHTML=''; dFixSizes(c);
  const grp=(title,...kids)=>{const d=document.createElement('div'); d.className='dgrp'; d.innerHTML=`<span class="lbl dgh">${title}</span>`; const r=document.createElement('div'); r.className='row'; kids.flat().filter(Boolean).forEach(k=>r.append(k)); d.append(r); return d;};
  const segWrap=(label,id)=>{const d=document.createElement('div'); d.className='field'; d.innerHTML=`<span class="lbl">${label}</span><div class="seg" id="${id}"></div>`; return d;};
  const stockSel=(label,key,auto)=>pSelect2(label,c,key,[...(auto?[['auto','Shortest that fits']]:[]),...STOCK.map(v=>[String(v),(v/1000).toFixed(1)+' m'])]);
  const dblB=SPAN[c.timber]&&SPAN[c.timber].double;
  const sizeSel=(label,key,list,pre='')=>pSelect2(label,c,key,list.map(v=>[v,pre+v.replace('x',' × ')]));
  const auto=SPAN[c.timber]&&c.design==='auto';
  box.append(
    grp('Deck', dField('Width along the house',c,'w',{min:300}), dField('Depth out from the house',c,'d',{min:300}), dField('Finished height above ground',c,'h'), segWrap('Against the house?','dAttach')),
    grp('Decking boards', segWrap('Board width','dBW'), dField('Board thickness',c,'boardT',{min:10}), dField('Gap between boards',c,'gap',{step:0.5}), segWrap('Boards run','dDir'), pSelect2('Board length',c,'boardStock',[['auto','Best fit for each cut'],...BOARD_STOCK.map(v=>[String(v),(v/1000).toFixed(1)+' m'])]), segWrap('Buying','dBuy'), segWrap('Picture frame','dFr')),
    grp('Frame', pSelect2('Timber',c,'timber',[['mgp10','H3 treated pine (MGP10)'],['f17','Hardwood F17 (seasoned tables)'],['other','Other (no span check)']]), segWrap('Spacings','dDesign'), segWrap('Joists sit','dSys'), sizeSel('Joist size','joistSize',joistSizes(c)), dField('Joist centres',c,'joistSp',{min:100}), sizeSel('Bearer size','bearerSize',bearerSizes(c),dblB?'2 / ':''), auto?null:dField('Bearer spacing (joist span)',c,'bearerSp',{min:300}), auto?null:dField('Post spacing (bearer span)',c,'postSp',{min:300}), dField('Joists past outer bearer',c,'inset'), dField('Post size',c,'postSize',{min:20}), dField('Post into footing',c,'inGround'), stockSel('Joist length','joistStock',true), stockSel('Bearer length','bearerStock',true), pSelect2('Post length',c,'postStock',[['auto','Least waste'],...[2400,2700,3000,3600,4800,5400].map(v=>[String(v),(v/1000).toFixed(1)+' m'])])),
    grp('Extras', dField('Gap from house wall',c,'wallGap'), dField('Extra decking for offcuts',c,'waste',{unit:'%'}), dField('Screws per box',c,'screwBox',{unit:'',min:1}), dField('Concrete bags per footing',c,'bags',{unit:'',min:0})),
  );
  segBuild('dAttach',c,'attach',[['ledger','Yes, ledger on wall'],['free','Freestanding']],()=>dChanged());
  segBuild('dBW',c,'boardW',[[90,'90 mm'],[140,'140 mm']],()=>{ c.gap=+c.boardW===140?7:4.5; dInputs(); dChanged(); });
  segBuild('dDir',c,'boardDir',[['along','Along the house'],['out','Out from the house']],()=>dChanged());
  segBuild('dBuy',c,'buy',[['set','Set lengths'],['mixed','Mixed, by the metre']],()=>dChanged());
  segBuild('dFr',c,'frame',[[0,'None'],[1,'1 board'],[2,'2 boards']],()=>dChanged());
  { const g=box.querySelectorAll('.dgrp')[1].querySelector('.row'); g.append(dStepper('Middle dividers','dStepD',+c.dividers||0,0,v=>{ c.dividers=v; dInputs(); dChanged(); },'boards across the run, splitting it into sections')); }
  segBuild('dSys',c,'sys',[['over','On top of bearers'],['flush','Flush with bearers']],()=>dChanged());
  if(SPAN[c.timber]) segBuild('dDesign',c,'design',[['auto','From span tables'],['manual','Set my own']],()=>{ dInputs(); dChanged(); });
  else { const d=$('dDesign'); if(d) d.closest('.field').hidden=true; }
  if(auto){ const L0=dCalc(c), fr=box.querySelectorAll('.dgrp')[2].querySelector('.row');
    fr.prepend(dStepper('Bearers','dStepB',L0.bearers.length,1,v=>{ c.lead='bearers'; c.bearerN=v; dResolve(c); dInputs(); dChanged(); }, c.lead==='bearers'?'you set this · joist size follows':'set by the joist size'),
               dStepper('Posts per bearer','dStepP',L0.posts.length,2,v=>{ c.postLead='posts'; c.postN=v; dResolve(c); dInputs(); dChanged(); }, c.postLead==='posts'?'you set this · bearer size follows':'set by the bearer size')); }
  if(auto){ const b=document.createElement('button'); b.type='button'; b.className='btn small'; b.id='dPick'; b.textContent='Pick sizes for the fewest footings'; b.onclick=dPickSizes; box.querySelectorAll('.dgrp')[2].append(b); }
}
function dField(label,obj,key,{unit='mm',step=1,min=0}={}){
  const wrap=document.createElement('label'); wrap.className='field';
  wrap.innerHTML=`<span class="lbl">${label}</span><span class="unit"><input type="number" inputmode="decimal" min="${min}" step="${step}"><i>${unit}</i></span>`;
  const inp=wrap.querySelector('input'); inp.value=obj[key]??'';
  inp.addEventListener('input',()=>{const v=parseFloat(inp.value); if(isNaN(v)) return; obj[key]=v; dChanged();});
  return wrap;
}
function pSelect2(label,obj,key,opts){
  const wrap=document.createElement('label'); wrap.className='field';
  wrap.innerHTML=`<span class="lbl">${label}</span><select>${opts.map(([v,t])=>`<option value="${v}"${String(obj[key])===v?' selected':''}>${t}</option>`).join('')}</select>`;
  const s=wrap.querySelector('select'); s.onchange=()=>{ const n=+s.value; obj[key]=isNaN(n)?s.value:n;
    if(key==='joistSize') obj.lead='joist'; if(key==='bearerSize') obj.postLead='bearer';
    if(key==='timber'){ obj.lead='joist'; obj.postLead='bearer'; dInputs(); } else if(key==='joistSize'||key==='bearerSize'){ dInputs(); } dChanged(); };
  return wrap;
}

/* ---- views ---- */
const VIEWS=[['bearers','Bearers'],['joists','Joists'],['decking','Decking'],['height','Height'],['materials','Materials'],['tables','Span tables']];
function dChanged(noSave){ dDraw(); if(!noSave) dTouch(); }
function dDraw(){
  const c=dc(), L=dCalc(c), M=dMaterials(c,L);
  segBuild('dView',DK,'view',VIEWS,()=>dDraw());
  $('dSummary').innerHTML=`<div><b>${r1(L.W*L.D/1e6)} m²</b><span>Deck area</span></div><div><b>${L.bearers.length} × ${L.posts.length}</b><span>Bearers × posts</span></div><div><b>${L.joists.length}</b><span>Joists @ ${r0(L.jGap)}</span></div><div><b>${L.rows}</b><span>Board rows</span></div><div><b>${M.priced?'$'+M.total.toLocaleString('en-AU',{maximumFractionDigits:0}):'–'}</b><span>${M.priced===M.items.length?'Materials':'Priced so far'}</span></div>`;
  const warn=[];
  if(L.postAbove<0) warn.push(`Not enough height: boards, joists and bearers stack to ${r0(L.stack)} mm but the deck is ${r0(c.h)} mm high. Try joists flush with the bearers, or smaller timber.`);
  else if(L.clearance<400) warn.push(`Only ${r0(L.clearance)} mm from the ground to the bottom of the frame. Decking guides recommend at least 400 mm for airflow; check what your boards' maker allows for low decks.`);
  if(+c.h>1000) warn.push('This deck is more than 1 m off the ground, so it needs a balustrade. Use the Balustrade Plan tool to lay it out.');
  if(L.jGap>450.5) warn.push(`Joists are ${r0(L.jGap)} mm apart. 19 mm boards are usually limited to 450 mm centres.`);
  const K=L.check;
  if(K){
    const T=K.timber, js=c.joistSize.replace('x',' × '), bs=(T.double?'2 / ':'')+c.bearerSize.replace('x',' × ');
    if(!jTableSp(c)) warn.push(`The ${T.name} joist table only covers joists up to ${Math.max(...Object.keys(T.joist).map(Number))} mm centres. Bring the joists closer together.`);
    else if(!K.joist.allow) warn.push(`${js} joists aren't in the ${T.name} table. Pick a listed size.`);
    else if(!K.joist.ok) warn.push(`Joists span ${r0(K.joist.span)} mm between supports, but ${js} ${T.short} is only good for ${r0(K.joist.allow)} mm (${K.joist.cont?'continuous':'single span'}). ${L.auto&&c.lead==='bearers'?'No joist size in this table spans that far with this many bearers, so add a bearer.':L.auto?'No layout fits; pick a bigger joist.':'Add a bearer or use a bigger joist.'}`);
    if(!K.bearer.allow) warn.push(`${bs} bearers can't carry a ${r0(K.flw)} mm floor load width in the ${T.name} table. Pick a bigger bearer or add bearers.`);
    else if(!K.bearer.ok) warn.push(`Bearers span ${r0(K.bearer.span)} mm between posts, but ${bs} ${T.short} is only good for ${r0(K.bearer.allow)} mm at this load. ${L.auto&&c.postLead==='posts'?'No bearer size in this table spans that far with this many posts, so add a post.':L.auto?'Pick a bigger bearer.':'Add posts or use a bigger bearer.'}`);
    if(!K.cantOk) warn.push(K.joist&&K.joist.cant!=null?`Joists run ${r0(K.inset)} mm past the outer bearer. The table allows ${r0(Math.min(K.joist.cant,K.joist.span*0.5))} mm.`:`Joists run ${r0(K.inset)} mm past the outer bearer, and this table doesn't give overhangs. Check with your timber supplier.`);
  }
  if(L.rip<L.bw*0.5&&L.rip<L.bw) warn.push(`The last board row is only ${r1(L.rip)} mm wide. Change the deck depth or gap to avoid a thin strip.`);
  $('dWarn').innerHTML=warn.map(w=>`<div class="warn">${w}</div>`).join('');
  const v=DK.view;
  if(v==='height') dHeight(c,L); else if(v==='materials'||v==='tables') { $('dDraw').innerHTML=''; $('dKey').innerHTML=''; } else dPlanView(c,L,M,v);
  dDetail(c,L,M,v);
}
function dPlanView(c,L,M,v){
  const padL=70,padR=78,padT=46,padB=110, W=760, sc=(W-padL-padR)/L.W, H=padT+padB+L.D*sc;
  const X=x=>padL+x*sc, Y=y=>padT+y*sc;
  let s=`<svg viewBox="0 0 ${W} ${H}" width="${W}" style="width:100%;min-width:520px" role="img" aria-label="Deck plan: ${v}">`;
  // house
  s+=`<rect x="${X(0)-10}" y="${padT-30}" width="${L.W*sc+20}" height="${c.attach==='ledger'?22:0}" class="sv-wall"/>`;
  if(c.attach==='ledger') s+=`<text x="${X(L.W/2)}" y="${padT-14}" text-anchor="middle" class="sv-cap">House wall</text>`;
  s+=`<rect x="${X(0)}" y="${Y(0)}" width="${L.W*sc}" height="${L.D*sc}" class="dk-area"/>`;
  const Lline=(a,b,pos,thick,cls,vert)=>vert?`<rect x="${X(pos)-thick*sc/2}" y="${Y(a)}" width="${Math.max(2,thick*sc)}" height="${(b-a)*sc}" class="${cls}"/>`:`<rect x="${X(a)}" y="${Y(pos)-thick*sc/2}" width="${(b-a)*sc}" height="${Math.max(2,thick*sc)}" class="${cls}"/>`;
  // bearers run along the board run: along → horizontal (y positions); out → vertical (x positions)
  const bH=L.along;
  const showB=v==='bearers'||v==='joists', showJ=v==='joists'||v==='decking', showP=v==='bearers';
  if(v==='decking'){
    const rowsJ=M.rowsJ, A=L.along;
    const R=(u0,du,v0,dvv,cls)=>A?`<rect x="${X(u0)}" y="${Y(v0)}" width="${Math.max(1,du*sc)}" height="${Math.max(1,dvv*sc)}" class="${cls}"/>`:`<rect x="${X(v0)}" y="${Y(u0)}" width="${Math.max(1,dvv*sc)}" height="${Math.max(1,du*sc)}" class="${cls}"/>`;
    for(let i=0;i<L.fr;i++){ const o=i*L.pitch, u0=L.run0+o, u1=L.run1-o, v0=L.cov0+o, v1=L.cov1-o;
      s+=R(u0,u1-u0,v0,L.bw,'dk-frame')+R(u0,u1-u0,v1-L.bw,L.bw,'dk-frame')+R(u0,L.bw,v0+L.bw,v1-v0-2*L.bw,'dk-frame')+R(u1-L.bw,L.bw,v0+L.bw,v1-v0-2*L.bw,'dk-frame'); }
    L.divs.forEach(d=>{ s+=R(d,L.Dw,L.fCov0,L.fieldCover,'dk-frame'); });
    for(let r=0;r<L.rows;r++){
      const off=L.fCov0+r*L.pitch, w=r===L.rows-1?L.rip:L.bw;
      L.secs.forEach(u=>{ s+=R(u,L.Ls,off,w,'dk-board'); });
      if(!L.fr&&!L.dv) rowsJ[r].forEach(j=>{ s+=A?`<line x1="${X(j)}" y1="${Y(off)}" x2="${X(j)}" y2="${Y(off+w)}" class="dk-join"/>`:`<line x1="${X(off)}" y1="${Y(j)}" x2="${X(off+w)}" y2="${Y(j)}" class="dk-join"/>`; });
    }
    if(L.dv) L.secs.forEach(u=>{ const mid=u+L.Ls/2; const tx=A?X(mid):X((L.fCov0+L.fCov1)/2), ty=A?Y((L.fCov0+L.fCov1)/2):Y(mid);
      s+=`<rect x="${tx-34}" y="${ty-11}" width="68" height="18" rx="4" fill="var(--surface)" opacity=".9"/><text x="${tx}" y="${ty+3}" text-anchor="middle" class="sv-dimt" style="fill:var(--fg)">${r0(L.Ls)}</text>`; });
  }
  const dblSet=new Set(L.doubleJ.map(x=>Math.round(x*10)/10));
  if(showJ) L.joists.forEach(j=>{ const cls=(v==='decking'?'dk-joist faint':'dk-joist')+(dblSet.has(j)&&v==='joists'?' dbl':''); s+= L.along? Lline(0,L.D,j,L.J.w,cls,true) : Lline(0,L.W,j,L.J.w,cls,false); });
  if(v==='joists'&&(L.fr||L.dv)){ L.divs.forEach(d=>{ const m=d+L.Dw/2; s+= L.along? Lline(0,L.D,m,L.Dw,'dk-divghost',true) : Lline(0,L.W,m,L.Dw,'dk-divghost',false); }); }
  if(showB){
    if(L.ledger) s+=Lline(0,L.W,L.supports[0],L.J.w,'dk-ledger',false);
    L.bearers.forEach(b=>{ s+= bH? Lline(0,L.W,b,L.B.w,v==='joists'?'dk-bearer faint':'dk-bearer',false) : Lline(0,L.D,b,L.B.w,v==='joists'?'dk-bearer faint':'dk-bearer',true); });
  }
  if(showP) L.bearers.forEach(b=>L.posts.forEach(p=>{ const x=bH?p:b, y=bH?b:p, h=L.ps*sc/2; s+=`<rect x="${X(x)-h}" y="${Y(y)-h}" width="${2*h}" height="${2*h}" class="dk-post"/>`; }));
  // overall dims
  const yb=Y(L.D)+22;
  s+=`<line x1="${X(0)}" y1="${yb}" x2="${X(L.W)}" y2="${yb}" class="sv-meas"/>`+tick(X(0),yb,'sv-meas')+tick(X(L.W),yb,'sv-meas')+`<text x="${X(L.W/2)}" y="${yb+15}" text-anchor="middle" class="sv-meast">${r0(L.W)}</text>`;
  const xl=X(0)-26;
  s+=`<line x1="${xl}" y1="${Y(0)}" x2="${xl}" y2="${Y(L.D)}" class="sv-meas"/>`+tick(xl,Y(0),'sv-meas')+tick(xl,Y(L.D),'sv-meas')+`<text x="${xl-6}" y="${Y(L.D/2)}" text-anchor="middle" class="sv-meast" transform="rotate(-90 ${xl-6} ${Y(L.D/2)})">${r0(L.D)}</text>`;
  // ordinate marks for the view
  const ord=(vals,horiz,label)=>{ // horiz: marks along x at the bottom; else along y at the right
    if(horiz){ const yo=yb+34; s+=`<text x="${X(0)}" y="${yo-6}" class="sv-cap" style="fill:var(--dim)">${label}</text>`; vals.forEach(vv=>{ s+=`<line x1="${X(vv)}" y1="${Y(L.D)}" x2="${X(vv)}" y2="${yo+2}" class="sv-ext"/>`+tick(X(vv),yo,'sv-dim')+`<text x="${X(vv)+3}" y="${yo+6}" class="sv-dimt" transform="rotate(90 ${X(vv)+3} ${yo+6})">${r0(vv)}</text>`; }); }
    else { const xo=X(L.W)+10; vals.forEach(vv=>{ s+=tick(xo,Y(vv),'sv-dim')+`<text x="${xo+6}" y="${Y(vv)+4}" class="sv-dimt">${r0(vv)}</text>`; }); }
  };
  if(v==='bearers'){ ord(bH?L.posts:L.bearers,true,bH?'Post centres from the left end':'Bearer centres from the left end'); ord(bH?L.supports:L.posts,false); }
  // doubled joists are labelled once, at the middle of the pair
  const jLabels=(()=>{ const out=[], js=L.joists; for(let i=0;i<js.length;i++){ if(i<js.length-1&&js[i+1]-js[i]<L.J.w*1.5){ out.push((js[i]+js[i+1])/2); i++; } else out.push(js[i]); } return out; })();
  if(v==='joists'){ ord(L.along?jLabels:L.supports,true,L.along?'Joist centres from the left end (doubles: centre of the pair)':'Support centres from the left end'); if(!L.along) ord(jLabels,false); }
  s+='</svg>';
  $('dDraw').innerHTML=s;
  $('dKey').innerHTML=v==='bearers'?`<span><i style="background:var(--timber-edge)"></i>Bearers${L.ledger?' and ledger':''}</span><span><i style="background:var(--steel)"></i>Posts</span><span><i style="background:var(--dim)"></i>Centres (right side: from the house)</span>`
    :v==='joists'?`<span><i style="background:var(--new)"></i>Joists</span><span><i style="background:var(--timber-edge)"></i>Bearers (faint)</span>`
    :`<span><i style="background:var(--timber)"></i>Board rows</span><span><i style="background:var(--datum)"></i>Board joins (on a joist)</span>`;
}
function dHeight(c,L){
  const W=760,H=360, base=300, sc=Math.min(0.22,(base-40)/Math.max(400,+c.h||400));
  const Y=mm=>base-mm*sc, x0=120;
  const bt=+c.boardT||19, jd=L.J.d, bd=L.B.d, ps=L.ps;
  let s=`<svg viewBox="0 0 ${W} ${H}" width="${W}" style="width:100%;min-width:520px" role="img" aria-label="Deck height section">`;
  s+=`<rect x="20" y="${base}" width="${W-40}" height="14" class="sv-floor"/>`;
  if(+c.inGround) s+=`<rect x="${x0+60}" y="${base}" width="${ps*sc+20}" height="${Math.min(46,c.inGround*sc)}" fill="var(--muted)" opacity=".35"/>`;
  const postTop=Math.max(0,L.postAbove);
  s+=`<rect x="${x0+70}" y="${Y(postTop)}" width="${Math.max(8,ps*sc)}" height="${postTop*sc}" class="dk-post"/>`;
  // bearer (section), joist (side), boards
  const pw=Math.max(8,ps*sc), bwid=Math.max(30,L.B.w*sc*2);  // bearer (in section) centred on the post
  s+=`<rect x="${x0+70+pw/2-bwid/2}" y="${Y(postTop+bd)}" width="${bwid}" height="${bd*sc}" class="dk-bearer"/>`;
  const jBase=L.flush?postTop+bd-jd:postTop+bd;
  s+=`<rect x="${x0}" y="${Y(jBase+jd)}" width="420" height="${jd*sc}" class="dk-joist"/>`;
  const top=L.flush?postTop+Math.max(bd,jd):postTop+bd+jd;
  s+=`<rect x="${x0-10}" y="${Y(top+bt)}" width="440" height="${Math.max(3,bt*sc)}" class="dk-board"/>`;
  // dimension stack on the right
  const xd=x0+470; let y=0; const rows=[['Post above ground',postTop],[`Bearer ${c.bearerSize}`,bd],...(L.flush?[]:[[`Joist ${c.joistSize}`,jd]]),[`Board ${c.boardT} mm`,bt]];
  let lastLabel=1e9;  // keep labels at least 15px apart when layers are thin
  rows.forEach(([lab,v])=>{ s+=`<line x1="${xd}" y1="${Y(y)}" x2="${xd}" y2="${Y(y+v)}" class="sv-meas"/>`+tick(xd,Y(y),'sv-meas')+tick(xd,Y(y+v),'sv-meas');
    const ly=Math.min(Y(y+v/2)+4,lastLabel-15); lastLabel=ly; s+=`<text x="${xd+10}" y="${ly}" class="sv-dimt" style="fill:var(--fg)">${lab}: ${r0(v)}</text>`; y+=v; });
  const xt=60; s+=`<line x1="${xt}" y1="${Y(0)}" x2="${xt}" y2="${Y(+c.h||0)}" class="sv-meas"/>`+tick(xt,Y(0),'sv-meas')+tick(xt,Y(+c.h||0),'sv-meas')+`<text x="${xt-8}" y="${Y((+c.h||0)/2)}" text-anchor="middle" class="sv-meast" transform="rotate(-90 ${xt-8} ${Y((+c.h||0)/2)})">Deck ${r0(c.h)}</text>`;
  s+=`<text x="${x0}" y="${base+34}" class="sv-cap">Ground</text>`;
  if(L.postAbove<0) s+=`<text x="${x0}" y="40" class="sv-meast" style="fill:var(--bad)">Not enough height for this frame</text>`;
  $('dDraw').innerHTML=s+'</svg>';
  $('dKey').innerHTML=`<span>Frame stack ${r0(L.stack)} mm · clearance under the frame ${r0(L.clearance)} mm</span>`;
}
function dDetail(c,L,M,v){
  const d=$('dDetail');
  const K=L.check, chk=K?`<div class="spanchk"><b>Span check · ${K.timber.name}</b>${[
    K.joist.allow?`<span class="${K.joist.ok?'ok':'bad'}">Joists ${c.joistSize.replace('x',' × ')}: span ${r0(K.joist.span)} of ${r0(K.joist.allow)} allowed (${K.joist.cont?'continuous':'single span'} @ ${jTableSp(c)})</span>`:`<span class="bad">Joists ${c.joistSize.replace('x',' × ')}: not in the table</span>`,
    K.bearer.allow?`<span class="${K.bearer.ok?'ok':'bad'}">Bearers ${K.timber.double?'2 / ':''}${c.bearerSize.replace('x',' × ')}: span ${r0(K.bearer.span)} of ${r0(K.bearer.allow)} allowed (${K.bearer.cont?'continuous':'single span'}, floor load width ${r0(K.flw)} → ${r0(K.bearer.col)} column)</span>`:`<span class="bad">Bearers: floor load width ${r0(K.flw)} is beyond the table for this size</span>`
  ].join('')}<small>${L.auto?'Bearer and post spacings are worked out from the table.':'You set the spacings; the table is used to check them.'} Spans are support centre to centre.</small></div>`:'';
  if(v==='tables') { dTables(c,L); return; }
  if(v==='bearers') d.innerHTML=chk+`<p class="note">${L.bearers.length} bearer${L.bearers.length>1?'s':''} at ${r0(L.supGap)} mm centres${L.ledger?' (the ledger on the house is the first support)':''}, each on ${L.posts.length} posts at ${r0(L.postGap)} mm centres. Post centres are measured from the ${L.along?'left':'house'} end; bearer centres from the ${L.along?'house':'left end'}.</p>`;
  else if(v==='joists') d.innerHTML=chk+dCostCompare(c,L,M)+`<p class="note">${L.joists.length} joists, ${r0(L.Lj)} long, ${L.fr||L.dv?`no more than ${r1(L.jGap)} mm apart. Doubled joists (outlined) sit under ${L.dv?`each divider${L.fr?' and ':''}`:''}${L.fr?'the frame boards at each end':''}, so board ends always land on timber; the joists between them are spread evenly in each section.`:`at ${r1(L.jGap)} mm centres with the outside joists flush to the deck edge.`}${c.joistStock!=='auto'&&L.Lj>(+c.joistStock)?` Each joist needs a join over a bearer, because ${r0(L.Lj)} is longer than a ${(c.joistStock/1000).toFixed(1)} m length.`:''}</p>`;
  else if(v==='decking') { d.innerHTML=dCostCompare(c,L,M)+dFrameOpts(c,L,M)+`<p class="note">${L.rows} rows of ${L.bw} mm boards with ${r1(L.gap)} mm gaps, ${r1(L.lm)} lineal metres. ${L.rip<L.bw-0.5?`The last row is ripped down to ${r1(L.rip)} mm wide.`:`Every row is a full board${L.edge>0.4?`, leaving ${r1(L.edge)} mm at the outer edge`:''}.`} ${M.rowsJ.some(r=>r.length)?'Board joins fall on joists and are staggered row to row.':'Every row is a single length.'}</p>`; dFrameWire(c); }
  else if(v==='height') d.innerHTML=`<p class="note">Posts are ${r0(Math.max(0,L.postAbove))} mm above ground${+c.inGround?`, plus ${r0(c.inGround)} mm into the footing`:''}. ${L.flush?'Joists sit flush with the top of the bearers (in hangers).':'Joists sit on top of the bearers.'}</p>`;
  else {
    d.innerHTML=dCostCompare(c,L,M)+`<div class="tablewrap"><table><thead><tr><th>Item</th><th>Qty</th><th>Size</th><th>Price each</th><th>Cost</th><th></th></tr></thead><tbody>${M.items.map(it=>`<tr><td><b class="itn">${esc(it.name)}</b><br><span class="note">${esc(it.note)}</span></td><td class="hl">${it.qty}</td><td>${esc(it.unit)}</td><td><span class="unit pr"><input type="number" inputmode="decimal" min="0" step="0.01" data-k="${it.k}" value="${it.price??''}" placeholder="${it.bookEach!=null?'$'+it.bookEach.toFixed(2):'$'}" aria-label="Price for ${esc(it.name)}"></span>${it.src==='book'?'<span class="booktag">price book</span>':''}</td><td class="mono" data-cost="${it.k}">${it.cost==null?'–':'$'+it.cost.toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2})}</td><td><a class="blink" href="https://www.bunnings.com.au/search/products?q=${encodeURIComponent(it.q)}" target="_blank" rel="noopener">Bunnings ↗</a></td></tr>`).join('')}</tbody><tfoot><tr><td colspan="4"><b>Total${M.priced<M.items.length?` (${M.priced} of ${M.items.length} items priced)`:''}</b></td><td class="mono" id="dTot"><b>$${M.total.toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2})}</b></td><td></td></tr></tfoot></table></div>
    <p class="note">${DK.book.updatedAt?`Prices come from the Web Culture price book, last checked ${new Date(DK.book.updatedAt).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'})}.`:'There are no shared prices yet.'} Type your own price on any line to use it for this job. Your prices save with the job, and new jobs start with them. Bunnings doesn't let other sites read its prices automatically, so the links open their search for each item.</p>
    ${DK.book.canEdit?dBookEditor(M):''}
    <div class="actions"><button class="btn small" type="button" id="dCopy">Copy materials list</button></div>`;
    d.querySelectorAll('input[data-k]').forEach(inp=>inp.addEventListener('input',()=>{
      const k=inp.dataset.k; c.prices[k]=inp.value; const all=store.get('deckPrices',{}); all[k]=inp.value; store.set('deckPrices',all);
      const M2=dMaterials(c,dCalc(c)); M2.items.forEach(it=>{const cell=d.querySelector(`[data-cost="${it.k}"]`); if(cell) cell.textContent=it.cost==null?'–':'$'+it.cost.toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2});});
      $('dTot').innerHTML=`<b>$${M2.total.toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2})}</b>`;
      dTouch(); }));
    dBookWire(M);
    $('dCopy').onclick=async()=>{ const b=$('dCopy'); const txt=[`${DK.cur.name}${DK.cur.addr?' – '+DK.cur.addr:''}`,`Deck ${r0(L.W)} × ${r0(L.D)} mm, ${r0(c.h)} mm high`,'',...M.items.map(i=>`${i.qty} ${i.unit} — ${i.name}${i.cost!=null?` — $${i.cost.toFixed(2)}`:''}`),'',`Total priced: $${M.total.toFixed(2)}`].join('\n');
      try{ await navigator.clipboard.writeText(txt); b.textContent='Copied'; }catch{ b.textContent='Copy blocked'; } setTimeout(()=>b.textContent='Copy materials list',1800); };
  }
}

/* ---- jobs + saving ---- */
function dJobBar(){
  const s=$('dJobSel'); s.innerHTML='';
  const list=Object.values(DK.jobs).sort((a,b)=>(b.updated||0)-(a.updated||0));
  if(DK.isEx){const o=document.createElement('option');o.value='example';o.textContent='Example (not saved)';o.selected=true;s.appendChild(o);}
  list.forEach(j=>{const o=document.createElement('option');o.value=j.id;o.textContent=j.name||'Untitled deck';o.selected=!DK.isEx&&j.id===DK.cur.id;s.appendChild(o);});
  $('dBanner').hidden=!DK.isEx; $('dJobName').value=DK.cur.name||''; $('dJobAddr').value=DK.cur.addr||''; $('dDelJob').hidden=DK.isEx;
}
function dRenderAll(){ dJobBar(); dInputs(); dChanged(true); }
function dStatus(t){ $('dStatus').textContent=t; }
let dSaveT=null, dChain=Promise.resolve();
function dTouch(){ if(DK.isEx) return; const J=DK.cur; J.updated=Date.now(); DK.jobs[J.id]=J; DK.dirty.add(J.id); dStatus('Saving…'); clearTimeout(dSaveT); dSaveT=setTimeout(dFlush,900); }
function dFlush(){
  const ids=[...DK.dirty]; DK.dirty.clear();
  ids.forEach(id=>{ const j=DK.jobs[id]; if(!j) return; const body=pclone(j);
    dChain=dChain.then(async()=>{ try{ await MK_STORE.save(body,'deck'); dStatus(MK_STORE.label||'Saved'); }
      catch(e){ DK.dirty.add(id); dStatus(e&&e.message?e.message:'Not saved yet, retrying'); clearTimeout(dSaveT); dSaveT=setTimeout(dFlush,5000); } }); });
}
async function dLoad(){
  if(!MK_STORE) return;
  try{ const list=await MK_STORE.list('deck'); list.forEach(j=>{ if(j&&j.id&&j.cfg) { j.cfg=Object.assign(dCfgDefault(),j.cfg); DK.jobs[j.id]=j; } });
    const sorted=Object.values(DK.jobs).sort((a,b)=>(b.updated||0)-(a.updated||0));
    if(DK.isEx&&sorted.length){ DK.cur=sorted[0]; DK.isEx=false; }
    dRenderAll();
  }catch(e){ dStatus('Saved jobs can\'t be reached right now'); }
}
function dInit(){
  DK.cur=dExample(); DK.isEx=true;
  const needSave=()=>{ if(MK_STORE&&MK_STORE.user) return true; acctAsk('dAcct'); return false; };
  $('dJobSel').addEventListener('change',e=>{const id=e.target.value; if(!DK.jobs[id]) return; DK.cur=DK.jobs[id]; DK.isEx=false; dRenderAll();});
  $('dJobName').addEventListener('input',e=>{DK.cur.name=e.target.value; dTouch(); clearTimeout(window._djn); window._djn=setTimeout(dJobBar,600);});
  $('dJobAddr').addEventListener('input',e=>{DK.cur.addr=e.target.value; dTouch();});
  $('dNewJob').addEventListener('click',()=>{ if(!needSave()) return; const j=dNewJob('Deck '+(Object.keys(DK.jobs).length+1)); DK.jobs[j.id]=j; DK.cur=j; DK.isEx=false; dRenderAll(); dTouch(); $('dJobName').focus(); $('dJobName').select(); });
  $('dKeep').addEventListener('click',()=>{ if(!needSave()) return; const j=pclone(DK.cur); j.id=pid(); j.name='My deck'; DK.jobs[j.id]=j; DK.cur=j; DK.isEx=false; dRenderAll(); dTouch(); });
  (()=>{const b=$('dDelJob'); let t=null; b.addEventListener('click',async()=>{ if(!b.classList.contains('armed')){b.classList.add('armed');b.textContent='Tap again to delete job';t=setTimeout(()=>{b.classList.remove('armed');b.textContent='Delete job';},3000);return;}
    clearTimeout(t); b.classList.remove('armed'); b.textContent='Delete job'; const id=DK.cur.id; delete DK.jobs[id]; DK.dirty.delete(id);
    try{ await MK_STORE.remove(id); }catch{}
    const rest=Object.values(DK.jobs).sort((a,b)=>(b.updated||0)-(a.updated||0)); if(rest.length){DK.cur=rest[0];DK.isEx=false;}else{DK.cur=dExample();DK.isEx=true;} dRenderAll(); dStatus('Job deleted'); });})();
  dRenderAll(); dLoad(); dLoadBook();
}

/* try every table size pair and keep the one with the fewest footings that still fits under the deck height */
function dPickSizes(){
  const c=dc(); if(!SPAN[c.timber]) return; let best=null;
  joistSizes(c).forEach(js=>bearerSizes(c).forEach(bs=>{
    const t=Object.assign({},c,{joistSize:js,bearerSize:bs,design:'auto'}); const L=dCalc(t); const k=L.check;
    if(!k||!k.fitJ||!k.fitB||!k.joist.ok||!k.bearer.ok||L.postAbove<0) return;
    const foot=L.bearers.length*L.posts.length, J=dim(js), B=dim(bs), vol=L.joists.length*L.Lj*J.d*J.w+L.bearers.length*L.Lb*B.d*B.w*(SPAN[c.timber].double?2:1);
    const low=L.clearance<400?1:0;  // keep the recommended 400 mm under the frame when any pair can
    const sc=[low,foot,vol]; if(!best||sc[0]<best.sc[0]||(sc[0]===best.sc[0]&&(sc[1]<best.sc[1]||(sc[1]===best.sc[1]&&sc[2]<best.sc[2])))) best={js,bs,sc,foot,low};
  }));
  const msg=$('dPickMsg')||Object.assign(document.createElement('p'),{id:'dPickMsg',className:'note'});
  if(!best){ msg.textContent='No size pair in these tables fits this deck at this height. Try a taller deck, joists flush with the bearers, or another timber.'; }
  else { c.joistSize=best.js; c.bearerSize=best.bs; c.lead='joist'; c.postLead='bearer'; msg.textContent=`Picked ${best.js.replace('x',' × ')} joists and ${SPAN[c.timber].double?'2 / ':''}${best.bs.replace('x',' × ')} bearers: ${best.foot} footings, the fewest these tables allow${best.low?'':' while keeping 400 mm under the frame'}, using the smallest timber that gets there.${best.low?' Nothing fits with 400 mm clearance at this height.':''}`; dInputs(); dChanged(); }
  const b=$('dPick'); if(b) b.after(msg);
}

/* − / + control: the count drives the timber size (bearers → joist size, posts → bearer size) */
function dStepper(label,id,val,min,onSet,hint){
  const w=document.createElement('div'); w.className='field';
  w.innerHTML=`<span class="lbl">${label}</span><div class="stepper" id="${id}"><button type="button" aria-label="Fewer">−</button><b>${val}</b><button type="button" aria-label="More">+</button></div><span class="hintx">${hint}</span>`;
  const [m,p]=w.querySelectorAll('button'); m.disabled=val<=min;
  m.onclick=()=>onSet(Math.max(min,val-1)); p.onclick=()=>onSet(val+1);
  return w;
}
/* when a count is set by hand, pick the smallest timber in the table that spans it */
function dResolve(c){
  if(!SPAN[c.timber]||c.design!=='auto') return;
  if(c.lead==='bearers'){ const js=joistSizes(c).find(x=>{ const k=dCalc(Object.assign({},c,{joistSize:x})).check; return k&&k.joist.ok; }); if(js) c.joistSize=js; }
  if(c.postLead==='posts'){ const bs=bearerSizes(c).find(x=>{ const k=dCalc(Object.assign({},c,{bearerSize:x})).check; return k&&k.bearer.ok; }); if(bs) c.bearerSize=bs; }
}
/* the selected timber's span tables, with the size and column in use picked out */
function dTables(c,L){
  const T=SPAN[c.timber]; const d=$('dDetail');
  if(!T){ d.innerHTML='<p class="note">Pick Pine MGP10 or Hardwood F17 under Frame to see its span tables. "Other" has no tables, so spans aren\'t checked.</p>'; return; }
  const K=L.check, sp=jTableSp(c);
  const jt=Object.keys(T.joist).map(Number).map(spc=>{ const tb=T.joist[spc]; const sizes=Object.keys(tb.single).sort(sizeSort);
    return `<h3 class="tbh">Joists at ${spc} mm centres${spc===sp?' <span class="pill">in use</span>':''}</h3><div class="tablewrap"><table class="spt"><thead><tr><th>Size</th><th>Single span</th><th>Continuous</th>${T.joist[spc].single[sizes[0]][1]!=null?'<th>Overhang</th>':''}<th></th></tr></thead><tbody>${sizes.map(z=>{ const a=tb.single[z], b=tb.cont[z]; const cur=spc===sp&&z===c.joistSize; const fits=spc===sp&&K&&((K.joist.cont&&b?b[0]:a[0])>=K.joist.span-0.5);
      return `<tr class="${cur?'cur':''}"><td>${z.replace('x',' × ')}</td><td>${r0(a[0])}</td><td>${b?r0(b[0]):'–'}</td>${a[1]!=null?`<td>${r0(a[1])}</td>`:''}<td>${spc===sp?(fits?'<span class="okm">spans ✓</span>':'<span class="badm">too short</span>'):''}</td></tr>`;}).join('')}</tbody></table></div>`; }).join('');
  const col=K&&K.bearer.col, bs=[...new Set([...Object.keys(T.bearer.single),...Object.keys(T.bearer.cont)])].sort(sizeSort);
  const head=T.bearer.flw.map(f=>`<th class="${f===col?'curc':''}">${r0(f)}</th>`).join('');
  const brow=(kind)=>bs.map(z=>{ const row=T.bearer[kind][z]; if(!row) return ''; const cur=z===c.bearerSize&&K&&(K.bearer.cont===(kind==='cont'));
    return `<tr class="${cur?'cur':''}"><td>${T.double?'2 / ':''}${z.replace('x',' × ')}</td>${row.map((v,i)=>`<td class="${T.bearer.flw[i]===col?'curc':''}">${v?r0(v):'–'}</td>`).join('')}</tr>`; }).join('');
  d.innerHTML=`<p class="note">${T.name}. Maximum spans in mm, support centre to centre. "Continuous" means one unjoined length over two or more spans, with the shorter span at least 75% of the longer. This deck's joists span ${K?r0(K.joist.span):'–'} mm and its bearers carry a ${K?r0(K.flw):'–'} mm floor load width.</p>
    ${jt}
    <h3 class="tbh">Bearers, single span · by floor load width (mm)</h3><div class="tablewrap"><table class="spt"><thead><tr><th>Size</th>${head}</tr></thead><tbody>${brow('single')}</tbody></table></div>
    <h3 class="tbh">Bearers, continuous · by floor load width (mm)</h3><div class="tablewrap"><table class="spt"><thead><tr><th>Size</th>${head}</tr></thead><tbody>${brow('cont')}</tbody></table></div>
    <p class="note">${c.timber==='mgp10'?'From Hyne\'s MGP10 deck joist and deck bearer span tables for H3 treated pine (joists at 450 mm centres, domestic and balcony floor loads).':'From the F17 seasoned hardwood member tables: Table 5 (bearers supporting floor load only, doubled members) and Table 6 (floor joists). These assume flooring up to 40 kg/m².'}</p>`;
}

/* ---- shared price book (Web Culture managers update it at most once every 24 hours) ---- */
async function dLoadBook(){
  if(!MK_STORE||!MK_STORE.getPrices) return;
  try{ const r=await MK_STORE.getPrices(); DK.book={prices:r.prices||{},updatedAt:r.updatedAt||null,canEdit:!!r.canEdit,loaded:true}; if(DK.view==='materials') dDraw(); }catch{}
}
const BOOK_LABEL=k=>{ const [a,b]=k.split(':'); if(a==='deck') return `Decking ${b.replace('x',' × ')} mm · per metre`; if(a==='post') return `Post ${b} × ${b} · per metre`; if(a==='mgp10'||a==='f17'||a==='other') return `${a==='mgp10'?'MGP10 pine':a==='f17'?'F17 hardwood':'Timber'} ${b.replace('x',' × ')} · per metre`;
  if(a==='poly') return `Polycarbonate sheet ${(+b/1000).toFixed(1)} m · per sheet`; if(a==='gl8') return `GL8 glulam beam ${b.replace('x',' × ')} · per metre`; if(a==='ub') return `Steel beam ${b} · per metre`; if(a==='wh42') return `Woodhouse F7 42 mm ${b.replace('x',' × ')} · per metre`; if(a==='hw') return `F14 hardwood ${b.replace('x',' × ')} · per metre`;
  if(a==='dg') return `DuraGal RHS/SHS ${b.replace(/x/g,' × ')} · per metre`; if(a==='shs') return `Steel post SHS ${b.replace(/x/g,' × ')} · per metre`;
  if(a==='roof') return ({metal:'Corrugated steel 0.42 roofing',poly:'Corrugated polycarbonate roofing',panel75:'Insulated roof panel 75 mm',panel100:'Insulated roof panel 100 mm'})[b]+' · per lineal metre';
  return ({anchor:'Post anchor / stirrup · each',concrete:'Concrete · per bag',bracket:'Joist bracket / triple grip · each',hanger:'Joist hanger · each',screws:'Decking screws · per box',gutter:'Gutter · per metre',barge:'Barge capping · per metre',ridgecap:'Ridge / hip capping · per metre',apron:'Apron flashing · per metre',riser:'Roof riser bracket · each'})[k]||k; };
function dBookEditor(M){
  const keys=[...new Set([...M.items.map(i=>i.bk),...Object.keys(DK.book.prices||{})])];
  const next=DK.book.updatedAt?new Date(new Date(DK.book.updatedAt).getTime()+864e5):null, locked=next&&next>new Date();
  if(!DK.bookEdit) return `<div class="bookbox"><b>Price book</b><span class="note">${locked?`You can update it again after ${next.toLocaleString('en-AU',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}.`:'You manage the shared prices everyone sees.'}</span><button class="btn small" type="button" id="dBookOpen"${locked?' disabled':''}>Update the price book</button></div>`;
  return `<div class="bookbox open"><b>Update the price book</b><span class="note">Prices include GST. Timber is per metre; the rest is per item, bag or box. You can save once every 24 hours, so check them all first.</span>
    <div class="bookgrid">${keys.map(k=>`<label class="field"><span class="lbl">${esc(BOOK_LABEL(k))}</span><span class="unit"><input type="number" inputmode="decimal" min="0" step="0.01" data-bk="${esc(k)}" value="${DK.book.prices[k]??''}"><i>$</i></span></label>`).join('')}</div>
    <div class="actions"><button class="btn primary" type="button" id="dBookSave">Save price book</button><button class="btn ghost" type="button" id="dBookCancel">Cancel</button><span class="err" id="dBookErr"></span></div></div>`;
}
function dBookWire(){
  const o=$('dBookOpen'); if(o) o.onclick=()=>{ DK.bookEdit=true; dDraw(); };
  const c=$('dBookCancel'); if(c) c.onclick=()=>{ DK.bookEdit=false; dDraw(); };
  const sv=$('dBookSave'); if(sv) sv.onclick=async()=>{
    const prices=Object.assign({},DK.book.prices); $('dDetail').querySelectorAll('input[data-bk]').forEach(i=>{ if(i.value==='') delete prices[i.dataset.bk]; else prices[i.dataset.bk]=+i.value; });
    sv.disabled=true; sv.textContent='Saving…';
    try{ const r=await MK_STORE.savePrices(prices); DK.book={prices:r.prices||prices,updatedAt:r.updatedAt,canEdit:true,loaded:true}; DK.bookEdit=false; dDraw(); }
    catch(e){ sv.disabled=false; sv.textContent='Save price book'; $('dBookErr').textContent=e.message||'Not saved.'; }
  };
}

/* ---- picture frame: section options that suit full board lengths ---- */
function dFrameOpts(c,L,M){
  const kerf=Math.max(0,+c.kerf||0), run=L.fRun1-L.fRun0+0, F=L.F, D=L.Dw+2*L.gap;
  const opts=[];
  for(let dv=0;dv<=8;dv++){ const k=dv+1, Ls=(L.run1-L.run0-2*F-dv*D)/k; if(Ls<600) break;
    const S=BOARD_STOCK.find(x=>x>=Ls-0.5); if(!S) continue;
    const per=Math.max(1,Math.floor((S+kerf)/(Ls+kerf))), off=S-per*Ls-(per-1)*kerf;
    opts.push({dv,k,Ls,S,per,off,pct:off/S}); }
  const best=opts.slice().sort((a,b)=>a.pct-b.pct||a.dv-b.dv).slice(0,4);
  const plainTot=dPlainCost(c).total, costFor=over=>{ const t=Object.assign({},c,over); const MM=dMaterials(t,dCalc(t)); return MM.priced?MM.total-plainTot:null; };
  const tag=v=>v==null?'':` <b class="mono">${v>=0?'+':'−'}$${Math.abs(v).toFixed(0)}</b>`;
  const keepAuto=c.boardStock==='auto';
  best.forEach(o=>o.cost=costFor({dividers:o.dv,boardStock:keepAuto?'auto':o.S,frame:c.frame}));
  // sizes where every section is exactly a full board
  const dimKey=L.along?'w':'d', cur=+c[dimKey]||0, exact=[];
  for(let dv=0;dv<=8;dv++) BOARD_STOCK.forEach(S=>{ const total=(dv+1)*S+dv*D+2*F+(L.along?0:L.wg); const delta=total-cur; if(Math.abs(delta)<=Math.max(400,cur*0.06)) exact.push({dv,S,total,delta}); });
  exact.sort((a,b)=>Math.abs(a.delta)-Math.abs(b.delta));
  const ex=exact.slice(0,3);
  ex.forEach(o=>o.cost=costFor({dividers:o.dv,boardStock:keepAuto?'auto':o.S,[dimKey]:Math.round(o.total)}));
  if(!L.fr&&!L.dv&&!best.some(o=>o.dv>0)&&!ex.length) return '';
  return `<div class="spanchk"><b>Sections that suit full boards</b>
    <div class="chips">${best.map(o=>`<button type="button" class="chip" data-dv="${o.dv}" data-s="${o.S}" aria-pressed="${o.dv===L.dv&&(c.boardStock==='auto'||+c.boardStock===o.S)}">${o.dv?`${o.dv} divider${o.dv>1?'s':''} · ${o.k} × ${r0(o.Ls)}`:`No dividers · ${r0(o.Ls)}`} <span class="mono">· ${(o.S/1000).toFixed(1)} m boards${o.per>1?`, ${o.per} per board`:''}, ${r0(o.off)} offcut</span>${tag(o.cost)}</button>`).join('')}</div>
    ${ex.length?`<span>Or change the ${L.along?'width':'depth'} so each section is a full board, no offcuts:</span><div class="chips">${ex.map(o=>`<button type="button" class="chip" data-dv="${o.dv}" data-s="${o.S}" data-total="${Math.round(o.total)}">${r0(o.total)} (${o.delta>=0?'+':''}${r0(o.delta)}) · ${o.dv+1} × ${(o.S/1000).toFixed(1)} m${o.dv?` with ${o.dv} divider${o.dv>1?'s':''}`:''}${tag(o.cost)}</button>`).join('')}</div>`:''}
    <small>Prices on each option are the extra cost over a plain deck with no frame or dividers at the current size. ${L.fr?`${L.fr} frame board${L.fr>1?'s':''} round the edge (mitred corners)`:'No picture frame'}${L.dv?`, ${L.dv} divider${L.dv>1?'s':''} ${L.dvB} board${L.dvB>1?'s':''} wide. A joist is doubled under each divider${L.fr?' and under the frame at each end':''}.`:'.'}</small></div>`;
}
function dFrameWire(c){
  $('dDetail').querySelectorAll('button[data-dv]').forEach(b=>b.onclick=()=>{
    c.dividers=+b.dataset.dv; if(c.boardStock!=='auto') c.boardStock=+b.dataset.s; if(b.dataset.total){ const L=dCalc(c); c[L.along?'w':'d']=+b.dataset.total; }
    dInputs(); dChanged(); });
}

/* what the picture frame and dividers add, compared with the same deck without them */
function dPlainCost(c){ const p=Object.assign({},c,{frame:0,dividers:0}); const L=dCalc(p); return dMaterials(p,L); }
function dCostCompare(c,L,M){
  if(!L.fr&&!L.dv) return '';
  const P=dPlainCost(c), by=k=>M.items.find(i=>i.k===k), pb=k=>P.items.find(i=>i.k===k);
  const line=(k,label)=>{ const a=by(k), b=pb(k); if(!a||!b) return ''; const dq=Math.round((a.qty-b.qty)*10)/10; if(!dq) return '';
    const dc=a.cost!=null&&b.cost!=null?a.cost-b.cost:null; return `<span>${dq>0?'+':''}${dq} ${esc(a.unit.replace(/^× /,'× '))} ${esc(label)}${dc!=null?` <b class="mono">${dc>=0?'+':'−'}$${Math.abs(dc).toFixed(2)}</b>`:' <i>(no price)</i>'}</span>`; };
  const deckM=X=>X.items.filter(i=>i.k.startsWith('board')).reduce((a,i)=>a+i.qty*i.len,0), deckC=X=>{ const d=X.items.filter(i=>i.k.startsWith('board')); return d.every(i=>i.cost!=null)?d.reduce((a,i)=>a+i.cost,0):null; };
  const dm=Math.round((deckM(M)-deckM(P))*10)/10, dcA=deckC(M), dcB=deckC(P);
  const deckLine=dm?`<span>${dm>0?'+':''}${dm} m decking bought${dcA!=null&&dcB!=null?` <b class="mono">${dcA-dcB>=0?'+':'−'}$${Math.abs(dcA-dcB).toFixed(2)}</b>`:' <i>(no price)</i>'}</span>`:'';
  const rows=[line('joist','joists'),deckLine,line('bracket','joist brackets'),line('screws','screws')].filter(Boolean).join('');
  const diff=M.total-P.total;
  return `<div class="spanchk costcmp"><b>Picture frame and dividers add ${M.priced?`<span class="mono">${diff>=0?'+':'−'}$${Math.abs(diff).toFixed(2)}</span>`:''}</b>${rows||'<span>No extra material.</span>'}<small>Compared with the same deck with no frame or dividers${M.priced<M.items.length?', using the items that have prices':''}.</small></div>`;
}

/* ---- span tables (from the tables supplied: Hyne MGP10 deck joist/bearer tables (H3 treated pine); F17 seasoned hardwood member tables 5 and 6) ----
   joist[spacing].single|cont[size] = [max span, max cantilever]; bearer.single|cont[size] = max span for each floor load width in bearer.flw. null = not suitable. */
const SPAN={
  mgp10:{name:'H3 treated pine (MGP10)',short:'H3 pine',double:false,
    joist:{450:{single:{'90x35':[1200,null],'140x35':[2300,null],'190x35':[3300,null],'90x45':[1500,null],'140x45':[2600,null],'190x45':[3600,null],'240x45':[4800,null]},
                cont:{'90x35':[1600,null],'140x35':[2800,null],'90x45':[1800,null],'140x45':[3000,null]}}},
    bearer:{flw:[1200,1800,2400,3000],
      single:{'90x45':[1100,900,null,null],'140x45':[1800,1500,1300,1100],'190x45':[2400,2000,1700,1500],'240x45':[3000,2400,2100,1900]},
      cont:{'70x45':[900,null,null,null],'90x45':[1200,900,null,null],'140x45':[1800,1500,1300,1100],'190x45':[2400,2000,1700,1500],'240x45':[3000,2400,2100,1900]}}},
  f17:{name:'Hardwood F17 (seasoned)',short:'F17',double:true,
    joist:{
      450:{single:{'70x35':[1200,300],'70x45':[1300,325],'85x30':[1400,350],'85x40':[1600,400],'90x35':[1600,400],'90x45':[1800,450],'120x35':[2200,550],'120x45':[2400,600],'140x35':[2600,650],'140x45':[2900,725],'170x35':[3300,825],'170x45':[3700,925],'190x35':[3800,950],'190x45':[4200,1050],'220x35':[4500,1125],'220x45':[4900,1225],'240x35':[4900,1225],'240x45':[5200,1300],'290x45':[6000,1500]},
           cont:{'70x35':[1400,300],'70x45':[1500,325],'85x30':[1700,350],'85x40':[1900,400],'90x35':[1900,400],'90x45':[2100,450],'120x35':[2600,550],'120x45':[2900,600]}},
      600:{single:{'70x35':[1100,275],'70x45':[1200,300],'85x30':[1300,350],'85x40':[1500,325],'90x35':[1500,375],'90x45':[1600,400],'120x35':[2000,500],'120x45':[2200,550],'140x35':[2400,600],'140x45':[2700,675],'170x35':[3000,750],'170x45':[3300,825],'190x35':[3400,850],'190x45':[3700,925],'220x35':[4000,1000],'220x45':[4400,1100],'240x35':[4400,1100],'240x45':[4800,1200],'290x45':[5600,1400]},
           cont:{'70x35':[1300,275],'70x45':[1400,300],'85x30':[1500,325],'85x40':[1700,375],'90x35':[1700,375],'90x45':[1900,400],'120x35':[2400,500],'120x45':[2600,550]}}},
    bearer:{flw:[1200,1800,2400,3000,3600],
      single:{'85x30':[1600,1400,1300,1200,1100],'85x40':[1800,1600,1400,1300,1200],'90x35':[1800,1600,1400,1300,1200],'90x45':[2000,1700,1600,1400,1300],'120x35':[2500,2100,1900,1800,1700],'120x45':[2700,2300,2100,1900,1800]},
      cont:{'85x30':[2100,1800,1600,1500,1400],'85x40':[2300,2000,1800,1700,1600],'90x35':[2300,2000,1800,1700,1600],'90x45':[2500,2200,2000,1800,1800],'120x35':[3100,2700,2500,2300,2200],'120x45':[3400,3000,2700,2500,2400]}}},
};
const sizeSort=(a,b)=>{const x=dim(a),y=dim(b); return x.d-y.d||x.w-y.w;};
function jTableSp(c){ const T=SPAN[c.timber]; if(!T) return null; const s=+c.joistSp||450; return Object.keys(T.joist).map(Number).sort((a,b)=>a-b).find(k=>s<=k+0.5)||null; }
function jAllow(c,size,cont){ const T=SPAN[c.timber], sp=jTableSp(c); if(!T||!sp) return null; const row=T.joist[sp][cont?'cont':'single'][size]; return row?{span:row[0],cant:row[1],sp,cont}:null; }
function bAllow(c,size,flw,cont){ const T=SPAN[c.timber]; if(!T) return null; const i=T.bearer.flw.findIndex(f=>flw<=f+0.5); if(i<0) return null; const row=T.bearer[cont?'cont':'single'][size]; const v=row?row[i]:null; return v?{span:v,col:T.bearer.flw[i],cont}:null; }
function joistSizes(c){ const T=SPAN[c.timber]; if(!T) return SIZES; const sp=jTableSp(c)||450; return Object.keys((T.joist[sp]||T.joist[450]).single).sort(sizeSort); }
function bearerSizes(c){ const T=SPAN[c.timber]; if(!T) return SIZES; return [...new Set([...Object.keys(T.bearer.single),...Object.keys(T.bearer.cont)])].sort(sizeSort); }
const MAXLEN=6000;
const oneLen=(len,stock)=>len<=(stock==='auto'?MAXLEN:(+stock||5400))+0.5;  // one length, no join

/* ---- Pergola span data, transcribed from published tables (mm unless noted). null = not suitable. ----
   TQ  : Timber Queensland Technical Data Sheet 19 "Pergolas and carports" (March 2014). Skillion / near-flat roofs, lightweight roofing max 10 kg/m².
         L tables = wind N1, N2, N3, C1; H tables = N4, C2. Seasoned treated pine F7 (Hyne: MGP10 H3 can be used in place of F7) and unseasoned hardwood F14.
   WH  : Woodhouse span tables (May 2023), F7 42 mm H3 pine, sheet roof, roof pitch up to 25°. Rafters, verandah beams, ridge beams. Wind N1/N2, N3, N4.
   DURAGAL (duragal.js): OneSteel DuraGal verandah beam spanning tables, steel sheet roof. Spans in metres by roof width supported (A). */
const TQ={
  pine:{name:'H3 treated pine (MGP10 / F7)',short:'H3 pine',
    beam:{rlw:[1500,3000,4500,6000],
      L:{'90x45':[[null,null,null,null],[1800,null,null,null]],'120x45':[[2000,null,null,null],[2600,1700,null,null]],'140x45':[[2800,1800,null,null],[2900,1900,1600,null]],
         '2/140x35':[[3700,2600,2100,1500],[3800,2700,2100,1900]],'190x45':[[3800,2700,2100,1600],[3900,2800,2100,1900]],'2/190x35':[[4800,3500,2900,2500],[5300,3600,3000,2700]],
         '240x45':[[4900,3300,2700,2300],[5100,3400,2900,2400]],'2/240x35':[[5600,4600,3600,3100],[6700,4600,3800,3200]]},
      H:{'90x45':[[null,null,null,null],[null,null,null,null]],'120x45':[[1700,null,null,null],[1900,null,null,null]],'140x45':[[2200,null,null,null],[2300,1600,null,null]],
         '2/140x35':[[3000,2000,null,null],[3100,2100,1700,null]],'190x45':[[3000,2100,null,null],[3200,2100,1800,null]],'2/190x35':[[4200,2900,2300,1900],[4300,3000,2600,2000]],
         '240x45':[[3900,2700,2200,1700],[4000,2800,2200,1900]],'2/240x35':[[5300,3600,2900,2600],[5400,3700,3100,2700]]}},
    // rafters: [single @600, single @900, continuous @600, continuous @900]
    rafter:{L:{'90x35':[1900,1800,2400,2200],'90x45':[2200,2000,2700,2500],'120x35':[3200,3000,3800,3000],'120x45':[3800,3400,4300,3400],'140x35':[4300,3500,4500,3500],'140x45':[4800,4000,5100,4000],'190x35':[5900,4900,6100,4900],'190x45':[6200,5600,7000,5600],'240x35':[7200,6200,7200,6200],'240x45':[7200,7100,7200,7100]},
            H:{'90x35':[1900,1700,2200,1700],'90x45':[2200,2000,2600,2000],'120x35':[3000,2400,3000,2400],'120x45':[3500,2700,3500,2700],'140x35':[3600,2800,3600,2800],'140x45':[4100,3200,4100,3200],'190x35':[4900,3900,4900,3900],'190x45':[5600,4500,5600,4500],'240x35':[6300,5000,6300,5000],'240x45':[7200,5700,7200,5700]}},
    // posts: max height for roof area supported 5 / 10 / 20 m²
    post:{'70':[3500,2500,null],'90':[4800,4100,2900]}},
  hw:{name:'Hardwood F14 (unseasoned)',short:'F14',
    beam:{rlw:[1500,3000,4500,6000],
      L:{'100x50':[[2000,1900,null,null],[3000,2100,1700,null]],'100x75':[[2700,2200,1900,null],[3600,2700,2000,1800]],'125x50':[[2900,2500,2000,1500],[3800,2700,2100,1900]],'125x75':[[3200,2800,2500,2200],[4300,3200,2700,2300]],
         '150x50':[[3500,2900,2600,2100],[4500,3200,2700,2200]],'150x75':[[3800,3300,2900,2700],[4900,4000,3200,2800]],'175x50':[[4000,3400,3000,2600],[5000,3800,3100,2700]],'175x75':[[4300,3800,3400,3100],[5300,4600,3700,3200]],
         '200x50':[[4400,3800,3400,2900],[5500,4400,3500,3100]],'200x75':[[4700,4200,3900,3600],[5800,5300,4300,3700]],'250x50':[[5100,4600,4200,3700],[6300,5500,4500,3800]],'250x75':[[5400,4900,4600,4300],[6700,6100,5500,4700]]},
      H:{'100x50':[[2000,null,null,null],[2600,1700,null,null]],'100x75':[[2700,1900,null,null],[3000,2000,1700,null]],'125x50':[[2900,2000,null,null],[3100,2100,1700,null]],'125x75':[[3200,2600,2000,1500],[3700,2700,2100,1800]],
         '150x50':[[3500,2600,2000,1500],[3700,2700,2000,1800]],'150x75':[[3800,3000,2500,2100],[4600,3200,2700,2200]],'175x50':[[4000,2900,2400,2000],[4400,3100,2600,2100]],'175x75':[[4300,3600,2900,2600],[5300,3700,3100,2700]],
         '200x50':[[4400,3400,2800,2400],[5100,3500,2900,2600]],'200x75':[[4700,4200,3300,2900],[5800,4300,3400,3000]],'250x50':[[5100,4400,3500,3000],[6300,4500,3600,3100]],'250x75':[[5400,4900,4400,3700],[6700,5400,4400,3800]]}},
    rafter:{L:{'100x38':[2700,2500,3500,3200],'100x50':[3200,3000,4300,3900],'125x38':[3700,3400,5100,4700],'125x50':[3900,3700,5400,5000],'150x38':[4400,4100,6000,5500],'150x50':[4600,4300,6300,5900],'175x38':[5000,4700,6800,6300],'175x50':[5200,4900,7100,6700],'200x38':[5600,5200,7200,7100],'200x50':[5800,5500,7200,7200],'250x38':[6700,6300,7200,7200],'250x50':[7000,6600,7200,7200]},
            H:{'100x38':[2700,2500,3500,3000],'100x50':[3200,3000,4300,3400],'125x38':[3700,3400,4800,3800],'125x50':[3900,3700,5400,4400],'150x38':[4400,4100,5800,4600],'150x50':[4600,4300,6300,5300],'175x38':[5000,4700,6800,5500],'175x50':[5200,4900,7100,6300],'200x38':[5600,5200,7200,6300],'200x50':[5800,5500,7200,7200],'250x38':[6700,6300,7200,7200],'250x50':[7000,6600,7200,7200]}},
    post:{'75':[4800,3400,2400],'100':[4800,4800,4200]}},
};
const WH={name:'Woodhouse F7 42 mm H3 pine',short:'F7 42',
  sp:[600,760,900,1000,1200],
  rafter:{N12:{'66x42':[1650,1630,1540,1480,1370],'90x42':[2400,2220,2100,2020,1900],'138x42':[3680,3400,3210,3100,2920],'185x42':[4590,4320,4140,4040,3860],'230x42':[5400,5090,4880,4750,4540],'280x42':[6260,5900,5650,5510,5260]},
          N3:{'66x42':[1530,1420,1340,1290,1220],'90x42':[2090,1930,1830,1760,1660],'138x42':[3200,2960,2800,2700,2540],'185x42':[4130,3900,3730,3620,3350],'230x42':[4870,4590,4400,4250,3810],'280x42':[5640,5250,4780,4500,4040]},
          N4:{'66x42':[1340,1240,1170,1110,1010],'90x42':[1830,1690,1600,1510,1380],'138x42':[2810,2590,2450,2360,2120],'185x42':[3740,3480,3180,2980,2660],'230x42':[4410,3980,3610,3390,3020],'280x42':[4800,4210,3830,3590,3210]}},
  vrlw:[600,900,1200,1500,1800,2100,2400,2700,3000],
  verandah:{N12:{'138x42':[2920,2920,2830,2640,2450,2300,2180,2070,1980],'185x42':[3920,3740,3560,3270,3040,2860,2710,2570,2460],'230x42':[4690,4410,4000,3680,3420,3210,3040,2890,2760],'280x42':[5290,4670,4220,3890,3620,3400,3210,3060,2920]},
            N3:{'138x42':[2800,2470,2240,2060,1910,1800,1700,1620,1550],'185x42':[2480,3070,2770,2550,2380,2230,2110,2010,1920],'230x42':[3910,3450,3120,2870,2670,2510,2370,2260,2160],'280x42':[4130,3640,3300,3030,2820,2650,2510,2380,2280]},
            N4:{'138x42':[2260,2000,1810,1660,1550,1450,1370,1310,1250],'185x42':[2810,2480,2240,2060,1920,1800,1710,1620,1550],'230x42':[3160,2790,2520,2320,2160,2030,1920,1820,1740],'280x42':[3340,2940,2660,2450,2280,2140,2030,1930,1840]}},
  rrlw:[1200,1800,2400,3000,3600,4200,4800,5400,6000],
  ridge:{N12:{'66x42':[1040,1040,1010,980,930,860,800,760,720],'90x42':[1660,1660,1550,1390,1260,1170,1100,1030,980],'138x42':[2920,2740,2380,2120,1940,1800,1680,1580,1500],'185x42':[3860,3480,3180,2850,2600,2410,2250,2120,2010],'230x42':[4540,4100,3820,3540,3230,2990,2800,2640,2500],'280x42':[5260,4750,4420,4180,3940,3640,3410,3210,3050]},
         N3:{'66x42':[1040,1020,890,790,720,670,630,590,560],'90x42':[1660,1400,1210,1080,990,910,850,810,760],'138x42':[2640,2410,1850,1660,1510,1400,1310,1240,1170],'185x42':[3480,2870,2480,2220,2030,1880,1760,1660,1570],'230x42':[4090,3570,3090,2760,2520,2330,2180,2060,1950],'280x42':[4740,4290,3760,3360,3070,2840,2660,2510,2380]},
         N4:{'66x42':[1010,830,720,640,580,540,510,480,450],'90x42':[1380,1130,980,870,800,740,690,650,620],'138x42':[2120,1730,1500,1340,1220,1130,1060,1000,950],'185x42':[2900,2320,2010,1800,1640,1520,1420,1340,1270],'230x42':[3670,2880,2500,2230,2040,1890,1770,1660,1580],'280x42':[4300,3510,3040,2720,2480,2300,2150,2030,1920]}},
};
/* roofing: support spacings and minimum pitch, from the makers' published guides */
const ROOFS={
  metal:{name:'Corrugated steel 0.42 BMT',short:'Corrugated steel',cover:762,minPitch:5,single:700,end:900,internal:1200,over:200,kg:4.35,price:'roof:metal',
    src:'Lysaght Custom Orb 0.42 BMT: single span 700, end span 900, internal span 1200, unstiffened overhang 200; minimum pitch 5°.'},
  poly:{name:'Corrugated polycarbonate',short:'Polycarbonate',cover:760,minPitch:5,single:null,end:800,internal:1000,over:null,kg:1.2,price:'roof:poly',sheets:[1800,2400,3000,3600,4200,4800,5400,6000,7200],
    src:'Suntuf corrugated: purlins at most 800 at end spans and 1000 mid span; cover 760; minimum pitch 5° (10° recommended).'},
  panel75:{name:'Insulated panel 75 mm',short:'Insulated panel 75',cover:1000,minPitch:1,panel:true,th:75,kg:9.8,price:'roof:panel75',
    src:'Stratco Cooldek Classic: 1000 cover, minimum pitch 1°, single spans by wind class and open sides (Table 2.0).'},
  panel100:{name:'Insulated panel 100 mm',short:'Insulated panel 100',cover:1000,minPitch:1,panel:true,th:100,kg:10.1,price:'roof:panel100',
    src:'Stratco Cooldek Classic: 1000 cover, minimum pitch 1°, single spans by wind class and open sides (Table 2.0).'},
};
// Cooldek Classic single spans, columns N1..N4: number, or [span, span when an overhang is used]
const COOLDEK={
  three:{75:[6600,6600,6000,4800],100:[9000,8750,7200,5350]},
  two:{75:[6600,5500,[4800,4400],[3900,3000]],100:[8100,6900,[5150,5000],[4100,3300]]},
  one:{75:[6000,4800,[3900,3300],[3300,2200]],100:[7350,6150,[4700,3800],[3750,2500]]},
};
const PG_STEEL_POSTS=['75x75x2.5','90x90x2.0','90x90x2.5','100x100x3.0'];
const PG_STOCK=[2400,2700,3000,3600,4200,4800,5400,6000];

/* OneSteel "Structural Steel in Housing": beam supporting a steel sheet verandah or carport roof, wind N3. Spans in m by load width; symbol = hold-down (* M10 rod, + M12 bolt, ^ M16 bolt). Woodhouse GL8 glulam verandah beams, sheet roof, by roof load width. */
const SSIH={lw:[1200,1800,2400,3000,3600,4200,4800],rows:{"100TFB":[[3.2,""],[2.8,"*"],[2.5,"*"],[2.3,"*"],[2.1,"*"],[2.0,"*"],[1.9,"*"]],"125TFB":[[5.0,"*"],[4.3,"*"],[3.9,"*"],[3.6,"*"],[3.4,"*"],[3.2,"*"],[3.0,"*"]],"150UB14.0":[[5.2,"*"],[4.5,"*"],[4.0,"*"],[3.7,"*"],[3.5,"*"],[3.3,"*"],[3.2,"*"]],"150UB18.0":[[6.1,"*"],[5.3,"*"],[4.8,"*"],[4.4,"*"],[4.1,"*"],[3.9,"*"],[3.7,"*"]],"180UB16.1":[[5.8,"*"],[5.1,"*"],[4.6,"*"],[4.2,"*"],[4.0,"*"],[3.8,"*"],[3.6,"*"]],"180UB18.1":[null,[5.5,"*"],[4.9,"*"],[4.6,"*"],[4.3,"*"],[4.1,"*"],[3.9,"+"]],"180UB22.2":[null,[6.2,"*"],[5.6,"*"],[5.2,"*"],[4.8,"*"],[4.6,"+"],[4.4,"+"]],"200UB18.2":[null,[5.6,"*"],[5.0,"*"],[4.7,"*"],[4.4,"*"],[4.2,"*"],[4.0,"+"]],"200UB22.3":[null,[6.7,"*"],[6.1,"*"],[5.6,"*"],[5.3,"+"],[5.0,"+"],[4.8,"+"]],"200UB25.4":[null,[7.1,"*"],[6.5,"*"],[6.0,"*"],[5.6,"+"],[5.3,"+"],[5.1,"+"]],"200UB29.8":[null,[8.0,"*"],[7.2,"*"],[6.7,"+"],[6.3,"+"],[5.9,"+"],[5.6,"^"]],"250UB25.7":[null,[7.1,"*"],[6.4,"*"],[6.0,"*"],[5.6,"+"],[5.3,"+"],[5.1,"+"]],"250UB31.4":[null,null,[7.4,"*"],[6.9,"+"],[6.5,"+"],[6.2,"+"],[5.9,"^"]],"250UB37.3":[null,null,[8.4,"+"],[7.7,"+"],[7.3,"+"],[6.9,"^"],[6.6,"^"]],"310UB32.0":[null,null,[7.5,"*"],[7.0,"+"],[6.6,"+"],[6.3,"+"],[6.0,"^"]],"310UB40.4":[null,null,null,[8.3,"+"],[7.9,"^"],[7.5,"^"],[7.1,"^"]],"310UB46.2":[null,null,null,null,[8.5,"^"],[8.0,"^"],[7.7,"^"]],"75PFC":[[3.1,""],[2.6,""],[2.4,"*"],[2.2,"*"],[2.0,"*"],[1.9,"*"],[1.8,"*"]],"100PFC":[[3.9,""],[3.4,"*"],[3.0,"*"],[2.8,"*"],[2.6,"*"],[2.5,"*"],[2.3,"*"]],"125PFC":[[5.1,"*"],[4.4,"*"],[4.0,"*"],[3.7,"*"],[3.4,"*"],[3.2,"*"],[3.1,"*"]],"150PFC":[null,[5.7,"*"],[5.2,"*"],[4.8,"*"],[4.4,"*"],[4.2,"*"],[4.0,"+"]],"180PFC":[null,[6.4,"*"],[5.7,"*"],[5.3,"*"],[4.9,"*"],[4.7,"+"],[4.4,"+"]],"200PFC":[null,[6.7,"*"],[6.1,"*"],[5.6,"*"],[5.2,"+"],[4.9,"+"],[4.7,"+"]],"230PFC":[null,[7.0,"*"],[6.3,"*"],[5.8,"*"],[5.4,"+"],[5.1,"+"],[4.9,"+"]],"250PFC":[null,null,null,[7.5,"+"],[7.0,"+"],[6.6,"^"],[6.3,"^"]],"300PFC":[null,null,null,[8.0,"+"],[7.4,"+"],[7.0,"^"],[6.7,"^"]]}};
WH.gl8={N12:{'140x65':[3160,3000,2830,2640,2450,2300,2180,2070,1980],'180x65':[3990,3740,3560,3410,3290,3090,2920,2780,2660],'240x65':[4690,4410,4190,4020,3880,3760,3590,3420,3260],'280x65':[5440,5110,4860,4660,4500,4360,4170,3970,3790]},
  N3:{'140x65':[2800,2470,2240,2060,1910,1800,1700,1620,1550],'180x65':[3590,3310,3000,2760,2570,2410,2280,2170,2070],'240x65':[4230,3970,3680,3390,3150,2960,2800,2660,2550],'280x65':[4900,4600,4280,3930,3660,3440,3250,3100,2960]},
  N4:{'140x65':[2260,2000,1810,1660,1550,1450,1370,1310,1250],'180x65':[3040,2680,2420,2230,2070,1950,1840,1750,1670],'240x65':[3730,3290,2980,2740,2550,2390,2260,2150,2060],'280x65':[4330,3820,3460,3180,2960,2780,2630,2500,2390]}};

const DURAGAL={"N3_lo":{"150x50x3.0":{"t":"RHS","kg":8.96,"s":[5.94,5.64,5.37,5.16,4.99,4.84,7.4,6.97,6.65,6.39,6.17,5.82],"D":[3.49,3.96,4.39,4.79,5.18,5.56,8.04,9.16,10.2,11.2,12.2,12.9],"U":[5.35,6.84,8.19,9.48,10.7,11.9,13.3,16.9,20.3,23.5,26.5,28.6]},"150x50x2.5":{"t":"RHS","kg":7.53,"s":[5.72,5.45,5.19,4.98,4.81,4.66,7.17,6.74,6.42,6.16,5.72,5.35],"D":[3.36,3.82,4.23,4.63,5.0,5.37,7.75,8.82,9.84,10.8,11.4,11.9],"U":[5.18,6.64,7.94,9.17,10.4,11.5,13.0,16.4,19.6,22.7,24.6,26.4]},"150x50x2.0":{"t":"RHS","kg":6.07,"s":[5.44,5.18,4.96,4.75,4.59,4.43,6.85,6.45,6.05,5.51,5.1,4.77],"D":[3.22,3.66,4.06,4.44,4.8,5.13,7.4,8.44,9.32,9.86,10.4,10.8],"U":[4.96,6.34,7.62,8.79,9.91,10.9,12.5,15.8,18.6,20.4,22.0,23.6]},"125x75x3.0":{"t":"RHS","kg":8.96,"s":[5.62,5.35,5.1,4.9,4.73,4.59,7.03,6.62,6.31,6.06,5.86,5.53],"D":[3.38,3.83,4.23,4.62,4.99,5.35,7.77,8.83,9.83,10.8,11.7,12.3],"U":[5.06,6.49,7.78,9.0,10.2,11.3,12.7,16.1,19.3,22.3,25.2,27.2]},"125x75x2.5":{"t":"RHS","kg":7.53,"s":[5.41,5.15,4.93,4.73,4.56,4.4,6.8,6.4,6.06,5.53,5.11,4.78],"D":[3.25,3.69,4.09,4.46,4.82,5.14,7.49,8.51,9.44,9.97,10.5,10.9],"U":[4.9,6.28,7.54,8.71,9.83,10.9,12.3,15.6,18.6,20.4,22.0,23.6]},"125x75x2.0":{"t":"RHS","kg":6.07,"s":[5.14,4.9,4.71,4.51,4.31,4.03,6.48,5.73,5.12,4.66,4.31,4.03],"D":[3.11,3.53,3.93,4.28,4.59,4.79,7.15,7.8,8.3,8.75,9.18,9.58],"U":[4.69,6.0,7.23,8.34,9.31,9.97,11.8,14.0,15.7,17.2,18.6,19.9]},"100x50x3.0":{"t":"RHS","kg":6.6,"s":[4.53,4.32,4.09,3.87,3.69,3.54,5.71,5.44,5.18,4.84,4.47,4.18],"D":[2.92,3.29,3.6,3.87,4.13,4.38,6.66,7.58,8.4,9.01,9.45,9.86],"U":[4.12,5.28,6.27,7.14,7.96,8.74,10.4,13.3,15.9,17.9,19.3,20.7]},"100x50x2.5":{"t":"RHS","kg":5.56,"s":[4.35,4.16,3.9,3.69,3.52,3.37,5.5,5.23,4.89,4.46,4.12,3.85],"D":[2.83,3.19,3.47,3.73,3.98,4.22,6.44,7.33,8.02,8.46,8.87,9.25],"U":[3.98,5.1,6.0,6.83,7.6,8.34,10.0,12.8,15.0,16.5,17.8,19.1]},"100x50x2.0":{"t":"RHS","kg":4.5,"s":[4.14,3.94,3.68,3.47,3.31,3.17,5.23,4.9,4.37,3.99,3.69,3.45],"D":[2.73,3.06,3.33,3.57,3.8,4.02,6.19,6.96,7.4,7.8,8.17,8.52],"U":[3.8,4.84,5.67,6.44,7.16,7.86,9.61,12.0,13.5,14.8,16.0,17.1]},"90x90x2.5":{"t":"SHS","kg":6.74,"s":[4.55,4.34,4.11,3.89,3.71,3.56,5.74,5.44,4.85,4.42,4.09,3.82],"D":[2.93,3.3,3.62,3.89,4.15,4.4,6.68,7.59,8.05,8.48,8.88,9.26],"U":[4.14,5.31,6.31,7.18,8.01,8.79,10.4,13.3,14.9,16.3,17.7,18.9]},"90x90x2.0":{"t":"SHS","kg":5.45,"s":[4.32,4.13,3.87,3.66,3.46,3.24,5.32,4.6,4.1,3.74,3.46,3.24],"D":[2.82,3.17,3.45,3.71,3.94,4.1,6.31,6.76,7.16,7.53,7.88,8.2],"U":[3.96,5.06,5.96,6.77,7.49,8.01,9.74,11.3,12.6,13.9,15.0,16.0]},"100x100x3.0":{"t":"SHS","kg":8.96,"s":[5.16,4.92,4.72,4.53,4.33,4.16,6.49,6.12,5.83,5.5,5.09,4.76],"D":[3.21,3.63,4.01,4.37,4.68,4.97,7.39,8.37,9.29,10.0,10.5,11.0],"U":[4.65,5.97,7.19,8.32,9.31,10.2,11.7,14.8,17.8,20.2,21.9,23.4]},"100x100x2.5":{"t":"SHS","kg":7.53,"s":[4.96,4.73,4.55,4.33,4.13,3.96,6.25,5.89,5.26,4.79,4.43,4.14],"D":[3.1,3.5,3.88,4.2,4.49,4.76,7.1,8.05,8.55,9.01,9.44,9.84],"U":[4.5,5.77,6.97,7.97,8.89,9.77,11.3,14.4,16.1,17.7,19.1,20.4]},"100x100x2.0":{"t":"SHS","kg":6.07,"s":[4.72,4.5,4.3,4.06,3.76,3.51,5.78,4.99,4.46,4.06,3.76,3.51],"D":[2.97,3.35,3.7,3.99,4.17,4.35,6.67,7.14,7.58,7.97,8.35,8.69],"U":[4.3,5.51,6.61,7.51,8.12,8.68,10.6,12.2,13.7,15.0,16.2,17.4]}},"N3_hi":{"150x50x3.0":{"t":"RHS","kg":8.96,"s":[5.94,5.64,5.37,5.16,4.99,4.84,7.4,6.97,6.65,6.39,6.17,5.98],"D":[3.49,3.96,4.39,4.79,5.18,5.56,8.04,9.16,10.2,11.2,12.2,13.2],"U":[3.35,4.3,5.17,6.0,6.79,7.55,8.34,10.6,12.8,14.8,16.8,18.7]},"150x50x2.5":{"t":"RHS","kg":7.53,"s":[5.72,5.45,5.19,4.98,4.81,4.66,7.17,6.74,6.42,6.16,5.95,5.77],"D":[3.36,3.82,4.23,4.63,5.0,5.37,7.75,8.82,9.84,10.8,11.7,12.6],"U":[3.25,4.19,5.02,5.81,6.57,7.3,8.15,10.4,12.4,14.4,16.3,18.1]},"150x50x2.0":{"t":"RHS","kg":6.07,"s":[5.44,5.18,4.96,4.75,4.59,4.43,6.85,6.45,6.13,5.88,5.68,5.5],"D":[3.22,3.66,4.06,4.44,4.8,5.13,7.4,8.44,9.41,10.3,11.2,12.1],"U":[3.13,4.01,4.83,5.58,6.3,6.96,7.87,9.99,11.9,13.8,15.6,17.3]},"125x75x3.0":{"t":"RHS","kg":8.96,"s":[5.62,5.35,5.1,4.9,4.73,4.59,7.03,6.62,6.31,6.06,5.86,5.68],"D":[3.38,3.83,4.23,4.62,4.99,5.35,7.77,8.83,9.83,10.8,11.7,12.6],"U":[3.17,4.08,4.91,5.69,6.45,7.17,7.92,10.1,12.2,14.1,16.0,17.7]},"125x75x2.5":{"t":"RHS","kg":7.53,"s":[5.41,5.15,4.93,4.73,4.56,4.4,6.8,6.4,6.09,5.85,5.65,5.48],"D":[3.25,3.69,4.09,4.46,4.82,5.14,7.49,8.51,9.48,10.4,11.3,12.1],"U":[3.08,3.96,4.77,5.52,6.24,6.89,7.74,9.84,11.8,13.7,15.4,17.2]},"125x75x2.0":{"t":"RHS","kg":6.07,"s":[5.14,4.9,4.71,4.51,4.31,4.13,6.48,6.12,5.82,5.59,5.39,5.06],"D":[3.11,3.53,3.93,4.28,4.59,4.87,7.15,8.15,9.07,9.95,10.8,11.3],"U":[2.96,3.79,4.58,5.3,5.91,6.5,7.44,9.48,11.3,13.1,14.8,15.9]},"100x50x3.0":{"t":"RHS","kg":6.6,"s":[4.53,4.32,4.09,3.87,3.69,3.54,5.71,5.44,5.18,4.97,4.8,4.65],"D":[2.92,3.29,3.6,3.87,4.13,4.38,6.66,7.58,8.4,9.19,9.94,10.7],"U":[2.59,3.34,3.97,4.53,5.06,5.56,6.54,8.4,10.1,11.6,13.1,14.6]},"100x50x2.5":{"t":"RHS","kg":5.56,"s":[4.35,4.16,3.9,3.69,3.52,3.37,5.5,5.23,5.0,4.8,4.63,4.48],"D":[2.83,3.19,3.47,3.73,3.98,4.22,6.44,7.33,8.15,8.9,9.62,10.3],"U":[2.51,3.23,3.81,4.34,4.83,5.31,6.34,8.12,9.77,11.3,12.7,14.1]},"100x50x2.0":{"t":"RHS","kg":4.5,"s":[4.14,3.94,3.68,3.47,3.31,3.17,5.23,4.98,4.78,4.58,4.39,4.21],"D":[2.73,3.06,3.33,3.57,3.8,4.02,6.19,7.04,7.84,8.56,9.22,9.8],"U":[2.4,3.07,3.6,4.09,4.56,5.0,6.08,7.77,9.37,10.8,12.1,13.3]},"90x90x2.5":{"t":"SHS","kg":6.74,"s":[4.55,4.34,4.11,3.89,3.71,3.56,5.74,5.46,5.2,4.99,4.82,4.67],"D":[2.93,3.3,3.62,3.89,4.15,4.4,6.68,7.61,8.44,9.22,9.98,10.7],"U":[2.6,3.35,3.99,4.55,5.08,5.59,6.56,8.43,10.1,11.7,13.2,14.7]},"90x90x2.0":{"t":"SHS","kg":5.45,"s":[4.32,4.13,3.87,3.66,3.49,3.34,5.46,5.2,4.97,4.7,4.34,4.06],"D":[2.82,3.17,3.45,3.71,3.96,4.19,6.41,7.29,8.11,8.76,9.19,9.59],"U":[2.5,3.21,3.78,4.3,4.8,5.27,6.3,8.07,9.71,11.0,11.9,12.8]},"100x100x3.0":{"t":"SHS","kg":8.96,"s":[5.16,4.92,4.72,4.53,4.33,4.16,6.49,6.12,5.83,5.6,5.41,5.25],"D":[3.21,3.63,4.01,4.37,4.68,4.97,7.39,8.37,9.29,10.2,11.0,11.8],"U":[2.91,3.76,4.54,5.26,5.9,6.5,7.31,9.34,11.2,13.0,14.7,16.4]},"100x100x2.5":{"t":"SHS","kg":7.53,"s":[4.96,4.73,4.55,4.33,4.13,3.96,6.25,5.91,5.63,5.41,5.22,5.06],"D":[3.1,3.5,3.88,4.2,4.49,4.76,7.1,8.07,8.96,9.82,10.6,11.4],"U":[2.82,3.64,4.41,5.05,5.64,6.21,7.11,9.09,10.9,12.6,14.3,15.9]},"100x100x2.0":{"t":"SHS","kg":6.07,"s":[4.72,4.5,4.3,4.07,3.88,3.72,5.95,5.66,5.38,5.1,4.71,4.4],"D":[2.97,3.35,3.7,3.99,4.26,4.52,6.78,7.74,8.59,9.32,9.78,10.2],"U":[2.71,3.48,4.19,4.77,5.32,5.85,6.84,8.76,10.5,12.0,12.9,13.9]}},"N4_lo":{"150x50x3.0":{"t":"RHS","kg":8.96,"s":[5.7,5.28,4.97,4.74,4.55,4.4,7.06,6.53,5.89,5.37,4.97,4.64],"D":[3.41,3.79,4.16,4.51,4.85,5.18,7.79,8.74,9.35,9.86,10.3,10.8],"U":[8.15,10.1,11.9,13.7,15.4,17.0,20.2,25.0,28.3,31.0,33.6,35.9]},"150x50x2.5":{"t":"RHS","kg":7.53,"s":[5.46,5.05,4.76,4.54,4.36,4.22,6.75,6.06,5.41,4.93,4.56,4.27],"D":[3.27,3.64,4.0,4.34,4.67,4.98,7.45,8.2,8.72,9.19,9.64,10.1],"U":[7.82,9.71,11.5,13.2,14.8,16.3,19.4,23.3,26.1,28.6,30.9,33.0]},"150x50x2.0":{"t":"RHS","kg":6.07,"s":[5.17,4.79,4.52,4.31,4.07,3.81,6.25,5.4,4.82,4.4,4.07,3.81],"D":[3.12,3.48,3.82,4.15,4.41,4.6,6.99,7.51,7.98,8.41,8.82,9.19],"U":[7.44,9.23,10.9,12.5,13.8,14.8,18.0,20.8,23.3,25.5,27.6,29.5]},"125x75x3.0":{"t":"RHS","kg":8.96,"s":[5.42,5.01,4.72,4.5,4.32,4.17,6.7,6.2,5.6,5.11,4.72,4.42],"D":[3.3,3.67,4.02,4.35,4.67,4.99,7.54,8.44,9.03,9.51,9.96,10.4],"U":[7.74,9.6,11.3,13.0,14.6,16.1,19.1,23.8,26.9,29.5,31.9,34.2]},"125x75x2.5":{"t":"RHS","kg":7.53,"s":[5.18,4.8,4.52,4.31,4.08,3.81,6.26,5.41,4.83,4.41,4.08,3.81],"D":[3.17,3.53,3.87,4.19,4.45,4.64,7.11,7.61,8.07,8.5,8.9,9.27],"U":[7.43,9.22,10.9,12.5,13.8,14.8,18.0,20.8,23.3,25.5,27.6,29.5]},"125x75x2.0":{"t":"RHS","kg":6.07,"s":[4.9,4.55,4.08,3.72,3.44,3.22,5.28,4.57,4.08,3.72,3.44,3.22],"D":[3.03,3.37,3.58,3.77,3.94,4.1,6.33,6.77,7.16,7.53,7.87,8.19],"U":[7.06,8.76,9.85,10.8,11.7,12.5,15.2,17.6,19.7,21.6,23.3,25.0]},"100x50x3.0":{"t":"RHS","kg":6.6,"s":[4.38,4.06,3.83,3.65,3.48,3.32,5.42,4.74,4.23,3.86,3.57,3.34],"D":[2.87,3.17,3.46,3.73,3.97,4.19,6.45,6.95,7.36,7.73,8.09,8.42],"U":[6.3,7.81,9.23,10.6,11.8,12.9,15.6,18.2,20.4,22.4,24.2,25.9]},"100x50x2.5":{"t":"RHS","kg":5.56,"s":[4.2,3.89,3.68,3.48,3.29,3.08,5.05,4.36,3.9,3.56,3.29,3.08],"D":[2.78,3.07,3.35,3.6,3.81,3.97,6.13,6.56,6.94,7.29,7.62,7.93],"U":[6.06,7.51,8.88,10.1,11.2,11.9,14.6,16.8,18.8,20.7,22.3,23.9]},"100x50x2.0":{"t":"RHS","kg":4.5,"s":[3.99,3.7,3.46,3.18,2.95,2.76,4.52,3.91,3.49,3.18,2.95,2.76],"D":[2.68,2.96,3.21,3.39,3.53,3.67,5.71,6.1,6.45,6.77,7.07,7.35],"U":[5.77,7.16,8.37,9.26,10.0,10.7,13.1,15.1,16.9,18.5,20.0,21.4]},"90x90x2.5":{"t":"SHS","kg":6.74,"s":[4.4,4.08,3.85,3.53,3.26,3.05,5.01,4.33,3.87,3.53,3.26,3.05],"D":[2.88,3.18,3.47,3.66,3.82,3.97,6.18,6.59,6.97,7.31,7.63,7.93],"U":[6.33,7.85,9.28,10.2,11.1,11.8,14.4,16.7,18.7,20.5,22.1,23.7]},"90x90x2.0":{"t":"SHS","kg":5.45,"s":[4.17,3.67,3.27,2.99,2.76,2.58,4.24,3.67,3.27,2.99,2.76,2.58],"D":[2.77,2.97,3.13,3.28,3.42,3.55,5.58,5.94,6.26,6.56,6.83,7.09],"U":[6.02,7.07,7.92,8.68,9.38,10.0,12.2,14.1,15.8,17.4,18.8,20.1]},"100x100x3.0":{"t":"SHS","kg":8.96,"s":[5.01,4.63,4.36,4.16,3.99,3.79,6.19,5.39,4.81,4.39,4.06,3.79],"D":[3.16,3.49,3.81,4.12,4.42,4.65,7.17,7.69,8.14,8.55,8.94,9.31],"U":[7.15,8.87,10.5,12.0,13.5,14.7,17.7,20.7,23.1,25.4,27.4,29.3]},"100x100x2.5":{"t":"SHS","kg":7.53,"s":[4.79,4.43,4.18,3.82,3.54,3.31,5.43,4.69,4.19,3.82,3.54,3.31],"D":[3.04,3.36,3.67,3.87,4.04,4.2,6.53,6.96,7.36,7.73,8.07,8.4],"U":[6.87,8.52,10.1,11.1,12.0,12.8,15.6,18.0,20.2,22.1,23.9,25.6]},"100x100x2.0":{"t":"SHS","kg":6.07,"s":[4.53,3.98,3.55,3.24,3.0,2.8,4.6,3.98,3.55,3.24,3.0,2.8],"D":[2.91,3.12,3.29,3.45,3.6,3.74,5.86,6.24,6.59,6.91,7.21,7.49],"U":[6.53,7.67,8.58,9.41,10.2,10.9,13.3,15.3,17.2,18.8,20.3,21.8]}},"N4_hi":{"150x50x3.0":{"t":"RHS","kg":8.96,"s":[5.94,5.64,5.37,5.16,4.99,4.84,7.4,6.97,6.65,6.39,6.14,5.74],"D":[3.49,3.96,4.39,4.79,5.18,5.56,8.04,9.16,10.2,11.2,12.1,12.7],"U":[5.5,7.03,8.42,9.74,11.0,12.2,13.7,17.4,20.8,24.1,27.1,29.0]},"150x50x2.5":{"t":"RHS","kg":7.53,"s":[5.72,5.45,5.19,4.98,4.81,4.66,7.17,6.74,6.42,6.1,5.64,5.28],"D":[3.36,3.82,4.23,4.63,5.0,5.37,7.75,8.82,9.84,10.7,11.3,11.8],"U":[5.33,6.82,8.16,9.42,10.6,11.8,13.4,16.9,20.2,23.1,25.0,26.7]},"150x50x2.0":{"t":"RHS","kg":6.07,"s":[5.44,5.18,4.96,4.75,4.59,4.43,6.85,6.45,5.97,5.44,5.03,4.7],"D":[3.22,3.66,4.06,4.44,4.8,5.13,7.4,8.44,9.23,9.76,10.3,10.7],"U":[5.1,6.52,7.82,9.03,10.2,11.2,12.8,16.2,18.8,20.7,22.3,23.9]},"125x75x3.0":{"t":"RHS","kg":8.96,"s":[5.62,5.35,5.1,4.9,4.73,4.59,7.03,6.62,6.31,6.06,5.84,5.46],"D":[3.38,3.83,4.23,4.62,4.99,5.35,7.77,8.83,9.83,10.8,11.7,12.2],"U":[5.2,6.67,7.99,9.25,10.5,11.6,13.0,16.5,19.8,22.9,25.8,27.6]},"125x75x2.5":{"t":"RHS","kg":7.53,"s":[5.41,5.15,4.93,4.73,4.56,4.4,6.8,6.4,5.98,5.45,5.04,4.71],"D":[3.25,3.69,4.09,4.46,4.82,5.14,7.49,8.51,9.35,9.88,10.4,10.8],"U":[5.04,6.45,7.74,8.95,10.1,11.1,12.7,16.0,18.8,20.6,22.3,23.9]},"125x75x2.0":{"t":"RHS","kg":6.07,"s":[5.14,4.9,4.71,4.51,4.26,3.98,6.48,5.65,5.05,4.6,4.26,3.98],"D":[3.11,3.53,3.93,4.28,4.55,4.74,7.15,7.73,8.22,8.67,9.09,9.49],"U":[4.82,6.16,7.43,8.57,9.44,10.1,12.1,14.2,15.9,17.5,18.9,20.2]},"100x50x3.0":{"t":"RHS","kg":6.6,"s":[4.53,4.32,4.09,3.87,3.69,3.54,5.71,5.44,5.18,4.77,4.41,4.13],"D":[2.92,3.29,3.6,3.87,4.13,4.38,6.66,7.58,8.4,8.93,9.36,9.77],"U":[4.23,5.43,6.44,7.34,8.18,8.98,10.7,13.7,16.3,18.1,19.6,20.9]},"100x50x2.5":{"t":"RHS","kg":5.56,"s":[4.35,4.16,3.9,3.69,3.52,3.37,5.5,5.23,4.82,4.4,4.07,3.8],"D":[2.83,3.19,3.47,3.73,3.98,4.22,6.44,7.33,7.95,8.38,8.78,9.16],"U":[4.09,5.24,6.17,7.01,7.81,8.57,10.3,13.2,15.2,16.7,18.1,19.3]},"100x50x2.0":{"t":"RHS","kg":4.5,"s":[4.14,3.94,3.68,3.47,3.31,3.17,5.23,4.83,4.31,3.93,3.64,3.4],"D":[2.73,3.06,3.33,3.57,3.8,4.02,6.19,6.91,7.34,7.73,8.1,8.44],"U":[3.91,4.98,5.82,6.61,7.36,8.07,9.87,12.2,13.7,15.0,16.2,17.3]},"90x90x2.5":{"t":"SHS","kg":6.74,"s":[4.55,4.34,4.11,3.89,3.71,3.56,5.74,5.36,4.79,4.36,4.04,3.77],"D":[2.93,3.3,3.62,3.89,4.15,4.4,6.68,7.52,7.98,8.4,8.8,9.17],"U":[4.25,5.45,6.48,7.38,8.22,9.03,10.7,13.5,15.1,16.5,17.9,19.1]},"90x90x2.0":{"t":"SHS","kg":5.45,"s":[4.32,4.13,3.87,3.66,3.42,3.19,5.25,4.54,4.05,3.69,3.42,3.19],"D":[2.82,3.17,3.45,3.71,3.9,4.06,6.26,6.7,7.1,7.47,7.81,8.13],"U":[4.06,5.2,6.12,6.96,7.59,8.12,9.87,11.4,12.8,14.0,15.2,16.2]},"100x100x3.0":{"t":"SHS","kg":8.96,"s":[5.16,4.92,4.72,4.53,4.33,4.16,6.49,6.12,5.83,5.43,5.02,4.69],"D":[3.21,3.63,4.01,4.37,4.68,4.97,7.39,8.37,9.29,9.94,10.4,10.9],"U":[4.78,6.14,7.39,8.55,9.57,10.5,12.0,15.3,18.3,20.5,22.2,23.7]},"100x100x2.5":{"t":"SHS","kg":7.53,"s":[4.96,4.73,4.55,4.33,4.13,3.96,6.25,5.81,5.19,4.73,4.37,4.09],"D":[3.1,3.5,3.88,4.2,4.49,4.76,7.1,7.98,8.47,8.92,9.35,9.75],"U":[4.62,5.93,7.16,8.19,9.13,10.0,11.6,14.6,16.3,17.9,19.4,20.7]},"100x100x2.0":{"t":"SHS","kg":6.07,"s":[4.72,4.5,4.3,4.01,3.71,3.47,5.7,4.92,4.4,4.01,3.71,3.47],"D":[2.97,3.35,3.7,3.95,4.14,4.31,6.62,7.08,7.51,7.9,8.27,8.61],"U":[4.42,5.66,6.79,7.61,8.23,8.8,10.7,12.4,13.9,15.2,16.5,17.6]}}};

/* ================= PERGOLA PLANNER =================
   A rectangular pergola: posts, beams, rafters, battens and roofing, sized from published span tables, with a priced materials list.
   x runs along the house / the long side (W); y runs out from the house (D). Heights are to the underside of the beams. mm throughout. */
const PG={jobs:{},cur:null,isEx:true,view:'frame',dirty:new Set()};
const PG_WIND=['N1','N2','N3','N4'];
function pgCfgDefault(){ return {w:6000,d:4000,h:2400,roof:'skillion',pitch:5,attach:'free',frame:'timber',timber:'pine',wind:'N2',roofing:'metal',openSides:'three',
  rot:false,eave:300,backOh:300,side:300,hip:1000,rafterSize:'140x45',rafterSp:900,beamSize:'190x45',ridgeSize:'185x42',steelBeam:'150x50x2.0',steelPost:'90x90x2.0',postSize:90,
  lineLead:'rafter',lines:0,postLead:'beam',postN:0,truss:600,riserH:300,inGround:0,postStock:'auto',bags:2,kerf:5,waste:5,buy:'set',prices:{}}; }
function pgNewJob(name){ const c=pgCfgDefault(); c.prices=Object.assign({},store.get('pergPrices',{})); return {id:pid(),kind:'pergola',name:name||'New pergola',addr:'',updated:Date.now(),cfg:c}; }
function pgExample(){ const j=pgNewJob('Example pergola'); j.id='example'; return j; }
function pgNewBest(j){ pgBest(j.cfg); return j; }
const gc=()=>PG.cur.cfg;
const pgPitched=c=>c.roof==='gable'||c.roof==='dutch';
const pgTQw=c=>c.wind==='N4'?'H':'L';
const pgWHw=c=>c.wind==='N4'?'N4':c.wind==='N3'?'N3':'N12';
const pgDGk=c=>(c.wind==='N4'?'N4':'N3')+'_'+(+c.pitch>20?'hi':'lo');
const pgR=c=>ROOFS[c.roofing]||ROOFS.metal;
const pgSz=s=>{ const m=String(s).match(/^(2\/)?(\d+)x(\d+)/); return m?{n:m[1]?2:1,d:+m[2],w:+m[3]}:{n:1,d:140,w:45}; };
const pgTxt=s=>String(s).replace(/x/g,' × ');

/* ---- size lists ---- */
function pgRafterSizes(c){ if(pgPitched(c)) return Object.keys(WH.rafter[pgWHw(c)]); return Object.keys(TQ[c.frame==='steel'?'pine':c.timber].rafter[pgTQw(c)]); }
const pgUB=s=>/(UB|PFC|TFB)/.test(String(s)), pgGL=s=>/x65$/.test(String(s));
function pgSteelBeams(c){ return [...Object.keys(DURAGAL[pgDGk(c)]),...(c.wind==='N4'?[]:Object.keys(SSIH.rows))]; }
function pgBeamSizes(c){ if(c.frame==='steel') return pgSteelBeams(c); const gl=Object.keys(WH.gl8[pgWHw(c)]); if(pgPitched(c)) return [...Object.keys(WH.verandah[pgWHw(c)]),...gl]; return [...Object.keys(TQ[c.timber].beam[pgTQw(c)]),...gl]; }
function pgRidgeSizes(c){ if(c.frame==='steel') return pgSteelBeams(c); return Object.keys(WH.ridge[pgWHw(c)]); }
function pgSpOpts(c){ return pgPitched(c)?[600,760,900]:[600,900]; }
function pgPostSizes(c){ if(c.frame==='steel') return PG_STEEL_POSTS; return Object.keys(TQ[c.timber].post); }
function pgFix(c){
  const fix=(k,list,pref)=>{ if(!list.includes(String(c[k]))) c[k]=list.find(pref)||list[Math.floor(list.length/2)]; };
  if(!pgSpOpts(c).includes(+c.rafterSp)) c.rafterSp=pgSpOpts(c).includes(900)?900:600;
  fix('rafterSize',pgRafterSizes(c),v=>pgSz(v).d>=138&&pgSz(v).w>=42);
  if(c.frame==='steel'){ fix('steelBeam',pgBeamSizes(c),v=>/^150x50/.test(v)); fix('ridgeSize',pgRidgeSizes(c),v=>v==='150x50x2.0'); fix('steelPost',PG_STEEL_POSTS,v=>v==='90x90x2.0'); }
  else { fix('beamSize',pgBeamSizes(c),v=>pgSz(v).d>=185); if(pgPitched(c)) fix('ridgeSize',pgRidgeSizes(c),v=>pgSz(v).d>=185); if(!pgPostSizes(c).includes(String(c.postSize))) c.postSize=+pgPostSizes(c)[pgPostSizes(c).length-1]; }
  if(pgPitched(c)&&c.attach!=='free') c.attach='free';
}

/* ---- table look-ups: each returns {span, col, cont} or null ---- */
function pgColIdx(cols,v){ const i=cols.findIndex(x=>x>=v-0.5); return i; }
function pgRafterAllow(c,size,cont){
  if(pgPitched(c)){ const row=WH.rafter[pgWHw(c)][size]; const i=WH.sp.indexOf(+c.rafterSp); return row&&i>=0?{span:row[i],cont:false,src:'WH'}:null; }
  const row=TQ[c.frame==='steel'?'pine':c.timber].rafter[pgTQw(c)][size]; if(!row) return null; const i=+c.rafterSp===600?0:1;
  if(cont&&row[i+2]) return {span:row[i+2],cont:true,src:'TQ'}; return row[i]?{span:row[i],cont:false,src:'TQ'}:null;
}
function pgBeamAllow(c,size,rlw,cont,kind){
  if(c.frame==='steel'&&pgUB(size)){ const row=SSIH.rows[size]; if(!row||c.wind==='N4') return null; let i=pgColIdx(SSIH.lw,rlw); if(i<0) return null; while(i<row.length&&!row[i]) i++; if(i>=row.length) return null;
    return {span:row[i][0]*1000,cont:false,col:SSIH.lw[i],hold:row[i][1],src:'UB'}; }
  if(c.frame==='steel'){ const T=DURAGAL[pgDGk(c)][size]; if(!T) return null; const i=pgColIdx([900,1200,1500,1800,2100,2400],rlw); if(i<0) return null;
    const j=cont?6+i:i; return {span:T.s[j]*1000,cont,col:[900,1200,1500,1800,2100,2400][i],D:T.D[j],U:T.U[j],src:'DG'}; }
  if(pgGL(size)){ const row=WH.gl8[pgWHw(c)][size]; const i=pgColIdx(WH.vrlw,rlw); return row&&i>=0?{span:row[i],cont:false,col:WH.vrlw[i],src:'GL'}:null; }
  if(kind==='ridge'){ const row=WH.ridge[pgWHw(c)][size]; const i=pgColIdx(WH.rrlw,rlw); return row&&i>=0?{span:row[i],cont:false,col:WH.rrlw[i],src:'WH'}:null; }
  if(pgPitched(c)){ const row=WH.verandah[pgWHw(c)][size]; const i=pgColIdx(WH.vrlw,rlw); return row&&i>=0?{span:row[i],cont:false,col:WH.vrlw[i],src:'WH'}:null; }
  const T=TQ[c.timber].beam, row=T[pgTQw(c)][size]; const i=pgColIdx(T.rlw,rlw); if(!row||i<0) return null;
  if(cont&&row[1][i]) return {span:row[1][i],cont:true,col:T.rlw[i],src:'TQ'}; return row[0][i]?{span:row[0][i],cont:false,col:T.rlw[i],src:'TQ'}:null;
}
function pgPanelAllow(c,overhang){
  const R=pgR(c); if(!R.panel) return null; const row=pgPitched(c)?'one':c.attach==='free'?null:c.openSides; if(!row) return {none:true};
  const v=COOLDEK[row][R.th][PG_WIND.indexOf(c.wind)]; const span=Array.isArray(v)?(overhang?v[1]:v[0]):v; return {span,row};
}
/* supports for roof sheets along one slope of length Ls: equal-proportion end and internal spans within the maker's limits */
function pgBattens(R,Ls){
  const run=Math.max(0,Ls-100);  // first and last batten 50 in from the sheet ends
  for(let k=1;k<60;k++){
    if(k===1){ if(run<=(R.single||R.end)+0.5) return {n:2,end:run,internal:0,pos:[50,Ls-50]}; continue; }
    const cap=2*R.end+(k-2)*R.internal; if(run>cap+0.5) continue;
    const sc=run/cap, e=R.end*sc, it=R.internal*sc, pos=[50]; let p=50; for(let i=0;i<k;i++){ p+=(i===0||i===k-1)?e:it; pos.push(p); }
    return {n:k+1,end:e,internal:it,pos};
  }
  return {n:2,end:run,internal:0,pos:[50,Ls-50]};
}

/* ---- the design ---- */
function pgCalc(c,opt={}){
  pgFix(c);
  const pitched0=pgPitched(c), rot=!!c.rot&&(pitched0||c.attach==='free');
  const W=Math.max(1000,+(rot?c.d:c.w)||0), D=Math.max(1000,+(rot?c.w:c.d)||0), P=Math.max(0,Math.min(45,+c.pitch||0))*Math.PI/180, cos=Math.cos(P), tan=Math.tan(P);
  const R=pgR(c), panel=!!R.panel, pitched=pgPitched(c), dutch=c.roof==='dutch', steel=c.frame==='steel';
  const side=Math.max(0,+c.side||0), eave=Math.max(0,+c.eave||0), att=pitched?'free':c.attach, attached=att!=='free';
  const bSize=steel?c.steelBeam:c.beamSize, B=pgSz(bSize), Rf=pgSz(c.rafterSize);
  const warn=[], flags=[];
  // beam lines across y
  let lines=[], rafterSpanH, nL, rCheck=null, panelCheck=null;
  if(!pitched){
    const y0=attached?0:Math.max(0,+c.backOh||0), y1=D-eave, run=y1-y0;
    const rLen=D/cos, rOne=rLen<=PG_STOCK[PG_STOCK.length-1]+0.5;
    const test=n=>{ const sH=run/(n-1), s=sH/cos;
      if(panel){ const a=pgPanelAllow(c,eave>0); return {span:s,allow:a&&!a.none?a.span:null,none:a&&a.none,ok:!!a&&!a.none&&s<=a.span+0.5}; }
      const a=pgRafterAllow(c,c.rafterSize,n>=3&&rOne); return {span:s,allow:a?a.span:null,cont:a&&a.cont,ok:!!a&&s<=a.span+0.5}; };
    nL=2;
    if(c.lineLead==='lines'&&+c.lines>=2) nL=Math.min(8,Math.round(+c.lines));
    else { for(let n=2;n<=8;n++){ nL=n; if(test(n).ok) break; } }
    rCheck=test(nL); if(panel) panelCheck=rCheck;
    rafterSpanH=run/(nL-1);
    for(let i=0;i<nL;i++){ const y=y0+run*i/(nL-1);
      const rlwH=i===0?(attached?0:y0)+rafterSpanH/2:i===nL-1?eave+rafterSpanH/2:rafterSpanH;
      lines.push({y,rlw:rlwH/cos,type:i===0?(att==='free'?'posts':att):'posts',z:+c.h+(y1-y)*tan}); }
  } else {
    const half=D/2, rh=half-eave; rafterSpanH=rh; nL=3;
    const s=rh/cos;
    if(panel){ const a=pgPanelAllow(c,eave>0); panelCheck={span:s,allow:a?a.span:null,ok:!!a&&!dutch&&s<=a.span+0.5}; rCheck=panelCheck; if(dutch) warn.push('Insulated panels on a Dutch gable need cut hip panels that the Cooldek table doesn\'t cover. Use sheet roofing, or a gable.'); }
    else { const a=pgRafterAllow(c,c.rafterSize,false); rCheck={span:s,allow:a?a.span:null,cont:false,ok:!!a&&s<=a.span+0.5}; }
    lines.push({y:eave,rlw:eave+rh/2,type:'posts',z:+c.h},{y:half,rlw:rh,type:'ridge',z:+c.h+B.d+rh*tan-pgSz(c.ridgeSize).d},{y:D-eave,rlw:eave+rh/2,type:'posts',z:+c.h});
  }
  // beams: one post count for every post-supported eave/beam line, set by the line with the most roof on it
  const bLines=lines.filter(l=>l.type==='posts'), maxRLW=Math.max(...bLines.map(l=>l.rlw));
  const bRun=W-2*side, bOne=W<=PG_STOCK[PG_STOCK.length-1]+0.5||steel;
  const bTest=(n,size=bSize,rlw=maxRLW,kind)=>{ const sp=bRun/(n-1); const a=pgBeamAllow(c,size,rlw,n>=3&&bOne,kind); return {span:sp,allow:a?a.span:null,cont:a&&a.cont,col:a&&a.col,D:a&&a.D,U:a&&a.U,hold:a?a.hold:undefined,ok:!!a&&sp<=a.span+0.5}; };
  const a0=dutch?Math.max(side,Math.min(W/2-300,+c.hip||0)):0, a1=W-a0, rs=c.ridgeSize;
  const postsFor=n=>range(n).map(i=>side+bRun*i/(n-1));
  const ridgeSup=ps=>dutch?[a0,...ps.filter(x=>x>a0+1&&x<a1-1),a1]:ps;
  const rT=ps=>{ const sup=ridgeSup(ps); let sp=0; for(let i=1;i<sup.length;i++) sp=Math.max(sp,sup[i]-sup[i-1]);
    const a=pgBeamAllow(c,rs,lines[1].rlw,sup.length>=3&&(steel||(a1-a0)<=6000.5),'ridge'); return {span:sp,allow:a?a.span:null,cont:a&&a.cont,col:a&&a.col,D:a&&a.D,U:a&&a.U,ok:!!a&&sp<=a.span+0.5,sup}; };
  let np=2;
  if(c.postLead==='posts'&&+c.postN>=2) np=Math.round(+c.postN);
  else { for(let n=2;n<=30;n++){ np=n; if(bTest(n).ok&&(!pitched||rT(postsFor(n)).ok)) break; } }
  const bCheck=bTest(np);
  const posts=postsFor(np);
  // ridge beam (gable / Dutch gable): carried by a tie beam and king post at each pair of eave posts
  let ridge=null;
  if(pitched){ const chk=rT(posts); const frames=dutch?posts.filter(x=>x>a0+1&&x<a1-1):posts;
    ridge={a0,a1,len:a1-a0,check:chk,size:rs,beamLen:dutch?a1-a0:W,frames,tieLen:D-2*eave,kingLen:Math.max(0,lines[1].z-(+c.h+B.d))}; }
  // risers (top-plate / pin mount): the back beam spans between risers fixed over the house trusses
  let risers=null;
  if(att==='riser'){ const l0=lines[0]; const a=pgBeamAllow(c,bSize,l0.rlw,false); const tr=Math.max(300,+c.truss||600);
    const maxSp=a?Math.max(tr,Math.floor((a.span+0.5)/tr)*tr):tr; const n=Math.max(2,Math.ceil(bRun/maxSp-1e-6)+1);
    risers={n,sp:bRun/(n-1),maxSp,allow:a?a.span:null,pos:range(n).map(i=>side+bRun*i/(n-1))}; }
  // rafters along x
  const sp=+c.rafterSp, nr=panel?0:Math.max(2,Math.ceil((W-Rf.w)/sp)+1), rafX=range(nr).map(i=>Rf.w/2+(W-Rf.w)*i/(nr-1)), rGap=nr>1?(W-Rf.w)/(nr-1):0;
  // posts per line, heights and areas
  const postLines=lines.filter(l=>l.type==='posts');
  const pts=[]; postLines.forEach(l=>posts.forEach(x=>pts.push({x,y:l.y,z:l.z,line:l})));
  const trib=(arr,i,endOh)=>(i===0?endOh:(arr[i]-arr[i-1])/2)+(i===arr.length-1?endOh:(arr[i+1]-arr[i])/2);
  pts.forEach(p=>{ const i=posts.indexOf(p.x); p.area=trib(posts,i,side)*(pitched?D/2:p.line.rlw*cos)/1e6; });
  const maxArea=Math.max(0,...pts.map(p=>p.area)), maxZ=Math.max(0,...pts.map(p=>p.z));
  let postCheck=null;
  if(!steel){ const row=TQ[c.timber].post[String(c.postSize)]; const i=maxArea<=5?0:maxArea<=10?1:maxArea<=20?2:-1; const allow=row&&i>=0?row[i]:null; postCheck={area:maxArea,height:maxZ,allow,ok:allow!=null&&maxZ<=allow+0.5}; }
  // roof surface, sheets and battens
  const planes=pitched?2:1, Ls=pitched?(D/2)/cos:D/cos, area=W*D/cos/1e6;
  const bat=panel?null:pgBattens(R,Ls);
  // pitch and table-scope checks
  const deg=+c.pitch||0;
  if(deg<R.minPitch) warn.push(`${R.short} needs at least ${R.minPitch}° of fall. This roof is ${deg}°.`);
  if(R.panel&&!pitched&&deg>5) flags.push('Cooldek\'s "flat" verandah guidance tops out at 5°; check steeper skillions with the panel maker.');
  if(pitched&&!steel&&deg>25) warn.push('The Woodhouse rafter, ridge and verandah beam tables assume a roof pitch of 25° or less.');
  if(pitched&&steel&&deg>35) warn.push('The DuraGal tables go up to 35° roof pitch.');
  if(!pitched&&!steel&&R.kg>10) flags.push(`${R.name} weighs about ${R.kg} kg/m², a little over the 10 kg/m² that Timber Queensland's pergola tables allow.`);
  if(panel&&(pitched||steel)) flags.push('The beam tables are written for sheet roofs. Check the insulated panel weight (about 10 kg/m²) against your beam supplier\'s figures.');
  if(dutch) flags.push('Dutch gable hips, jack rafters and the gablet framing aren\'t in these span tables, so they are drawn and priced at the rafter size. Have the hip framing checked.');
  if(pitched&&!steel) flags.push('Post heights here use Timber Queensland\'s post table, which is written for skillion pergolas. Treat it as a guide on a pitched roof.');
  if(pitched) flags.push('The ridge sits on a short king post on a tie beam at each pair of posts, so there are no posts in the middle. Tie beams and king posts aren\'t in these span tables; they\'re priced at the beam and post sizes, so have them checked.');
  if(steel&&pitched) flags.push('DuraGal\'s tables are for verandah beams; the ridge is checked the same way, using the roof width it carries.');
  if(steel) flags.push('No steel post table is used, so the post size isn\'t checked. Use the connection forces or hold-down below to choose post brackets and footings with your supplier.');
  if(steel&&pgUB(bSize)) flags.push('UB / PFC beam spans are from OneSteel\'s Structural Steel in Housing (steel sheet roof, wind N3, single span).');
  if(!steel&&pgGL(bSize)) flags.push('GL8 glulam beam spans are from the Woodhouse tables (sheet roof, single span, pitch up to 25°).');
  if(panel&&!pitched&&att==='free') warn.push('Cooldek\'s patio span table covers attached patios (one to three open sides) and gable patios. A freestanding skillion with all four sides open isn\'t in it, so check the panel span with the maker.');
  // overhangs
  if(!pitched&&!panel&&rCheck&&rCheck.allow&&eave>0.25*rafterSpanH/cos+0.5) warn.push(`The rafters overhang ${r0(eave)} mm past the front beam. Timber Queensland allows 25% of the back span, ${r0(0.25*rafterSpanH/cos)} mm.`);
  if(panel&&eave>0&&rafterSpanH/cos<1.5*eave) warn.push(`Cooldek needs the panel's back span to be at least 1.5 times the overhang (${r0(1.5*eave)} mm).`);
  if(!steel&&!pitched&&side>0.25*bCheck.span+0.5) warn.push(`The beams run ${r0(side)} mm past the end posts. Timber Queensland allows 25% of the back span, ${r0(0.25*bCheck.span)} mm.`);
  if(!panel&&+c.rafterSp>900) warn.push('Battens (70 × 45) span at most 900 mm between rafters.');
  return {rot,W,D,Wr:rot?D:W,Dr:rot?W:D,P,cos,tan,deg,R,panel,pitched,dutch,steel,att,attached,side,eave,B,bSize,Rf,lines,nL,rafterSpanH,rCheck,panelCheck,bLines,maxRLW,bRun,np,posts,bCheck,ridge,risers,
    nr,rafX,rGap,pts,postCheck,planes,Ls,area,bat,warn,flags};
}

/* ---- materials ---- */
function pgMaterials(c,L){
  const items=[], kerf=Math.max(0,+c.kerf||0), mixed=c.buy==='mixed', waste=1+(+c.waste||0)/100;
  const buy=len=>{ const fit=PG_STOCK.find(v=>v>=len-0.5); return fit?{n:1,len:fit}:{n:Math.ceil(len/PG_STOCK[PG_STOCK.length-1]),len:PG_STOCK[PG_STOCK.length-1]}; };
  // pack timber cuts into stock lengths, longest first; pieces longer than stock are joined
  const pack=pcs=>{
    // try to fit short pieces into the stock lengths already bought
    const bins=[]; pcs.slice().sort((a,b)=>b-a).forEach(p=>{ const parts=p>PG_STOCK[PG_STOCK.length-1]?range(Math.ceil(p/PG_STOCK[PG_STOCK.length-1])).map(()=>p/Math.ceil(p/PG_STOCK[PG_STOCK.length-1])):[p];
      parts.forEach(q=>{ let best=-1, room=1e9; bins.forEach((b,i)=>{ const left=b.S-b.used-kerf-q; if(left>=-0.5&&left<room){room=left;best=i;} }); if(best>=0) bins[best].used+=q+kerf; else bins.push({S:buy(q).len,used:q}); }); });
    const g={}; bins.forEach(b=>{ g[b.S]=(g[b.S]||0)+1; }); return Object.entries(g).map(([S,n])=>({S:+S,n})).sort((a,b)=>b.S-a.S); };
  const tq=L.pitched?'wh42':c.timber==='hw'?'hw':'mgp10', tName=L.pitched?'F7 42 mm H3 pine (Woodhouse)':c.timber==='hw'?'F14 hardwood':'H3 treated pine (MGP10)';
  const timberLine=(k,name,size,pcs,note,q,pre)=>{ if(!pcs.length) return; const S=pgSz(size), mem=S.n, key=`${pre||tq}:${String(size).replace(/^2\//,'')}`;
    const all=[]; pcs.forEach(p=>{ for(let i=0;i<mem;i++) all.push(p); });
    if(mixed){ items.push({k,bk:key,len:1,name,qty:Math.ceil(all.reduce((a,b)=>a+b,0)/100)/10,unit:'lm',note,q}); return; }
    pack(all).forEach((g,i)=>items.push({k:k+(i?'_'+g.S:''),bk:key,len:g.S/1000,name:i?`${name} (cont.)`:name,qty:g.n,unit:`× ${(g.S/1000).toFixed(1)} m`,note,q})); };
  const steelLine=(k,name,size,lm,note,pre)=>items.push({k,bk:`${pgUB(size)&&pre==='dg'?'ub':pre}:${size}`,len:1,name,qty:Math.ceil(lm/100)/10,unit:'lm',note,q:pgUB(size)?`${size} steel beam`:`${size.replace(/x/g,' x ')} galvanised steel ${pre==='shs'?'SHS':'RHS'}`});
  // beams
  const bl=L.lines.filter(l=>l.type==='posts'||l.type==='riser').length;
  if(L.steel) steelLine('beam',`Beams ${pgTxt(L.bSize)}${pgUB(L.bSize)?' steel':' DuraGal'}`,L.bSize,bl*L.W,`${bl} beam line${bl>1?'s':''}, ${r0(L.W)} long`,'dg');
  else timberLine('beam',`Beams ${pgSz(L.bSize).n>1?'2 / ':''}${pgTxt(L.bSize.replace(/^2\//,''))}${pgGL(L.bSize)?' glulam GL8':''}`,L.bSize,range(bl).map(()=>L.W),`${bl} beam line${bl>1?'s':''}, ${r0(L.W)} long${pgSz(L.bSize).n>1?', each two members':''} · ${tName}`,`${L.bSize.replace(/^2\//,'').replace('x',' x ')} treated pine`,pgGL(L.bSize)?'gl8':L.pitched?'wh42':undefined);
  if(L.ridge){ if(L.steel) steelLine('ridge',`Ridge beam ${pgTxt(L.ridge.size)} DuraGal`,L.ridge.size,L.ridge.beamLen,`${r0(L.ridge.beamLen)} long`,'dg');
    else timberLine('ridge',`Ridge beam ${pgTxt(L.ridge.size)}`,L.ridge.size,[L.ridge.beamLen],`${r0(L.ridge.beamLen)} long · F7 42 mm`,`${L.ridge.size.replace('x',' x ')} pine`,'wh42'); }
  if(L.ridge&&L.ridge.frames.length){ const fr=L.ridge.frames, kl=L.ridge.kingLen;
    if(L.steel){ steelLine('tie',`Tie beams ${pgTxt(L.bSize)} DuraGal`,L.bSize,fr.length*L.ridge.tieLen,`${fr.length} across the pergola, one at each pair of posts`,'dg'); if(kl>0) steelLine('king',`King posts ${pgTxt(c.steelPost)} SHS`,c.steelPost,fr.length*kl,`${fr.length} × ${r0(kl)} from tie beam to ridge`,'shs'); }
    else { timberLine('tie',`Tie beams ${pgTxt(L.bSize)}`,L.bSize,fr.map(()=>L.ridge.tieLen),`${fr.length} across the pergola, one at each pair of posts (size to confirm)`,`${L.bSize.replace('x',' x ')} pine`,pgGL(L.bSize)?'gl8':'wh42');
      if(kl>0) items.push({k:'king',bk:`post:${c.postSize}`,len:Math.ceil(kl*fr.length/100)/10>0?1:1,name:`King posts ${c.postSize} × ${c.postSize}`,qty:Math.ceil(kl*fr.length/100)/10,unit:'lm',note:`${fr.length} × ${r0(kl)} from tie beam to ridge`,q:`${c.postSize} x ${c.postSize} post`}); } }
  // dutch gable end beams carry the hip-end jack rafters
  if(L.dutch){ const n=2, len=L.D-2*L.eave; if(L.steel) steelLine('endbeam',`End beams ${pgTxt(L.bSize)}`,L.bSize,n*len,'under the hip ends','dg'); else timberLine('endbeam',`End beams ${pgTxt(L.bSize)}`,L.bSize,[len,len],'under the hip ends (size to confirm)',`${L.bSize.replace('x',' x ')} pine`,pgGL(L.bSize)?'gl8':'wh42'); }
  // rafters
  if(!L.panel){
    const pcs=[], c2=L.cos;
    if(!L.pitched) L.rafX.forEach(()=>pcs.push(L.D/c2));
    else if(!L.dutch) L.rafX.forEach(()=>{ pcs.push(L.Ls,L.Ls); });
    else { const g=L.ridge.a0;
      L.rafX.forEach(x=>{ const pl=Math.min(x,L.W-x); const len=pl>=g?L.D/2:pl; pcs.push(len/c2,len/c2); });
      const nE=Math.max(0,Math.ceil((L.D-2*L.eave)/(+c.rafterSp))-1); range(nE).forEach(i=>{ const y=L.eave+(L.D-2*L.eave)*(i+1)/(nE+1); const pl=Math.min(y,L.D-y,g); pcs.push(pl/c2,pl/c2); }); }
    const fullN=L.pitched?L.nr*2:L.nr;
    timberLine('rafter',`Rafters ${pgTxt(c.rafterSize)}`,c.rafterSize,pcs.filter(p=>p>50),`${L.dutch?pcs.length+' common and jack':fullN} rafters at ${r0(L.rGap)} centres, ${r0(L.pitched?L.Ls:L.D/c2)} long${L.dutch?' (jacks shorter)':''}`,`${c.rafterSize.replace('x',' x ')} treated pine`,L.pitched?'wh42':(c.frame==='steel'?'mgp10':undefined));
    if(L.dutch){ const g=L.ridge.a0, hp=Math.hypot(g*Math.SQRT2,g*L.tan); timberLine('hip',`Hip rafters ${pgTxt(c.rafterSize)}`,c.rafterSize,[hp,hp,hp,hp],`4 hips, ${r0(hp)} long (size to confirm)`,`${c.rafterSize.replace('x',' x ')} pine`,'wh42'); }
    // battens
    const rows=L.bat.n*L.planes;
    let pcs2=range(rows).map(()=>L.W);
    if(L.dutch){ const lm=L.area*1e6/((L.bat.internal||L.bat.end)||900); pcs2=range(Math.ceil(lm/L.W)).map(()=>L.W); }
    timberLine('batten','Battens / purlins 70 × 45',`70x45`,pcs2,`${L.bat.n} rows per roof slope at ${r0(L.bat.end)} end${L.bat.internal?` / ${r0(L.bat.internal)} internal`:''} spacing`,'70 x 45 treated pine','mgp10');
  }
  // roofing
  const R=L.R, perPlane=Math.ceil(L.W/R.cover);
  if(R.sheets){
    // sold as whole sheets in set lengths: each run takes the shortest sheet that covers it, priced per sheet
    const longest=R.sheets[R.sheets.length-1], need=L.Ls, fit=R.sheets.find(v=>v>=need-0.5);
    const count=L.dutch?Math.ceil(L.area*1e6*waste/(R.cover*need)):perPlane*L.planes;
    if(fit) items.push({k:'roof',bk:`poly:${fit}`,len:1,name:`${R.name} ${(fit/1000).toFixed(1)} m sheets`,qty:count,unit:'sheets',note:`${count} sheets, each run ${r0(need)} long${fit-need>50?` (${r0(fit-need)} cut off each sheet)`:''}, ${R.cover} cover`,q:`suntuf corrugated polycarbonate ${(fit/1000).toFixed(1)}m`});
    else { const n=Math.ceil(need/longest); items.push({k:'roof',bk:`poly:${longest}`,len:1,name:`${R.name} ${(longest/1000).toFixed(1)} m sheets`,qty:count*n,unit:'sheets',note:`runs are ${r0(need)} long, longer than the longest stock sheet: ${n} sheets per run with an end lap, or order cut to size`,q:'suntuf corrugated polycarbonate'}); }
  } else {
    const roofLm=L.dutch?Math.ceil(L.area*1e6/R.cover*waste/100)/10:Math.ceil(perPlane*L.planes*L.Ls/100)/10;
    items.push({k:'roof',bk:R.price,len:1,name:R.name,qty:roofLm,unit:'lm',note:L.dutch?`${r1(L.area)} m² of roof, ${R.cover} cover, plus ${c.waste}% for hip cuts`:`${perPlane*L.planes} sheets × ${r0(L.Ls)} long (${R.cover} cover), cut to length`,q:R.panel?'insulated roof panel':'corrugated colorbond roofing'});
  }
  // flashings and gutters
  const gut=L.dutch?2*(L.W+L.D):L.pitched?2*L.W:L.W;
  items.push({k:'gutter',bk:'gutter',len:1,name:'Gutter',qty:Math.ceil(gut/100)/10,unit:'lm',note:L.dutch?'all four sides':L.pitched?'both eaves':'low side',q:'quad gutter'});
  const barge=L.dutch?4*(L.D/2-L.ridge.a0)/L.cos:L.pitched?4*L.Ls:2*L.Ls;
  items.push({k:'barge',bk:'barge',len:1,name:'Barge capping',qty:Math.ceil(barge/100)/10,unit:'lm',note:L.pitched?'gable edges':'both sides',q:'barge capping'});
  if(L.ridge){ const rc=L.dutch?L.ridge.len+4*Math.hypot(L.ridge.a0*Math.SQRT2,L.ridge.a0*L.tan):L.W; items.push({k:'ridgecap',bk:'ridgecap',len:1,name:L.dutch?'Ridge and hip capping':'Ridge capping',qty:Math.ceil(rc/100)/10,unit:'lm',note:L.dutch?'ridge plus 4 hips':'along the ridge',q:'ridge capping'}); }
  if(L.attached) items.push({k:'apron',bk:'apron',len:1,name:'Flashing at the house',qty:Math.ceil(L.W/100)/10,unit:'lm',note:'between the roof and the house',q:'apron flashing'});
  // posts
  const postsAll=L.pts, nPosts=postsAll.length, inG=Math.max(0,+c.inGround||0);
  if(L.steel) steelLine('post',`Posts ${pgTxt(c.steelPost)} SHS`,c.steelPost,postsAll.reduce((a,p)=>a+p.z+inG,0),`${nPosts} posts, ${r0(Math.min(...postsAll.map(p=>p.z)))}–${r0(Math.max(...postsAll.map(p=>p.z)))} high`,'shs');
  else { const pcs=postsAll.map(p=>p.z+inG);
    if(mixed) items.push({k:'post',bk:`post:${c.postSize}`,len:1,name:`Posts ${c.postSize} × ${c.postSize}`,qty:Math.ceil(pcs.reduce((a,b)=>a+b,0)/100)/10,unit:'lm',note:`${nPosts} posts`,q:`${c.postSize} x ${c.postSize} post`});
    else pack(pcs).forEach((g,i)=>items.push({k:'post'+(i?'_'+g.S:''),bk:`post:${c.postSize}`,len:g.S/1000,name:`Posts ${c.postSize} × ${c.postSize}${i?' (cont.)':''}`,qty:g.n,unit:`× ${(g.S/1000).toFixed(1)} m`,note:`${nPosts} posts cut ${r0(Math.min(...pcs))}–${r0(Math.max(...pcs))} long`,q:`${c.postSize} x ${c.postSize} post H4`})); }
  items.push({k:'anchor',bk:'anchor',len:1,name:L.steel?'Post base plates / brackets':'Post stirrups',qty:nPosts,unit:'each',note:'one per post',q:L.steel?'steel post base plate':'post anchor stirrup'});
  items.push({k:'concrete',bk:'concrete',len:1,name:'Concrete for footings',qty:nPosts*(+c.bags||0),unit:'bags',note:`${c.bags} per footing`,q:'concrete mix 20kg'});
  if(!L.panel){ const supp=L.lines.filter(l=>l.type!=='fascia').length; items.push({k:'bracket',bk:'bracket',len:1,name:'Rafter brackets (framing anchors)',qty:L.nr*(L.pitched?4:supp),unit:'each',note:'one where each rafter crosses a beam',q:'triple grip'}); }
  if(L.att==='fascia'&&!L.panel) items.push({k:'hanger',bk:'hanger',len:1,name:'Joist hangers at the fascia',qty:L.nr,unit:'each',note:'one per rafter (Timber Queensland method F2)',q:'joist hanger'});
  if(L.risers) items.push({k:'riser',bk:'riser',len:1,name:`Roof risers ${r0(+c.riserH)} high`,qty:L.risers.n,unit:'each',note:`at ${r0(L.risers.sp)} centres over the house trusses`,q:'roof riser bracket'});
  const book=(DK.book&&DK.book.prices)||{};
  items.forEach(it=>{ const p=c.prices[it.k], b=book[it.bk]; it.bookEach=b==null||b===''?null:Math.round(+b*it.len*100)/100;
    it.own=!(p===''||p==null); it.price=it.own?+p:it.bookEach; it.src=it.own?'job':(it.bookEach!=null?'book':null); it.cost=it.price==null?null:it.price*it.qty; });
  return {items,total:items.reduce((a,i)=>a+(i.cost||0),0),priced:items.filter(i=>i.cost!=null).length};
}

/* ---- inputs ---- */
function pgInputs(){
  const c=gc(), box=$('pgInputs'); box.innerHTML=''; pgFix(c);
  const grp=(title,...kids)=>{const d=document.createElement('div'); d.className='dgrp'; d.innerHTML=`<span class="lbl dgh">${title}</span>`; const r=document.createElement('div'); r.className='row'; kids.flat().filter(Boolean).forEach(k=>r.append(k)); d.append(r); return d;};
  const seg=(label,id)=>{const d=document.createElement('div'); d.className='field'; d.innerHTML=`<span class="lbl">${label}</span><div class="seg" id="${id}"></div>`; return d;};
  const F=(l,k,o)=>pgField(l,c,k,o), S=(l,k,opts)=>pgSelect(l,c,k,opts);
  const pitched=pgPitched(c), panel=!!pgR(c).panel, steel=c.frame==='steel';
  box.append(
    grp('Pergola', F('Length (along the house)','w',{min:1000}), F('Depth (out from the house)','d',{min:1000}), F(pitched?'Height to the eave beams':'Height at the low side','h'), F('Roof pitch','pitch',{unit:'°',step:0.5}), seg('Roof shape','pgRoof'), pgRotBtn(c), pitched?null:seg('Against the house?','pgAttach'), pitched||c.attach==='free'?null:S('Open sides (for panel spans)','openSides',[['three','Three'],['two','Two'],['one','One or none']])),
    grp('Roofing', seg('Material','pgRoofing'), S('Wind classification','wind',PG_WIND.map(w=>[w,w])), F(pitched?'Eave overhang':'Front overhang','eave'), !pitched&&c.attach==='free'?F('Back overhang','backOh'):null, pitched&&c.roof==='dutch'?F('Hip end length','hip',{min:300}):null, F('Beam past end posts','side')),
    grp('Frame', seg('Frame','pgFrame'), !steel&&!pitched?S('Timber','timber',[['pine','H3 treated pine (MGP10)'],['hw','Hardwood F14']]):null,
      panel?null:S('Rafter size','rafterSize',pgRafterSizes(c).map(v=>[v,pgTxt(v)])), panel?null:S('Rafter centres','rafterSp',pgSpOpts(c).map(v=>[String(v),v+' mm'])),
      steel?S('Beam (DuraGal)','steelBeam',pgBeamSizes(c).map(v=>[v,pgUB(v)?v:pgTxt(v)+(DURAGAL[pgDGk(c)][v].t==='SHS'?' SHS':' RHS')])):S('Beam size','beamSize',pgBeamSizes(c).map(v=>[v,pgTxt(v)+(pgGL(v)?' glulam':'')])),
      pitched?S('Ridge beam','ridgeSize',pgRidgeSizes(c).map(v=>[v,pgTxt(v)])):null,
      steel?S('Post (SHS)','steelPost',PG_STEEL_POSTS.map(v=>[v,pgTxt(v)])):S('Post size','postSize',pgPostSizes(c).map(v=>[v,v+' × '+v])),
      F('Post into footing','inGround'), seg('Buying','pgBuy')),
    grp('House fixing', c.attach==='riser'&&!pitched?F('Riser height','riserH'):null, c.attach==='riser'&&!pitched?S('House truss centres','truss',[['600','600 mm'],['900','900 mm']]):null, F('Concrete bags per footing','bags',{unit:'',min:0}), F('Extra roofing for cuts','waste',{unit:'%'})),
  );
  segBuild('pgRoof',c,'roof',[['skillion','Flat / skillion'],['gable','Gable'],['dutch','Dutch gable']],()=>{ c.rot=pgPitched(c); pgFix(c); pgBest(c); if(pgPitched(c)&&+c.pitch<10) c.pitch=15; if(!pgPitched(c)&&+c.pitch>10) c.pitch=5; c.lineLead='rafter'; c.postLead='beam'; pgInputs(); pgChanged(); });
  if(!pitched) segBuild('pgAttach',c,'attach',[['free','Freestanding'],['fascia','Fascia mount'],['riser','Top-plate risers']],()=>{ pgInputs(); pgChanged(); });
  segBuild('pgRoofing',c,'roofing',[['metal','Corrugated steel'],['poly','Polycarbonate'],['panel75','Insulated 75'],['panel100','Insulated 100']],()=>{ if(+c.pitch<pgR(c).minPitch) c.pitch=pgR(c).minPitch; pgInputs(); pgChanged(); });
  segBuild('pgFrame',c,'frame',[['timber','Timber'],['steel','Steel beams + posts']],()=>{ c.postLead='beam'; pgFix(c); pgBest(c); pgInputs(); pgChanged(); });
  segBuild('pgBuy',c,'buy',[['set','Set lengths'],['mixed','By the metre']],()=>pgChanged());
  const L0=pgCalc(c), fr=box.querySelectorAll('.dgrp')[2].querySelector('.row');
  if(!pitched) fr.prepend(dStepper(panel?'Beam lines (panel supports)':'Beam lines','pgStepL',L0.nL,2,v=>{ c.lineLead='lines'; c.lines=v; pgResolve(c); pgInputs(); pgChanged(); }, c.lineLead==='lines'?`you set this${panel?'':' · rafter size follows'}`:'set by the rafter size'));
  fr.prepend(dStepper('Posts per beam','pgStepP',L0.np,2,v=>{ c.postLead='posts'; c.postN=v; pgResolve(c); pgInputs(); pgChanged(); }, c.postLead==='posts'?'you set this · beam size follows':'set by the beam size'));
  const b=document.createElement('button'); b.type='button'; b.className='btn small'; b.id='pgPick'; b.textContent='Fewest posts: pick bigger beams'; b.onclick=pgPick; box.querySelectorAll('.dgrp')[2].append(b); const opt=pgCornerOpts(c); if(opt) box.querySelectorAll('.dgrp')[2].append(opt);
}
function pgRotBtn(c){
  const pitched=pgPitched(c), can=pitched||c.attach==='free', on=!!c.rot&&can;
  const d=document.createElement('div'); d.className='field';
  const now=pitched?(on?'Gable ends face the front and back':'Gable ends face the sides'):(on?'Roof falls to the side':'Roof falls to the front');
  d.innerHTML=`<span class="lbl">Turn the roof</span><button class="btn small" type="button" id="pgRot"${can?'':' disabled'}>Rotate 90°</button><small class="note">${can?now:'Falls away from the house while it\'s attached'}</small>`;
  d.querySelector('button').onclick=()=>{ c.rot=!c.rot; c.lineLead='rafter'; c.postLead='beam'; pgBest(c);pgInputs(); pgChanged(); };
  return d;
}
function pgField(label,obj,key,{unit='mm',step=1,min=0}={}){
  const wrap=document.createElement('label'); wrap.className='field';
  wrap.innerHTML=`<span class="lbl">${label}</span><span class="unit"><input type="number" inputmode="decimal" min="${min}" step="${step}"><i>${unit}</i></span>`;
  const inp=wrap.querySelector('input'); inp.value=obj[key]??'';
  inp.addEventListener('input',()=>{const v=parseFloat(inp.value); if(isNaN(v)) return; obj[key]=v; pgChanged();});
  inp.addEventListener('change',()=>pgInputs());
  return wrap;
}
function pgSelect(label,obj,key,opts){
  const wrap=document.createElement('label'); wrap.className='field';
  wrap.innerHTML=`<span class="lbl">${label}</span><select>${opts.map(([v,t])=>`<option value="${v}"${String(obj[key])===String(v)?' selected':''}>${t}</option>`).join('')}</select>`;
  const s=wrap.querySelector('select'); s.onchange=()=>{ const n=+s.value; obj[key]=isNaN(n)||/x/.test(s.value)?s.value:n;
    if(key==='rafterSize'||key==='rafterSp') obj.lineLead='rafter'; if(key==='beamSize'||key==='steelBeam') obj.postLead='beam';
    pgInputs(); pgChanged(); };
  return wrap;
}
/* a count set by hand picks the smallest member in the table that spans it */
function pgResolve(c){
  if(c.lineLead==='lines'&&!pgR(c).panel){ const r=pgRafterSizes(c).find(z=>{ const L=pgCalc(Object.assign({},c,{rafterSize:z})); return L.rCheck&&L.rCheck.ok; }); if(r) c.rafterSize=r; }
  if(c.postLead==='posts'&&pgPitched(c)){ const r=pgRidgeSizes(c).find(z=>{ const L=pgCalc(Object.assign({},c,{ridgeSize:z})); return L.ridge&&L.ridge.check.ok; }); if(r) c.ridgeSize=r; }
  if(c.postLead==='posts'){ const key=c.frame==='steel'?'steelBeam':'beamSize'; const r=pgBeamSizes(c).find(z=>{ const L=pgCalc(Object.assign({},c,{[key]:z})); return L.bCheck.ok; }); if(r) c[key]=r; }
}
/* try every beam (and ridge / rafter) size and keep the design with the fewest posts, then the least material */
function pgBest(c){
  let best=null; const key=c.frame==='steel'?'steelBeam':'beamSize';
  const rafters=pgR(c).panel?[c.rafterSize]:pgRafterSizes(c), ridges=pgPitched(c)?pgRidgeSizes(c):[c.ridgeSize];
  rafters.forEach(rs=>pgBeamSizes(c).forEach(bs=>ridges.forEach(gs=>{
    const t=Object.assign({},c,{rafterSize:rs,[key]:bs,ridgeSize:gs,lineLead:'rafter',postLead:'beam'}); const L=pgCalc(t);
    if(!L.rCheck||!L.rCheck.ok||!L.bCheck.ok||(L.ridge&&!L.ridge.check.ok)) return;
    const posts=L.pts.length, S=pgSz(bs), Rr=pgSz(rs), G=pgSz(gs), sl=pgSteelBeams(c), rv=L.panel?0:Rr.d*Rr.w*L.nr*L.Ls*L.planes;
    const vol=c.frame==='steel'?(sl.indexOf(bs)+1)*1e13+(L.ridge?(sl.indexOf(gs)+1)*1e11:0)+rv:S.d*S.w*S.n*L.W*L.lines.length+rv+(L.ridge?G.d*G.w*L.W:0);
    if(!best||posts<best.posts||(posts===best.posts&&vol<best.vol)) best={rs,bs,gs,posts,vol,key};
  })));
  if(best){ c.rafterSize=best.rs; c[key]=best.bs; c.ridgeSize=best.gs; c.lineLead='rafter'; c.postLead='beam'; }
  return best;
}
/* when the beams need a middle post, show what it takes to get to corner posts only: bigger timber, or steel */
function pgCornerOpts(c){
  const L=pgCalc(c); if(L.np<=2) return null;
  const tryF=frame=>{ const t=JSON.parse(JSON.stringify(c)); t.frame=frame; pgFix(t); const b=pgBest(t); return b?{t,b,L:pgCalc(t)}:null; };
  const tim=tryF('timber'), stl=tryF('steel');
  const d=document.createElement('div'); d.className='cornerbox';
  const line=(o,label)=>{ if(!o) return `<p class="note">${label}: nothing in the tables spans this.</p>`; const n=o.L.np, key=o.t.frame==='steel'?'steelBeam':'beamSize', sz=o.t[key];
    return `<div class="cornerrow"><span><b>${label}</b> · ${pgUB(sz)?sz:pgTxt(sz)}${pgGL(sz)?' glulam':''} beams: ${n<=2?'corner posts only':`${n} posts per beam (beam span ${r0(o.L.bCheck.span)})`}</span>${(o.t.frame!==c.frame||o.t[key]!==c[key])?`<button class="btn small" type="button" data-use="${o.t.frame}">Use this</button>`:'<small class="note">in use</small>'}</div>`; };
  d.innerHTML=`<span class="lbl">Corner posts only?</span><p class="note">These beams need ${L.np} posts along each ${r0(L.W)} beam. The fewest posts each frame can get to, from the span tables:</p>${line(tim,'Timber')}${line(stl,'Steel')}${(tim&&tim.L.np>2&&stl&&stl.L.np>2)?`<p class="note">Neither gets to corner posts at ${r0(L.W)}. Longer beam overhangs past the end posts or a shorter pergola will.</p>`:''}`;
  d.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{ const o=b.dataset.use==='steel'?stl:tim; Object.assign(c,{frame:o.t.frame,beamSize:o.t.beamSize,steelBeam:o.t.steelBeam,ridgeSize:o.t.ridgeSize,rafterSize:o.t.rafterSize,lineLead:'rafter',postLead:'beam'}); pgInputs(); pgChanged(); });
  return d;
}
function pgPick(){
  const c=gc(), best=pgBest(c);
  const msg=$('pgPickMsg')||Object.assign(document.createElement('p'),{id:'pgPickMsg',className:'note'});
  if(!best) msg.textContent='Nothing in these tables spans this pergola. Try a lower wind class, closer rafters, a shallower pergola, or a steel frame.';
  else { msg.textContent=`Picked ${pgTxt(best.bs)} beams${pgPitched(c)?`, a ${pgTxt(best.gs)} ridge`:''}${pgR(c).panel?'':` and ${pgTxt(best.rs)} rafters`}: ${best.posts} posts, the fewest these tables allow, using the least timber or steel that gets there.`; pgInputs(); pgChanged(); }
  const b=$('pgPick'); if(b) b.after(msg);
}

/* ---- views ---- */
const PG_VIEWS=[['frame','Posts & beams'],['roof','Rafters & roof'],['elev','Elevations'],['materials','Materials'],['tables','Span tables']];
function pgChanged(noSave){ pgDraw(); if(!noSave) pgTouch(); }
function pgDraw(){
  const c=gc(), L=pgCalc(c), M=pgMaterials(c,L);
  segBuild('pgView',PG,'view',PG_VIEWS,()=>pgDraw());
  $('pgSummary').innerHTML=`<div><b>${r1(L.area)} m²</b><span>Roof area</span></div><div><b>${L.pts.length}</b><span>Posts</span></div><div><b>${L.bLines.length} × ${L.np}</b><span>Beam lines × posts</span></div><div><b>${L.panel?'–':L.nr*(L.pitched?2:1)}</b><span>${L.panel?'No rafters (panels)':'Rafters @ '+r0(L.rGap)}</span></div><div><b>${M.priced?'$'+M.total.toLocaleString('en-AU',{maximumFractionDigits:0}):'–'}</b><span>${M.priced===M.items.length?'Materials':'Priced so far'}</span></div>`;
  const w=[...L.warn];
  if(L.rCheck&&!L.rCheck.ok){ if(L.panel) w.push(L.rCheck.allow?`Panels span ${r0(L.rCheck.span)} mm, but ${L.R.name} is good for ${r0(L.rCheck.allow)} mm here. ${L.pitched?'Narrow the pergola or use sheet roofing on rafters.':'Add a beam line.'}`:''); else w.push(L.rCheck.allow?`Rafters span ${r0(L.rCheck.span)} mm, but ${pgTxt(c.rafterSize)} is good for ${r0(L.rCheck.allow)} mm at ${c.rafterSp} centres. ${L.pitched?'Pick a bigger rafter or closer centres.':'Pick a bigger rafter or add a beam line.'}`:`${pgTxt(c.rafterSize)} rafters aren't in the table at ${c.rafterSp} centres.`); }
  if(!L.bCheck.ok) w.push(L.bCheck.allow?`Beams span ${r0(L.bCheck.span)} mm between posts, but ${pgTxt(L.bSize)} is good for ${r0(L.bCheck.allow)} mm with ${r0(L.maxRLW)} mm of roof on it. Add posts or pick a bigger beam.`:`${pgTxt(L.bSize)} can't carry ${r0(L.maxRLW)} mm of roof in this table. Pick a bigger beam or add a beam line.`);
  if(L.ridge&&!L.ridge.check.ok) w.push(L.ridge.check.allow?`The ridge spans ${r0(L.ridge.check.span)} mm between tie beams, but ${pgTxt(L.ridge.size)} is good for ${r0(L.ridge.check.allow)} mm. Pick a bigger ridge or add posts.`:`${pgTxt(L.ridge.size)} can't carry this ridge's roof load width (${r0(L.lines[1].rlw)} mm). Pick a bigger ridge beam.`);
  if(L.postCheck&&!L.postCheck.ok) w.push(L.postCheck.allow?`The tallest post is ${r0(L.postCheck.height)} mm, but ${c.postSize} × ${c.postSize} carrying ${r1(L.postCheck.area)} m² of roof is good for ${r0(L.postCheck.allow)} mm. Use a bigger post or add posts.`:`${c.postSize} × ${c.postSize} posts can't carry ${r1(L.postCheck.area)} m² of roof each in Timber Queensland's table. Add posts or use bigger posts.`);
  $('pgWarn').innerHTML=w.filter(Boolean).map(x=>`<div class="warn">${x}</div>`).join('');
  const v=PG.view;
  if(v==='elev') pgElev(c,L); else if(v==='materials'||v==='tables'){ $('pgDraw').innerHTML=''; $('pgKey').innerHTML=''; } else pgPlan(c,L,v);
  pgDetail(c,L,M,v);
}
/* plan, drawn in real orientation (house at the top); the design is worked out along the ridge / beams and turned here */
function pgPlan(c,L,v){
  const RW=L.Wr, RD=L.Dr, Wv=760, padL=60, padR=60, padT=48, padB=60, sc=Math.min((Wv-padL-padR)/RW,560/RD), ox=padL+((Wv-padL-padR)-RW*sc)/2, H=padT+padB+RD*sc;
  const P=(x,y)=>{ const a=L.rot?y:x, b=L.rot?x:y; return [ox+a*sc,padT+b*sc]; };
  const R=(x,y,w,h,cls,ex='')=>{ const [x1,y1]=P(x,y),[x2,y2]=P(x+w,y+h); return `<rect x="${Math.min(x1,x2)}" y="${Math.min(y1,y2)}" width="${Math.max(1,Math.abs(x2-x1))}" height="${Math.max(1,Math.abs(y2-y1))}" class="${cls}"${ex}/>`; };
  const Pth=(segs,cls)=>`<path d="${segs.map(s=>s.map((p,i)=>(i?'L':'M')+P(p[0],p[1]).join(' ')).join(' ')).join(' ')}" class="${cls}"/>`;
  let s=`<svg viewBox="0 0 ${Wv} ${H}" width="${Wv}" style="width:100%;min-width:520px" role="img" aria-label="Pergola plan">`;
  if(L.attached) s+=`<rect x="${ox-10}" y="${padT-30}" width="${RW*sc+20}" height="22" class="sv-wall"/><text x="${ox+RW*sc/2}" y="${padT-14}" text-anchor="middle" class="sv-cap">House</text>`;
  else s+=`<text x="${ox+RW*sc/2}" y="${padT-14}" text-anchor="middle" class="sv-cap">Back (house side)</text>`;
  s+=R(0,0,L.W,L.D,'pg-roof');
  const faint=v==='roof', g=L.ridge?L.ridge.a0:0;
  if(L.dutch) s+=Pth([[[0,0],[g,g]],[[0,L.D],[g,L.D-g]],[[L.W,0],[L.W-g,g]],[[L.W,L.D],[L.W-g,L.D-g]],[[g,g],[g,L.D-g]],[[L.W-g,g],[L.W-g,L.D-g]],[[g,L.D/2],[L.W-g,L.D/2]]],'pg-hip');
  else if(L.pitched) s+=Pth([[[0,L.D/2],[L.W,L.D/2]]],'pg-hip');
  if(!L.panel) L.rafX.forEach(x=>{ s+=R(x-Math.max(1.5/sc,L.Rf.w)/2,0,Math.max(1.5/sc,L.Rf.w),L.D,'pg-rafter'+(v==='frame'?' faint':'')); });
  if(v==='roof'){
    if(!L.panel){ const planes=L.pitched?[[0,1],[L.D,-1]]:[[0,1]]; planes.forEach(([o,dir])=>L.bat.pos.forEach(p=>{ const y=o+dir*p*L.cos; s+=R(0,y-1/sc,L.W,2.5/sc,'pg-batten'); })); }
    const segs=[]; for(let x=L.R.cover;x<L.W;x+=L.R.cover) segs.push([[x,0],[x,L.D]]); if(segs.length) s+=Pth(segs,'pg-sheet');
  }
  L.lines.forEach(l=>{ if(l.type==='fascia'){ s+=R(0,l.y-3/sc,L.W,6/sc,'pg-fascia'); return; }
    const a=l.type==='ridge'?L.ridge.a0:0, b=l.type==='ridge'?L.ridge.a1:L.W, th=Math.max(4/sc,l.type==='ridge'?pgSz(L.ridge.size).w:L.B.w*L.B.n);
    s+=R(a,l.y-th/2,b-a,th,'pg-beam'+(faint?' faint':'')); });
  if(L.ridge&&!faint){ const tw=Math.max(4/sc,L.B.w); L.ridge.frames.forEach(x=>{ s+=R(x-tw/2,L.eave,tw,L.D-2*L.eave,'pg-tie'); const [kx,ky]=P(x,L.D/2); s+=`<circle cx="${kx}" cy="${ky}" r="4.5" class="pg-king"/>`; }); }
  if(L.dutch) [L.side,L.W-L.side].forEach(x=>{ s+=R(x-3/sc,L.eave,6/sc,L.D-2*L.eave,'pg-beam'+(faint?' faint':'')); });
  const ps=Math.max(7/sc,L.steel?pgSz(c.steelPost).d:+c.postSize);
  if(!faint) L.pts.forEach(p=>{ s+=R(p.x-ps/2,p.y-ps/2,ps,ps,'dk-post'); });
  if(L.risers&&!faint) L.risers.pos.forEach(x=>{ const [cx,cy]=P(x,L.lines[0].y); s+=`<circle cx="${cx}" cy="${cy}" r="5" class="pg-riser"/>`; });
  // overall sizes, in real orientation
  const yb=padT+RD*sc+24, xr=ox+RW*sc+24;
  s+=`<line x1="${ox}" y1="${yb}" x2="${ox+RW*sc}" y2="${yb}" class="sv-meas"/>`+tick(ox,yb,'sv-meas')+tick(ox+RW*sc,yb,'sv-meas')+`<text x="${ox+RW*sc/2}" y="${yb+16}" text-anchor="middle" class="sv-meast">${r0(RW)}</text>`;
  s+=`<line x1="${xr}" y1="${padT}" x2="${xr}" y2="${padT+RD*sc}" class="sv-meas"/>`+tick(xr,padT,'sv-meas')+tick(xr,padT+RD*sc,'sv-meas')+`<text x="${xr+16}" y="${padT+RD*sc/2}" text-anchor="middle" class="sv-meast" transform="rotate(90 ${xr+16} ${padT+RD*sc/2})">${r0(RD)}</text>`;
  if(!faint&&L.posts.length>1){ const ly=L.lines.filter(l=>l.type==='posts').slice(-1)[0].y; L.posts.slice(1).forEach((x,i)=>{ const a=L.posts[i]; const [tx,ty]=P((a+x)/2,ly); s+=`<text x="${tx+(L.rot?ps*sc/2+8:0)}" y="${ty+(L.rot?4:ps*sc/2+14)}" text-anchor="${L.rot?'start':'middle'}" class="sv-dimt">${r0(x-a)}</text>`; }); }
  if(!faint) L.lines.forEach((l,i)=>{ if(i===0) return; const a=L.lines[i-1]; const [tx,ty]=P(0,(a.y+l.y)/2); s+=`<text x="${tx-(L.rot?0:8)}" y="${ty+(L.rot?-8:4)}" text-anchor="${L.rot?'middle':'end'}" class="sv-dimt">${r0(l.y-a.y)}</text>`; });
  $('pgDraw').innerHTML=s+'</svg>';
  $('pgKey').innerHTML=v==='frame'?`<span><i class="sw" style="background:var(--steel)"></i>Post</span><span><i class="sw" style="background:var(--timber-edge)"></i>Beam${L.pitched?' / ridge':''}</span>${L.ridge?'<span><i class="sw" style="background:var(--muted)"></i>Tie beam + king post</span>':''}${L.risers?'<span><i class="sw" style="background:var(--datum)"></i>Riser</span>':''}${L.att==='fascia'?'<span><i class="sw" style="background:var(--datum)"></i>Fascia</span>':''}`:`<span><i class="sw" style="background:var(--new)"></i>Rafter</span>${L.panel?'':'<span><i class="sw" style="background:var(--timber-edge)"></i>Batten</span>'}<span>Sheet joints dashed</span>`;
}
/* front and side elevations. 'cross' looks along the ridge (or along the beams on a skillion); 'long' looks at the long side. */
function pgElevSvg(c,L,mode,title){
  const bd=L.B.d, rd=L.panel?pgR(c).th:L.Rf.d, gH=L.ridge?L.ridge.a0:0, last=L.lines.filter(l=>l.type!=='ridge').slice(-1)[0];
  const surf=y=>L.pitched?(+c.h+bd+(Math.min(y,L.D-y)-L.eave)*L.tan):(last.z+bd+(last.y-y)*L.tan);  // underside of rafters / panels
  const span=mode==='cross'?L.D:L.W, tops=mode==='cross'?[surf(0),surf(L.D),surf(L.D/2)]:[surf(0),surf(L.D),surf(L.D/2)], topZ=Math.max(...tops)+rd+500;
  const Wv=760, padT=34, padB=40, sc=Math.min((Wv-140)/span,300/topZ), ox=(Wv-span*sc)/2, H=padT+padB+topZ*sc;
  const X=h=>ox+h*sc, Z=z=>padT+(topZ-z)*sc, base=Z(0), pw=Math.max(5,(L.steel?pgSz(c.steelPost).d:+c.postSize)*sc);
  let s=`<svg viewBox="0 0 ${Wv} ${H}" width="${Wv}" style="width:100%;min-width:520px" role="img" aria-label="${title}">`;
  s+=`<text x="${ox}" y="18" class="sv-cap">${title}</text><line x1="20" y1="${base}" x2="${Wv-20}" y2="${base}" class="sv-meas"/>`;
  const post=(h,z,cls='dk-post')=>`<rect x="${X(h)-pw/2}" y="${Z(z)}" width="${pw}" height="${base-Z(z)}" class="${cls}"/>`;
  const label=(h,txt)=>`<text x="${X(h)}" y="${base+16}" text-anchor="middle" class="sv-dimt">${txt}</text>`;
  const poly=(pts,cls,st='')=>`<polygon points="${pts.map(([h,z])=>`${X(h)},${Z(z)}`).join(' ')}" class="${cls}"${st}/>`;
  const pl=(pts,cls,st='')=>`<polyline points="${pts.map(([h,z])=>`${X(h)},${Z(z)}`).join(' ')}" class="${cls}"${st}/>`;
  if(mode==='cross'){
    if(L.attached) s+=`<rect x="${X(0)-24}" y="${Z(L.lines[0].z+600)}" width="24" height="${base-Z(L.lines[0].z+600)}" class="sv-wall"/><text x="${X(0)-12}" y="${Z(L.lines[0].z+600)-6}" text-anchor="middle" class="sv-cap">House</text>`;
    const prof=L.pitched?[[0,surf(0)],[L.D/2,surf(L.D/2)],[L.D,surf(L.D)]]:[[0,surf(0)],[L.D,surf(L.D)]];
    if(L.dutch){ const zg=surf(gH)+rd; s+=poly([[0,surf(0)+rd],[gH,zg],[L.D-gH,zg],[L.D,surf(L.D)+rd]],'pg-face'); s+=poly([[gH,zg],[L.D/2,surf(L.D/2)+rd],[L.D-gH,zg]],'pg-gablet'); }
    if(L.ridge){ const kx=L.D/2; s+=`<rect x="${X(L.eave)}" y="${Z(+c.h+bd)}" width="${(L.D-2*L.eave)*sc}" height="${Math.max(3,bd*sc)}" class="pg-tie"/>`;
      if(L.ridge.kingLen>0) s+=`<rect x="${X(kx)-pw/2}" y="${Z(L.lines[1].z)}" width="${pw}" height="${L.ridge.kingLen*sc}" class="dk-post"/>`; }
    L.lines.forEach(l=>{ if(l.type==='posts') s+=post(l.y,l.z);
      if(l.type==='riser') s+=`<rect x="${X(l.y)-4}" y="${Z(l.z)}" width="8" height="${(+c.riserH||0)*sc}" class="pg-riser"/>`;
      if(l.type!=='fascia'){ const d=l.type==='ridge'?pgSz(L.ridge.size).d:bd, w=Math.max(6,(l.type==='ridge'?pgSz(L.ridge.size).w:L.B.w*L.B.n)*sc); s+=`<rect x="${X(l.y)-w/2}" y="${Z(l.z+d)}" width="${w}" height="${d*sc}" class="pg-beam"/>`; }
      if(l.type==='posts') s+=label(l.y,r0(l.z)); });
    s+=pl(prof.map(([h,z])=>[h,z+rd/2]),'pg-rafline',` style="stroke-width:${Math.max(3,rd*sc)}"`)+pl(prof.map(([h,z])=>[h,z+rd+20]),'pg-sheetline');
    const lh=L.pitched?L.D/4:L.D/2; s+=`<text x="${X(lh)}" y="${Z(surf(lh)+rd+20)-12}" text-anchor="middle" class="sv-meast">${L.deg}°</text>`;
  } else {
    const fl=L.pitched?L.lines[2]:last, ze=surf(L.pitched?0:L.D)+rd, zr=L.pitched?surf(L.D/2)+rd:surf(0)+rd;
    if(!L.pitched){ const back=L.lines.find(l=>l.type==='posts'&&l!==fl); if(back) L.posts.forEach(x=>{ s+=post(x,back.z,'dk-post faint'); }); }
    if(L.dutch) s+=poly([[0,ze],[gH,ze+gH*L.tan],[gH,zr],[L.W-gH,zr],[L.W-gH,ze+gH*L.tan],[L.W,ze]],'pg-face');
    else s+=poly([[0,ze],[L.W,ze],[L.W,zr],[0,zr]],'pg-face');
    if(L.pitched&&!L.dutch) s+=pl([[0,zr],[L.W,zr]],'pg-sheetline');
    L.posts.forEach(x=>{ s+=post(x,fl.z); });
    s+=`<rect x="${X(0)}" y="${Z(fl.z+bd)}" width="${L.W*sc}" height="${bd*sc}" class="pg-beam"/>`;
    s+=label(L.posts[0],r0(fl.z)); L.posts.slice(1).forEach((x,i)=>{ const a=L.posts[i]; s+=`<text x="${X((a+x)/2)}" y="${base+16}" text-anchor="middle" class="sv-dimt">${r0(x-a)} c/c</text>`; });
  }
  const zTop=mode==='cross'?Math.max(...tops)+rd+20:(L.pitched?surf(L.D/2)+rd:Math.max(surf(0),surf(L.D))+rd);
  s+=`<line x1="${X(span)+22}" y1="${Z(0)}" x2="${X(span)+22}" y2="${Z(zTop)}" class="sv-meas"/>`+tick(X(span)+22,Z(0),'sv-meas')+tick(X(span)+22,Z(zTop),'sv-meas')+`<text x="${X(span)+30}" y="${(Z(0)+Z(zTop))/2}" class="sv-dimt">${r0(zTop)}</text>`;
  return s+'</svg>';
}
function pgElev(c,L){
  const front=L.rot?'cross':'long', side=L.rot?'long':'cross';
  $('pgDraw').innerHTML=pgElevSvg(c,L,front,`Front · ${r0(L.Wr)} wide, seen from the yard`)+pgElevSvg(c,L,side,`Side · ${r0(L.Dr)} deep, ${L.attached?'house':'back'} on the left`);
  $('pgKey').innerHTML=`<span>Heights to the underside of the beams are shown under the posts; the overall height is to the top of the roof.</span>${L.dutch?'<span>Shaded triangle: the gablet above the hip ends.</span>':''}`;
}
function pgDetail(c,L,M,v){
  const d=$('pgDetail'); const tabTxt={TQ:'Timber Queensland TDS 19',WH:'Woodhouse F7 42 mm',DG:'DuraGal verandah beams'};
  const ln=(ok,txt)=>`<span class="${ok?'ok':'bad'}">${txt}</span>`;
  const chk=[];
  if(L.panel) chk.push(L.panelCheck&&L.panelCheck.allow?ln(L.panelCheck.ok,`${L.R.name}: spans ${r0(L.panelCheck.span)} of ${r0(L.panelCheck.allow)} allowed (Cooldek, ${c.wind}, ${L.pitched?'gable patio':({three:'three',two:'two',one:'one or no'})[c.openSides]+' open sides'})`):ln(false,`${L.R.name}: span not covered by the Cooldek table for this layout`));
  else { chk.push(L.rCheck.allow?ln(L.rCheck.ok,`Rafters ${pgTxt(c.rafterSize)} @ ${c.rafterSp}: span ${r0(L.rCheck.span)} of ${r0(L.rCheck.allow)} allowed (${L.rCheck.cont?'continuous':'single span'}, ${L.pitched?'Woodhouse':'Timber Queensland'})`):ln(false,`Rafters ${pgTxt(c.rafterSize)}: not in the table at ${c.rafterSp} centres`));
    chk.push(ln(true,`Battens 70 × 45 at ${r0(L.bat.end)}${L.bat.internal?` / ${r0(L.bat.internal)}`:''} along the slope: within ${L.R.short} limits (end ${L.R.end}${L.R.internal?`, internal ${L.R.internal}`:''})`)); }
  chk.push(L.bCheck.allow?ln(L.bCheck.ok,`Beams ${pgTxt(L.bSize)}: span ${r0(L.bCheck.span)} of ${r0(L.bCheck.allow)} allowed (${L.bCheck.cont?'continuous':'single span'}, roof load width ${r0(L.maxRLW)} → ${r0(L.bCheck.col)} column)`):ln(false,`Beams ${pgTxt(L.bSize)}: roof load width ${r0(L.maxRLW)} is beyond the table`));
  if(L.ridge) chk.push(L.ridge.check.allow?ln(L.ridge.check.ok,`Ridge ${pgTxt(L.ridge.size)}: span ${r0(L.ridge.check.span)} of ${r0(L.ridge.check.allow)} allowed (roof load width ${r0(L.lines[1].rlw)})`):ln(false,`Ridge ${pgTxt(L.ridge.size)}: roof load width ${r0(L.lines[1].rlw)} is beyond the table`));
  if(L.postCheck) chk.push(L.postCheck.allow?ln(L.postCheck.ok,`Posts ${c.postSize} × ${c.postSize}: tallest ${r0(L.postCheck.height)} of ${r0(L.postCheck.allow)} allowed for ${r1(L.postCheck.area)} m² of roof`):ln(false,`Posts ${c.postSize} × ${c.postSize}: ${r1(L.postCheck.area)} m² of roof per post is beyond the table`));
  if(L.steel&&L.bCheck.hold!==undefined) chk.push(`<span>${({'':'Nominal hold-down is enough (uplift under 5 kN)','*':'Each beam needs an M10 hold-down rod (uplift 5–19 kN)','+':'Each beam needs an M12 hold-down bolt','^':'Each beam needs an M16 hold-down bolt (uplift 27–50 kN)'})[L.bCheck.hold]} (Structural Steel in Housing).</span>`);
  if(L.steel&&L.bCheck.D) chk.push(`<span>DuraGal connection forces at each beam support: ${L.bCheck.D} kN down, ${L.bCheck.U} kN uplift${L.ridge&&L.ridge.check.D?`; ridge ${L.ridge.check.D} kN down, ${L.ridge.check.U} kN uplift`:''}.</span>`);
  const box=`<div class="spanchk"><b>Span check · ${c.wind}</b>${chk.join('')}${L.flags.map(f=>`<small>${f}</small>`).join('')}</div>`;
  const attachNote=L.att==='fascia'?`<p class="note">Fascia mount: Timber Queensland allows pergolas to be fixed to the fascia (methods F1–F3) only once the house roof frame and tie-downs have been checked and increased where needed for the extra uplift (Table 6: ${({N1:'0.9–2.0',N2:'0.9–2.0',N3:'1.4–3.3',N4:'2.1–4.9'})[c.wind]} kN for rafter spans of 1.8–4.2 m). It also requires a timber fascia of at least 190 × 25, house rafters overhanging no more than 750 mm past the top plate, and pergola rafters at no more than 900 mm centres.</p>`:L.att==='riser'?`<p class="note">Top-plate risers: the back beam sits on ${L.risers.n} risers at ${r0(L.risers.sp)} centres, each over a house truss (${c.truss} mm centres). ${pgTxt(L.bSize)} spans up to ${L.risers.allow?r0(L.risers.allow):'–'} mm at this load, so risers can be up to ${r0(L.risers.maxSp)} apart. Fix the risers through to the trusses or top plate as the riser maker specifies.</p>`:'';
  if(v==='tables'){ pgTables(c,L); return; }
  if(v==='frame') d.innerHTML=box+attachNote+`<p class="note">${L.bLines.length} beam line${L.bLines.length>1?'s':''}${L.att==='fascia'?' plus the house fascia':''}, each on ${L.att==='riser'?'posts (front) and risers (back)':L.np+' posts'} at ${r0(L.bCheck.span)} centres. The beams run ${r0(L.side)} mm past the end posts. ${L.ridge?`The ridge spans ${r0(L.ridge.check.span)} between ${L.ridge.frames.length} tie beams, each with a king post${L.dutch?`, and stops at the gablets ${r0(L.ridge.a0)} in from each end`:''}.`:''}</p>`;
  else if(v==='roof') d.innerHTML=box+`<p class="note">${L.panel?`${Math.ceil(L.W/L.R.cover)*L.planes} panels, ${r0(L.Ls)} long, laid down the slope and fixed to each beam line.`:`${L.nr*(L.pitched?2:1)} rafters at ${r0(L.rGap)} centres, ${r0(L.Ls)} long. ${L.bat.n} rows of battens on each slope; ${Math.ceil(L.W/L.R.cover)*L.planes} sheets of ${L.R.name.toLowerCase()} (${L.R.cover} cover).`} ${L.R.src}</p>`;
  else if(v==='elev') d.innerHTML=box+`<p class="note">Post heights are to the underside of the beams${+c.inGround?`, plus ${r0(c.inGround)} into the footing`:''}. Measure the actual levels on site before cutting.</p>`;
  else {
    d.innerHTML=`<div class="tablewrap"><table><thead><tr><th>Item</th><th>Qty</th><th>Size</th><th>Price each</th><th>Cost</th><th></th></tr></thead><tbody>${M.items.map(it=>`<tr><td><b class="itn">${esc(it.name)}</b><br><span class="note">${esc(it.note)}</span></td><td class="hl">${it.qty}</td><td>${esc(it.unit)}</td><td><span class="unit pr"><input type="number" inputmode="decimal" min="0" step="0.01" data-k="${it.k}" value="${it.own?it.price:''}" placeholder="${it.bookEach!=null?'$'+it.bookEach.toFixed(2):'$'}" aria-label="Price for ${esc(it.name)}"></span>${it.src==='book'?'<span class="booktag">price book</span>':''}</td><td class="mono" data-cost="${it.k}">${it.cost==null?'–':'$'+it.cost.toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2})}</td><td><a class="blink" href="https://www.bunnings.com.au/search/products?q=${encodeURIComponent(it.q||it.name)}" target="_blank" rel="noopener">Bunnings ↗</a></td></tr>`).join('')}</tbody><tfoot><tr><td colspan="4"><b>Total${M.priced<M.items.length?` (${M.priced} of ${M.items.length} items priced)`:''}</b></td><td class="mono" id="pgTot"><b>$${M.total.toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2})}</b></td><td></td></tr></tfoot></table></div>
    <p class="note">${DK.book.updatedAt?`Prices come from the Web Culture price book, last checked ${new Date(DK.book.updatedAt).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'})}.`:'There are no shared prices yet.'} Timber and steel are priced per metre; steel roofing and panels per lineal metre (cut to length); polycarbonate per sheet in the length you buy. Type your own price on any line to use it for this job.</p>
    ${DK.book.canEdit?pgBookEditor(M):''}
    <div class="actions"><button class="btn small" type="button" id="pgCopy">Copy materials list</button></div>`;
    d.querySelectorAll('input[data-k]').forEach(inp=>inp.addEventListener('input',()=>{
      const k=inp.dataset.k; c.prices[k]=inp.value; const all=store.get('pergPrices',{}); all[k]=inp.value; store.set('pergPrices',all);
      const M2=pgMaterials(c,pgCalc(c)); M2.items.forEach(it=>{const cell=d.querySelector(`[data-cost="${it.k}"]`); if(cell) cell.textContent=it.cost==null?'–':'$'+it.cost.toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2});});
      $('pgTot').innerHTML=`<b>$${M2.total.toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2})}</b>`; pgTouch(); }));
    pgBookWire();
    $('pgCopy').onclick=async()=>{ const b=$('pgCopy'); const txt=[`${PG.cur.name}${PG.cur.addr?' – '+PG.cur.addr:''}`,`Pergola ${r0(L.W)} × ${r0(L.D)} mm, ${({skillion:'flat / skillion',gable:'gable',dutch:'Dutch gable'})[c.roof]} roof at ${L.deg}°, ${L.R.name}`,'',...M.items.map(i=>`${i.qty} ${i.unit} — ${i.name}${i.cost!=null?` — $${i.cost.toFixed(2)}`:''}`),'',`Total priced: $${M.total.toFixed(2)}`].join('\n');
      try{ await navigator.clipboard.writeText(txt); b.textContent='Copied'; }catch{ b.textContent='Copy blocked'; } setTimeout(()=>b.textContent='Copy materials list',1800); };
  }
}
function pgTables(c,L){
  const d=$('pgDetail'), wk=pgWHw(c), tw=pgTQw(c), cur=(a,b)=>a===b?' class="cur"':'';
  const tbl=(title,cols,rows,curSize,curCol,fmt=v=>v==null?'–':r0(v))=>`<h3 class="tbh">${title}</h3><div class="tablewrap"><table class="spt"><thead><tr><th>Size</th>${cols.map(x=>`<th class="${x===curCol?'curc':''}">${x}</th>`).join('')}</tr></thead><tbody>${Object.entries(rows).map(([z,r])=>`<tr${cur(z,curSize)}><td>${pgTxt(z)}</td>${r.map((v,i)=>`<td class="${cols[i]===curCol?'curc':''}">${fmt(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  let h=`<p class="note">Maximum spans in mm (DuraGal in metres), support centre to centre, for wind ${c.wind}. The row and column in use are picked out.</p>`;
  if(!L.panel){ if(L.pitched) h+=tbl('Rafters · Woodhouse F7 42 mm, sheet roof, by rafter centres',WH.sp,WH.rafter[wk],c.rafterSize,+c.rafterSp);
    else { const T=TQ[c.frame==='steel'?'pine':c.timber]; h+=tbl(`Rafters · ${T.name} · single @600, single @900, continuous @600, continuous @900`,['S 600','S 900','C 600','C 900'],T.rafter[tw],c.rafterSize,null); } }
  if(L.steel){ const T=DURAGAL[pgDGk(c)], rows={}; Object.entries(T).forEach(([z,r])=>rows[z]=r.s); h+=tbl(`Beams · DuraGal, steel sheet roof, ${+c.pitch>20?'over 20° to 35°':'up to 20°'} · single then continuous, by roof width supported (m)`,['S 0.9','S 1.2','S 1.5','S 1.8','S 2.1','S 2.4','C 0.9','C 1.2','C 1.5','C 1.8','C 2.1','C 2.4'],rows,L.bSize,null,v=>v.toFixed(2)); }
  else if(L.pitched){ h+=tbl('Eave beams · Woodhouse verandah beams F7 42 mm, by roof load width',WH.vrlw,WH.verandah[wk],L.bSize,L.bCheck.col); h+=tbl('Ridge beams · Woodhouse F7 42 mm, by roof load width',WH.rrlw,WH.ridge[wk],L.ridge.size,L.ridge.check.col); }
  else { const T=TQ[c.timber].beam, rows={}, rc={}; Object.entries(T[tw]).forEach(([z,r])=>{ rows[z]=r[0]; rc[z]=r[1]; }); h+=tbl(`Beams, single span · ${TQ[c.timber].name}, by roof load width`,T.rlw,rows,L.bSize,L.bCheck.col)+tbl('Beams, continuous',T.rlw,rc,L.bSize,L.bCheck.col); }
  if(L.steel&&c.wind!=='N4'){ const rows={}; Object.entries(SSIH.rows).forEach(([z,r])=>rows[z]=r.map(v=>v?v[0].toFixed(1)+v[1]:null)); h+=tbl('Beams · UB / PFC steel, steel sheet roof, wind N3 (Structural Steel in Housing) · by load width (m); * M10 rod, + M12 bolt, ^ M16 bolt',SSIH.lw.map(x=>x/1000),rows,L.bSize,pgUB(L.bSize)?L.bCheck.col/1000:null,v=>v==null?'–':v); }
  if(!L.steel) h+=tbl('Beams · Woodhouse GL8 glulam, sheet roof, by roof load width',WH.vrlw,WH.gl8[wk],L.bSize,pgGL(L.bSize)?L.bCheck.col:null);
  if(!L.steel){ const T=TQ[c.timber]; h+=tbl(`Posts · ${T.name}, max height by roof area supported (m²)`,[5,10,20],T.post,String(c.postSize),null); }
  if(L.panel){ const rows={}; ['three','two','one'].forEach(k=>rows[k.replace('one','one/none or gable')+' open · '+L.R.th]=COOLDEK[k][L.R.th].map(v=>Array.isArray(v)?`${v[0]} (${v[1]})`:v)); h+=tbl(`${L.R.name} · Cooldek Classic single spans (bracket = with an overhang)`,PG_WIND,rows,null,c.wind,v=>v); }
  h+=`<p class="note">Sources: Timber Queensland Technical Data Sheet 19, Pergolas and carports (2014) for skillion pergolas with lightweight roofing up to 10 kg/m² (Hyne advise MGP10 H3 pine can be used in place of F7); Woodhouse span tables (May 2023) for pitched roofs up to 25°; OneSteel DuraGal verandah beam spanning tables; Lysaght Custom Orb, Suntuf and Stratco Cooldek installation guides for roofing. These are guides for typical sites; a certifier or engineer has the final say.</p>`;
  d.innerHTML=h;
}
function pgBookEditor(M){
  const keys=[...new Set([...M.items.map(i=>i.bk),...Object.keys(DK.book.prices||{})])];
  const next=DK.book.updatedAt?new Date(new Date(DK.book.updatedAt).getTime()+864e5):null, locked=next&&next>new Date();
  if(!PG.bookEdit) return `<div class="bookbox"><b>Price book</b><span class="note">${locked?`You can update it again after ${next.toLocaleString('en-AU',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}.`:'You manage the shared prices everyone sees.'}</span><button class="btn small" type="button" id="pgBookOpen"${locked?' disabled':''}>Update the price book</button></div>`;
  return `<div class="bookbox open"><b>Update the price book</b><span class="note">Prices include GST. Timber, steel, steel roofing and panels are per metre; polycarbonate is per sheet; the rest is per item, bag or box. You can save once every 24 hours.</span>
    <div class="bookgrid">${keys.map(k=>`<label class="field"><span class="lbl">${esc(BOOK_LABEL(k))}</span><span class="unit"><input type="number" inputmode="decimal" min="0" step="0.01" data-bk="${esc(k)}" value="${DK.book.prices[k]??''}"><i>$</i></span></label>`).join('')}</div>
    <div class="actions"><button class="btn primary" type="button" id="pgBookSave">Save price book</button><button class="btn ghost" type="button" id="pgBookCancel">Cancel</button><span class="err" id="pgBookErr"></span></div></div>`;
}
function pgBookWire(){
  const o=$('pgBookOpen'); if(o) o.onclick=()=>{ PG.bookEdit=true; pgDraw(); };
  const c=$('pgBookCancel'); if(c) c.onclick=()=>{ PG.bookEdit=false; pgDraw(); };
  const sv=$('pgBookSave'); if(sv) sv.onclick=async()=>{
    const prices=Object.assign({},DK.book.prices); $('pgDetail').querySelectorAll('input[data-bk]').forEach(i=>{ if(i.value==='') delete prices[i.dataset.bk]; else prices[i.dataset.bk]=+i.value; });
    sv.disabled=true; sv.textContent='Saving…';
    try{ const r=await MK_STORE.savePrices(prices); DK.book={prices:r.prices||prices,updatedAt:r.updatedAt,canEdit:true,loaded:true}; PG.bookEdit=false; pgDraw(); }
    catch(e){ sv.disabled=false; sv.textContent='Save price book'; $('pgBookErr').textContent=e.message||'Not saved.'; }
  };
}

/* ---- jobs + saving ---- */
function pgJobBar(){
  const s=$('pgJobSel'); s.innerHTML='';
  const list=Object.values(PG.jobs).sort((a,b)=>(b.updated||0)-(a.updated||0));
  if(PG.isEx){const o=document.createElement('option');o.value='example';o.textContent='Example (not saved)';o.selected=true;s.appendChild(o);}
  list.forEach(j=>{const o=document.createElement('option');o.value=j.id;o.textContent=j.name||'Untitled pergola';o.selected=!PG.isEx&&j.id===PG.cur.id;s.appendChild(o);});
  $('pgBanner').hidden=!PG.isEx; $('pgJobName').value=PG.cur.name||''; $('pgJobAddr').value=PG.cur.addr||''; $('pgDelJob').hidden=PG.isEx;
}
function pgRenderAll(){ pgJobBar(); pgInputs(); pgChanged(true); }
function pgStatus(t){ $('pgStatus').textContent=t; }
let pgSaveT=null, pgChain=Promise.resolve();
function pgTouch(){ if(PG.isEx) return; const J=PG.cur; J.updated=Date.now(); PG.jobs[J.id]=J; PG.dirty.add(J.id); pgStatus('Saving…'); clearTimeout(pgSaveT); pgSaveT=setTimeout(pgFlush,900); }
function pgFlush(){
  const ids=[...PG.dirty]; PG.dirty.clear();
  ids.forEach(id=>{ const j=PG.jobs[id]; if(!j) return; const body=pclone(j);
    pgChain=pgChain.then(async()=>{ try{ await MK_STORE.save(body,'pergola'); pgStatus(MK_STORE.label||'Saved'); }
      catch(e){ PG.dirty.add(id); pgStatus(e&&e.message?e.message:'Not saved yet, retrying'); clearTimeout(pgSaveT); pgSaveT=setTimeout(pgFlush,5000); } }); });
}
async function pgLoad(){
  if(!MK_STORE) return;
  try{ const list=await MK_STORE.list('pergola'); list.forEach(j=>{ if(j&&j.id&&j.cfg){ j.cfg=Object.assign(pgCfgDefault(),j.cfg); PG.jobs[j.id]=j; } });
    const sorted=Object.values(PG.jobs).sort((a,b)=>(b.updated||0)-(a.updated||0));
    if(PG.isEx&&sorted.length){ PG.cur=sorted[0]; PG.isEx=false; }
    pgRenderAll();
  }catch(e){ pgStatus('Saved jobs can\'t be reached right now'); }
}
function pgInit(){
  PG.cur=pgNewBest(pgExample()); PG.isEx=true;
  const needSave=()=>{ if(MK_STORE&&MK_STORE.user) return true; acctAsk('pgAcct'); return false; };
  $('pgJobSel').addEventListener('change',e=>{const id=e.target.value; if(!PG.jobs[id]) return; PG.cur=PG.jobs[id]; PG.isEx=false; pgRenderAll();});
  $('pgJobName').addEventListener('input',e=>{PG.cur.name=e.target.value; pgTouch(); clearTimeout(window._gjn); window._gjn=setTimeout(pgJobBar,600);});
  $('pgJobAddr').addEventListener('input',e=>{PG.cur.addr=e.target.value; pgTouch();});
  $('pgNewJob').addEventListener('click',()=>{ if(!needSave()) return; const j=pgNewBest(pgNewJob('Pergola '+(Object.keys(PG.jobs).length+1))); PG.jobs[j.id]=j; PG.cur=j; PG.isEx=false; pgRenderAll(); pgTouch(); $('pgJobName').focus(); $('pgJobName').select(); });
  $('pgKeep').addEventListener('click',()=>{ if(!needSave()) return; const j=pclone(PG.cur); j.id=pid(); j.name='My pergola'; PG.jobs[j.id]=j; PG.cur=j; PG.isEx=false; pgRenderAll(); pgTouch(); });
  (()=>{const b=$('pgDelJob'); let t=null; b.addEventListener('click',async()=>{ if(!b.classList.contains('armed')){b.classList.add('armed');b.textContent='Tap again to delete job';t=setTimeout(()=>{b.classList.remove('armed');b.textContent='Delete job';},3000);return;}
    clearTimeout(t); b.classList.remove('armed'); b.textContent='Delete job'; const id=PG.cur.id; delete PG.jobs[id]; PG.dirty.delete(id);
    try{ await MK_STORE.remove(id); }catch{}
    const rest=Object.values(PG.jobs).sort((a,b)=>(b.updated||0)-(a.updated||0)); if(rest.length){PG.cur=rest[0];PG.isEx=false;}else{PG.cur=pgExample();PG.isEx=true;} pgRenderAll(); pgStatus('Job deleted'); });})();
  pgRenderAll(); pgLoad();
}

pInit();
dInit();
pgInit();
route();

  return () => window.removeEventListener('hashchange', route);
}
