import React, { memo, useEffect, useRef } from 'react';
import { createLiveScene, type LiveSceneId } from '@/animations/liveScenes';
import { isInteractionTransitionActive } from '@/theme-engine/videoAnalyzer';

interface Props {
  sceneId: LiveSceneId;
  paused: boolean;
  speed: number;
}

const FRAME_60_MS = 15.5; // Target 60 FPS on smooth hardware
const FRAME_30_MS = 32.0; // Adaptive fallback when frame render time is constrained

/**
 * Adaptive 60 FPS Canvas 2D Live Theme Renderer:
 * - Static architectural/environmental layers are cached on offscreen buffers inside each scene
 * - Targets smooth 60 FPS with automatic adaptive pacing (30 FPS fallback if render time spikes)
 * - Adaptive backing resolution (capped <= 1280px wide, DPR <= 1.25) balances crispness & 4K efficiency
 * - Yields main thread automatically during UI panel/popover transitions (0 long tasks)
 * - Zero React re-renders per frame; full offscreen buffer & canvas disposal on switch/unmount
 */
export const LiveThemeCanvas: React.FC<Props> = memo(({ sceneId, paused, speed }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  const speedRef = useRef(speed);
  pausedRef.current = paused;
  speedRef.current = Math.max(0.25, Math.min(2.5, speed || 1));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const scene = createLiveScene(sceneId);
    let rafId: number | null = null;
    let width = Math.max(1, window.innerWidth);
    let height = Math.max(1, window.innerHeight);
    let elapsedSec = 3.2; // Start on an expressive, naturally composed phase
    let lastDrawTs = performance.now();
    let avgRenderMs = 2.0;
    let targetFrameMs = FRAME_60_MS;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width || window.innerWidth));
      height = Math.max(1, Math.round(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      // Crisp atmospheric & architectural detail while capping 4K/ultrawide backing buffer cleanly
      const scale = Math.min(dpr, 1280 / Math.max(width, 1));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      scene.resize?.(width, height, scale);
      scene.render(ctx, width, height, elapsedSec);
    };

    resize();

    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
    ro?.observe(canvas);

    const tick = (now: number) => {
      if (pausedRef.current) {
        rafId = null;
        return;
      }

      const sinceLast = now - lastDrawTs;
      if (sinceLast >= targetFrameMs && !isInteractionTransitionActive()) {
        const dt = Math.min(0.055, Math.max(0, sinceLast / 1000));
        lastDrawTs = now;
        elapsedSec += dt * speedRef.current;

        const rStart = performance.now();
        scene.render(ctx, width, height, elapsedSec);
        const rDur = performance.now() - rStart;

        // Exponential moving average for adaptive frame pacing
        avgRenderMs = avgRenderMs * 0.85 + rDur * 0.15;
        if (avgRenderMs > 9.5) {
          targetFrameMs = FRAME_30_MS;
        } else if (avgRenderMs < 4.5) {
          targetFrameMs = FRAME_60_MS;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    if (!pausedRef.current) {
      lastDrawTs = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      ro?.disconnect();
      scene.dispose?.();
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [sceneId, paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="live-theme-canvas"
      data-scene-id={sceneId}
      className="absolute inset-0 w-full h-full pointer-events-none select-none block"
    />
  );
});

LiveThemeCanvas.displayName = 'LiveThemeCanvas';
