# Tabscape Architecture & Engineering Design

## 1. Directory Layout

```text
src/
├── animations/       # 10 GPU-composited SVG/CSS animated backgrounds
├── components/       # WidgetErrorBoundary, accessible Modal, ToastStack
├── customization/    # Lazy-loaded visual Customization Studio (Edit Mode + Undo/Redo)
├── dashboard/        # DashboardApp, TopNav, DigitalClock, GreetingBanner, SmartSearchBar,
│                     # CommandPalette, QuickAppsBar, BookmarksView, ZenModeView
├── entrypoints/      # WXT Manifest V3 entrypoints: background.ts (SW), newtab/
├── hooks/            # useDocumentVisible, usePrefersReducedMotion, ref-counted useMediaUrl
├── onboarding/       # First-time onboarding experience
├── permissions/      # Optional Chrome permissions gateway (bookmarks, history, tabs, notifications)
├── settings/         # Lazy-loaded 19-category searchable SettingsModal
├── spaces/           # Multi-workspace SpacesView manager
├── storage/          # chromeStorage.ts (versioned + cross-tab sync) & indexedDb.ts (Blobs)
├── stores/           # Zustand store (useTabscapeStore) & defaults
├── themes/           # 12 distinct built-in theme definitions
├── types/            # Strict TypeScript domain & persistence schemas
├── utils/            # Safe URL validator, safe shunting-yard math parser, formatters
├── wallpapers/       # Offline SVG wallpaper library, BackgroundEngine, BackgroundStudioPanel
└── widgets/          # WidgetShell, WidgetGrid (React.lazy), and 18 modular widgets
```

## 2. Persistence & Storage Architecture

### Chrome Storage Local (`tabscape_state_v1`)
- Stores lightweight structured JSON preferences: active Space, all Spaces (layout, widget configs, shortcuts, tasks, notes, appearance, clock), search settings, weather cache, calendar events, habits, countdowns, daily goals, custom themes, and schema version (`schemaVersion: 1`).
- Writes are debounced (`180 ms`) to prevent storage thrashing during slider drags or fast typing.
- Corrupted JSON is caught during hydration and safely recovered with defaults.
- `migrateState()` supports forward schema migrations without data loss.

### IndexedDB (`tabscape_media_db`, store `media`)
- Stores binary `Blob` objects exclusively for large media: custom uploaded wallpapers (JPG/PNG/WebP/AVIF/GIF), custom uploaded videos (MP4/WebM), auto-extracted video poster frames (`image/webp`), local audio tracks, and custom shortcut icons.
- **Zero Base64 in Chrome Storage or localStorage.**
- Reference-counted object URL cache (`acquireMediaObjectUrl` / `releaseMediaObjectUrl`) guarantees `URL.revokeObjectURL()` runs when the last consumer unmounts, preventing memory leaks across renders and Space switches.
- Optional client-side downscaling optimizes oversized images (`> 2560px`) into compact WebP blobs while preserving animated GIFs untouched.

## 3. Multi-Tab & Performance Architecture

- **Instant Shell Paint:** All 4 font families (`Plus Jakarta Sans`, `Outfit`, `Fraunces`, `JetBrains Mono`) are bundled locally as variable WOFF2 assets (zero Google Fonts network blocking). Secondary modules (`SettingsModal`, `CustomizationStudio`, `BookmarksView`, `SpacesView`, and all 18 widgets) are code-split via `React.lazy`.
- **Isolated Clock:** `DigitalClock` manages its own boundary-aligned `setTimeout` and pauses when `document.visibilityState === 'hidden'`, preventing dashboard-wide React re-renders.
- **Cross-Tab Synchronization:** Changes propagate across all open Tabscape tabs via `chrome.storage.onChanged` and `BroadcastChannel('tabscape_sync_channel')`.
- **Single-Tab Audio Lock:** Starting local audio or Web Audio ambient soundscapes broadcasts `AUDIO_CLAIM` so any previously playing Tabscape tab pauses immediately.
- **Timestamp-Based Focus Timer:** Persists `endTimestamp` (Unix ms) rather than counting ticks in memory, ensuring accuracy across tab closes, browser restarts, and 20 concurrent tabs.
- **Event-Driven Service Worker:** `background.js` (`1.24 KB`) runs zero persistent intervals or polling — responding only to `onInstalled`, `action.onClicked`, and `TABSCAPE_NOTIFY`.

## 4. Key Trade-offs Documented

1. **Inline Vector Wallpapers vs. Multi-MB Bundled Raster Photos:** Handcrafted SVG vector artworks provide crisp 4K scaling across 12 categories with ~0 ms decode time and < 500 KB total extension ZIP size, while custom photo/video uploads handle arbitrary raster/video media locally in IndexedDB.
2. **Procedural Web Audio Ambient Soundscapes:** Generating Soft Rain, Ocean Waves, Warm Focus, and Forest Breeze with Web Audio synthesis avoids bundling 20–50 MB of looping audio files while still allowing users to upload their own MP3/WAV tracks locally.
3. **Strict No-Eval Calculator:** Implemented a deterministic shunting-yard expression parser instead of `eval`/`new Function` to comply strictly with Manifest V3 CSP (`script-src 'self'`).
