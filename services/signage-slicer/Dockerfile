# Signage slicing service — PrusaSlicer (Prusa MK4) and OrcaSlicer (Bambu Lab X1 Carbon profiles), headless.
# The slicer downloads are build arguments: set them to the official Linux AppImage release URLs
# (github.com/prusa3d/PrusaSlicer/releases and github.com/OrcaSlicer/OrcaSlicer/releases) in Railway's variables.
FROM ubuntu:24.04
ARG PRUSASLICER_APPIMAGE_URL
ARG ORCASLICER_APPIMAGE_URL
ENV DEBIAN_FRONTEND=noninteractive PYTHONUNBUFFERED=1
RUN apt-get update && apt-get install -y --no-install-recommends python3 ca-certificates curl \
      libgl1 libegl1 libglu1-mesa libgtk-3-0 libwebkit2gtk-4.1-0 libgstreamer1.0-0 libgstreamer-plugins-base1.0-0 libfuse2 locales \
  && rm -rf /var/lib/apt/lists/* && locale-gen en_US.UTF-8
RUN test -n "$PRUSASLICER_APPIMAGE_URL" && test -n "$ORCASLICER_APPIMAGE_URL" \
  && mkdir -p /opt && cd /opt \
  && curl -fsSL "$PRUSASLICER_APPIMAGE_URL" -o prusa.AppImage && chmod +x prusa.AppImage && ./prusa.AppImage --appimage-extract >/dev/null && mv squashfs-root prusaslicer && rm prusa.AppImage \
  && curl -fsSL "$ORCASLICER_APPIMAGE_URL" -o orca.AppImage && chmod +x orca.AppImage && ./orca.AppImage --appimage-extract >/dev/null && mv squashfs-root orcaslicer && rm orca.AppImage
ENV LANG=en_US.UTF-8 PRUSASLICER_BIN=/opt/prusaslicer/AppRun ORCASLICER_BIN=/opt/orcaslicer/AppRun PROFILES_DIR=/profiles
COPY server.py /app/server.py
COPY profiles /profiles
USER nobody
CMD ["python3", "/app/server.py"]
