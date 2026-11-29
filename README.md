# SYSTEM tracker

Website (GitHub Pages): https://zidansyam14.github.io/system/

- Root files (`index.html`, `app.js`, `style.css`, `nag.html`, `nag.js`, `greet.html`, `greet.js`, `sw.js`): the whole app. `sw.js` keeps an offline copy, so it works without internet after the first visit.
- `extension/`: a small Chrome/Edge extension that schedules surprise quests, shows the login greeting and handles Do Not Disturb. It loads every page from the website above.

## Updating
Push changes to this repo. The website **and** the extension's pages update automatically (GitHub Pages can take ~1–10 min).
Only changes inside `extension/` need a manual reload: `chrome://extensions` → ↻ on SYSTEM Tracker.

## Install the extension (once per computer)
1. Download this repo (Code → Download ZIP), unzip, move the `extension` folder somewhere permanent.
2. `chrome://extensions` (or `edge://extensions`) → Developer mode → Load unpacked → pick `extension`.
3. Pin it. Button: Do Not Disturb, Start a quest now, Show login greeting, Open tracker.

The extension only works with the site at `zidansyam14.github.io/system/`. If the repo or username changes, edit `SITE` in `extension/background.js` and `externally_connectable` in `extension/manifest.json`.

## Sync between devices
Private repo `givemehell` + fine-grained token (only that repo, Contents: read and write).
System tab → GitHub Sync → username, repo, token → Save & sync. Once per browser.

## AI Appraisal
Free Gemini key from aistudio.google.com → System tab → AI Appraisal.

## Login greeting on Windows
Shows when Chrome starts. To start Chrome at login: Win+R → `shell:startup` → New → Shortcut → path to chrome.exe.
