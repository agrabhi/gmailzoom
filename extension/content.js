// Reading Zoom
// Makes no network requests and never reads message text. It stores only the
// zoom percentage and any custom shortcuts, in chrome.storage.local.
(() => {
  'use strict';

  const site = globalThis.readingZoomSite;
  if (!site) return;

  const { DEFAULT, MIN, MAX, FIT, clean, above, below, text } = globalThis.readingZoomLevels;
  const KEY = site.key; // each site keeps its own level
  const SHORTCUTS_KEY = 'shortcuts';
  const { ACTIONS, matches, label } = globalThis.readingZoomShortcuts;
  const root = document.documentElement;

  let zoom = DEFAULT;
  let shortcuts = {};
  let pill = null;

  // ---------- finding what is being read ----------

  // Gmail keeps previously opened emails in the page but hidden.
  const visibleMessages = () =>
    [...document.querySelectorAll(site.messages)].filter(
      (el) => el.getClientRects().length > 0
    );

  // The scrolling area that holds the messages.
  function scrollerOf(message) {
    for (let el = message.parentElement; el && el !== document.body; el = el.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(el).overflowY) && el.clientHeight > 150) return el;
    }
    return document.scrollingElement || root;
  }

  function visibleRect(scroller) {
    if (scroller === root || scroller === document.body) {
      return { left: 0, top: 0, right: root.clientWidth, bottom: window.innerHeight };
    }
    const r = scroller.getBoundingClientRect();
    return {
      left: Math.max(r.left, 0),
      top: Math.max(r.top, 0),
      right: Math.min(r.left + scroller.clientLeft + scroller.clientWidth, window.innerWidth),
      bottom: Math.min(r.bottom, window.innerHeight),
    };
  }

  // ---------- zoom ----------

  // Fit is for Gmail only. It shrinks an email that is wider than the pane until it all shows.
  // Emails that already fit stay at 100%.
  const fits = new WeakMap(); // message -> { width, scale, overflow }

  function fit(el) {
    const width = Math.round(el.getBoundingClientRect().width);
    let state = fits.get(el);
    if (state?.width !== width) {
      // New email, or the pane changed size: measure again from 100%.
      state = { width, scale: 1, overflow: Infinity };
      fits.set(el, state);
      el.style.setProperty('--reading-zoom', '1');
    }
    // Shrinking can take a few passes, as text wraps differently each time.
    for (let pass = 0; pass < 4; pass++) {
      const overflow = el.scrollWidth / el.clientWidth;
      if (el.scrollWidth <= el.clientWidth + 1) {
        state.overflow = Infinity;
        return;
      }
      // Some layouts overflow at any size, so shrinking them is no help.
      const helps = overflow < state.overflow - 0.005;
      const scale = helps ? Math.max(0.3, Math.floor((state.scale / overflow) * 1000) / 1000) : 1;
      if (scale === state.scale) return;
      state.scale = scale;
      state.overflow = helps ? overflow : 0;
      el.style.setProperty('--reading-zoom', String(scale));
      if (!helps) return;
    }
  }

  const fitAll = () => visibleMessages().forEach(fit);

  function clearFit() {
    for (const el of document.querySelectorAll(site.messages)) {
      if (fits.delete(el)) el.style.removeProperty('--reading-zoom');
    }
  }

  // The size on screen now, so stepping from Fit starts from what you see.
  function percent() {
    if (zoom !== FIT) return zoom;
    const [message] = visibleMessages();
    return Math.round((fits.get(message)?.scale ?? 1) * 100);
  }

  // Marks the fixed-width column around the messages, so content.css can widen
  // it. It is the nearest wrapper with a maximum width in pixels.
  function markColumn() {
    if (!site.widen) return;
    const column = site.column && document.querySelector(site.column);
    if (column) {
      if (!column.hasAttribute('data-reading-zoom-transcript')) {
        const width = getComputedStyle(column).getPropertyValue('--transcript-width').trim();
        column.style.setProperty('--reading-zoom-transcript', width || '48rem');
        column.setAttribute('data-reading-zoom-transcript', '');
      }
      const pane = `${column.parentElement.clientWidth}px`;
      if (column.style.getPropertyValue('--reading-zoom-pane') !== pane) {
        column.style.setProperty('--reading-zoom-pane', pane);
      }
      return;
    }
    const [message] = visibleMessages();
    const scroller = message && scrollerOf(message);
    for (let el = message?.parentElement; el && el !== scroller; el = el.parentElement) {
      if (el.hasAttribute('data-reading-zoom-column')) return;
      const { maxWidth } = getComputedStyle(el);
      if (/^[\d.]+px$/.test(maxWidth) && parseFloat(maxWidth) >= 400) {
        el.style.setProperty('--reading-zoom-column', maxWidth);
        el.setAttribute('data-reading-zoom-column', '');
        return;
      }
    }
  }

  // Fit is only offered where the site supports it.
  const allowed = (value) => (value === FIT && !site.canFit ? DEFAULT : clean(value));

  function render(next) {
    const messages = visibleMessages();
    const scroller = messages.length ? scrollerOf(messages[0]) : null;

    // Remember which part of which message is mid-pane, to keep your place.
    let anchor = null;
    if (scroller) {
      const pane = visibleRect(scroller);
      const middle = (pane.top + pane.bottom) / 2;
      for (const el of messages) {
        const r = el.getBoundingClientRect();
        if (scroller.scrollTop !== 0 && r.top <= middle && r.bottom >= middle) {
          anchor = { el, middle, ratio: (middle - r.top) / r.height };
        }
      }
    }

    markColumn();
    zoom = next;
    clearFit();
    if (zoom === DEFAULT) {
      root.removeAttribute('data-reading-zoom');
      root.style.removeProperty('--reading-zoom');
    } else {
      root.style.setProperty('--reading-zoom', zoom === FIT ? '1' : String(zoom / 100));
      root.setAttribute('data-reading-zoom', site.id);
      if (zoom === FIT) fitAll();
    }

    if (anchor) {
      const restore = () => {
        if (!anchor.el.isConnected) return;
        const r = anchor.el.getBoundingClientRect();
        scroller.scrollTop += r.top + anchor.ratio * r.height - anchor.middle;
      };
      restore();
      // ChatGPT and Claude resize their rows a moment later, so settle once more.
      if (site.widen) requestAnimationFrame(() => requestAnimationFrame(restore));
    }
    updatePill();
  }

  function setZoom(next) {
    if (next === zoom) return;
    render(next);
    try {
      chrome.storage.local.set({ [KEY]: next });
    } catch {
      // The extension was updated while this tab was open; zoom still works.
    }
  }

  const zoomIn = () => setZoom(above(percent()));
  const zoomOut = () => setZoom(below(percent()));
  const reset = () => setZoom(DEFAULT);

  // ---------- keyboard ----------

  function actionFor(e) {
    const action = ACTIONS.find((name) => matches(e, name, shortcuts[name]));
    // Already at 100%: leave Ctrl+0 to Chrome's own page zoom.
    if (action === 'reset' && zoom === DEFAULT && !e.altKey && /^(Digit|Numpad)0$/.test(e.code)) return null;
    return { in: zoomIn, out: zoomOut, reset }[action] ?? null;
  }

  window.addEventListener(
    'keydown',
    (e) => {
      const action = actionFor(e);
      if (!action || !visibleMessages().length) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      action();
    },
    true
  );

  // ---------- pill ----------

  const PILL_CSS = `
    :host { all: initial; position: fixed; z-index: 5; display: none; color-scheme: light; }
    :host([data-dark]) { color-scheme: dark; }
    .pill {
      display: flex; align-items: center; height: 36px; padding: 0 4px;
      border-radius: 18px; background: light-dark(#e8f0fe, #26324a); color: light-dark(#1d3a6b, #dbe7ff);
      border: 1px solid light-dark(#c2d7fb, #43557a); box-shadow: 0 1px 3px rgba(60, 64, 67, .3);
      font: 500 13px "Google Sans", Roboto, Arial, sans-serif;
      user-select: none;
    }
    button {
      all: unset; box-sizing: border-box; height: 28px; min-width: 28px;
      border-radius: 14px; text-align: center; line-height: 28px; cursor: pointer;
    }
    button:hover { background: light-dark(#d0e1fd, #374767); }
    button:focus-visible { outline: 2px solid light-dark(#0b57d0, #a8c7fa); }
    button:disabled { color: light-dark(#93a5c4, #7485a6); background: none; cursor: default; }
    .step { font-size: 19px; }
    .level { min-width: 44px; text-align: center; font-variant-numeric: tabular-nums; }
    .reset { padding: 0 10px; margin-left: 4px; }
    .divider { width: 1px; height: 18px; margin-left: 4px; background: light-dark(#b9d0f8, #4c5f86); }
  `;

  function createPill() {
    // Built without innerHTML, which a site's Trusted Types policy can block.
    const host = document.createElement('div');
    host.id = 'reading-zoom-pill';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = PILL_CSS;

    const make = (tag, className, text) => {
      const el = document.createElement(tag);
      el.className = className;
      el.textContent = text;
      return el;
    };
    const button = (className, text, action) => {
      const el = make('button', className, text);
      el.type = 'button';
      el.addEventListener('click', action);
      return el;
    };
    const out = button('step', '−', zoomOut);
    const level = make('span', 'level', '');
    level.setAttribute('role', 'status');
    const into = button('step', '+', zoomIn);
    const back = button('reset', 'Reset', reset);

    const bar = make('div', 'pill', '');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Reading zoom');
    bar.append(out, level, into, make('span', 'divider', ''), back);
    // Keep focus in the page so its own shortcuts carry on working after a click.
    bar.addEventListener('mousedown', (e) => e.preventDefault());
    shadow.append(style, bar);
    return { host, out, level, into, back };
  }

  function describe(el, name, action) {
    const keys = shortcuts[action] === null ? '' : ` (${label(action, shortcuts[action])})`;
    el.title = name + keys;
    el.setAttribute('aria-label', name + keys);
  }

  function updatePill() {
    if (!pill) return;
    pill.level.textContent = text(zoom);
    pill.out.disabled = zoom === MIN;
    pill.into.disabled = zoom === MAX;
    pill.back.disabled = zoom === DEFAULT;
    describe(pill.out, 'Zoom out', 'out');
    describe(pill.into, 'Zoom in', 'in');
    describe(pill.back, 'Reset zoom', 'reset');
  }

  // Reads any CSS color, including newer forms such as oklch(), by painting it.
  const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const shades = new Map(); // color -> true if dark, false if light, null if see-through

  function shade(color) {
    if (!shades.has(color)) {
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = color;
      pixel.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
      shades.set(color, a < 128 ? null : 0.3 * r + 0.59 * g + 0.11 * b < 128);
    }
    return shades.get(color);
  }

  // Whether the page behind the pill is dark.
  function isDark(el) {
    for (; el; el = el.parentElement) {
      const dark = shade(getComputedStyle(el).backgroundColor);
      if (dark !== null) return dark;
    }
    return getComputedStyle(root).colorScheme === 'dark';
  }

  // How far up the pill must sit to stay clear of the message box.
  function lift(pane, width) {
    const box = site.composer && [...document.querySelectorAll(site.composer)]
      .map((el) => el.getBoundingClientRect())
      .find((r) => r.width > 0 && r.top > pane.top);
    const beside = !box || box.right < pane.right - 20 - width - 8 || box.bottom < pane.bottom - 200;
    return beside ? 16 : pane.bottom - box.top + 12;
  }

  function placePill() {
    if (!document.body) return;
    const [message] = visibleMessages();
    if (!message) {
      if (pill) pill.host.style.display = 'none';
      return;
    }
    if (!pill) {
      pill = createPill();
      updatePill();
    }
    if (!pill.host.isConnected) document.body.append(pill.host);
    markColumn();
    if (zoom === FIT) fitAll();
    const scroller = scrollerOf(message);
    const pane = visibleRect(scroller);
    const roomy = pane.right - pane.left > 220 && pane.bottom - pane.top > 100;
    const style = pill.host.style;
    style.display = roomy ? 'block' : 'none';
    style.right = `${Math.round(root.clientWidth - pane.right + 20)}px`;
    style.bottom = `${Math.round(window.innerHeight - pane.bottom + lift(pane, pill.host.offsetWidth))}px`;
    pill.host.toggleAttribute('data-dark', isDark(scroller === document.scrollingElement ? document.body : scroller));
  }

  // These sites change the page constantly, so checks are throttled.
  let timer = 0;
  const schedule = () => {
    timer ||= setTimeout(() => {
      timer = 0;
      placePill();
    }, 120);
  };

  new MutationObserver(schedule).observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['style', 'class'],
  });
  window.addEventListener('resize', schedule);
  // Images can widen an email when they arrive.
  window.addEventListener('load', schedule, true);
  schedule();

  // The toolbar menu asks which site it was opened on.
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message === 'site') reply({ key: site.key, canFit: !!site.canFit });
  });

  // ---------- saved settings ----------

  chrome.storage.local.get([KEY, SHORTCUTS_KEY]).then((saved) => {
    shortcuts = saved[SHORTCUTS_KEY] ?? {};
    render(allowed(saved[KEY]));
  });
  // Follow changes made in the toolbar menu, settings or another tab.
  chrome.storage.onChanged.addListener((changes) => {
    if (changes[KEY]) {
      const next = allowed(changes[KEY].newValue);
      if (next !== zoom) render(next);
    }
    if (changes[SHORTCUTS_KEY]) {
      shortcuts = changes[SHORTCUTS_KEY].newValue ?? {};
      updatePill();
    }
  });
})();
