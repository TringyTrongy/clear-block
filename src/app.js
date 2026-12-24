import { scene } from './scene.js';
import * as pictures from './pictures.js';
import { stl } from './stl.js';
import { bend } from './lens.js';

const N = 256, FAR = 1.5, $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cv = $('scene'), lift = $('lift'), start = () => { try { return scene(cv, N); } catch (e) { console.error(e); return null; } };
let view = start(), lost = false, failed = false;
let h = 0.1, goal = 0.1, name = 'eye', shown = 'an eye', busy = false, job = 0, solid = null, touched = false;

// ---- the shape, solved off the main thread, eased from the last one --------

let from = new Float32Array(N * N * 2), to = from, now = new Float32Array(N * N * 2), t0 = 0;
let work = null, bends = null;
function hire() { // a fresh worker per picture, so an old one never holds up a new one
  work?.terminate(); work = new Worker(new URL('work.js', import.meta.url), { type: 'module' }); work.onmessage = hear;
  work.onerror = () => { busy = false; failed = true; tell(true); };
}
function hear({ data }) {
  if (data.id !== job) return;
  from = now.slice(); to = data.tilt; t0 = performance.now();
  if (data.done) { work.terminate(); work = null; solid = data.z; bends = field(data.tilt); busy = false; $('save').disabled = false; let top = 0; for (const v of solid) top = Math.max(top, v); $('depth').textContent = `For this picture its surface rises and falls by ${(top * 100).toFixed(1)} mm.`; tell(true); }
  ask();
}
/** Where each patch of light goes, and how much of it has folded over at a given height. */
function field(t) { const o = new Float32Array(t.length); for (let i = 0; i < N * N; i++) { const b = bend(t[2 * i], t[2 * i + 1]) || [0, 0]; o[2 * i] = b[0]; o[2 * i + 1] = b[1]; } return o; }
function folded(far) {
  if (!bends) return 0; let k = 0; const q = far * N, at = (x, y, c) => bends[2 * (y * N + x) + c];
  for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { const a = 1 + q * (at(x + 1, y, 0) - at(x, y, 0)), b = q * (at(x, y + 1, 0) - at(x, y, 0)), c = q * (at(x + 1, y, 1) - at(x, y, 1)), d = 1 + q * (at(x, y + 1, 1) - at(x, y, 1)); if (a * d < b * c) k++; }
  return k / (N - 1) ** 2;
}
function put(grey, label, pic) { shown = label; name = pic; busy = true; failed = false; solid = bends = null; hire(); $('save').disabled = true; work.postMessage({ id: ++job, grey, n: N, far: FAR }); tell(); }

// ---- the picture on screen ------------------------------------------------

let W = 0, H = 0, queued = false;
function frame() { // where the scene sits: beside the words when there is room, below them when there is not
  const wide = W > 860 || W > H * 1.25, d = $('grab').style; let z, x, y;
  if (wide) { z = Math.max(2.5, 1.45 * H / (W * 0.46)); x = W / H * 0.2; y = -0.5 + 1.13 / z; Object.assign(d, { left: '44%', right: '0', top: '0', bottom: '0' }); }
  else { const top = document.querySelector('.say').offsetHeight; z = Math.max(1.3 * H / W, 2.2 * H / (H - top)); x = 0; y = -0.5 + 1.13 / z; Object.assign(d, { left: '0', right: '0', top: `${top}px`, bottom: '0' }); }
  return { zoom: z, shift: [x, y] };
}
let fit = null;
function size() { const r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (r.width * r.height))); W = r.width; H = r.height; cv.width = Math.round(W * k); cv.height = Math.round(H * k); fit = frame(); ask(); }
function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
function draw() {
  queued = false; if (lost || !view) return; let more = false; const t = performance.now();
  if (to !== from) { const e = calm.matches ? 1 : Math.min(1, (t - t0) / 500), q = e * e * (3 - 2 * e); for (let i = 0; i < now.length; i++) now[i] = from[i] + (to[i] - from[i]) * q; view.shape(now); if (e >= 1) from = to; else more = true; }
  const gap = goal - h; if (Math.abs(gap) > 0.0008) { h += calm.matches ? gap : gap * 0.22; more = true; } else h = goal;
  const over = Math.max(0, h - 1.55), z = fit.zoom * (1 + 0.36 * over); // step back as it goes higher
  view.draw({ h, aim: 0.55 + 0.28 * over, zoom: z, shift: [fit.shift[0], fit.shift[1] + 1.13 / z - 1.13 / fit.zoom] }); if (more) ask();
}

// ---- lifting --------------------------------------------------------------

let said = '';
function tell(loud) {
  const c = goal * 10, near = Math.abs(c - 15);
  const s = failed ? 'The shape could not be worked out. Try another picture.' : busy && near < 6 ? 'Working out a surface for the new picture.' : c < 3 ? 'It is clear all the way through. Lift it off the floor.' : c < 8 ? 'The square of light is starting to pull apart.' : c < 13.2 ? 'The light is gathering. Keep lifting.' : near <= 1.8 ? `There is ${shown}, made only of moved sunlight.` : folded(goal) < 0.01 ? 'Too high. The bright parts are squeezing together.' : 'Too high. The light is crossing over itself.';
  if (s !== said) { said = s; $('state').textContent = s; } $('cm').textContent = `${c.toFixed(1)} cm`; lift.setAttribute('aria-valuetext', `${c.toFixed(1)} centimetres. ${s}`);
  if (loud) $('heard').textContent = s;
}
function raise(v, set = true) { goal = Math.max(0.05, Math.min(2.2, v)); if (set) lift.value = goal * 10; tell(); ask(); }
lift.oninput = () => { touched = true; raise(lift.value / 10, false); };
let drag = null; const grab = $('grab');
grab.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; drag = { y: e.clientY, h: goal }; grab.setPointerCapture(e.pointerId); touched = true; });
grab.addEventListener('pointermove', (e) => { if (drag) raise(drag.h + (drag.y - e.clientY) / H * fit.zoom * 1.5); });
for (const k of ['pointerup', 'pointercancel']) grab.addEventListener(k, () => { drag = null; });

// ---- choosing a picture -----------------------------------------------------

let want = 0; // the latest choice; anything slower than it is dropped
function press(p) { for (const b of document.querySelectorAll('[data-pic]')) b.setAttribute('aria-pressed', b.dataset.pic === p); $('spell').hidden = p !== 'word'; fit = frame(); ask(); }
const show = () => { if (Math.abs(goal - FAR) > 0.18) raise(FAR); }; // a new picture is only worth seeing in focus
async function spell() { const me = ++want, w = $('word').value.trim() || 'vanakkam'; await document.fonts.load('700 100px Arima', w).catch(() => {}); if (me === want) put(pictures.word(N, w), `“${w}”`, 'word'); }
for (const b of document.querySelectorAll('[data-pic]')) b.onclick = () => {
  const p = b.dataset.pic; if (p === 'file') return $('file').click();
  press(p); show(); if (p === 'word') { spell(); $('word').select(); } else { want++; put(pictures[p](N), p === 'eye' ? 'an eye' : 'a knot', p); }
};
$('spell').onsubmit = (e) => { e.preventDefault(); show(); spell(); };
$('file').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const me = ++want;
  try { const g = await pictures.file(N, f); if (me !== want) return; press('file'); show(); put(g, 'your picture', 'file'); } catch (err) { if (me !== want) return; said = ''; $('state').textContent = err.message === 'flat' ? 'That picture is almost one even shade. Try one with darker and lighter parts.' : 'That file could not be read as a picture. Try a JPG or PNG.'; $('heard').textContent = $('state').textContent; }
};
$('save').onclick = () => { if (!solid) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([stl(solid, N)], { type: 'model/stl' })); a.download = `clear-block-${name}.stl`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; said = ''; $('state').textContent = 'The browser took the drawing away for a moment.'; });
cv.addEventListener('webglcontextrestored', () => { view = start(); lost = false; view?.shape(now); tell(); ask(); });
if (view) { new ResizeObserver(size).observe(cv); size(); document.fonts.ready.then(size); put(pictures.eye(N), 'an eye', 'eye'); }
else { document.querySelector('.desk').hidden = true; $('state').textContent = 'This page needs WebGL 2, and it did not start in this browser.'; }
