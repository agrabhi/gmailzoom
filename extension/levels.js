// Zoom levels, shared by the Gmail page (content.js) and the toolbar menu
// (popup.js). A level is a whole percentage from MIN to MAX, or FIT.
globalThis.readingZoomLevels = (() => {
  'use strict';
  const MIN = 50;
  const MAX = 300;
  const DEFAULT = 100;
  const FIT = 'fit';
  // Stops for the zoom in and zoom out shortcuts.
  const STEPS = [50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300];
  return {
    MIN,
    MAX,
    DEFAULT,
    FIT,
    // The same list as the Google Docs zoom menu.
    MENU: [50, 75, 90, 100, 125, 150, 200],
    clean: (value) =>
      value === FIT || (Number.isInteger(value) && value >= MIN && value <= MAX) ? value : DEFAULT,
    above: (percent) => STEPS.find((step) => step > percent) ?? MAX,
    below: (percent) => STEPS.findLast((step) => step < percent) ?? MIN,
    text: (level) => (level === FIT ? 'Fit' : `${level}%`),
  };
})();
