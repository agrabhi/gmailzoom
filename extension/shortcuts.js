// Shortcut matching, shared by the Gmail page (content.js) and the settings
// panel (options.js).
//
// A saved shortcut is one of:
//   undefined  use the built-in default
//   null       turned off
//   object     { ctrl, alt, shift, meta, code, name } recorded by the user
globalThis.readingZoomShortcuts = (() => {
  'use strict';

  const IS_MAC = navigator.platform.startsWith('Mac');
  const ACTIONS = ['in', 'out', 'reset'];
  const DEFAULT_LABELS = IS_MAC
    ? { in: '⌥⌘+', out: '⌥⌘−', reset: '⌘0' }
    : { in: 'Ctrl+Alt++', out: 'Ctrl+Alt+−', reset: 'Ctrl+0' };

  // On many keyboards AltGr reports as Ctrl+Alt and types characters.
  const isAltGr = (e) => !IS_MAC && e.getModifierState('AltGraph');

  function matchesDefault(e, action) {
    if (e.shiftKey && e.key !== '+') return false;
    if (!(e.ctrlKey || (IS_MAC && e.metaKey))) return false;
    const is = (keys, codes) => keys.includes(e.key) || codes.includes(e.code);
    if (action === 'reset') return is(['0'], ['Digit0', 'Numpad0']);
    if (!e.altKey) return false;
    if (action === 'in') return is(['+', '='], ['Equal', 'NumpadAdd']);
    return is(['-'], ['Minus', 'NumpadSubtract']);
  }

  function matches(e, action, saved) {
    if (saved === null || isAltGr(e)) return false;
    if (saved === undefined) return matchesDefault(e, action);
    return (
      e.code === saved.code &&
      e.ctrlKey === saved.ctrl &&
      e.altKey === saved.alt &&
      e.shiftKey === saved.shift &&
      e.metaKey === saved.meta
    );
  }

  const NAMES = {
    Equal: '=', Minus: '−', NumpadAdd: 'Num +', NumpadSubtract: 'Num −',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
    BracketLeft: '[', BracketRight: ']', Comma: ',', Period: '.', Slash: '/',
    Backslash: '\\', Semicolon: ';', Quote: "'", Backquote: '`',
  };

  function keyName(e) {
    if (/^Digit\d$/.test(e.code)) return e.code.slice(5);
    if (/^Numpad\d$/.test(e.code)) return `Num ${e.code.slice(6)}`;
    // Prefer the printed key, so non-US keyboards show the right letter.
    // Option on a Mac and Shift both change the character, so skip it there.
    if (e.key.length === 1 && e.key !== ' ' && !e.shiftKey && !(IS_MAC && e.altKey)) {
      return e.key === '-' ? '−' : e.key.toUpperCase();
    }
    return NAMES[e.code] ?? e.code.replace(/^Key/, '');
  }

  const fromEvent = (e) => ({
    ctrl: e.ctrlKey,
    alt: e.altKey,
    shift: e.shiftKey,
    meta: e.metaKey,
    code: e.code,
    name: keyName(e),
  });

  function label(action, saved) {
    if (saved === null) return 'Off';
    if (saved === undefined) return DEFAULT_LABELS[action];
    const parts = IS_MAC
      ? [saved.ctrl && '⌃', saved.alt && '⌥', saved.shift && '⇧', saved.meta && '⌘']
      : [saved.ctrl && 'Ctrl', saved.alt && 'Alt', saved.shift && 'Shift', saved.meta && 'Win'];
    return [...parts, saved.name].filter(Boolean).join(IS_MAC ? '' : '+');
  }

  // Returns why a key press can't be used as a shortcut, or '' if it can.
  function problem(e) {
    if (isAltGr(e)) return 'That combination types a character on your keyboard. Try another.';
    const main = IS_MAC ? e.metaKey : e.ctrlKey;
    if (!e.ctrlKey && !e.altKey && !e.metaKey && !/^F\d+$/.test(e.code)) {
      return IS_MAC ? 'Include ⌘, ⌥ or ⌃.' : 'Include Ctrl or Alt.';
    }
    if (main && !e.altKey && /^(Key[ACVXYZBIUK]|Enter|NumpadEnter)$/.test(e.code)) {
      return 'Gmail needs that one for writing email. Try another.';
    }
    return '';
  }

  return { ACTIONS, matches, fromEvent, label, problem };
})();
