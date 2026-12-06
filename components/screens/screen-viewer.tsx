"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { VIEWER_POLL_MS } from "@/lib/screens/core";

type Orientation = "landscape" | "portrait";
type Rotation = 0 | 90 | 180 | 270;

/**
 * The full-screen viewer that runs on the Chromium kiosk box. Shows one image full-bleed, fades in
 * smoothly when a new upload lands, applies the rotation set in EventureOS admin so a landscape TV
 * mounted vertically can show portrait art without any OS-level rotation, and does nothing clever
 * otherwise — this is what gets stared at by customers all day.
 *
 * Behaviour:
 *   • polls `/api/screens/current/<token>` every ~7s
 *   • on an image-url change, fades the new image on top of the old
 *   • on a rotation change, snaps to the new orientation on the next poll
 *   • on network failure, keeps showing the previous image (no error banner — don't scare customers)
 *   • on 404 (screen was deleted), switches to the "no image yet" placeholder
 *   • hides the cursor and disables selection — this is read-only decoration
 */
export function ScreenViewer({
  token,
  name,
  orientation,
  initialRotate,
  initialImageUrl,
  initialUpdatedAt,
  initialBuild,
}: {
  token: string;
  name: string;
  orientation: Orientation;
  initialRotate: Rotation;
  initialImageUrl: string | null;
  initialUpdatedAt: string;
  initialBuild: string;
}) {
  const [current, setCurrent] = useState<string | null>(initialImageUrl);
  const [previous, setPrevious] = useState<string | null>(null);
  const [fading, setFading] = useState(false);
  const [rotate, setRotate] = useState<Rotation>(initialRotate);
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
        image_url: string | null;
        rotate: Rotation;
        updated_at: string;
        build: string;
      };
      // New deploy on the server → reload so the kiosk picks up the new viewer code without SSH.
      // Hard-reload bypasses the Chromium disk cache so new JS actually downloads.
      if (d.build && d.build !== myBuild.current) {
        window.location.reload();
        return;
      }
      if (d.updated_at === lastSeen.current) return;
      lastSeen.current = d.updated_at;
      if (d.rotate !== rotate) setRotate(d.rotate);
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
      // Swallow — next tick will try again.
    }
  }, [token, current, rotate]);

  useEffect(() => {
    const t = setInterval(poll, VIEWER_POLL_MS);
    return () => {
      clearInterval(t);
      inFlight.current?.abort();
    };
  }, [poll]);

  // For 90°/270° we need to swap width and height so that, after the rotation, the rendered image
  // fills the viewport. The container stays centred using a translate; the rotate is then composed on
  // top. 0° and 180° keep the natural viewport dimensions.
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
        background: "#000",
        overflow: "hidden",
      };
    }
    return {
      position: "fixed",
      inset: 0,
      transform: `rotate(${rotate}deg)`,
      background: "#000",
      overflow: "hidden",
    };
  }, [rotate]);

  const imgStyle: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: "contain",
    objectPosition: "center",
  };

  // Unused but kept so TypeScript doesn't moan about the prop we accept for future use.
  void orientation;

  return (
    <div
      style={{
        ...rotatedStyle,
        cursor: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
      }}
    >
      {previous && (
        <img
          src={previous}
          alt=""
          draggable={false}
          style={{ ...imgStyle, opacity: fading ? 0 : 1, transition: "opacity 650ms ease" }}
        />
      )}
      {current ? (
        <img
          src={current}
          alt={name}
          draggable={false}
          style={{ ...imgStyle, opacity: 1, transition: "opacity 650ms ease" }}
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
