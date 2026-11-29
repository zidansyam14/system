// SYSTEM Tracker extension: a thin shell.
// All pages (tracker, quest window, greeting) load from the GitHub Pages site below,
// so pushing to the repo updates them. Only this file and popup.* live in the extension.
const SITE = 'https://zidansyam14.github.io/system/';
const DEF = { greetOn: true, nagOn: true, nagStart: '16:00', nagEnd: '21:00', nagDays: [0, 1, 2, 3, 4, 5, 6], nagMin: 45, nagMax: 90, nagWarn: true, nagStrict: true };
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
  const o = await chrome.storage.local.get(['cfg', 'next', 'warned', 'dndUntil', 'nagWin', 'snoozed']);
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

/* ---------- quest window ---------- */
async function openNag() {
  const o = await state();
  if (o.nagWin) { try { await chrome.windows.get(o.nagWin); return; } catch (e) {} }
  const w = await chrome.windows.create({ url: page('nag.html'), type: 'popup', focused: true, state: 'fullscreen' });
  await chrome.storage.local.set({ nagWin: w.id });
  startEnforce();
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
  const o = await state();
  if (id !== o.nagWin) return;
  await chrome.storage.local.set({ nagWin: null });
  if (o.cfg.nagStrict) await chrome.storage.local.set({ next: Date.now() + 2 * MIN, warned: true });
  else await schedule(Date.now());
});

async function openGreet() {
  await chrome.windows.create({ url: page('greet.html'), type: 'popup', width: 540, height: 720, focused: true });
}

/* ---------- every minute ---------- */
async function tick() {
  const o = await state(), now = Date.now();
  if (o.nagWin) { try { await chrome.windows.get(o.nagWin); if (!enfT) startEnforce(); return; } catch (e) { await chrome.storage.local.set({ nagWin: null }); } }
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
  if (area === 'local' && ch.cfg && JSON.stringify(ch.cfg.oldValue) !== JSON.stringify(ch.cfg.newValue)) schedule(Date.now());
});

/* ---------- messages: from popup (internal) and from the site (external) ---------- */
async function handle(msg, sender) {
  const now = Date.now(), winId = sender && sender.tab ? sender.tab.windowId : null;
  switch (msg && msg.type) {
    case 'cfg': {
      const { cfg } = await chrome.storage.local.get('cfg');
      if (JSON.stringify(cfg) !== JSON.stringify(msg.cfg)) await chrome.storage.local.set({ cfg: msg.cfg });
      break;
    }
    case 'nagDone':
      await chrome.storage.local.set({ nagWin: null, snoozed: false }); await schedule(now);
      if (winId !== null) chrome.windows.remove(winId).catch(() => {});
      break;
    case 'snooze':
      await chrome.storage.local.set({ nagWin: null, snoozed: true, next: now + 10 * MIN, warned: true });
      if (winId !== null) chrome.windows.remove(winId).catch(() => {});
      break;
    case 'closeMe': if (winId !== null) chrome.windows.remove(winId).catch(() => {}); break;
    case 'dnd': await chrome.storage.local.set({ dndUntil: msg.until || 0 }); if (!msg.until) await schedule(now); break;
    case 'nagNow': await openNag(); break;
    case 'greet': await openGreet(); break;
    case 'openTracker': await chrome.tabs.create({ url: page('index.html') }); break;
  }
  const o = await state();
  return { cfg: o.cfg, next: o.next, dndUntil: o.dndUntil, snoozed: !!o.snoozed, version: chrome.runtime.getManifest().version };
}
chrome.runtime.onMessage.addListener((m, s, reply) => { handle(m, s).then(reply); return true; });
chrome.runtime.onMessageExternal.addListener((m, s, reply) => { handle(m, s).then(reply); return true; });
