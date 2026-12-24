# Reading Zoom for Gmail™

A Chrome extension that zooms only the email you are reading, the way Google Docs zooms only the document. The inbox, sidebar and toolbars keep their size.

## Controls

| Action | Windows, Linux, ChromeOS | Mac |
| --- | --- | --- |
| Zoom in | Ctrl+Alt+Plus | Cmd+Option+Plus |
| Zoom out | Ctrl+Alt+Minus | Cmd+Option+Minus |
| Reset | Ctrl+0 or Ctrl+Alt+0 | Cmd+0 or Cmd+Option+0 |

A pill at the bottom right of the open email has the same controls.

- Levels run from 50% to 300%. The level is remembered and applies to every email.
- When the email is already at 100%, Ctrl+0 goes to Chrome and resets the page zoom as usual.

## Install

1. Unzip the folder and keep it somewhere permanent.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Select **Load unpacked** and choose the `extension` folder.
4. Reload any Gmail tab that was already open.

## Privacy

- It collects nothing and makes no network requests.
- It does not read message text. It only finds and measures the message area.
- It stores one number, the zoom percentage, with `chrome.storage.local`, which stays on the device.
- It runs only on `mail.google.com`. Its one permission is `storage`.

The full policy is in [PRIVACY.md](PRIVACY.md).

## If Gmail changes

Gmail has no official hook for the message area, so the extension relies on Gmail's class name for it, `.a3s`. If zoom stops working after a Gmail update, change that name in `extension/content.css` and in `MESSAGE_SELECTOR` in `extension/content.js`.

## Releasing an update

1. Raise `version` in `extension/manifest.json`.
2. Zip the contents of `extension` so that `manifest.json` is at the top level of the zip.
3. Upload it in the Chrome Web Store developer dashboard. The listing text is in `store/STORE_LISTING.md`.

Gmail is a trademark of Google LLC. This project is not affiliated with or endorsed by Google.
