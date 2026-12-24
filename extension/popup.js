// The toolbar menu. It only changes the saved zoom level; open Gmail tabs
// notice the change and apply it, so no access to tabs is needed.
(() => {
  'use strict';

  const { DEFAULT, MIN, MAX, clean, above, below } = globalThis.readingZoomLevels;
  const { ACTIONS, label } = globalThis.readingZoomShortcuts;
  const byId = (id) => document.getElementById(id);
  let zoom = DEFAULT;

  function render() {
    byId('level').textContent = `${zoom}%`;
    byId('in').disabled = zoom === MAX;
    byId('out').disabled = zoom === MIN;
    byId('reset').disabled = zoom === DEFAULT;
  }

  function set(next) {
    zoom = next;
    render();
    chrome.storage.local.set({ zoom });
  }

  byId('in').addEventListener('click', () => set(above(zoom)));
  byId('out').addEventListener('click', () => set(below(zoom)));
  byId('reset').addEventListener('click', () => set(DEFAULT));

  chrome.storage.local.get(['zoom', 'shortcuts']).then((saved) => {
    zoom = clean(saved.zoom);
    for (const action of ACTIONS) {
      const shortcut = saved.shortcuts?.[action];
      byId(action).querySelector('kbd').textContent = shortcut === null ? '' : label(action, shortcut);
    }
    render();
  });
})();
