/*
 * Het filteren zelf gebeurt in filter.css. Dit script doet alleen twee dingen:
 * de opgeslagen instellingen naar attributen op <html> vertalen, en een regeltje
 * boven de lijst zetten met hoeveel rijen er verborgen zijn.
 */
(() => {
  'use strict';

  const DEFAULTS = { enabled: true, hidePdp: true };

  const LIST_SELECTOR = 'ul.item-listing, table.listing';
  const ROW_IN_LIST =
    'li:has(.product-price.refurbished), tr:has(td.price-score.refurbished)';

  const NOTICE_CLASS = 'twk-refurb-notice';
  const TEXT_CLASS = 'twk-refurb-notice__text';
  const TOGGLE_CLASS = 'twk-refurb-notice__toggle';

  const root = document.documentElement;
  if (!root) return;

  // Zonder :has() doet het stylesheet niets; dan heeft tellen ook geen zin.
  try {
    document.querySelector(':has(*)');
  } catch {
    return;
  }

  let enabled = true; // gelijk aan de standaard in filter.css
  let revealed = false; // tijdelijk tonen, geldt alleen voor deze pagina
  let observer = null;
  let timer = 0;

  /* ------------------------------------------------------------- state -- */

  function applyFilterState() {
    if (enabled && !revealed) root.removeAttribute('data-twk-refurb');
    else root.setAttribute('data-twk-refurb', 'off');
  }

  function applyPdpState(hidePdp) {
    if (hidePdp) root.removeAttribute('data-twk-refurb-pdp');
    else root.setAttribute('data-twk-refurb-pdp', 'off');
  }

  /* ------------------------------------------------------------ melding -- */

  function findAnchor() {
    for (const list of document.querySelectorAll(LIST_SELECTOR)) {
      if (list.querySelector(ROW_IN_LIST)) return list;
    }
    return null;
  }

  function buildNotice() {
    const notice = document.createElement('div');
    notice.className = NOTICE_CLASS;

    const mark = document.createElement('span');
    mark.className = 'twk-refurb-notice__mark';
    mark.textContent = '♻';
    mark.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.className = TEXT_CLASS;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = TOGGLE_CLASS;
    toggle.addEventListener('click', () => {
      revealed = !revealed;
      applyFilterState();
      update();
    });

    notice.append(mark, text, toggle);
    return notice;
  }

  function removeNotice() {
    document.querySelector('.' + NOTICE_CLASS)?.remove();
  }

  function update() {
    const anchor = enabled ? findAnchor() : null;
    if (!anchor || !anchor.parentElement) {
      removeNotice();
      return;
    }

    const count = anchor.querySelectorAll(ROW_IN_LIST).length;
    if (count === 0) {
      removeNotice();
      return;
    }

    const notice = document.querySelector('.' + NOTICE_CLASS) || buildNotice();
    const noun = count === 1 ? 'product' : 'producten';
    notice.querySelector('.' + TEXT_CLASS).textContent = revealed
      ? `${count} refurbished ${noun} zichtbaar`
      : `${count} refurbished ${noun} verborgen`;
    notice.querySelector('.' + TOGGLE_CLASS).textContent = revealed
      ? 'verberg'
      : 'toon';

    if (notice.nextElementSibling !== anchor) {
      anchor.parentElement.insertBefore(notice, anchor);
    }

    // Onze eigen wijzigingen niet als paginawijziging terugzien.
    observer?.takeRecords();
  }

  function scheduleUpdate() {
    clearTimeout(timer);
    timer = setTimeout(update, 150);
  }

  /* --------------------------------------------------------------- init -- */

  // De vergelijk-lijst wordt client-side vervangen bij filteren en sorteren.
  function startObserving() {
    if (observer || !document.body) return;
    observer = new MutationObserver(scheduleUpdate);
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function ready() {
    startObserving();
    update();
  }

  try {
    chrome.storage.sync.get(DEFAULTS, (cfg) => {
      if (chrome.runtime.lastError) return;
      enabled = cfg.enabled !== false;
      applyFilterState();
      applyPdpState(cfg.hidePdp !== false);
      scheduleUpdate();
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      if (changes.enabled) {
        enabled = changes.enabled.newValue !== false;
        revealed = false;
        applyFilterState();
        scheduleUpdate();
      }
      if (changes.hidePdp) {
        applyPdpState(changes.hidePdp.newValue !== false);
      }
    });
  } catch {
    // Extensiecontext ongeldig (bijv. na herladen van de extensie): de CSS blijft
    // gewoon werken met de standaardinstelling.
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready, { once: true });
  } else {
    ready();
  }
})();
