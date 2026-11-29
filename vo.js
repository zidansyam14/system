// SYSTEM voice: plays recorded clips back to back and adds a soft "AI" sound in code
// (slight pitch drop, faint doubled layer, warm low end, small room). Clips stay dry on disk.
// Used by the website pages and, as a copy, by the extension's offscreen sound player.
const VO = (() => {
  let ctx = null, cache = {}, playing = [];
  const base = () => VO.base || (location.origin + location.pathname.replace(/[^/]*$/, '') + 'vo/');
  const isLink = n => /^(num_|dq_label|streak_label)/.test(n);       // words that run straight into the next one
  async function load(name) {
    if (cache[name]) return cache[name];
    const url = base() + name + '.mp3';
    let res = null;
    try {
      res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      try { (await caches.open('system-vo')).put(url, res.clone()); } catch (e) {}
    } catch (e) {
      try { res = await (await caches.open('system-vo')).match(url); } catch (e2) {}   // offline: last saved copy
    }
    if (!res) throw new Error('voice clip unavailable: ' + name);
    ctx = ctx || new AudioContext();
    return (cache[name] = await ctx.decodeAudioData(await res.arrayBuffer()));
  }
  function stop() { playing.forEach(s => { try { s.stop(); } catch (e) {} }); playing = []; }
  async function play(parts, vol = 1) {
    stop();
    ctx = ctx || new AudioContext();
    if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) {} }
    const list = [];
    for (const p of parts) { try { list.push([p, await load(p)]); } catch (e) {} }
    if (!list.length) return 0;
    const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    const master = ctx.createGain(); master.gain.value = 0.9 * vol; master.connect(comp);
    const air = ctx.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 7500; air.connect(master);
    const warm = ctx.createBiquadFilter(); warm.type = 'lowshelf'; warm.frequency.value = 220; warm.gain.value = 3; warm.connect(air);
    const bus = ctx.createGain(); bus.connect(warm);
    const tap = (sec, g, to) => { const d = ctx.createDelay(1); d.delayTime.value = sec; const k = ctx.createGain(); k.gain.value = g; bus.connect(d); d.connect(k); k.connect(to); };
    tap(0.013, 0.18, warm);                                   // doubled "AI" layer
    [[0.045, 0.12], [0.085, 0.07], [0.14, 0.04]].forEach(([s, g]) => tap(s, g, air));   // small room
    const RATE = 0.97;                                        // 3% lower: a touch deeper and calmer
    let t = ctx.currentTime + 0.12;
    for (const [name, b] of list) {
      const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = RATE; s.connect(bus); s.start(t); playing.push(s);
      t += b.duration / RATE + (isLink(name) ? 0.03 : 0.14);   // tighter gaps for the 1.2x clips
    }
    return list.length;
  }
  return { base: '', load, play, stop };
})();
