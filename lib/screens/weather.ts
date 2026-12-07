/**
 * Weather fetch for the screen viewer. Uses Open-Meteo (free, no API key, no auth) and caches
 * responses in-process for 10 minutes so hundreds of 7-second polls don't hit the endpoint.
 *
 * Returns null on any error — the viewer just hides the overlay rather than showing a loud failure.
 */

export interface Weather {
  temp_c: number;
  code: number;
  label: string;
  /** false at night — the band shows a moon instead of the sun. */
  is_day: boolean;
}

type CacheEntry = { at: number; w: Weather | null };
const CACHE = new Map<string, CacheEntry>();
const TTL_MS = 10 * 60 * 1000;

/** Translate Open-Meteo WMO weather codes to a short label. Reference: https://open-meteo.com/en/docs */
function labelForCode(code: number): string {
  if (code === 0) return "Clear";
  if (code === 1) return "Mostly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Showers";
  if (code === 85 || code === 86) return "Snow showers";
  if (code >= 95) return "Thunder";
  return "";
}

export async function fetchWeather(lat: number | null, lon: number | null): Promise<Weather | null> {
  if (lat === null || lon === null || Number.isNaN(lat) || Number.isNaN(lon)) return null;
  const key = `${lat.toFixed(3)}:${lon.toFixed(3)}`;
  const now = Date.now();
  const hit = CACHE.get(key);
  if (hit && now - hit.at < TTL_MS) return hit.w;

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m,weather_code,is_day&timezone=auto`;
    const r = await fetch(url, {
      signal: AbortSignal.timeout(4000),
      // No cache header — Open-Meteo already has sensible caching upstream and we have our own above.
    });
    if (!r.ok) {
      CACHE.set(key, { at: now, w: null });
      return null;
    }
    const d = (await r.json()) as {
      current?: { temperature_2m?: number; weather_code?: number; is_day?: number };
    };
    const temp = d.current?.temperature_2m;
    const code = d.current?.weather_code;
    if (typeof temp !== "number" || typeof code !== "number") {
      CACHE.set(key, { at: now, w: null });
      return null;
    }
    const w: Weather = { temp_c: temp, code, label: labelForCode(code), is_day: d.current?.is_day !== 0 };
    CACHE.set(key, { at: now, w });
    return w;
  } catch {
    CACHE.set(key, { at: now, w: null });
    return null;
  }
}
