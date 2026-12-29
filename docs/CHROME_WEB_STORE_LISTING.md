# Chrome Web Store Submission Guide & Checklist

## Store Listing Copy

### Extension Name
`Tabscape — Personal New Tab Workspace`

### Short Description (≤ 132 characters)
`Transform Chrome's New Tab into a vibrant, fast, local-first workspace with custom themes, video wallpapers, widgets & Spaces.`

### Detailed Description
Turn every new tab into a personal digital workspace you actually enjoy opening.

Tabscape replaces Chrome's default New Tab page with a handcrafted, colorful, lightning-fast dashboard designed for focus, creativity, and daily flow — with zero accounts, zero tracking, and 100% offline-ready local storage.

**Signature Design & 12 Themes**
Start with our vibrant Color Splash aesthetic featuring flowing organic shapes, floating rounded navigation, expressive typography, and soft pastel productivity cards — or switch instantly between 12 distinct themes including Soft Pastel, Modern Minimal, Liquid Glass, Midnight, Retro Pop, Paper Studio, Aurora, Monochrome, Creative Workspace, Nature Calm, and Developer Mode.

**Complete Background & Video Wallpaper Engine**
• Upload your own images (JPG, PNG, WebP, AVIF, GIF) with crop, positioning, filters, and tint controls
• Upload looping MP4 or WebM videos stored privately in local IndexedDB — with automatic poster generation, playback speed, and automatic pause when tabs are hidden
• Choose from 10 lightweight GPU-composited animated backgrounds, 15 built-in offline wallpapers, slideshows, and time-of-day backgrounds

**18 Modular Productivity Widgets**
Weather (with offline cache), To-Do List, Quick Notes (Markdown preview), Timestamp-Accurate Focus Timer, Monthly Calendar, Music & Procedural Ambient Soundscapes, Daily Goals, Habit Tracker, Calculator, World Clock, Countdown, Daily Quote, Scratchpad, Daily Progress, Custom Text, Custom Image, plus optional Recently Visited and Browser Tab Overview widgets.

**Visual Customization Studio & Multi-Workspace Spaces**
• Enter Edit Mode to drag, resize, duplicate, and restyle widgets with Undo/Redo
• Organize your day into dedicated Spaces (Personal, Work, Developer, Study, Focus, Entertainment) with instant `Alt+1..6` switching
• Press `Ctrl+K` for the Universal Command Palette or `Alt+Z` for distraction-free Zen Mode
• Choose Eco, Balanced, or Ultra Visual performance modes

## Store Screenshot Plan (1280×800)
1. **Hero Color Splash Dashboard:** Full view showing floating nav, digital clock, greeting, central search bar, quick apps dock, and colorful productivity widgets (`docs/preview-color-splash.png`).
2. **Customization Studio (Edit Mode):** Live drag-and-drop widget handles + Appearance Studio drawer open with Color Palettes and card controls.
3. **Background & Video Wallpaper Engine:** Settings → Wallpapers & Video Backgrounds showing animated presets, offline wallpaper library, and local video upload controls.
4. **12 Themes & Multi-Space Switching:** Split comparison of Color Splash, Paper Studio, Aurora, and Developer Mode across Personal / Work / Developer Spaces.
5. **Zen Focus Mode & Command Palette:** Distraction-free Zen clock + Pomodoro timer alongside the `Ctrl+K` universal command palette.

## Pre-Submission Compliance Checklist
- [x] Manifest V3 valid (`manifest_version: 3`, `chrome_url_overrides.newtab`)
- [x] Single-purpose extension with zero unrelated site injection
- [x] Minimal core permissions (`storage` only) + optional permissions (`bookmarks`, `history`, `tabs`, `notifications`)
- [x] Strict CSP (`script-src 'self'; object-src 'self'`), zero `eval`, zero remote executable code
- [x] Extension PNG icons generated and bundled (`16`, `32`, `48`, `128` px)
- [x] Production build contains zero dev-only code (`.output/chrome-mv3`)
- [x] Installable submission ZIP packaged (`.output/tabscape-1.0.0-chrome.zip`)
- [x] Privacy policy & permission justification documents prepared
- [ ] Publisher account review & Chrome Web Store submission (must be performed manually by the publisher; not claimed as approved)
