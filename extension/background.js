// SYSTEM Tracker extension: a thin shell.
// All pages (tracker, quest window, greeting) load from the GitHub Pages site below,
// so pushing to the repo updates them. Only this file and popup.* live in the extension.
const SITE = 'https://zidansyam14.github.io/system/';
const DEF = { lockOn: false, lockSites: [], soundOn: true, voiceOn: true, overlayOn: false, greetOn: true, nagOn: true, nagStart: '16:00', nagEnd: '21:00', nagDays: [0, 1, 2, 3, 4, 5, 6], nagMin: 45, nagMax: 90, nagWarn: true, nagStrict: true };
const MIN = 60000;
const page = name => SITE + name + '?ext=' + chrome.runtime.id;

function ensureAlarm() { chrome.alarms.get('tick', a => { if (!a) chrome.alarms.create('tick', { periodInMinutes: 1 }); }); }
chrome.runtime.onInstalled.addListener(() => { ensureAlarm(); schedule(Date.now()); });
chrome.runtime.onStartup.addListener(async () => {   // Chrome started = login / boot
  ensureAlarm();
  const { cfg } = await state();
  if (cfg.greetOn !== false) setTimeout(openGreet, 4000);
});
ensureAlarm();

async function state() {
  const o = await chrome.storage.local.get(['cfg', 'next', 'warned', 'dndUntil', 'nagWin', 'snoozed', 'nagOv']);
  o.cfg = Object.assign({}, DEF, o.cfg || {});
  return o;
}
const mins = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
function inWindow(cfg, d) {
  if (!cfg.nagDays.includes(d.getDay())) return false;
  const m = d.getHours() * 60 + d.getMinutes(), s = mins(cfg.nagStart), e = mins(cfg.nagEnd);
  return s <= e ? (m >= s && m < e) : (m >= s || m < e);
}
function nextFrom(cfg, from) {
  const lo = Math.max(1, +cfg.nagMin || 45), hi = Math.max(lo, +cfg.nagMax || lo);
  let t = from + (lo + Math.random() * (hi - lo)) * MIN, guard = 0;
  while (!inWindow(cfg, new Date(t)) && guard++ < 3000) t += 5 * MIN;
  if (guard > 0) t += Math.random() * Math.min(lo, 30) * MIN;
  return Math.round(t);
}
async function schedule(from) {
  const { cfg } = await state();
  await chrome.storage.local.set({ next: nextFrom(cfg, from), warned: false });
}

/* ---------- overlay mode: a see-through panel on top of the website you're on ---------- */
function injectOverlay(src, full) {            // runs inside the web page
  const old = document.getElementById('__system_overlay'); if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.id = '__system_overlay';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(3,6,12,.45);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)';
  const f = document.createElement('iframe');
  f.src = src; f.allow = 'autoplay; camera'; f.setAttribute('allowtransparency', 'true');
  f.style.cssText = 'border:0;background:transparent;color-scheme:normal;' + (full ? 'width:100vw;height:100vh' : 'width:min(600px,96vw);height:min(860px,96vh)');
  wrap.appendChild(f);
  (document.body || document.documentElement).appendChild(wrap);
  f.focus();
}
function removeOverlayInPage() { const el = document.getElementById('__system_overlay'); if (el) el.remove(); return true; }
function overlayInPage() { return !!document.getElementById('__system_overlay'); }
// returns the tab id it drew on, or false (then the caller opens a normal window).
// needFocus: only for things that pop up on their own (quests); the greeting button doesn't need it,
// because clicking the extension menu takes focus away from the page for a moment.
async function tryOverlay(name, full, needFocus) {
  const note = r => chrome.storage.local.set({ lastOverlay: { t: Date.now(), r } });
  try {
    const win = await chrome.windows.getLastFocused({ windowTypes: ['normal'] });
    if (!win) { note('no Chrome window open'); return false; }
    if (needFocus && !win.focused) { note('you were in another app'); return false; }
    const [tab] = await chrome.tabs.query({ active: true, windowId: win.id });
    if (!tab || !/^https?:/.test(tab.url || '')) { note('current tab is not a normal website'); return false; }
    const src = chrome.runtime.getURL('overlay.html') + '#' + encodeURIComponent(page(name) + '&overlay=1');
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: injectOverlay, args: [src, !!full] });
    note('shown on ' + (new URL(tab.url).hostname));
    return tab.id;
  } catch (e) { note('blocked: ' + ((e && e.message) || e)); return false; }
}
async function removeOverlay(tabId) {
  try { await chrome.scripting.executeScript({ target: { tabId }, func: removeOverlayInPage }); } catch (e) {}
}

/* ---------- quest window ---------- */
async function openNag() {
  const o = await state();
  if (o.nagWin) { try { await chrome.windows.get(o.nagWin); return; } catch (e) {} }
  if (o.cfg.overlayOn && !o.cfg.nagStrict) {                         // strict mode always uses the fullscreen window
    const tabId = await tryOverlay('nag.html', true, true);
    if (tabId) { await chrome.storage.local.set({ nagOv: { tabId, t: Date.now() } }); playSound('alarm'); speak(['nag_arrived'], 2600); return; }
  }
  const w = await chrome.windows.create({ url: page('nag.html'), type: 'popup', focused: true, state: 'fullscreen' });
  await chrome.storage.local.set({ nagWin: w.id });
  startEnforce();
  playSound('alarm');
  speak(['nag_arrived'], 2600);
}
// keep it fullscreen always, and (strict mode) in front, checking 4x per second
let enfT = null;
function startEnforce() { clearInterval(enfT); enfT = setInterval(enforce, 250); enforce(); }
async function enforce() {
  const o = await state();
  if (!o.nagWin) { clearInterval(enfT); enfT = null; return; }
  let w;
  try { w = await chrome.windows.get(o.nagWin); } catch (e) { clearInterval(enfT); enfT = null; return; }
  const upd = {};
  if (w.state !== 'fullscreen') upd.state = 'fullscreen';
  if (o.cfg.nagStrict && !w.focused) { upd.focused = true; upd.drawAttention = true; }
  if (Object.keys(upd).length) { try { await chrome.windows.update(o.nagWin, upd); } catch (e) {} }
}
chrome.windows.onFocusChanged.addListener(async id => {
  const o = await state();
  if (o.nagWin && o.cfg.nagStrict && id !== o.nagWin) enforce();
});
chrome.windows.onRemoved.addListener(async id => {   // closed with X: strict brings it back in 2 min
  const { greetWin } = await chrome.storage.local.get('greetWin');
  if (id === greetWin) { await chrome.storage.local.set({ greetWin: null }); stopVoice(); return; }
  const o = await state();
  if (id !== o.nagWin) return;
  await chrome.storage.local.set({ nagWin: null });
  if (o.cfg.nagStrict) await chrome.storage.local.set({ next: Date.now() + 2 * MIN, warned: true });
  else await schedule(Date.now());
});

async function openGreet() {
  const { cfg } = await state();
  if (cfg.overlayOn && await tryOverlay('greet.html', false, false)) return;
  const w = await chrome.windows.create({ url: page('greet.html'), type: 'popup', width: 560, height: 800, focused: true });
  await chrome.storage.local.set({ greetWin: w.id });
}

/* ---------- every minute ---------- */
async function tick() {
  const o = await state(), now = Date.now();
  if (o.nagWin) { try { await chrome.windows.get(o.nagWin); if (!enfT) startEnforce(); return; } catch (e) { await chrome.storage.local.set({ nagWin: null }); } }
  if (o.nagOv) {
    let showing = false;
    try { const [r] = await chrome.scripting.executeScript({ target: { tabId: o.nagOv.tabId }, func: overlayInPage }); showing = !!(r && r.result); } catch (e) {}
    if (showing && now - o.nagOv.t < 30 * MIN) return;
    await chrome.storage.local.set({ nagOv: null });
    if (showing) await removeOverlay(o.nagOv.tabId);
    return schedule(now);
  }
  if (!o.cfg.nagOn) return;
  if (!o.next) return schedule(now);
  if (o.dndUntil && now < o.dndUntil) { if (o.next < o.dndUntil) await chrome.storage.local.set({ next: nextFrom(o.cfg, o.dndUntil), warned: false }); return; }
  if (now >= o.next) {
    if (!inWindow(o.cfg, new Date(now))) return schedule(now);
    return openNag();
  }
  if (o.cfg.nagWarn && !o.warned && o.next - now <= 90000) {
    await chrome.storage.local.set({ warned: true });
    chrome.notifications.create('warn', {
      type: 'basic', iconUrl: 'icon128.png', priority: 2,
      title: 'Surprise quest in about 1 minute',
      message: 'Get ready. Bad timing? Postpone it.',
      buttons: [{ title: 'Postpone 30 min' }, { title: 'Do Not Disturb 2 h' }]
    });
  }
}
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'tick') tick(); });
chrome.notifications.onButtonClicked.addListener(async (id, btn) => {
  const now = Date.now();
  if (btn === 0) await chrome.storage.local.set({ next: now + 30 * MIN, warned: false });
  else await chrome.storage.local.set({ dndUntil: now + 120 * MIN });
  chrome.notifications.clear(id);
});
chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== 'local') return;
  if (ch.cfg && JSON.stringify(ch.cfg.oldValue) !== JSON.stringify(ch.cfg.newValue)) { schedule(Date.now()); applyLock(); }
  if (ch.lockActive) applyLock();
});

/* ---------- Lock the Fun: block chosen sites while a penalty quest is not cleared ---------- */
const SITE_HOST = new URL(SITE).hostname;
const normHost = v => String(v || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[\/?#].*$/, '').replace(/^www\./, '');
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const matches = (u, sites) => { const h = hostOf(u); return !!h && sites.some(s => h === s || h.endsWith('.' + s)); };
async function lockedSites() {
  const o = await chrome.storage.local.get(['cfg', 'lockActive']), cfg = Object.assign({}, DEF, o.cfg || {});
  if (!cfg.lockOn || !o.lockActive) return [];
  return (cfg.lockSites || []).map(normHost).filter(s => s && !SITE_HOST.endsWith(s));   // never lock the tracker itself
}
function toLockPage(tabId, url) {
  chrome.tabs.update(tabId, { url: page('locked.html') + '&site=' + encodeURIComponent(hostOf(url)) }).catch(() => {});
}
// several events can ask for an update at once; run them one after another so rule #1 is never added twice
let lockQueue = Promise.resolve();
function applyLock() { lockQueue = lockQueue.then(applyLockNow, applyLockNow); return lockQueue; }
async function applyLockNow() {
  try {
    const sites = await lockedSites();
    const old = await chrome.declarativeNetRequest.getDynamicRules();
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [...new Set([1, ...old.map(r => r.id)])],
      addRules: sites.length ? [{ id: 1, priority: 1, action: { type: 'block' }, condition: { requestDomains: sites, resourceTypes: ['main_frame'] } }] : []
    });
    if (sites.length) (await chrome.tabs.query({})).forEach(t => { if (t.url && matches(t.url, sites)) toLockPage(t.id, t.url); });
  } catch (e) { console.warn('Lock update failed:', e && e.message); }
}
function shareId(id) {                       // runs in a tracker page
  const u = new URL(location.href), q = u.searchParams.get('ext');
  if (q && q !== id) { u.searchParams.set('ext', id); location.replace(u.href); return; }
  if (localStorage.getItem('progress-tracker-ext') !== id) { localStorage.setItem('progress-tracker-ext', id); location.reload(); }
}
// a blocked page shows Chrome's error screen first; swap it for the System lock page
chrome.tabs.onUpdated.addListener(async (id, info, tab) => {
  const u = info.url || (info.status === 'loading' ? tab.url : '');
  if (info.status === 'complete' && (tab.url || '').startsWith(SITE)) {
    chrome.scripting.executeScript({ target: { tabId: id }, func: shareId, args: [chrome.runtime.id] }).catch(() => {});
  }
  if (!u || u.startsWith(SITE)) return;
  const sites = await lockedSites();
  if (sites.length && matches(u, sites)) toLockPage(id, u);
});

/* ---------- sound: an offscreen page plays the alarm (pages can't autoplay sound) ---------- */
let offscreenReady = null;
async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  offscreenReady = offscreenReady || chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Play quest alarms and the System voice' }).finally(() => { offscreenReady = null; });
  await offscreenReady;
}
async function playSound(name) {
  const { cfg } = await state();
  if (cfg.soundOn === false) return;
  try { await ensureOffscreen(); chrome.runtime.sendMessage({ target: 'offscreen', sound: name }).catch(() => {}); } catch (e) {}
}
let speakT = null;
async function stopVoice() {
  clearTimeout(speakT); speakT = null;
  try { if (await chrome.offscreen.hasDocument()) chrome.runtime.sendMessage({ target: 'offscreen', stop: true }).catch(() => {}); } catch (e) {}
}
async function speak(parts, delay) {
  const { cfg } = await state();
  if (cfg.voiceOn === false || !Array.isArray(parts) || !parts.length) return;
  const clean = parts.filter(p => /^[a-z0-9_]{2,30}$/.test(p)).slice(0, 30);   // clip names only
  try {
    await ensureOffscreen();
    clearTimeout(speakT);
    speakT = setTimeout(() => { speakT = null; chrome.runtime.sendMessage({ target: 'offscreen', speak: clean, base: SITE + 'vo/' }).catch(() => {}); }, Math.min(+delay || 0, 5000));
  } catch (e) {}
}

/* ---------- messages: from popup (internal) and from the site (external) ---------- */
async function handle(msg, sender) {
  const now = Date.now(), inFrame = !!(sender && sender.frameId), tabId = sender && sender.tab ? sender.tab.id : null;
  // a page inside an overlay must never close your browser window, only the overlay
  const winId = sender && sender.tab && !inFrame && !(msg && msg.overlay) ? sender.tab.windowId : null;
  const closeHere = async () => { if (winId !== null) chrome.windows.remove(winId).catch(() => {}); else if (tabId !== null) await removeOverlay(tabId); };
  switch (msg && msg.type) {
    case 'cfg': {
      const { cfg } = await chrome.storage.local.get('cfg');
      if (JSON.stringify(cfg) !== JSON.stringify(msg.cfg)) await chrome.storage.local.set({ cfg: msg.cfg });
      break;
    }
    case 'nagDone':
      await chrome.storage.local.set({ nagWin: null, nagOv: null, snoozed: false }); await schedule(now);
      await closeHere();
      break;
    case 'snooze':
      await chrome.storage.local.set({ nagWin: null, nagOv: null, snoozed: true, next: now + 10 * MIN, warned: true });
      await closeHere();
      break;
    case 'closeOverlay': stopVoice(); if (tabId !== null) await removeOverlay(tabId); break;
    case 'stopVoice': await stopVoice(); break;
    // overlays can't read the site's own storage (Chrome keeps it separate inside other websites),
    // so the tracker leaves a copy here, and changes made in an overlay wait here until the tracker takes them back
    case 'snap': if (msg.S && msg.S.days) await chrome.storage.local.set({ snap: msg.S }); break;
    case 'getSnap': return { snap: (await chrome.storage.local.get('snap')).snap || null };
    case 'overlayDay': {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(msg.key) || !msg.day) break;
      const o = await chrome.storage.local.get(['snap', 'pend']), pend = o.pend || {};
      pend[msg.key] = msg.day;
      if (o.snap && o.snap.days) o.snap.days[msg.key] = msg.day;
      await chrome.storage.local.set({ pend, snap: o.snap || null });
      break;
    }
    case 'takePending': { const { pend } = await chrome.storage.local.get('pend'); await chrome.storage.local.set({ pend: {} }); return { pend: pend || null }; }
    case 'lockState': await chrome.storage.local.set({ lockActive: !!msg.active }); break;
    case 'closeMe': stopVoice(); await closeHere(); break;
    case 'dnd': await chrome.storage.local.set({ dndUntil: msg.until || 0 }); if (!msg.until) await schedule(now); break;
    case 'nagNow': await openNag(); break;
    case 'speak': await speak(msg.parts, msg.delay); break;
    case 'greet': await openGreet(); break;
    case 'openTracker': await chrome.tabs.create({ url: page('index.html') }); break;
  }
  const o = await state();
  const { lastOverlay } = await chrome.storage.local.get('lastOverlay');
  return { cfg: o.cfg, next: o.next, dndUntil: o.dndUntil, snoozed: !!o.snoozed, lastOverlay, version: chrome.runtime.getManifest().version };
}
chrome.runtime.onMessage.addListener((m, s, reply) => { if (m && m.target === 'offscreen') return; handle(m, s).then(reply); return true; });
chrome.runtime.onMessageExternal.addListener((m, s, reply) => { handle(m, s).then(reply); return true; });
