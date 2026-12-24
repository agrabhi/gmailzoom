// Reading Zoom for Gmail
// Makes no network requests and never reads message text. It stores only the
// zoom percentage and any custom shortcuts, in chrome.storage.local.
(() => {
  'use strict';

  // Gmail's message-body element. Keep in step with content.css.
  const MESSAGE_SELECTOR = '.a3s';
  const { DEFAULT, MIN, MAX, FIT, clean, above, below, text } = globalThis.readingZoomLevels;
  const KEY = 'zoom';
  const SHORTCUTS_KEY = 'shortcuts';
  const { ACTIONS, matches, label } = globalThis.readingZoomShortcuts;
  const root = document.documentElement;

  let zoom = DEFAULT;
  let shortcuts = {};
  let pill = null;

  // ---------- finding the open email ----------

  // Gmail keeps previously opened emails in the page but hidden.
  const visibleMessages = () =>
    [...document.querySelectorAll(MESSAGE_SELECTOR)].filter(
      (el) => el.getClientRects().length > 0
    );

  // The scrolling area that holds the email: the full view or the split pane.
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

  // Fit shrinks an email that is wider than the pane until it all shows.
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
    for (const el of document.querySelectorAll(MESSAGE_SELECTOR)) {
      if (fits.delete(el)) el.style.removeProperty('--reading-zoom');
    }
  }

  // The size on screen now, so stepping from Fit starts from what you see.
  function percent() {
    if (zoom !== FIT) return zoom;
    const [message] = visibleMessages();
    return Math.round((fits.get(message)?.scale ?? 1) * 100);
  }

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
        if (scroller.scrollTop > 0 && r.top <= middle && r.bottom >= middle) {
          anchor = { el, middle, ratio: (middle - r.top) / r.height };
        }
      }
    }

    zoom = next;
    clearFit();
    if (zoom === DEFAULT) {
      root.removeAttribute('data-reading-zoom');
      root.style.removeProperty('--reading-zoom');
    } else {
      root.style.setProperty('--reading-zoom', zoom === FIT ? '1' : String(zoom / 100));
      root.setAttribute('data-reading-zoom', '');
      if (zoom === FIT) fitAll();
    }

    if (anchor) {
      const r = anchor.el.getBoundingClientRect();
      scroller.scrollTop += r.top + anchor.ratio * r.height - anchor.middle;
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
    :host { all: initial; position: fixed; z-index: 5; display: none; }
    .pill {
      display: flex; align-items: center; height: 36px; padding: 0 4px;
      border-radius: 18px; background: #fff; color: #444746;
      border: 1px solid #dadce0; box-shadow: 0 1px 3px rgba(60, 64, 67, .3);
      font: 500 13px "Google Sans", Roboto, Arial, sans-serif;
      user-select: none;
    }
    button {
      all: unset; box-sizing: border-box; height: 28px; min-width: 28px;
      border-radius: 14px; text-align: center; line-height: 28px; cursor: pointer;
    }
    button:hover { background: #eceff1; }
    button:focus-visible { outline: 2px solid #0b57d0; }
    button:disabled { color: #b4b7ba; background: none; cursor: default; }
    .step { font-size: 19px; }
    .level { min-width: 44px; text-align: center; font-variant-numeric: tabular-nums; }
    .reset { padding: 0 10px; margin-left: 4px; }
    .divider { width: 1px; height: 18px; margin-left: 4px; background: #dadce0; }
  `;

  function createPill() {
    // Built without innerHTML, which Gmail's Trusted Types policy can block.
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
    bar.setAttribute('aria-label', 'Email zoom');
    bar.append(out, level, into, make('span', 'divider', ''), back);
    // Keep focus in Gmail so its own shortcuts carry on working after a click.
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
    if (zoom === FIT) fitAll();
    const pane = visibleRect(scrollerOf(message));
    const roomy = pane.right - pane.left > 220 && pane.bottom - pane.top > 100;
    const style = pill.host.style;
    style.display = roomy ? 'block' : 'none';
    style.right = `${Math.round(root.clientWidth - pane.right + 20)}px`;
    style.bottom = `${Math.round(window.innerHeight - pane.bottom + 16)}px`;
  }

  // Gmail is a single page that changes constantly, so checks are throttled.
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

  // ---------- saved settings ----------

  chrome.storage.local.get([KEY, SHORTCUTS_KEY]).then((saved) => {
    shortcuts = saved[SHORTCUTS_KEY] ?? {};
    render(clean(saved[KEY]));
  });
  // Follow changes made in the toolbar menu, settings or another Gmail tab.
  chrome.storage.onChanged.addListener((changes) => {
    if (changes[KEY]) {
      const next = clean(changes[KEY].newValue);
      if (next !== zoom) render(next);
    }
    if (changes[SHORTCUTS_KEY]) {
      shortcuts = changes[SHORTCUTS_KEY].newValue ?? {};
      updatePill();
    }
  });
})();
