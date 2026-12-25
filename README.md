# Reading Zoom for Email and AI Chat

A Chrome extension that zooms only what you are reading, the way Google Docs zooms only the document. The inbox, sidebar, toolbars and message box keep their size.

Works on:

- **Gmail:** the open email
- **Claude, ChatGPT and Gemini:** the messages in the open chat

## Controls

| Action | Windows, Linux, ChromeOS | Mac |
| --- | --- | --- |
| Zoom in | Ctrl+Alt+Plus | Cmd+Option+Plus |
| Zoom out | Ctrl+Alt+Minus | Cmd+Option+Minus |
| Reset | Ctrl+0 or Ctrl+Alt+0 | Cmd+0 or Cmd+Option+0 |

A pill at the bottom right of the open email or chat has the same controls.

The extension's button in Chrome's toolbar opens a zoom box like the one in Google Docs. Type any percentage from 50 to 300, or pick one from the list. It changes only the site you are on, and is grayed out on any other site. In Gmail, **Fit** shrinks an email that is too wide for the pane until all of it shows.

To change or turn off a shortcut, open `chrome://extensions`, choose **Details** on Reading Zoom, then **Extension options**. Right-clicking the toolbar button and choosing **Options** opens the same page.

- Levels run from 50% to 300%. Each site remembers its own level, which applies to every email or chat there.
- When the zoom is already at 100%, Ctrl+0 goes to Chrome and resets the page zoom as usual.

## Install

1. Unzip the folder and keep it somewhere permanent.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Select **Load unpacked** and choose the `extension` folder.
4. Reload any Gmail, Claude, ChatGPT or Gemini tab that was already open.

## Privacy

- It collects nothing and makes no network requests.
- It does not read message text. It only finds and measures the message area.
- It stores only each site's zoom percentage and any custom shortcuts, with `chrome.storage.local`, which stays on the device.
- It runs only on `mail.google.com`, `claude.ai`, `chatgpt.com` and `gemini.google.com`. Its one permission is `storage`.

The full policy is in [PRIVACY.md](PRIVACY.md).

## If a site changes

None of these sites has an official hook for the message area, so the extension relies on their markup. If zoom stops working on one after a redesign, update its selectors in `extension/sites.js` and `extension/content.css`.

## Chrome Web Store

Published by Tambark Creek Solutions. See [STORE.md](STORE.md) for the release steps and listing text.

## License

MIT. See [LICENSE](LICENSE).

Gmail and Gemini are trademarks of Google LLC, Claude is a trademark of Anthropic, and ChatGPT is a trademark of OpenAI. This project is not affiliated with or endorsed by any of them.
