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
  const v=['studs','glass','plan'].includes(h)?h:'home';
  ['home','studs','glass','plan'].forEach(k=>$('v-'+k).hidden=k!==v);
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
    pChain=pChain.then(async()=>{ try{ await st.save(body); pStatus(st.label||'Saved'); }
      catch(e){ PL.dirty.add(id); pStatus(e&&e.message?e.message:'Not saved yet, retrying'); clearTimeout(pSaveT); pSaveT=setTimeout(pFlush,5000); } }); });
}
async function pLoad(){
  const st=MK_STORE; if(!st) return;
  try{ await st.ready; const list=await st.list(); list.forEach(j=>{ if(j&&j.id&&Array.isArray(j.sides)) PL.jobs[j.id]=j; });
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
  const needSave=()=>{ if(MK_STORE&&MK_STORE.user) return true; pAcct('Sign in first, then your jobs save to your account.'); const a=$('pAcct'); a.classList.add('need'); a.scrollIntoView({block:'center',behavior:'smooth'}); setTimeout(()=>{const i=a.querySelector('input'); i&&i.focus();},300); return false; };
  $('pNewJob').addEventListener('click',()=>{ if(!needSave()) return; const j=pNewJob('Job '+(Object.keys(PL.jobs).length+1)); PL.jobs[j.id]=j; PL.cur=j; PL.isEx=false; PL.sel=0; pRenderAll(); pTouch(); $('pJobName').focus(); $('pJobName').select(); });
  $('pKeep').addEventListener('click',()=>{ if(!needSave()) return; const j=pclone(pc()); j.id=pid(); j.name='My deck'; PL.jobs[j.id]=j; PL.cur=j; PL.isEx=false; pRenderAll(); pTouch(); });
  (()=>{const b=$('pDelJob'); let t=null; b.addEventListener('click',async()=>{ if(!b.classList.contains('armed')){b.classList.add('armed');b.textContent='Tap again to delete job';t=setTimeout(()=>{b.classList.remove('armed');b.textContent='Delete job';},3000);return;}
    clearTimeout(t); b.classList.remove('armed'); b.textContent='Delete job'; const id=pc().id; delete PL.jobs[id]; PL.dirty.delete(id);
    try{ await MK_STORE.remove(id); }catch{}
    const rest=Object.values(PL.jobs).sort((a,b)=>(b.updated||0)-(a.updated||0)); if(rest.length){PL.cur=rest[0];PL.isEx=false;}else{PL.cur=pExample();PL.isEx=true;} PL.sel=0; pRenderAll(); pStatus('Job deleted'); });})();
  $('pCopy').addEventListener('click',async()=>{const b=$('pCopy'); try{await navigator.clipboard.writeText(pCopyText()); b.textContent='Copied';}catch{b.textContent='Copy blocked';} setTimeout(()=>b.textContent='Copy cut list',1800);});
  pAcct(); pRenderAll(); pLoad();
}

/* ---- account strip: sign in with an emailed code so jobs save ---- */
let acctStep='email', acctEmail='';
function pAcct(msg){
  const a=$('pAcct'); if(!a) return; const st=MK_STORE;
  if(!st||!st.signIn){ a.hidden=true; return; }
  a.classList.toggle('need',false);
  if(st.user){
    a.innerHTML=`<p>Signed in as <b>${esc(st.user)}</b>. Your jobs save to your account as you work.</p><button class="btn small ghost" type="button" id="pOut">Sign out</button>`;
    $('pOut').onclick=async()=>{ try{ await st.signOut(); }catch{} PL.jobs={}; PL.cur=pExample(); PL.isEx=true; PL.sel=0; acctStep='email'; pAcct(); pRenderAll(); pStatus(''); };
    return;
  }
  if(acctStep==='email'){
    a.innerHTML=`<p><b>Save your jobs.</b> Sign in with your email and we'll send you a one-time code. No password.</p>
      <form id="pAF"><input type="email" id="pAE" placeholder="you@business.com.au" autocomplete="email" required value="${esc(acctEmail)}"><button class="btn primary" type="submit">Email me a code</button>${msg?`<span class="err">${esc(msg)}</span>`:''}</form>`;
    $('pAF').onsubmit=async e=>{ e.preventDefault(); acctEmail=$('pAE').value.trim(); const b=e.target.querySelector('button'); b.disabled=true; b.textContent='Sending…';
      try{ await st.signIn(acctEmail); acctStep='code'; pAcct(); setTimeout(()=>{const i=$('pAC'); i&&i.focus();},50); }catch(err){ pAcct(err.message||'That didn\'t send. Try again.'); } };
  } else {
    a.innerHTML=`<p>We've emailed a code to <b>${esc(acctEmail)}</b>. Type it here.</p>
      <form id="pAF"><input type="text" id="pAC" inputmode="numeric" autocomplete="one-time-code" placeholder="Code" required><button class="btn primary" type="submit">Sign in</button><button class="btn small ghost" type="button" id="pABack">Use a different email</button>${msg?`<span class="err">${esc(msg)}</span>`:''}</form>`;
    $('pABack').onclick=()=>{acctStep='email'; pAcct();};
    $('pAF').onsubmit=async e=>{ e.preventDefault(); const b=e.target.querySelector('button'); b.disabled=true; b.textContent='Checking…';
      try{ await st.verify(acctEmail,$('pAC').value); acctStep='email'; pAcct(); pStatus('Signed in'); await pLoad(); }catch(err){ pAcct(err.message||'That code didn\'t work.'); } };
  }
  if(msg) a.classList.add('need');
}

pInit();
route();

  return () => window.removeEventListener('hashchange', route);
}
