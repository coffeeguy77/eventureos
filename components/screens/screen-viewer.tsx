"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { VIEWER_POLL_MS } from "@/lib/screens/core";
import type { DisplayMenu, DisplaySlide } from "@/lib/screens/menu";
import type { DisplayDirectoryEntry } from "@/lib/screens/directory";
import { getTheme, type ThemeKey } from "@/lib/screens/themes";
import type { DisplayFeed, FeedKind } from "@/lib/screens/feeds";
import type { DisplayPulse, PulseKind } from "@/lib/screens/pulses";

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Shared types
// ────────────────────────────────────────────────────────────────────────────────────────────────
type Orientation = "landscape" | "portrait";
type Rotation = 0 | 90 | 180 | 270;
type Mode = "image" | "menu" | "directory";
type QrPos = "bottom-right" | "bottom-left" | "top-right" | "top-left";
type Qr = { url: string; label: string | null; position: QrPos; svg: string };
type ClockCfg = { show: boolean; timezone: string };
type WeatherData = { temp_c: number; code: number; label: string; location_label: string | null };
type CountdownPos = "top-left" | "top-right" | "bottom-left" | "bottom-right" | "top-centre" | "bottom-centre";
type Countdown = { label: string; target_at: string; position: CountdownPos };
type DirectoryCfg = { entries_per_page: number; page_duration_ms: number };
type BandNews = { title: string; source: string };
type Band = {
  height_pct: number;
  show_weather: boolean;
  show_clock: boolean;
  ticker_speed_s: number;
  news_source_label: string | null;
  news: BandNews[];
};

// Playlist slide shape when media_type is included on the row (from /api). We keep DisplaySlide as the
// primary type and add media_type optional for backwards-compatibility with prior migrations.
type Slide = DisplaySlide & { media_type?: "image" | "video" };

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Main viewer
// ────────────────────────────────────────────────────────────────────────────────────────────────
export function ScreenViewer({
  token,
  name,
  orientation,
  initialRotate,
  initialMode,
  initialTheme,
  initialImageUrl,
  initialPlaylist,
  initialMenu,
  initialDirectory,
  initialDirectoryCfg,
  initialClock,
  initialQr,
  initialWeather,
  initialCountdown,
  initialFeeds,
  initialPulses,
  initialBand,
  initialUpdatedAt,
  initialBuild,
}: {
  token: string;
  name: string;
  orientation: Orientation;
  initialRotate: Rotation;
  initialMode: Mode;
  initialTheme: string;
  initialImageUrl: string | null;
  initialPlaylist: Slide[];
  initialMenu: DisplayMenu | null;
  initialDirectory: DisplayDirectoryEntry[];
  initialDirectoryCfg: DirectoryCfg;
  initialClock: ClockCfg;
  initialQr: Qr | null;
  initialWeather: WeatherData | null;
  initialCountdown: Countdown | null;
  initialFeeds: DisplayFeed[];
  initialPulses: DisplayPulse[];
  initialBand: Band | null;
  initialUpdatedAt: string;
  initialBuild: string;
}) {
  const [rotate, setRotate] = useState<Rotation>(initialRotate);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [themeKey, setThemeKey] = useState<string>(initialTheme);
  const [imageUrl, setImageUrl] = useState<string | null>(initialImageUrl);
  const [playlist, setPlaylist] = useState<Slide[]>(initialPlaylist);
  const [menu, setMenu] = useState<DisplayMenu | null>(initialMenu);
  const [directory, setDirectory] = useState<DisplayDirectoryEntry[]>(initialDirectory);
  const [dirCfg, setDirCfg] = useState<DirectoryCfg>(initialDirectoryCfg);
  const [clock, setClock] = useState<ClockCfg>(initialClock);
  const [qr, setQr] = useState<Qr | null>(initialQr);
  const [weather, setWeather] = useState<WeatherData | null>(initialWeather);
  const [countdown, setCountdown] = useState<Countdown | null>(initialCountdown);
  const [feeds, setFeeds] = useState<DisplayFeed[]>(initialFeeds);
  const [pulses, setPulses] = useState<DisplayPulse[]>(initialPulses);
  const [band, setBand] = useState<Band | null>(initialBand);
  const seenPulseIds = useRef<Set<string>>(new Set(initialPulses.map((p) => p.id)));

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
        theme: string;
        image_url: string | null;
        playlist: Slide[];
        menu: DisplayMenu | null;
        directory: DisplayDirectoryEntry[];
        directory_cfg: DirectoryCfg;
        show_clock: boolean;
        clock_timezone: string;
        qr: Qr | null;
        weather: WeatherData | null;
        countdown: Countdown | null;
        feeds: DisplayFeed[];
        pulses: DisplayPulse[];
        band: Band | null;
        build: string;
        updated_at: string;
      };
      if (d.build && d.build !== myBuild.current) {
        window.location.reload();
        return;
      }
      // Pulses can land any poll — even when nothing else changed. Fold new ones in first.
      const incoming = d.pulses ?? [];
      const fresh = incoming.filter((p) => !seenPulseIds.current.has(p.id));
      if (fresh.length > 0) {
        for (const p of fresh) seenPulseIds.current.add(p.id);
        setPulses((prev) => [
          ...prev.filter((p) => new Date(p.expires_at).getTime() > Date.now()),
          ...fresh,
        ]);
      }
      if (d.updated_at === lastSeen.current) {
        setFeeds(d.feeds ?? []);
        setWeather(d.weather ?? null);
        setBand(d.band ?? null);
        return;
      }
      lastSeen.current = d.updated_at;
      setRotate(d.rotate);
      setMode(d.mode);
      setThemeKey(d.theme);
      setImageUrl(d.image_url);
      setPlaylist(d.playlist ?? []);
      setMenu(d.menu);
      setDirectory(d.directory ?? []);
      setDirCfg(d.directory_cfg);
      setClock({ show: d.show_clock, timezone: d.clock_timezone });
      setQr(d.qr);
      setWeather(d.weather);
      setCountdown(d.countdown);
      setFeeds(d.feeds ?? []);
      setBand(d.band ?? null);
    } catch {
      // Silent — next tick will try again.
    }
  }, [token]);

  // Drop expired pulses every second so stale ones don't linger.
  useEffect(() => {
    const t = setInterval(() => {
      setPulses((prev) => {
        const now = Date.now();
        const next = prev.filter((p) => new Date(p.expires_at).getTime() > now);
        return next.length === prev.length ? prev : next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(poll, VIEWER_POLL_MS);
    return () => {
      clearInterval(t);
      inFlight.current?.abort();
    };
  }, [poll]);

  const theme = useMemo(() => getTheme(themeKey as ThemeKey), [themeKey]);

  // The outer "stage" div. For 90°/270° we swap width/height so the content fills the viewport
  // after rotation. We also plant the theme as CSS custom properties so every nested inline-style
  // can reference them via var(--bg), var(--ink), etc.
  const stageStyle = useMemo((): React.CSSProperties => {
    const themeVars: React.CSSProperties = {
      // @ts-expect-error — React allows arbitrary custom properties on `style`.
      "--bg": theme.bg,
      "--bg-high": theme.bgHigh,
      "--bg-low": theme.bgLow,
      "--ink": theme.ink,
      "--ink-muted": theme.inkMuted,
      "--ink-faint": theme.inkFaint,
      "--accent": theme.accent,
      "--accent-hot": theme.accentHot,
      "--danger": theme.danger,
      "--success": theme.success,
      "--heading-font": theme.headingFont,
      "--body-font": theme.bodyFont,
    };
    const base: React.CSSProperties = {
      ...themeVars,
      background: theme.bg,
      color: theme.ink,
      fontFamily: theme.bodyFont,
      cursor: "none",
      userSelect: "none",
      WebkitUserSelect: "none",
      overflow: "hidden",
    };
    if (rotate === 90 || rotate === 270) {
      return {
        ...base,
        position: "fixed",
        top: "50vh",
        left: "50vw",
        width: "100vh",
        height: "100vw",
        transform: `translate(-50%, -50%) rotate(${rotate}deg)`,
        transformOrigin: "center",
      };
    }
    return {
      ...base,
      position: "fixed",
      inset: 0,
      transform: `rotate(${rotate}deg)`,
    };
  }, [rotate, theme]);

  void orientation;

  return (
    <div style={stageStyle}>
      <ViewerKeyframes />
      <BgGradient />

      {mode === "image" && <ImageMode imageUrl={imageUrl} playlist={playlist} name={name} />}
      {mode === "menu" && <MenuMode menu={menu} name={name} />}
      {mode === "directory" && <DirectoryMode directory={directory} cfg={dirCfg} name={name} />}

      {feeds.length > 0 && <FeedBanner feeds={feeds} bottomInsetPct={band ? band.height_pct : 0} />}
      {clock.show && <ClockOverlay timezone={clock.timezone} />}
      {weather && <WeatherOverlay weather={weather} clockShowing={clock.show} />}
      {countdown && <CountdownOverlay cd={countdown} />}
      {qr && <QrOverlay qr={qr} />}
      <PulseStack pulses={pulses} />
      {band && <BottomBand band={band} weather={weather} />}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Background — a theme-aware radial gradient that very slowly drifts.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function BgGradient() {
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        background:
          "radial-gradient(1200px 800px at 30% 20%, var(--bg-high), var(--bg) 60%, var(--bg-low) 100%)",
        animation: "bgDrift 32s ease-in-out infinite alternate",
        pointerEvents: "none",
      }}
    />
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Image mode — single image or playlist, with crossfade and video support.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ImageMode({
  imageUrl,
  playlist,
  name,
}: {
  imageUrl: string | null;
  playlist: Slide[];
  name: string;
}) {
  const slides: Slide[] = useMemo(() => {
    if (playlist && playlist.length > 0) return playlist;
    if (imageUrl) return [{ image_url: imageUrl, duration_ms: 60_000, media_type: "image" }];
    return [];
  }, [playlist, imageUrl]);

  const [idx, setIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [fading, setFading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const slidesKey = useMemo(() => slides.map((s) => s.image_url).join("|"), [slides]);
  useEffect(() => {
    setIdx(0);
    setPrevIdx(null);
    setFading(false);
  }, [slidesKey]);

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
          color: "var(--ink-faint)",
          fontFamily: "ui-monospace, Menlo, monospace",
          fontSize: "1.2vw",
          letterSpacing: "0.08em",
          textAlign: "center",
          lineHeight: 1.6,
        }}
      >
        <div>
          <div style={{ color: "var(--ink-muted)", fontSize: "1.6vw", marginBottom: "1vh" }}>{name}</div>
          <div style={{ opacity: 0.7 }}>no image yet · upload one in EventureOS</div>
        </div>
      </div>
    );
  }

  const prevSlide = prevIdx !== null ? slides[prevIdx] : null;
  const curSlide = slides[idx];

  return (
    <>
      {prevSlide && (
        <SlideMedia
          slide={prevSlide}
          name=""
          style={{ opacity: fading ? 0 : 1, transition: "opacity 900ms ease" }}
        />
      )}
      <SlideMedia
        slide={curSlide}
        name={name}
        style={{ opacity: 1, transition: "opacity 900ms ease" }}
      />
    </>
  );
}

function SlideMedia({
  slide,
  name,
  style,
}: {
  slide: Slide;
  name: string;
  style: React.CSSProperties;
}) {
  const base: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: "contain",
    objectPosition: "center",
    ...style,
  };
  if (slide.media_type === "video") {
    return (
      <video
        key={slide.image_url}
        src={slide.image_url}
        autoPlay
        muted
        loop
        playsInline
        aria-label={name}
        style={base}
      />
    );
  }
  return <img src={slide.image_url} alt={name} draggable={false} style={base} />;
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Menu mode — section grid with staggered entrance + per-row pulse on change.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function MenuMode({ menu, name }: { menu: DisplayMenu | null; name: string }) {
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
              fontFamily: "var(--heading-font)",
              fontSize: "4vw",
              color: "var(--accent)",
              letterSpacing: "0.02em",
              fontWeight: 300,
            }}
          >
            {name}
          </div>
          <div
            style={{
              marginTop: "2vh",
              color: "var(--ink-faint)",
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
  const nextDelay = () => delayCounter++;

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
            fontFamily: "var(--heading-font)",
            fontSize: "3.2vw",
            color: "var(--accent)",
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
            color: "var(--ink-faint)",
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
  const columnHasSizes =
    showSizes &&
    sections.some((s) =>
      s.items.some((i) => i.price_small !== null || i.price_regular !== null || i.price_large !== null),
    );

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
                borderBottom: "2px solid color-mix(in srgb, var(--accent) 15%, transparent)",
                paddingBottom: "0.6vh",
                marginBottom: "0.6vh",
              }}
            >
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontFamily: "var(--heading-font)",
                    fontSize: "1.9vw",
                    fontWeight: 400,
                    color: "var(--accent)",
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
                      color: "var(--ink-faint)",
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
                    color: "var(--ink-faint)",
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
  const hasSizes =
    item.price_small !== null || item.price_regular !== null || item.price_large !== null;

  return (
    <li
      style={{
        display: "grid",
        gridTemplateColumns: showSizes ? "1fr repeat(3, minmax(3.5vw, auto))" : "1fr auto",
        alignItems: "baseline",
        columnGap: "1.2vw",
        padding: "0.75vh 0",
        borderTop: isFirst ? "none" : "1px solid color-mix(in srgb, var(--ink) 6%, transparent)",
        opacity: 0,
        animation: `menuRise 520ms cubic-bezier(.2,.8,.2,1) ${delayMs}ms both${shouldPulse ? ", pricePulse 1800ms ease-out 0ms 1" : ""}`,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "0.1vh", minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: "0.6vw", flexWrap: "wrap", minWidth: 0 }}>
          <span
            style={{
              fontSize: "1.45vw",
              fontWeight: featured ? 600 : 500,
              color: soldOut ? "var(--ink-faint)" : "var(--ink)",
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
                color: "var(--bg)",
                background: "var(--accent)",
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
                color: "var(--danger)",
                border: "1px solid color-mix(in srgb, var(--danger) 40%, transparent)",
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
              color: "var(--ink-faint)",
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
        color: soldOut ? "var(--ink-faint)" : "var(--accent)",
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
        color: n === null ? "transparent" : soldOut ? "var(--ink-faint)" : "var(--accent)",
        textAlign: "right",
        textDecoration: soldOut ? "line-through" : "none",
      }}
    >
      {n === null ? "—" : formatPrice(n)}
    </span>
  );
}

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
// Directory mode — paginated rotator of entries. Perfect for TV 3 (business directory).
// ────────────────────────────────────────────────────────────────────────────────────────────────
function DirectoryMode({
  directory,
  cfg,
  name,
}: {
  directory: DisplayDirectoryEntry[];
  cfg: DirectoryCfg;
  name: string;
}) {
  const [pageIdx, setPageIdx] = useState(0);

  const pages = useMemo(() => {
    const perPage = Math.max(1, Math.min(12, cfg.entries_per_page));
    const out: DisplayDirectoryEntry[][] = [];
    for (let i = 0; i < directory.length; i += perPage) out.push(directory.slice(i, i + perPage));
    return out;
  }, [directory, cfg.entries_per_page]);

  useEffect(() => {
    if (pages.length <= 1) return;
    const t = setInterval(() => {
      setPageIdx((i) => (i + 1) % pages.length);
    }, Math.max(3000, cfg.page_duration_ms));
    return () => clearInterval(t);
  }, [pages.length, cfg.page_duration_ms]);

  // When pages contents change, clamp index.
  useEffect(() => {
    if (pageIdx >= pages.length) setPageIdx(0);
  }, [pageIdx, pages.length]);

  if (directory.length === 0) {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          padding: "6vh 6vw",
          textAlign: "center",
        }}
      >
        <div>
          <div style={{ fontFamily: "var(--heading-font)", fontSize: "4vw", color: "var(--accent)" }}>{name}</div>
          <div
            style={{
              marginTop: "2vh",
              color: "var(--ink-faint)",
              fontSize: "1.3vw",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            no entries yet · add them in EventureOS
          </div>
        </div>
      </div>
    );
  }

  const current = pages[Math.min(pageIdx, pages.length - 1)] ?? [];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        padding: "3.5vh 4vw 4vh 4vw",
      }}
    >
      {name && (
        <div
          style={{
            fontFamily: "var(--heading-font)",
            fontSize: "3vw",
            color: "var(--accent)",
            fontWeight: 400,
            letterSpacing: "0.02em",
            marginBottom: "1.6vh",
          }}
        >
          {name}
        </div>
      )}
      <div
        key={pageIdx}
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: `repeat(${Math.min(2, current.length)}, 1fr)`,
          gridAutoRows: "1fr",
          gap: "1.8vh 1.8vw",
          animation: "fadeIn 700ms ease-out both",
          minHeight: 0,
        }}
      >
        {current.map((entry, i) => (
          <DirectoryCard key={entry.id} entry={entry} staggerMs={i * 100} />
        ))}
      </div>
      {pages.length > 1 && (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "0.8vw",
            marginTop: "1.5vh",
          }}
        >
          {pages.map((_, i) => (
            <span
              key={i}
              style={{
                width: "0.8vw",
                height: "0.8vw",
                borderRadius: "50%",
                background: i === pageIdx ? "var(--accent)" : "color-mix(in srgb, var(--accent) 25%, transparent)",
                transition: "background 300ms ease",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DirectoryCard({ entry, staggerMs }: { entry: DisplayDirectoryEntry; staggerMs: number }) {
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        gap: "1.4vw",
        padding: "1.6vh 1.5vw",
        background: "color-mix(in srgb, var(--bg-high) 80%, transparent)",
        border: "1px solid color-mix(in srgb, var(--accent) 20%, transparent)",
        borderRadius: "1vw",
        opacity: 0,
        animation: `menuRise 650ms cubic-bezier(.2,.8,.2,1) ${staggerMs}ms both`,
        overflow: "hidden",
      }}
    >
      {entry.accent_color && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            width: "0.4vw",
            background: entry.accent_color,
          }}
        />
      )}
      {entry.logo_url && (
        <div
          style={{
            flex: "0 0 auto",
            width: "7vw",
            height: "7vw",
            background: "var(--bg-low)",
            borderRadius: "0.8vw",
            display: "grid",
            placeItems: "center",
            overflow: "hidden",
          }}
        >
          <img
            src={entry.logo_url}
            alt=""
            style={{ maxWidth: "80%", maxHeight: "80%", objectFit: "contain" }}
            draggable={false}
          />
        </div>
      )}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: "0.8vw", flexWrap: "wrap" }}>
          <div
            style={{
              fontFamily: "var(--heading-font)",
              fontSize: "1.9vw",
              color: "var(--ink)",
              fontWeight: 500,
            }}
          >
            {entry.name}
          </div>
          {entry.badge && (
            <span
              style={{
                fontSize: "0.7vw",
                textTransform: "uppercase",
                letterSpacing: "0.15em",
                color: "var(--bg)",
                background: entry.accent_color ?? "var(--accent)",
                padding: "0.25vh 0.6vw",
                borderRadius: "2px",
                fontWeight: 700,
              }}
            >
              {entry.badge}
            </span>
          )}
        </div>
        {entry.subtitle && (
          <div style={{ marginTop: "0.3vh", fontSize: "1.05vw", color: "var(--ink-muted)", fontStyle: "italic" }}>
            {entry.subtitle}
          </div>
        )}
        {entry.description && (
          <div style={{ marginTop: "0.5vh", fontSize: "0.95vw", color: "var(--ink-muted)", lineHeight: 1.4 }}>
            {entry.description}
          </div>
        )}
        {entry.hours_line && (
          <div style={{ marginTop: "auto", paddingTop: "0.5vh", fontSize: "0.9vw", color: "var(--ink-faint)" }}>
            {entry.hours_line}
          </div>
        )}
      </div>
      {entry.qr_svg && (
        <div style={{ flex: "0 0 auto", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.3vh" }}>
          <div
            style={{
              width: "5.5vw",
              height: "5.5vw",
              background: "var(--ink)",
              padding: "0.3vw",
              borderRadius: "0.4vw",
            }}
            dangerouslySetInnerHTML={{ __html: entry.qr_svg }}
          />
          {entry.qr_label && (
            <div style={{ fontSize: "0.65vw", color: "var(--ink-faint)", textAlign: "center", maxWidth: "5.5vw" }}>
              {entry.qr_label}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Overlays — clock, weather, QR, countdown, feeds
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
        color: "var(--ink-muted)",
        animation: "fadeIn 1200ms ease-out 400ms both",
      }}
    >
      <div
        style={{
          fontSize: "1.8vw",
          fontWeight: 400,
          letterSpacing: "0.02em",
          fontVariantNumeric: "tabular-nums",
          fontFamily: "var(--heading-font)",
          color: "var(--ink)",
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
          color: "var(--ink-faint)",
        }}
      >
        {dayFmt.format(now)}
      </div>
    </div>
  );
}

function WeatherOverlay({
  weather,
  clockShowing,
}: {
  weather: WeatherData;
  clockShowing: boolean;
}) {
  // If the clock is top-right, weather sits top-left. If no clock, weather goes top-right.
  const position: React.CSSProperties = clockShowing
    ? { top: "2.5vh", left: "3vw", textAlign: "left" }
    : { top: "2.5vh", right: "3vw", textAlign: "right" };
  const icon = weatherIcon(weather.code);
  return (
    <div
      style={{
        position: "absolute",
        ...position,
        color: "var(--ink-muted)",
        display: "flex",
        alignItems: "center",
        gap: "0.8vw",
        animation: "fadeIn 1200ms ease-out 600ms both",
      }}
    >
      <div style={{ fontSize: "2.4vw" }} aria-hidden>
        {icon}
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            fontSize: "1.8vw",
            fontVariantNumeric: "tabular-nums",
            fontWeight: 400,
            fontFamily: "var(--heading-font)",
            color: "var(--ink)",
            letterSpacing: "0.02em",
          }}
        >
          {Math.round(weather.temp_c)}°
        </div>
        <div style={{ fontSize: "0.75vw", color: "var(--ink-faint)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
          {weather.location_label ?? weather.label}
        </div>
      </div>
    </div>
  );
}

function weatherIcon(code: number): string {
  if (code === 0) return "☀️";
  if (code === 1 || code === 2) return "🌤️";
  if (code === 3) return "☁️";
  if (code === 45 || code === 48) return "🌫️";
  if (code >= 51 && code <= 67) return "🌧️";
  if (code >= 71 && code <= 77) return "❄️";
  if (code >= 80 && code <= 82) return "🌦️";
  if (code === 85 || code === 86) return "🌨️";
  if (code >= 95) return "⛈️";
  return "🌡️";
}

function CountdownOverlay({ cd }: { cd: Countdown }) {
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const target = new Date(cd.target_at).getTime();
  const diff = target - now;

  // Figure out position offsets.
  const posStyle: React.CSSProperties = {};
  const [v, h] = (() => {
    switch (cd.position) {
      case "top-left": return ["top", "left"];
      case "top-right": return ["top", "right"];
      case "bottom-left": return ["bottom", "left"];
      case "bottom-right": return ["bottom", "right"];
      case "top-centre": return ["top", "centre"];
      case "bottom-centre": return ["bottom", "centre"];
    }
  })();
  posStyle[v as "top" | "bottom"] = "3vh";
  if (h === "centre") {
    posStyle.left = "50%";
    posStyle.transform = "translateX(-50%)";
  } else {
    posStyle[h as "left" | "right"] = "3vw";
  }

  // Label changes shape with how far away target is.
  let main: string;
  let sub: string;
  if (diff <= 0) {
    main = "Now";
    sub = cd.label;
  } else {
    const totalSec = Math.floor(diff / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) {
      main = `${h}h ${m.toString().padStart(2, "0")}m`;
      sub = cd.label;
    } else {
      main = `${m}:${s.toString().padStart(2, "0")}`;
      sub = cd.label;
    }
  }

  return (
    <div
      style={{
        position: "absolute",
        ...posStyle,
        padding: "1.2vh 1.4vw",
        background: "color-mix(in srgb, var(--accent) 18%, transparent)",
        border: "1px solid color-mix(in srgb, var(--accent) 50%, transparent)",
        borderRadius: "0.6vw",
        display: "flex",
        flexDirection: "column",
        alignItems: h === "centre" ? "center" : (h === "left" ? "flex-start" : "flex-end"),
        gap: "0.1vh",
        animation: "fadeIn 1200ms ease-out 800ms both",
      }}
    >
      <div
        style={{
          fontFamily: "var(--heading-font)",
          fontSize: "2vw",
          color: "var(--accent-hot)",
          fontVariantNumeric: "tabular-nums",
          fontWeight: 500,
          letterSpacing: "0.02em",
        }}
      >
        {main}
      </div>
      <div
        style={{
          fontSize: "0.8vw",
          color: "var(--ink)",
          textTransform: "uppercase",
          letterSpacing: "0.14em",
        }}
      >
        {sub}
      </div>
    </div>
  );
}

function QrOverlay({ qr }: { qr: Qr }) {
  const [vert, horiz] = qr.position.split("-") as ["bottom" | "top", "right" | "left"];
  const anchor: React.CSSProperties = { [vert]: "3vh", [horiz]: "3vw" };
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
        background: "color-mix(in srgb, var(--ink) 94%, transparent)",
        borderRadius: "0.6vw",
        boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
        animation: "fadeIn 1200ms ease-out 400ms both",
      }}
    >
      <div
        style={{ width: "9vw", height: "9vw" }}
        dangerouslySetInnerHTML={{ __html: qr.svg }}
      />
      {qr.label && (
        <div
          style={{
            fontSize: "0.85vw",
            color: "var(--bg)",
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

function FeedBanner({ feeds, bottomInsetPct = 0 }: { feeds: DisplayFeed[]; bottomInsetPct?: number }) {
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: bottomInsetPct > 0 ? `${bottomInsetPct}%` : 0,
        background: "color-mix(in srgb, var(--bg-low) 82%, transparent)",
        borderTop: "1px solid color-mix(in srgb, var(--accent) 30%, transparent)",
        padding: "1.2vh 2vw",
        display: "flex",
        justifyContent: "space-around",
        gap: "2vw",
        animation: "fadeIn 1200ms ease-out 1000ms both",
      }}
    >
      {feeds.map((f) => (
        <div key={f.kind} style={{ flex: 1, textAlign: "center", minWidth: 0 }}>
          <div
            style={{
              fontSize: "0.7vw",
              textTransform: "uppercase",
              letterSpacing: "0.14em",
              color: "var(--ink-faint)",
              marginBottom: "0.2vh",
            }}
          >
            {feedKindToLabel(f.kind, f.title)}
          </div>
          <div
            style={{
              fontFamily: "var(--heading-font)",
              fontSize: "1.3vw",
              color: "var(--ink)",
              fontWeight: 500,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {f.value_short ?? "—"}
          </div>
          {f.value_long && (
            <div
              style={{
                fontSize: "0.8vw",
                color: "var(--ink-muted)",
                fontStyle: "italic",
                marginTop: "0.1vh",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {f.value_long}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Pulses — big centred banner that drops down for a few seconds then slides out.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function PulseStack({ pulses }: { pulses: DisplayPulse[] }) {
  if (pulses.length === 0) return null;
  // Show the two most recent; older ones fall off.
  const show = pulses.slice(-2).reverse();
  return (
    <div
      style={{
        position: "absolute",
        top: "9vh",
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        flexDirection: "column",
        gap: "1.2vh",
        alignItems: "center",
        pointerEvents: "none",
      }}
    >
      {show.map((p) => (
        <PulseCard key={p.id} pulse={p} />
      ))}
    </div>
  );
}

function PulseCard({ pulse }: { pulse: DisplayPulse }) {
  const accent = pulse.accent_color ?? pulseKindAccent(pulse.kind);
  return (
    <div
      style={{
        padding: "1.4vh 2vw",
        minWidth: "26vw",
        maxWidth: "70vw",
        background: `color-mix(in srgb, ${accent} 92%, transparent)`,
        color: "var(--bg)",
        borderRadius: "0.8vw",
        boxShadow: "0 12px 40px rgba(0,0,0,0.45)",
        textAlign: "center",
        animation: "pulseDrop 450ms cubic-bezier(.2,.8,.2,1) both, pulseGlow 1800ms ease-in-out infinite",
      }}
    >
      <div
        style={{
          fontSize: "0.72vw",
          textTransform: "uppercase",
          letterSpacing: "0.18em",
          opacity: 0.75,
          fontWeight: 700,
        }}
      >
        {pulseKindLabel(pulse.kind)}
      </div>
      <div
        style={{
          fontFamily: "var(--heading-font)",
          fontSize: "2.1vw",
          fontWeight: 600,
          marginTop: "0.3vh",
          lineHeight: 1.1,
        }}
      >
        {pulse.message}
      </div>
      {pulse.detail && (
        <div style={{ fontSize: "1vw", marginTop: "0.4vh", opacity: 0.85 }}>{pulse.detail}</div>
      )}
    </div>
  );
}

function pulseKindAccent(kind: PulseKind): string {
  switch (kind) {
    case "order": return "#8fb37c";          // soft green — ka-ching
    case "roast": return "#e8824e";          // amber — fire / roast
    case "announcement": return "#4de4ff";   // bright blue
    case "custom": return "#d4a574";         // theme accent-ish neutral
  }
}

function pulseKindLabel(kind: PulseKind): string {
  switch (kind) {
    case "order": return "New order";
    case "roast": return "Roast";
    case "announcement": return "Announcement";
    case "custom": return "Live";
  }
}

function feedKindToLabel(kind: FeedKind, fallback: string): string {
  switch (kind) {
    case "coffee_of_the_day": return "Coffee of the day";
    case "next_event": return "Next event";
    case "roast_log": return "Roasting now";
    case "custom_text": return fallback || "Note";
  }
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Shared keyframes.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ViewerKeyframes() {
  const css = `
    @keyframes menuRise {
      0%   { opacity: 0; transform: translateY(14px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes pricePulse {
      0%   { background-color: color-mix(in srgb, var(--accent) 0%, transparent); }
      14%  { background-color: color-mix(in srgb, var(--accent) 28%, transparent); }
      100% { background-color: color-mix(in srgb, var(--accent) 0%, transparent); }
    }
    @keyframes fadeIn {
      0%   { opacity: 0; }
      100% { opacity: 1; }
    }
    @keyframes bgDrift {
      0%   { background-position: 0% 0%; }
      100% { background-position: 100% 100%; }
    }
    @keyframes pulseDrop {
      0%   { opacity: 0; transform: translateY(-16px) scale(0.96); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes pulseGlow {
      0%, 100% { box-shadow: 0 12px 40px rgba(0,0,0,0.45); }
      50%      { box-shadow: 0 12px 54px rgba(255,255,255,0.14), 0 12px 40px rgba(0,0,0,0.45); }
    }
    @keyframes bandTicker {
      0%   { transform: translateX(0); }
      100% { transform: translateX(-50%); }
    }
  `;
  // eslint-disable-next-line react/no-danger
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Bottom band — a fixed strip pinned to the bottom of the stage showing weather + a scrolling
// local news ticker. Height is a % of stage height (configurable 4-14%, default 8% ≈ 60mm on a
// 32" portrait TV). Theme-aware colours — blends with the rest of the viewer.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function BottomBand({ band, weather }: { band: Band; weather: WeatherData | null }) {
  const [clockText, setClockText] = useState<string>(() => formatClockShort());
  useEffect(() => {
    if (!band.show_clock) return;
    const t = setInterval(() => setClockText(formatClockShort()), 30_000);
    return () => clearInterval(t);
  }, [band.show_clock]);

  // Duplicate the news list so the ticker loops seamlessly — the keyframe animates -50% so the
  // two halves swap places without a jump.
  const tickerItems = useMemo(() => {
    if (!band.news || band.news.length === 0) return [];
    return [...band.news, ...band.news];
  }, [band.news]);

  const hasWeather = band.show_weather && weather;
  const hasClock = band.show_clock;
  const hasNews = tickerItems.length > 0;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: `${band.height_pct}%`,
        background: "color-mix(in srgb, var(--bg-low) 92%, #000 8%)",
        borderTop: "1px solid color-mix(in srgb, var(--accent) 30%, transparent)",
        display: "flex",
        alignItems: "stretch",
        overflow: "hidden",
        boxShadow: "0 -10px 30px rgba(0,0,0,0.35) inset",
        animation: "fadeIn 1000ms ease-out both",
      }}
    >
      {(hasWeather || hasClock) && (
        <div
          style={{
            flex: "0 0 auto",
            display: "flex",
            alignItems: "center",
            gap: "1.2vw",
            padding: "0 2vw",
            borderRight: hasNews ? "1px solid color-mix(in srgb, var(--accent) 22%, transparent)" : "none",
          }}
        >
          {hasWeather && weather && (
            <>
              <div style={{ fontSize: `${band.height_pct * 0.55}vmin`, lineHeight: 1 }} aria-hidden>
                {weatherIcon(weather.code)}
              </div>
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", lineHeight: 1.1 }}>
                <div
                  style={{
                    fontFamily: "var(--heading-font)",
                    fontSize: `${band.height_pct * 0.45}vmin`,
                    color: "var(--ink)",
                    fontVariantNumeric: "tabular-nums",
                    fontWeight: 500,
                  }}
                >
                  {Math.round(weather.temp_c)}°C
                </div>
                <div
                  style={{
                    fontSize: `${band.height_pct * 0.2}vmin`,
                    color: "var(--ink-muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.12em",
                  }}
                >
                  {weather.location_label ?? weather.label}
                </div>
              </div>
            </>
          )}
          {hasClock && (
            <div
              style={{
                fontFamily: "var(--heading-font)",
                fontSize: `${band.height_pct * 0.5}vmin`,
                color: "var(--ink)",
                fontVariantNumeric: "tabular-nums",
                paddingLeft: hasWeather ? "1vw" : 0,
                borderLeft: hasWeather ? "1px solid color-mix(in srgb, var(--accent) 22%, transparent)" : "none",
              }}
            >
              {clockText}
            </div>
          )}
        </div>
      )}

      {hasNews && (
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            overflow: "hidden",
            minWidth: 0,
            position: "relative",
          }}
        >
          {band.news_source_label && (
            <div
              style={{
                flex: "0 0 auto",
                padding: "0 1.4vw",
                fontSize: `${band.height_pct * 0.22}vmin`,
                color: "var(--accent)",
                textTransform: "uppercase",
                letterSpacing: "0.18em",
                fontWeight: 700,
                borderRight: "1px solid color-mix(in srgb, var(--accent) 22%, transparent)",
                marginRight: "1.5vw",
                whiteSpace: "nowrap",
              }}
            >
              {band.news_source_label}
            </div>
          )}
          <div
            style={{
              display: "flex",
              gap: "3vw",
              whiteSpace: "nowrap",
              animation: `bandTicker ${band.ticker_speed_s}s linear infinite`,
              willChange: "transform",
              paddingRight: "3vw",
            }}
          >
            {tickerItems.map((item, i) => (
              <div
                key={`${item.title}-${i}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.8vw",
                  fontSize: `${band.height_pct * 0.38}vmin`,
                  color: "var(--ink)",
                  fontFamily: "var(--body-font)",
                }}
              >
                <span style={{ color: "var(--accent)", fontWeight: 800 }}>•</span>
                <span>{item.title}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!hasNews && !hasWeather && !hasClock && (
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--ink-faint)",
            fontSize: `${band.height_pct * 0.3}vmin`,
            textTransform: "uppercase",
            letterSpacing: "0.2em",
          }}
        >
          Info band — no content yet
        </div>
      )}
    </div>
  );
}

function formatClockShort(): string {
  const d = new Date();
  const h = d.getHours();
  const m = d.getMinutes();
  const hh = String(((h + 11) % 12) + 1);
  const mm = m < 10 ? `0${m}` : String(m);
  const ap = h < 12 ? "AM" : "PM";
  return `${hh}:${mm} ${ap}`;
}
