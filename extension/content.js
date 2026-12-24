// Reading Zoom for Gmail
// Makes no network requests and never reads message text. The only thing it
// stores is the zoom percentage, in chrome.storage.local on this device.
(() => {
  'use strict';

  // Gmail's message-body element. Keep in step with content.css.
  const MESSAGE_SELECTOR = '.a3s';
  const LEVELS = [50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300];
  const DEFAULT = 100;
  const KEY = 'zoom';
  const IS_MAC = navigator.platform.startsWith('Mac');
  const root = document.documentElement;

  let zoom = DEFAULT;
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

  const clean = (value) => (LEVELS.includes(value) ? value : DEFAULT);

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
    if (zoom === DEFAULT) {
      root.removeAttribute('data-reading-zoom');
      root.style.removeProperty('--reading-zoom');
    } else {
      root.style.setProperty('--reading-zoom', String(zoom / 100));
      root.setAttribute('data-reading-zoom', '');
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

  const zoomIn = () => setZoom(LEVELS.find((level) => level > zoom) ?? zoom);
  const zoomOut = () => setZoom(LEVELS.findLast((level) => level < zoom) ?? zoom);
  const reset = () => setZoom(DEFAULT);

  // ---------- keyboard ----------

  function actionFor(e) {
    if (e.shiftKey && e.key !== '+') return null;
    const command = e.ctrlKey || (IS_MAC && e.metaKey);
    if (!command) return null;
    // On many keyboards AltGr reports as Ctrl+Alt and types characters.
    if (!IS_MAC && e.getModifierState('AltGraph')) return null;

    const is = (keys, codes) => keys.includes(e.key) || codes.includes(e.code);
    if (is(['0'], ['Digit0', 'Numpad0'])) {
      // Already at 100%: leave Ctrl+0 to Chrome's own page zoom.
      if (!e.altKey && zoom === DEFAULT) return null;
      return reset;
    }
    if (!e.altKey) return null;
    if (is(['+', '='], ['Equal', 'NumpadAdd'])) return zoomIn;
    if (is(['-'], ['Minus', 'NumpadSubtract'])) return zoomOut;
    return null;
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
    const button = (className, text, label, action) => {
      const el = make('button', className, text);
      el.type = 'button';
      el.title = label;
      el.setAttribute('aria-label', label);
      el.addEventListener('click', action);
      return el;
    };
    const mod = IS_MAC ? '⌘⌥' : 'Ctrl+Alt+';
    const out = button('step', '−', `Zoom out (${mod}−)`, zoomOut);
    const level = make('span', 'level', '');
    level.setAttribute('role', 'status');
    const into = button('step', '+', `Zoom in (${mod}+)`, zoomIn);
    const back = button('reset', 'Reset', `Reset zoom (${IS_MAC ? '⌘0' : 'Ctrl+0'})`, reset);

    const bar = make('div', 'pill', '');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Email zoom');
    bar.append(out, level, into, make('span', 'divider', ''), back);
    // Keep focus in Gmail so its own shortcuts carry on working after a click.
    bar.addEventListener('mousedown', (e) => e.preventDefault());
    shadow.append(style, bar);
    return { host, out, level, into, back };
  }

  function updatePill() {
    if (!pill) return;
    pill.level.textContent = `${zoom}%`;
    pill.out.disabled = zoom === LEVELS[0];
    pill.into.disabled = zoom === LEVELS.at(-1);
    pill.back.disabled = zoom === DEFAULT;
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
    const pane = visibleRect(scrollerOf(message));
    const fits = pane.right - pane.left > 220 && pane.bottom - pane.top > 100;
    const style = pill.host.style;
    style.display = fits ? 'block' : 'none';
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
  schedule();

  // ---------- saved level ----------

  chrome.storage.local.get(KEY).then((saved) => render(clean(saved[KEY])));
  // Keep other open Gmail tabs in step.
  chrome.storage.onChanged.addListener((changes) => {
    if (changes[KEY]) {
      const next = clean(changes[KEY].newValue);
      if (next !== zoom) render(next);
    }
  });
})();
