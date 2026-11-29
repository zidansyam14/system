# SYSTEM tracker (v3)

Website (GitHub Pages): https://zidansyam14.github.io/system/

## Files
- Website (root): `index.html`, `app.js`, `style.css`, `nag.html` + `nag.js` (surprise quest), `greet.html` + `greet.js` (login greeting), `locked.html` + `locked.js` (Lock the Fun page), `cam.js` (optional webcam counter), `sw.js` (offline copy), `manifest.webmanifest` + `icon-*.png` (install on phone).
- `extension/`: small Chrome/Edge extension. Schedules surprise quests, shows the greeting, Do Not Disturb, plays the alarm sound and blocks sites for Lock the Fun. Loads every page from the website.

## Updating
Push to this repo. The website and the extension's pages update by themselves (GitHub Pages: ~1–10 min).
Only changes inside `extension/` need `chrome://extensions` → ↻ reload.

## Install the extension (once per computer)
1. Download this repo (Code → Download ZIP), unzip, move `extension` somewhere permanent.
2. `chrome://extensions` (or `edge://extensions`) → Developer mode → Load unpacked → pick `extension`.
3. Pin it, then click it → Open tracker once while online.

## Install on your phone
Open the website in Chrome on your phone → ⋮ menu → Add to Home screen / Install app.

## Game rules
- Daily quest: all goals done = perfect day (+30 XP bonus).
- Miss some or all of it: tomorrow brings a Penalty Quest (Light / Medium / Heavy by how much you missed) and the FATIGUED status (XP earned that day is halved until you clear it). Ignored penalties carry over at the same size.
- Lock the Fun: while a penalty is not cleared, chosen websites are blocked in Chrome/Edge (not installed apps).
- Streak shield: 1 per 7 perfect days (hold up to 3). Saves your streak once when you miss a day.
- Weekly Boss: a new challenge every Monday. Beat it for +300 XP and a Slayer title.
- Titles: unlock from your history, equip one in Status.
- Job class at level 10: Juggernaut (STR), Phantom (AGI) or Sentinel (END). Its exercises show up 3× more in surprise quests and its stat grows 1.5× faster.

## Optional features (System tab → Optional Features)
- Sound effects (on by default)
- Camera rep counter (off by default): counts push-ups, squats and sit-ups in surprise quests with your webcam. Side view works best.
- Photo Appraisal (off by default): send a meal photo to your AI provider.

## System voice
Recorded clips in `vo/` (Gemini TTS, voice "Charon"), stitched at runtime by `vo.js`, which also adds the soft AI effect. Toggle and test in System → Optional Features → System voice.

## Sync
Private repo `givemehell` + fine-grained token (only that repo, Contents: read and write).
System tab → GitHub Sync. Once per browser.

## Login greeting on Windows
Shows when Chrome starts. To start Chrome at login: Win+R → `shell:startup` → New → Shortcut → path to chrome.exe.
