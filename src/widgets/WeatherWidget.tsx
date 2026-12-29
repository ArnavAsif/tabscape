import React, { useEffect, useState } from 'react';
import {
  Wind,
  Droplets,
  MapPin,
  RefreshCw,
  Search,
  Navigation,
  AlertCircle,
} from 'lucide-react';
import { useTabscapeStore } from '@/stores/useTabscapeStore';
import {
  WEATHER_CACHE_TTL_MS,
  fetchWeatherForLocation,
  formatTemperature,
  formatUpdatedAgo,
  requestBrowserCoordinates,
  reverseGeocode,
  searchCities,
  type GeocodedCity,
} from '@/services/weatherService';
import {
  WeatherIllustration,
  getWeatherConditionLabel,
} from '@/icons/WeatherIllustrations';
import { Tooltip } from '@/components/Tooltip';

export const WeatherWidget: React.FC = () => {
  const weather = useTabscapeStore((s) => s.weather);
  const updateWeather = useTabscapeStore((s) => s.updateWeather);
  const pushToast = useTabscapeStore((s) => s.pushToast);

  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(!weather.locationConfigured);
  const [cityQuery, setCityQuery] = useState('');
  const [matches, setMatches] = useState<GeocodedCity[]>([]);
  const [searching, setSearching] = useState(false);

  const refreshConfiguredWeather = async (force = false) => {
    if (
      !weather.locationConfigured ||
      weather.latitude === null ||
      weather.longitude === null
    ) {
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const next = await fetchWeatherForLocation({
        latitude: weather.latitude,
        longitude: weather.longitude,
        city: weather.city,
        region: weather.region,
        country: weather.country,
        source: weather.locationSource === 'auto' ? 'auto' : 'manual',
        unit: weather.unit,
        force,
      });
      if (next) updateWeather(next);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Weather unavailable';
      setErrorMsg(msg === 'offline' ? 'Offline — showing cached forecast' : msg);
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh ONLY if user already configured a location AND cache expired (>20m)
  useEffect(() => {
    if (
      weather.locationConfigured &&
      weather.latitude !== null &&
      weather.longitude !== null &&
      Date.now() - weather.fetchedAt > WEATHER_CACHE_TTL_MS
    ) {
      refreshConfiguredWeather(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weather.locationConfigured, weather.latitude, weather.longitude]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = cityQuery.trim();
    if (q.length < 2) return;
    setSearching(true);
    setErrorMsg(null);
    try {
      const found = await searchCities(q);
      setMatches(found);
      if (found.length === 0) {
        setErrorMsg(`No city found for "${q}". Try another spelling.`);
      }
    } catch {
      setErrorMsg('City lookup unavailable while offline.');
    } finally {
      setSearching(false);
    }
  };

  const selectCity = async (city: GeocodedCity) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const next = await fetchWeatherForLocation({
        latitude: city.latitude,
        longitude: city.longitude,
        city: city.name,
        region: city.region,
        country: city.country,
        source: 'manual',
        unit: weather.unit,
        force: true,
      });
      if (next) {
        updateWeather(next);
        setSearchOpen(false);
        setCityQuery('');
        setMatches([]);
      }
    } catch {
      setErrorMsg('Could not load weather for that city right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleAutoDetect = async () => {
    setLocating(true);
    setErrorMsg(null);
    try {
      const coords = await requestBrowserCoordinates();
      const place = await reverseGeocode(coords.latitude, coords.longitude);
      const next = await fetchWeatherForLocation({
        latitude: coords.latitude,
        longitude: coords.longitude,
        city: place.city,
        region: place.region,
        country: place.country,
        source: 'auto',
        unit: weather.unit,
        force: true,
      });
      if (next) {
        updateWeather(next);
        setSearchOpen(false);
        setMatches([]);
        pushToast(`Weather updated for ${place.city}.`, 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to detect location.';
      setErrorMsg(msg);
      pushToast(msg, 'info');
    } finally {
      setLocating(false);
    }
  };

  // Clean "Set your location" empty state — never fabricates a city or temperature
  if (!weather.locationConfigured || !weather.current) {
    return (
      <div className="flex flex-col gap-3" data-testid="weather-unset">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)' }}
          >
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold">Set your location</div>
            <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--ts-fg-muted)' }}>
              Search your city or enable location access for accurate local weather.
            </p>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
          <div className="flex-1 flex items-center gap-1.5 px-2.5 py-1.5 ts-input">
            <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ts-fg-muted)' }} />
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="Search city (e.g. Dhaka, London, Tokyo)…"
              aria-label="Search weather city"
              className="ts-bare-input w-full text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }}
          >
            {searching ? '…' : 'Find'}
          </button>
        </form>

        <button
          type="button"
          onClick={handleAutoDetect}
          disabled={locating}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium ts-interactive cursor-pointer"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          <Navigation className="w-3.5 h-3.5" />
          {locating ? 'Detecting location…' : 'Use Current Location'}
        </button>

        {errorMsg && (
          <div className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {matches.length > 0 && (
          <div
            className="rounded-xl border p-1 space-y-0.5 max-h-36 overflow-y-auto"
            style={{
              borderColor: 'var(--ts-border)',
              backgroundColor: 'var(--ts-surface-secondary)',
            }}
          >
            {matches.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => selectCity(m)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-left ts-menu-item cursor-pointer"
              >
                <span className="font-medium truncate">
                  {m.name}
                  {m.region ? `, ${m.region}` : ''}
                </span>
                <span className="text-[11px] shrink-0 ml-2" style={{ color: 'var(--ts-fg-muted)' }}>
                  {m.country}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const locationDisplay = [weather.city, weather.country].filter(Boolean).join(', ');
  const conditionLabel = getWeatherConditionLabel(weather.current.weatherCode);

  return (
    <div className="flex flex-col gap-3" data-testid="weather-active">
      {/* Location & Unit row */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 font-semibold hover:underline cursor-pointer truncate"
        >
          <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ts-accent)' }} />
          <span className="truncate">{locationDisplay}</span>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <Tooltip content="Switch Celsius / Fahrenheit">
            <button
              type="button"
              onClick={() => updateWeather({ unit: weather.unit === 'C' ? 'F' : 'C' })}
              className="px-2 py-0.5 rounded-full font-semibold border text-[11px] ts-interactive cursor-pointer"
              style={{ borderColor: 'var(--ts-border)' }}
              aria-label="Toggle Celsius or Fahrenheit"
            >
              °{weather.unit}
            </button>
          </Tooltip>
          <Tooltip content="Refresh weather">
            <button
              type="button"
              onClick={() => refreshConfiguredWeather(true)}
              disabled={loading}
              aria-label="Refresh weather"
              className="p-1.5 rounded-full ts-interactive cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </Tooltip>
        </div>
      </div>

      {searchOpen && (
        <div className="space-y-2">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
            <div className="flex-1 flex items-center gap-1.5 px-2.5 py-1.5 ts-input">
              <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ts-fg-muted)' }} />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Change city…"
                aria-label="Search weather city"
                className="ts-bare-input w-full text-xs"
              />
            </div>
            <Tooltip content="Detect my current location">
              <button
                type="button"
                onClick={handleAutoDetect}
                disabled={locating}
                aria-label="Use current location"
                className="p-2 rounded-xl border ts-interactive cursor-pointer"
                style={{ borderColor: 'var(--ts-border)' }}
              >
                <Navigation className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
          </form>

          {matches.length > 0 && (
            <div
              className="rounded-xl border p-1 space-y-0.5 max-h-32 overflow-y-auto"
              style={{
                borderColor: 'var(--ts-border)',
                backgroundColor: 'var(--ts-surface-secondary)',
              }}
            >
              {matches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectCity(m)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-left ts-menu-item cursor-pointer"
                >
                  <span className="font-medium truncate">
                    {m.name}
                    {m.region ? `, ${m.region}` : ''}
                  </span>
                  <span className="text-[11px] shrink-0 ml-2" style={{ color: 'var(--ts-fg-muted)' }}>
                    {m.country}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Temp + Bespoke SVG Illustration */}
      <div className="flex items-center justify-between gap-3 py-1">
        <div>
          <div className="text-[44px] font-semibold font-ts-space-grotesk tracking-[-0.04em] tabular-nums leading-none">
            {formatTemperature(weather.current.tempC, weather.unit)}°
          </div>
          <div className="text-[13px] font-medium mt-1.5" style={{ color: 'var(--ts-fg-secondary)' }}>
            {conditionLabel} · Feels {formatTemperature(weather.current.feelsLikeC, weather.unit)}°
          </div>
        </div>
        <WeatherIllustration code={weather.current.weatherCode} className="w-14 h-14 shrink-0" />
      </div>

      {/* Humidity, Wind & Timestamp */}
      <div
        className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px]"
        style={{ color: 'var(--ts-fg-muted)' }}
      >
        <span className="inline-flex items-center gap-1">
          <Droplets className="w-3.5 h-3.5 text-sky-500" />
          {weather.current.humidity}%
        </span>
        <span className="inline-flex items-center gap-1">
          <Wind className="w-3.5 h-3.5 text-teal-500" />
          {Math.round(weather.current.windKmh)} km/h
        </span>
        <span className="ml-auto">{formatUpdatedAgo(weather.fetchedAt)}</span>
      </div>

      {errorMsg && (
        <div className="text-[11px] text-amber-600 dark:text-amber-400">{errorMsg}</div>
      )}

      {/* 5-day compact forecast */}
      {weather.daily.length > 0 && (
        <div
          className="grid grid-cols-5 gap-1.5 pt-2.5 border-t"
          style={{ borderColor: 'var(--ts-divider)' }}
        >
          {weather.daily.slice(0, 5).map((d) => {
            const dayLabel = new Date(`${d.date}T12:00:00`).toLocaleDateString(undefined, {
              weekday: 'short',
            });
            return (
              <div
                key={d.date}
                className="flex flex-col items-center py-1.5 px-1 rounded-xl text-[11px]"
                style={{ backgroundColor: 'var(--ts-surface-secondary)' }}
              >
                <span className="font-medium" style={{ color: 'var(--ts-fg-muted)' }}>
                  {dayLabel}
                </span>
                <WeatherIllustration code={d.weatherCode} className="w-5 h-5 my-0.5" />
                <span className="font-semibold tabular-nums">
                  {formatTemperature(d.maxC, weather.unit)}°
                </span>
                <span className="tabular-nums text-[10px]" style={{ color: 'var(--ts-fg-muted)' }}>
                  {formatTemperature(d.minC, weather.unit)}°
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default WeatherWidget;
