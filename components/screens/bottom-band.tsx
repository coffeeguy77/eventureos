"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

/**
 * Bottom info band for the kiosk viewer.
 *  - Flip clock (classic flap alarm-clock look) in the screen's own time zone.
 *  - Animated weather icon (sun, moon, cloud, rain, storm, snow, fog) + temperature.
 *  - News ticker at a steady pace (pace n = 2n% of the band width per second), with the station
 *    label pinned in its own box so headlines never slide over it.
 * Layout adapts to the band's shape with a container query: on a portrait screen (narrow band) the
 * clock/date/weather sit on top and the ticker runs full width underneath; on a landscape screen
 * everything sits on one row.
 */

export type BandNews = { title: string; source: string };
export type Band = {
  height_pct: number;
  show_weather: boolean;
  show_clock: boolean;
  ticker_pace?: number;
  ticker_speed_s?: number;
  /** Extra % of screen height left empty under the band, for TVs that crop their edges (overscan). */
  safe_bottom_pct?: number;
  timezone?: string;
  news_source_label: string | null;
  /** Uploaded logo shown as a round badge instead of the text label. */
  news_logo_url?: string | null;
  news: BandNews[];
};
export type BandWeather = {
  temp_c: number;
  code: number;
  label: string;
  location_label: string | null;
  is_day?: boolean;
};

const CSS = `
.eb-out{position:absolute;left:0;right:0;bottom:0;overflow:hidden;
  background:linear-gradient(180deg,color-mix(in srgb,var(--bg-low) 80%,#000 20%),color-mix(in srgb,var(--bg-low) 70%,#000 30%));
  border-top:1px solid color-mix(in srgb,var(--accent) 35%,transparent);animation:fadeIn 1000ms ease-out both}
.eb{position:absolute;left:0;right:0;top:0;container-type:size;container-name:band;overflow:hidden;
  font-family:"Inter",system-ui,sans-serif;color:var(--ink)}
.eb-in{position:absolute;inset:0;display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:100%;
  --cardf:58cqh;--icon:80cqh;--temp:46cqh;--small:15cqh;--tickf:34cqh;--pillf:20cqh;--padx:2.2cqw}
.eb-top{display:flex;align-items:center;gap:var(--padx);padding:0 var(--padx);min-width:0}
.eb-date{display:none}
.eb-sp{display:none}
.eb-tick{display:flex;align-items:center;min-width:0;gap:1.4cqw;padding-right:var(--padx);
  border-left:1px solid color-mix(in srgb,var(--accent) 22%,transparent);padding-left:1.4cqw}
@container band (max-aspect-ratio: 12/1){
  .eb-in{grid-template-columns:100%;grid-template-rows:70% 30%;
    --cardf:36cqh;--icon:44cqh;--temp:25cqh;--small:10.5cqh;--tickf:13.5cqh;--pillf:10.5cqh;--padx:3.4cqw}
  .eb-top{justify-content:space-between}
  .eb-tick{border-left:0;border-top:1px solid color-mix(in srgb,var(--accent) 22%,transparent);
    background:color-mix(in srgb,#000 22%,transparent);padding-left:var(--padx)}
  .eb-date{display:flex}
  .eb-in .eb-div{display:block}
}
.eb-div{display:none;flex:0 0 1px;align-self:center;height:56%;background:color-mix(in srgb,var(--ink) 28%,transparent)}
.eb-logo{flex:0 0 auto;height:92%;display:block}
.eb-logo.round{border-radius:50%}
.eb-logo.rect{border-radius:.6cqh}
.eb-sep{flex:0 0 1px;align-self:center;height:52%;background:color-mix(in srgb,var(--ink) 30%,transparent)}
.eb-pill{flex:0 0 auto;font-size:var(--pillf);font-weight:700;line-height:1;padding:.42em .75em;border-radius:.4em;
  background:var(--accent);color:var(--bg-low);white-space:nowrap;letter-spacing:.02em}
.eb-win{flex:1;min-width:0;overflow:hidden;height:100%;display:flex;align-items:center;
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 2.5%,#000 97.5%,transparent);
          mask-image:linear-gradient(90deg,transparent,#000 2.5%,#000 97.5%,transparent)}
.eb-track{display:flex;white-space:nowrap;will-change:transform;animation-name:ebTick;animation-timing-function:linear;animation-iteration-count:infinite}
.eb-item{display:inline-flex;align-items:center;font-size:var(--tickf);font-weight:500;line-height:1;padding-right:1.1em}
.eb-item i{display:inline-block;width:.32em;height:.32em;border-radius:50%;background:var(--accent);margin-right:1.1em;flex:0 0 auto}
@keyframes ebTick{from{transform:translateX(0)}to{transform:translateX(-50%)}}

/* Flip clock */
.fcw{display:flex;align-items:center;gap:.06em;font-size:var(--cardf);font-family:"Oswald","Inter",sans-serif;font-weight:600}
.fc{position:relative;width:1.3em;height:1.16em;perspective:3.2em;color:#f3f3f1;font-variant-numeric:tabular-nums;
  filter:drop-shadow(0 .03em .05em rgba(0,0,0,.55))}
.fc .h{position:absolute;left:0;right:0;height:50%;overflow:hidden;backface-visibility:hidden}
.fc .h.t{top:0;border-radius:.09em .09em 0 0;background:linear-gradient(180deg,#323235,#232326)}
.fc .h.b{bottom:0;border-radius:0 0 .09em .09em;background:linear-gradient(180deg,#1d1d20,#141416)}
.fc .h>span{position:absolute;left:0;right:0;height:200%;display:flex;align-items:center;justify-content:center;line-height:1}
.fc .h.t>span{top:0}
.fc .h.b>span{bottom:0}
.fc .f{z-index:2}
.fc .f.t{transform-origin:50% 100%;animation:fcTop .26s ease-in forwards}
.fc .f.b{transform-origin:50% 0;transform:rotateX(90deg);animation:fcBot .26s .26s ease-out forwards}
.fc .hinge{position:absolute;left:0;right:0;top:calc(50% - .012em);height:.024em;background:rgba(0,0,0,.85);z-index:3;
  box-shadow:0 1px 0 rgba(255,255,255,.06)}
.fc .pin{position:absolute;top:calc(50% - .08em);width:.05em;height:.16em;border-radius:.02em;background:#4a4a4e;z-index:4}
.fc .pin.l{left:-.025em}.fc .pin.r{right:-.025em}
.fcw .col{display:flex;flex-direction:column;justify-content:center;gap:.2em;padding:0 .02em}
.fcw .col i{display:block;width:.1em;height:.1em;border-radius:50%;background:var(--ink)}
.fcw .ap{align-self:flex-end;margin-left:.12em;margin-bottom:.08em;font-family:"Inter",sans-serif;font-size:.2em;font-weight:700;letter-spacing:.04em;color:var(--ink-muted)}
@keyframes fcTop{from{transform:rotateX(0)}to{transform:rotateX(-90deg);filter:brightness(.55)}}
@keyframes fcBot{from{transform:rotateX(90deg);filter:brightness(.55)}to{transform:rotateX(0);filter:brightness(1)}}

.eb-date{align-items:center;line-height:1;white-space:nowrap}
.eb-date b{font-family:"Oswald","Inter",sans-serif;font-weight:500;font-size:var(--temp)}
.eb-date span{font-size:var(--small);color:var(--ink-muted);margin-top:.25em}
.eb-wx{display:flex;align-items:center;gap:.6cqw;white-space:nowrap}
.eb-wx svg{width:var(--icon);height:var(--icon);flex:0 0 auto;overflow:visible}
.eb-wx .tx{display:flex;flex-direction:column;justify-content:center;line-height:1.05}
.eb-wx b{font-family:"Oswald","Inter",sans-serif;font-weight:500;font-size:var(--temp)}
.eb-wx span{font-size:var(--small);color:var(--ink-muted);margin-top:.25em}

/* Weather icon motion */
.wx-spin{transform-origin:32px 32px;animation:wxSpin 14s linear infinite}
.wx-pulse{transform-origin:32px 32px;animation:wxPulse 3.2s ease-in-out infinite}
.wx-drift{animation:wxDrift 6s ease-in-out infinite alternate}
.wx-drift2{animation:wxDrift 7.5s ease-in-out infinite alternate-reverse}
.wx-drop{animation:wxFall 1s linear infinite}
.wx-drip{animation:wxFall 1.6s linear infinite}
.wx-flake{animation:wxSnow 2.8s linear infinite}
.wx-bolt{animation:wxFlash 3.4s linear infinite}
.wx-fog{animation:wxFog 4s ease-in-out infinite alternate}
.wx-tw{animation:wxTw 2.4s ease-in-out infinite}
@keyframes wxSpin{to{transform:rotate(360deg)}}
@keyframes wxPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes wxDrift{from{transform:translateX(-1.6px)}to{transform:translateX(1.6px)}}
@keyframes wxFall{0%{transform:translateY(-3px);opacity:0}15%{opacity:1}100%{transform:translateY(11px);opacity:0}}
@keyframes wxSnow{0%{transform:translate(0,-3px);opacity:0}20%{opacity:1}50%{transform:translate(1.5px,4px)}100%{transform:translate(-1px,11px);opacity:0}}
@keyframes wxFlash{0%,62%,70%,76%,100%{opacity:0}64%,68%,72%,74%{opacity:1}}
@keyframes wxFog{from{transform:translateX(-3px)}to{transform:translateX(3px)}}
@keyframes wxTw{0%,100%{opacity:.25}50%{opacity:1}}
@media (prefers-reduced-motion: reduce){.eb *{animation-duration:0s!important;animation-iteration-count:1!important}}
`;

// ── Flip clock ───────────────────────────────────────────────────────────────────────────────────
function FlipCard({ value, ap }: { value: string; ap?: string }) {
  const [st, setSt] = useState<{ cur: string; prev: string | null; n: number }>({ cur: value, prev: null, n: 0 });
  useEffect(() => {
    if (value === st.cur) return;
    setSt((s) => ({ cur: value, prev: s.cur, n: s.n + 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  useEffect(() => {
    if (st.prev === null) return;
    const t = setTimeout(() => setSt((s) => ({ ...s, prev: null })), 560);
    return () => clearTimeout(t);
  }, [st.n, st.prev]);
  const flipping = st.prev !== null;
  return (
    <div className="fc">
      <div className="h t"><span>{st.cur}</span></div>
      <div className="h b"><span>{flipping ? st.prev : st.cur}</span></div>
      {flipping && <div key={`t${st.n}`} className="h t f"><span>{st.prev}</span></div>}
      {flipping && <div key={`b${st.n}`} className="h b f"><span>{st.cur}</span></div>}
      <div className="hinge" />
      <div className="pin l" />
      <div className="pin r" />
      {ap && <div className="ap">{ap}</div>}
    </div>
  );
}

function useZonedNow(tz: string) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return useMemo(() => {
    const parts = (opts: Intl.DateTimeFormatOptions) => {
      try {
        return new Intl.DateTimeFormat("en-AU", { timeZone: tz, ...opts }).formatToParts(now);
      } catch {
        return new Intl.DateTimeFormat("en-AU", opts).formatToParts(now);
      }
    };
    const p = parts({ hour: "numeric", minute: "2-digit", hour12: true, weekday: "long", day: "numeric", month: "long" });
    const get = (t: string) => p.find((x) => x.type === t)?.value ?? "";
    const ap = get("dayPeriod").replace(/\./g, "").toUpperCase();
    return { hour: get("hour"), minute: get("minute").padStart(2, "0"), ap: ap.startsWith("P") ? "PM" : "AM", weekday: get("weekday"), date: `${get("day")} ${get("month")}` };
  }, [now, tz]);
}

// ── Weather icon ─────────────────────────────────────────────────────────────────────────────────
type Kind = "sun" | "moon" | "partly" | "partly-night" | "cloud" | "fog" | "drizzle" | "rain" | "snow" | "storm";
export function weatherKind(code: number, isDay = true): Kind {
  if (code === 0) return isDay ? "sun" : "moon";
  if (code === 1 || code === 2) return isDay ? "partly" : "partly-night";
  if (code === 3) return "cloud";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "cloud";
}

const CLOUD = "M17 50h29a10 10 0 0 0 1.5-19.9A14 14 0 0 0 20.6 27 11.5 11.5 0 0 0 17 50z";

function Cloud({ fill = "#EEF1F6", dy = 0, cls = "wx-drift", scale = 1, dx = 0 }: { fill?: string; dy?: number; cls?: string; scale?: number; dx?: number }) {
  return (
    <g transform={`translate(${dx} ${dy}) translate(32 38) scale(${scale}) translate(-32 -38)`}>
      <g className={cls}>
        <path d={CLOUD} fill={fill} stroke="rgba(0,0,0,.18)" strokeWidth="1" />
      </g>
    </g>
  );
}

function Sun({ x = 32, y = 32, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x - 32 * s} ${y - 32 * s}) scale(${s})`}>
      <g className="wx-spin">
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1="32" y1="9" x2="32" y2="15" stroke="#FFC845" strokeWidth="3.4" strokeLinecap="round" transform={`rotate(${i * 45} 32 32)`} />
        ))}
      </g>
      <circle className="wx-pulse" cx="32" cy="32" r="11" fill="#FFC845" />
    </g>
  );
}

function Moon({ x = 32, y = 32, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x - 32 * s} ${y - 32 * s}) scale(${s})`}>
      <path d="M38 14a18 18 0 1 0 12 30A15 15 0 0 1 38 14z" fill="#F3E6B6" />
      <circle className="wx-tw" cx="16" cy="16" r="1.6" fill="#F3E6B6" />
      <circle className="wx-tw" style={{ animationDelay: "1.1s" }} cx="52" cy="22" r="1.3" fill="#F3E6B6" />
    </g>
  );
}

function Drops({ n, cls, color, len, delayStep }: { n: number; cls: string; color: string; len: number; delayStep: number }) {
  const xs = n === 3 ? [24, 32, 40] : [22, 29, 36, 43];
  return (
    <g>
      {xs.slice(0, n).map((x, i) => (
        <line key={x} className={cls} style={{ animationDelay: `${i * delayStep}s` }} x1={x} y1="50" x2={x - 2} y2={50 + len} stroke={color} strokeWidth="2.6" strokeLinecap="round" />
      ))}
    </g>
  );
}

export function WeatherGlyph({ code, isDay = true }: { code: number; isDay?: boolean }) {
  const k = weatherKind(code, isDay);
  return (
    <svg viewBox="0 0 64 64" aria-hidden>
      {k === "sun" && <Sun />}
      {k === "moon" && <Moon />}
      {k === "partly" && (<><Sun x={24} y={24} s={0.72} /><Cloud dy={4} dx={4} /></>)}
      {k === "partly-night" && (<><Moon x={24} y={24} s={0.7} /><Cloud dy={4} dx={4} /></>)}
      {k === "cloud" && (<><Cloud fill="#AEB7C6" dx={7} dy={-7} scale={0.8} cls="wx-drift2" /><Cloud /></>)}
      {k === "fog" && (
        <>
          <Cloud dy={-6} />
          <g className="wx-fog"><line x1="14" y1="52" x2="44" y2="52" stroke="#C9D0DB" strokeWidth="3" strokeLinecap="round" /></g>
          <g className="wx-fog" style={{ animationDelay: "-2s" }}><line x1="22" y1="58" x2="52" y2="58" stroke="#C9D0DB" strokeWidth="3" strokeLinecap="round" /></g>
        </>
      )}
      {k === "drizzle" && (<><Drops n={3} cls="wx-drip" color="#7CC3FF" len={4} delayStep={0.5} /><Cloud dy={-8} /></>)}
      {k === "rain" && (<><Drops n={4} cls="wx-drop" color="#5AAEFF" len={7} delayStep={0.25} /><Cloud dy={-8} fill="#DDE3EC" /></>)}
      {k === "snow" && (
        <>
          {[22, 32, 42].map((x, i) => (
            <circle key={x} className="wx-flake" style={{ animationDelay: `${i * 0.9}s` }} cx={x} cy="51" r="2.3" fill="#FFFFFF" />
          ))}
          <Cloud dy={-8} />
        </>
      )}
      {k === "storm" && (
        <>
          <Drops n={3} cls="wx-drop" color="#5AAEFF" len={6} delayStep={0.33} />
          <Cloud dy={-8} fill="#8F99AA" />
          <polygon className="wx-bolt" points="34,36 26,50 32,50 28,62 40,45 33,45 37,36" fill="#FFD23F" />
        </>
      )}
    </svg>
  );
}

// ── News logo badge ──────────────────────────────────────────────────────────────────────────────
/**
 * Draws the logo onto a canvas at exactly the pixel size the TV shows it, shrinking in halving steps
 * with high-quality smoothing. A plain <img> inside the rotated kiosk stage gets a fast, rough
 * downscale in Chrome, which turns small lettering jagged. Square logos show round; any other shape
 * keeps its proportions (a wide wordmark gets the most readable text).
 */
function LogoBadge({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const i = new Image();
    i.decoding = "async";
    i.onload = () => setImg(i);
    i.src = src;
    return () => {
      i.onload = null;
    };
  }, [src]);

  const ratio = img ? img.naturalWidth / img.naturalHeight : 1;
  const round = Math.abs(ratio - 1) < 0.06;

  useLayoutEffect(() => {
    const c = ref.current;
    if (!c || !img) return;
    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const h = Math.max(1, Math.round(c.offsetHeight * dpr));
      const w = Math.max(1, Math.round(h * ratio));
      let source: CanvasImageSource = img;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      // Halve until within 2× of the target, then one final high-quality draw.
      while (sw / 2 > w && sh / 2 > h) {
        const t = document.createElement("canvas");
        t.width = Math.round(sw / 2);
        t.height = Math.round(sh / 2);
        const tx = t.getContext("2d");
        if (!tx) break;
        tx.imageSmoothingEnabled = true;
        tx.imageSmoothingQuality = "high";
        tx.drawImage(source, 0, 0, t.width, t.height);
        source = t;
        sw = t.width;
        sh = t.height;
      }
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(source, 0, 0, w, h);
    };
    draw();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(draw) : null;
    ro?.observe(c);
    return () => ro?.disconnect();
  }, [img, ratio]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={alt}
      className={`eb-logo ${round ? "round" : "rect"}`}
      style={{ aspectRatio: String(ratio), visibility: img ? "visible" : "hidden" }}
    />
  );
}

// ── Band ─────────────────────────────────────────────────────────────────────────────────────────
export function BottomBand({ band, weather }: { band: Band; weather: BandWeather | null }) {
  const tz = band.timezone || "Australia/Sydney";
  const now = useZonedNow(tz);
  const pace = Math.max(1, Math.min(10, band.ticker_pace ?? 3));
  const safe = Math.max(0, Math.min(10, band.safe_bottom_pct ?? 0));

  // Re-key on the headline text only, so a 7-second poll with the same news doesn't restart the scroll.
  const newsKey = (band.news ?? []).map((n) => n.title).join("\u0001");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const items = useMemo(() => band.news ?? [], [newsKey]);

  const hasWeather = band.show_weather && !!weather;
  const hasClock = band.show_clock;
  const hasNews = items.length > 0;

  const bandRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [duration, setDuration] = useState<number | null>(null);

  // Steady pace: distance of one loop (half the doubled track) ÷ (2·pace % of band width per second).
  useLayoutEffect(() => {
    const measure = () => {
      const b = bandRef.current;
      const t = trackRef.current;
      if (!b || !t) return;
      const half = t.scrollWidth / 2;
      const pxPerSec = b.offsetWidth * 0.02 * pace;
      if (half <= 0 || pxPerSec <= 0) return;
      const d = half / pxPerSec;
      setDuration((prev) => (prev && Math.abs(prev - d) / d < 0.03 ? prev : d));
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && bandRef.current) ro.observe(bandRef.current);
    // Web fonts change the text width once they arrive.
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro?.disconnect();
  }, [newsKey, pace]);

  const place = weather ? (weather.location_label || weather.label) : "";
  const [dd, mon] = now.date.split(" ");
  const shortDate = `${now.weekday.slice(0, 3)} ${dd} ${(mon ?? "").slice(0, 3)}`;

  return (
    <div className="eb-out" style={{ height: `${band.height_pct + safe}%` }}>
    <div ref={bandRef} className="eb" style={{ height: `${(band.height_pct / (band.height_pct + safe)) * 100}%` }}>
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@500;700&family=Oswald:wght@500;600&display=swap" precedence="default" />
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="eb-in" style={!hasNews || !(hasClock || hasWeather) ? { gridTemplateRows: "100%", gridTemplateColumns: "100%" } : undefined}>
        {(hasClock || hasWeather) && (
          <div className="eb-top">
            {hasWeather && weather && (
              <div className="eb-wx">
                <WeatherGlyph code={weather.code} isDay={weather.is_day !== false} />
                <div className="tx">
                  <b>{Math.round(weather.temp_c)}°C</b>
                  {place && <span>{place}</span>}
                </div>
              </div>
            )}
            {hasClock && hasWeather && <div className="eb-div" />}
            {hasClock && (
              <div className="eb-date">
                <b>{shortDate}</b>
              </div>
            )}
            {hasClock && <div className="eb-div" />}
            {hasClock && (
              <div className="fcw" aria-label={`${now.hour}:${now.minute} ${now.ap}`}>
                <FlipCard value={now.hour} />
                <span className="col" aria-hidden><i /><i /></span>
                <FlipCard value={now.minute} />
                <span className="ap">{now.ap}</span>
              </div>
            )}
          </div>
        )}
        {hasNews && (
          <div className="eb-tick">
            {band.news_logo_url ? (
              <LogoBadge src={band.news_logo_url} alt={band.news_source_label ?? "News"} />
            ) : (
              band.news_source_label && <div className="eb-pill">{band.news_source_label}</div>
            )}
            {(band.news_logo_url || band.news_source_label) && <div className="eb-sep" />}
            <div className="eb-win">
              <div
                key={newsKey}
                ref={trackRef}
                className="eb-track"
                style={{ animationDuration: `${duration ?? 120}s`, visibility: duration ? "visible" : "hidden" }}
              >
                {[...items, ...items].map((item, i) => (
                  <span key={i} className="eb-item">
                    <i />
                    {item.title}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </div>
  );
}
