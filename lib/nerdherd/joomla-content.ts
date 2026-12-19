import { prothaisContent } from "./joomla-content-prothais";
/**
 * Pages Web Culture has written for particular Joomla client sites, by domain. "Publish pages" on the site's Joomla card
 * sends them to the site, where they become ordinary Joomla articles with their own menu items (matched by alias, so
 * publishing again updates them). The HTML uses the classes of that site's design (integrations/joomla/templates).
 */
export type JoomlaPage = { alias: string; title: string; menu_title?: string; page_title?: string; parent: string; hide?: boolean; metadesc: string; html: string };
export type JoomlaContentPack = { pages: JoomlaPage[]; hideMenu: string[] };

const PACKS: Record<string, JoomlaContentPack> = { "thaimassagecanberra.com.au": prothaisContent };

export const joomlaContentFor = (domain: string) => PACKS[domain.toLowerCase().replace(/^www\./, "")] ?? null;
export const registerJoomlaContent = (domain: string, pack: JoomlaContentPack) => { PACKS[domain] = pack; };
