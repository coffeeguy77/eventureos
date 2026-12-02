"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { InteractiveTour, type TourSpace } from "@/components/sales/tour";
import { requestAccess, signNda } from "./actions";
import { thumb } from "@/lib/sales/format";
import s from "./sale.module.css";

export function SaleTour({ spaces }: { spaces: TourSpace[] }) {
  return <InteractiveTour spaces={spaces} plain height="clamp(300px, min(68vh, 118vw), 760px)" />;
}

export function NdaForm({ slug, token, text }: { slug: string; token: string; text: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form onSubmit={(e) => { e.preventDefault(); start(async () => { setErr(null); const r = await signNda(slug, token, name, agreed); if (!r.ok) setErr(r.error); else router.refresh(); }); }}>
      <div className={s.nda}>{text}</div>
      <label className={s.check}><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />I agree to keep this information confidential, as set out above.</label>
      <label className={s.field}>Your full name, as your signature<input className={s.input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="First and last name" /></label>
      <button className={s.btn} type="submit" disabled={pending}>{pending ? "Signing…" : "Sign and open the full information"}</button>
      {err && <p className={s.err} role="alert">{err}</p>}
    </form>
  );
}

export function RequestForm({ slug, contact }: { slug: string; contact: string | null }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", message: "", website: "" });
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  if (done) return <div><h3 className={s.gateTitle} style={{ fontSize: "1.4rem" }}>Request sent</h3><p className={s.gateText}>The seller will be in touch. If they approve it, you&apos;ll get a private link to the full information.</p></div>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); start(async () => { setErr(null); const r = await requestAccess(slug, f); if (!r.ok) setErr(r.error); else setDone(true); }); }}>
      <label className={s.field}>Your name<input className={s.input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></label>
      <label className={s.field}>Email<input className={s.input} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></label>
      <label className={s.field}>Phone (optional)<input className={s.input} type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></label>
      <label className={s.field}>Anything the seller should know (optional)<textarea className={s.input} style={{ height: "5.5rem", paddingTop: "0.7rem" }} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="e.g. I run two cafés in Sydney and I'm looking at Canberra" /></label>
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px" }} value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
      <button className={s.btn} type="submit" disabled={pending}>{pending ? "Sending…" : "Ask for access"}</button>
      {err && <p className={s.err} role="alert">{err}{contact ? <> — <a href={`mailto:${contact}`}>{contact}</a></> : null}</p>}
    </form>
  );
}

export function PrintButton() {
  return <button type="button" className={s.print} onClick={() => window.print()}>Save as PDF</button>;
}

/** Photo slideshow for the top of the page (e.g. the coffee carts, the food trailer): swipe, arrows or keys. */
export function SaleSlideshow({ photos }: { photos: { url: string; caption: string | null }[] }) {
  const [i, setI] = useState(0);
  const [x0, setX0] = useState<number | null>(null);
  const n = photos.length;
  const go = (d: number) => setI((v) => (v + d + n) % n);
  const p = photos[i];
  return (
    <div className={s.slides} role="region" aria-roledescription="carousel" aria-label="Photos" tabIndex={0}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }}
      onTouchStart={(e) => setX0(e.touches[0].clientX)}
      onTouchEnd={(e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); setX0(null); }}>
      <div className={s.slideFrame}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={p.url} src={thumb(p.url, 1800, 1200)} alt={p.caption ?? `Photo ${i + 1} of ${n}`} className={s.slideImg} />
        {n > 1 && <>
          <button type="button" className={`${s.slideBtn} ${s.slidePrev}`} onClick={() => go(-1)} aria-label="Previous photo">‹</button>
          <button type="button" className={`${s.slideBtn} ${s.slideNext}`} onClick={() => go(1)} aria-label="Next photo">›</button>
        </>}
      </div>
      <div className={s.slideBar}>
        <p className={s.slideCap} aria-live="polite">{p.caption || " "}</p>
        {n > 1 && <span className={s.slideCount}>{i + 1} / {n}</span>}
      </div>
      {n > 1 && (
        <div className={s.slideThumbs}>
          {photos.map((ph, j) => (
            <button key={ph.url} type="button" onClick={() => setI(j)} aria-label={`Show photo ${j + 1}`} aria-current={j === i} className={j === i ? s.slideThumbOn : s.slideThumb}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumb(ph.url, 200, 140)} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Photos as a mosaic (the cover large, four beside it, "+ more") or an even grid; any photo opens full screen. */
export function SaleGallery({ photos, layout }: { photos: { url: string; caption: string | null }[]; layout: "mosaic" | "grid" }) {
  const [open, setOpen] = useState<number | null>(null);
  const shown = layout === "mosaic" ? photos.slice(0, 5) : photos;
  const more = photos.length - shown.length;
  return (
    <>
      <div className={layout === "mosaic" ? s.mosaic : s.photoGrid} data-count={Math.min(5, photos.length)}>
        {shown.map((p, i) => (
          <button key={p.url} type="button" className={s.galleryCell} onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1} of ${photos.length}${p.caption ? `: ${p.caption}` : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb(p.url, i === 0 && layout === "mosaic" ? 1400 : 700, i === 0 && layout === "mosaic" ? 1050 : 525)} alt={p.caption ?? ""} loading={i < 5 ? "eager" : "lazy"} />
            {layout === "mosaic" && i === shown.length - 1 && more > 0 && <span className={s.galleryMore}>+ {more} more</span>}
          </button>
        ))}
      </div>
      {open !== null && <Lightbox photos={photos} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** Full-screen photo viewer: arrows, swipe, Esc to close. */
function Lightbox({ photos, start, onClose }: { photos: { url: string; caption: string | null }[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const [x0, setX0] = useState<number | null>(null);
  // the page behind doesn't scroll while the viewer is open
  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = o; }; }, []);
  const n = photos.length, p = photos[i];
  const go = (d: number) => setI((v) => (v + d + n) % n);
  return (
    <div className={s.lightbox} role="dialog" aria-modal="true" aria-label="Photos" tabIndex={-1}
      ref={(el) => { el?.focus(); }}
      onKeyDown={(e) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }}
      onTouchStart={(e) => setX0(e.touches[0].clientX)}
      onTouchEnd={(e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); setX0(null); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <button type="button" className={s.lightboxClose} onClick={onClose} aria-label="Close">×</button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={p.url} src={thumb(p.url, 2000, 1500)} alt={p.caption ?? `Photo ${i + 1} of ${n}`} className={s.lightboxImg} />
      {n > 1 && <>
        <button type="button" className={`${s.slideBtn} ${s.slidePrev}`} onClick={() => go(-1)} aria-label="Previous photo">‹</button>
        <button type="button" className={`${s.slideBtn} ${s.slideNext}`} onClick={() => go(1)} aria-label="Next photo">›</button>
      </>}
      <p className={s.lightboxCap} aria-live="polite">{p.caption ? `${p.caption} · ` : ""}{i + 1} / {n}</p>
    </div>
  );
}
