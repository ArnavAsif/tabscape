import React, { memo } from 'react';
import type { AnimatedPresetId } from '@/types';
import { LiveThemeCanvas } from '@/animations/LiveThemeCanvas';
import { isLiveCanvasPreset } from '@/animations/liveScenes';

interface Props {
  preset: AnimatedPresetId;
  paused: boolean;
  speed: number;
  isDark: boolean;
}

/**
 * Art-directed real-time animated background engine:
 * - Flagship live themes run dedicated procedural Canvas 2D environments (60 FPS, DPR <= 1.5, zero static images)
 * - Classic presets use lightweight GPU-composited SVG/CSS layers (zero live SVG blur)
 */
export const AnimatedBackground: React.FC<Props> = memo(({ preset, paused, speed, isDark }) => {
  if (isLiveCanvasPreset(preset)) {
    return <LiveThemeCanvas sceneId={preset} paused={paused} speed={speed} />;
  }

  const style = { '--ts-anim-speed': String(Math.max(0.25, speed)) } as React.CSSProperties;
  const cls = `absolute inset-0 overflow-hidden pointer-events-none select-none ${
    paused ? 'ts-anim-paused' : ''
  }`;

  switch (preset) {
    case 'aurora-flow':
      // Signature Default Theme: Midnight navy foundation, atmospheric teal movement,
      // electric blue highlights, refined violet ribbons, and layered contour sheen (zero live SVG blur).
      return (
        <div
          className={cls}
          style={{
            ...style,
            background: isDark
              ? 'radial-gradient(125% 95% at 15% 12%, #0F1D3A 0%, #081022 52%, #050914 100%)'
              : 'radial-gradient(125% 95% at 15% 12%, #E8F6FF 0%, #F2F6FD 52%, #EEF0FD 100%)',
          }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="af-teal-bloom" cx="50%" cy="48%" r="54%">
                <stop offset="0%" stopColor="#14B8A6" stopOpacity={isDark ? '0.42' : '0.32'} />
                <stop offset="48%" stopColor="#0EA5E9" stopOpacity={isDark ? '0.22' : '0.18'} />
                <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="af-ribbon-main" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#14B8A6" stopOpacity={isDark ? '0.34' : '0.26'} />
                <stop offset="46%" stopColor="#38BDF8" stopOpacity={isDark ? '0.32' : '0.24'} />
                <stop offset="100%" stopColor="#818CF8" stopOpacity={isDark ? '0.30' : '0.20'} />
              </linearGradient>
              <linearGradient id="af-ribbon-violet" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8B5CF6" stopOpacity={isDark ? '0.30' : '0.20'} />
                <stop offset="55%" stopColor="#3B82F6" stopOpacity={isDark ? '0.22' : '0.16'} />
                <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="af-violet-bloom" cx="50%" cy="50%" r="52%">
                <stop offset="0%" stopColor="#818CF8" stopOpacity={isDark ? '0.34' : '0.22'} />
                <stop offset="60%" stopColor="#6366F1" stopOpacity={isDark ? '0.12' : '0.08'} />
                <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Upper-right atmospheric teal/azure bloom */}
            <g className="ts-anim-float-a">
              <ellipse cx="1220" cy="210" rx="640" ry="380" fill="url(#af-teal-bloom)" />
            </g>

            {/* Sweeping diagonal aurora curtain */}
            <g className="ts-anim-aurora">
              <path
                d="M-120,560 C180,310 520,440 880,250 C1180,90 1440,190 1720,80 L1720,450 C1400,560 1120,390 760,570 C420,740 120,650 -120,760Z"
                fill="url(#af-ribbon-main)"
              />
            </g>

            {/* Secondary counter-flowing electric blue & violet veil */}
            <g className="ts-anim-float-b">
              <ellipse cx="340" cy="760" rx="560" ry="320" fill="url(#af-violet-bloom)" />
              <path
                d="M280,940 C580,680 960,620 1320,680 C1520,715 1640,780 1720,820 L1720,960 L220,960Z"
                fill="url(#af-ribbon-violet)"
              />
            </g>

            {/* Delicate atmospheric light threads */}
            <path
              d="M-80,620 C340,420 740,560 1140,320 C1380,175 1540,210 1700,145"
              fill="none"
              stroke={isDark ? 'rgba(125,211,252,0.16)' : 'rgba(14,165,233,0.22)'}
              strokeWidth="1.4"
            />
            <path
              d="M-80,685 C390,490 800,645 1200,410 C1420,280 1560,315 1700,255"
              fill="none"
              stroke={isDark ? 'rgba(167,139,250,0.11)' : 'rgba(99,102,241,0.16)'}
              strokeWidth="1.1"
            />
          </svg>
        </div>
      );

    case 'ocean-drift':
      // Deep abyssal ocean blue with smooth multi-layered turquoise wave currents
      return (
        <div
          className={cls}
          style={{
            ...style,
            background: isDark
              ? 'linear-gradient(175deg, #040E1A 0%, #071D31 52%, #030A14 100%)'
              : 'linear-gradient(175deg, #E6F7FB 0%, #D4EEF8 55%, #E0F2FE 100%)',
          }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="od-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#22D3EE" stopOpacity={isDark ? '0.30' : '0.34'} />
                <stop offset="65%" stopColor="#0284C7" stopOpacity={isDark ? '0.12' : '0.16'} />
                <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="od-w1" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0284C7" stopOpacity={isDark ? '0.28' : '0.24'} />
                <stop offset="100%" stopColor="#14B8A6" stopOpacity={isDark ? '0.24' : '0.22'} />
              </linearGradient>
            </defs>
            <ellipse className="ts-anim-float-a" cx="340" cy="240" rx="540" ry="300" fill="url(#od-glow)" />
            <path
              className="ts-anim-wave"
              d="M-120,390 Q280,270 680,390 T1480,370 T1740,380 L1740,940 L-120,940Z"
              fill="url(#od-w1)"
            />
            <path
              className="ts-anim-wave"
              style={{ animationDelay: '-6s' }}
              d="M-120,545 Q340,435 760,555 T1560,520 T1740,540 L1740,940 L-120,940Z"
              fill="#0E7490"
              opacity={isDark ? 0.28 : 0.18}
            />
            <path
              className="ts-anim-wave"
              style={{ animationDelay: '-11s' }}
              d="M-120,700 Q400,610 860,710 T1740,675 L1740,940 L-120,940Z"
              fill="#14B8A6"
              opacity={isDark ? 0.18 : 0.16}
            />
          </svg>
        </div>
      );

    case 'velvet-dusk':
      // Elegant nocturnal plum, muted lavender veils, and sweeping dusty-rose diagonal folds
      return (
        <div
          className={cls}
          style={{
            ...style,
            background: isDark
              ? 'radial-gradient(120% 100% at 80% 15%, #231538 0%, #120B1C 55%, #0B0712 100%)'
              : 'radial-gradient(120% 100% at 80% 15%, #FAF0FA 0%, #F4EEFA 55%, #FBF4F8 100%)',
          }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="vd-rose" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#F472B6" stopOpacity={isDark ? '0.32' : '0.28'} />
                <stop offset="60%" stopColor="#A855F7" stopOpacity={isDark ? '0.14' : '0.14'} />
                <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="vd-fold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#C084FC" stopOpacity={isDark ? '0.24' : '0.20'} />
                <stop offset="55%" stopColor="#7E22CE" stopOpacity={isDark ? '0.18' : '0.12'} />
                <stop offset="100%" stopColor="#F472B6" stopOpacity={isDark ? '0.14' : '0.12'} />
              </linearGradient>
            </defs>
            <ellipse className="ts-anim-float-a" cx="1220" cy="240" rx="560" ry="360" fill="url(#vd-rose)" />
            <path
              className="ts-anim-float-b"
              d="M-120,160 C340,260 660,520 1120,420 C1420,355 1580,220 1720,160 L1720,660 C1340,760 960,580 560,740 C260,860 40,780 -120,840Z"
              fill="url(#vd-fold)"
            />
            <path
              d="M-80,520 C360,460 760,650 1240,470 C1440,395 1580,415 1700,375"
              fill="none"
              stroke={isDark ? 'rgba(244,114,182,0.14)' : 'rgba(168,85,247,0.22)'}
              strokeWidth="1.3"
            />
          </svg>
        </div>
      );

    case 'graphite-studio':
      // Architectural charcoal geometry with brushed metallic slate planes & precision beams
      return (
        <div
          className={cls}
          style={{
            ...style,
            background: isDark
              ? 'linear-gradient(155deg, #0D0F13 0%, #151921 52%, #0A0C10 100%)'
              : 'linear-gradient(155deg, #F4F5F7 0%, #E9ECF0 55%, #F8FAFC 100%)',
          }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="gs-plane-1" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={isDark ? '#334155' : '#CBD5E1'} stopOpacity="0.28" />
                <stop offset="100%" stopColor={isDark ? '#0F172A' : '#E2E8F0'} stopOpacity="0.04" />
              </linearGradient>
              <linearGradient id="gs-beam" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#94A3B8" stopOpacity="0" />
                <stop offset="50%" stopColor="#94A3B8" stopOpacity={isDark ? '0.18' : '0.26'} />
                <stop offset="100%" stopColor="#94A3B8" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon
              className="ts-anim-float-a"
              points="760,-60 1680,-60 1680,540 1020,660"
              fill="url(#gs-plane-1)"
            />
            <polygon
              className="ts-anim-float-b"
              points="-80,460 660,340 880,960 -80,960"
              fill="url(#gs-plane-1)"
              opacity="0.72"
            />
            <line x1="0" y1="260" x2="1600" y2="540" stroke="url(#gs-beam)" strokeWidth="1.4" />
            <line x1="220" y1="0" x2="1380" y2="900" stroke="url(#gs-beam)" strokeWidth="1.1" />
          </svg>
        </div>
      );

    case 'forest-mist':
      // Deep boreal pine green with muted emerald canopies and drifting sage mist layers
      return (
        <div
          className={cls}
          style={{
            ...style,
            background: isDark
              ? 'linear-gradient(170deg, #06130E 0%, #0D221A 54%, #050E0B 100%)'
              : 'linear-gradient(170deg, #ECF8F2 0%, #DDF2E7 54%, #F2F9F5 100%)',
          }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="fm-mist" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#34D399" stopOpacity={isDark ? '0.28' : '0.32'} />
                <stop offset="65%" stopColor="#059669" stopOpacity={isDark ? '0.10' : '0.12'} />
                <stop offset="100%" stopColor="#059669" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse className="ts-anim-float-a" cx="1180" cy="250" rx="560" ry="300" fill="url(#fm-mist)" />
            <ellipse className="ts-anim-float-b" cx="340" cy="680" rx="520" ry="260" fill="url(#fm-mist)" />
            <path
              className="ts-anim-wave"
              d="M-100,560 C240,460 520,580 860,485 C1180,395 1440,515 1720,455 L1720,940 L-100,940Z"
              fill={isDark ? '#0E2C20' : '#B7E4CC'}
              opacity="0.62"
            />
            <path
              className="ts-anim-wave"
              style={{ animationDelay: '-8s' }}
              d="M-100,700 C320,615 680,735 1080,635 C1360,565 1540,645 1720,610 L1720,940 L-100,940Z"
              fill={isDark ? '#091E16' : '#8AD0AE'}
              opacity="0.74"
            />
          </svg>
        </div>
      );

    case 'liquid-shapes':
      // Restored signature Tabscape "Organic Flow" — sweeping sculptural Bezier silk ribbons
      // with feathered atmospheric radial blooms and crisp contour lines (zero live SVG <feGaussianBlur>).
      return (
        <div
          className={cls}
          style={{
            ...style,
            background: isDark
              ? 'radial-gradient(125% 100% at 15% 10%, #171D36 0%, #0D1120 48%, #080A13 100%)'
              : 'radial-gradient(125% 100% at 12% 10%, #FFF7EE 0%, #FAF5F0 46%, #F1F5FA 100%)',
          }}
          aria-hidden="true"
        >
          <svg
            className="w-full h-full"
            viewBox="0 0 1600 900"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <linearGradient id="ts-silk-coral-path" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FF7A6B" stopOpacity={isDark ? '0.34' : '0.56'} />
                <stop offset="52%" stopColor="#F59E6C" stopOpacity={isDark ? '0.20' : '0.38'} />
                <stop offset="100%" stopColor="#FCD34D" stopOpacity={isDark ? '0.06' : '0.16'} />
              </linearGradient>
              <radialGradient id="ts-silk-coral-rad" cx="52%" cy="46%" r="54%">
                <stop offset="0%" stopColor="#FF7A6B" stopOpacity={isDark ? '0.38' : '0.46'} />
                <stop offset="48%" stopColor="#F59E6C" stopOpacity={isDark ? '0.18' : '0.26'} />
                <stop offset="78%" stopColor="#FCD34D" stopOpacity={isDark ? '0.06' : '0.10'} />
                <stop offset="100%" stopColor="#FCD34D" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="ts-silk-azure-path" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity={isDark ? '0.28' : '0.38'} />
                <stop offset="55%" stopColor="#818CF8" stopOpacity={isDark ? '0.26' : '0.32'} />
                <stop offset="100%" stopColor="#C084FC" stopOpacity={isDark ? '0.14' : '0.18'} />
              </linearGradient>
              <radialGradient id="ts-silk-azure-rad" cx="50%" cy="54%" r="52%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity={isDark ? '0.28' : '0.36'} />
                <stop offset="50%" stopColor="#818CF8" stopOpacity={isDark ? '0.22' : '0.26'} />
                <stop offset="82%" stopColor="#C084FC" stopOpacity={isDark ? '0.08' : '0.10'} />
                <stop offset="100%" stopColor="#C084FC" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="ts-silk-mint-rad" cx="46%" cy="52%" r="54%">
                <stop offset="0%" stopColor="#34D399" stopOpacity={isDark ? '0.22' : '0.30'} />
                <stop offset="55%" stopColor="#38BDF8" stopOpacity={isDark ? '0.10' : '0.14'} />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Atmospheric feathered silk glows */}
            <g className="ts-anim-float-a">
              <ellipse cx="1220" cy="240" rx="600" ry="430" fill="url(#ts-silk-coral-rad)" />
              <path
                d="M780,-120 C1060,-40 1240,140 1440,80 C1620,25 1740,180 1720,420 C1695,670 1420,760 1160,640 C930,535 760,310 680,140 C630,30 660,-155 780,-120Z"
                fill="url(#ts-silk-coral-path)"
                opacity={isDark ? '0.62' : '0.52'}
              />
            </g>

            {/* Sweeping lower-right cerulean-iris ribbon */}
            <g className="ts-anim-float-b">
              <ellipse cx="1060" cy="760" rx="700" ry="350" fill="url(#ts-silk-azure-rad)" />
              <path
                d="M460,820 C680,620 960,520 1240,560 C1500,595 1680,720 1660,940 L400,960 C380,900 410,865 460,820Z"
                fill="url(#ts-silk-azure-path)"
                opacity={isDark ? '0.56' : '0.45'}
              />
            </g>

            {/* Soft lower-left botanical sage/aqua current */}
            <g className="ts-anim-float-c">
              <ellipse cx="160" cy="740" rx="460" ry="320" fill="url(#ts-silk-mint-rad)" />
            </g>

            {/* Subtle crisp editorial contour arcs */}
            <path
              d="M-60,690 C360,540 720,740 1120,520 C1380,375 1540,420 1680,340"
              fill="none"
              stroke={isDark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.68)'}
              strokeWidth="1.5"
            />
            <path
              d="M-60,745 C390,610 760,800 1170,585 C1410,455 1560,490 1680,420"
              fill="none"
              stroke={isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.45)'}
              strokeWidth="1.2"
            />
          </svg>
        </div>
      );

    case 'floating-blobs':
      return (
        <div
          className={cls}
          style={{
            ...style,
            background: isDark
              ? 'linear-gradient(160deg, #0A141C 0%, #0E1F22 100%)'
              : 'linear-gradient(160deg, #F2F7F3 0%, #E7F0EA 55%, #F6F4EC 100%)',
          }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="ts-bot-1" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#52B788" stopOpacity={isDark ? '0.26' : '0.36'} />
                <stop offset="65%" stopColor="#52B788" stopOpacity={isDark ? '0.10' : '0.14'} />
                <stop offset="100%" stopColor="#52B788" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="ts-bot-2" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#74C69D" stopOpacity={isDark ? '0.24' : '0.42'} />
                <stop offset="65%" stopColor="#74C69D" stopOpacity={isDark ? '0.09' : '0.15'} />
                <stop offset="100%" stopColor="#74C69D" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="ts-bot-3" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#E9C46A" stopOpacity={isDark ? '0.16' : '0.30'} />
                <stop offset="70%" stopColor="#E9C46A" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse className="ts-anim-float-a" cx="1210" cy="270" rx="520" ry="370" fill="url(#ts-bot-1)" />
            <ellipse className="ts-anim-float-b" cx="240" cy="700" rx="480" ry="320" fill="url(#ts-bot-2)" />
            <ellipse className="ts-anim-float-c" cx="1260" cy="740" rx="440" ry="260" fill="url(#ts-bot-3)" />
          </svg>
        </div>
      );

    case 'soft-aurora':
      return (
        <div className={cls} style={{ ...style, background: '#07111C' }} aria-hidden="true">
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="aur-rad-1" cx="46%" cy="50%" r="52%">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.46" />
                <stop offset="48%" stopColor="#06B6D4" stopOpacity="0.32" />
                <stop offset="80%" stopColor="#8B5CF6" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="aur-rad-2" cx="54%" cy="50%" r="52%">
                <stop offset="0%" stopColor="#6366F1" stopOpacity="0.38" />
                <stop offset="52%" stopColor="#34D399" stopOpacity="0.22" />
                <stop offset="82%" stopColor="#EC4899" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#EC4899" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse className="ts-anim-aurora" cx="760" cy="340" rx="880" ry="290" fill="url(#aur-rad-1)" />
            <ellipse
              className="ts-anim-aurora"
              style={{ animationDelay: '-8s' }}
              cx="880"
              cy="560"
              rx="860"
              ry="280"
              fill="url(#aur-rad-2)"
            />
          </svg>
        </div>
      );

    case 'gradient-waves':
      return (
        <div
          className={cls}
          style={{ ...style, background: isDark ? '#0A1628' : '#EBF5FE' }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <path
              className="ts-anim-wave"
              d="M-100,340 Q360,200 820,340 T1720,300 L1720,920 L-100,920Z"
              fill="#38BDF8"
              opacity={isDark ? 0.18 : 0.28}
            />
            <path
              className="ts-anim-wave"
              style={{ animationDelay: '-5s' }}
              d="M-100,500 Q400,370 880,510 T1720,460 L1720,920 L-100,920Z"
              fill="#818CF8"
              opacity={isDark ? 0.22 : 0.26}
            />
            <path
              className="ts-anim-wave"
              style={{ animationDelay: '-10s' }}
              d="M-100,660 Q420,560 920,670 T1720,620 L1720,920 L-100,920Z"
              fill="#C084FC"
              opacity={isDark ? 0.22 : 0.24}
            />
          </svg>
        </div>
      );

    case 'paper-cutout':
      return (
        <div
          className={cls}
          style={{ ...style, background: isDark ? '#191715' : '#F8F4EC' }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <path
              className="ts-anim-wave"
              d="M-80,520 C260,390 560,550 920,430 C1240,330 1440,450 1700,370 L1700,920 L-80,920Z"
              fill={isDark ? '#26221E' : '#EFE7D8'}
            />
            <path
              className="ts-anim-wave"
              style={{ animationDelay: '-7s' }}
              d="M-80,660 C300,550 660,700 1060,585 C1340,495 1520,595 1700,545 L1700,920 L-80,920Z"
              fill={isDark ? '#322C26' : '#E3D6C0'}
            />
            <path
              d="M-80,790 C360,710 760,830 1200,740 C1420,695 1560,740 1700,720 L1700,920 L-80,920Z"
              fill={isDark ? '#3E352E' : '#D5C2A5'}
            />
          </svg>
        </div>
      );

    case 'dreamy-clouds':
      return (
        <div
          className={cls}
          style={{
            ...style,
            background: isDark
              ? 'linear-gradient(180deg, #151428 0%, #241D3D 100%)'
              : 'linear-gradient(160deg, #FDF2F8 0%, #F3EFFE 52%, #E8F3FE 100%)',
          }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="ts-cld-rad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity={isDark ? '0.12' : '0.72'} />
                <stop offset="60%" stopColor="#FFFFFF" stopOpacity={isDark ? '0.05' : '0.32'} />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse className="ts-anim-float-a" cx="320" cy="240" rx="360" ry="180" fill="url(#ts-cld-rad)" />
            <ellipse className="ts-anim-float-b" cx="1260" cy="210" rx="380" ry="190" fill="url(#ts-cld-rad)" />
            <ellipse className="ts-anim-float-c" cx="840" cy="740" rx="500" ry="220" fill="url(#ts-cld-rad)" />
          </svg>
        </div>
      );

    case 'ambient-particles':
      return (
        <div
          className={cls}
          style={{
            ...style,
            background: isDark
              ? 'radial-gradient(circle at 25% 20%, #192442 0%, #090E1B 68%)'
              : 'radial-gradient(circle at 25% 20%, #EEF2FF 0%, #F8FAFC 70%)',
          }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            {[
              [160, 140, 2.5, 0],
              [340, 290, 2, -1.2],
              [520, 120, 3, -2.5],
              [710, 240, 2.2, -0.8],
              [930, 140, 2.8, -3.1],
              [1180, 220, 2.2, -1.9],
              [1420, 160, 3, -0.4],
              [220, 620, 2.4, -2.2],
              [480, 740, 2, -1.1],
              [820, 680, 2.6, -3.4],
              [1090, 730, 2.2, -0.7],
              [1380, 620, 2.8, -2.8],
            ].map(([cx, cy, r, delay], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={r}
                fill={isDark ? '#93C5FD' : '#6366F1'}
                className="ts-anim-twinkle"
                style={{ animationDelay: `${delay}s` }}
              />
            ))}
          </svg>
        </div>
      );

    case 'retro-geometric':
      return (
        <div
          className={cls}
          style={{ ...style, background: isDark ? '#191620' : '#FBF5EA' }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <path
              className="ts-anim-float-a"
              d="M1120,-60 L1660,-60 L1660,520 C1420,460 1200,240 1120,-60Z"
              fill="#EA580C"
              opacity={isDark ? 0.3 : 0.62}
            />
            <path
              className="ts-anim-float-b"
              d="M-60,580 C240,520 520,680 640,940 L-60,940Z"
              fill="#0D9488"
              opacity={isDark ? 0.28 : 0.56}
            />
            <path
              className="ts-anim-float-c"
              d="M1040,940 C1120,680 1380,580 1660,640 L1660,940Z"
              fill="#F59E0B"
              opacity={isDark ? 0.26 : 0.58}
            />
          </svg>
        </div>
      );

    case 'organic-flow':
      return (
        <div
          className={cls}
          style={{ ...style, background: isDark ? '#0F1324' : '#F6F7FB' }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="ts-of-1" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FF6B6B" stopOpacity={isDark ? '0.32' : '0.48'} />
                <stop offset="65%" stopColor="#FF6B6B" stopOpacity={isDark ? '0.10' : '0.16'} />
                <stop offset="100%" stopColor="#FF6B6B" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="ts-of-2" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity={isDark ? '0.28' : '0.40'} />
                <stop offset="65%" stopColor="#3B82F6" stopOpacity={isDark ? '0.10' : '0.14'} />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="ts-of-3" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FBBF24" stopOpacity={isDark ? '0.22' : '0.42'} />
                <stop offset="70%" stopColor="#FBBF24" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse className="ts-anim-float-a" cx="1220" cy="240" rx="520" ry="380" fill="url(#ts-of-1)" />
            <ellipse className="ts-anim-float-b" cx="240" cy="700" rx="480" ry="330" fill="url(#ts-of-2)" />
            <ellipse className="ts-anim-float-c" cx="1080" cy="760" rx="460" ry="260" fill="url(#ts-of-3)" />
          </svg>
        </div>
      );

    case 'minimal-motion':
    default:
      return (
        <div
          className={cls}
          style={{
            ...style,
            background: isDark
              ? 'linear-gradient(155deg, #101114 0%, #17181E 100%)'
              : 'linear-gradient(155deg, #FAF9F7 0%, #F1EFEA 100%)',
          }}
          aria-hidden="true"
        >
          <svg className="w-full h-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <path
              className="ts-anim-wave"
              d="M-80,620 C420,480 940,700 1680,440 L1680,940 L-80,940Z"
              fill={isDark ? '#1D1E26' : '#E9E6DF'}
              opacity="0.65"
            />
          </svg>
        </div>
      );
  }
});

AnimatedBackground.displayName = 'AnimatedBackground';
