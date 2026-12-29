import React, { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { matchBrandIcon } from '@/icons/BrandIcons';
import { useMediaUrl } from '@/hooks/useMediaAndVisibility';
import { getFaviconUrl } from '@/utils/url';

const FAVICON_CACHE_KEY = 'tabscape_favicon_status_v1';

type FaviconCacheMap = Record<string, { url: string; ok: boolean; ts: number }>;

function readFaviconCache(): FaviconCacheMap {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(FAVICON_CACHE_KEY);
    return raw ? (JSON.parse(raw) as FaviconCacheMap) : {};
  } catch {
    return {};
  }
}

function writeFaviconStatus(origin: string, url: string, ok: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const map = readFaviconCache();
    map[origin] = { url, ok, ts: Date.now() };
    // Cap cache to 120 origins
    const keys = Object.keys(map);
    if (keys.length > 120) {
      keys
        .sort((a, b) => (map[a]?.ts ?? 0) - (map[b]?.ts ?? 0))
        .slice(0, keys.length - 120)
        .forEach((k) => delete map[k]);
    }
    localStorage.setItem(FAVICON_CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export interface AppIconProps {
  title: string;
  url: string;
  presetKey?: string;
  customIconMediaId?: string | null;
  size?: 'sm' | 'md' | 'lg';
  shape?: 'rounded' | 'circle' | 'squircle' | 'minimal';
  isDarkSurface?: boolean;
}

/**
 * 6-tier Authentic App Icon Resolver:
 * 1. User-uploaded custom icon (IndexedDB)
 * 2. Bundled recognizable brand SVG icon (by preset key OR URL domain)
 * 3. Cached genuine website favicon
 * 4. Safely retrieved origin favicon (zero third-party tracking relays)
 * 5. Professionally designed neutral vector fallback (Globe)
 * 6. Initial-based fallback only if URL has no valid host
 */
export const AppIcon: React.FC<AppIconProps> = ({
  title,
  url,
  presetKey,
  customIconMediaId,
  size = 'md',
  shape = 'squircle',
  isDarkSurface = false,
}) => {
  const customUrl = useMediaUrl(customIconMediaId);
  const brand = matchBrandIcon(presetKey, url);

  let origin = '';
  try {
    origin = new URL(url).origin;
  } catch {
    origin = '';
  }

  const cachedEntry = origin ? readFaviconCache()[origin] : undefined;
  const candidateFavicon = !customUrl && !brand ? getFaviconUrl(url) : null;
  const skipFavicon = cachedEntry && !cachedEntry.ok && Date.now() - cachedEntry.ts < 86400_000;

  const [faviconState, setFaviconState] = useState<'idle' | 'loaded' | 'failed'>(() => {
    if (!candidateFavicon || skipFavicon) return 'failed';
    return cachedEntry?.ok ? 'loaded' : 'idle';
  });

  useEffect(() => {
    if (!candidateFavicon || skipFavicon) {
      setFaviconState('failed');
    } else {
      setFaviconState(cachedEntry?.ok ? 'loaded' : 'idle');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateFavicon, skipFavicon]);

  const boxClass =
    size === 'sm'
      ? 'w-11 h-11'
      : size === 'lg'
      ? 'w-[58px] h-[58px]'
      : 'w-[var(--ts-dock-icon)] h-[var(--ts-dock-icon)]';
  const glyphClass =
    size === 'sm'
      ? 'w-5 h-5'
      : size === 'lg'
      ? 'w-7 h-7'
      : 'w-[var(--ts-dock-glyph)] h-[var(--ts-dock-glyph)]';
  const radiusClass =
    shape === 'circle'
      ? 'rounded-full'
      : shape === 'rounded'
      ? 'rounded-xl'
      : shape === 'minimal'
      ? 'rounded-lg'
      : 'rounded-[17px]';

  // 1. User-uploaded custom icon
  if (customUrl) {
    return (
      <div
        className={`${boxClass} ${radiusClass} overflow-hidden shrink-0 border flex items-center justify-center`}
        style={{
          borderColor: 'var(--ts-border)',
          backgroundColor: 'var(--ts-surface-elevated)',
        }}
      >
        <img src={customUrl} alt="" className="w-full h-full object-cover" />
      </div>
    );
  }

  // 2. Bundled authentic brand SVG
  if (brand) {
    const bg = isDarkSurface ? brand.tileBgDark : brand.tileBgLight;
    const monoColor = isDarkSurface ? '#F4F6FA' : '#161926';
    return (
      <div
        className={`${boxClass} ${radiusClass} shrink-0 flex items-center justify-center border transition-colors duration-150`}
        style={{
          backgroundColor: bg,
          borderColor: isDarkSurface ? 'rgba(255,255,255,0.09)' : 'rgba(18,22,38,0.07)',
          boxShadow: isDarkSurface
            ? '0 2px 8px -2px rgba(0,0,0,0.45)'
            : '0 2px 8px -3px rgba(18,22,38,0.10)',
        }}
      >
        {brand.render({ className: glyphClass, monochromeColor: monoColor })}
      </div>
    );
  }

  // 3 & 4. Cached / safely retrieved origin favicon (with instant Globe fallback while loading so tiles are never blank)
  if (candidateFavicon && faviconState !== 'failed') {
    return (
      <div
        className={`${boxClass} ${radiusClass} relative shrink-0 flex items-center justify-center border overflow-hidden`}
        style={{
          backgroundColor:
            faviconState === 'loaded'
              ? 'var(--ts-surface-elevated)'
              : 'var(--ts-surface-secondary)',
          borderColor: 'var(--ts-border)',
          color: 'var(--ts-fg-icon)',
        }}
      >
        {faviconState !== 'loaded' && (
          <Globe className={`${glyphClass} opacity-75 pointer-events-none`} />
        )}
        <img
          src={candidateFavicon}
          alt=""
          className={`${glyphClass} object-contain transition-opacity duration-150 ${
            faviconState === 'loaded' ? 'opacity-100' : 'opacity-0 absolute'
          }`}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth > 0) {
              setFaviconState('loaded');
              if (origin) writeFaviconStatus(origin, candidateFavicon, true);
            } else {
              setFaviconState('failed');
              if (origin) writeFaviconStatus(origin, candidateFavicon, false);
            }
          }}
          onError={() => {
            setFaviconState('failed');
            if (origin) writeFaviconStatus(origin, candidateFavicon, false);
          }}
        />
      </div>
    );
  }

  // 5. Professionally designed neutral fallback icon (Globe)
  if (origin) {
    return (
      <div
        className={`${boxClass} ${radiusClass} shrink-0 flex items-center justify-center border`}
        style={{
          backgroundColor: 'var(--ts-surface-secondary)',
          borderColor: 'var(--ts-border)',
          color: 'var(--ts-fg-icon)',
        }}
      >
        <Globe className={`${glyphClass} opacity-80`} />
      </div>
    );
  }

  // 6. Initial-based fallback strictly as last resort
  return (
    <div
      className={`${boxClass} ${radiusClass} shrink-0 flex items-center justify-center border text-xs font-semibold`}
      style={{
        backgroundColor: 'var(--ts-surface-secondary)',
        borderColor: 'var(--ts-border)',
        color: 'var(--ts-fg-primary)',
      }}
    >
      {title.trim().slice(0, 1).toUpperCase() || '?'}
    </div>
  );
};
