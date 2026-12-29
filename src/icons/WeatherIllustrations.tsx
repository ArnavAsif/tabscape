import React from 'react';

export function getWeatherConditionLabel(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code === 1) return 'Mainly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code >= 45 && code <= 48) return 'Misty Fog';
  if (code >= 51 && code <= 57) return 'Light Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snowfall';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 85 && code <= 86) return 'Snow Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Fair';
}

/**
 * Art-directed multi-tone SVG weather illustrations (crisp at 18px pill or 52px hero panel).
 */
export const WeatherIllustration: React.FC<{ code: number; className?: string }> = ({
  code,
  className = 'w-8 h-8',
}) => {
  // Clear Sky
  if (code === 0 || code === 1) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="ts-sun-grad" cx="38%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#EA580C" />
          </radialGradient>
        </defs>
        <circle cx="24" cy="24" r="11" fill="url(#ts-sun-grad)" />
        <g stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" opacity="0.85">
          <line x1="24" y1="5" x2="24" y2="9" />
          <line x1="24" y1="39" x2="24" y2="43" />
          <line x1="5" y1="24" x2="9" y2="24" />
          <line x1="39" y1="24" x2="43" y2="24" />
          <line x1="10.6" y1="10.6" x2="13.4" y2="13.4" />
          <line x1="34.6" y1="34.6" x2="37.4" y2="37.4" />
          <line x1="37.4" y1="10.6" x2="34.6" y2="13.4" />
          <line x1="13.4" y1="34.6" x2="10.6" y2="37.4" />
        </g>
      </svg>
    );
  }

  // Partly Cloudy
  if (code === 2) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <circle cx="30" cy="18" r="8.5" fill="#F59E0B" />
        <path
          d="M15 35h19a7 7 0 0 0 .8-13.9A9.5 9.5 0 0 0 16.5 19a6.5 6.5 0 0 0-1.5 16Z"
          fill="#E2E8F0"
          stroke="#CBD5E1"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  // Rain / Drizzle / Showers
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path
          d="M13 30h22a6.5 6.5 0 0 0 .7-13A9.5 9.5 0 0 0 17 15a6.5 6.5 0 0 0-4 15Z"
          fill="#94A3B8"
        />
        <g stroke="#38BDF8" strokeWidth="2.6" strokeLinecap="round">
          <line x1="17" y1="34" x2="15" y2="40" />
          <line x1="24" y1="35" x2="22" y2="41" />
          <line x1="31" y1="34" x2="29" y2="40" />
        </g>
      </svg>
    );
  }

  // Snow
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path
          d="M13 29h22a6.5 6.5 0 0 0 .7-13A9.5 9.5 0 0 0 17 14a6.5 6.5 0 0 0-4 15Z"
          fill="#CBD5E1"
        />
        <g fill="#7DD3FC">
          <circle cx="17" cy="36" r="2.2" />
          <circle cx="24" cy="39" r="2.2" />
          <circle cx="31" cy="36" r="2.2" />
        </g>
      </svg>
    );
  }

  // Thunderstorm
  if (code >= 95) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path
          d="M12 28h23a6.5 6.5 0 0 0 .7-13A9.5 9.5 0 0 0 16.5 13a6.5 6.5 0 0 0-4.5 15Z"
          fill="#64748B"
        />
        <path d="M25 27 19 36h5l-1.5 7L30 33h-5l0-6Z" fill="#FBBF24" />
      </svg>
    );
  }

  // Overcast / Fog
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        d="M13 31h22a6.8 6.8 0 0 0 .8-13.5A9.5 9.5 0 0 0 17 15.5a6.5 6.5 0 0 0-4 15.5Z"
        fill="#CBD5E1"
      />
      {code >= 45 && code <= 48 && (
        <g stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" opacity="0.75">
          <line x1="12" y1="36" x2="36" y2="36" />
          <line x1="16" y1="41" x2="32" y2="41" />
        </g>
      )}
    </svg>
  );
};
