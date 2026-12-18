// @ts-nocheck
/* eslint-disable */
/**
 * Measure Kit — Web Culture's on-site set-out tools (Stud Spacer, Glass Balustrade, Balustrade Plan).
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
  const v=['studs','glass','plan','deck'].includes(h)?h:'home';
  ['home','studs','glass','plan','deck'].forEach(k=>$('v-'+k).hidden=k!==v);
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
const ACCTS=[['pAcct','p'],['dAcct','d']];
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
      $(px+'Out').onclick=async()=>{ try{ await st.signOut(); }catch{} PL.jobs={}; PL.cur=pExample(); PL.isEx=true; PL.sel=0; if(typeof DK!=='undefined'){ DK.jobs={}; DK.cur=dExample(); DK.isEx=true; dRenderAll(); } acctStep='email'; acctMsg={}; acctRender(); pRenderAll(); pStatus(''); };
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
        try{ await st.verify(acctEmail,$(px+'AC').value); acctStep='email'; acctMsg={}; acctRender(); pStatus('Signed in'); await pLoad(); if(typeof dLoad==='function') await dLoad(); if(typeof dLoadBook==='function') await dLoadBook(); }catch(err){ acctMsg[id]=err.message||'That code didn\'t work.'; acctRender(); } };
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
  return ({anchor:'Post anchor / stirrup · each',concrete:'Concrete · per bag',bracket:'Joist bracket / triple grip · each',hanger:'Joist hanger · each',screws:'Decking screws · per box'})[k]||k; };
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

pInit();
dInit();
route();

  return () => window.removeEventListener('hashchange', route);
}
