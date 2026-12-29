import type { AnimatedPresetId, WallpaperCategory } from '@/types';

export interface WallpaperItem {
  id: string;
  name: string;
  category: WallpaperCategory;
  isLive?: boolean;
  livePreset?: AnimatedPresetId;
  previewCss: string;
  svgArt?: string;
}

function encodeSvgDataUri(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg.trim())}")`;
}

// Handcrafted lightweight offline vector wallpapers (zero network requests, instant crisp rendering at 4K)
export const WALLPAPER_LIBRARY: WallpaperItem[] = [
  {
    id: 'wp-color-splash-bloom',
    name: 'Color Splash Bloom',
    category: 'colorful',
    previewCss: 'linear-gradient(135deg, #FF6B6B 0%, #FFB347 38%, #38BDF8 74%, #A78BFA 100%)',
    svgArt: encodeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <rect width="1600" height="900" fill="#FBF9F6"/>
        <path d="M-80,140 C160,-60 440,80 560,260 C680,440 420,620 180,580 C-40,540 -220,320 -80,140Z" fill="#FF7A7A" opacity="0.82"/>
        <path d="M1120,-90 C1380,-120 1660,40 1680,310 C1700,560 1440,660 1210,560 C980,460 880,160 1120,-90Z" fill="#FFB84D" opacity="0.85"/>
        <path d="M140,640 C380,520 680,620 820,780 C920,900 540,980 240,940 C-20,910 -80,750 140,640Z" fill="#38BDF8" opacity="0.78"/>
        <path d="M980,490 C1220,420 1510,560 1580,760 C1640,930 1320,980 1050,910 C820,850 760,550 980,490Z" fill="#A78BFA" opacity="0.8"/>
        <circle cx="810" cy="180" r="150" fill="#34D399" opacity="0.55"/>
        <circle cx="1320" cy="390" r="95" fill="#F472B6" opacity="0.6"/>
      </svg>
    `),
  },
  {
    id: 'wp-organic-ribbons',
    name: 'Organic Ribbons',
    category: 'abstract',
    previewCss: 'linear-gradient(135deg, #FB7185 0%, #FBBF24 50%, #2DD4BF 100%)',
    svgArt: encodeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <rect width="1600" height="900" fill="#FFF8F1"/>
        <path d="M0,320 C340,120 560,480 920,300 C1240,140 1420,260 1600,140 L1600,900 L0,900Z" fill="#FF8C7A" opacity="0.35"/>
        <path d="M0,520 C380,360 660,680 1040,480 C1340,320 1460,440 1600,380 L1600,900 L0,900Z" fill="#38BDF8" opacity="0.38"/>
        <path d="M0,690 C420,560 760,820 1160,660 C1380,570 1500,640 1600,600 L1600,900 L0,900Z" fill="#A78BFA" opacity="0.45"/>
        <circle cx="290" cy="190" r="160" fill="#FBBF24" opacity="0.62"/>
        <circle cx="1310" cy="160" r="120" fill="#34D399" opacity="0.5"/>
      </svg>
    `),
  },
  {
    id: 'wp-alabaster-curves',
    name: 'Alabaster Curves',
    category: 'minimal',
    previewCss: 'linear-gradient(135deg, #FAFAF9 0%, #E7E5E4 100%)',
    svgArt: encodeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <rect width="1600" height="900" fill="#F8F7F4"/>
        <path d="M-100,720 Q420,520 880,680 T1700,560 L1700,950 L-100,950Z" fill="#ECEAE4"/>
        <path d="M-100,180 Q500,340 1040,140 T1700,260 L1700,-50 L-100,-50Z" fill="#F1EFE9"/>
        <circle cx="1280" cy="240" r="180" fill="#E5E1D8" opacity="0.65"/>
      </svg>
    `),
  },
  {
    id: 'wp-misty-ridge',
    name: 'Misty Pine Ridge',
    category: 'nature',
    previewCss: 'linear-gradient(180deg, #DCFCE7 0%, #86EFAC 50%, #166534 100%)',
    svgArt: encodeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E8F5EE"/>
            <stop offset="100%" stop-color="#CBEAD7"/>
          </linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#sky)"/>
        <circle cx="1220" cy="200" r="110" fill="#FFF7DF" opacity="0.9"/>
        <path d="M0,560 L260,390 L520,510 L820,340 L1140,490 L1410,360 L1600,470 L1600,900 L0,900Z" fill="#74C69D" opacity="0.65"/>
        <path d="M0,650 L310,490 L610,600 L930,450 L1250,590 L1600,490 L1600,900 L0,900Z" fill="#40916C" opacity="0.78"/>
        <path d="M0,760 L380,620 L740,730 L1100,610 L1440,720 L1600,670 L1600,900 L0,900Z" fill="#1B4332" opacity="0.88"/>
      </svg>
    `),
  },
  {
    id: 'wp-nebula-drift',
    name: 'Nebula Drift',
    category: 'space',
    previewCss: 'radial-gradient(circle at 30% 30%, #6366F1, #1E1B4B 55%, #090A1A 100%)',
    svgArt: encodeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <rect width="1600" height="900" fill="#090B1A"/>
        <ellipse cx="420" cy="300" rx="500" ry="260" fill="#4F46E5" opacity="0.34"/>
        <ellipse cx="1160" cy="540" rx="540" ry="300" fill="#0EA5E9" opacity="0.28"/>
        <ellipse cx="920" cy="240" rx="340" ry="180" fill="#EC4899" opacity="0.22"/>
        <g fill="#FFFFFF" opacity="0.85">
          <circle cx="180" cy="140" r="2.2"/><circle cx="340" cy="260" r="1.6"/><circle cx="520" cy="110" r="2.4"/>
          <circle cx="760" cy="190" r="1.8"/><circle cx="980" cy="120" r="2.6"/><circle cx="1280" cy="210" r="1.8"/>
          <circle cx="1440" cy="150" r="2.2"/><circle cx="240" cy="640" r="1.7"/><circle cx="620" cy="720" r="2.1"/>
          <circle cx="1120" cy="740" r="1.9"/><circle cx="1410" cy="620" r="2.5"/><circle cx="840" cy="480" r="1.6"/>
        </g>
      </svg>
    `),
  },
  {
    id: 'wp-sakura-sky',
    name: 'Sakura Twilight',
    category: 'anime',
    previewCss: 'linear-gradient(180deg, #60A5FA 0%, #F9A8D4 55%, #FDE68A 100%)',
    svgArt: encodeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="ani" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#60A5FA"/>
            <stop offset="48%" stop-color="#F472B6"/>
            <stop offset="100%" stop-color="#FDE68A"/>
          </linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#ani)"/>
        <circle cx="800" cy="580" r="170" fill="#FFF7ED" opacity="0.88"/>
        <path d="M120,380 Q240,310 380,350 Q480,290 610,360 Q690,340 730,410 L100,410Z" fill="#FFFFFF" opacity="0.72"/>
        <path d="M920,310 Q1050,230 1200,280 Q1330,220 1460,300 L1520,340 L890,340Z" fill="#FFFFFF" opacity="0.65"/>
        <path d="M0,740 Q420,680 820,740 T1600,720 L1600,900 L0,900Z" fill="#4338CA" opacity="0.45"/>
      </svg>
    `),
  },
  {
    id: 'wp-pastel-skyline',
    name: 'Sunset Skyline',
    category: 'city',
    previewCss: 'linear-gradient(180deg, #FDBA74 0%, #FB7185 52%, #312E81 100%)',
    svgArt: encodeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="cty" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FED7AA"/>
            <stop offset="52%" stop-color="#FB7185"/>
            <stop offset="100%" stop-color="#4338CA"/>
          </linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#cty)"/>
        <circle cx="800" cy="490" r="140" fill="#FEF08A" opacity="0.85"/>
        <path d="M0,900 L0,620 L110,620 L110,540 L210,540 L210,640 L310,640 L310,480 L430,480 L430,590 L550,590 L550,520 L660,520 L660,650 L790,650 L790,460 L900,460 L900,600 L1040,600 L1040,510 L1170,510 L1170,630 L1320,630 L1320,530 L1450,530 L1450,610 L1600,610 L1600,900Z" fill="#1E1B4B" opacity="0.86"/>
      </svg>
    `),
  },
  {
    id: 'wp-terracotta-arches',
    name: 'Terracotta Arches',
    category: 'architecture',
    previewCss: 'linear-gradient(135deg, #F5EFE6 0%, #E8C5B0 55%, #C87D55 100%)',
    svgArt: encodeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <rect width="1600" height="900" fill="#F5EFE6"/>
        <path d="M120,900 L120,380 A220,220 0 0 1 560,380 L560,900Z" fill="#E6C9B5"/>
        <path d="M580,900 L580,300 A240,240 0 0 1 1060,300 L1060,900Z" fill="#D9A78B"/>
        <path d="M1080,900 L1080,420 A210,210 0 0 1 1500,420 L1500,900Z" fill="#C98A68"/>
        <circle cx="1310" cy="180" r="90" fill="#F4A261" opacity="0.65"/>
      </svg>
    `),
  },
  {
    id: 'wp-obsidian-silk',
    name: 'Obsidian Silk',
    category: 'dark',
    previewCss: 'linear-gradient(135deg, #090D16 0%, #1E293B 60%, #334155 100%)',
    svgArt: encodeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <rect width="1600" height="900" fill="#0B0F1A"/>
        <path d="M-100,260 C340,60 660,480 1120,260 C1380,140 1560,220 1720,140 L1720,920 L-100,920Z" fill="#172033" opacity="0.85"/>
        <path d="M-100,560 C380,380 780,720 1240,480 C1460,370 1600,450 1720,410 L1720,920 L-100,920Z" fill="#1F2B44" opacity="0.72"/>
        <circle cx="1280" cy="210" r="220" fill="#3B82F6" opacity="0.16"/>
      </svg>
    `),
  },
  {
    id: 'wp-morning-linen',
    name: 'Morning Linen',
    category: 'light',
    previewCss: 'linear-gradient(135deg, #FFFFFF 0%, #F0F9FF 50%, #FEF3C7 100%)',
    svgArt: encodeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <rect width="1600" height="900" fill="#FCFDFE"/>
        <circle cx="240" cy="200" r="360" fill="#E0F2FE" opacity="0.65"/>
        <circle cx="1360" cy="680" r="400" fill="#FEF3C7" opacity="0.6"/>
        <circle cx="1220" cy="180" r="260" fill="#F3E8FF" opacity="0.5"/>
      </svg>
    `),
  },
  {
    id: 'wp-gouache-studio',
    name: 'Gouache Palette',
    category: 'artistic',
    previewCss: 'linear-gradient(135deg, #FDE68A 0%, #FCA5A5 45%, #93C5FD 100%)',
    svgArt: encodeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <rect width="1600" height="900" fill="#FAF5EC"/>
        <path d="M90,140 C280,50 560,120 620,320 C670,490 420,580 230,520 C50,460 -40,210 90,140Z" fill="#F28482" opacity="0.72"/>
        <path d="M960,110 C1180,30 1480,140 1510,360 C1540,560 1240,630 1050,510 C890,410 790,170 960,110Z" fill="#84A59D" opacity="0.72"/>
        <path d="M460,520 C690,430 980,540 1060,730 C1120,880 780,930 560,860 C350,790 290,590 460,520Z" fill="#F6BD60" opacity="0.78"/>
        <circle cx="1360" cy="720" r="170" fill="#5E60CE" opacity="0.5"/>
      </svg>
    `),
  },
  {
    id: 'wp-live-liquid',
    name: 'Live: Liquid Shapes',
    category: 'live',
    isLive: true,
    livePreset: 'liquid-shapes',
    previewCss: 'linear-gradient(135deg, #FF6B6B 0%, #FFB347 35%, #38BDF8 70%, #A78BFA 100%)',
  },
  {
    id: 'wp-live-aurora',
    name: 'Live: Soft Aurora',
    category: 'live',
    isLive: true,
    livePreset: 'soft-aurora',
    previewCss: 'linear-gradient(135deg, #07131F 0%, #10B981 50%, #8B5CF6 100%)',
  },
  {
    id: 'wp-live-clouds',
    name: 'Live: Dreamy Clouds',
    category: 'live',
    isLive: true,
    livePreset: 'dreamy-clouds',
    previewCss: 'linear-gradient(135deg, #FCE7F3 0%, #EDE9FE 50%, #DBEAFE 100%)',
  },
  {
    id: 'wp-live-flow',
    name: 'Live: Organic Color Flow',
    category: 'live',
    isLive: true,
    livePreset: 'organic-flow',
    previewCss: 'linear-gradient(135deg, #FF5E5B 0%, #FBBF24 45%, #3B82F6 100%)',
  },
];

export const WALLPAPER_CATEGORIES: Array<{ id: WallpaperCategory; label: string }> = [
  { id: 'colorful', label: 'Colorful' },
  { id: 'abstract', label: 'Abstract' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'nature', label: 'Nature' },
  { id: 'space', label: 'Space' },
  { id: 'anime', label: 'Anime-inspired' },
  { id: 'city', label: 'City' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'artistic', label: 'Artistic' },
  { id: 'live', label: 'Live Wallpapers' },
];

export const ANIMATED_PRESETS: Array<{
  id: AnimatedPresetId;
  name: string;
  description: string;
  previewCss: string;
}> = [
  {
    id: 'midnight-cosmos',
    name: 'Midnight',
    description: 'Deep midnight navy sky with drifting starlight, soft indigo glow, and shooting stars.',
    previewCss: 'linear-gradient(155deg, #070B16, #10192F, #343C78)',
  },
  {
    id: 'aurora-veil',
    name: 'Aurora Veil',
    description: 'Organically flowing emerald, turquoise, and violet polar northern lights curtains.',
    previewCss: 'linear-gradient(155deg, #040915, #10B981, #2DD4BF, #A78BFA)',
  },
  {
    id: 'celestial-orbit',
    name: 'Celestial Orbit',
    description: 'Cosmic planetary silhouette with crisp elliptical orbital paths and revolving moons.',
    previewCss: 'linear-gradient(155deg, #04060E, #121C38, #60A5FA, #818CF8)',
  },
  {
    id: 'eclipse-noir',
    name: 'Eclipse Noir',
    description: 'Obsidian solar eclipse with breathing golden-amber corona rays and diamond flare.',
    previewCss: 'linear-gradient(155deg, #030305, #140E0A, #F59E0B, #FDE68A)',
  },
  {
    id: 'ocean-abyss',
    name: 'Ocean Abyss',
    description: 'Deep abyssal ocean with swaying underwater sunbeams, caustics, and drifting motes.',
    previewCss: 'linear-gradient(180deg, #05273E, #04182A, #14B8A6, #020710)',
  },
  {
    id: 'nebula-drift',
    name: 'Nebula Drift',
    description: 'Slowly evolving violet and dusty-rose cosmic clouds interwoven with starlight.',
    previewCss: 'linear-gradient(150deg, #090616, #4F46E5, #A855F7, #F472B6)',
  },
  {
    id: 'tokyo-after-dark',
    name: 'Tokyo After Dark',
    description: 'Midnight skyline silhouettes with cyan-magenta light trails and bay reflections.',
    previewCss: 'linear-gradient(180deg, #090713, #1E1334, #38BDF8, #F472B6)',
  },
  {
    id: 'liquid-obsidian',
    name: 'Liquid Obsidian',
    description: 'Sculptural dark graphite liquid waves with gliding silver and blue metallic sheen.',
    previewCss: 'linear-gradient(155deg, #0C0F16, #151A25, #94A3B8, #60A5FA)',
  },
  {
    id: 'ember-horizon',
    name: 'Ember Horizon',
    description: 'Dark charcoal mountain twilight with burnt-orange glow, haze, and rising embers.',
    previewCss: 'linear-gradient(180deg, #0D080A, #3B1810, #EA580C, #F59E0B)',
  },
  {
    id: 'moonlit-forest',
    name: 'Moonlit Forest',
    description: 'Peaceful midnight pine silhouettes beneath moonlight, drifting mist, and fireflies.',
    previewCss: 'linear-gradient(180deg, #05101A, #0A1E24, #34D399, #040D0C)',
  },
  {
    id: 'prism-flux',
    name: 'Prism Flux',
    description: 'Translucent geometric facets refracting smooth cyan, violet, and emerald ribbons.',
    previewCss: 'linear-gradient(150deg, #070A14, #22D3EE, #A78BFA, #34D399)',
  },
  {
    id: 'aurora-flow',
    name: 'Aurora Flow',
    description: 'Midnight navy with atmospheric teal, electric blue, and violet light ribbons.',
    previewCss: 'linear-gradient(135deg, #070D1D, #14B8A6, #38BDF8, #818CF8)',
  },
  {
    id: 'ocean-drift',
    name: 'Ocean Drift',
    description: 'Deep ocean blue with smooth drifting turquoise wave layers.',
    previewCss: 'linear-gradient(135deg, #05111D, #0284C7, #14B8A6, #38BDF8)',
  },
  {
    id: 'velvet-dusk',
    name: 'Velvet Dusk',
    description: 'Elegant plum, lavender veils, and subtle dusty-rose folds.',
    previewCss: 'linear-gradient(135deg, #110B1A, #9333EA, #C084FC, #F472B6)',
  },
  {
    id: 'graphite-studio',
    name: 'Graphite Studio',
    description: 'Architectural charcoal geometry and subtle brushed slate sheen.',
    previewCss: 'linear-gradient(135deg, #0D0F13, #272C36, #64748B)',
  },
  {
    id: 'forest-mist',
    name: 'Forest Mist',
    description: 'Deep boreal forest green with tranquil drifting sage mist.',
    previewCss: 'linear-gradient(135deg, #07140F, #059669, #34D399)',
  },
  {
    id: 'liquid-shapes',
    name: 'Liquid Shapes',
    description: 'Signature Color Splash flowing coral, amber, sky, and lavender shapes.',
    previewCss: 'linear-gradient(135deg, #FF6B6B, #FFB347, #38BDF8, #A78BFA)',
  },
  {
    id: 'floating-blobs',
    name: 'Floating Color Blobs',
    description: 'Weightless organic color spheres drifting across a soft canvas.',
    previewCss: 'linear-gradient(135deg, #34D399, #60A5FA, #F472B6)',
  },
  {
    id: 'soft-aurora',
    name: 'Soft Aurora',
    description: 'Luminous northern ribbons gliding smoothly in low-power GPU layers.',
    previewCss: 'linear-gradient(135deg, #07131F, #10B981, #06B6D4, #8B5CF6)',
  },
  {
    id: 'gradient-waves',
    name: 'Gradient Waves',
    description: 'Silky translucent ocean ribbons with gentle parallax sweep.',
    previewCss: 'linear-gradient(135deg, #BAE6FD, #818CF8, #C4B5FD)',
  },
  {
    id: 'paper-cutout',
    name: 'Paper Cutout Motion',
    description: 'Layered craft paper hills with subtle breathing motion.',
    previewCss: 'linear-gradient(135deg, #FAF6EE, #E7DEC8, #D9A78B)',
  },
  {
    id: 'dreamy-clouds',
    name: 'Dreamy Clouds',
    description: 'Airy pastel cloud puffs drifting across a morning sky.',
    previewCss: 'linear-gradient(135deg, #FCE7F3, #EDE9FE, #DBEAFE)',
  },
  {
    id: 'ambient-particles',
    name: 'Ambient Particles',
    description: 'Subtle starlight specks twinkling gently in midnight twilight.',
    previewCss: 'linear-gradient(135deg, #0B1120, #1E293B, #60A5FA)',
  },
  {
    id: 'retro-geometric',
    name: 'Retro Geometric',
    description: 'Playful Bauhaus arcs and blocks in warm pop tones.',
    previewCss: 'linear-gradient(135deg, #FEF3C7, #F97316, #14B8A6)',
  },
  {
    id: 'organic-flow',
    name: 'Organic Color Flow',
    description: 'Expressive studio splashes blending cobalt, coral, and sunlit gold.',
    previewCss: 'linear-gradient(135deg, #EEF2FF, #FF5E5B, #FBBF24)',
  },
  {
    id: 'minimal-motion',
    name: 'Minimal Motion',
    description: 'Ultra-subtle architectural light shift on warm alabaster.',
    previewCss: 'linear-gradient(135deg, #FAFAFA, #E4E4E7, #D4D4D8)',
  },
];
