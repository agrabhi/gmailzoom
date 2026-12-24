// The toolbar menu, modeled on the Google Docs zoom box. It only changes the
// saved zoom level; open Gmail tabs notice the change and apply it, so no
// access to tabs is needed.
(() => {
  'use strict';

  const { MIN, MAX, FIT, MENU, clean, text } = globalThis.readingZoomLevels;
  const current = document.getElementById('current');
  const menu = document.getElementById('menu');
  let level;

  async function choose(next) {
    await chrome.storage.local.set({ zoom: next });
    window.close();
  }

  function typed() {
    if (/^\s*fit\s*$/i.test(current.value)) return FIT;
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

  chrome.storage.local.get('zoom').then((saved) => {
    level = clean(saved.zoom);
    current.value = text(level);
    for (const option of [FIT, ...MENU]) {
      const item = document.createElement('button');
      item.type = 'button';
      item.textContent = text(option);
      if (option === level) item.setAttribute('aria-current', 'true');
      item.addEventListener('click', () => choose(option));
      menu.append(item);
      if (option === FIT) menu.append(document.createElement('hr'));
    }
    current.select();
  });
})();
