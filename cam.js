// Optional webcam rep counter (MediaPipe Pose Landmarker). Only loaded when switched on.
// Counts by joint angle: push-up = elbow, squat = knee, sit-up = hip. Video never leaves the device.
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3';
const MP_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const CAM = { stream: null, lm: null, raf: 0, phase: '', last: 0 };
const RULES = {   // [joint a, joint b (vertex), joint c] per side, "down" and "up" thresholds in degrees
  push:  { L: [11, 13, 15], R: [12, 14, 16], down: a => a < 95, up: a => a > 150, hint: 'Side view works best. Keep your whole arm in frame.' },
  squat: { L: [23, 25, 27], R: [24, 26, 28], down: a => a < 100, up: a => a > 160, hint: 'Side view, whole body in frame.' },
  situp: { L: [11, 23, 25], R: [12, 24, 26], down: a => a < 70, up: a => a > 110, hint: 'Side view, lying down with knees bent.' }
};
function angle(a, b, c, ar) {
  const ab = [(a.x - b.x) * ar, a.y - b.y], cb = [(c.x - b.x) * ar, c.y - b.y];
  const m = Math.hypot(...ab) * Math.hypot(...cb);
  return m ? Math.acos(Math.max(-1, Math.min(1, (ab[0] * cb[0] + ab[1] * cb[1]) / m))) * 180 / Math.PI : 180;
}
async function camStart(ex, video, onRep, onStatus) {
  const rule = RULES[ex];
  if (!rule) { onStatus('Camera counting is not available for this exercise.'); return false; }
  try {
    onStatus('Loading pose model… (first time needs internet)');
    const vision = await import(MP + '/vision_bundle.mjs');
    const files = await vision.FilesetResolver.forVisionTasks(MP + '/wasm');
    const make = delegate => vision.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MP_MODEL, delegate }, runningMode: 'VIDEO', numPoses: 1 });
    try { CAM.lm = await make('GPU'); } catch (e) { CAM.lm = await make('CPU'); }
    onStatus('Asking for camera…');
    CAM.stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
    video.srcObject = CAM.stream; await video.play();
    onStatus('Camera on. ' + rule.hint);
    CAM.phase = 'up';
    const loop = () => {
      if (!CAM.lm || !CAM.stream) return;
      if (video.readyState >= 2) {
        const res = CAM.lm.detectForVideo(video, performance.now()), p = res.landmarks && res.landmarks[0];
        if (p) {
          const vis = ids => ids.reduce((s, i) => s + (p[i].visibility || 0), 0) / ids.length;
          const side = vis(rule.L) >= vis(rule.R) ? rule.L : rule.R;
          if (vis(side) < 0.5) onStatus("Can't see you well. Step back or turn sideways.");
          else {
            const a = angle(p[side[0]], p[side[1]], p[side[2]], video.videoWidth / video.videoHeight);
            if (CAM.phase === 'up' && rule.down(a)) CAM.phase = 'down';
            else if (CAM.phase === 'down' && rule.up(a) && performance.now() - CAM.last > 600) { CAM.phase = 'up'; CAM.last = performance.now(); onRep(); }
            onStatus('Tracking · angle ' + Math.round(a) + '° · ' + (CAM.phase === 'down' ? 'now come back up' : 'go down'));
          }
        } else onStatus('No person detected.');
      }
      CAM.raf = requestAnimationFrame(loop);
    };
    loop();
    return true;
  } catch (e) {
    camStop();
    onStatus('Camera counter failed: ' + (e && e.name === 'NotAllowedError' ? 'camera permission was blocked' : (e && e.message) || e) + '. Count by hand instead.');
    return false;
  }
}
function camStop() {
  cancelAnimationFrame(CAM.raf);
  if (CAM.stream) CAM.stream.getTracks().forEach(t => t.stop());
  CAM.stream = null;
  try { if (CAM.lm) CAM.lm.close(); } catch (e) {}
  CAM.lm = null;
}
