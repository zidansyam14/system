// Login greeting. Uses S, tot, checks, lvInfo, rank, streak, perfect, isWday from app.js.
let alarm = {};
function drawGreet() {
  const el = document.getElementById('gr'); if (!el) return;
  const now = new Date(), h = now.getHours(), today = key(now), yest = addDays(today, -1);
  const hi = h < 4 ? 'Still awake' : h < 11 ? 'Good morning' : h < 15 ? 'Good afternoon' : h < 19 ? 'Good evening' : 'Good night';
  const d = peek(today) || { h: {}, water: 0, foods: [], lastMeal: '', wo: {} }, s = S.settings, t = tot(d);
  const G = derive(), xi = G.lvl, st = G.streak, y = peek(yest), W = G.week;
  const tn = S.settings.title && G.titles.includes(S.settings.title) ? titleName(S.settings.title) : '';
  const todo = S.habits.filter(x => !(d.h && d.h[x.id])).map(x => x.name);
  if (d.water < s.waterGoal) todo.push('Water ' + d.water + ' / ' + s.waterGoal + ' ml');
  if (t.k < s.potassiumMin) todo.push('Potassium ' + t.k + ' / ' + s.potassiumMin + ' mg');
  const warn = [];
  if (t.na > s.sodiumMax) warn.push('Sodium already over today (' + t.na + ' mg)');
  if (t.sg > s.sugarMax) warn.push('Added sugar already over today (' + t.sg + ' g)');
  let yline = '';
  if (y && touched(y)) yline = perfect(y, yest) ? '<span class="ok">Yesterday: quest complete.</span>' : '<span class="warn">Yesterday: quest not complete' + (st === 0 ? ', streak reset.' : '.') + '</span>';
  const fmt = ms => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  let nag = '';
  if (alarm.cfg && alarm.cfg.nagOn === false) nag = 'Surprise quests are off.';
  else if (alarm.dndUntil > Date.now()) nag = 'Do Not Disturb until ' + fmt(alarm.dndUntil) + '.';
  else if (alarm.next) nag = 'Next surprise quest around <b>' + (new Date(alarm.next).toDateString() === now.toDateString() ? '' : 'tomorrow ') + fmt(alarm.next) + '</b>.';
  el.innerHTML = `
    <p class="sub" style="margin:0 0 2px;letter-spacing:2px">[SYSTEM] PLAYER LOGIN DETECTED.</p>
    <p class="hello">Greetings, Player${s.name && s.name !== 'Player' ? ' ' + esc(s.name) : ''}.</p>
    ${tn ? `<p class="sub" style="margin-top:-2px">「${esc(tn)}」${JOBS[s.job] ? ' · ' + JOBS[s.job].name : ''}</p>` : (JOBS[s.job] ? `<p class="sub" style="margin-top:-2px">${JOBS[s.job].name}</p>` : '')}
    <p class="sub">${perfect(d) ? 'Daily Quest: all objectives cleared.' : 'Daily Quest: ' + remainingGoals(d) + ' objective' + (remainingGoals(d) === 1 ? '' : 's') + ' remaining.'}</p>
    <div class="lv"><div class="n">${xi.lv}</div><div class="r"><div class="kv"><span>Rank</span> ${rank(xi.lv)} · <span>Streak</span> ${st} day${st === 1 ? '' : 's'} · <span>Shields</span> ${G.shields}</div>
      <div class="bar"><i style="width:${xi.cur / xi.need * 100}%"></i></div><div class="muted">${xi.cur} / ${xi.need} XP to level ${xi.lv + 1}</div></div></div>
    ${yline ? `<p style="margin:10px 0 0">${yline}</p>` : ''}
    ${G.fatigued ? `<div class="sec bad">PENALTY QUEST · STATUS: FATIGUED</div>
      <ul class="q">${PEN[G.pen].map(p => `<li><span class="dot no">!</span>${esc(penLabel(p))}</li>`).join('')}</ul>
      <p class="muted" style="margin:4px 0 0">XP is halved until cleared.${s.lockOn && s.lockSites.length ? ' Locked: ' + s.lockSites.map(esc).join(', ') + '.' : ''}</p>` : ''}
    <div class="sec">TODAY'S QUEST</div>
    ${perfect(d) ? '<p class="ok">All goals cleared. Well done.</p>' : `<ul class="q">${todo.slice(0, 7).map(x => `<li><span class="dot"></span>${esc(x)}</li>`).join('')}</ul>`}
    ${warn.map(w => `<p class="bad" style="margin:6px 0 0">${esc(w)}</p>`).join('')}
    <div class="sec">WEEKLY BOSS</div>
    <p style="margin:4px 0">${esc(W.boss.name)}: ${Math.min(W.val, W.boss.goal)} / ${W.boss.goal} ${W.boss.unit}${W.val >= W.boss.goal ? ' <span class="ok">DEFEATED</span>' : ''}</p>
    <div class="sec">TRAINING</div>
    <p style="margin:4px 0">${isWday(today) ? (d.wo && d.wo.done ? '<span class="ok">Training cleared today.</span>' : 'Today is a <b>training day</b>.') : 'Rest day. Recover well.'}</p>
    ${nag ? `<p class="muted" style="margin:4px 0">${nag}</p>` : ''}
    <div class="btns"><button class="pri" id="g_ok">Accept</button><button id="g_open">${G.fatigued ? 'Clear penalty' : 'Open tracker'}</button></div>`;
  document.getElementById('g_ok').onclick = closeMe;
  document.getElementById('g_open').onclick = () => { if (!extSend({ type: 'openTracker' })) window.open('index.html'); closeMe(); };
}
function closeMe() { if (OVERLAY) { extSend({ type: 'closeOverlay' }); return; } extSend({ type: 'closeMe' }); setTimeout(() => window.close(), 300); }
render = drawGreet;
window.addEventListener('pagehide', () => { extSend({ type: 'stopVoice' }); if (typeof VO !== 'undefined') VO.stop(); });
let spoke = false;
function greetVoice() { if (spoke) return; spoke = true; setTimeout(() => speak(greetParts(derive())), 600); }                       // app.js calls render() after a sync pulls new data
READY.then(() => {
  drawGreet();
  extSend({ type: 'status' }, o => { alarm = o || {}; drawGreet(); greetVoice(); });
  if (!IS_EXT) greetVoice();
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') closeMe(); });
drawGreet();
