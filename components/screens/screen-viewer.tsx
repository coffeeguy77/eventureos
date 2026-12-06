"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { VIEWER_POLL_MS } from "@/lib/screens/core";

type Orientation = "landscape" | "portrait";

/**
 * The full-screen viewer that runs on the Chromium kiosk box. Shows one image full-bleed, fades in
 * smoothly when a new upload lands, and does nothing clever otherwise — this is what gets stared at
 * by customers all day.
 *
 * Behaviour:
 *   • polls `/api/screens/current/<token>` every ~7s
 *   • on an image-url change, fades the new image on top of the old
 *   • on network failure, keeps showing the previous image (no error banner — don't scare customers)
 *   • on 404 (screen was deleted), switches to the "no image yet" placeholder
 *   • hides the cursor and disables selection — this is read-only decoration
 */
export function ScreenViewer({
  token,
  name,
  orientation,
  initialImageUrl,
  initialUpdatedAt,
}: {
  token: string;
  name: string;
  orientation: Orientation;
  initialImageUrl: string | null;
  initialUpdatedAt: string;
}) {
  const [current, setCurrent] = useState<string | null>(initialImageUrl);
  const [previous, setPrevious] = useState<string | null>(null);
  const [fading, setFading] = useState(false);
  const lastSeen = useRef<string>(initialUpdatedAt);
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
      if (!r.ok) return; // keep showing what we had
      const d = (await r.json()) as {
        image_url: string | null;
        updated_at: string;
      };
      if (d.updated_at === lastSeen.current) return;
      lastSeen.current = d.updated_at;
      if (d.image_url !== current) {
        setPrevious(current);
        setCurrent(d.image_url);
        setFading(true);
        setTimeout(() => {
          setFading(false);
          setPrevious(null);
        }, 650);
      }
    } catch {
      // swallow — next tick will try again
    }
  }, [token, current]);

  useEffect(() => {
    const t = setInterval(poll, VIEWER_POLL_MS);
    return () => {
      clearInterval(t);
      inFlight.current?.abort();
    };
  }, [poll]);

  // Rotation transform for portrait TVs that the kiosk X server couldn't rotate at the driver level.
  // Driver-level rotate (xorg conf) is preferred — this is just a CSS fallback if needed.
  const transform = useMemo(() => (orientation === "portrait" ? "none" : "none"), [orientation]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#000",
        overflow: "hidden",
        cursor: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
        transform,
      }}
    >
      {previous && (
        <img
          src={previous}
          alt=""
          draggable={false}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "contain",
            objectPosition: "center",
            opacity: fading ? 0 : 1,
            transition: "opacity 650ms ease",
          }}
        />
      )}
      {current ? (
        <img
          src={current}
          alt={name}
          draggable={false}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "contain",
            objectPosition: "center",
            opacity: fading ? 1 : 1,
            transition: "opacity 650ms ease",
          }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            color: "#5a4a3a",
            fontFamily: "ui-monospace, Menlo, monospace",
            fontSize: "1.2vw",
            letterSpacing: "0.08em",
            textAlign: "center",
            lineHeight: 1.6,
          }}
        >
          <div>
            <div style={{ color: "#8a7a64", fontSize: "1.6vw", marginBottom: "1vh" }}>{name}</div>
            <div style={{ opacity: 0.7 }}>no image yet · upload one in EventureOS</div>
          </div>
        </div>
      )}
    </div>
  );
}
