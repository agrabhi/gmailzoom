// Zoom levels, shared by the Gmail page (content.js) and the toolbar menu
// (popup.js).
globalThis.readingZoomLevels = (() => {
  'use strict';
  const LEVELS = [50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300];
  return {
    DEFAULT: 100,
    MIN: LEVELS[0],
    MAX: LEVELS.at(-1),
    clean: (value) => (LEVELS.includes(value) ? value : 100),
    above: (zoom) => LEVELS.find((level) => level > zoom) ?? zoom,
    below: (zoom) => LEVELS.findLast((level) => level < zoom) ?? zoom,
  };
})();
