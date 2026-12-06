#!/usr/bin/env bash
# Install Plymouth + a Bean Culture splash on this DietPi kiosk box. Idempotent — safe to run twice.
# Usage from your Mac:
#   ssh root@192.168.1.100 'bash -s' < docs/screens/install-splash.sh
#   ssh root@192.168.1.209 'bash -s' < docs/screens/install-splash.sh
#   ssh root@192.168.1.246 'bash -s' < docs/screens/install-splash.sh
set -euo pipefail

echo "[splash] installing plymouth…"
apt-get update -qq
apt-get install -y -qq plymouth plymouth-themes plymouth-label

THEME_DIR=/usr/share/plymouth/themes/bean-culture
mkdir -p "$THEME_DIR"

cat > "$THEME_DIR/bean-culture.plymouth" <<'EOF'
[Plymouth Theme]
Name=Bean Culture
Description=Bean Culture kiosk splash
ModuleName=script

[script]
ImageDir=/usr/share/plymouth/themes/bean-culture
ScriptFile=/usr/share/plymouth/themes/bean-culture/bean-culture.script
EOF

cat > "$THEME_DIR/bean-culture.script" <<'EOF'
Window.SetBackgroundTopColor(0.102, 0.078, 0.062);
Window.SetBackgroundBottomColor(0.059, 0.043, 0.031);

title_image = Image.Text("Bean Culture", 0.831, 0.646, 0.459, 1.0, "Serif 72");
sub_image   = Image.Text("brewing...",   0.545, 0.455, 0.392, 1.0, "Sans 24");

title_sprite = Sprite(title_image);
title_sprite.SetX(Window.GetWidth()  / 2 - title_image.GetWidth()  / 2);
title_sprite.SetY(Window.GetHeight() / 2 - title_image.GetHeight() / 2 - 30);

sub_sprite = Sprite(sub_image);
sub_sprite.SetX(Window.GetWidth()  / 2 - sub_image.GetWidth()  / 2);
sub_sprite.SetY(Window.GetHeight() / 2 + 40);

dot_image = Image.Text(".", 0.831, 0.646, 0.459, 1.0, "Sans 48");
dot_sprite = Sprite(dot_image);
dot_sprite.SetX(Window.GetWidth()  / 2 - dot_image.GetWidth() / 2);
dot_sprite.SetY(Window.GetHeight() / 2 + 80);

tick = 0;
fun refresh_callback() {
    tick++;
    dot_sprite.SetOpacity(0.4 + 0.3 * Math.Sin(tick / 10));
}
Plymouth.SetRefreshFunction(refresh_callback);

fun message_callback(text) {
    sub_sprite.SetImage(Image.Text(text, 0.545, 0.455, 0.392, 1.0, "Sans 24"));
}
Plymouth.SetMessageFunction(message_callback);

fun quit_callback() {
    title_sprite.SetOpacity(0);
    sub_sprite.SetOpacity(0);
    dot_sprite.SetOpacity(0);
}
Plymouth.SetQuitFunction(quit_callback);
EOF

echo "[splash] enabling bean-culture theme..."
plymouth-set-default-theme -R bean-culture

if [ -f /boot/cmdline.txt ] && ! grep -q 'splash' /boot/cmdline.txt; then
  sed -i 's|$| quiet splash plymouth.ignore-serial-consoles|' /boot/cmdline.txt
fi

echo "[splash] done. reboot the box to see it: 'sudo reboot'"
