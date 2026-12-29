import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Bell, BellOff, Flame } from 'lucide-react';
import type { FocusTimerState } from '@/types';
import { useTabscapeStore } from '@/stores/useTabscapeStore';
import { sendDesktopNotification } from '@/permissions/permissions';
import { createId } from '@/utils/helpers';
import { computeRemainingSeconds } from '@/utils/timer';

export { computeRemainingSeconds };

function getModeDurationSec(timer: FocusTimerState, mode: FocusTimerState['mode']): number {
  if (mode === 'short-break') return timer.shortBreakMinutes * 60;
  if (mode === 'long-break') return timer.longBreakMinutes * 60;
  return timer.focusMinutes * 60;
}

export const FocusTimerWidget: React.FC<{ minimal?: boolean }> = ({ minimal = false }) => {
  const timer = useTabscapeStore((s) => s.focusTimer);
  const updateFocusTimer = useTabscapeStore((s) => s.updateFocusTimer);
  const pushToast = useTabscapeStore((s) => s.pushToast);

  const [displaySec, setDisplaySec] = useState(() => computeRemainingSeconds(timer));

  // Timestamp-based accurate countdown restoration across tab close/reopen and multi-tab sync
  useEffect(() => {
    const syncDisplay = () => {
      const rem = computeRemainingSeconds(timer);
      setDisplaySec(rem);
      if (timer.status === 'running' && rem <= 0) {
        const dur = getModeDurationSec(timer, timer.mode);
        updateFocusTimer({
          status: 'idle',
          endTimestamp: null,
          remainingSec: dur,
          sessions: [
            {
              id: createId('fs'),
              mode: timer.mode,
              durationSec: dur,
              completedAt: Date.now(),
            },
            ...timer.sessions.slice(0, 29),
          ],
        });
        const label =
          timer.mode === 'focus' ? 'Focus session complete!' : 'Break finished — ready to focus?';
        pushToast(label, 'success');
        if (timer.notifyOnComplete) {
          sendDesktopNotification('Tabscape Focus Timer', label);
        }
      }
    };

    syncDisplay();
    if (timer.status !== 'running') return;
    const id = window.setInterval(syncDisplay, 500);
    return () => window.clearInterval(id);
  }, [timer, updateFocusTimer, pushToast]);

  const totalSec = getModeDurationSec(timer, timer.mode);
  const pct = totalSec > 0 ? Math.min(100, Math.max(0, ((totalSec - displaySec) / totalSec) * 100)) : 0;

  const mins = String(Math.floor(displaySec / 60)).padStart(2, '0');
  const secs = String(displaySec % 60).padStart(2, '0');

  const startOrPause = () => {
    if (timer.status === 'running') {
      const rem = computeRemainingSeconds(timer);
      updateFocusTimer({ status: 'paused', endTimestamp: null, remainingSec: rem });
    } else {
      const rem = displaySec > 0 ? displaySec : totalSec;
      updateFocusTimer({
        status: 'running',
        endTimestamp: Date.now() + rem * 1000,
        remainingSec: rem,
      });
    }
  };

  const reset = () => {
    updateFocusTimer({
      status: 'idle',
      endTimestamp: null,
      remainingSec: getModeDurationSec(timer, timer.mode),
    });
  };

  const switchMode = (mode: FocusTimerState['mode']) => {
    updateFocusTimer({
      mode,
      status: 'idle',
      endTimestamp: null,
      remainingSec: getModeDurationSec(timer, mode),
    });
  };

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayFocusSessions = timer.sessions.filter(
    (s) => s.mode === 'focus' && s.completedAt >= todayStart.getTime()
  ).length;

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Mode Switcher */}
      <div
        className="flex items-center gap-1 p-1 rounded-full border text-[11.5px] font-semibold"
        style={{
          backgroundColor: 'var(--ts-surface-secondary)',
          borderColor: 'var(--ts-border)',
        }}
      >
        {(
          [
            ['focus', 'Focus'],
            ['short-break', 'Short'],
            ['long-break', 'Long'],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className="px-2.5 py-1 rounded-full transition cursor-pointer"
            style={
              timer.mode === m
                ? { backgroundColor: 'var(--ts-accent)', color: 'var(--ts-accent-fg)' }
                : { color: 'var(--ts-fg-muted)' }
            }
          >
            {label}
          </button>
        ))}
      </div>

      {/* Circular Ring + Readout */}
      <div className="relative flex items-center justify-center w-36 h-36">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeWidth="7"
          />
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="var(--ts-accent)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={326.73}
            strokeDashoffset={326.73 * (1 - pct / 100)}
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[30px] font-bold font-ts-space-grotesk tabular-nums tracking-tight">
            {mins}:{secs}
          </span>
          <span
            className="text-[10.5px] font-semibold uppercase tracking-widest mt-0.5"
            style={{ color: 'var(--ts-fg-muted)' }}
          >
            {timer.status}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={startOrPause}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold shadow-sm transition hover:brightness-105 cursor-pointer"
          style={{ backgroundColor: 'var(--ts-accent)', color: 'var(--ts-accent-fg)' }}
        >
          {timer.status === 'running' ? (
            <>
              <Pause className="w-3.5 h-3.5" /> Pause
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" /> {timer.status === 'paused' ? 'Resume' : 'Start'}
            </>
          )}
        </button>
        <button
          type="button"
          onClick={reset}
          aria-label="Reset timer"
          className="p-2 rounded-full border hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        {!minimal && (
          <button
            type="button"
            onClick={() => updateFocusTimer({ notifyOnComplete: !timer.notifyOnComplete })}
            aria-label="Toggle timer notification"
            title={timer.notifyOnComplete ? 'Notifications enabled' : 'Notifications muted'}
            className="p-2 rounded-full border hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            style={{ borderColor: 'var(--ts-border)' }}
          >
            {timer.notifyOnComplete ? (
              <Bell className="w-3.5 h-3.5" />
            ) : (
              <BellOff className="w-3.5 h-3.5 opacity-50" />
            )}
          </button>
        )}
      </div>

      {!minimal && (
        <div className="w-full flex items-center justify-between text-[11px] opacity-70 pt-1 border-t" style={{ borderColor: 'var(--ts-border)' }}>
          <span className="inline-flex items-center gap-1 font-semibold">
            <Flame className="w-3.5 h-3.5 text-orange-500" />
            {todayFocusSessions} focus today
          </span>
          <label className="inline-flex items-center gap-1">
            Focus:
            <input
              type="number"
              min={1}
              max={120}
              value={timer.focusMinutes}
              onChange={(e) => {
                const m = Math.max(1, Math.min(120, Number(e.target.value) || 25));
                updateFocusTimer({
                  focusMinutes: m,
                  ...(timer.mode === 'focus' && timer.status === 'idle'
                    ? { remainingSec: m * 60 }
                    : {}),
                });
              }}
              className="w-11 px-1.5 py-0.5 rounded-md border bg-transparent text-center font-bold"
              style={{ borderColor: 'var(--ts-border)' }}
            />
            m
          </label>
        </div>
      )}
    </div>
  );
};

export default FocusTimerWidget;
