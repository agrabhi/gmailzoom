// The toolbar menu, modeled on the Google Docs zoom box. It only changes the
// saved zoom level for the site in the current tab; open tabs notice the change
// and apply it, so no extra permission is needed.
(() => {
  'use strict';

  const { MIN, MAX, FIT, MENU, clean, text } = globalThis.readingZoomLevels;
  const current = document.getElementById('current');
  const menu = document.getElementById('menu');
  let canFit = false;
  let level;
  let key;

  async function choose(next) {
    await chrome.storage.local.set({ [key]: next });
    window.close();
  }

  function typed() {
    if (canFit && /^\s*fit\s*$/i.test(current.value)) return FIT;
    const number = Math.round(parseFloat(current.value));
    return Number.isNaN(number) ? level : Math.min(MAX, Math.max(MIN, number));
  }

  current.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') choose(typed());
  });
  document.getElementById('close').addEventListener('click', () => window.close());

  document.addEventListener('keydown', (e) => {
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!move) return;
    e.preventDefault();
    const stops = [current, ...menu.querySelectorAll('button')];
    const next = stops.indexOf(document.activeElement) + move;
    stops[(next + stops.length) % stops.length].focus();
  });

  // Asks the page itself, which answers only on a site we support.
  async function currentSite() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    try {
      return await chrome.tabs.sendMessage(tab.id, 'site');
    } catch {
      return null;
    }
  }

  async function start() {
    const site = await currentSite();
    if (site) {
      ({ key, canFit } = site);
      level = clean((await chrome.storage.local.get(key))[key]);
    } else {
      level = clean();
      document.body.className = 'unsupported';
      current.disabled = true;
    }
    current.value = text(level);
    for (const option of canFit ? [FIT, ...MENU] : MENU) {
      const item = document.createElement('button');
      item.type = 'button';
      item.textContent = text(option);
      item.disabled = !site;
      if (site && option === level) item.setAttribute('aria-current', 'true');
      item.addEventListener('click', () => choose(option));
      menu.append(item);
      if (option === FIT) menu.append(document.createElement('hr'));
    }
    if (site) current.select();
  }

  start();
})();
