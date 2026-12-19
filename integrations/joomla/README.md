# Web Culture Connector for Joomla

`plg_system_webculture` is a Joomla system plugin (one zip, works on Joomla 3.10, 4, 5 and 6) that lets Nerd Herd check a
site, back it up, install extension updates, sign staff in, and move Joomla up a version one step at a time
(3.10 → 4.4 → 5.4 → 6).

- Install: Joomla admin → Extensions → Install → Upload Package File → `public/downloads/webculture-connector-joomla.zip`.
- Key: Plugins → System - Web Culture Connector (starts `wccj_`). Paste it into Nerd Herd → Websites → the site.
- Requests: `index.php?wcc=/route`, signed exactly like the WordPress connector (see `lib/nerdherd/connector.ts`).
- Upgrades: `extract.php` puts the new files in place on its own (Joomla isn't loaded while its files change), then
  Joomla's own finishing-up runs under the new version.

Rebuild the download after changing the plugin:

    cd integrations/joomla/plg_system_webculture && zip -qr ../../../public/downloads/webculture-connector-joomla.zip . -x upgrade-state.php

Tested end to end on a clean site: 3.10.12 → 4.4.14 → 5.4.12 → 6.2.2 (PHP 8.3, PostgreSQL). Not yet built: restore from
a backup, payment lock, AI content edits, SEO, migrations to WordPress or LeadPages.
