const fmt = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const day = t => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? '' : d.toLocaleDateString([], { weekday: 'short' }) + ' '; };
function show(o) {
  const el = document.getElementById('st'), now = Date.now();
  if (!o || !o.cfg) { el.textContent = 'Starting…'; return; }
  if (!o.cfg.nagOn) el.innerHTML = 'Alarms are <b>off</b> (turn on in tracker → System).';
  else if (o.dndUntil && o.dndUntil > now) el.innerHTML = 'Do Not Disturb until <b>' + day(o.dndUntil) + fmt(o.dndUntil) + '</b>';
  else if (o.next) el.innerHTML = 'Next surprise quest around <b>' + day(o.next) + fmt(o.next) + '</b>';
  else el.textContent = 'Scheduling…';
  const ov = document.getElementById('ov');
  if (ov) ov.textContent = 'Overlay mode: ' + (o.cfg.overlayOn ? 'ON' : 'OFF (turn on in tracker → System)') + (o.lastOverlay ? ' · last: ' + o.lastOverlay.r : '') + ' · v' + (o.version || '');
  document.getElementById('off').style.display = o.dndUntil && o.dndUntil > now ? '' : 'none';
}
const send = m => chrome.runtime.sendMessage(m, show);
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
  const v = b.dataset.m, now = new Date();
  const until = v === 'today' ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() : Date.now() + v * 60000;
  send({ type: 'dnd', until });
});
document.getElementById('off').onclick = () => send({ type: 'dnd', until: 0 });
document.getElementById('now').onclick = () => { send({ type: 'nagNow' }); window.close(); };
document.getElementById('greet').onclick = () => { send({ type: 'greet' }); window.close(); };
document.getElementById('open').onclick = () => send({ type: 'openTracker' });
send({ type: 'status' });
