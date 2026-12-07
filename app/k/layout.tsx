/**
 * Layout for the public kiosk viewer (/k/<token>). The Chromium kiosk shows the mouse cursor on
 * top of the page in rare cases (X11 pointer briefly visible, hover states, etc). We force it
 * off at every level: html, body, and every descendant. This is paired with `unclutter` at the
 * OS level on the DietPi boxes — belt and braces.
 *
 * Nothing else here: layout.tsx is the only file where we can inject raw CSS that survives
 * hydration mismatches.
 */
export default function KioskLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-sync-scripts */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            html, body, * { cursor: none !important; }
            html, body { overflow: hidden; margin: 0; padding: 0; background: #000; }
            ::selection { background: transparent; color: inherit; }
          `,
        }}
      />
      {children}
    </>
  );
}
