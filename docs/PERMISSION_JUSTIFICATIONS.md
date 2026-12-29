# Chrome Web Store Permission Justifications

## Single-Purpose Statement
Tabscape replaces Chrome's default New Tab page with a customizable personal digital workspace featuring a clock, universal search bar, quick shortcuts, native Google Quick Access, modular productivity widgets, themes, Spaces, and local media wallpapers.

## Required Permissions (Minimal)

| Permission | Justification |
| --- | --- |
| `storage` | Required to persist user dashboard preferences, themes, Spaces, widget configurations, tasks, notes, layouts, and cached optional Google profile metadata locally via `chrome.storage.local` across browser restarts and synchronize changes across multiple open New Tab pages. |
| `identity` | Required for Chrome's official `chrome.identity.getAuthToken` OAuth 2.0 flow when a user explicitly clicks **Connect Google Profile** to display their Google avatar, display name, and email using minimal OpenID Connect scopes (`openid`, `userinfo.email`, `userinfo.profile`). Never triggered automatically on install or New Tab load. |

## Optional Permissions (User-Initiated Only)

| Optional Permission | Feature | Justification |
| --- | --- | --- |
| `bookmarks` | Bookmarks Manager → Chrome Tab | Requested only when the user clicks "Grant Chrome Bookmarks Access" to browse or import existing Chrome bookmarks into their dashboard without modifying native bookmarks automatically. |
| `history` | Recently Visited Widget | Requested only when the user enables the optional Recently Visited widget and explicitly clicks "Enable Recent Sites" to display their most recent pages locally. |
| `tabs` | Browser Tab Overview Widget | Requested only when the user enables the optional Browser Tabs widget and explicitly clicks "Enable Tab Overview" to search, switch, or close open browser tabs. |
| `notifications` | Focus Timer Alerts | Requested only when the user enables desktop notifications in Settings → Performance to alert them when a Pomodoro Focus Timer session finishes. |

## Host Permissions & CSP Connect Policy
- Tabscape requests **zero** broad `<all_urls>` permissions and runs **zero** content scripts on unrelated websites.
- `host_permissions` is strictly limited to `["https://openidconnect.googleapis.com/*"]` solely to fetch basic OpenID Connect profile metadata (`sub`, `name`, `email`, `picture`) after explicit user authorization.
- `content_security_policy.extension_pages` restricts scripts strictly to `'self'` and permits `connect-src` only to `'self'`, `https://api.open-meteo.com`, `https://geocoding-api.open-meteo.com`, `https://api.bigdatacloud.net`, and `https://openidconnect.googleapis.com`.
