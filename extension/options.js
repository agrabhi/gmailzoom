(() => {
  'use strict';

  const { ACTIONS, matches, fromEvent, label, problem } = globalThis.readingZoomShortcuts;
  const NAMES = { in: 'Zoom in', out: 'Zoom out', reset: 'Reset zoom' };
  const KEY = 'shortcuts';

  const rows = {};
  const message = document.getElementById('message');
  let saved = {};
  let recording = null;

  function say(text, isError = false) {
    message.textContent = text;
    message.classList.toggle('error', isError);
  }

  function render() {
    for (const action of ACTIONS) {
      const { keys, clear } = rows[action];
      const active = recording === action;
      const text = label(action, saved[action]);
      keys.textContent = active ? 'Press keys…' : text;
      keys.setAttribute('aria-label', active ? `Press keys for ${NAMES[action]}` : `${NAMES[action]}: ${text}. Change`);
      keys.classList.toggle('recording', active);
      keys.classList.toggle('off', !active && saved[action] === null);
      clear.disabled = saved[action] === null;
    }
  }

  function save(next, text) {
    saved = next;
    recording = null;
    render();
    say(text);
    chrome.storage.local.set({ [KEY]: saved });
  }

  function stopRecording() {
    recording = null;
    render();
  }

  for (const action of ACTIONS) {
    const row = document.createElement('div');
    row.className = 'row';
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = NAMES[action];
    const keys = document.createElement('button');
    keys.type = 'button';
    keys.className = 'keys';
    keys.addEventListener('click', () => {
      recording = recording === action ? null : action;
      say('');
      render();
    });
    keys.addEventListener('blur', () => {
      if (recording === action) stopRecording();
    });
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'clear';
    clear.textContent = '×';
    clear.title = 'Turn off this shortcut';
    clear.setAttribute('aria-label', `Turn off the ${NAMES[action]} shortcut`);
    clear.addEventListener('click', () => save({ ...saved, [action]: null }, `${NAMES[action]} shortcut turned off.`));
    row.append(name, keys, clear);
    document.getElementById('rows').append(row);
    rows[action] = { keys, clear };
  }

  document.getElementById('restore').addEventListener('click', () => save({}, 'Defaults restored.'));

  window.addEventListener(
    'keydown',
    (e) => {
      if (!recording) return;
      if (e.key === 'Tab' && !e.ctrlKey && !e.altKey) return; // leave the field
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') return stopRecording();
      if (['Control', 'Alt', 'AltGraph', 'Shift', 'Meta'].includes(e.key) || e.repeat || !e.code) return;

      const why = problem(e);
      if (why) return say(why, true);
      const clash = ACTIONS.find((a) => a !== recording && matches(e, a, saved[a]));
      if (clash) return say(`${NAMES[clash]} already uses that. Try another.`, true);
      save({ ...saved, [recording]: fromEvent(e) }, 'Saved. It works in open Gmail tabs right away.');
    },
    true
  );

  chrome.storage.local.get(KEY).then((stored) => {
    saved = stored[KEY] ?? {};
    render();
  });
})();
