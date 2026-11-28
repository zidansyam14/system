# SYSTEM tracker

- `index.html`, `app.js`, `style.css`: the website (GitHub Pages).
- `extension/`: Chrome extension with surprise workout alarms (ChromeOS, Windows, Linux; Chrome or Edge).

## Website
Upload everything in this folder to a public repo, then Settings → Pages → Branch `main` / root.

## Extension
1. Download the repo (Code → Download ZIP) and unzip it.
2. Open `chrome://extensions` (Edge: `edge://extensions`) and turn on Developer mode.
3. Load unpacked → pick the `extension` folder.
4. Pin the extension. Its button has Do Not Disturb and "Start a quest now".

Alarms only fire while Chrome is running.

## Sync
1. Create a **private** repo, e.g. `tracker-data`.
2. GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
   Repository access: only `tracker-data`. Permissions: Contents → Read and write.
3. In the tracker: System tab → GitHub Sync → username, repo name, token → Save & sync.
   Do this once on each device. The website and the extension each count as one.

Never commit the token to any repo.

## AI Appraisal (meal → sodium, potassium, added sugar)
1. Get a free Gemini key at aistudio.google.com → Get API key (or use a paid Anthropic key).
2. System tab → AI Appraisal → pick provider, paste key, Save. Leave Model empty to auto-pick.
3. Nutrition tab → type the meal (e.g. "nasi goreng + es teh manis") → Appraise → check numbers → Add to log.

The key stays in that browser only. Results are estimates.

## Login greeting
Opens when Chrome starts (ChromeOS: every login/boot). Toggle in System → Workout Alarms → Login greeting.
Test it anytime: extension icon → Show login greeting.
