/* ---------- data ---------- */
const KEY = 'progress-tracker-v1';
const DEF = {
  settings: { sodiumMax: 2000, potassiumMin: 3510, potassiumMax: 5000, sugarMax: 50, bodyWeight: 60, proteinPerKg: 1.6, waterGoal: 2000, glass: 250, bedtime: '22:30', mealGap: 3, wdays: [1, 3, 5], name: 'Player',
    nagOn: true, nagStart: '16:00', nagEnd: '21:00', nagDays: [0, 1, 2, 3, 4, 5, 6], nagMin: 45, nagMax: 90, nagWarn: true, nagStrict: true, greetOn: true,
    nagEx: ['push', 'situp', 'squat', 'plank'], nagReps: { push: 10, situp: 15, squat: 15, plank: 30 },
    lockOn: true, lockSites: ['roblox.com'], soundOn: true, voiceOn: true, overlayOn: false, camOn: false, photoOn: false, job: '', title: '' },
  habits: [
    { id: 'face', name: 'Facial massage' },
    { id: 'apple', name: '1 apple a day' },
    { id: 'sleep', name: 'Sleep 7–9 hours' },
    { id: 'stretch', name: 'Stretch 10 min' }
  ],
  levels: { push: 1, pull: 0, legs: 1, core: 0, glutes: 0 },
  presets: [
    { name: 'Apple (medium)', na: 2, k: 195, sg: 0, pr: 0.5 },
    { name: 'Banana (medium)', na: 1, k: 420, sg: 0, pr: 1.3 },
    { name: 'Egg (large)', na: 70, k: 70, sg: 0, pr: 6 },
    { name: 'Rice (1 cup cooked)', na: 2, k: 55, sg: 0, pr: 4 },
    { name: 'Potato (medium)', na: 15, k: 900, sg: 0, pr: 4 },
    { name: 'Spinach (1 cup cooked)', na: 125, k: 840, sg: 0, pr: 5 },
    { name: 'Coconut water (1 cup)', na: 250, k: 600, sg: 0, pr: 2 },
    { name: 'Sweet iced tea (1 glass)', na: 10, k: 50, sg: 20, pr: 0 },
    { name: 'Tempe (100 g)', na: 10, k: 410, sg: 0, pr: 19 },
    { name: 'Tahu (100 g)', na: 10, k: 120, sg: 0, pr: 8 },
    { name: 'Chicken breast (100 g cooked)', na: 75, k: 255, sg: 0, pr: 31 },
    { name: 'Milk (250 ml)', na: 105, k: 350, sg: 0, pr: 8 }
  ],
  days: {}, maxLv: null, seenLv: 1, qdone: '', su: 0, seenT: [], seenBoss: ''
};
const LADDERS = {
  push:   { name: 'Push',   unit: 'reps', lv: ['Wall push-up', 'Incline push-up (hands on table)', 'Knee push-up', 'Push-up', 'Diamond push-up', 'Archer push-up', 'One-arm push-up (assisted)'] },
  pull:   { name: 'Pull',   unit: 'reps', lv: ['Towel row (towel around a closed door’s knobs)', 'Table row (under a sturdy table)', 'Australian row (low bar)', 'Negative pull-up (3–5 s down)', 'Pull-up', 'Wide pull-up'] },
  legs:   { name: 'Legs',   unit: 'reps', lv: ['Assisted squat (hold a door frame)', 'Bodyweight squat', 'Split squat (each leg)', 'Bulgarian split squat (each leg)', 'Shrimp squat, assisted (each leg)', 'Pistol squat, assisted (each leg)', 'Pistol squat (each leg)'] },
  core:   { name: 'Core',   unit: 'sec',  lv: ['Plank', 'Hollow body hold (knees bent)', 'Hollow body hold', 'Tuck L-sit (on two chairs)', 'L-sit'] },
  glutes: { name: 'Glutes', unit: 'reps', lv: ['Glute bridge', 'Single-leg glute bridge (each leg)', 'Hip thrust (shoulders on couch)', 'Single-leg hip thrust (each leg)'] }
};
const RANGE = { reps: [8, 12], sec: [20, 45] };
// exercises for surprise alarms: no equipment, doable anywhere
const NAG_EX = {
  push:  { name: 'Push-ups', unit: 'reps', label: () => LADDERS.push.lv[Math.min(S.levels.push, 5)] },
  situp: { name: 'Sit-ups', unit: 'reps', label: () => 'Sit-up' },
  squat: { name: 'Squats', unit: 'reps', label: () => 'Bodyweight squat' },
  plank: { name: 'Plank', unit: 'sec', label: () => 'Plank' }
};
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
if (!S || !S.days) S = JSON.parse(JSON.stringify(DEF));
for (const k in DEF) if (S[k] === undefined) S[k] = JSON.parse(JSON.stringify(DEF[k]));
for (const k in DEF.settings) if (S.settings[k] === undefined) S.settings[k] = DEF.settings[k];
for (const k in DEF.levels) if (S.levels[k] === undefined) S.levels[k] = 0;
for (const k in DEF.settings.nagReps) if (S.settings.nagReps[k] === undefined) S.settings.nagReps[k] = DEF.settings.nagReps[k];
// older saves: give built-in quick items their protein value, and add the new ones
DEF.presets.forEach(dp => { const p = S.presets.find(x => x.name === dp.name); if (!p) S.presets.push(Object.assign({}, dp)); else if (p.pr === undefined) p.pr = dp.pr; });
/* ---------- dated targets: a change applies from today on, past days keep the targets they had ---------- */
const TKEYS = ['sodiumMax', 'potassiumMin', 'potassiumMax', 'sugarMax', 'waterGoal', 'bodyWeight', 'proteinPerKg', 'mealGap', 'bedtime'];
function targetsNow() { const t = {}; TKEYS.forEach(x => { t[x] = S.settings[x]; }); t.habits = S.habits.map(h => ({ id: h.id, name: h.name })); return t; }
if (!Array.isArray(S.tHist) || !S.tHist.length) S.tHist = [{ from: '', t: targetsNow() }];   // older saves: history so far used these
function recordT() {                          // call after a target or the habit list changes
  const today = key(new Date()), t = targetsNow();
  if (!Array.isArray(S.tHist) || !S.tHist.length) S.tHist = [{ from: '', t }];
  const last = S.tHist.reduce((a, e) => (e.from > a.from ? e : a));
  if (last.from === today) last.t = t; else S.tHist.push({ from: today, t });
}
function T(k) {                               // targets that were in effect on day k (today and later: current settings)
  const now = targetsNow();
  if (!k || k >= key(new Date()) || !Array.isArray(S.tHist)) return now;
  let best = null;
  S.tHist.forEach(e => { if (e.from <= k && (!best || e.from >= best.from)) best = e; });
  return best ? Object.assign({}, now, best.t) : now;
}
function pGoal(k) { const t = T(k); return Math.round((+t.bodyWeight || 0) * (+t.proteinPerKg || 0)); }
// kind: 'd' = today's day changed, 's' = settings/levels changed, undefined = other
function save(kind, localOnly) {
  const now = Date.now();
  DV++;
  if (kind && kind.includes('d')) { const d = S.days[cur]; if (d) d.u = now; }
  if (kind && kind.includes('s')) S.su = now;
  if (OVERLAY) {                     // inside another website: our storage there is separate, so hand the change to the extension
    if (S.days[cur]) { S.days[cur].u = S.days[cur].u || now; extSend({ type: 'overlayDay', key: cur, day: S.days[cur] }); }
    return;
  }
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  pushCfg(); pushSnap();
  if (!localOnly) queuePush();
}
// give the extension a copy of the save, so overlays can show your real progress
let snapT = null;
function pushSnap() { if (!IS_EXT || OVERLAY) return; clearTimeout(snapT); snapT = setTimeout(() => extSend({ type: 'snap', S }), 800); }
/* ---------- link to the SYSTEM extension ----------
   The extension opens these pages with ?ext=<its id>. We remember the id, then talk to it
   with chrome.runtime.sendMessage (allowed by "externally_connectable" in its manifest). */
const EXT_ID = (() => {
  try {
    const q = new URLSearchParams(location.search).get('ext');
    if (q) { localStorage.setItem('progress-tracker-ext', q); return q; }
    return localStorage.getItem('progress-tracker-ext') || '';
  } catch (e) { return ''; }
})();
function extSend(msg, cb) {
  try {
    if (EXT_ID && window.chrome && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage(EXT_ID, msg, r => { void chrome.runtime.lastError; if (cb) cb(r || null); });
      return true;
    }
  } catch (e) {}
  if (cb) cb(null);
  return false;
}
let lastCfg = '';
function pushCfg() {
  const s = S.settings, cfg = { nagOn: s.nagOn, nagStart: s.nagStart, nagEnd: s.nagEnd, nagDays: s.nagDays, nagMin: s.nagMin, nagMax: s.nagMax, nagWarn: s.nagWarn, nagStrict: s.nagStrict, greetOn: s.greetOn, lockOn: s.lockOn, lockSites: s.lockSites, soundOn: s.soundOn, voiceOn: s.voiceOn, overlayOn: s.overlayOn };
  const j = JSON.stringify(cfg);
  if (j !== lastCfg && extSend({ type: 'cfg', cfg })) lastCfg = j;
}
const IS_EXT = !!EXT_ID;
// shown as a see-through panel on top of another website (overlay mode)
const OVERLAY = new URLSearchParams(location.search).get('overlay') === '1';
if (OVERLAY) document.documentElement.classList.add('overlay');
// overlay pages wait for the extension's copy of the save; normal pages first take back changes made in overlays
const READY = new Promise(res => {
  if (OVERLAY) extSend({ type: 'getSnap' }, r => { if (r && r.snap && r.snap.days) { S = fill(r.snap); DV++; } res(); });
  else if (IS_EXT) extSend({ type: 'takePending' }, r => {
    const pend = r && r.pend;
    if (pend) { for (const k in pend) { const x = S.days[k]; if (!x || (pend[k].u || 0) >= (x.u || 0)) S.days[k] = pend[k]; } DV++; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} queuePush(); }
    pushSnap(); res();
  });
  else res();
});

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = k => { const [a, b, c] = k.split('-').map(Number); return new Date(a, b - 1, c); };
const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
let cur = key(new Date()), tab = 'today';

function day(k = cur) { return S.days[k] || (S.days[k] = { h: {}, water: 0, foods: [], lastMeal: '', wo: {} }); }
function peek(k) { return S.days[k]; }
function tot(d) {
  let na = 0, k = 0, sg = 0, pr = 0;
  (d.foods || []).forEach(f => { na += +f.na || 0; k += +f.k || 0; sg += +f.sg || 0; pr += +f.pr || 0; });
  return { na, k, sg: Math.round(sg * 10) / 10, pr: Math.round(pr * 10) / 10 };
}
function mealOk(d, k) {
  if (!d || !d.lastMeal) return null;
  const t = T(k);
  let bed = mins(t.bedtime), meal = mins(d.lastMeal);
  if (bed < 720) bed += 1440;      // bedtime after midnight
  if (meal < 300) meal += 1440;    // meal after midnight (before 5am)
  return bed - meal >= t.mealGap * 60;
}
function checks(d, k) {
  if (!d) return [];
  const s = T(k), t = tot(d), out = s.habits.map(h => !!(d.h && d.h[h.id]));
  out.push(t.na <= s.sodiumMax, t.sg <= s.sugarMax, t.pr >= pGoal(k), d.water >= s.waterGoal, mealOk(d, k) === true);
  return out;
}
function touched(d) { return d && ((d.foods && d.foods.length) || d.water || d.lastMeal || Object.values(d.h || {}).some(Boolean)); }
function score(d, k) { if (!touched(d)) return null; const c = checks(d, k); return c.filter(Boolean).length / c.length; }
function perfect(d, k) { return touched(d) && checks(d, k).every(Boolean); }
function isWday(k) { return S.settings.wdays.includes(parse(k).getDay()); }

/* ---------- XP / level ---------- */
if (!S.maxLv) S.maxLv = Object.assign({}, S.levels);
function lvXP() { let x = 0; for (const id in LADDERS) x += Math.max(0, (S.maxLv[id] || 0) - (DEF.levels[id] || 0)) * 100; return x; }
function lvInfo(x) { let lv = 1, need = 100; while (x >= need) { x -= need; lv++; need = 100 + (lv - 1) * 25; } return { lv, cur: x, need }; }
function rank(lv) { return lv < 5 ? 'E' : lv < 10 ? 'D' : lv < 20 ? 'C' : lv < 35 ? 'B' : lv < 50 ? 'A' : 'S'; }
function cnt(f) { return Object.values(S.days).filter(f).length; }
function nagReps(ex) { let n = 0; Object.values(S.days).forEach(d => (d.nag || []).forEach(g => { if (g.ex === ex && g.r === 'done') n += +g.reps || 0; })); return n; }

/* ---------- game engine ----------
   Everything below is worked out from the day log, so it stays correct after syncing between devices. */
let DV = 0, DC = null;                       // DV changes whenever S changes; derive() caches on it
const PEN = {                                 // penalty quest by size
  1: [{ ex: 'squat', n: 10 }, { ex: 'plank', n: 20 }],
  2: [{ ex: 'squat', n: 20 }, { ex: 'push', n: 10 }, { ex: 'plank', n: 30 }],
  3: [{ ex: 'squat', n: 30 }, { ex: 'push', n: 15 }, { ex: 'situp', n: 15 }, { ex: 'plank', n: 45 }]
};
const PEN_NAME = { 1: 'Light', 2: 'Medium', 3: 'Heavy' };
const BOSS_XP = 300;
const BOSSES = [
  { id: 'titan', name: 'Push-up Titan', goal: 300, unit: 'push-ups', desc: 'Log 300 push-ups this week. Training sets, surprise and penalty quests all count.', val: W => W.push },
  { id: 'behemoth', name: 'Squat Behemoth', goal: 300, unit: 'squats', desc: 'Log 300 squats this week. Leg training sets, surprise and penalty quests all count.', val: W => W.squat },
  { id: 'wraith', name: 'Salt Wraith', goal: 5, unit: 'days', desc: 'Stay under your sodium limit on 5 days (meals logged).', val: W => W.na },
  { id: 'hydra', name: 'Thirst Hydra', goal: 6, unit: 'days', desc: 'Hit your water goal on 6 days.', val: W => W.water },
  { id: 'golem', name: 'Iron Golem', goal: 3, unit: 'sessions', desc: 'Complete 3 training sessions.', val: W => W.train },
  { id: 'fiend', name: 'Sugar Fiend', goal: 5, unit: 'days', desc: 'Stay under your added-sugar limit on 5 days (meals logged).', val: W => W.sg },
  { id: 'colossus', name: 'Protein Colossus', goal: 4, unit: 'days', desc: 'Hit your protein goal on 4 days.', val: W => W.pr },
  { id: 'glutton', name: 'Midnight Glutton', goal: 5, unit: 'days', desc: 'No heavy meal inside your pre-bed window on 5 days.', val: W => W.meal }
];
const JOBS = {
  str: { name: 'Juggernaut', stat: 'STR', ex: ['push'], desc: 'Strength path. More push-up quests, STR grows 1.5× faster.' },
  agi: { name: 'Phantom', stat: 'AGI', ex: ['squat'], desc: 'Agility path. More squat quests, AGI grows 1.5× faster.' },
  end: { name: 'Sentinel', stat: 'END', ex: ['plank', 'situp'], desc: 'Endurance path. More plank and sit-up quests, END grows 1.5× faster.' }
};
const TITLES = [
  { id: 'first', name: 'First Clear', req: 'Complete one daily quest', test: R => R.perfCount >= 1 },
  { id: 'awakened', name: 'Awakened', req: 'Reach level 2', test: R => R.lvl.lv >= 2 },
  { id: 'week', name: 'Week Warrior', req: 'Reach a 7-day streak', test: R => R.maxStreak >= 7 },
  { id: 'iron', name: 'Iron Will', req: 'Reach a 30-day streak', test: R => R.maxStreak >= 30 },
  { id: 'salt', name: 'Salt Slayer', req: '7 days in a row under the sodium limit', test: R => R.best.na >= 7 },
  { id: 'sweet', name: 'Sweet Restraint', req: '7 days in a row under the sugar limit', test: R => R.best.sg >= 7 },
  { id: 'hydro', name: 'Hydro Master', req: '14 days in a row hitting your water goal', test: R => R.best.water >= 14 },
  { id: 'protein', name: 'Protein Hunter', req: '7 days in a row hitting your protein goal', test: R => R.best.pr >= 7 },
  { id: 'night', name: 'Midnight Discipline', req: '7 days in a row with no late heavy meal', test: R => R.best.meal >= 7 },
  { id: 'fist100', name: 'Hundred Fists', req: 'Log 100 push-ups', test: R => R.push >= 100 },
  { id: 'fist1000', name: 'Thousand Fists', req: 'Log 1,000 push-ups', test: R => R.push >= 1000 },
  { id: 'hunter', name: 'Quest Hunter', req: 'Clear 25 surprise quests', test: R => R.nagDone >= 25 },
  { id: 'penitent', name: 'Penitent', req: 'Clear 5 penalty quests', test: R => R.pensCleared >= 5 },
  { id: 'shield', name: 'Shield Bearer', req: 'Earn a streak shield', test: R => R.shieldsEarned >= 1 },
  { id: 'dungeon', name: 'Dungeon Breaker', req: 'Defeat a weekly boss', test: R => R.bossesDefeated.length >= 1 },
  { id: 'crank', name: 'C-Rank Hunter', req: 'Reach level 10', test: R => R.lvl.lv >= 10 }
];
BOSSES.forEach(b => TITLES.push({ id: 'boss_' + b.id, name: b.name + ' Slayer', req: 'Defeat ' + b.name, test: R => R.bossesDefeated.some(x => x.id === b.id) }));
const titleName = id => (TITLES.find(t => t.id === id) || { name: '' }).name;
const weekKey = k => { const d = parse(k); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return key(d); };   // Monday
function bossOf(wk) { const n = Math.round(parse(wk).getTime() / 6048e5); return BOSSES[(((n * 5) % BOSSES.length) + BOSSES.length) % BOSSES.length]; }
function penLabel(p) { return p.ex === 'plank' ? 'Plank ' + p.n + ' s' : p.n + ' × ' + NAG_EX[p.ex].label(); }
function repsOf(d, ex) {                     // push-ups / squats done on a day, from every source
  if (!d) return 0;
  let n = 0;
  (d.nag || []).forEach(g => { if (g.ex === ex && g.r === 'done') n += +g.reps || 0; });
  const lad = ex === 'push' ? 'push' : ex === 'squat' ? 'legs' : null;
  if (lad && d.wo) {
    const add = l => (l.sets || []).forEach(v => { n += +v || 0; });
    if (d.wo[lad]) add(d.wo[lad]);
    (d.wo.cleared || []).filter(c => c.id === lad).forEach(add);
  }
  if (d.pen && d.pen.done) (PEN[d.pen.tier] || []).forEach(p => { if (p.ex === ex) n += p.n; });
  (d.arena || []).forEach(a => { if (a.ex === ex) n += +a.reps || 0; });
  return n;
}
function derive() {
  const today = key(new Date());
  if (DC && DC.v === DV && DC.today === today) return DC;
  const R = { v: DV, today, days: {}, xp: 0, streak: 0, maxStreak: 0, shields: 0, shieldsEarned: 0, perfCount: 0,
    runs: { na: 0, sg: 0, water: 0, pr: 0, meal: 0 }, best: { na: 0, sg: 0, water: 0, pr: 0, meal: 0 },
    push: 0, squat: 0, situp: 0, nagDone: 0, pensCleared: 0, weeks: {}, bossesDefeated: [], bossXP: 0 };
  const used = Object.keys(S.days).filter(k => { const d = S.days[k]; return touched(d) || (d.nag || []).length || (d.wo && d.wo.done); }).sort();
  const start = used[0] && used[0] < today ? used[0] : today;
  let prev = null, k = start, guard = 0;
  while (k <= today && guard++ < 4000) {
    const d = peek(k), isToday = k === today, t = d ? tot(d) : { na: 0, sg: 0, pr: 0 };
    const perf = !!perfect(d, k), sc = score(d, k), meals = !!(d && d.foods && d.foods.length), TK = T(k);
    // penalty: from yesterday's failure, or an ignored penalty carried over (never grows past its size)
    let pen = 0, src = '';
    if (prev) {
      const missed = prev.perf ? 0 : (prev.sc === null ? 1 : 1 - prev.sc);
      const fresh = prev.perf ? 0 : missed <= 0.34 ? 1 : missed <= 0.67 ? 2 : 3;
      const carried = prev.pen && !prev.penDone ? prev.pen : 0;
      pen = Math.max(fresh, carried); src = fresh ? 'fresh' : carried ? 'carried' : '';
    }
    const penDone = !!(pen && d && d.pen && d.pen.done), fatigued = pen > 0 && !penDone;
    if (penDone) R.pensCleared++;
    // XP: while FATIGUED, what you earn that day is halved (clear the penalty to get it back)
    let pos = 0, neg = 0;
    if (d) {
      if (touched(d)) pos += checks(d, k).filter(Boolean).length * 10;
      if (perf) pos += 30;
      if (d.wo && d.wo.done) pos += 50;
      (d.nag || []).forEach(g => { if (g.r === 'done') pos += 15; else neg += 20; });
      pos += Math.min(3, (d.arena || []).filter(a => a.win).length) * 10;   // arena wins: +10 XP, max 3 a day
    }
    const dx = (fatigued ? Math.floor(pos / 2) : pos) - neg;
    R.xp += dx;
    // streak + shields (1 shield per 7 perfect days, max 3 held; a shield saves one missed day)
    let shielded = false;
    if (perf) { R.streak++; R.perfCount++; if (R.perfCount % 7 === 0) { R.shieldsEarned++; if (R.shields < 3) R.shields++; } }
    else if (!isToday) { if (R.shields > 0 && R.streak > 0) { R.shields--; shielded = true; } else R.streak = 0; }
    R.maxStreak = Math.max(R.maxStreak, R.streak);
    // runs for titles
    const c = { na: meals && t.na <= TK.sodiumMax, sg: meals && t.sg <= TK.sugarMax, water: !!(d && d.water >= TK.waterGoal),
      pr: pGoal(k) > 0 && t.pr >= pGoal(k), meal: !!(d && mealOk(d, k) === true) };
    for (const x in c) { if (c[x]) { R.runs[x]++; R.best[x] = Math.max(R.best[x], R.runs[x]); } else if (!isToday) R.runs[x] = 0; }
    const pu = repsOf(d, 'push'), sq = repsOf(d, 'squat');
    R.push += pu; R.squat += sq;
    (d && d.nag || []).forEach(g => { if (g.r === 'done') { R.nagDone++; if (g.ex === 'situp') R.situp += +g.reps || 0; } });
    (d && d.arena || []).forEach(a => { if (a.ex === 'situp') R.situp += +a.reps || 0; if (a.win) R.arenaWins = (R.arenaWins || 0) + 1; });
    const wk = weekKey(k), W = R.weeks[wk] || (R.weeks[wk] = { push: 0, squat: 0, na: 0, water: 0, train: 0, sg: 0, pr: 0, meal: 0 });
    W.push += pu; W.squat += sq; if (c.na) W.na++; if (c.water) W.water++; if (d && d.wo && d.wo.done) W.train++; if (c.sg) W.sg++; if (c.pr) W.pr++; if (c.meal) W.meal++;
    R.days[k] = prev = { perf, sc, pen, src, penDone, fatigued, shielded, xp: dx };
    k = addDays(k, 1);
  }
  for (const wk in R.weeks) {
    const W = R.weeks[wk]; W.boss = bossOf(wk); W.val = W.boss.val(W);
    if (W.val >= W.boss.goal) { R.bossesDefeated.push({ wk, id: W.boss.id }); R.bossXP += BOSS_XP; }
  }
  R.xp = Math.max(0, R.xp + lvXP() + R.bossXP);
  R.lvl = lvInfo(R.xp);
  R.cur = R.days[today];
  R.pen = R.cur.pen; R.fatigued = R.cur.fatigued;
  R.week = R.weeks[weekKey(today)];
  R.titles = TITLES.filter(t => t.test(R)).map(t => t.id);
  DC = R;
  return R;
}
function totalXP() { return derive().xp; }
function streak() { return derive().streak; }
function attrs() {
  const R = derive(), L = S.levels, wo = cnt(d => d.wo && d.wo.done);
  const g = {
    STR: (L.push + L.pull) * 3 + Math.floor(wo / 2) + Math.floor(R.push / 50),
    AGI: (L.legs + L.glutes) * 3 + Math.floor(wo / 3) + Math.floor(R.squat / 50),
    END: L.core * 3 + Math.floor(wo / 2) + Math.floor(R.situp / 60),
    VIT: cnt(d => d.water >= S.settings.waterGoal) + cnt(d => d.h && d.h.sleep),
    INT: R.perfCount * 2,
    DIS: R.streak * 2
  };
  const j = JOBS[S.settings.job], out = {};
  for (const k in g) out[k] = 10 + (j && j.stat === k ? Math.floor(g[k] * 1.5) : g[k]);
  return out;
}

/* ---------- penalty quest ---------- */
const PQ = {};                                // which penalty items are ticked (this screen only)
function penaltyHTML(R) {
  if (!R.pen) return '';
  if (!R.fatigued) return `<div class="card pen ok"><h2>Penalty Quest</h2><p class="sysmsg ok">Penalty cleared. FATIGUED removed.</p></div>`;
  const items = PEN[R.pen], all = items.every((_, i) => PQ[i]);
  const sites = S.settings.lockOn ? S.settings.lockSites : [];
  return `<div class="card pen"><h2>Penalty Quest</h2>
    <p class="sysmsg bad">STATUS: FATIGUED</p>
    <p class="muted" style="text-align:center;margin-top:-4px">${R.cur.src === 'carried' ? 'An ignored penalty was carried over.' : "Yesterday's daily quest was not completed."} ${PEN_NAME[R.pen]} penalty. XP you earn today is halved until you clear it.</p>
    ${items.map((p, i) => `<label class="habit"><input type="checkbox" ${PQ[i] ? 'checked' : ''} data-change="penTick(${i})"><span>${esc(penLabel(p))}</span></label>`).join('')}
    ${sites.length ? `<p class="muted" style="margin:8px 0 0">Locked until cleared: ${sites.map(esc).join(', ')}</p>` : ''}
    <div class="row" style="margin-top:10px"><button class="pri" data-click="penClear()" ${all ? '' : 'disabled'}>Clear penalty</button><span class="muted">Tick each one after doing it.</span></div>
  </div>`;
}
function penTick(i) { PQ[i] = !PQ[i]; render(); }
function penClear() {
  const R = derive();
  if (!R.fatigued || !PEN[R.pen].every((_, i) => PQ[i])) return;
  const tk = key(new Date()), d = day(tk);
  d.pen = { done: true, t: Date.now(), tier: R.pen }; d.u = Date.now();
  for (const i in PQ) delete PQ[i];
  save();
  toast('PENALTY CLEARED', 'FATIGUED removed. Full XP restored.', 'ding', ['pen_cleared']);
  render(); pushLock();
}

/* ---------- sounds (made in code, no files) ---------- */
let AC = null;
const SFX = {
  ding: [[880, 0, .12], [1320, .1, .3]],
  levelup: [[523, 0, .12], [659, .1, .12], [784, .2, .12], [1047, .3, .45]],
  penalty: [[220, 0, .25], [165, .22, .45]],
  tick: [[1400, 0, .05]],
  alarm: [[988, 0, .15], [740, .18, .15], [988, .36, .15], [740, .54, .15], [988, .72, .35]]
};
function sfx(name) {
  if (S.settings.soundOn === false || !SFX[name]) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const T = AC.currentTime + 0.02;
    SFX[name].forEach(([f, t, dur]) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = name === 'penalty' ? 'sawtooth' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, T + t); g.gain.exponentialRampToValueAtTime(0.22, T + t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, T + t + dur);
      o.connect(g); g.connect(AC.destination); o.start(T + t); o.stop(T + t + dur + 0.05);
    });
  } catch (e) {}
}

/* ---------- System voice ---------- */
// Through the extension when it's there (it may speak without a click); otherwise play in this page.
function speak(parts, delay) {
  if (S.settings.voiceOn === false || !parts || !parts.length) return;
  if (IS_EXT && extSend({ type: 'speak', parts, delay: delay || 0 })) return;
  if (typeof VO !== 'undefined') setTimeout(() => VO.play(parts), delay || 0);
}
function remainingGoals(d) { return touched(d) ? checks(d).filter(x => !x).length : S.habits.length + 5; }
function greetParts(G) {                      // what the System says at login
  const d = peek(G.today), p = ['sys_login', 'greet_name'];
  if (G.fatigued) { p.push('pen_active', 'pen_fatigued'); if (S.settings.lockOn && S.settings.lockSites.length) p.push('lock_notice'); }
  if (perfect(d)) p.push('dq_complete');
  else { const n = remainingGoals(d); if (n === 1) p.push('dq_label', 'dq_one'); else if (n >= 2 && n <= 20) p.push('dq_label', 'num_' + n, 'dq_remaining'); }
  if (parse(G.today).getDay() === 1) p.push('boss_new', 'boss_' + G.week.boss.id);
  if (G.streak >= 2 && G.streak <= 20) p.push('streak_label', 'num_' + G.streak, 'streak_days');
  if (!perfect(d) && G.streak > 0 && new Date().getHours() >= 18) p.push('streak_alert');
  p.push(isWday(G.today) ? 'train_today' : 'rest_today', 'end_ready');
  return p;
}
function previewGreet() { extSend({ type: 'greet' }); }
function testVoice() { const was = S.settings.voiceOn; S.settings.voiceOn = true; speak(greetParts(derive())); S.settings.voiceOn = was; }

/* ---------- popups, one after another ---------- */
const TQ = []; let tBusy = false;
function toast(t, sub, snd, voice) { TQ.push([t, sub, snd, voice]); if (!tBusy) nextToast(); }
function nextToast() {
  const m = TQ.shift(), el = $('#toast');
  if (!m || !el) { tBusy = false; TQ.length = 0; return; }
  tBusy = true;
  el.querySelector('.t').textContent = m[0]; el.querySelector('.s').textContent = m[1] || '';
  el.classList.add('on'); if (m[2]) sfx(m[2]); if (m[3]) speak(m[3], 350);
  setTimeout(() => { el.classList.remove('on'); setTimeout(nextToast, 350); }, 2600);
}
function events() {
  const R = derive(), today = key(new Date()), wk = weekKey(today);
  S.seenT = S.seenT || [];
  let changed = false;
  if (R.lvl.lv > (S.seenLv || 1)) {
    S.seenLv = R.lvl.lv; changed = true;
    toast('LEVEL UP!', 'You are now level ' + R.lvl.lv + '.' + (R.lvl.lv >= 10 && !S.settings.job ? ' Choose your job class in Status.' : ''), 'levelup', R.lvl.lv >= 10 && !S.settings.job ? ['level_up', 'job_ready'] : ['level_up']);
  } else if (R.lvl.lv < (S.seenLv || 1)) { S.seenLv = R.lvl.lv; changed = true; }
  if (perfect(peek(today)) && S.qdone !== today) { S.qdone = today; changed = true; toast('QUEST COMPLETE', 'Daily quest cleared. +30 bonus XP', 'ding', ['dq_complete']); }
  if (R.week.val >= R.week.boss.goal && S.seenBoss !== wk) { S.seenBoss = wk; changed = true; toast('BOSS DEFEATED', R.week.boss.name + ' has fallen. +' + BOSS_XP + ' XP', 'levelup', ['boss_defeated']); }
  const fresh = R.titles.filter(id => !S.seenT.includes(id));
  if (fresh.length) { S.seenT.push(...fresh); changed = true; toast('TITLE UNLOCKED', fresh.map(titleName).join(' · '), 'ding', ['title_unlocked']); }
  if (changed) save();
  pushLock();
}
// tell the extension whether "Lock the Fun" should block sites right now
let lastLock = '';
function pushLock() {
  const R = derive(), active = !!(S.settings.lockOn && R.fatigued && S.settings.lockSites.length);
  const j = active + '|' + R.today + '|' + S.settings.lockSites.join(',');
  if (j !== lastLock && extSend({ type: 'lockState', active })) lastLock = j;
}

/* ---------- nav ---------- */
const TABS = [['today', 'Quest'], ['workout', 'Training'], ['arena', 'Arena'], ['board', 'Ranking'], ['food', 'Nutrition'], ['progress', 'Status'], ['settings', 'System']];
function shift(n) { cur = addDays(cur, n); render(); }
function goToday() { cur = key(new Date()); render(); }
function go(t) { tab = t; render(); window.scrollTo(0, 0); }
function render() {
  if (!$('#app')) return;
  const d = parse(cur), isT = cur === key(new Date());
  $('#dlab').textContent = (isT ? 'Today, ' : DAYS[d.getDay()] + ', ') + d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  $('#nav').innerHTML = TABS.map(([id, n]) => `<button class="${tab === id ? 'on' : ''}" data-click="go('${id}')">${n}</button>`).join('');
  $('#app').innerHTML = ({ today: rToday, workout: rWorkout, arena: typeof rArena === 'function' ? rArena : () => '', board: typeof rRanking === 'function' ? rRanking : () => '', food: rFood, progress: rProgress, settings: rSettings })[tab]();
  events();
}

/* ---------- today ---------- */
function meter(label, val, goal, unit, mode) {
  const pct = Math.min(100, goal ? val / goal * 100 : 0);
  let col = 'var(--acc)', cls = '';
  if (mode === 'max') { if (val > goal) { col = 'var(--bad)'; cls = 'bad'; } else if (val > goal * .8) { col = 'var(--warn)'; cls = 'warn'; } }
  else if (val >= goal) cls = 'ok';
  return `<div class="meter"><div class="lab"><span>${label}</span><span class="${cls}">${val.toLocaleString()} / ${goal.toLocaleString()} ${unit}${mode === 'max' ? ' max' : ''}</span></div><div class="bar"><i style="width:${pct}%;background:${col}"></i></div></div>`;
}
function rangeMeter(label, val, lo, hi, unit) {
  const pct = Math.min(100, hi ? val / hi * 100 : 0), mk = hi ? lo / hi * 100 : 0;
  let col = 'var(--acc)', cls = '', tag = '';
  if (val > hi) { col = 'var(--warn)'; cls = 'warn'; tag = ' · over'; }
  else if (val >= lo) { cls = 'ok'; tag = ' · in range'; }
  else col = 'linear-gradient(90deg,#1b7cff,#4fd1ff)';
  return `<div class="meter"><div class="lab"><span>${label}</span><span class="${cls}">${val.toLocaleString()} / ${lo.toLocaleString()}–${hi.toLocaleString()} ${unit}${tag}</span></div><div class="bar" style="position:relative"><i style="width:${pct}%;background:${col}"></i><b style="position:absolute;left:${mk}%;top:-2px;bottom:-2px;width:2px;background:#fff;box-shadow:0 0 6px var(--acc)"></b></div></div>`;
}
function rToday() {
  const d = day(), s = Object.assign({}, S.settings, T(cur)), t = tot(d), mo = mealOk(d, cur), pg = pGoal(cur);
  const auto = [
    ['Sodium under ' + s.sodiumMax + ' mg', t.na <= s.sodiumMax],
    ['Added sugar under ' + s.sugarMax + ' g', t.sg <= s.sugarMax],
    ['Protein ' + pg + ' g', t.pr >= pg],
    ['Water ' + (s.waterGoal / 1000) + ' L', d.water >= s.waterGoal],
    ['No heavy meal ' + s.mealGap + 'h before bed', mo]
  ];
  const sc = score(d, cur), G = derive(), isT = cur === key(new Date());
  const W = G.week, left = 7 - ((new Date().getDay() + 6) % 7), beat = W.val >= W.boss.goal;
  return `
  ${isT ? penaltyHTML(G) : ''}
  <div class="card"><h2>Daily Quest</h2>
    <p class="sysmsg">${cur === key(new Date()) ? 'The <b>daily quest</b> has arrived.' : 'Quest log for this day.'}</p>
    ${meter('Sodium', t.na, s.sodiumMax, 'mg', 'max')}
    ${rangeMeter('Potassium', t.k, s.potassiumMin, s.potassiumMax, 'mg')}
    ${meter('Protein', t.pr, pg, 'g')}
    ${meter('Added sugar', t.sg, s.sugarMax, 'g', 'max')}
    ${meter('Water', d.water, s.waterGoal, 'ml')}
    <div class="row" style="margin-top:6px">
      <button class="pri" data-click="water(1)">+ ${s.glass} ml</button>
      <button data-click="water(-1)">− ${s.glass} ml</button>
      <span class="muted">Meals go in the Nutrition tab.</span>
    </div>
  </div>
  <div class="card"><h2>Goals ${sc === null ? '' : `· ${Math.round(sc * 100)}%`}</h2>
    ${perfect(d, cur) ? '<p class="sysmsg ok">QUEST COMPLETE</p>' : ''}
    ${s.habits.map(h => `<label class="habit"><input type="checkbox" ${d.h[h.id] ? 'checked' : ''} data-change="tog('${h.id}')"><span>${esc(h.name)}</span></label>`).join('')}
    ${auto.map(([n, v]) => `<div class="habit"><span class="dot ${v === true ? 'ok' : v === false ? 'no' : ''}">${v === true ? '✓' : v === false ? '✗' : ''}</span><span>${n}</span><span class="auto">auto</span></div>`).join('')}
  </div>
  <div class="card"><h2>Last Heavy Meal</h2>
    <div class="row"><input type="time" value="${d.lastMeal}" data-change="setMeal(this.value)">
    <span class="muted">Bedtime ${s.bedtime} · eat before ${minus(s.bedtime, s.mealGap)}</span>
    ${d.lastMeal ? `<button class="x" data-click="setMeal('')">clear</button>` : ''}</div>
  </div>
  <div class="card"><h2>Training</h2>
    ${(d.nag || []).length ? `<p style="margin:0 0 8px">Surprise quests: <span class="ok">${d.nag.filter(n => n.r === 'done').length} cleared</span>${d.nag.some(n => n.r !== 'done') ? ` · <span class="bad">${d.nag.filter(n => n.r !== 'done').length} skipped</span>` : ''} <span class="muted">(${d.nag.filter(n => n.r === 'done').map(n => n.reps + ' ' + (NAG_EX[n.ex] ? NAG_EX[n.ex].name.toLowerCase() : n.ex)).join(', ')})</span></p>` : ''}
    ${isWday(cur) ? (d.wo && d.wo.done ? '<span class="ok">Done today ✓</span>' : `Workout day. <button class="sm" data-click="go('workout')">Open</button>`) : '<span class="muted">Rest day. A walk or stretching is enough.</span>'}
  </div>
  ${isT ? `<div class="card boss"><h2>Weekly Boss</h2>
    <p class="sysmsg"><b>${esc(W.boss.name)}</b>${beat ? ' · <span class="ok">DEFEATED</span>' : ''}</p>
    <p class="muted" style="text-align:center;margin-top:-4px">${esc(W.boss.desc)}</p>
    ${meter('Progress', Math.min(W.val, W.boss.goal), W.boss.goal, W.boss.unit)}
    <p class="muted" style="margin:4px 0 0">${beat ? 'Reward claimed: +' + BOSS_XP + ' XP and the "' + esc(W.boss.name) + ' Slayer" title.' : 'Reward: +' + BOSS_XP + ' XP and the "' + esc(W.boss.name) + ' Slayer" title · ' + left + ' day' + (left === 1 ? '' : 's') + ' left (ends Sunday)'}</p>
  </div>` : ''}
  ${perfect(d, cur) ? '' : `<p class="muted" style="text-align:center">WARNING: an unfinished daily quest ${G.shields ? 'uses a streak shield (' + G.shields + ' left) and' : 'breaks your streak and'} brings a penalty quest tomorrow.</p>`}`;
}
function minus(t, h) { let m = mins(t) - h * 60; if (m < 0) m += 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
function water(n) { const d = day(); d.water = Math.max(0, d.water + n * S.settings.glass); save('d'); render(); }
function tog(id) { const d = day(); d.h[id] = !d.h[id]; save('d'); render(); }
function setMeal(v) { day().lastMeal = v; save('d'); render(); }

/* ---------- workout ---------- */
function rWorkout() {
  const d = day(); d.wo = d.wo || {};
  const ex = Object.entries(LADDERS).map(([id, L]) => {
    const lvIdx = Math.min(S.levels[id], L.lv.length - 1), [lo, hi] = RANGE[L.unit];
    const log = d.wo[id] || { lv: lvIdx, sets: ['', '', ''] };
    const lv = log.lv;
    const done = (d.wo.cleared || []).filter(c => c.id === id);
    const ready = log.sets.every(v => +v >= hi) && lv === S.levels[id] && lv < L.lv.length - 1;
    return `<div class="ex">
      <div class="hd"><span class="tag">${L.name}</span><span class="name">${esc(L.lv[lv])}</span>
        <span class="muted" style="margin-left:auto">Lv ${lv + 1}/${L.lv.length}</span>
        <button class="sm" data-click="lvl('${id}',-1)" title="Easier">−</button><button class="sm" data-click="lvl('${id}',1)" title="Harder">+</button></div>
      ${done.map(c => `<div class="muted" style="margin-top:6px">✓ Cleared today: ${esc(L.lv[c.lv])} · ${c.sets.map(v => v || '–').join(' / ')}</div>`).join('')}
      <div class="lvls">${L.lv.map((_, i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</div>
      <div class="sets">${[0, 1, 2].map(i => `<input type="number" min="0" placeholder="#${i + 1}" value="${log.sets[i]}" data-change="setRep('${id}',${i},this.value)">`).join('')}
        <span class="muted">${lo}–${hi} ${L.unit}</span></div>
      ${ready ? `<div style="margin-top:8px" class="ok">All 3 sets hit ${hi}. <button class="sm pri" data-click="lvl('${id}',1)">Level up →</button></div>` : ''}
    </div>`;
  }).join('');
  return `
  <div class="card"><h2>${isWday(cur) ? 'Training Quest' : 'Rest Day'}</h2>
    <p class="sysmsg">${isWday(cur) ? 'Full-body training. Clear all 3 sets to grow stronger.' : 'Rest day. You can still log extra training.'}</p>
    ${ex}
    <div class="row"><button class="pri" data-click="finish()">${d.wo.done ? 'Cleared ✓ (undo)' : 'Complete training +50 XP'}</button>
    <span class="muted">Rest 1–2 min between sets.</span></div>
  </div>
  <div class="card"><h2>Guide</h2>
    <ul class="tips">
      <li>3 sets of each. Aim for ${RANGE.reps[0]}–${RANGE.reps[1]} reps (or ${RANGE.sec[0]}–${RANGE.sec[1]} s for holds) with clean form.</li>
      <li>When all 3 sets reach the top number, level up. The next level will feel hard again: that is the point.</li>
      <li>If you can't get ${RANGE.reps[0]} reps (or ${RANGE.sec[0]} s), press − and go one level easier.</li>
      <li>Warm up 5 min first: arm circles, easy squats, a few wall push-ups.</li>
      <li>No bar for Pull? Stay on table rows. A doorway pull-up bar is the one thing worth buying.</li>
      <li>Train on ${S.settings.wdays.map(i => DAYS[i]).join(', ')}. Muscles grow on the rest days, so don't skip them.</li>
    </ul>
  </div>`;
}
function setRep(id, i, v) {
  const d = day(); d.wo = d.wo || {};
  const log = d.wo[id] || (d.wo[id] = { lv: Math.min(S.levels[id], LADDERS[id].lv.length - 1), sets: ['', '', ''] });
  log.sets[i] = v; save('d'); render();
}
function lvl(id, n) {
  const L = LADDERS[id], d = day(); d.wo = d.wo || {};
  S.levels[id] = Math.max(0, Math.min(L.lv.length - 1, S.levels[id] + n));
  if (S.levels[id] > (S.maxLv[id] || 0)) { S.maxLv[id] = S.levels[id]; setTimeout(() => toast('SKILL LEVEL UP', L.name + ': ' + L.lv[S.levels[id]] + ' (+100 XP)'), 50); }
  const log = d.wo[id], filled = log && log.sets.some(v => v !== '');
  d.wo.cleared = d.wo.cleared || [];
  if (filled && log.lv !== S.levels[id]) {
    // sets already done at the old level: keep them as "cleared today", start the new level fresh
    d.wo.cleared.push({ id, lv: log.lv, sets: log.sets.slice() });
    d.wo[id] = { lv: S.levels[id], sets: ['', '', ''] };
  } else if (!filled) {
    // pressed + by mistake and came back with −: bring those sets back
    const i = d.wo.cleared.map(c => c.id === id && c.lv === S.levels[id]).lastIndexOf(true);
    d.wo[id] = i >= 0 ? { lv: S.levels[id], sets: d.wo.cleared.splice(i, 1)[0].sets } : { lv: S.levels[id], sets: ['', '', ''] };
  }
  save('ds'); render();
}
function finish() { const d = day(); d.wo = d.wo || {}; d.wo.done = !d.wo.done; save('d'); render(); }

/* ---------- food ---------- */
function rFood() {
  const d = day(), t = tot(d), s = S.settings;
  return `
  <div class="card"><h2>Skill: Appraisal</h2>
    <p class="sysmsg">Describe what you ate. The System estimates sodium, potassium, sugar and protein.</p>
    <div class="row"><input type="text" id="ai_in" placeholder="e.g. nasi goreng + es teh manis" style="flex:1 1 220px" value="${esc(AIQ.text || '')}">
      ${S.settings.photoOn ? `<button data-click="photoPick()" title="Take or choose a meal photo">📷 Photo</button><input type="file" id="ai_ph" accept="image/*" capture="environment" style="display:none" data-change="photoLoad(this.files[0])">` : ''}
      <button class="pri" data-click="appraise()" ${AIQ.busy ? 'disabled' : ''}>${AIQ.busy ? 'Appraising…' : 'Appraise'}</button></div>
    ${S.settings.photoOn && AIQ.img ? `<div class="row" style="margin-top:8px"><img src="${AIQ.img}" alt="meal photo" style="max-width:160px;max-height:120px;border:1px solid var(--acc)"><button class="x" data-click="photoClear()">✕ remove photo</button><span class="muted">Add a note above if you like (e.g. "half portion").</span></div>` : ''}
    ${AI.key ? '' : '<p class="muted warn" style="margin:8px 0 0">Needs an AI key first: System tab → AI Appraisal.</p>'}
    ${AIQ.err ? `<p class="bad" style="margin:8px 0 0">${esc(AIQ.err)}</p>` : ''}
    ${AIQ.items && AIQ.items.length ? `<table style="margin-top:10px"><tr><th>Item</th><th>Sodium mg</th><th>Potassium mg</th><th>Added sugar g</th><th>Protein g</th><th></th></tr>
      ${AIQ.items.map((it, i) => `<tr><td>${esc(it.name)}${it.portion ? `<div class="muted">${esc(it.portion)}</div>` : ''}</td>
        <td><input type="number" min="0" value="${it.na}" style="width:76px" data-change="aiEdit(${i},'na',+this.value)"></td>
        <td><input type="number" min="0" value="${it.k}" style="width:76px" data-change="aiEdit(${i},'k',+this.value)"></td>
        <td><input type="number" min="0" value="${it.sg}" style="width:64px" data-change="aiEdit(${i},'sg',+this.value)"></td>
        <td><input type="number" min="0" value="${it.pr}" style="width:64px" data-change="aiEdit(${i},'pr',+this.value)"></td>
        <td><button class="x" data-click="aiDrop(${i})">✕</button></td></tr>`).join('')}</table>
      <p class="muted" style="margin:6px 0 8px">Confidence: <b>${esc(AIQ.conf || '?')}</b>${AIQ.note ? ' · ' + esc(AIQ.note) : ''}. These are estimates. Fix any number before adding.</p>
      <div class="row"><button class="pri" data-click="aiAdd()">Add to log</button><button data-click="aiClear()">Discard</button></div>` : ''}
  </div>
  <div class="card"><h2>Add Food</h2>
    <div class="row">
      <input type="text" id="fn" placeholder="Food" style="flex:1 1 160px">
      <input type="number" id="fna" placeholder="Na mg" min="0">
      <input type="number" id="fk" placeholder="K mg" min="0">
      <input type="number" id="fsg" placeholder="Sugar g" min="0">
      <input type="number" id="fpr" placeholder="Protein g" min="0">
      <button class="pri" data-click="addFood()">Add</button>
    </div>
    <label class="muted" style="display:block;margin-top:8px"><input type="checkbox" id="fsave"> Also save as a quick button</label>
    <div class="chips">${S.presets.map((p, i) => `<button class="chip" data-click="addPreset(${i})">${esc(p.name)}</button>`).join('')}</div>
    <p class="muted" style="margin:10px 0 0">Packaged food: "Natrium" on the label is sodium in mg, "Gula" is sugar in g. Multiply by servings eaten. Only count <b>added</b> sugar: sugar inside whole fruit and plain milk doesn't count toward the limit. Quick-button values are rough averages.</p>
  </div>
  <div class="card"><h2>Meal Log</h2>
    <p class="sysmsg">Sodium <span class="${t.na > s.sodiumMax ? 'bad' : ''}">${t.na} mg</span> · Potassium ${t.k} mg · Added sugar <span class="${t.sg > s.sugarMax ? 'bad' : ''}">${t.sg} g</span> · Protein <span class="${t.pr >= pGoal() ? 'ok' : ''}">${t.pr} g</span></p>
    ${d.foods.length ? `<table><tr><th>Food</th><th>Na mg</th><th>K mg</th><th>Sugar g</th><th>Prot g</th><th></th></tr>
      ${d.foods.map((f, i) => `<tr><td>${esc(f.name)}${f.ai ? ' <span class="tag">AI</span>' : ''}</td><td>${f.na}</td><td>${f.k}</td><td>${f.sg || 0}</td><td>${f.pr || 0}</td><td style="text-align:right"><button class="x" data-click="delFood(${i})">✕</button></td></tr>`).join('')}</table>`
      : '<span class="muted">Nothing logged yet.</span>'}
  </div>`;
}
function addFood() {
  const name = $('#fn').value.trim(), na = Math.max(0, +$('#fna').value || 0), k = Math.max(0, +$('#fk').value || 0), sg = Math.max(0, +$('#fsg').value || 0), pr = Math.max(0, +$('#fpr').value || 0);
  if (!name) { $('#fn').focus(); return; }
  day().foods.push({ name, na, k, sg, pr });
  if ($('#fsave').checked && !S.presets.some(p => p.name === name)) S.presets.push({ name, na, k, sg, pr }), S.su = Date.now();
  save('d'); render();
}
function addPreset(i) { const p = S.presets[i]; day().foods.push({ name: p.name, na: p.na, k: p.k, sg: p.sg || 0, pr: p.pr || 0 }); save('d'); render(); }
function delFood(i) { day().foods.splice(i, 1); save('d'); render(); }

/* ---------- progress ---------- */
function streak() {
  let k = key(new Date()), n = 0;
  if (!perfect(peek(k), k)) k = addDays(k, -1);
  while (perfect(peek(k), k)) { n++; k = addDays(k, -1); }
  return n;
}
function setTitle(v) { S.settings.title = v; save('s'); render(); }
function pickJob(id) {
  if (!id) { if (confirmText('Reset your job class? You can pick again right away.')) { S.settings.job = ''; save('s'); render(); } return; }
  S.settings.job = id; save('s'); render(); toast('JOB ACQUIRED', 'You are now a ' + JOBS[id].name + '.', 'levelup');
}
function chart(keys, vals, limit, color, overBad) {
  const W = 700, H = 130, n = vals.length, bw = W / n, top = Math.max(limit * 1.25, ...vals, 1);
  const y = v => H - 18 - (v / top) * (H - 28);
  let g = '';
  vals.forEach((v, i) => {
    const c = overBad && v > limit ? 'var(--bad)' : color;
    g += `<rect x="${i * bw + 3}" y="${y(v)}" width="${bw - 6}" height="${H - 18 - y(v)}" rx="3" fill="${c}" opacity="${v ? 1 : .15}"/>`;
    g += `<text x="${i * bw + bw / 2}" y="${H - 4}" text-anchor="middle">${parse(keys[i]).getDate()}</text>`;
  });
  g += `<line x1="0" x2="${W}" y1="${y(limit)}" y2="${y(limit)}" stroke="#8b93a7" stroke-dasharray="4 4"/><text x="${W - 2}" y="${y(limit) - 4}" text-anchor="end">${limit}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}">${g}</svg>`;
}
function rProgress() {
  const today = key(new Date()), s = S.settings;
  const k30 = [...Array(30)].map((_, i) => addDays(today, i - 29));
  const k14 = k30.slice(-14);
  const heat = k30.map(k => {
    const sc = score(peek(k), k);
    const bg = sc === null ? 'var(--in)' : `rgba(79,209,255,${.12 + sc * .88})`, info = derive().days[k];
    const sh = info && info.shielded;
    return `<div class="${sc ? 'f' : ''}" title="${k}${sc === null ? '' : ' · ' + Math.round(sc * 100) + '%'}${sh ? ' · saved by a shield' : ''}" style="background:${bg};${k === today ? 'outline:2px solid var(--blue)' : sh ? 'outline:2px solid var(--warn)' : ''}">${parse(k).getDate()}</div>`;
  }).join('');
  const wk = k30.slice(-7).filter(k => peek(k) && peek(k).wo && peek(k).wo.done).length;
  const totalWo = Object.values(S.days).filter(d => d.wo && d.wo.done).length;
  const perf30 = k30.filter(k => perfect(peek(k), k)).length;
  const hist = id => {
    const pick = w => {
      if (!w) return null;
      if (w[id] && w[id].sets.some(v => v !== '')) return w[id];
      const c = (w.cleared || []).filter(x => x.id === id); return c.length ? c[c.length - 1] : null;
    };
    const rows = Object.keys(S.days).sort().filter(k => pick(S.days[k].wo)).slice(-1)[0];
    if (!rows) return '<span class="muted">not logged</span>';
    const l = pick(S.days[rows].wo);
    return `${l.sets.map(v => v || '–').join(' / ')} <span class="muted">(Lv ${l.lv + 1}, ${parse(rows).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })})</span>`;
  };
  const G = derive(), xi = G.lvl, A = attrs(), job = JOBS[S.settings.job];
  const owned = TITLES.filter(t => G.titles.includes(t.id));
  const jobHTML = job ? `${job.name} <button class="x" data-click="pickJob('')">change</button>`
    : xi.lv < 10 ? 'None <span class="muted">(choose at level 10)</span>' : '<span class="warn">Choose below</span>';
  return `
  <div class="card"><h2>Status</h2>
    <div class="status">
      <div class="lvbig" style="grid-row:span 7"><div class="n">${xi.lv}</div><div class="l">LEVEL</div></div>
      <div class="kv"><span>Name:</span>${esc(S.settings.name || 'Player')}</div>
      <div class="kv"><span>Job:</span>${jobHTML}</div>
      <div class="kv"><span>Title:</span><select data-change="setTitle(this.value)" class="sel"><option value="">None</option>${owned.map(t => `<option value="${t.id}" ${S.settings.title === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>
      <div class="kv"><span>Rank:</span>${rank(xi.lv)}-Rank</div>
      <div class="kv"><span>Status:</span>${G.fatigued ? '<span class="bad">FATIGUED (XP ×0.5)</span>' : '<span class="ok">Normal</span>'}</div>
      <div class="kv"><span>Shields:</span>${G.shields} / 3 <span class="muted">(1 per 7 perfect days)</span></div>
      <div class="kv"><span>XP:</span>${xi.cur} / ${xi.need}<div class="bar"><i style="width:${xi.cur / xi.need * 100}%"></i></div></div>
    </div>
    ${xi.lv >= 10 && !job ? `<div class="jobs">${Object.entries(JOBS).map(([id, j]) => `<button class="job" data-click="pickJob('${id}')"><b>${j.name}</b><span>${j.desc}</span></button>`).join('')}</div>` : ''}
    <div class="attrs">${Object.entries(A).map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
    <p class="muted" style="margin:12px 0 0">STR/AGI/END grow with training levels and reps · VIT with water and sleep · INT with perfect days · DIS with your streak.${job ? ' ' + job.stat + ' grows 1.5× (' + job.name + ').' : ''}</p>
  </div>
  <div class="card"><h2>Titles · ${owned.length} / ${TITLES.length}</h2>
    <div class="achs">${TITLES.map(t => `<div class="ach ${G.titles.includes(t.id) ? 'on' : ''}"><b>${esc(t.name)}</b><span>${esc(t.req)}</span></div>`).join('')}</div>
  </div>
  <div class="card"><h2>Records</h2><div class="stats">
    <div><div class="big">${streak()}</div><div class="muted">perfect-day streak</div></div>
    <div><div class="big">${wk}</div><div class="muted">workouts this week</div></div>
    <div><div class="big">${perf30}</div><div class="muted">perfect days / 30</div></div>
  </div></div>
  <div class="card"><h2>30-Day Log</h2><div class="heat">${heat}</div>
    <p class="muted" style="margin:8px 0 0">Brighter = more goals done. Blue outline = today. Yellow outline = streak saved by a shield.</p></div>
  <div class="card"><h2>Sodium mg</h2>${chart(k14, k14.map(k => peek(k) ? tot(peek(k)).na : 0), s.sodiumMax, 'var(--blue)', true)}</div>
  <div class="card"><h2>Protein g</h2>${chart(k14, k14.map(k => peek(k) ? tot(peek(k)).pr : 0), pGoal(), 'var(--acc)', false)}</div>
  <div class="card"><h2>Added sugar g</h2>${chart(k14, k14.map(k => peek(k) ? tot(peek(k)).sg : 0), s.sugarMax, 'var(--warn)', true)}</div>
  <div class="card"><h2>Potassium mg</h2>${chart(k14, k14.map(k => peek(k) ? tot(peek(k)).k : 0), s.potassiumMin, '#7be3ff', false)}</div>
  <div class="card"><h2>Water ml</h2>${chart(k14, k14.map(k => peek(k) ? peek(k).water : 0), s.waterGoal, 'var(--blue)', false)}</div>
  <div class="card"><h2>Skills · ${totalWo} sessions</h2>
    <table><tr><th>Move</th><th>Current level</th><th>Last sets</th></tr>
    ${Object.entries(LADDERS).map(([id, L]) => `<tr><td>${L.name}</td><td>${esc(L.lv[S.levels[id]])} <span class="muted">(${S.levels[id] + 1}/${L.lv.length})</span></td><td>${hist(id)}</td></tr>`).join('')}
    </table></div>`;
}

/* ---------- settings ---------- */
function rSettings() {
  const s = S.settings;
  const num = (id, label, v, note) => `<tr><td>${label}${note ? `<div class="muted">${note}</div>` : ''}</td><td><input type="number" value="${v}" data-change="setS('${id}',+this.value)"></td></tr>`;
  return `
  <div class="card"><h2>Player</h2><div class="row"><span class="muted">Name</span><input type="text" value="${esc(s.name || 'Player')}" data-change="setS('name',this.value.trim()||'Player')" style="flex:1"></div></div>
  <div class="card"><h2>Targets</h2><p class="muted" style="margin-top:0">Changes count from today. Past days keep the targets they had, so old scores and your streak don't change.</p><table>
    ${num('sodiumMax', 'Sodium limit (mg)', s.sodiumMax, 'WHO: under 2000 mg (= 5 g salt)')}
    ${num('potassiumMin', 'Potassium minimum (mg)', s.potassiumMin, 'WHO: at least 3510 mg')}
    ${num('potassiumMax', 'Potassium maximum (mg)', s.potassiumMax)}
    ${num('bodyWeight', 'Body weight (kg)', s.bodyWeight)}
    ${num('proteinPerKg', 'Protein per kg body weight (g)', s.proteinPerKg, 'Goal today: ' + pGoal() + ' g. About 1.6 g/kg is a common target for building muscle.')}
    ${num('sugarMax', 'Added sugar limit (g)', s.sugarMax, 'WHO: under 10% of calories (about 50 g on 2000 kcal), ideally under 25 g')}
    ${num('waterGoal', 'Water goal (ml)', s.waterGoal)}
    ${num('glass', 'Glass size (ml)', s.glass)}
    ${num('mealGap', 'Hours between last heavy meal and bed', s.mealGap)}
    <tr><td>Bedtime</td><td><input type="time" value="${s.bedtime}" data-change="setS('bedtime',this.value)"></td></tr>
    <tr><td>Workout days</td><td>${DAYS.map((n, i) => `<label style="margin-right:6px;white-space:nowrap"><input type="checkbox" ${s.wdays.includes(i) ? 'checked' : ''} data-change="wday(${i})"> ${n}</label>`).join('')}</td></tr>
  </table></div>
  <div class="card"><h2>Habits</h2><p class="muted" style="margin-top:0">Adding or removing a habit counts from today. Past days are scored with the habits they had.</p>
    ${S.habits.map((h, i) => `<div class="habit"><span>${esc(h.name)}</span><button class="x" style="margin-left:auto" data-click="delHabit(${i})">✕</button></div>`).join('')}
    <div class="row" style="margin-top:8px"><input type="text" id="hn" placeholder="New habit" style="flex:1"><button class="pri" data-click="addHabit()">Add</button></div>
  </div>
  <div class="card"><h2>Quick Items</h2>
    ${S.presets.map((p, i) => `<div class="habit"><span>${esc(p.name)}</span><span class="muted">Na ${p.na} · K ${p.k} · Sugar ${p.sg || 0} · Prot ${p.pr || 0}</span><button class="x" style="margin-left:auto" data-click="delPreset(${i})">✕</button></div>`).join('')}
  </div>
  <div class="card"><h2>Workout Alarms</h2>
    ${IS_EXT ? '' : '<p class="sysmsg warn">Alarms only run in the Chrome extension. Settings here still sync to it.</p>'}
    <table>
    <tr><td>Alarms on</td><td><input type="checkbox" ${s.nagOn ? 'checked' : ''} data-change="setB('nagOn')"></td></tr>
    <tr><td>Active from<div class="muted">No alarms outside this range. Keep school hours out.</div></td><td><input type="time" value="${s.nagStart}" data-change="setS('nagStart',this.value)"> to <input type="time" value="${s.nagEnd}" data-change="setS('nagEnd',this.value)"></td></tr>
    <tr><td>Active days</td><td>${DAYS.map((n, i) => `<label style="margin-right:6px;white-space:nowrap"><input type="checkbox" ${s.nagDays.includes(i) ? 'checked' : ''} data-change="nday(${i})"> ${n}</label>`).join('')}</td></tr>
    ${num('nagMin', 'Minimum minutes between alarms', s.nagMin)}
    ${num('nagMax', 'Maximum minutes between alarms', s.nagMax, 'Each alarm lands at a random time in this gap.')}
    <tr><td>1-minute warning<div class="muted">Notification with a "postpone 30 min" button</div></td><td><input type="checkbox" ${s.nagWarn ? 'checked' : ''} data-change="setB('nagWarn')"></td></tr>
    <tr><td>Login greeting<div class="muted">System notice when Chrome starts (after boot / login)</div></td><td><input type="checkbox" ${s.greetOn ? 'checked' : ''} data-change="setB('greetOn')"></td></tr>
    <tr><td>Strict mode<div class="muted">Window jumps back to the front if you click away</div></td><td><input type="checkbox" ${s.nagStrict ? 'checked' : ''} data-change="setB('nagStrict')"></td></tr>
    ${Object.entries(NAG_EX).map(([id, e]) => `<tr><td><label><input type="checkbox" ${s.nagEx.includes(id) ? 'checked' : ''} data-change="nex('${id}')"> ${e.name}</label></td><td><input type="number" min="1" value="${s.nagReps[id]}" data-change="nrep('${id}',+this.value)"> ${e.unit}</td></tr>`).join('')}
    </table>
    <p class="muted" style="margin-bottom:0">Done = +15 XP · Skip = −20 XP · Snooze = 10 min, once per alarm.</p>
  </div>
  <div class="card"><h2>Lock the Fun</h2>
    ${IS_EXT ? '' : '<p class="sysmsg warn">Site blocking only works with the Chrome extension.</p>'}
    <table><tr><td>Lock on<div class="muted">While a penalty quest is not cleared, these sites are blocked in Chrome and Edge.</div></td><td><input type="checkbox" ${s.lockOn ? 'checked' : ''} data-change="setB('lockOn')"></td></tr></table>
    ${s.lockSites.map((x, i) => `<div class="habit"><span>${esc(x)}</span><button class="x" style="margin-left:auto" data-click="delLock(${i})">✕</button></div>`).join('') || '<p class="muted">No sites yet.</p>'}
    <div class="row" style="margin-top:8px"><input type="text" id="lk" placeholder="e.g. youtube.com" style="flex:1"><button class="pri" data-click="addLock()">Add</button></div>
    <p class="muted" style="margin-bottom:0">Websites only. Installed apps (the Roblox app, Android apps) can't be blocked from a browser extension.</p>
  </div>
  <div class="card"><h2>Optional Features</h2><table>
    <tr><td>Sound effects<div class="muted">Dings for quests, level ups and bosses, plus the surprise-quest alarm</div></td><td><input type="checkbox" ${s.soundOn ? 'checked' : ''} data-change="setB('soundOn')"></td></tr>
    <tr><td>System voice<div class="muted">Spoken login greeting, surprise quest alert and event announcements</div></td><td><input type="checkbox" ${s.voiceOn ? 'checked' : ''} data-change="setB('voiceOn')"> <button class="sm" data-click="testVoice()">Test</button></td></tr>
    <tr><td>Overlay mode<div class="muted">The greeting, and surprise quests when strict mode is off, appear as a see-through panel over the website you're on. Anywhere else (new tab, other apps) they open as a window like before.</div></td><td><input type="checkbox" ${s.overlayOn ? 'checked' : ''} data-change="setB('overlayOn')"> ${IS_EXT ? '<button class="sm" data-click="previewGreet()">Preview</button>' : ''}</td></tr>
    <tr><td>Camera rep counter<div class="muted">Surprise quests can count push-ups, squats and sit-ups with your webcam. Video never leaves your device. First use needs internet.</div></td><td><input type="checkbox" ${s.camOn ? 'checked' : ''} data-change="setB('camOn')"></td></tr>
    <tr><td>Photo Appraisal<div class="muted">Take a meal photo for the AI to estimate. The photo is sent to your AI provider.</div></td><td><input type="checkbox" ${s.photoOn ? 'checked' : ''} data-change="setB('photoOn')"></td></tr>
  </table></div>
  <div class="card"><h2>AI Appraisal</h2>
    <p class="muted" style="margin-top:0">Powers the Appraisal skill. The key stays in this browser only (never synced). Meal descriptions are sent to the provider you pick.</p>
    <table>
    <tr><td>Provider</td><td><select id="ai_p" style="font:inherit;color:#fff;background:var(--in);border:1px solid rgba(79,209,255,.4);padding:6px">
      <option value="gemini" ${AI.provider !== 'claude' ? 'selected' : ''}>Google Gemini (free tier)</option>
      <option value="claude" ${AI.provider === 'claude' ? 'selected' : ''}>Anthropic Claude (paid)</option></select></td></tr>
    <tr><td>API key<div class="muted">Gemini: aistudio.google.com → Get API key</div></td><td><input type="password" id="ai_k" value="${AI.key ? '••••••••' : ''}" placeholder="paste key" style="width:100%"></td></tr>
    <tr><td>Model<div class="muted">Leave empty to pick automatically</div></td><td><input type="text" id="ai_m" value="${esc(AI.model || '')}" placeholder="auto"></td></tr>
    </table>
    <div class="row" style="margin-top:10px"><button class="pri" data-click="aiSave()">Save</button>${AI.key ? '<button data-click="aiForget()" style="margin-left:auto">Remove key</button>' : ''}</div>
    <p class="muted" style="margin-bottom:0">${AI.key ? 'Ready' + (AI.model ? ' · model: ' + esc(AI.model) : '') : 'No key set.'}</p>
  </div>
  ${OVERLAY ? '' : fbCard()}
  <div class="card"><h2>GitHub Sync</h2>
    <p class="muted" style="margin-top:0">Saves everything to <b>data.json</b> in a <b>private</b> repo, so every device shares one save. The token stays in this browser only and is never put in the save file.</p>
    <table>
    <tr><td>GitHub username</td><td><input type="text" id="sy_o" value="${esc(SY.owner || '')}" placeholder="your-username"></td></tr>
    <tr><td>Private repo name</td><td><input type="text" id="sy_r" value="${esc(SY.repo || '')}" placeholder="tracker-data"></td></tr>
    <tr><td>Token<div class="muted">Fine-grained, only that repo, Contents: read and write</div></td><td><input type="password" id="sy_t" value="${SY.token ? '••••••••' : ''}" placeholder="github_pat_..." style="width:100%"></td></tr>
    </table>
    <div class="row" style="margin-top:10px"><button class="pri" data-click="syncSave()">Save &amp; sync</button><button data-click="sync()">Sync now</button>
      ${SY.token ? '<button data-click="syncOff()" style="margin-left:auto">Disconnect</button>' : ''}</div>
    <p class="muted" id="sy_st" style="margin-bottom:0">${syncText()}</p>
  </div>
  <div class="card"><h2>Backup</h2>
    <p class="muted" style="margin-top:0">Export a backup file, or move data without GitHub: Export here, Import on the other device.</p>
    <div class="row"><button class="pri" data-click="exp()">Export</button>
    <button data-click="pickFile()">Import</button><input type="file" id="impf" accept=".json" style="display:none" data-change="imp(this.files[0])">
    <button data-click="wipe()" style="margin-left:auto;color:var(--bad)">Reset everything</button></div>
  </div>`;
}
function setS(k, v) { if (v === '' || (typeof v === 'number' && !(v >= 0))) return; S.settings[k] = v; if (TKEYS.includes(k)) recordT(); save('s'); render(); }
function setB(k) { S.settings[k] = !S.settings[k]; save('s'); render(); }
function nday(i) { const w = S.settings.nagDays; const j = w.indexOf(i); j < 0 ? w.push(i) : w.splice(j, 1); w.sort(); save('s'); render(); }
function nex(id) { const w = S.settings.nagEx; const j = w.indexOf(id); j < 0 ? w.push(id) : w.splice(j, 1); save('s'); render(); }
function nrep(id, v) { if (!(v > 0)) return; S.settings.nagReps[id] = v; save('s'); render(); }
function pickFile() { $('#impf').click(); }
const host = v => String(v || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[\/?#].*$/, '').replace(/^www\./, '');
function addLock() {
  const h = host($('#lk').value);
  if (!h || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h)) { alertText('Type a site like youtube.com'); return; }
  if (location.hostname.endsWith(h)) { alertText("That would lock this tracker too, so it can't be added."); return; }
  if (!S.settings.lockSites.includes(h)) S.settings.lockSites.push(h);
  save('s'); render();
}
function delLock(i) { S.settings.lockSites.splice(i, 1); save('s'); render(); }
function wday(i) { const w = S.settings.wdays; const j = w.indexOf(i); j < 0 ? w.push(i) : w.splice(j, 1); w.sort(); save('s'); render(); }
function addHabit() { const n = $('#hn').value.trim(); if (!n) return; S.habits.push({ id: 'h' + Date.now(), name: n }); recordT(); save('s'); render(); }
function delHabit(i) { if (confirmText('Remove "' + S.habits[i].name + '"?')) { S.habits.splice(i, 1); recordT(); save('s'); render(); } }
function delPreset(i) { S.presets.splice(i, 1); save('s'); render(); }
function exp() {
  const b = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'progress-' + key(new Date()) + '.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function imp(f) {
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try { const o = JSON.parse(r.result); if (!o.days || !o.settings) throw 0; S = fill(o); save('s'); render(); alertText('Imported.'); }
    catch (e) { alertText('That file is not a tracker backup.'); }
  };
  r.readAsText(f);
}
function wipe() { if (confirmText('Delete ALL data? Export first if you want a backup.')) { S = JSON.parse(JSON.stringify(DEF)); S.su = Date.now(); save('s'); render(); } }
function confirmText(m) { try { return window.confirm(m); } catch (e) { return true; } }
function alertText(m) { try { window.alert(m); } catch (e) {} }


/* ---------- AI appraisal ---------- */
const AK = 'progress-tracker-ai';
let AI = {};
try { AI = JSON.parse(localStorage.getItem(AK)) || {}; } catch (e) {}
const AIQ = { text: '', items: null, busy: false, err: '', conf: '', note: '' };
function saveAI() { try { localStorage.setItem(AK, JSON.stringify(AI)); } catch (e) {} }
function aiSave() {
  const prov = $('#ai_p').value, k = $('#ai_k').value.trim();
  let m = $('#ai_m').value.trim();
  if (prov !== (AI.provider || 'gemini')) { m = ''; if (!(k && !k.startsWith('•'))) AI.key = ''; } // new provider: old model and key don't apply
  AI.provider = prov;
  if (k && !k.startsWith('•')) AI.key = k;
  AI.model = m || (prov === 'claude' ? 'claude-haiku-5-5' : '');
  saveAI(); render(); toast('SKILL ACQUIRED', 'Appraisal is ready.');
}
function aiForget() { AI = {}; saveAI(); render(); }
function aiPrompt(text, img) {
  return `You estimate nutrition for a food tracker used in Indonesia. ${img ? 'The user ate the meal shown in the photo.' + (text ? ' Their note: "' + text + '".' : '') : 'The user ate: "' + text + '".'}
Interpret Indonesian dish and brand names (e.g. nasi goreng, Indomie goreng, es teh manis, bakso) and assume typical Indonesian portions unless a portion is given.
Split it into distinct items. For each item estimate:
- na: sodium in mg
- k: potassium in mg
- pr: protein in grams
- sg: ADDED/FREE sugar in grams (sugar added by cook or manufacturer, syrups, honey, kecap manis, sweetened drinks, fruit juice). Do NOT count sugar naturally inside whole fruit, vegetables or plain milk.
Reply with JSON only, no other text:
{"items":[{"name":"...","portion":"...","na":0,"k":0,"sg":0,"pr":0}],"confidence":"low|medium|high","note":"one short sentence on the biggest uncertainty"}`;
}
async function geminiModels() {
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': AI.key } });
  if (!r.ok) throw new Error(r.status === 400 || r.status === 403 ? 'Gemini rejected the key' : 'Gemini error ' + r.status);
  const j = await r.json();
  const ver = n => (n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1] * 1;
  const list = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace('models/', ''))
    .filter(n => /^gemini-[\d.]+-flash/.test(n) && !/live|tts|audio|image|preview|exp|thinking/.test(n));
  // newest first; plain flash before flash-lite
  list.sort((a, b) => ver(b) - ver(a) || (/lite/.test(a) - /lite/.test(b)));
  return list;
}
async function callGemini(model, prompt, img) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': AI.key },
    body: JSON.stringify({ contents: [{ parts: img ? [{ inlineData: { mimeType: 'image/jpeg', data: img.split(',')[1] } }, { text: prompt }] : [{ text: prompt }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } })
  });
  if (!r.ok) { const e = new Error(r.status === 429 ? 'rate limit or no free quota for ' + model : r.status === 503 || r.status === 500 ? 'Gemini is overloaded right now (' + r.status + '), try again in a minute' : 'Gemini error ' + r.status); e.status = r.status; throw e; }
  const j = await r.json();
  const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  return parts.filter(p => !p.thought).map(p => p.text || '').join('');
}
async function callClaude(prompt, img) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': AI.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model: AI.model || 'claude-haiku-5-5', max_tokens: 800, messages: [{ role: 'user', content: img ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img.split(',')[1] } }, { type: 'text', text: prompt }] : prompt }] })
  });
  if (!r.ok) throw new Error(r.status === 401 ? 'Claude rejected the key' : 'Claude error ' + r.status);
  const j = await r.json();
  return (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
}
async function appraise() {
  const text = ($('#ai_in').value || '').trim();
  AIQ.text = text;
  const img = S.settings.photoOn ? AIQ.img : null;
  if (!text && !img) return;
  if (!AI.key) { AIQ.err = 'Set an AI key first: System tab → AI Appraisal.'; render(); return; }
  AIQ.busy = true; AIQ.err = ''; AIQ.items = null; render();
  try {
    const prompt = aiPrompt(text, img);
    let raw;
    if (AI.provider === 'claude') raw = await callClaude(prompt, img);
    else {
      const SOFT = [429, 403, 404, 500, 503];          // errors where another try or model may work
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const once = async m => {
        try { return await callGemini(m, prompt, img); }
        catch (e) { if (e.status === 503 || e.status === 500) { await wait(2500); return await callGemini(m, prompt, img); } throw e; }
      };
      let lastErr, tried = [];
      const attempt = async list => {
        for (const m of list) {
          if (tried.includes(m)) continue;
          tried.push(m);
          try { raw = await once(m); if (AI.model !== m) { AI.model = m; saveAI(); } return; }
          catch (e) { lastErr = e; if (!SOFT.includes(e.status)) throw e; }
        }
      };
      if (AI.model) await attempt([AI.model]);          // the model that worked last time
      if (raw === undefined) {                           // fall back to other available models
        const list = (await geminiModels()).slice(0, 5);
        if (!list.length && !lastErr) throw new Error('no usable Gemini model found for this key');
        await attempt(list);
      }
      if (raw === undefined) throw lastErr;
    }
    const json = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    const n = v => Math.max(0, Math.round((+v || 0) * 10) / 10);
    AIQ.items = (json.items || []).map(it => ({ name: String(it.name || 'item').slice(0, 60), portion: String(it.portion || '').slice(0, 60), na: Math.round(n(it.na)), k: Math.round(n(it.k)), sg: n(it.sg), pr: n(it.pr) }));
    AIQ.conf = json.confidence || ''; AIQ.note = String(json.note || '').replace(/\.+$/, '');
    if (!AIQ.items.length) AIQ.err = 'The AI returned nothing. Try describing the meal differently.';
  } catch (e) {
    AIQ.err = 'Appraisal failed: ' + (e instanceof SyntaxError ? 'the AI answer was not valid JSON, try again' : (e.message || e));
  }
  AIQ.busy = false; render();
}
function aiEdit(i, f, v) { if (AIQ.items[i] && v >= 0) AIQ.items[i][f] = v; }
function aiDrop(i) { AIQ.items.splice(i, 1); render(); }
function aiClear() { AIQ.items = null; AIQ.text = ''; AIQ.err = ''; AIQ.img = null; render(); }
function photoPick() { const el = $('#ai_ph'); if (el) el.click(); }
function photoClear() { AIQ.img = null; render(); }
function photoLoad(f) {                     // shrink to max 1024 px JPEG before sending
  if (!f) return;
  const fr = new FileReader();
  fr.onload = () => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1024 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      AIQ.text = ($('#ai_in') || {}).value || AIQ.text; AIQ.img = c.toDataURL('image/jpeg', 0.8); render();
    };
    im.onerror = () => { AIQ.err = 'Could not read that image.'; render(); };
    im.src = fr.result;
  };
  fr.readAsDataURL(f);
}
function aiAdd() {
  const d = day();
  AIQ.items.forEach(it => d.foods.push({ name: it.name + (it.portion ? ' (' + it.portion + ')' : ''), na: it.na, k: it.k, sg: it.sg, pr: it.pr, ai: 1 }));
  aiClear(); save('d'); render(); toast('ITEMS LOGGED', 'Appraisal results added.');
}

/* ---------- Google sign-in + live sync (Firebase) ----------
   Your save is one document, users/<your id>, that only you can read or write (Firestore rules). */
const FB_CFG = {
  apiKey: 'AIzaSyAPHE5E_lIoHH1pqF6lj3bzGILVbzSmJ2c',
  authDomain: 'system-tracker-3b004.firebaseapp.com',
  projectId: 'system-tracker-3b004',
  storageBucket: 'system-tracker-3b004.firebasestorage.app',
  messagingSenderId: '27594239686',
  appId: '1:27594239686:web:917e13bad08d43336af1c7'
};
const FB_URL = 'https://www.gstatic.com/firebasejs/13.4.0/';
const FBK = 'progress-tracker-google';            // remembers that this browser uses Google sign-in
const FB = { ready: null, user: null, msg: '', last: 0, lastJson: '', unsub: null };
function fbLoad() {
  if (FB.ready) return FB.ready;
  FB.ready = (async () => {
    const [A, U, F] = await Promise.all([import(FB_URL + 'firebase-app.js'), import(FB_URL + 'firebase-auth.js'), import(FB_URL + 'firebase-firestore.js')]);
    const app = A.initializeApp(FB_CFG);
    FB.U = U; FB.F = F; FB.auth = U.getAuth(app); FB.db = F.getFirestore(app);
    U.onAuthStateChanged(FB.auth, u => { FB.user = u; fbWatch(); render(); setSync(syncMsg); });
  })().catch(e => { FB.ready = null; FB.msg = 'Could not load Google sign-in (' + ((e && e.message) || e) + '). Check your internet.'; render(); });
  return FB.ready;
}
function fbErr(e) {
  const c = (e && e.code) || '';
  if (c.includes('unauthorized-domain')) return 'this website is not allowed yet: add zidansyam14.github.io under Authentication → Settings → Authorized domains';
  if (c.includes('popup-blocked')) return 'the sign-in pop-up was blocked. Allow pop-ups for this site and try again';
  if (c.includes('popup-closed') || c.includes('cancelled-popup')) return 'sign-in window was closed';
  if (c.includes('permission-denied')) return 'the database refused access: check the Firestore rules';
  const m = (e && e.message) || '';
  if (c.includes('not-found') || /does not exist|NOT_FOUND/i.test(m)) return 'the cloud database is not created yet: Firebase console → Build → Firestore Database → Create database (ID (default), Standard/Native)';
  if (c.includes('unavailable') || c.includes('network')) return navigator.onLine ? 'cannot reach the cloud database (if this keeps happening, check that Firestore Database is created in the Firebase console)' : 'offline, will sync when you are back online';
  return (e && e.message) || String(e);
}
async function fbSignIn() {
  FB.msg = 'Opening Google sign-in…'; render();
  try {
    await fbLoad();
    await FB.U.signInWithPopup(FB.auth, new FB.U.GoogleAuthProvider());
    try { localStorage.setItem(FBK, '1'); } catch (e) {}
    FB.msg = '';
  } catch (e) { FB.msg = 'Sign-in failed: ' + fbErr(e); }
  render();
}
async function fbSignOut() {
  if (!confirmText('Sign out of Google on this device? Your progress stays saved in this browser and in the cloud.')) return;
  try { await fbLoad(); await FB.U.signOut(FB.auth); } catch (e) {}
  try { localStorage.removeItem(FBK); } catch (e) {}
  FB.msg = 'Signed out.'; render();
}
function fbRef() { return FB.F.doc(FB.db, 'users', FB.user.uid); }
// live: when another device saves, merge it in here right away
function fbWatch() {
  if (FB.unsub) { FB.unsub(); FB.unsub = null; }
  if (!FB.user || OVERLAY) return;
  FB.unsub = FB.F.onSnapshot(fbRef(), snap => {
    if (snap.metadata.hasPendingWrites) return;                 // our own write echoing back
    const j = snap.exists() ? snap.data().json : null;
    if (!j) { fbPush(); if (typeof lbAsk === 'function') lbAsk(); return; }   // first sign-in: upload this save
    if (j === FB.lastJson) { FB.msg = 'Synced.'; FB.last = Date.now(); setSync(syncMsg); if (typeof lbAsk === 'function') lbAsk(); return; }
    let remote; try { remote = fill(JSON.parse(j)); } catch (e) { return; }
    const before = JSON.stringify(S);
    S = fill(merge(S, remote)); DV++;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    pushCfg(); pushSnap();
    const out = JSON.stringify(S);
    FB.lastJson = j; FB.msg = 'Synced.'; FB.last = Date.now();
    if (out !== before) render();
    if (out !== JSON.stringify(remote)) queueFb();              // we had something the cloud didn't
    setSync(syncMsg);
    if (typeof lbAsk === 'function') lbAsk();
  }, e => { FB.msg = 'Sync failed: ' + fbErr(e); setSync(syncMsg); render(); });
}
async function fbPush() {
  if (!FB.user || OVERLAY) return;
  try {
    const F = FB.F, ref = fbRef();
    await F.runTransaction(FB.db, async tx => {                  // read + merge + write in one step, so two devices can't overwrite each other
      const snap = await tx.get(ref);
      if (snap.exists() && snap.data().json) { S = fill(merge(S, fill(JSON.parse(snap.data().json)))); DV++; }
      const json = JSON.stringify(S);
      FB.lastJson = json;
      tx.set(ref, { json, updatedAt: F.serverTimestamp(), v: 1 });
    });
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    FB.msg = 'Synced.'; FB.last = Date.now(); render();
    if (typeof lbPublish === 'function') lbPublish();            // keep your leaderboard row current          // show anything merged in from the cloud
  } catch (e) { FB.msg = 'Sync failed: ' + fbErr(e); render(); }
  setSync(syncMsg);
}
let fbT = null;
function queueFb() { if (!FB.user || OVERLAY) return; clearTimeout(fbT); fbT = setTimeout(fbPush, 3000); }
function fbCard() {
  const when = FB.last ? ' Last sync: ' + new Date(FB.last).toLocaleTimeString() : '';
  return `<div class="card"><h2>Google Sign-in</h2>
    ${FB.user
      ? `<p class="sysmsg ok">Signed in as ${esc(FB.user.email || FB.user.displayName || 'Google user')}</p>
         <p class="muted" style="margin-top:0">Your save syncs live between every device where you're signed in. Sign in once per browser.</p>
         <div class="row"><button data-click="fbPush()">Sync now</button><button data-click="fbSignOut()" style="margin-left:auto">Sign out</button></div>`
      : `<p class="muted" style="margin-top:0">Sign in once on each device and your progress syncs by itself. No token needed. If you also use GitHub Sync below, both stay up to date.</p>
         <div class="row"><button class="pri" data-click="fbSignIn()">Sign in with Google</button></div>`}
    <p class="muted" style="margin-bottom:0">${esc(FB.msg || '')}${FB.user ? esc(when) : ''}</p>
  </div>`;
}

/* ---------- GitHub sync ---------- */
const SK = 'progress-tracker-sync';
let SY = {};
try { SY = JSON.parse(localStorage.getItem(SK)) || {}; } catch (e) {}
function saveSY() { try { localStorage.setItem(SK, JSON.stringify(SY)); } catch (e) {} }
let syncMsg = '', syncing = false, pushT = null;
function syncText() {
  if (!SY.token) return 'Not connected.';
  return (syncMsg || 'Connected.') + (SY.last ? ' Last sync: ' + new Date(SY.last).toLocaleString() : '');
}
function setSync(m) {
  syncMsg = m; const el = $('#sy_st'); if (el) el.textContent = syncText();
  const dot = $('#syncdot'); if (dot) { dot.className = /fail|error/i.test(m) ? 'bad' : syncing ? 'warn' : 'ok'; dot.title = syncText(); dot.style.display = SY.token || FB.user ? '' : 'none'; if (FB.user && !SY.token) { dot.className = /fail/i.test(FB.msg) ? 'bad' : 'ok'; dot.title = 'Google sync: ' + (FB.msg || 'on'); } }
}
const b64e = str => btoa(unescape(encodeURIComponent(str)));
const b64d = str => decodeURIComponent(escape(atob(str.replace(/\s/g, ''))));
function ghUrl() { return `https://api.github.com/repos/${encodeURIComponent(SY.owner)}/${encodeURIComponent(SY.repo)}/contents/data.json`; }
async function gh(method, body) {
  return fetch(ghUrl(), { method, cache: 'no-store', headers: { Authorization: 'Bearer ' + SY.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, body: body ? JSON.stringify(body) : undefined });
}
function merge(a, b) {
  const o = JSON.parse(JSON.stringify((b.su || 0) > (a.su || 0) ? b : a));
  o.days = {};
  new Set([...Object.keys(a.days || {}), ...Object.keys(b.days || {})]).forEach(k => {
    const x = (a.days || {})[k], y = (b.days || {})[k];
    o.days[k] = !x ? y : !y ? x : ((y.u || 0) > (x.u || 0) ? y : x);
  });
  o.maxLv = {};
  for (const id in LADDERS) o.maxLv[id] = Math.max(((a.maxLv || {})[id]) || 0, ((b.maxLv || {})[id]) || 0);
  o.seenLv = Math.max(a.seenLv || 1, b.seenLv || 1);
  o.qdone = [a.qdone || '', b.qdone || ''].sort().pop();
  o.seenBoss = [a.seenBoss || '', b.seenBoss || ''].sort().pop();
  o.seenT = [...new Set([...(a.seenT || []), ...(b.seenT || [])])];
  // keep dated targets from both sides (same start date: the newer settings win)
  const newer = (b.su || 0) > (a.su || 0) ? b : a, older = newer === a ? b : a, th = {};
  (older.tHist || []).forEach(e => { th[e.from] = e; }); (newer.tHist || []).forEach(e => { th[e.from] = e; });
  o.tHist = Object.values(th).sort((x, y) => (x.from < y.from ? -1 : 1));
  return o;
}
function fill(o) {
  for (const k in DEF) if (o[k] === undefined) o[k] = JSON.parse(JSON.stringify(DEF[k]));
  for (const k in DEF.settings) if (o.settings[k] === undefined) o.settings[k] = JSON.parse(JSON.stringify(DEF.settings[k]));
  for (const k in DEF.levels) if (o.levels[k] === undefined) o.levels[k] = 0;
  if (!o.maxLv) o.maxLv = Object.assign({}, o.levels);
  return o;
}
async function sync() {
  if (OVERLAY) return;
  if (!SY.token || !SY.owner || !SY.repo || syncing) return;
  syncing = true; setSync('Syncing…');
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const r = await gh('GET');
      let remote = null, sha;
      if (r.status === 404) remote = null;
      else if (!r.ok) throw new Error(r.status === 401 ? 'token rejected (401)' : r.status === 403 ? 'token has no access (403)' : 'GitHub error ' + r.status);
      else { const j = await r.json(); sha = j.sha; remote = JSON.parse(b64d(j.content)); }
      const before = JSON.stringify(S);
      if (remote) { S = fill(merge(S, remote)); DV++; }
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
      pushCfg();
      const out = JSON.stringify(S);
      if (remote && out === JSON.stringify(fill(remote))) { finishSync(before !== out); return; }
      const w = await gh('PUT', { message: 'sync ' + new Date().toISOString(), content: b64e(out), sha });
      if (w.ok) { finishSync(before !== out); return; }
      if (w.status !== 409 && w.status !== 422) throw new Error(w.status === 403 ? 'token cannot write (403)' : 'GitHub error ' + w.status);
    }
    throw new Error('kept conflicting, try again');
  } catch (e) { syncing = false; setSync(navigator.onLine === false ? 'Offline. Will sync when you are back online.' : 'Sync failed: ' + (e.message || e)); }
}
function finishSync(changed) {
  syncing = false; SY.last = Date.now(); saveSY(); setSync('Synced.');
  if (changed) render();
}
function queuePush() { queueFb(); if (!SY.token) return; clearTimeout(pushT); pushT = setTimeout(sync, 20000); }
function syncSave() {
  SY.owner = $('#sy_o').value.trim(); SY.repo = $('#sy_r').value.trim();
  const t = $('#sy_t').value.trim(); if (t && !t.startsWith('•')) SY.token = t;
  if (!SY.owner || !SY.repo || !SY.token) { setSync('Fill in all three fields.'); return; }
  saveSY(); render(); sync();
}
function syncOff() { SY = {}; saveSY(); syncMsg = ''; render(); setSync(''); }
// push pending changes before the page goes away; pull when it comes back
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (pushT) { clearTimeout(pushT); pushT = null; sync(); } } else sync(); });
setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 5 * 60 * 1000);

/* ---------- event wiring (no inline JS, so it also runs as a Chrome extension) ---------- */
function argList(str) {
  const out = []; let cur = '', q = false;
  for (const ch of str) { if (ch === "'") q = !q; if (ch === ',' && !q) { out.push(cur.trim()); cur = ''; } else cur += ch; }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function argVal(a, el) {
  if (/^'.*'$/.test(a)) return a.slice(1, -1);
  if (/^-?\d+(\.\d+)?$/.test(a)) return +a;
  if (a === 'this.value') return el.value;
  if (a === '+this.value') return +el.value;
  if (a === 'this.files[0]') return el.files[0];
  if (a === "this.value.trim()||'Player'") return el.value.trim() || 'Player';
  return undefined;
}
function callAttr(el, code) {
  const m = code.match(/^(\w+)\((.*)\)$/); if (!m || typeof window[m[1]] !== 'function') return;
  window[m[1]](...argList(m[2]).map(a => argVal(a, el)));
}
document.addEventListener('click', e => { const el = e.target.closest('[data-click]'); if (el) callAttr(el, el.dataset.click); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'ai_in') appraise(); });
document.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el) callAttr(el, el.dataset.change); });

render();
setSync('');
sync();
READY.then(() => { if (!OVERLAY) render(); });
if (!OVERLAY) pushCfg();   // tell the extension the current alarm settings
// offline copy of the site (also used by the extension's quest and greeting windows)
try { if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js'); } catch (e) {}
window.addEventListener('online', () => { sync(); if (FB.user) fbPush(); });
try { if (!OVERLAY && localStorage.getItem(FBK) === '1') fbLoad(); } catch (e) {}
// another window (quest, greeting, lock page) saved: reload the data so this page never overwrites it
window.addEventListener('storage', e => {
  if (e.key === KEY && e.newValue) { try { S = fill(JSON.parse(e.newValue)); DV++; render(); pushLock(); } catch (err) {} }
  if (e.key === SK) { try { SY = JSON.parse(e.newValue) || {}; } catch (err) {} }
  if (e.key === AK) { try { AI = JSON.parse(e.newValue) || {}; } catch (err) {} }
});
let dayNow = key(new Date());
setInterval(() => {                           // past midnight: move to the new day
  const k = key(new Date());
  if (k !== dayNow) { if (cur === dayNow) cur = k; dayNow = k; render(); pushLock(); }
}, 60000);
pushLock();
