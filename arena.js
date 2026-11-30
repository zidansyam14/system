// SYSTEM Arena: camera check + practice duel vs "Shadow" (HP bars).
// Runs in its own full-screen layer so the camera video survives the tracker re-drawing itself.
const ARENA = {
  HP: 100, TIME: 90, DMG: 5,
  PACE: { easy: 12, normal: 20, hard: 30 },      // Shadow reps per minute
  pref: { ex: 'push', pace: 'normal' },
  m: null                                         // the running match
};
try { Object.assign(ARENA.pref, JSON.parse(localStorage.getItem('progress-tracker-arena')) || {}); } catch (e) {}
const ARENA_EX = { push: 'Push-ups', squat: 'Squats', situp: 'Sit-ups' };

function rArena() {
  const P = ARENA.pref, today = (peek(key(new Date())) || {}).arena || [], wins = today.filter(a => a.win).length;
  const best = Object.values(S.days).reduce((b, d) => Math.max(b, ...(d.arena || []).map(a => +a.reps || 0)), 0);
  return `
  <div class="card"><h2>Arena</h2>
    <p class="sysmsg">Fight with real reps. Your camera counts them; every rep hits your opponent.</p>
    <table>
      <tr><td>Exercise</td><td>${Object.entries(ARENA_EX).map(([id, n]) => `<label style="margin-right:10px;white-space:nowrap"><input type="radio" name="aex" ${P.ex === id ? 'checked' : ''} data-change="arenaPref('ex','${id}')"> ${n}</label>`).join('')}</td></tr>
      <tr><td>Shadow pace</td><td>${Object.entries(ARENA.PACE).map(([id, r]) => `<label style="margin-right:10px;white-space:nowrap"><input type="radio" name="apace" ${P.pace === id ? 'checked' : ''} data-change="arenaPref('pace','${id}')"> ${id[0].toUpperCase() + id.slice(1)} (${r}/min)</label>`).join('')}</td></tr>
    </table>
    <div class="row" style="margin-top:12px">
      <button class="pri" data-click="arenaStart('shadow')">⚔ Practice vs Shadow</button>
      <button data-click="arenaStart('check')">📷 Camera check</button>
    </div>
    <p class="muted" style="margin-bottom:0">Today: ${today.length} match${today.length === 1 ? '' : 'es'}, ${wins} win${wins === 1 ? '' : 's'} (wins give +10 XP, up to 3 a day) · Best: ${best} reps</p>
  </div>
  <div class="card"><h2>Rules</h2>
    <ul class="tips">
      <li>Both start with ${ARENA.HP} HP. Each of your reps deals ${ARENA.DMG} damage, more with a combo (reps less than 2.2 s apart): ×3 combo = 6, ×6 combo = 7.</li>
      <li>Shadow keeps a steady pace and deals ${ARENA.DMG} per rep. Hit 0 HP and you lose. After ${ARENA.TIME} s, more HP left wins.</li>
      <li>Camera: put the device to your side, whole body in frame, good light. Video stays on your device.</li>
      <li>Run <b>Camera check</b> first. If it misses or double-counts reps, tell me the angle numbers it shows and I'll tune it.</li>
      <li>Online 1v1 duels come next, using this same counter.</li>
    </ul>
  </div>`;
}
function arenaPref(k, v) { ARENA.pref[k] = v; try { localStorage.setItem('progress-tracker-arena', JSON.stringify(ARENA.pref)); } catch (e) {} render(); }

function arenaLayer() {
  let el = document.getElementById('arenaLayer');
  if (!el) { el = document.createElement('div'); el.id = 'arenaLayer'; document.body.appendChild(el); }
  return el;
}
function arenaStart(mode) {
  const ex = ARENA.pref.ex;
  ARENA.m = { mode, ex, hp: ARENA.HP, ehp: ARENA.HP, reps: 0, ereps: 0, combo: 0, maxCombo: 0, last: 0, left: ARENA.TIME,
    phase: 'setup', cam: false, manual: false, timers: [], ended: false };
  const el = arenaLayer();
  el.innerHTML = `
    <div class="ar-top">
      ${mode === 'shadow' ? `
      <div class="ar-side"><div class="ar-name">YOU</div><div class="ar-bar"><i id="arHp"></i></div><div class="ar-hp" id="arHpT">${ARENA.HP}</div></div>
      <div class="ar-mid"><div class="ar-time" id="arTime">${ARENA.TIME}</div><div class="muted">${ARENA_EX[ex]}</div></div>
      <div class="ar-side ar-r"><div class="ar-name">SHADOW · ${ARENA.pref.pace.toUpperCase()}</div><div class="ar-bar"><i id="arEhp"></i></div><div class="ar-hp" id="arEhpT">${ARENA.HP}</div></div>`
      : `<div class="ar-mid" style="flex:1"><div class="ar-time">CAMERA CHECK</div><div class="muted">${ARENA_EX[ex]} · do a few slow reps</div></div>`}
    </div>
    <div class="ar-stage">
      <video id="arVid" playsinline muted></video>
      <div class="ar-count" id="arCount">0</div>
      <div class="ar-combo" id="arCombo"></div>
      <div class="ar-center" id="arCenter">Starting camera…</div>
    </div>
    <p class="ar-status" id="arStatus"></p>
    <div class="row" style="justify-content:center;gap:10px">
      <button id="arManual" style="display:none">+1 rep (no camera)</button>
      <button id="arQuit">${mode === 'shadow' ? 'Give up' : 'Close'}</button>
    </div>`;
  el.classList.add('on');
  document.getElementById('arQuit').onclick = () => arenaEnd(mode === 'shadow' ? 'quit' : 'close');
  document.getElementById('arManual').onclick = () => arenaRep();
  arenaPaint();
  camStart(ex, document.getElementById('arVid'), arenaRep, msg => {
    const st = document.getElementById('arStatus'); if (st) st.textContent = msg;
  }).then(ok => {
    if (!ARENA.m || ARENA.m.ended) return;
    ARENA.m.cam = ok;
    if (!ok) {                                   // no camera: allow tapping so the mode can still be tried
      ARENA.m.manual = true;
      document.getElementById('arManual').style.display = '';
      document.getElementById('arVid').style.display = 'none';
    }
    if (mode === 'shadow') arenaCountdown(); else document.getElementById('arCenter').textContent = '';
  });
}
function arenaCountdown() {
  const m = ARENA.m, c = document.getElementById('arCenter');
  let n = 3; m.phase = 'count';
  const step = () => {
    if (!ARENA.m || m.ended) return;
    if (n > 0) { c.textContent = n; sfx('tick'); n--; m.timers.push(setTimeout(step, 1000)); return; }
    c.textContent = 'FIGHT!'; sfx('levelup'); m.phase = 'fight';
    m.timers.push(setTimeout(() => { if (c.textContent === 'FIGHT!') c.textContent = ''; }, 900));
    m.clock = setInterval(() => { m.left--; arenaPaint(); if (m.left <= 0) arenaEnd('time'); }, 1000);
    arenaShadowNext();
  };
  step();
}
function arenaShadowNext() {
  const m = ARENA.m; if (!m || m.ended || m.phase !== 'fight') return;
  const rpm = ARENA.PACE[ARENA.pref.pace] || 20, wait = (60 / rpm) * (0.8 + Math.random() * 0.4) * 1000;
  m.timers.push(setTimeout(() => {
    if (!ARENA.m || m.ended || m.phase !== 'fight') return;
    m.ereps++; m.hp = Math.max(0, m.hp - ARENA.DMG); arenaHit('arHp');
    arenaPaint();
    if (m.hp <= 0) return arenaEnd('ko');
    arenaShadowNext();
  }, wait));
}
function arenaRep() {
  const m = ARENA.m; if (!m || m.ended) return;
  const now = performance.now();
  if (m.mode === 'check') { m.reps++; sfx('tick'); arenaPaint(); return; }
  if (m.phase !== 'fight') return;               // reps before "FIGHT!" don't count
  m.combo = now - m.last < 2200 ? m.combo + 1 : 1; m.last = now; m.maxCombo = Math.max(m.maxCombo, m.combo);
  const dmg = ARENA.DMG + (m.combo >= 6 ? 2 : m.combo >= 3 ? 1 : 0);
  m.reps++; m.ehp = Math.max(0, m.ehp - dmg); sfx('tick'); arenaHit('arEhp');
  arenaPaint();
  if (m.ehp <= 0) arenaEnd('ko');
}
function arenaHit(id) { const b = document.getElementById(id); if (!b) return; b.parentNode.classList.remove('hit'); void b.offsetWidth; b.parentNode.classList.add('hit'); }
function arenaPaint() {
  const m = ARENA.m; if (!m) return;
  const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  set('arCount', m.reps);
  set('arCombo', m.combo >= 3 && m.mode === 'shadow' ? 'COMBO ×' + m.combo : '');
  if (m.mode !== 'shadow') return;
  set('arTime', m.left); set('arHpT', m.hp); set('arEhpT', m.ehp);
  const hp = document.getElementById('arHp'), eh = document.getElementById('arEhp');
  if (hp) { hp.style.width = (m.hp / ARENA.HP * 100) + '%'; hp.classList.toggle('low', m.hp <= 30); }
  if (eh) eh.style.width = (m.ehp / ARENA.HP * 100) + '%';
}
function arenaEnd(why) {
  const m = ARENA.m; if (!m || m.ended) return;
  if (why === 'quit' && m.phase !== 'fight') why = 'close';   // left before the fight started: nothing to record
  m.ended = true; m.phase = 'over';
  clearInterval(m.clock); m.timers.forEach(clearTimeout);
  camStop();
  const el = arenaLayer();
  if (why === 'close') { el.classList.remove('on'); el.innerHTML = ''; ARENA.m = null; render(); return; }
  const win = why !== 'quit' && (m.ehp <= 0 || (why === 'time' && m.hp > m.ehp));
  const draw = why === 'time' && m.hp === m.ehp;
  // save the match into today's log (counts toward reps, bosses, titles; wins give XP)
  const tk = key(new Date()), d = day(tk);
  d.arena = d.arena || [];
  d.arena.push({ t: Date.now(), mode: 'shadow', ex: m.ex, pace: ARENA.pref.pace, reps: m.reps, maxCombo: m.maxCombo, win, draw, cam: m.cam, hp: m.hp, ehp: m.ehp });
  const wasCur = cur; cur = tk; save('d'); cur = wasCur;
  const xpNote = win ? (d.arena.filter(a => a.win).length <= 3 ? '+10 XP' : 'no XP (3 wins today already)') : '';
  const title = win ? 'VICTORY' : draw ? 'DRAW' : 'DEFEAT';
  document.getElementById('arCenter').innerHTML = `<div class="ar-result ${win ? 'ok' : draw ? '' : 'bad'}">${title}</div>
    <div class="ar-sum">${m.reps} ${ARENA_EX[m.ex].toLowerCase()} · best combo ×${m.maxCombo} · Shadow did ${m.ereps}${xpNote ? ' · ' + xpNote : ''}${m.manual ? ' · counted by tapping' : ''}</div>`;
  sfx(win ? 'levelup' : 'penalty');
  const q = document.getElementById('arQuit'); q.textContent = 'Close';
  q.onclick = () => { el.classList.remove('on'); el.innerHTML = ''; ARENA.m = null; render(); };
  const man = document.getElementById('arManual'); man.textContent = 'Rematch'; man.style.display = '';
  man.onclick = () => arenaStart('shadow');
}

/* ---------- Leaderboard ----------
   Opt-in. One public row per player: board/<uid> = nickname + a few stats. Signed-in users can read it;
   only you can write your row (Firestore rules). Stats come from your own save, so it is honour-based. */
const LB = { sort: 'lv', rows: null, at: 0, loading: false, msg: '', lastSent: '' };
const LB_SORTS = { lv: 'Level', streak: 'Streak', wins: 'Arena wins', push: 'Push-ups' };
function lbRow() {
  const R = derive(), t = (typeof TITLES !== 'undefined' ? TITLES : []).find(x => x.id === S.settings.title);
  return { name: String(S.settings.lbName || '').slice(0, 16), lv: R.lvl.lv | 0, xp: Math.floor(R.xp), streak: R.streak | 0,
    best: R.maxStreak | 0, wins: (R.arenaWins || 0) | 0, push: Math.floor(R.push || 0),
    title: t ? t.name : '', job: (JOBS[S.settings.job] || {}).name || '' };
}
async function lbPublish(force) {
  if (!FB.user || OVERLAY || !S.settings.lbOn || !S.settings.lbName) return;
  const row = lbRow(), sig = JSON.stringify(row);
  if (!force && sig === LB.lastSent) return;
  try {
    await FB.F.setDoc(FB.F.doc(FB.db, 'board', FB.user.uid), Object.assign(row, { updatedAt: FB.F.serverTimestamp() }));
    LB.lastSent = sig; LB.msg = '';
  } catch (e) { LB.msg = 'Could not update your row: ' + lbErr(e); render(); }
}
function lbErr(e) {
  return String((e && e.code) || '').includes('permission-denied')
    ? 'the database refused it. Make sure the new leaderboard rules are published in Firebase (Firestore → Rules)'
    : fbErr(e);
}
async function lbJoin() {
  const v = (document.getElementById('lbName') || {}).value || '';
  const name = v.trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 16) { LB.msg = 'Nickname must be 2 to 16 characters.'; render(); return; }
  if (lbReserved(name) && !(await lbIsOwner())) { LB.msg = '"Player" is reserved. Pick another name.'; render(); return; }
  S.settings.lbName = name; S.settings.lbOn = true; save('s');
  LB.msg = 'Joining…'; render();
  await lbPublish(true); if (!LB.msg.startsWith('Could')) LB.msg = 'You are on the board.';
  lbLoad(true);
}
async function lbLeave() {
  if (!confirmText('Remove yourself from the leaderboard? You can join again any time.')) return;
  S.settings.lbOn = false; save('s');
  try { await FB.F.deleteDoc(FB.F.doc(FB.db, 'board', FB.user.uid)); LB.msg = 'Removed from the board.'; } catch (e) { LB.msg = 'Could not remove: ' + lbErr(e); }
  LB.lastSent = ''; lbLoad(true);
}
function lbSort(s) { LB.sort = s; lbLoad(true); }
async function lbLoad(force) {
  if (!FB.user || LB.loading) return;
  if (!force && LB.rows && Date.now() - LB.at < 60000) return;
  LB.loading = true; render();
  try {
    const F = FB.F, q = F.query(F.collection(FB.db, 'board'), F.orderBy(LB.sort, 'desc'), F.limit(50));
    const snap = await F.getDocs(q);
    LB.rows = snap.docs.map(d => Object.assign({ id: d.id }, d.data())); LB.at = Date.now();
  } catch (e) { LB.rows = null; LB.msg = 'Could not load the board: ' + lbErr(e); }
  LB.loading = false; render();
}
function rRanking() {
  if (!FB.user) return `<div class="card"><h2>Leaderboard</h2><p class="muted" style="margin:0">Sign in with Google in the System tab to see the rankings.</p></div>`;
  setTimeout(() => lbLoad(false), 0);
  const me = FB.user.uid, on = S.settings.lbOn && S.settings.lbName;
  const val = r => LB.sort === 'lv' ? `Lv ${r.lv}` : LB.sort === 'streak' ? `${r.streak} days` : LB.sort === 'wins' ? `${r.wins} wins` : `${r.push} reps`;
  const rows = (LB.rows || []).map((r, i) => `<tr${r.id === me ? ' class="lb-me"' : ''}><td>${i + 1}</td><td><b>${esc(r.name || '?')}</b>${r.title ? `<div class="muted" style="font-size:12px">${esc(r.title)}${r.job ? ' · ' + esc(r.job) : ''}</div>` : r.job ? `<div class="muted" style="font-size:12px">${esc(r.job)}</div>` : ''}</td><td style="text-align:right">${val(r)}</td></tr>`).join('');
  return `<div class="card"><h2>Leaderboard</h2>
    ${on
      ? `<p class="muted" style="margin-top:0">You appear as <b>${esc(S.settings.lbName)}</b>. Your row updates whenever you sync. <button data-click="lbAsk(1)" style="padding:2px 8px">Change name</button> <button data-click="lbLeave()" style="padding:2px 8px">Leave</button></p>`
      : `<p class="muted" style="margin-top:0">Pick a nickname to join. Only the nickname, level, streak, arena wins, push-up total, title and job are shown. Never your email.</p>
         <div class="row"><input type="text" id="lbName" maxlength="16" placeholder="Nickname" value="${esc(S.settings.lbName || '')}" style="max-width:200px"><button class="pri" data-click="lbJoin()">Join</button></div>`}
    <div class="row" style="margin:10px 0">${Object.entries(LB_SORTS).map(([k, n]) => `<button class="${LB.sort === k ? 'pri' : ''}" data-click="lbSort('${k}')">${n}</button>`).join('')}<button data-click="lbLoad(true)" style="margin-left:auto">↻</button></div>
    ${LB.loading && !LB.rows ? '<p class="muted">Loading…</p>' : LB.rows && LB.rows.length ? `<table class="lb">${rows}</table>` : LB.rows ? '<p class="muted">Nobody on the board yet. Be the first.</p>' : ''}
    ${LB.msg ? `<p class="muted" style="margin-bottom:0">${esc(LB.msg)}</p>` : ''}
  </div>`;
}

/* first Google sign-in: ask for the Player's name (used for the greeting and the Ranking board) */
let lbAsked = false;
// the owner's account gets the reserved name "Player" (fingerprint of the email, not the email itself)
const OWNER_H = 'ee401128f1c7efbb3e614f2fcfd206314f40c1e30f20e178b38df56a25bdc2f6';
async function lbIsOwner() {
  try {
    const e = String((FB.user && FB.user.email) || '').trim().toLowerCase(); if (!e) return false;
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(e));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') === OWNER_H;
  } catch (e) { return false; }
}
const lbReserved = n => n.trim().toLowerCase() === 'player';
async function lbAsk(force) {
  if (!force && (lbAsked || !FB.user || OVERLAY)) return;
  lbAsked = true;
  if (!force && await lbIsOwner()) {                       // owner: no prompt, always "Player"
    if (!S.settings.ownerSet) {                              // once; after that "Change name" is respected
      S.settings.lbName = 'Player'; S.settings.lbOn = true; S.settings.lbAskDone = true; S.settings.ownerSet = true;
      if (!S.settings.name) S.settings.name = 'Player';
      save('s'); await lbPublish(true); LB.rows = null; render();
    }
    return;
  }
  if (!force && (S.settings.lbName || S.settings.lbAskDone)) return;
  const guess = S.settings.name && S.settings.name !== 'Player' ? S.settings.name : '';
  let el = document.getElementById('nameAsk');
  if (!el) { el = document.createElement('div'); el.id = 'nameAsk'; document.body.appendChild(el); }
  el.innerHTML = `<div class="card na-box">
    <h2>${force ? 'Change Name' : 'Player Registration'}</h2>
    <p class="sysmsg">The System requires your name, Player.</p>
    <input type="text" id="naName" maxlength="16" placeholder="Your name" value="${esc(String(guess || '').slice(0, 16))}">
    <label class="na-chk"><input type="checkbox" id="naShow" ${force && !S.settings.lbOn ? '' : 'checked'}> Show me on the Ranking board</label>
    <p class="muted" id="naMsg" style="min-height:18px;margin:6px 0">Others only see this name and your stats, never your email.</p>
    <div class="row"><button class="pri" id="naOk">Confirm</button><button id="naSkip" style="margin-left:auto">Later</button></div>
  </div>`;
  el.classList.add('on'); sfx('alert');
  const inp = document.getElementById('naName'); setTimeout(() => inp.focus(), 50);
  const close = () => { el.classList.remove('on'); el.innerHTML = ''; };
  document.getElementById('naSkip').onclick = () => { S.settings.lbAskDone = true; save('s'); close(); };
  const ok = async () => {
    const name = inp.value.trim().replace(/\s+/g, ' ');
    if (name.length < 2 || name.length > 16) { document.getElementById('naMsg').textContent = 'Name must be 2 to 16 characters.'; return; }
    if (lbReserved(name) && !(await lbIsOwner())) { document.getElementById('naMsg').textContent = '"Player" is reserved. Pick another name.'; return; }
    S.settings.name = name; S.settings.lbName = name; S.settings.lbOn = document.getElementById('naShow').checked; S.settings.lbAskDone = true;
    save('s'); close();
    if (S.settings.lbOn) { await lbPublish(true); LB.rows = null; }
    else if (FB.user) { try { await FB.F.deleteDoc(FB.F.doc(FB.db, 'board', FB.user.uid)); } catch (e) {} LB.lastSent = ''; LB.rows = null; }
    if (!force) toast('REGISTERED', 'Welcome, Player ' + name + '.', 'levelup');
    render();
  };
  document.getElementById('naOk').onclick = ok;
  inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
}
