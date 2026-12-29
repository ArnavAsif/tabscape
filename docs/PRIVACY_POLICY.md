# Tabscape Privacy Policy (Draft)

**Effective Date:** December 29, 2026  
**Extension Name:** Tabscape — Personal New Tab Workspace

## 1. Local-First Commitment
Tabscape is designed from the ground up as a private, local-first Chrome extension. All personal preferences, tasks, notes, bookmarks, shortcuts, custom themes, uploaded wallpaper images, uploaded background videos, and uploaded audio files are stored exclusively on your local device using Chrome's `storage.local` API and your browser's local `IndexedDB` storage.

**Tabscape does not collect, sell, rent, or transmit your personal data to any developer-operated server.**

## 2. Data Stored Locally on Your Device
- Dashboard preferences, themes, Spaces, widget settings, tasks, notes, calendar events, habits, countdowns, and local bookmarks (`chrome.storage.local`).
- User-uploaded images, videos, video posters, custom shortcut icons, and audio files (`IndexedDB`).
- Optional recent local searches if explicitly enabled by the user (can be disabled or cleared anytime in Settings → Search).

## 3. Optional External Network Requests
Tabscape functions offline for all core features. External requests occur only in strictly user-driven cases:
1. **Weather & Reverse Geocoding (Open-Meteo & BigDataCloud):** When you configure a weather location or explicitly enable Automatic Location, Tabscape requests forecasts from `api.open-meteo.com`, city search from `geocoding-api.open-meteo.com`, and (only when using browser geolocation) city/country resolution from `api.bigdatacloud.net`. No user account, browsing history, or tracking identifier is transmitted.
2. **Optional Google Profile Display (`openidconnect.googleapis.com`):** Only if you explicitly click **Connect Google Profile** inside the Google Account popover or Settings, Tabscape uses Chrome's official `chrome.identity` API with minimal OpenID Connect scopes (`openid`, `userinfo.email`, `userinfo.profile`) to retrieve your display name, email address, and profile avatar URL directly from `https://openidconnect.googleapis.com/v1/userinfo`. Access tokens are never written to Chrome storage or transmitted to any third party. You can disconnect your profile from Tabscape at any time without affecting your browser's Google session.
3. **Web Search, Shortcuts & Google Apps:** Submitting a search query or clicking a website or Google App shortcut navigates your browser directly to its official destination, governed by that destination site's privacy policy.

## 4. Chrome Permissions
Tabscape requests only minimal required permissions (`storage`, `identity`, and host access strictly scoped to `https://openidconnect.googleapis.com/*`). Additional permissions (`bookmarks`, `history`, `tabs`, `notifications`) are declared as `optional_permissions` and are requested **only** when you explicitly enable the corresponding feature. You may revoke any optional permission at any time in **Settings → Privacy** or `chrome://extensions`.

## 5. Analytics & Advertising
Tabscape contains **zero** analytics trackers, **zero** third-party telemetry SDKs, **zero** advertising scripts, and **zero** remote executable code.

## 6. Data Export & Deletion
You may export a complete JSON backup of your data (optionally including uploaded media) or permanently delete all stored preferences and IndexedDB media at any time from **Settings → Storage** and **Settings → Backup & Restore**, or by uninstalling the extension.

## 7. Contact
For privacy questions or support, please contact the publisher via the Chrome Web Store support link.
