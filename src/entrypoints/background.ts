export default defineBackground(() => {
  // Event-driven Manifest V3 service worker: zero persistent timers or polling.
  chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
      chrome.storage.local.set({
        tabscape_installed_at: Date.now(),
        tabscape_version: chrome.runtime.getManifest().version,
      });
    } else if (details.reason === 'update') {
      chrome.storage.local.set({
        tabscape_version: chrome.runtime.getManifest().version,
      });
    }
  });

  chrome.action.onClicked.addListener(() => {
    chrome.tabs.create({ url: 'chrome://newtab' });
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message && message.type === 'TABSCAPE_NOTIFY') {
      const title = typeof message.title === 'string' ? message.title : 'Tabscape';
      const body = typeof message.body === 'string' ? message.body : '';
      chrome.permissions.contains({ permissions: ['notifications'] }, (granted) => {
        if (!granted || !chrome.notifications) {
          sendResponse({ ok: false, reason: 'permission_not_granted' });
          return;
        }
        chrome.notifications.create({
          type: 'basic',
          iconUrl: chrome.runtime.getURL('icons/icon-128.png'),
          title,
          message: body,
        });
        sendResponse({ ok: true });
      });
      return true;
    }
    return false;
  });
});
