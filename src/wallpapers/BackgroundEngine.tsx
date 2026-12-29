import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { AppearanceSettings, BackgroundSettings, PerformanceMode } from '@/types';
import { AnimatedBackground } from '@/animations/AnimatedBackground';
import { WALLPAPER_LIBRARY } from '@/wallpapers/library';
import {
  useDocumentVisible,
  useMediaUrl,
  usePrefersReducedMotion,
} from '@/hooks/useMediaAndVisibility';
import {
  analyzeImageUrl,
  analyzeMediaElement,
  analyzeSyntheticBackground,
} from '@/theme-engine/backgroundAnalyzer';
import {
  applyAdaptiveTokensToDom,
  computeAdaptiveTokens,
  saveCachedTokenSnapshot,
  type AdaptiveTokenSnapshot,
} from '@/theme-engine/tokenApplier';
import { VideoAppearanceAdapter } from '@/theme-engine/videoAnalyzer';

interface Props {
  background: BackgroundSettings;
  appearance: AppearanceSettings;
  performanceMode: PerformanceMode;
  systemDark: boolean;
  onAdaptiveSnapshot?: (snapshot: AdaptiveTokenSnapshot) => void;
}

function getTimePeriod(): 'morning' | 'afternoon' | 'evening' | 'night' {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

export const BackgroundEngine: React.FC<Props> = memo(
  ({ background, appearance, performanceMode, systemDark, onAdaptiveSnapshot }) => {
    const visible = useDocumentVisible();
    const reducedMotion = usePrefersReducedMotion();
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const adapterRef = useRef<VideoAppearanceAdapter | null>(null);
    const lastSchemeRef = useRef<'light' | 'dark' | undefined>(undefined);
    const lastHeroLightFgRef = useRef<boolean | undefined>(undefined);

    const [videoError, setVideoError] = useState<string | null>(null);
    const [videoReady, setVideoReady] = useState(false);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [slideshowIdx, setSlideshowIdx] = useState(0);

    const imageUrl = useMediaUrl(
      background.type === 'custom-image' ? background.customImageId : null
    );
    const videoUrl = useMediaUrl(
      background.type === 'custom-video' ? background.customVideoId : null
    );
    const posterUrl = useMediaUrl(
      background.type === 'custom-video' ? background.customVideoPosterId : null
    );

    const isEco = performanceMode === 'eco';
    const animPaused =
      !visible || reducedMotion || isEco || !background.animationEnabled;

    const effectiveSchemeFallback = appearance.appearanceMode !== 'light';

    const applyAndReport = (analysis: ReturnType<typeof analyzeSyntheticBackground>) => {
      const snap = computeAdaptiveTokens({
        analysis,
        appearance,
        background,
        systemDark,
        ecoMode: isEco,
        previousScheme: lastSchemeRef.current,
        previousHeroLightFg: lastHeroLightFgRef.current,
      });
      lastSchemeRef.current = snap.scheme;
      lastHeroLightFgRef.current = snap.heroLightFg;
      applyAdaptiveTokensToDom(snap);
      saveCachedTokenSnapshot(snap);
      onAdaptiveSnapshot?.(snap);
    };

    // Adaptive analysis for synthetic backgrounds, built-in wallpapers, slideshow, and video posters
    useEffect(() => {
      if (background.type === 'custom-image' && imageUrl) return; // analyzed in onLoad below
      if (background.type === 'custom-video' && videoUrl && !isEco) {
        // Immediately adapt from poster while video initializes
        if (posterUrl) {
          const pKey = `poster:${background.customVideoPosterId}:${background.brightness}:${background.overlayColor}:${background.overlayOpacity}`;
          analyzeImageUrl(posterUrl, background, pKey).then((res) => {
            if (res) applyAndReport(res);
          });
        }
        return;
      }

      // If static SVG wallpaper, analyze its actual rendered pixels once (cached)
      if (
        background.type === 'wallpaper' ||
        background.type === 'slideshow' ||
        background.type === 'time-based'
      ) {
        const targetId =
          background.type === 'slideshow'
            ? (background.slideshowIds[slideshowIdx % Math.max(1, background.slideshowIds.length)] ?? 'wp-color-splash-bloom')
            : background.type === 'time-based'
            ? background.timeBasedMap[getTimePeriod()]
            : background.wallpaperId;
        const wp = WALLPAPER_LIBRARY.find((w) => w.id === targetId) ?? WALLPAPER_LIBRARY[0]!;
        if (wp.svgArt && !wp.isLive) {
          const dataUriMatch = wp.svgArt.match(/^url\("(.+)"\)$/);
          if (dataUriMatch?.[1]) {
            const wKey = `wp:${wp.id}:${background.brightness}:${background.overlayColor}:${background.overlayOpacity}`;
            analyzeImageUrl(dataUriMatch[1], background, wKey).then((res) => {
              if (res) applyAndReport(res);
              else applyAndReport(analyzeSyntheticBackground(background, effectiveSchemeFallback));
            });
            return;
          }
        }
      }

      const syn = analyzeSyntheticBackground(background, effectiveSchemeFallback);
      applyAndReport(syn);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
      background.type,
      background.solidColor,
      background.gradientColors,
      background.animatedPreset,
      background.wallpaperId,
      background.brightness,
      background.overlayColor,
      background.overlayOpacity,
      background.customImageFit,
      background.customImagePosition.x,
      background.customImagePosition.y,
      background.customVideoPosterId,
      appearance.themeId,
      appearance.appearanceMode,
      appearance.autoAccent,
      appearance.primaryColor,
      appearance.widgetOpacity,
      appearance.glassBlur,
      appearance.highContrast,
      appearance.colorScheme,
      appearance.clockPosition,
      systemDark,
      isEco,
      slideshowIdx,
      imageUrl,
      videoUrl,
      posterUrl,
    ]);

    // Slideshow rotation (paused when tab hidden)
    useEffect(() => {
      if (background.type !== 'slideshow' || !visible) return;
      const list =
        background.slideshowIds.length > 0 ? background.slideshowIds : ['wp-color-splash-bloom'];
      const intervalMs = Math.max(5, background.slideshowIntervalSec || 30) * 1000;
      const id = window.setInterval(() => {
        setSlideshowIdx((prev) => (prev + 1) % list.length);
      }, intervalMs);
      return () => window.clearInterval(id);
    }, [background.type, background.slideshowIds, background.slideshowIntervalSec, visible]);

    // Video playback + lightweight real-time VideoAppearanceAdapter lifecycle
    useEffect(() => {
      const el = videoRef.current;
      if (!el || background.type !== 'custom-video' || !videoUrl || isEco) {
        adapterRef.current?.dispose();
        adapterRef.current = null;
        return;
      }

      el.playbackRate = background.videoSpeed || 1;
      el.muted = background.videoMuted;
      el.volume = Math.min(1, Math.max(0, background.videoVolume ?? 0.5));

      if (!adapterRef.current) {
        adapterRef.current = new VideoAppearanceAdapter({
          video: el,
          background,
          appearance,
          systemDark,
          ecoMode: isEco,
          sampleIntervalMs: 1800,
          onSnapshot: (snap) => {
            lastSchemeRef.current = snap.scheme;
            onAdaptiveSnapshot?.(snap);
          },
        });
      } else {
        adapterRef.current.updateOptions({
          video: el,
          background,
          appearance,
          systemDark,
          ecoMode: isEco,
        });
      }

      if (!visible || !background.videoPlaying) {
        el.pause();
        adapterRef.current.stop();
      } else {
        el.play()
          .then(() => {
            adapterRef.current?.start();
          })
          .catch(() => {
            el.muted = true;
            el.play()
              .then(() => adapterRef.current?.start())
              .catch(() => {});
          });
      }

      return () => {
        adapterRef.current?.stop();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
      visible,
      isEco,
      background.type,
      background.videoPlaying,
      background.videoMuted,
      background.videoVolume,
      background.videoSpeed,
      background.brightness,
      background.overlayColor,
      background.overlayOpacity,
      appearance.appearanceMode,
      appearance.autoAccent,
      appearance.primaryColor,
      videoUrl,
      systemDark,
    ]);

    // Dispose video adapter completely when component unmounts
    useEffect(() => {
      return () => {
        adapterRef.current?.dispose();
        adapterRef.current = null;
      };
    }, []);

    useEffect(() => {
      setVideoError(null);
      setVideoReady(false);
    }, [videoUrl]);

    useEffect(() => {
      setImageLoaded(false);
    }, [imageUrl]);

    const filterCss = useMemo(() => {
      const parts: string[] = [];
      if (background.brightness !== 100) parts.push(`brightness(${background.brightness}%)`);
      if (background.contrast !== 100) parts.push(`contrast(${background.contrast}%)`);
      if (background.saturation !== 100) parts.push(`saturate(${background.saturation}%)`);
      if (!isEco && background.blur > 0) parts.push(`blur(${background.blur}px)`);
      return parts.length > 0 ? parts.join(' ') : undefined;
    }, [background.brightness, background.contrast, background.saturation, background.blur, isEco]);

    const resolveWallpaper = (id: string) =>
      WALLPAPER_LIBRARY.find((w) => w.id === id) ?? WALLPAPER_LIBRARY[0]!;

    const renderLayer = () => {
      switch (background.type) {
        case 'solid':
          return (
            <div
              className="absolute inset-0 transition-colors duration-200"
              style={{ backgroundColor: background.solidColor }}
            />
          );

        case 'linear': {
          const colors =
            background.gradientColors.length >= 2
              ? background.gradientColors.join(', ')
              : '#FF6B6B, #FFB347, #38BDF8';
          return (
            <div
              className="absolute inset-0"
              style={{ background: `linear-gradient(${background.gradientAngle}deg, ${colors})` }}
            />
          );
        }

        case 'radial': {
          const colors =
            background.gradientColors.length >= 2
              ? background.gradientColors.join(', ')
              : '#FFF4EC, #E0F2FE, #EDE9FE';
          return (
            <div
              className="absolute inset-0"
              style={{ background: `radial-gradient(circle at 30% 25%, ${colors})` }}
            />
          );
        }

        case 'mesh': {
          const c0 = background.gradientColors[0] ?? '#FF6B6B';
          const c1 = background.gradientColors[1] ?? '#38BDF8';
          const c2 = background.gradientColors[2] ?? '#A78BFA';
          return (
            <div
              className="absolute inset-0"
              style={{
                backgroundColor: background.solidColor,
                backgroundImage: `radial-gradient(at 14% 18%, ${c0} 0px, transparent 55%), radial-gradient(at 84% 22%, ${c1} 0px, transparent 52%), radial-gradient(at 52% 86%, ${c2} 0px, transparent 58%)`,
              }}
            />
          );
        }

        case 'animated':
          return (
            <AnimatedBackground
              preset={background.animatedPreset}
              paused={animPaused}
              speed={background.animationSpeed}
              isDark={effectiveSchemeFallback}
            />
          );

        case 'wallpaper': {
          const wp = resolveWallpaper(background.wallpaperId);
          if (wp.isLive && wp.livePreset) {
            return (
              <AnimatedBackground
                preset={wp.livePreset}
                paused={animPaused}
                speed={background.animationSpeed}
                isDark={effectiveSchemeFallback}
              />
            );
          }
          return (
            <div
              className="absolute inset-0 bg-cover bg-center transition-opacity duration-300"
              style={{ backgroundImage: wp.svgArt ?? wp.previewCss }}
            />
          );
        }

        case 'slideshow': {
          const ids =
            background.slideshowIds.length > 0
              ? background.slideshowIds
              : ['wp-color-splash-bloom'];
          const currentId = ids[slideshowIdx % ids.length]!;
          const wp = resolveWallpaper(currentId);
          return (
            <div
              className="absolute inset-0 bg-cover bg-center transition-all duration-500"
              style={{ backgroundImage: wp.svgArt ?? wp.previewCss }}
            />
          );
        }

        case 'time-based': {
          const period = getTimePeriod();
          const wp = resolveWallpaper(background.timeBasedMap[period]);
          return (
            <div
              className="absolute inset-0 bg-cover bg-center transition-all duration-500"
              style={{ backgroundImage: wp.svgArt ?? wp.previewCss }}
            />
          );
        }

        case 'custom-image': {
          if (!imageUrl) {
            return (
              <AnimatedBackground
                preset="liquid-shapes"
                paused={animPaused}
                speed={1}
                isDark={effectiveSchemeFallback}
              />
            );
          }
          const { zoom, offsetX, offsetY } = background.customImageCrop;
          return (
            <div
              className="absolute inset-0"
              style={{ backgroundColor: effectiveSchemeFallback ? '#101420' : '#F4F3F0' }}
            >
              <img
                src={imageUrl}
                alt=""
                aria-hidden="true"
                onLoad={(e) => {
                  setImageLoaded(true);
                  const key = `img:${background.customImageId}:${background.customImageFit}:${background.customImagePosition.x}:${background.customImagePosition.y}:${background.brightness}:${background.overlayColor}:${background.overlayOpacity}`;
                  const res = analyzeMediaElement(e.currentTarget, background, key);
                  if (res) applyAndReport(res);
                }}
                className={`absolute inset-0 w-full h-full select-none transition-opacity duration-200 ${
                  imageLoaded ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  objectFit: background.customImageFit,
                  objectPosition: `${background.customImagePosition.x}% ${background.customImagePosition.y}%`,
                  transform:
                    zoom !== 1 || offsetX !== 0 || offsetY !== 0
                      ? `scale(${zoom}) translate(${offsetX}%, ${offsetY}%)`
                      : undefined,
                }}
              />
            </div>
          );
        }

        case 'custom-video': {
          // Eco Mode renders crisp static poster frame instead of decoding video
          if (isEco && posterUrl) {
            return (
              <img
                src={posterUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover"
                style={{ opacity: background.videoOpacity }}
              />
            );
          }
          if (!videoUrl || videoError) {
            return posterUrl ? (
              <img
                src={posterUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <AnimatedBackground
                preset="liquid-shapes"
                paused={animPaused}
                speed={1}
                isDark={effectiveSchemeFallback}
              />
            );
          }
          return (
            <div className="absolute inset-0 bg-[#0F131D]">
              {/* Poster frame displayed immediately until video decodes first frame (zero black flash) */}
              {posterUrl && (
                <img
                  src={posterUrl}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{ opacity: background.videoOpacity }}
                />
              )}
              <video
                ref={videoRef}
                src={videoUrl}
                poster={posterUrl ?? undefined}
                loop
                muted={background.videoMuted}
                playsInline
                preload="metadata"
                onLoadedData={() => {
                  setVideoReady(true);
                  adapterRef.current?.sampleNow();
                }}
                onError={() => setVideoError('Unsupported video codec or corrupted file')}
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
                  videoReady ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  objectPosition: `${background.customImagePosition.x}% ${background.customImagePosition.y}%`,
                  opacity: videoReady ? background.videoOpacity : 0,
                }}
              />
            </div>
          );
        }

        default:
          return null;
      }
    };

    return (
      <div
        className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
        data-testid="background-engine"
        data-bg-type={background.type}
        data-anim-paused={animPaused ? 'true' : 'false'}
      >
        <div
          className="absolute inset-0"
          style={{
            filter: filterCss,
            transform: !isEco && background.blur > 0 ? 'scale(1.04)' : undefined,
          }}
        >
          {renderLayer()}
        </div>
        {background.overlayOpacity > 0 && (
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: background.overlayColor,
              opacity: background.overlayOpacity,
            }}
          />
        )}
      </div>
    );
  }
);

BackgroundEngine.displayName = 'BackgroundEngine';
