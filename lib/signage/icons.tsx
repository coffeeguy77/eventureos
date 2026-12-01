import {
  Accessibility, AppWindow, Award, Box, Building2, Car, CircleDot, Construction, Flag, Hammer, Image as ImageIcon, Layers, Leaf, Lightbulb, Magnet, Monitor,
  Package, PanelTop, PenTool, Presentation, Ruler, Scissors, Shirt, Ship, Signpost, Spool, Sticker, Tag, TriangleAlert, Truck, Type, Wrench, type LucideIcon,
} from "lucide-react";

/** Icon keys stored on categories, subcategories, products and options (so icons are data, not code per product). */
export const SIGNAGE_ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  building: { icon: Building2, label: "Building" }, panel: { icon: PanelTop, label: "Panel" },
  vinyl: { icon: Spool, label: "Vinyl roll" }, vehicle: { icon: Car, label: "Vehicle" }, car: { icon: Car, label: "Car" },
  ute: { icon: Truck, label: "Ute" }, van: { icon: Truck, label: "Van" }, truck: { icon: Truck, label: "Truck" }, boat: { icon: Ship, label: "Boat" },
  magnet: { icon: Magnet, label: "Magnet" }, wheel: { icon: CircleDot, label: "Wheel" }, tag: { icon: Tag, label: "Tag" },
  flag: { icon: Flag, label: "Flag" }, banner: { icon: Flag, label: "Banner" }, window: { icon: AppWindow, label: "Window" },
  letters: { icon: Type, label: "Letters" }, stencil: { icon: Type, label: "Stencil" }, light: { icon: Lightbulb, label: "Light" },
  sticker: { icon: Sticker, label: "Sticker" }, badge: { icon: Award, label: "Badge" }, aframe: { icon: Signpost, label: "A-frame" },
  display: { icon: Presentation, label: "Display" }, shirt: { icon: Shirt, label: "Apparel" }, needle: { icon: Scissors, label: "Embroidery" },
  safety: { icon: TriangleAlert, label: "Safety" }, braille: { icon: Accessibility, label: "Accessibility" }, engrave: { icon: PenTool, label: "Engraving" },
  layers: { icon: Layers, label: "Layers" }, cube: { icon: Box, label: "3D" }, image: { icon: ImageIcon, label: "Image" }, screen: { icon: Monitor, label: "Screen" },
  wrench: { icon: Wrench, label: "Tools" }, install: { icon: Hammer, label: "Installation" }, survey: { icon: Ruler, label: "Measure" },
  pen: { icon: PenTool, label: "Design" }, cnc: { icon: Construction, label: "Fabrication" }, leaf: { icon: Leaf, label: "Sustainable" }, box: { icon: Package, label: "Product" },
};

export function SignageIcon({ name, className }: { name: string | null | undefined; className?: string }) {
  const I = (name && SIGNAGE_ICONS[name]?.icon) || Package;
  return <I className={className} aria-hidden strokeWidth={1.75} />;
}
