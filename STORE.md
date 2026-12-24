# Publishing Reading Zoom for Gmail™ to the Chrome Web Store

## One-time setup

1. **Developer account.** Open https://chrome.google.com/webstore/devconsole, accept the agreement and pay the one-time registration fee. 2-Step Verification must be on for the Google account.
2. **Publisher name.** On the **Account** page, set the publisher name to **Tambark Creek Solutions**, the same as Quadrant in the Microsoft Store.
3. **Contact email.** Add one and verify it. It is shown publicly on the listing.
4. **Trader status.** Declare trader or non-trader.

## Each release

1. Raise `version` in `extension/manifest.json`.
2. Zip the contents of `extension` so that `manifest.json` is at the top level of the zip.
3. In the dashboard, choose **New item** the first time, or open the item and upload a new package.
4. Fill in the sections below (mostly the first time only), then choose **Submit for review**.

# Submission answers

## Store listing

**Title and summary:** filled in automatically from the uploaded zip.

**Category:** Accessibility

**Language:** English

**Description:**

> Make the email you are reading bigger or smaller without changing the rest of Gmail.
>
> Chrome's own zoom enlarges everything, so the inbox list and sidebar take up more of the screen. Reading Zoom changes only the open email, much as Google Docs zooms only the document.
>
> HOW TO USE IT
> • Zoom in: Ctrl+Alt+Plus (Mac: Cmd+Option+Plus)
> • Zoom out: Ctrl+Alt+Minus (Mac: Cmd+Option+Minus)
> • Reset: Ctrl+0 (Mac: Cmd+0)
> • Or use the control at the bottom right of the open email
> • Or click the extension's button in Chrome's toolbar and type or pick a zoom level
> • Set your own shortcuts: right-click that button and choose Options
>
> GOOD TO KNOW
> • Zooms from 50% to 300%
> • Fit shrinks emails that are too wide for the screen
> • Remembers your zoom level and applies it to every email
> • Keeps your place in the email when you zoom
> • When the email is at 100%, Ctrl+0 resets Chrome's page zoom as usual
>
> PRIVATE BY DESIGN
> • Collects no data and makes no network requests
> • Does not read the text of your emails
> • Saves only your zoom percentage and shortcuts, on your device
>
> Gmail is a trademark of Google LLC. This extension is not affiliated with or endorsed by Google.

**Images:**

- Store icon: `extension/icons/icon128.png`
- Small promo tile (optional): `store/small-promo-tile-440x280.png`
- Screenshot, 1280x800: take this in Gmail with the extension running (see below)

**Support URL:** https://github.com/agrabhi/gmailzoom/issues

## Distribution

Free, all regions. Start with **Unlisted**, then change to **Public** after a few people have used it.

## Privacy practices

**Single purpose:**

> Lets the user change the zoom level of the email they are reading in Gmail, without zooming the rest of the page.

**Justification for `storage`:**

> Saves the user's chosen zoom percentage and custom keyboard shortcuts on their device, so they still apply the next time they open Gmail. Nothing else is stored.

**Justification for host access (`https://mail.google.com/*`):**

> The extension works only in Gmail. It needs to run there to find the open email's display area, change its zoom level, show the zoom control and respond to the zoom shortcuts. It does not read or transmit email content.

**Remote code:** No, I am not using remote code.

**Data usage:** leave every data type unticked, then tick the three certifications after reading them.

**Privacy policy URL:** https://github.com/agrabhi/gmailzoom/blob/main/PRIVACY.md

## Test instructions for reviewers

> No account or setup is needed beyond any Gmail account. Open an email, then press Ctrl+Alt+Plus or use the control at the bottom right of the email. Only the email body changes size. Press Ctrl+0 to reset.

## Taking the screenshot

1. Send yourself a made-up email, so that no private mail is shown. Check that other people's names in the inbox list are out of view too.
2. Open it, zoom to about 150%, and make sure the control is visible.
3. Capture the page at exactly 1280x800: open DevTools, turn on the device toolbar, set the size to 1280x800 with a pixel ratio of 1, then choose **Capture screenshot** from its menu.
