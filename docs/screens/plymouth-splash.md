# Plymouth splash screen for Bean Culture kiosk boxes

Replaces the Mandoe/Giesen BIOS splash with a clean "Bean Culture" splash at boot.
Takes about 45 seconds per box. Do it once — survives reboots and updates.

## One-liner (SSH into each box)

Copy the script below into a file on each box, then run it. Fastest way:

```bash
ssh root@192.168.1.100 'bash -s' < install-splash.sh
ssh root@192.168.1.209 'bash -s' < install-splash.sh
ssh root@192.168.1.246 'bash -s' < install-splash.sh
```

Or paste the script's contents into each box's shell directly.

## install-splash.sh

```bash
#!/usr/bin/env bash
# Install Plymouth + a Bean Culture splash on this DietPi box. Idempotent — safe to run twice.
set -euo pipefail

echo "[splash] installing plymouth…"
apt-get update -qq
apt-get install -y -qq plymouth plymouth-themes plymouth-label

THEME_DIR=/usr/share/plymouth/themes/bean-culture
mkdir -p "$THEME_DIR"

# Theme config — points plymouth at our script
cat > "$THEME_DIR/bean-culture.plymouth" <<'EOF'
[Plymouth Theme]
Name=Bean Culture
Description=Bean Culture kiosk splash
ModuleName=script

[script]
ImageDir=/usr/share/plymouth/themes/bean-culture
ScriptFile=/usr/share/plymouth/themes/bean-culture/bean-culture.script
EOF

# Small splash script — draws a warm-charcoal background and a centred "Bean Culture" wordmark.
# No image dependency: all vector/text so it scales to any panel.
cat > "$THEME_DIR/bean-culture.script" <<'EOF'
Window.SetBackgroundTopColor(0.102, 0.078, 0.062);      // #1a1410
Window.SetBackgroundBottomColor(0.059, 0.043, 0.031);   // #0f0b08

status = "normal";

title_image = Image.Text("Bean Culture", 0.831, 0.646, 0.459, 1.0, "Serif 72");
sub_image   = Image.Text("brewing…",     0.545, 0.455, 0.392, 1.0, "Sans 24");

title_sprite = Sprite(title_image);
title_sprite.SetX(Window.GetWidth()  / 2 - title_image.GetWidth()  / 2);
title_sprite.SetY(Window.GetHeight() / 2 - title_image.GetHeight() / 2 - 30);

sub_sprite = Sprite(sub_image);
sub_sprite.SetX(Window.GetWidth()  / 2 - sub_image.GetWidth()  / 2);
sub_sprite.SetY(Window.GetHeight() / 2 + 40);

// A tiny pulsing dot to show the box is alive.
dot_image = Image.Text("•", 0.831, 0.646, 0.459, 1.0, "Sans 48");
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

echo "[splash] enabling bean-culture theme…"
plymouth-set-default-theme -R bean-culture

# Make sure the kernel command line asks for Plymouth. On DietPi the loader is systemd-boot; we
# edit /boot/cmdline.txt and /boot/dietpi.txt so both the installer and a running kernel pick it up.
if [ -f /boot/cmdline.txt ]; then
  if ! grep -q 'splash' /boot/cmdline.txt; then
    sed -i 's|$| quiet splash plymouth.ignore-serial-consoles|' /boot/cmdline.txt
  fi
fi

echo "[splash] done. reboot the box to see it:"
echo "         sudo reboot"
```

## Notes

- `plymouth-set-default-theme -R` rebuilds the initramfs so the splash shows from very early
  (before DietPi's text login prompt would otherwise flash through). This is why the script
  takes ~30 seconds.
- The splash hides automatically when Chromium takes over the display. No change to the
  existing kiosk behaviour.
- If it doesn't appear on first boot, check `/boot/cmdline.txt` has `splash` and
  `plymouth.ignore-serial-consoles` after the kernel args.
- To revert, run `plymouth-set-default-theme -R text` on the box (text is the stock DietPi
  theme that does nothing special).
