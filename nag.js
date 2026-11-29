// Surprise quest window. Uses S, day, save, sync, NAG_EX from app.js.
READY.then(() => {
const pool = S.settings.nagEx.filter(id => NAG_EX[id]);
// your job class makes its exercises 3× more likely
const JOB = JOBS[S.settings.job], weight = id => JOB && JOB.ex.includes(id) ? 3 : 1;
function pickEx() {
  if (!pool.length) return 'push';
  let r = Math.random() * pool.reduce((a, id) => a + weight(id), 0);
  for (const id of pool) { r -= weight(id); if (r < 0) return id; }
  return pool[pool.length - 1];
}
window.pickEx = pickEx;   // handy for testing
const EX = pickEx();
const E = NAG_EX[EX], GOAL = Math.max(1, +S.settings.nagReps[EX] || 10), TIMED = E.unit === 'sec';
const MIN_MS = TIMED ? 0 : GOAL * 1500;        // can't press Done faster than ~1.5 s per rep
const t0 = Date.now();
let count = 0, left = GOAL, running = false, iv = null, closing = false, snoozed = false, camOn = false;
const CAN_CAM = S.settings.camOn && !TIMED && ['push', 'squat', 'situp'].includes(EX);
const FAT = derive().fatigued;

function q() {
  const elapsedOk = Date.now() - t0 >= MIN_MS;
  const ready = TIMED ? left <= 0 : count >= GOAL && elapsedOk;
  const pct = TIMED ? (GOAL - left) / GOAL * 100 : Math.min(100, count / GOAL * 100);
  document.getElementById('q').innerHTML = `
    <p class="sysmsg">A <b>surprise quest</b> has arrived.</p>
    <div class="goal">${TIMED ? 'Hold a plank' : GOAL + ' × ' + esc(E.label())}</div>
    <div class="count">${TIMED ? left + '<small>s</small>' : count + '<small>/' + GOAL + '</small>'}</div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    ${TIMED
      ? `<button class="huge pri" id="b_main" ${running || left <= 0 ? 'disabled' : ''}>${left <= 0 ? 'Time!' : running ? 'Hold it…' : 'Start ' + GOAL + ' s'}</button>`
      : `<button class="huge pri" id="b_main" ${count >= GOAL ? 'disabled' : ''}>+1 rep <span class="muted">(space)</span></button>`}
    <button class="huge" id="b_done" ${ready ? '' : 'disabled'}>Quest complete</button>
    <div class="row">
      ${snoozed ? '' : '<button class="sm" id="b_snooze">Snooze 10 min</button>'}
      <button class="sm" id="b_skip" style="color:var(--bad);border-color:var(--bad)">Skip (−20 XP)</button>
    </div>
    ${CAN_CAM && !camOn ? '<button class="sm" id="b_cam" style="margin-top:10px">📷 Count with camera</button>' : ''}
    <p class="reward">Reward: ${FAT ? '+7 XP <span class="bad">(FATIGUED: halved)</span>' : '+15 XP'}</p>
    <p class="muted" style="margin:4px 0 0">Emergency exit: Ctrl + Shift + X (counts as skip)</p>`;
  document.getElementById('b_main').onclick = main;
  document.getElementById('b_done').onclick = () => resolve('done');
  const sz = document.getElementById('b_snooze'); if (sz) sz.onclick = () => resolve('snooze');
  document.getElementById('b_skip').onclick = () => resolve('skip');
  const bc = document.getElementById('b_cam'); if (bc) bc.onclick = startCam;
}
async function startCam() {
  camOn = true; document.getElementById('camBox').style.display = 'block'; q();
  const ok = await camStart(EX, document.getElementById('camv'),
    () => { if (count < GOAL) { count++; sfx('tick'); q(); } },
    m => { document.getElementById('camMsg').textContent = m; });
  if (!ok) { camOn = false; document.getElementById('camv').style.display = 'none'; q(); }
}
function main() {
  if (TIMED) {
    if (running || left <= 0) return;
    running = true;
    iv = setInterval(() => { left--; if (left <= 0) { clearInterval(iv); running = false; } q(); }, 1000);
  } else if (count < GOAL) count++;
  q();
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function resolve(r) {
  if (closing) return;
  closing = true;
  if (typeof camStop === 'function') camStop();
  if (r !== 'snooze') {
    const d = day(key(new Date()));
    d.nag = d.nag || [];
    d.nag.push({ t: Date.now(), ex: EX, reps: GOAL, r });
    cur = key(new Date());
    save('d', true);
    toast(r === 'done' ? 'QUEST CLEARED' : 'QUEST SKIPPED', r === 'done' ? (FAT ? '+7 XP (FATIGUED)' : '+15 XP') : '−20 XP', r === 'done' ? 'ding' : 'penalty');
    if (SY.token) {                       // push the result before the window closes
      for (let i = 0; i < 40 && syncing; i++) await sleep(150);
      await Promise.race([sync(), sleep(6000)]);
    } else await sleep(1200);
  }
  extSend({ type: r === 'snooze' ? 'snooze' : 'nagDone', overlay: OVERLAY });   // the extension closes this window or overlay
  if (!OVERLAY) setTimeout(() => window.close(), 800);
}
document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.shiftKey && e.code === 'KeyX') { e.preventDefault(); resolve('skip'); return; } // emergency exit
  if (e.code === 'Space') { e.preventDefault(); main(); }
  if (e.key === 'Enter') { const b = document.getElementById('b_done'); if (b && !b.disabled) resolve('done'); }
});
setInterval(() => { if (!TIMED && count >= GOAL) q(); }, 500); // unlocks Done once the minimum time passes
// fullscreen + keep-in-front is handled by the extension's background worker
extSend({ type: 'status' }, o => { snoozed = !!(o && o.snoozed); q(); });
q();

});
