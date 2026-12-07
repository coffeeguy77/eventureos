#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# Hide the mouse cursor on a DietPi+Chromium kiosk box (Bean Culture signage).
#
# Why: the app's /k/<token> page sets `cursor: none` via a global style, which
# catches 99% of cases. But the X11 system cursor can still flash briefly when
# the pointer moves or an input device fires. `unclutter-xfixes` watches X11
# and hides the system cursor whenever it sits still for N seconds.
#
# Usage (as root on each DietPi box — plug keyboard in or SSH):
#   wget -O /tmp/hide-cursor-dietpi.sh \
#     https://www.eventureos.com.au/docs/screens/hide-cursor-dietpi.sh \
#     && bash /tmp/hide-cursor-dietpi.sh
#
# Or scp it across and run.  Idempotent — safe to re-run.
# ──────────────────────────────────────────────────────────────────────────────

set -euo pipefail

echo "[1/4] Installing unclutter-xfixes…"
# -xfixes is the modern fork; falls back to plain unclutter if unavailable.
if ! apt-get install -y unclutter-xfixes >/dev/null 2>&1; then
  echo "       unclutter-xfixes not found, installing plain unclutter…"
  apt-get install -y unclutter >/dev/null
  UNCLUTTER_BIN="unclutter"
  UNCLUTTER_ARGS="-idle 0 -root"
else
  UNCLUTTER_BIN="unclutter-xfixes"
  UNCLUTTER_ARGS="--timeout 0 --hide-on-touch --fork"
fi

echo "[2/4] Dropping autostart entry for unclutter…"
AUTOSTART_DIR="/etc/xdg/autostart"
mkdir -p "$AUTOSTART_DIR"
cat > "$AUTOSTART_DIR/hide-cursor.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Hide cursor
Comment=Hide the mouse cursor on the kiosk display
Exec=$UNCLUTTER_BIN $UNCLUTTER_ARGS
NoDisplay=true
X-GNOME-Autostart-enabled=true
EOF

echo "[3/4] Patching the DietPi autostart Chromium script (if present)…"
# DietPi's kiosk autostart writes a script here. We prepend an `unclutter &` call
# so the cursor is hidden before Chromium even draws.
DIETPI_AUTOSTART="/var/lib/dietpi/dietpi-autostart/custom.sh"
if [[ -f "$DIETPI_AUTOSTART" ]]; then
  if ! grep -q "unclutter" "$DIETPI_AUTOSTART"; then
    # Insert after the shebang line.
    sed -i "2i\\
# Hide mouse cursor on the kiosk display\\
$UNCLUTTER_BIN $UNCLUTTER_ARGS &\\
" "$DIETPI_AUTOSTART"
    echo "       Added unclutter to $DIETPI_AUTOSTART"
  else
    echo "       Already patched."
  fi
else
  echo "       $DIETPI_AUTOSTART not present — skipping (you may need to add '$UNCLUTTER_BIN $UNCLUTTER_ARGS &' to your own autostart)."
fi

echo "[4/4] Starting unclutter now (if an X session is running)…"
if pgrep -x Xorg >/dev/null 2>&1 || pgrep -x X >/dev/null 2>&1; then
  pkill -x "$UNCLUTTER_BIN" 2>/dev/null || true
  DISPLAY=${DISPLAY:-:0} $UNCLUTTER_BIN $UNCLUTTER_ARGS >/dev/null 2>&1 &
  echo "       Started."
else
  echo "       No X session detected — unclutter will fire on next boot."
fi

echo ""
echo "Done. Cursor should now stay hidden. Reboot if you want to confirm it survives a cold start:"
echo "    sudo reboot"
