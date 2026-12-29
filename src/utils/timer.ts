import type { FocusTimerState } from '@/types';

export function computeRemainingSeconds(timer: FocusTimerState, nowMs = Date.now()): number {
  if (timer.status === 'running' && timer.endTimestamp !== null) {
    return Math.max(0, Math.ceil((timer.endTimestamp - nowMs) / 1000));
  }
  return Math.max(0, timer.remainingSec);
}
