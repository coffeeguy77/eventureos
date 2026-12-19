/**
 * Site designs (Joomla templates) Web Culture has built for particular client sites, by domain.
 * The zip lives in public/downloads/joomla-templates/ and its source in integrations/joomla/templates/.
 * A site with an entry here gets an "Install new design" button on its Joomla card.
 */
export const JOOMLA_DESIGNS: Record<string, { name: string; file: string; version: string }> = {
  "thaimassagecanberra.com.au": { name: "Pro Thais Massage", file: "prothais.zip", version: "1.7.1" },
};
export const joomlaDesignFor = (domain: string) => JOOMLA_DESIGNS[domain.toLowerCase().replace(/^www\./, "")] ?? null;
