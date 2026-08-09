'use strict';

const DEFAULTS = { enabled: true, hidePdp: true };

const enabledInput = document.getElementById('enabled');
const hidePdpInput = document.getElementById('hidePdp');
const pdpRow = document.getElementById('pdp-row');

// De productpagina-regel in filter.css hangt onder de hoofdschakelaar; laat dat
// hier ook zo zien in plaats van een schakelaar die niets doet.
function syncSubOption() {
  const off = !enabledInput.checked;
  hidePdpInput.disabled = off;
  pdpRow.classList.toggle('option--disabled', off);
}

function save(key, value) {
  chrome.storage.sync.set({ [key]: value });
}

chrome.storage.sync.get(DEFAULTS, (cfg) => {
  enabledInput.checked = cfg.enabled !== false;
  hidePdpInput.checked = cfg.hidePdp !== false;
  syncSubOption();
  document.body.classList.add('ready');
});

enabledInput.addEventListener('change', () => {
  save('enabled', enabledInput.checked);
  syncSubOption();
});

hidePdpInput.addEventListener('change', () => {
  save('hidePdp', hidePdpInput.checked);
});
