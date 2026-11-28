// SYSTEM Tracker: background alarm scheduler (Manifest V3 service worker)
const DEF = { greetOn: true, nagOn: true, nagStart: '16:00', nagEnd: '21:00', nagDays: [0, 1, 2, 3, 4, 5, 6], nagMin: 45, nagMax: 90, nagWarn: true, nagStrict: true };
const MIN = 60000;

function ensureAlarm() { chrome.alarms.get('tick', a => { if (!a) chrome.alarms.create('tick', { periodInMinutes: 1 }); }); }
chrome.runtime.onInstalled.addListener(() => { ensureAlarm(); schedule(Date.now()); });
chrome.runtime.onStartup.addListener(async () => {   // Chrome started = you logged in / booted
  ensureAlarm();
  const { cfg } = await state();
  if (cfg.greetOn !== false) setTimeout(openGreet, 4000);   // give the desktop a moment to settle
});
async function openGreet() {
  await chrome.windows.create({ url: 'greet.html', type: 'popup', width: 540, height: 680, focused: true });
}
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
  if (guard > 0) t += Math.random() * Math.min(lo, 30) * MIN; // don't fire exactly when the window opens
  return Math.round(t);
}
async function schedule(from) {
  const { cfg } = await state();
  await chrome.storage.local.set({ next: nextFrom(cfg, from), warned: false });
}
async function openNag() {
  const o = await state();
  if (o.nagWin) { try { await chrome.windows.get(o.nagWin); return; } catch (e) {} }
  const w = await chrome.windows.create({ url: 'nag.html', type: 'popup', focused: true, state: 'fullscreen' });
  await chrome.storage.local.set({ nagWin: w.id });
  // some systems ignore fullscreen on create: ask again once the window exists
  setTimeout(() => chrome.windows.update(w.id, { state: 'fullscreen', focused: true }, () => void chrome.runtime.lastError), 500);
}
async function tick() {
  const o = await state(), now = Date.now();
  if (!o.cfg.nagOn) return;
  if (!o.next) return schedule(now);
  if (o.dndUntil && now < o.dndUntil) { if (o.next < o.dndUntil) await chrome.storage.local.set({ next: nextFrom(o.cfg, o.dndUntil), warned: false }); return; }
  if (o.nagWin) { try { await chrome.windows.get(o.nagWin); return; } catch (e) { await chrome.storage.local.set({ nagWin: null }); } }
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

chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.cfg) schedule(Date.now()); });

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  (async () => {
    const now = Date.now();
    if (msg.type === 'nagDone') { await chrome.storage.local.set({ nagWin: null, snoozed: false }); await schedule(now); }
    else if (msg.type === 'snooze') await chrome.storage.local.set({ nagWin: null, snoozed: true, next: now + 10 * MIN, warned: true });
    else if (msg.type === 'dnd') { await chrome.storage.local.set({ dndUntil: msg.until || 0 }); if (!msg.until) await schedule(now); }
    else if (msg.type === 'nagNow') await openNag();
    else if (msg.type === 'greet') await openGreet();
    else if (msg.type === 'closeMe' && sender.tab) { reply({}); try { await chrome.windows.remove(sender.tab.windowId); } catch (e) {} return; }
    reply(await state());
    // close the quest window from here: page scripts aren't always allowed to close their own window
    if ((msg.type === 'nagDone' || msg.type === 'snooze') && sender.tab) { try { await chrome.windows.remove(sender.tab.windowId); } catch (e) {} }
  })();
  return true; // async reply
});

// closed with the X instead of finishing: strict mode brings it back in 2 minutes
chrome.windows.onRemoved.addListener(async id => {
  const o = await state();
  if (id !== o.nagWin) return;
  await chrome.storage.local.set({ nagWin: null });
  if (o.cfg.nagStrict) await chrome.storage.local.set({ next: Date.now() + 2 * MIN, warned: true });
  else await schedule(Date.now());
});

// strict mode: keep the quest window in front
let lastPull = 0;
chrome.windows.onFocusChanged.addListener(async id => {
  const o = await state();
  if (!o.nagWin || !o.cfg.nagStrict || id === o.nagWin || Date.now() - lastPull < 100) return;
  lastPull = Date.now();
  try { await chrome.windows.update(o.nagWin, { focused: true, state: 'fullscreen', drawAttention: true }); } catch (e) {}
});
