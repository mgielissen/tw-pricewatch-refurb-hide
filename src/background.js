/*
 * Toont op het toolbar-icoon of het filter aan of uit staat.
 *
 * Callback-stijl in plaats van promises: dat is de vorm die zowel Chrome als
 * Firefox op het chrome-namespace ondersteunen.
 */

const DEFAULTS = { enabled: true };

function refreshBadge() {
  chrome.storage.sync.get(DEFAULTS, (cfg) => {
    if (chrome.runtime.lastError) return;

    const off = cfg.enabled === false;
    chrome.action.setBadgeText({ text: off ? 'uit' : '' });
    chrome.action.setBadgeBackgroundColor({ color: '#767676' });
    chrome.action.setTitle({
      title: off
        ? 'Pricewatch zonder refurbished — uit'
        : 'Pricewatch zonder refurbished — aan',
    });
  });
}

chrome.runtime.onInstalled.addListener(refreshBadge);
chrome.runtime.onStartup.addListener(refreshBadge);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes.enabled) refreshBadge();
});

// Ook bij het wakker worden van de service worker / het event page.
refreshBadge();
