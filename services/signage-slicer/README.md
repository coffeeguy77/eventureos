# Signage slicing service

Prices 3D prints for the signage showroom from a real slice: print time and filament weight from PrusaSlicer
(Prusa MK4) and OrcaSlicer (Bambu Lab X1 Carbon, up to 4 colours with the AMS).

## Deploy (Railway)
1. New service from this folder (`services/signage-slicer`), Dockerfile build.
2. Variables: `SLICER_KEY` (a long random secret), `PRUSASLICER_APPIMAGE_URL`, `ORCASLICER_APPIMAGE_URL`
   (the official Linux AppImage downloads from each project's GitHub releases).
3. In Vercel (EventureOS): `SIGNAGE_SLICER_URL` = the service's https address, `SIGNAGE_SLICER_KEY` = the same secret.
4. `GET /health` shows whether both slicers are installed.

## Profiles — export your own, so prices match your printers
Put files in `profiles/<slicer>/<kind>/<name>.ini|json`. `<name>` is what EventureOS → Printing → 3D printers sends:
- `printer/` — the printer profile name (e.g. `profiles/prusaslicer/printer/Original Prusa MK4 0.4 nozzle.ini`,
  exported from PrusaSlicer with File → Export → Export Config; for OrcaSlicer the machine preset JSON).
- `filament/` — the material code or filament profile name (e.g. `profiles/prusaslicer/filament/pla.ini`).
- `process/` — the quality's process profile name (OrcaSlicer process JSON / PrusaSlicer print settings).

A missing printer profile returns a clear error, and the showroom falls back to "we'll quote you".
