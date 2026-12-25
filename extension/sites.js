// The sites Reading Zoom works on, and how to find the reading area on each.
//
// None of them has an official hook for this, so these selectors follow the
// sites' own markup. If zoom stops working on one after a redesign, update it
// here and in content.css.
globalThis.readingZoomSite = (() => {
  'use strict';
  const SITES = {
    'mail.google.com': {
      id: 'gmail',
      key: 'zoom',
      messages: '.a3s',
      canFit: true,
    },
    'claude.ai': {
      id: 'claude',
      key: 'zoom-claude',
      messages: '[data-testid="user-message"], .font-claude-response, .font-claude-message',
      composer: 'fieldset, [data-testid="chat-input"]',
    },
    'chatgpt.com': {
      id: 'chatgpt',
      key: 'zoom-chatgpt',
      // The second one is the older layout, which some accounts may still get.
      messages: '[data-turn-transcript], [data-message-author-role]',
      composer: 'main form',
    },
    'gemini.google.com': {
      id: 'gemini',
      key: 'zoom-gemini',
      messages: 'message-content, user-query-content',
      composer: '.input-area-fieldset, input-area-v2',
    },
  };
  return SITES[location.hostname];
})();
