import type { WeatherCache } from '@/types';

export interface GeocodedCity {
  id: string;
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

const WEATHER_LOCK_KEY = 'tabscape_weather_inflight_v1';
export const WEATHER_CACHE_TTL_MS = 20 * 60 * 1000; // 20 minutes

export function formatTemperature(tempC: number, unit: 'C' | 'F'): number {
  return unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
}

export function formatUpdatedAgo(fetchedAt: number): string {
  if (!fetchedAt) return 'Not updated yet';
  const diffMin = Math.max(0, Math.floor((Date.now() - fetchedAt) / 60_000));
  if (diffMin < 1) return 'Updated just now';
  if (diffMin < 60) return `Updated ${diffMin}m ago`;
  const hrs = Math.floor(diffMin / 60);
  return `Updated ${hrs}h ago`;
}

/** Search matching cities globally (Bangladesh, India, UK, US, Japan, Australia, UAE, etc.) */
export async function searchCities(query: string): Promise<GeocodedCity[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('City search service unavailable');
  const data = await res.json();
  const list = Array.isArray(data.results) ? data.results : [];
  return list.map(
    (item: {
      id?: number;
      name: string;
      admin1?: string;
      country?: string;
      country_code?: string;
      latitude: number;
      longitude: number;
      timezone?: string;
    }) => ({
      id: String(item.id ?? `${item.latitude},${item.longitude}`),
      name: item.name,
      region: item.admin1 ?? '',
      country: item.country ?? item.country_code ?? '',
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
      timezone: item.timezone,
    })
  );
}

/** Reverse geocode lat/lon into city, region, and country without exposing user identifiers */
export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<{ city: string; region: string; country: string }> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
      latitude.toFixed(4)
    )}&longitude=${encodeURIComponent(longitude.toFixed(4))}&localityLanguage=en`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Reverse geocode failed');
    const data = await res.json();
    const city =
      data.city ||
      data.locality ||
      data.principalSubdivision ||
      `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`;
    return {
      city: String(city),
      region: typeof data.principalSubdivision === 'string' ? data.principalSubdivision : '',
      country: typeof data.countryName === 'string' ? data.countryName : '',
    };
  } catch {
    // Never invent a fake city name; display accurate coordinates if reverse geocoding is unreachable
    return {
      city: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
      region: '',
      country: '',
    };
  }
}

/** Request browser Geolocation API explicitly after user clicks "Auto Location" */
export function requestBrowserCoordinates(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Location services are unavailable in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission denied. Search and choose your city manually.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Location lookup timed out. Please try again or choose your city manually.'));
        } else {
          reject(new Error('Could not detect current location. Choose your city manually.'));
        }
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 }
    );
  });
}

function tryAcquireCrossTabFetchLock(key: string): boolean {
  try {
    if (typeof localStorage === 'undefined') return true;
    const raw = localStorage.getItem(WEATHER_LOCK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { key: string; ts: number };
      if (parsed.key === key && Date.now() - parsed.ts < 8000) {
        return false; // Another tab is already fetching this exact location
      }
    }
    localStorage.setItem(WEATHER_LOCK_KEY, JSON.stringify({ key, ts: Date.now() }));
    return true;
  } catch {
    return true;
  }
}

function releaseCrossTabFetchLock(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(WEATHER_LOCK_KEY);
    }
  } catch {
    // ignore
  }
}

/**
 * Fetch genuine Open-Meteo weather data strictly for the given coordinates.
 * Never mixes coordinates from one city with the name of another.
 */
export async function fetchWeatherForLocation(params: {
  latitude: number;
  longitude: number;
  city: string;
  region?: string;
  country?: string;
  source: 'manual' | 'auto';
  unit: 'C' | 'F';
  force?: boolean;
}): Promise<WeatherCache | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('offline');
  }
  const lockKey = `${params.latitude.toFixed(3)},${params.longitude.toFixed(3)}`;
  if (!params.force && !tryAcquireCrossTabFetchLock(lockKey)) {
    return null; // Deduplicated across tabs
  }
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${params.latitude}&longitude=${params.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Weather provider temporarily unavailable');
    const data = await res.json();
    const daily = (data.daily?.time ?? []).map((date: string, i: number) => ({
      date,
      weatherCode: Number(data.daily.weather_code?.[i] ?? 0),
      maxC: Number(data.daily.temperature_2m_max?.[i] ?? 0),
      minC: Number(data.daily.temperature_2m_min?.[i] ?? 0),
    }));

    return {
      locationConfigured: true,
      locationSource: params.source,
      city: params.city,
      region: params.region ?? '',
      country: params.country ?? '',
      timezone: typeof data.timezone === 'string' ? data.timezone : undefined,
      latitude: params.latitude,
      longitude: params.longitude,
      unit: params.unit,
      fetchedAt: Date.now(),
      current: {
        tempC: Number(data.current?.temperature_2m ?? 0),
        feelsLikeC: Number(data.current?.apparent_temperature ?? 0),
        humidity: Number(data.current?.relative_humidity_2m ?? 0),
        windKmh: Number(data.current?.wind_speed_10m ?? 0),
        weatherCode: Number(data.current?.weather_code ?? 0),
      },
      daily,
    };
  } finally {
    releaseCrossTabFetchLock();
  }
}
