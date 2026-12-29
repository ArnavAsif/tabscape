# Tabscape v2.7.0 — Smart Edge Navigation, Top-Right Google Toolbar & 11 Real-Time Procedural Live Themes Report

**Date:** 2026-12-29  
**Extension Version:** `2.7.0` (Storage Schema v7 — 100% non-destructive user data, wallpapers, bookmarks & OAuth preservation)  
**Unpacked Extension ID (`chrome.runtime.id`):** `nohomfocbclhdlbkhngaolamobmkhpba` (preserved unchanged)  
**OAuth Client ID:** `614008445108-j6n6np38tbbov3122pdojtqdfslma2lj.apps.googleusercontent.com` (preserved unchanged)  
**Browser Tab Title:** Exact `New Tab` (`src/entrypoints/newtab/index.html`)  
**Test Environments:**
- **TypeScript Strict Check:** `tsc --noEmit` (**0 errors**)
- **Unit & Integration:** Vitest 5.1.2 + React Testing Library + jsdom + `fake-indexeddb` (**39 / 39 passed across 5 test files**)
- **Real Browser Extension E2E & Profiling:** Chromium (Chrome for Testing) loading unpacked `.output/chrome-mv3` via Playwright persistent profile (**12 / 12 E2E suites passed, 0 console errors**)

---

## 1. Key Deliverables in v2.6.0 → v2.7.0

1. **Smart Edge Navigation System (`src/dashboard/EdgeNavigation.tsx`):**
   - Permanently visible top horizontal navbar removed cleanly — unobstructed wallpaper across the entire top edge.
   - All existing controls (Tabscape Home, Spaces, Weather, Tasks, Quick Notes, Focus Timer, Calendar, Music & Ambient, Bookmarks, Immersive/Workspace mode switcher, Search, Appearance & Themes, Customize, Pin/Unpin) relocated into a refined vertical floating OS-style edge dock.
   - Hidden by default (`auto-hide`) on the left edge with an invisible `18px` hotzone, `110ms` hover-intent reveal delay, `260ms` hide delay with instant return cancellation, persistent visibility while interacting with any flyout popover, subtle touch/click edge pill trigger, keyboard toggle (`Alt+N`), and 1-click Pin / Unpin.
   - Overlays dashboard with GPU-composited `transform` + `opacity` animations (`210ms` reveal / `175ms` hide) — zero layout shift, zero `mousemove` re-renders, and 4-directional portal tooltips (`src/components/Tooltip.tsx`).
2. **Independent Top-Right Google Toolbar (`src/google/GoogleQuickAccess.tsx`):**
   - Positioned independently at the actual viewport top-right corner (`fixed top-4 right-4 sm:top-5 sm:right-5`).
   - Supports 3 persisted visibility modes (`Visible` default, `Auto-hide` with subtle fade/slide hotzone, and `Hidden` with instant restore from Customize or Edge Navigation).
   - Zero collision when Edge Navigation is positioned on the right edge (right-edge hotzone starts below `78px`, dock vertically centered).
   - Compact 3-control **Navigation** section added inside Customize → Layout (`Edge Position: Left / Right`, `Edge Behavior: Auto-hide / Always visible`, `Google Toolbar: Visible / Auto-hide / Hidden`).
3. **Per-Tab Immersive Startup & Exact `New Tab` Title:**
   - Every newly opened tab always starts immediately in **Immersive Mode** via ephemeral per-tab `tabExperienceMode` state (`src/stores/useTabscapeStore.ts`) — switching to Workspace Mode affects ONLY the current tab without leaking to new tabs or flashing Workspace Mode.
   - Browser tab `<title>` locked strictly to `New Tab`.
4. **Permanent Typography Descender Fix (Root Cause Resolved):**
   - Root cause identified from screenshot close-up: `Space Grotesk Variable` draws lowercase `g` with a flat, truncated single-story horizontal terminal that looked visually cut off on Windows ClearType when applied to `GreetingBanner.tsx` and prose headings.
   - Switched `GreetingBanner.tsx` and UI headings to locally bundled **Plus Jakarta Sans Variable** (`font-ts-jakarta`, `leading-[1.48]`, `pb-[2px]`) while retaining `Space Grotesk Variable` exclusively for crisp tabular clock/temperature numerals. Verified zero serif/Times fallbacks and full curved `g, y, p, q, j` descenders in [v26-greeting-closeup.png](v26-greeting-closeup.png).
5. **Midnight Official Default + 11 Real-Time Procedural Canvas 2D Live Themes (`src/animations/liveScenes.ts`, `src/animations/LiveThemeCanvas.tsx`):**
   - Zero static wallpaper images, zero videos, zero GIFs, zero CSS zoom/pan tricks. Every single one of the **11 flagship themes** (`Midnight` default, `Aurora Veil`, `Celestial Orbit`, `Eclipse Noir`, `Ocean Abyss`, `Nebula Drift`, `Tokyo After Dark`, `Liquid Obsidian`, `Ember Horizon`, `Moonlit Forest`, `Prism Flux`) runs its own genuinely unique mathematical Canvas 2D scene verified in real Chromium (`frame(t1) !== frame(t2)`).
   - Upgraded 6 scenes (`Midnight` diagonal Milky Way starfield, `Celestial Orbit` 18 concentric luminous orbital grooves, `Nebula Drift` diagonal cosmic rift, `Tokyo After Dark` neon-rimmed skyline + mirrored water, `Ember Horizon` 5-layer misty amber mountain valley, `Moonlit Forest` asymmetric teal misty spruce valley + moon) directly from the user's art-direction references.
   - Adaptive backing resolution (`<= 1080px` wide), smooth 30 FPS ambient pacing, automatic main-thread yield during active popover transitions (`isInteractionTransitionActive()`), hidden-tab suspension, reduced-motion static frame fallback, and complete suspension when custom uploaded images/videos are active.
   - Theme-tinted surfaces (`surfaceTint`, `borderTint`) harmonize the entire dashboard (edge dock, Google toolbar, search bar, cards, popovers, tooltips, Workspace widgets) while keeping Dark UI surfaces dark by default unless Light mode is explicitly selected.

---

## 2. Live Visual QA Gallery (Captured & Inspected in Chromium)

- **Clean Unobstructed Immersive Midnight + Top-Right Google Toolbar:** [v27-immersive-clean-1440.png](v27-immersive-clean-1440.png)
- **Smart Edge Navigation Revealed (Left):** [v27-edge-nav-left-open.png](v27-edge-nav-left-open.png)
- **Smart Edge Navigation Pinned (Right — Zero Collision with Google Toolbar):** [v27-edge-nav-right-pinned.png](v27-edge-nav-right-pinned.png)
- **Typography Descender Close-Up (`Good Evening` — Full Curved `g`):** [v26-greeting-closeup.png](v26-greeting-closeup.png)
- **Reference-Inspired Live Themes:**
  - `Celestial Orbit`: [v27-theme-celestial-orbit.png](v27-theme-celestial-orbit.png)
  - `Nebula Drift`: [v27-theme-nebula-drift.png](v27-theme-nebula-drift.png)
  - `Tokyo After Dark`: [v27-theme-tokyo-after-dark.png](v27-theme-tokyo-after-dark.png)
  - `Ember Horizon`: [v27-theme-ember-horizon.png](v27-theme-ember-horizon.png)
  - `Moonlit Forest`: [v27-theme-moonlit-forest.png](v27-theme-moonlit-forest.png)

---

## 3. Responsive Matrix & Zoom Verification

Zero horizontal overflow (`<= 2px`) verified across all **11 viewports** and **7 browser zoom levels**:
- **Viewports:** `1024×600`, `1024×768`, `1280×720`, `1366×768`, `1440×900`, `1536×864`, `1600×900`, `1920×1080`, `2560×1440`, `3440×1440` (ultrawide), `3840×2160` (4K)
- **Browser Zoom:** `80%`, `90%`, `100%`, `110%`, `125%`, `150%`, `200%`

---

## 4. Measured Performance Benchmark (v2.0.0 → v2.5.0 → v2.7.0)

Measured via `node tests/e2e/profile-panels.mjs` in Chromium (`1440×900`, 20× rapid open/close + 4× CPU throttle, with live procedural `Midnight` Canvas running):

| Metric | v2.0.0 | v2.5.0 | **v2.7.0 (Live Canvas + Edge Nav)** |
| --- | --- | --- | --- |
| **Cold New Tab Render** | — | 301 ms | **363 ms** |
| **Notes — 20× Avg / P95** | 59.5 / 75.3 ms | 43.4 / 49.9 ms | **42.2 / 58.5 ms** |
| **Calendar — 20× Avg / P95** | 58.5 / 68.2 ms | 40.9 / 49.4 ms | **39.9 / 49.4 ms** |
| **Tasks — 20× Avg / P95** | 59.4 / 65.7 ms | 37.4 / 47.8 ms | **41.2 / 58.5 ms** |
| **Google Apps (27 apps) — 20× Avg / P95** | — | 45.9 / 54.6 ms | **45.4 / 56.4 ms** |
| **Google Account Popover — 20× Avg / P95** | — | 34.9 / 46.4 ms | **38.5 / 51.6 ms** |
| **Calendar under 4× CPU Throttle** | 210.5 ms | 62.3 ms | **79.8 ms** (-62.1% vs v2.0.0) |
| **Main-Thread Long Tasks (>50ms)** | 0 | 0 | **0** |
| **Active Tab JS Heap (Before / After)** | — | 6.46 / 11.61 MB | **6.85 / 9.65 MB** |
| **Multi-Tab JS Heap (1 / 5 / 10 / 20 Tabs)** | 6.86 / 16.57 / 20.28 / 39.64 MB | 7.20 / 18.98 / 23.40 / 42.55 MB | **8.96 / 14.18 / 23.43 / 42.25 MB** |

---

## 5. Honest Verification Scope & Remaining Limitations
1. **Live Interactive Google OAuth Consent:** Automated Chromium E2E verifies the real MV3 `manifest.json` (`client_id`, 3 OIDC scopes, `identity` permission, `host_permissions`, preserved `chrome.runtime.id`) and signed-out popover; live interactive OAuth consent against Google's servers requires your signed-in Chrome profile listed under Test Users in Google Cloud Console.
2. **Personal Chrome Bookmarks Bar:** Unit tests verify nested folder indexing, breadcrumbs, folder-path search, and deduplicated hierarchical import against multi-level `chrome.bookmarks.BookmarkTreeNode` trees; live Chrome Bookmark Bar syncing runs in your personal Chrome profile once the optional `bookmarks` permission is granted.
