import React, { memo, useEffect, useState } from 'react';
import type { ClockSettings } from '@/types';
import { useDocumentVisible } from '@/hooks/useMediaAndVisibility';

interface Props {
  clock: ClockSettings;
  compact?: boolean;
  align?: 'left' | 'center' | 'right';
}

const FONT_CLASS: Record<ClockSettings['fontFamily'], string> = {
  'space-grotesk': 'font-ts-space-grotesk',
  'dm-sans': 'font-ts-dm-sans',
  jakarta: 'font-ts-jakarta',
  outfit: 'font-ts-outfit',
  fraunces: 'font-ts-fraunces',
  mono: 'font-ts-mono',
};

const SIZE_STYLE: Record<ClockSettings['size'], React.CSSProperties> = {
  sm: { fontSize: 'var(--ts-clock-sm)' },
  md: { fontSize: 'var(--ts-clock-md)' },
  lg: { fontSize: 'var(--ts-clock-lg)' },
  xl: { fontSize: 'var(--ts-clock-xl)' },
};

const AnalogClockFace: React.FC<{ now: Date }> = ({ now }) => {
  const sec = now.getSeconds();
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;
  return (
    <svg
      width="78"
      height="78"
      viewBox="0 0 100 100"
      className="shrink-0"
      aria-label="Analog clock"
    >
      <circle
        cx="50"
        cy="50"
        r="45"
        fill="var(--ts-surface-primary)"
        stroke="var(--ts-border)"
        strokeWidth="2.5"
      />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
        <line
          key={deg}
          x1="50"
          y1="10"
          x2="50"
          y2={deg % 90 === 0 ? '17' : '14'}
          stroke="var(--ts-fg-primary)"
          strokeWidth={deg % 90 === 0 ? '2.6' : '1.4'}
          strokeLinecap="round"
          opacity={deg % 90 === 0 ? 0.8 : 0.35}
          transform={`rotate(${deg} 50 50)`}
        />
      ))}
      <line
        x1="50"
        y1="50"
        x2="50"
        y2="26"
        stroke="var(--ts-fg-primary)"
        strokeWidth="3.8"
        strokeLinecap="round"
        transform={`rotate(${hr * 30} 50 50)`}
      />
      <line
        x1="50"
        y1="50"
        x2="50"
        y2="17"
        stroke="var(--ts-fg-primary)"
        strokeWidth="2.6"
        strokeLinecap="round"
        transform={`rotate(${min * 6} 50 50)`}
      />
      <line
        x1="50"
        y1="55"
        x2="50"
        y2="15"
        stroke="var(--ts-accent)"
        strokeWidth="1.6"
        strokeLinecap="round"
        transform={`rotate(${sec * 6} 50 50)`}
      />
      <circle cx="50" cy="50" r="3.2" fill="var(--ts-accent)" />
    </svg>
  );
};

/**
 * Isolated real-time digital clock: keeps its own timer aligned to the next second/minute
 * and consumes regional adaptive hero foreground tokens (--ts-hero-fg / --ts-hero-fg-muted).
 */
export const DigitalClock: React.FC<Props> = memo(({ clock, compact, align = 'center' }) => {
  const visible = useDocumentVisible();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!visible) return;
    setNow(new Date());
    let timerId: number;

    const scheduleNext = () => {
      const current = new Date();
      setNow(current);
      const tickMs = clock.showSeconds || clock.showAnalog ? 1000 : 60_000;
      const remainder =
        tickMs === 1000
          ? 1000 - current.getMilliseconds()
          : 60_000 - (current.getSeconds() * 1000 + current.getMilliseconds());
      timerId = window.setTimeout(scheduleNext, Math.max(50, remainder + 12));
    };

    const init = new Date();
    const firstTick =
      clock.showSeconds || clock.showAnalog
        ? 1000 - init.getMilliseconds()
        : 60_000 - (init.getSeconds() * 1000 + init.getMilliseconds());
    timerId = window.setTimeout(scheduleNext, Math.max(50, firstTick + 12));

    return () => window.clearTimeout(timerId);
  }, [visible, clock.showSeconds, clock.showAnalog]);

  if (!clock.visible) return null;

  const hoursRaw = now.getHours();
  const hours = clock.format24h ? hoursRaw : hoursRaw % 12 || 12;
  const period = hoursRaw >= 12 ? 'PM' : 'AM';
  const hh = String(hours).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  const dateLabel = (() => {
    const parts: string[] = [];
    if (clock.showWeekday) {
      parts.push(now.toLocaleDateString(undefined, { weekday: 'long' }));
    }
    if (clock.showDate) {
      parts.push(now.toLocaleDateString(undefined, { month: 'long', day: 'numeric' }));
    }
    return parts.join(', ');
  })();

  const heroColor = clock.customColor ?? 'var(--ts-hero-fg)';
  const fontCls = FONT_CLASS[clock.fontFamily] ?? 'font-ts-space-grotesk';
  const sizeStyle: React.CSSProperties = compact
    ? { fontSize: 'var(--ts-clock-md)' }
    : SIZE_STYLE[clock.size];

  const renderTime = () => {
    if (clock.style === 'split') {
      return (
        <div className={`inline-flex items-center gap-2 ${fontCls} font-bold tracking-tight`}>
          <span
            className="px-4 py-1.5 rounded-2xl border"
            style={{
              backgroundColor: 'var(--ts-surface-primary)',
              borderColor: 'var(--ts-border)',
              color: clock.customColor ?? 'var(--ts-primary)',
            }}
          >
            {hh}
          </span>
          <span style={{ color: heroColor }} className="opacity-45">:</span>
          <span
            className="px-4 py-1.5 rounded-2xl border"
            style={{
              backgroundColor: 'var(--ts-surface-primary)',
              borderColor: 'var(--ts-border)',
              color: clock.customColor ?? 'var(--ts-accent)',
            }}
          >
            {mm}
          </span>
          {clock.showSeconds && (
            <span className="text-2xl opacity-70 font-medium self-end pb-1.5" style={{ color: heroColor }}>
              :{ss}
            </span>
          )}
          {!clock.format24h && (
            <span className="text-base font-semibold opacity-70 self-end pb-2" style={{ color: heroColor }}>
              {period}
            </span>
          )}
        </div>
      );
    }

    if (clock.style === 'pill') {
      return (
        <div
          className={`inline-flex items-baseline gap-2 px-8 py-3 rounded-full border backdrop-blur-md ${fontCls} font-semibold tracking-[-0.04em]`}
          style={{
            backgroundColor: 'var(--ts-surface-primary)',
            borderColor: 'var(--ts-border)',
            boxShadow: 'var(--ts-surface-highlight), var(--ts-shadow-soft)',
            color: clock.customColor ?? 'var(--ts-fg-primary)',
          }}
        >
          <span style={sizeStyle}>
            {hh}:<span key={mm} className="ts-digit-tick">{mm}</span>
          </span>
          {clock.showSeconds && (
            <span key={ss} className="text-2xl opacity-60 font-medium ts-digit-tick">
              :{ss}
            </span>
          )}
          {!clock.format24h && <span className="text-lg font-semibold opacity-65 ml-1">{period}</span>}
        </div>
      );
    }

    return (
      <div
        className={`inline-flex items-baseline gap-2 leading-[1.1] pb-1.5 tracking-[-0.04em] tabular-nums ${fontCls} ${
          clock.style === 'minimal'
            ? 'font-light'
            : clock.style === 'editorial'
            ? 'font-medium'
            : 'font-bold'
        }`}
        style={{ color: heroColor, textShadow: 'var(--ts-hero-text-shadow)' }}
      >
        <span style={sizeStyle}>
          {hh}
          <span className="opacity-70 mx-[0.02em]">:</span>
          <span key={mm} className="ts-digit-tick">
            {mm}
          </span>
        </span>
        {clock.showSeconds && (
          <span
            key={ss}
            className="text-2xl sm:text-3xl opacity-65 font-medium ts-digit-tick"
          >
            :{ss}
          </span>
        )}
        {!clock.format24h && (
          <span
            className="text-lg sm:text-xl font-semibold opacity-65 ml-1 tracking-[0.04em]"
            style={{ color: clock.customColor ?? 'var(--ts-hero-fg-muted)' }}
          >
            {period}
          </span>
        )}
      </div>
    );
  };

  const alignClass =
    align === 'left' ? 'items-start text-left' : align === 'right' ? 'items-end text-right' : 'items-center text-center';

  return (
    <div className={`flex flex-col ${alignClass} gap-2 select-none`} data-testid="digital-clock">
      <div className="flex items-center gap-4">
        {clock.showAnalog && <AnalogClockFace now={now} />}
        {renderTime()}
      </div>

      {dateLabel && (
        <div
          className="font-medium tracking-[0.015em] leading-[1.45]"
          style={{
            color: clock.customColor ?? 'var(--ts-hero-fg-muted)',
            fontSize: 'var(--ts-date-size)',
            textShadow: 'var(--ts-hero-text-shadow)',
          }}
        >
          {dateLabel}
        </div>
      )}

      {clock.extraTimezones.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
          {clock.extraTimezones.map((tz) => {
            let formatted = '--:--';
            try {
              formatted = now.toLocaleTimeString(undefined, {
                timeZone: tz.timeZone,
                hour: '2-digit',
                minute: '2-digit',
                hour12: !clock.format24h,
              });
            } catch {
              formatted = '--:--';
            }
            return (
              <span
                key={tz.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border backdrop-blur-sm"
                style={{
                  backgroundColor: 'var(--ts-surface-primary)',
                  borderColor: 'var(--ts-border)',
                  color: 'var(--ts-fg-primary)',
                }}
              >
                <span style={{ color: 'var(--ts-fg-muted)' }}>{tz.label}</span>
                <span className="tabular-nums font-semibold">{formatted}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
});

DigitalClock.displayName = 'DigitalClock';
