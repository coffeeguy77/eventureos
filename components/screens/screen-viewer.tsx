"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { VIEWER_POLL_MS } from "@/lib/screens/core";
import type { DisplayMenu, DisplaySlide } from "@/lib/screens/menu";

type Orientation = "landscape" | "portrait";
type Rotation = 0 | 90 | 180 | 270;
type Mode = "image" | "menu";
type QrPos = "bottom-right" | "bottom-left" | "top-right" | "top-left";
type Qr = { url: string; label: string | null; position: QrPos; svg: string };
type ClockCfg = { show: boolean; timezone: string };

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Theme — deep warm charcoal, cream type. Everything references these so a future theme picker is
// a one-file swap. Variables are CSS-custom-properties so the keyframes can read them too.
// ────────────────────────────────────────────────────────────────────────────────────────────────
const THEME = {
  bg: "#1a1410",
  bgHigh: "#2a1f17",
  bgLow: "#0f0b08",
  ink: "#f4ecdc",
  inkMuted: "#c8baa0",
  inkFaint: "#8a7a64",
  accent: "#d4a574",
  accentHot: "#e8b981",
  danger: "#c45a5a",
  success: "#8fb37c",
};

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Main viewer component.
// ────────────────────────────────────────────────────────────────────────────────────────────────
export function ScreenViewer({
  token,
  name,
  orientation,
  initialRotate,
  initialMode,
  initialImageUrl,
  initialPlaylist,
  initialMenu,
  initialClock,
  initialQr,
  initialUpdatedAt,
  initialBuild,
}: {
  token: string;
  name: string;
  orientation: Orientation;
  initialRotate: Rotation;
  initialMode: Mode;
  initialImageUrl: string | null;
  initialPlaylist: DisplaySlide[];
  initialMenu: DisplayMenu | null;
  initialClock: ClockCfg;
  initialQr: Qr | null;
  initialUpdatedAt: string;
  initialBuild: string;
}) {
  const [rotate, setRotate] = useState<Rotation>(initialRotate);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [imageUrl, setImageUrl] = useState<string | null>(initialImageUrl);
  const [playlist, setPlaylist] = useState<DisplaySlide[]>(initialPlaylist);
  const [menu, setMenu] = useState<DisplayMenu | null>(initialMenu);
  const [clock, setClock] = useState<ClockCfg>(initialClock);
  const [qr, setQr] = useState<Qr | null>(initialQr);

  const lastSeen = useRef<string>(initialUpdatedAt);
  const myBuild = useRef<string>(initialBuild);
  const inFlight = useRef<AbortController | null>(null);

  const poll = useCallback(async () => {
    inFlight.current?.abort();
    const ac = new AbortController();
    inFlight.current = ac;
    try {
      const r = await fetch(`/api/screens/current/${encodeURIComponent(token)}`, {
        cache: "no-store",
        signal: ac.signal,
      });
      if (!r.ok) return;
      const d = (await r.json()) as {
        rotate: Rotation;
        mode: Mode;
        image_url: string | null;
        playlist: DisplaySlide[];
        menu: DisplayMenu | null;
        show_clock: boolean;
        clock_timezone: string;
        qr: Qr | null;
        build: string;
        updated_at: string;
      };
      // New deploy on the server → reload so the kiosk picks up new viewer code without SSH.
      if (d.build && d.build !== myBuild.current) {
        window.location.reload();
        return;
      }
      if (d.updated_at === lastSeen.current) return;
      lastSeen.current = d.updated_at;
      if (d.rotate !== rotate) setRotate(d.rotate);
      if (d.mode !== mode) setMode(d.mode);
      if (d.image_url !== imageUrl) setImageUrl(d.image_url);
      setPlaylist(d.playlist ?? []);
      setMenu(d.menu);
      setClock({ show: d.show_clock, timezone: d.clock_timezone });
      setQr(d.qr);
    } catch {
      // Swallow — next tick will try again.
    }
  }, [token, rotate, mode, imageUrl]);

  useEffect(() => {
    const t = setInterval(poll, VIEWER_POLL_MS);
    return () => {
      clearInterval(t);
      inFlight.current?.abort();
    };
  }, [poll]);

  // Apply rotation using the same technique as before — swap viewport dims for 90°/270°.
  const rotatedStyle = useMemo((): React.CSSProperties => {
    if (rotate === 90 || rotate === 270) {
      return {
        position: "fixed",
        top: "50vh",
        left: "50vw",
        width: "100vh",
        height: "100vw",
        transform: `translate(-50%, -50%) rotate(${rotate}deg)`,
        transformOrigin: "center",
        background: THEME.bg,
        overflow: "hidden",
      };
    }
    return {
      position: "fixed",
      inset: 0,
      transform: `rotate(${rotate}deg)`,
      background: THEME.bg,
      overflow: "hidden",
    };
  }, [rotate]);

  void orientation;

  return (
    <div
      style={{
        ...rotatedStyle,
        cursor: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
        color: THEME.ink,
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif',
      }}
    >
      <ViewerKeyframes />
      <BgGradient />

      {mode === "image" ? (
        <ImageMode
          imageUrl={imageUrl}
          playlist={playlist}
          name={name}
        />
      ) : (
        <MenuMode menu={menu} name={name} />
      )}

      {clock.show && <ClockOverlay timezone={clock.timezone} />}
      {qr && <QrOverlay qr={qr} />}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Background — a very slow radial gradient that gently drifts. Keeps the screen feeling alive even
// when nothing changes, without being distracting at the counter.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function BgGradient() {
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(1200px 800px at 30% 20%, ${THEME.bgHigh}, ${THEME.bg} 60%, ${THEME.bgLow} 100%)`,
        animation: "bgDrift 32s ease-in-out infinite alternate",
        pointerEvents: "none",
      }}
    />
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Image mode — single image or playlist with crossfade.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ImageMode({
  imageUrl,
  playlist,
  name,
}: {
  imageUrl: string | null;
  playlist: DisplaySlide[];
  name: string;
}) {
  // Build the actual list of slides to render. If a playlist exists, use that; otherwise fall back
  // to the single current image (so existing TVs with no playlist keep working unchanged).
  const slides: DisplaySlide[] = useMemo(() => {
    if (playlist && playlist.length > 0) return playlist;
    if (imageUrl) return [{ image_url: imageUrl, duration_ms: 60_000 }];
    return [];
  }, [playlist, imageUrl]);

  const [idx, setIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [fading, setFading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset to first slide whenever the slide list identity changes meaningfully.
  const slidesKey = useMemo(() => slides.map((s) => s.image_url).join("|"), [slides]);
  useEffect(() => {
    setIdx(0);
    setPrevIdx(null);
    setFading(false);
  }, [slidesKey]);

  // Schedule the next slide change based on the current slide's duration.
  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (slides.length <= 1) return;
    const d = Math.max(2000, slides[idx]?.duration_ms ?? 10000);
    timerRef.current = setTimeout(() => {
      setPrevIdx(idx);
      setIdx((i) => (i + 1) % slides.length);
      setFading(true);
      setTimeout(() => {
        setFading(false);
        setPrevIdx(null);
      }, 900);
    }, d);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [idx, slides]);

  if (slides.length === 0) {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          color: THEME.inkFaint,
          fontFamily: "ui-monospace, Menlo, monospace",
          fontSize: "1.2vw",
          letterSpacing: "0.08em",
          textAlign: "center",
          lineHeight: 1.6,
        }}
      >
        <div>
          <div style={{ color: THEME.inkMuted, fontSize: "1.6vw", marginBottom: "1vh" }}>{name}</div>
          <div style={{ opacity: 0.7 }}>no image yet · upload one in EventureOS</div>
        </div>
      </div>
    );
  }

  const imgStyle: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: "contain",
    objectPosition: "center",
  };

  return (
    <>
      {prevIdx !== null && (
        <img
          src={slides[prevIdx].image_url}
          alt=""
          draggable={false}
          style={{ ...imgStyle, opacity: fading ? 0 : 1, transition: "opacity 900ms ease" }}
        />
      )}
      <img
        src={slides[idx].image_url}
        alt={name}
        draggable={false}
        style={{ ...imgStyle, opacity: 1, transition: "opacity 900ms ease" }}
      />
    </>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Menu mode — section grid with staggered entrance + per-row pulse on change.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function MenuMode({ menu, name }: { menu: DisplayMenu | null; name: string }) {
  // Track which item ids changed since last render so we can pulse just those rows. The pulse is
  // driven by re-mounting the <li> via a changing React key, which restarts the pulse animation.
  const prevItemFingerprints = useRef<Map<string, string>>(new Map());
  const [pulseTick, setPulseTick] = useState<Map<string, number>>(new Map());

  useEffect(() => {
    if (!menu) return;
    const next = new Map<string, string>();
    const changed: string[] = [];
    for (const section of menu.sections) {
      for (const item of section.items) {
        const fp = itemFingerprint(item);
        next.set(item.id, fp);
        const prev = prevItemFingerprints.current.get(item.id);
        if (prev !== undefined && prev !== fp) changed.push(item.id);
      }
    }
    prevItemFingerprints.current = next;
    if (changed.length > 0) {
      setPulseTick((m) => {
        const copy = new Map(m);
        for (const id of changed) copy.set(id, (copy.get(id) ?? 0) + 1);
        return copy;
      });
    }
  }, [menu]);

  if (!menu || menu.sections.length === 0) {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          padding: "6vh 6vw",
          textAlign: "center",
          lineHeight: 1.6,
        }}
      >
        <div>
          <div
            style={{
              fontFamily: '"Fraunces", "Playfair Display", Georgia, serif',
              fontSize: "4vw",
              color: THEME.accent,
              letterSpacing: "0.02em",
              fontWeight: 300,
            }}
          >
            {name}
          </div>
          <div
            style={{
              marginTop: "2vh",
              color: THEME.inkFaint,
              fontSize: "1.3vw",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            menu is empty · add sections in EventureOS
          </div>
        </div>
      </div>
    );
  }

  const leftSections = menu.sections.filter((s) => s.column_index === 0);
  const rightSections = menu.sections.filter((s) => s.column_index === 1);
  const useTwoColumns = rightSections.length > 0;

  let delayCounter = 0;
  const nextDelay = () => {
    const d = delayCounter;
    delayCounter += 1;
    return d;
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        padding: "3.5vh 4vw 4vh 4vw",
        overflow: "hidden",
      }}
    >
      {menu.heading && (
        <div
          style={{
            fontFamily: '"Fraunces", "Playfair Display", Georgia, serif',
            fontSize: "3.2vw",
            color: THEME.accent,
            fontWeight: 400,
            letterSpacing: "0.01em",
            marginBottom: "1.2vh",
            animation: "menuRise 650ms cubic-bezier(.2,.8,.2,1) both",
          }}
        >
          {menu.heading}
        </div>
      )}
      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: useTwoColumns ? "1fr 1fr" : "1fr",
          gap: "2vw",
          minHeight: 0,
        }}
      >
        <MenuColumn
          sections={leftSections}
          sizeLabels={menu.size_labels}
          showSizes={menu.show_sizes}
          pulseTick={pulseTick}
          nextDelay={nextDelay}
        />
        {useTwoColumns && (
          <MenuColumn
            sections={rightSections}
            sizeLabels={menu.size_labels}
            showSizes={menu.show_sizes}
            pulseTick={pulseTick}
            nextDelay={nextDelay}
          />
        )}
      </div>
      {menu.footer_note && (
        <div
          style={{
            marginTop: "1.6vh",
            color: THEME.inkFaint,
            fontSize: "1vw",
            fontStyle: "italic",
            textAlign: "center",
            opacity: 0,
            animation: `menuRise 650ms cubic-bezier(.2,.8,.2,1) ${delayCounter * 60}ms both`,
          }}
        >
          {menu.footer_note}
        </div>
      )}
    </div>
  );
}

function MenuColumn({
  sections,
  sizeLabels,
  showSizes,
  pulseTick,
  nextDelay,
}: {
  sections: DisplayMenu["sections"];
  sizeLabels: DisplayMenu["size_labels"];
  showSizes: boolean;
  pulseTick: Map<string, number>;
  nextDelay: () => number;
}) {
  // Does any item in this column have a size-priced row? If yes, lay the column out with a size
  // header above each section. If no, we can skip the size header entirely.
  const columnHasSizes =
    showSizes &&
    sections.some((s) => s.items.some((i) => i.price_small !== null || i.price_regular !== null || i.price_large !== null));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2.4vh", minHeight: 0 }}>
      {sections.map((section) => {
        const sectionDelay = nextDelay() * 80;
        return (
          <section
            key={section.id}
            style={{
              opacity: 0,
              animation: `menuRise 650ms cubic-bezier(.2,.8,.2,1) ${sectionDelay}ms both`,
            }}
          >
            <header
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: "1vw",
                borderBottom: `2px solid ${THEME.accent}22`,
                paddingBottom: "0.6vh",
                marginBottom: "0.6vh",
              }}
            >
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontFamily: '"Fraunces", "Playfair Display", Georgia, serif',
                    fontSize: "1.9vw",
                    fontWeight: 400,
                    color: THEME.accent,
                    letterSpacing: "0.02em",
                  }}
                >
                  {section.title}
                </h2>
                {section.subtitle && (
                  <div
                    style={{
                      marginTop: "0.2vh",
                      fontSize: "0.9vw",
                      color: THEME.inkFaint,
                      fontStyle: "italic",
                    }}
                  >
                    {section.subtitle}
                  </div>
                )}
              </div>
              {columnHasSizes && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(3.5vw, auto))",
                    columnGap: "1.2vw",
                    fontSize: "0.85vw",
                    textTransform: "uppercase",
                    letterSpacing: "0.12em",
                    color: THEME.inkFaint,
                    textAlign: "right",
                  }}
                >
                  <span>{sizeLabels[0]}</span>
                  <span>{sizeLabels[1]}</span>
                  <span>{sizeLabels[2]}</span>
                </div>
              )}
            </header>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {section.items.map((item, i) => {
                const itemDelay = nextDelay() * 40 + sectionDelay + 120;
                const tick = pulseTick.get(item.id) ?? 0;
                return (
                  <MenuItemRow
                    key={`${item.id}:${tick}`}
                    item={item}
                    showSizes={showSizes && columnHasSizes}
                    delayMs={itemDelay}
                    isFirst={i === 0}
                    shouldPulse={tick > 0}
                  />
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function MenuItemRow({
  item,
  showSizes,
  delayMs,
  isFirst,
  shouldPulse,
}: {
  item: DisplayMenu["sections"][number]["items"][number];
  showSizes: boolean;
  delayMs: number;
  isFirst: boolean;
  shouldPulse: boolean;
}) {
  const soldOut = item.is_sold_out;
  const featured = item.is_featured;

  const hasSizes = item.price_small !== null || item.price_regular !== null || item.price_large !== null;

  return (
    <li
      style={{
        display: "grid",
        gridTemplateColumns: showSizes
          ? "1fr repeat(3, minmax(3.5vw, auto))"
          : "1fr auto",
        alignItems: "baseline",
        columnGap: "1.2vw",
        padding: "0.75vh 0",
        borderTop: isFirst ? "none" : `1px solid ${THEME.ink}10`,
        opacity: 0,
        animation: `menuRise 520ms cubic-bezier(.2,.8,.2,1) ${delayMs}ms both${shouldPulse ? ", pricePulse 1800ms ease-out 0ms 1" : ""}`,
        // Pulse target: the whole row lights up briefly to draw the eye to a changed price.
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "0.1vh", minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "0.6vw",
            flexWrap: "wrap",
            minWidth: 0,
          }}
        >
          <span
            style={{
              fontSize: "1.45vw",
              fontWeight: featured ? 600 : 500,
              color: soldOut ? THEME.inkFaint : THEME.ink,
              letterSpacing: "0.01em",
              textDecoration: soldOut ? "line-through" : "none",
            }}
          >
            {item.name}
          </span>
          {featured && (
            <span
              style={{
                fontSize: "0.7vw",
                textTransform: "uppercase",
                letterSpacing: "0.15em",
                color: THEME.bg,
                background: THEME.accent,
                padding: "0.2vh 0.5vw",
                borderRadius: "2px",
                fontWeight: 700,
              }}
            >
              Featured
            </span>
          )}
          {soldOut && (
            <span
              style={{
                fontSize: "0.7vw",
                textTransform: "uppercase",
                letterSpacing: "0.15em",
                color: THEME.danger,
                border: `1px solid ${THEME.danger}66`,
                padding: "0.15vh 0.5vw",
                borderRadius: "2px",
              }}
            >
              Sold out
            </span>
          )}
        </div>
        {item.subtitle && (
          <span
            style={{
              fontSize: "0.9vw",
              color: THEME.inkFaint,
              fontStyle: "italic",
              textDecoration: soldOut ? "line-through" : "none",
            }}
          >
            {item.subtitle}
          </span>
        )}
      </div>
      {showSizes && hasSizes ? (
        <>
          <PriceCell n={item.price_small} soldOut={soldOut} />
          <PriceCell n={item.price_regular} soldOut={soldOut} />
          <PriceCell n={item.price_large} soldOut={soldOut} />
        </>
      ) : showSizes ? (
        // Section uses size columns but this item is flat-priced: span the three columns with one price.
        <div style={{ gridColumn: "span 3", textAlign: "right" }}>
          <Price n={item.flat_price} soldOut={soldOut} />
        </div>
      ) : (
        <Price n={item.flat_price ?? item.price_regular ?? item.price_small ?? item.price_large} soldOut={soldOut} />
      )}
    </li>
  );
}

function Price({ n, soldOut }: { n: number | null; soldOut: boolean }) {
  if (n === null) return <span />;
  return (
    <span
      style={{
        fontSize: "1.45vw",
        fontVariantNumeric: "tabular-nums",
        fontWeight: 600,
        color: soldOut ? THEME.inkFaint : THEME.accent,
        textDecoration: soldOut ? "line-through" : "none",
      }}
    >
      {formatPrice(n)}
    </span>
  );
}

function PriceCell({ n, soldOut }: { n: number | null; soldOut: boolean }) {
  return (
    <span
      style={{
        fontSize: "1.3vw",
        fontVariantNumeric: "tabular-nums",
        fontWeight: 600,
        color: n === null ? "transparent" : soldOut ? THEME.inkFaint : THEME.accent,
        textAlign: "right",
        textDecoration: soldOut ? "line-through" : "none",
      }}
    >
      {n === null ? "—" : formatPrice(n)}
    </span>
  );
}

// Keep in sync with lib/screens/menu.ts formatPrice — duplicated here to avoid a dynamic import
// in the tiny Chromium-kiosk bundle.
function formatPrice(n: number): string {
  if (Number.isInteger(n)) return `$${n}`;
  return `$${n.toFixed(2)}`;
}

function itemFingerprint(item: DisplayMenu["sections"][number]["items"][number]): string {
  return [
    item.name,
    item.subtitle ?? "",
    item.price_small ?? "",
    item.price_regular ?? "",
    item.price_large ?? "",
    item.flat_price ?? "",
    item.is_featured ? "F" : "",
    item.is_sold_out ? "S" : "",
  ].join("|");
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Overlays — clock + QR. Positioned absolutely over whichever mode is rendering.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ClockOverlay({ timezone }: { timezone: string }) {
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const fmt = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-AU", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: timezone,
      });
    } catch {
      return new Intl.DateTimeFormat("en-AU", { hour: "numeric", minute: "2-digit", hour12: true });
    }
  }, [timezone]);

  const dayFmt = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-AU", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: timezone,
      });
    } catch {
      return new Intl.DateTimeFormat("en-AU", { weekday: "long", day: "numeric", month: "long" });
    }
  }, [timezone]);

  return (
    <div
      style={{
        position: "absolute",
        top: "2.5vh",
        right: "3vw",
        textAlign: "right",
        color: THEME.inkMuted,
        animation: "fadeIn 1200ms ease-out 400ms both",
      }}
    >
      <div
        style={{
          fontSize: "1.8vw",
          fontWeight: 400,
          letterSpacing: "0.02em",
          fontVariantNumeric: "tabular-nums",
          fontFamily: '"Fraunces", "Playfair Display", Georgia, serif',
          color: THEME.ink,
        }}
      >
        {fmt.format(now)}
      </div>
      <div
        style={{
          marginTop: "0.2vh",
          fontSize: "0.75vw",
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: THEME.inkFaint,
        }}
      >
        {dayFmt.format(now)}
      </div>
    </div>
  );
}

function QrOverlay({ qr }: { qr: Qr }) {
  const [vert, horiz] = qr.position.split("-") as ["bottom" | "top", "right" | "left"];
  const anchor: React.CSSProperties = {
    [vert]: "3vh",
    [horiz]: "3vw",
  };
  return (
    <div
      style={{
        position: "absolute",
        ...anchor,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "0.5vh",
        padding: "1vh 1vw",
        background: `${THEME.ink}f0`,
        borderRadius: "0.6vw",
        boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
        animation: "fadeIn 1200ms ease-out 400ms both",
      }}
    >
      <div
        style={{ width: "9vw", height: "9vw" }}
        // The SVG is generated server-side by the qrcode package — trusted content, inlined so the
        // kiosk doesn't need to download any extra JS to render it.
        dangerouslySetInnerHTML={{ __html: qr.svg }}
      />
      {qr.label && (
        <div
          style={{
            fontSize: "0.85vw",
            color: THEME.bg,
            fontWeight: 600,
            letterSpacing: "0.04em",
            textAlign: "center",
            maxWidth: "9vw",
            lineHeight: 1.2,
          }}
        >
          {qr.label}
        </div>
      )}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Shared keyframes. Inlined once at the top of the viewer so every element can reference them.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ViewerKeyframes() {
  const css = `
    @keyframes menuRise {
      0%   { opacity: 0; transform: translateY(14px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes pricePulse {
      0%   { background-color: ${THEME.accent}00; }
      14%  { background-color: ${THEME.accent}44; }
      100% { background-color: ${THEME.accent}00; }
    }
    @keyframes fadeIn {
      0%   { opacity: 0; }
      100% { opacity: 1; }
    }
    @keyframes bgDrift {
      0%   { background-position: 0% 0%; }
      100% { background-position: 100% 100%; }
    }
  `;
  // eslint-disable-next-line react/no-danger
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
