/** Australian dollars for Business Sales screens (usable on the server and in the browser). */
export const aud = (n: number | null | undefined, cents = false) =>
  n == null ? "—" : new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: cents ? 2 : 0, minimumFractionDigits: cents ? 2 : 0 }).format(n);

/** A small Cloudinary rendition for thumbnails (the panoramas themselves are large); other addresses unchanged. */
/** How the photos show at the top of a buyer page (the 360° walkthrough, or the photos laid out one of three ways). */
export type GalleryDisplay = "tour" | "slideshow" | "mosaic" | "grid";
export const GALLERY_DISPLAYS: GalleryDisplay[] = ["tour", "slideshow", "mosaic", "grid"];
export const galleryDisplay = (v: unknown): GalleryDisplay => (GALLERY_DISPLAYS.includes(v as GalleryDisplay) ? (v as GalleryDisplay) : "tour");

export function thumb(url: string, w = 256, h = 160): string {
  return /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url) ? url.replace("/image/upload/", `/image/upload/w_${w},h_${h},c_fill,q_auto,f_auto/`) : url;
}
