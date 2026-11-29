// "Lock the Fun" page. The extension sends blocked sites here. Clear the penalty right on this page.
const SITE_BACK = (new URLSearchParams(location.search).get('site') || '').replace(/[^a-z0-9.-]/gi, '');
function drawLock() {
  const el = document.getElementById('lk'), G = derive();
  if (!G.fatigued) {
    el.innerHTML = `<div class="card"><h2>Unlocked</h2>
      <p class="sysmsg ok">No penalty quest is active. ${SITE_BACK ? esc(SITE_BACK) + ' is open again.' : ''}</p>
      <div class="row" style="justify-content:center">${SITE_BACK ? `<button class="pri" id="l_back">Go to ${esc(SITE_BACK)}</button>` : ''}<button id="l_open">Open tracker</button></div></div>`;
  } else {
    el.innerHTML = `<p class="big">LOCKED</p>
      <p class="why">${SITE_BACK ? '<b>' + esc(SITE_BACK) + '</b> is' : 'This site is'} sealed by the System until you clear today's penalty quest.</p>
      ${penaltyHTML(G)}
      <div class="row" style="justify-content:center"><button id="l_open">Open tracker</button></div>`;
  }
  const b = document.getElementById('l_back'); if (b) b.onclick = () => { location.href = 'https://' + SITE_BACK; };
  const o = document.getElementById('l_open'); if (o) o.onclick = () => { location.href = 'index.html'; };
}
render = drawLock;           // penTick / penClear / sync call render()
drawLock();
