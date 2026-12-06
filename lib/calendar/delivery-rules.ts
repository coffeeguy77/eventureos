/** Coffee cart delivery entries: the pure rules (see syncJobCalendar). */
export const DELIVERY_FROM = "12:00", DELIVERY_TO = "16:00";
export const isCartText = (t: string | null | undefined) => /coffee[\s-]*carts?\b/i.test(t ?? "");
export function deliveryTitle(ev: { name: string; availability_tbc?: boolean }) {
  const name = ev.name.trim();
  return `${ev.availability_tbc ? "TBC - " : ""}Delivery | ${/^coffee[\s-]*carts?\b/i.test(name) ? name : `Coffee Cart | ${name}`}`;
}
