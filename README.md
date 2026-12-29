# Tabscape — Personal Chrome New Tab Workspace

Tabscape replaces Chrome's default New Tab page with a colorful, calm, fast, and deeply customizable personal digital workspace built on **Chrome Extension Manifest V3**, **WXT**, **React**, **TypeScript (strict)**, **Tailwind CSS v4**, **Zustand**, and **IndexedDB**.

> **Design Note:** No external reference image file was attached in the workspace, so the default **Color Splash** theme was crafted directly from the Section 1 visual direction: flowing organic coral, sunlit amber, sky cyan, lavender, and mint shapes over sunlit ivory, a floating rounded navigation bar, large digital clock, personalized greeting, elevated central search bar, rounded pastel productivity widgets, and crisp app shortcuts.

---

## Highlights

- **12 Handcrafted Themes:** Color Splash, Soft Pastel, Modern Minimal, Liquid Glass, Midnight, Retro Pop, Paper Studio, Aurora, Monochrome, Creative Workspace, Nature Calm, and Developer Mode — plus custom theme creation, JSON export/import, and Light/Dark/System mode.
- **Advanced Background Engine:** Solid, linear, radial, mesh gradients, 10 GPU-composited animated SVG/CSS presets, 15 built-in offline wallpapers across 12 categories, slideshows, time-based backgrounds, custom image uploads (JPG/PNG/WebP/AVIF/GIF with crop/fit/filters), and custom looping video uploads (MP4/WebM with poster extraction, playback speed, mute/audio toggle, and automatic pause on hidden tabs).
- **18 Modular Productivity Widgets:** Weather (Open-Meteo + offline cache), To-Do List, Quick Notes (Markdown preview + auto-save), Timestamp-Based Focus Timer, Calendar, Music & Procedural Ambient Soundscapes, Calculator, World Clock, Countdown, Habit Tracker, Daily Quote, Daily Goals, Scratchpad, Daily Progress, Custom Text, Custom Image, Recently Visited (optional `history`), and Browser Tab Overview (optional `tabs`).
- **Customization Studio (Edit Mode):** Drag-and-drop widget reordering, accessible keyboard reorder controls, column resize spans, per-widget appearance overrides, live Appearance Studio drawer, Undo/Redo stack, and Save/Cancel rollback.
- **Multiple Dashboard Spaces:** Personal, Work, Developer, Study, Focus, and Entertainment — each with its own wallpaper, theme, widgets, shortcuts, tasks, and notes, switchable instantly via `Alt+1..6` or optional time-of-day scheduling.
- **Zen Focus Mode (`Alt+Z`) & Command Palette (`Ctrl+K` / `⌘K`)** for distraction-free work and keyboard-first navigation.
- **Local-First Privacy & Performance:** Zero analytics, zero backend requirement, minimal core permission (`storage` only), bundled offline fonts, Eco / Balanced / Ultra Visual performance modes, and cross-tab synchronization.

---

## Development & Build Instructions

### Prerequisites
- Node.js 20+
- pnpm 10+

### Commands
```bash
# Install dependencies
pnpm install

# Regenerate extension PNG icons (16, 32, 48, 128)
pnpm run icons

# Start development server with hot reload
pnpm run dev

# Strict TypeScript check
pnpm run typecheck

# Run unit & integration tests (Vitest)
pnpm test

# Production unpacked Chrome Extension build -> .output/chrome-mv3
pnpm run build

# Chrome Web Store submission ZIP -> .output/tabscape-1.0.0-chrome.zip
pnpm run zip

# Real Google Chrome E2E, persistence, responsive & 20-tab profiling suite
pnpm run test:e2e
```

---

## Install Locally in Chrome (Load Unpacked)

1. Run `pnpm run build` (outputs to `.output/chrome-mv3`).
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select `D:\chrome-extensions\tabscape\.output\chrome-mv3`.
5. Open a new tab (`Ctrl+T` / `⌘T`) — Tabscape launches automatically with zero manual activation.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+K` / `⌘K` | Open Universal Command Palette |
| `Alt+Z` | Toggle Zen Focus Mode |
| `Alt+1` – `Alt+6` | Switch Dashboard Spaces instantly |
| `Esc` | Close active dialog or exit Zen Mode |

---

## Documentation Suite

- [Architecture & Engineering Trade-offs](docs/ARCHITECTURE.md)
- [Privacy Policy Draft](docs/PRIVACY_POLICY.md)
- [Chrome Web Store Permission Justifications](docs/PERMISSION_JUSTIFICATIONS.md)
- [Chrome Web Store Listing & Submission Checklist](docs/CHROME_WEB_STORE_LISTING.md)
- [Testing & Performance Profiling Report](docs/TEST_AND_PERFORMANCE_REPORT.md)
