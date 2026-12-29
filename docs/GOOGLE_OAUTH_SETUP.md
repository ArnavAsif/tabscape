# Google OAuth & Production Extension ID Guide (Tabscape v2.2.0)

Tabscape's **Google Quick Access** bar (Gmail, Google Images, 27-app Google Apps Launcher, and official Google Account management links) works out of the box with the user's existing Google browser session.

Connecting a user's **Google Profile avatar, display name, and email** is **strictly optional** and uses Chrome's official `chrome.identity` API (`getAuthToken`) with minimal OpenID Connect scopes.

---

## 1. Current Configured OAuth Settings (`wxt.config.ts`)
- **Application Type:** Chrome Extension
- **OAuth Client ID:** `614008445108-j6n6np38tbbov3122pdojtqdfslma2lj.apps.googleusercontent.com`
- **Configured Scopes:**
  - `openid`
  - `https://www.googleapis.com/auth/userinfo.email`
  - `https://www.googleapis.com/auth/userinfo.profile`
- **Manifest Permissions:** `permissions: ['storage', 'identity']`
- **Minimum Host Permissions:** `host_permissions: ['https://openidconnect.googleapis.com/*']`
- **Security:** No OAuth client secret is stored anywhere. Access tokens are never persisted to `chrome.storage` or `localStorage`.

---

## 2. Testing Mode Checklist (Current State)
While the Google Cloud OAuth Consent Screen is in **Testing** mode:
1. Only Google accounts explicitly added under **Google Auth Platform → Audience → Test users** in Google Cloud Console can complete interactive authorization.
2. The unpacked extension loaded from `D:\chrome-extensions\tabscape\.output\chrome-mv3` MUST keep the exact same folder path (and no changed `"key"` field) so its `chrome.runtime.id` matches the **Item ID** registered in your Google Cloud Chrome Extension OAuth Client.
3. Make sure your Chrome browser profile is signed in to Chrome (`chrome://settings/people`) with a listed Test User account before clicking **Connect Google Profile**.

---

## 3. Production Chrome Web Store Extension ID Requirements
When publishing Tabscape to the **Chrome Web Store**, Chrome assigns a permanent, cryptographic **Chrome Web Store Item ID** (different from an unpacked local filesystem path ID):

1. **Upload Draft Package:** Upload `.output/tabscape-2.2.0-chrome.zip` as a draft in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) to obtain your permanent 32-character **Item ID** (and optional public key from **Package → View public key**).
2. **Register Production OAuth Client:**
   - In Google Cloud Console → **APIs & Services → Credentials**, create (or update) a **Chrome Extension** OAuth 2.0 Client ID whose **Item ID** matches the permanent **Chrome Web Store Item ID**.
   - Update `manifest.oauth2.client_id` in `wxt.config.ts` with that production Client ID if you created a separate production client, then rebuild (`pnpm.cmd run build && pnpm.cmd run zip`) before submitting for review.
   - *(Optional for local parity)*: If you want your local unpacked build to share the exact same Extension ID as the Chrome Web Store build, copy the Store's public key into `manifest.key` in `wxt.config.ts` (note: do **not** upload a ZIP containing `"key"` if the Web Store rejects it—WXT or a build env flag can strip `"key"` for store zips).
3. **Publish OAuth Consent Screen:**
   - In Google Cloud Console → **Audience**, click **Publish App** to move from **Testing** to **In production** so any Tabscape user (not just Test Users) can connect their Google profile.
   - Because Tabscape uses **only** non-sensitive scopes (`openid`, `userinfo.email`, `userinfo.profile`), restricted-scope security assessment is not required.

---

## 4. Known Chrome & Google Platform Boundaries
1. **No Multi-Account Enumeration API:** Chrome's `chrome.identity` API does not enumerate every Google account signed into `google.com` websites. Tabscape never scrapes Google pages or reads cookies; multi-account switching uses Google's official `https://accounts.google.com/AccountChooser` and `https://accounts.google.com/AddSession`.
2. **Chrome Profile Sign-In Dependency:** `chrome.identity.getAuthToken` authorizes the Google account signed into the active Chrome browser profile. On browsers without Chrome Sync/Google Identity support (or unsigned profiles), Tabscape gracefully keeps the neutral profile icon while all 27 Google shortcuts and official account links continue working normally.
3. **Disconnect Boundary:** Clicking **Disconnect from Tabscape** evicts Chrome's cached OAuth tokens for Tabscape (`removeCachedAuthToken` / `clearAllCachedAuthTokens`) and clears the locally cached profile without signing the user out of Google websites.
