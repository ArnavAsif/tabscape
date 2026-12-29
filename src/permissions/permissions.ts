export type OptionalPermission = 'bookmarks' | 'history' | 'tabs' | 'notifications';

function isExtensionContext(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    Boolean(chrome.permissions) &&
    typeof chrome.permissions.contains === 'function'
  );
}

export async function hasPermission(permission: OptionalPermission): Promise<boolean> {
  if (!isExtensionContext()) return false;
  try {
    return await chrome.permissions.contains({ permissions: [permission] });
  } catch {
    return false;
  }
}

export async function requestPermission(permission: OptionalPermission): Promise<boolean> {
  if (!isExtensionContext()) return false;
  try {
    return await chrome.permissions.request({ permissions: [permission] });
  } catch {
    return false;
  }
}

export async function removePermission(permission: OptionalPermission): Promise<boolean> {
  if (!isExtensionContext()) return false;
  try {
    return await chrome.permissions.remove({ permissions: [permission] });
  } catch {
    return false;
  }
}

export function sendDesktopNotification(title: string, body: string): void {
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
    try {
      chrome.runtime.sendMessage({ type: 'TABSCAPE_NOTIFY', title, body });
    } catch {
      // ignore if background worker unavailable
    }
  }
}
