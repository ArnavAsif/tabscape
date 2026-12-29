import type { GoogleProfileState } from '@/types';

export type GoogleAuthResult =
  | { ok: true; profile: GoogleProfileState }
  | {
      ok: false;
      code:
        | 'unavailable'
        | 'permission_denied'
        | 'oauth_unconfigured'
        | 'cancelled'
        | 'revoked'
        | 'network_error'
        | 'expired';
      message: string;
    };

export type SilentRefreshResult =
  | { status: 'fresh' }
  | { status: 'updated'; profile: GoogleProfileState }
  | { status: 'revoked' }
  | { status: 'offline' };

const USERINFO_ENDPOINT = 'https://openidconnect.googleapis.com/v1/userinfo';
const PROFILE_REFRESH_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

function getConfiguredOAuthClientId(): string | null {
  try {
    if (typeof chrome === 'undefined' || !chrome.runtime?.getManifest) return null;
    const manifest = chrome.runtime.getManifest() as chrome.runtime.ManifestV3 & {
      oauth2?: { client_id?: string; scopes?: string[] };
    };
    const cid = manifest.oauth2?.client_id?.trim();
    if (!cid || cid.includes('YOUR_CLIENT_ID')) return null;
    return cid;
  } catch {
    return null;
  }
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(getConfiguredOAuthClientId());
}

function getAuthTokenAsync(interactive: boolean): Promise<string | null> {
  if (typeof chrome === 'undefined' || !chrome.identity?.getAuthToken) {
    return Promise.resolve(null);
  }
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive }, (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message ?? 'Authentication error'));
        return;
      }
      if (typeof result === 'string') {
        resolve(result);
      } else if (result && typeof result === 'object' && 'token' in result) {
        resolve((result as { token?: string }).token ?? null);
      } else {
        resolve(null);
      }
    });
  });
}

function removeCachedTokenAsync(token: string): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.identity?.removeCachedAuthToken) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    chrome.identity.removeCachedAuthToken({ token }, () => resolve());
  });
}

function clearAllCachedTokensAsync(): Promise<void> {
  if (typeof chrome === 'undefined') return Promise.resolve();
  const idApi = chrome.identity as typeof chrome.identity & {
    clearAllCachedAuthTokens?: (cb: () => void) => void;
  };
  if (typeof idApi?.clearAllCachedAuthTokens !== 'function') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    idApi.clearAllCachedAuthTokens!(() => resolve());
  });
}

async function fetchGoogleUserInfo(token: string): Promise<GoogleAuthResult> {
  let response: Response;
  try {
    response = await fetch(USERINFO_ENDPOINT, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
  } catch {
    return {
      ok: false,
      code: 'network_error',
      message: 'Could not reach Google while offline. Your local Tabscape features remain ready.',
    };
  }

  if (response.status === 401 || response.status === 403) {
    await removeCachedTokenAsync(token);
    return {
      ok: false,
      code: 'expired',
      message: 'Your Google profile session expired or was revoked. Please connect again.',
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      code: 'network_error',
      message: `Unable to load your Google profile right now (${response.status}).`,
    };
  }

  const data = (await response.json()) as {
    sub?: string;
    name?: string;
    email?: string;
    picture?: string;
  };

  return {
    ok: true,
    profile: {
      connected: true,
      sub: typeof data.sub === 'string' ? data.sub : null,
      name: typeof data.name === 'string' ? data.name : null,
      email: typeof data.email === 'string' ? data.email : null,
      picture: typeof data.picture === 'string' ? data.picture : null,
      fetchedAt: Date.now(),
    },
  };
}

function classifyIdentityError(err: unknown): GoogleAuthResult {
  const raw = err instanceof Error ? err.message : '';
  const lower = raw.toLowerCase();

  if (
    lower.includes('cancel') ||
    lower.includes('did not approve') ||
    lower.includes('user denied') ||
    lower.includes('access_denied')
  ) {
    return {
      ok: false,
      code: 'cancelled',
      message: 'Google sign-in was cancelled. All Google shortcuts still work normally.',
    };
  }

  if (lower.includes('not signed in') || lower.includes('no account')) {
    return {
      ok: false,
      code: 'unavailable',
      message: 'Sign in to a Chrome profile first to connect your Google avatar in Tabscape.',
    };
  }

  if (lower.includes('revoked') || lower.includes('not granted')) {
    return {
      ok: false,
      code: 'revoked',
      message: 'Google authorization was denied or revoked. Please try connecting again.',
    };
  }

  if (lower.includes('network') || lower.includes('offline') || lower.includes('failed to fetch')) {
    return {
      ok: false,
      code: 'network_error',
      message: 'Unable to reach Google. Check your internet connection and try again.',
    };
  }

  if (lower.includes('oauth2') || lower.includes('bad client id') || lower.includes('invalid_client')) {
    return {
      ok: false,
      code: 'oauth_unconfigured',
      message:
        'Google sign-in could not verify this extension build. Ensure your Chrome profile is signed in and authorized.',
    };
  }

  return {
    ok: false,
    code: 'network_error',
    message: raw || 'Unable to connect your Google profile right now. Please try again.',
  };
}

/**
 * Explicitly user-initiated optional Google Profile authorization.
 * - Uses Chrome's official chrome.identity.getAuthToken({ interactive: true })
 * - Requests only openid, userinfo.email, and userinfo.profile scopes from manifest.oauth2
 * - Automatically recovers once if Chrome held a stale cached token (401 -> evict -> retry)
 * - Never stores access tokens in storage, never scrapes Google pages, never reads cookies
 */
export async function connectGoogleProfile(): Promise<GoogleAuthResult> {
  if (typeof chrome === 'undefined' || !chrome.runtime?.id || !chrome.identity?.getAuthToken) {
    return {
      ok: false,
      code: 'unavailable',
      message: 'Google profile connection is only available inside Chrome.',
    };
  }

  if (!isGoogleOAuthConfigured()) {
    return {
      ok: false,
      code: 'oauth_unconfigured',
      message: 'Google profile sign-in is currently unavailable in this build.',
    };
  }

  try {
    const token = await getAuthTokenAsync(true);
    if (!token) {
      return {
        ok: false,
        code: 'cancelled',
        message: 'Google sign-in was cancelled.',
      };
    }

    const firstTry = await fetchGoogleUserInfo(token);
    if (firstTry.ok || firstTry.code !== 'expired') {
      return firstTry;
    }

    // Cached token was stale/expired — token was already evicted; retry once interactively
    const freshToken = await getAuthTokenAsync(true);
    if (!freshToken) {
      return {
        ok: false,
        code: 'cancelled',
        message: 'Google sign-in was cancelled.',
      };
    }
    return await fetchGoogleUserInfo(freshToken);
  } catch (err) {
    return classifyIdentityError(err);
  }
}

/**
 * Disconnects Google profile from Tabscape cleanly:
 * Evicts any cached Chrome Identity OAuth tokens for this extension without signing
 * the user out of Google websites in their browser.
 */
export async function disconnectGoogleAuth(): Promise<void> {
  try {
    if (typeof chrome === 'undefined' || !chrome.identity?.getAuthToken) return;
    const token = await getAuthTokenAsync(false).catch(() => null);
    if (token) {
      await removeCachedTokenAsync(token);
    }
    await clearAllCachedTokensAsync();
  } catch {
    // Non-fatal: caller still clears local cached profile state
  }
}

/**
 * Asynchronous, strictly non-interactive profile refresh for already-connected users.
 * - Never triggers an interactive auth popup on New Tab load
 * - Keeps cached profile intact when offline
 * - Detects revoked authorization so UI can gracefully clear stale state
 */
export async function refreshGoogleProfileIfStale(
  current: GoogleProfileState
): Promise<SilentRefreshResult> {
  if (!current.connected || !isGoogleOAuthConfigured()) {
    return { status: 'fresh' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline' };
  }

  const ageMs = current.fetchedAt ? Date.now() - current.fetchedAt : Infinity;
  const needsRefresh = ageMs >= PROFILE_REFRESH_TTL_MS || !current.picture;
  if (!needsRefresh) {
    return { status: 'fresh' };
  }

  try {
    const token = await getAuthTokenAsync(false);
    if (!token) {
      return { status: 'revoked' };
    }

    const res = await fetchGoogleUserInfo(token);
    if (res.ok) {
      return { status: 'updated', profile: res.profile };
    }
    if (res.code === 'network_error') {
      return { status: 'offline' };
    }
    if (res.code === 'expired') {
      // Try one silent token refresh after eviction before treating as revoked
      const retryToken = await getAuthTokenAsync(false).catch(() => null);
      if (!retryToken) return { status: 'revoked' };
      const retryRes = await fetchGoogleUserInfo(retryToken);
      if (retryRes.ok) return { status: 'updated', profile: retryRes.profile };
      return retryRes.code === 'network_error' ? { status: 'offline' } : { status: 'revoked' };
    }
    return { status: 'offline' };
  } catch (err) {
    const classified = classifyIdentityError(err);
    if (!classified.ok && (classified.code === 'revoked' || classified.code === 'cancelled')) {
      return { status: 'revoked' };
    }
    return { status: 'offline' };
  }
}
