// Plays sounds for the background worker. Same synth as the website.
const SFX = { alarm: [[988, 0, .15], [740, .18, .15], [988, .36, .15], [740, .54, .15], [988, .72, .35], [988, 1.3, .15], [740, 1.48, .15], [988, 1.66, .15], [740, 1.84, .15], [988, 2.02, .4]] };
let AC = null;
function play(name) {
  const seq = SFX[name]; if (!seq) return;
  AC = AC || new AudioContext();
  const T = AC.currentTime + 0.05;
  seq.forEach(([f, t, d]) => {
    const o = AC.createOscillator(), g = AC.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, T + t); g.gain.exponentialRampToValueAtTime(0.3, T + t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, T + t + d);
    o.connect(g); g.connect(AC.destination); o.start(T + t); o.stop(T + t + d + 0.05);
  });
}
chrome.runtime.onMessage.addListener(m => {
  if (!m || m.target !== 'offscreen') return;
  if (m.stop) { VO.stop(); return; }                      // greeting closed: cut the voice
  if (m.sound) play(m.sound);
  if (m.speak) { VO.base = m.base; VO.play(m.speak); }     // voice clips load from the website (cached for offline)
});
