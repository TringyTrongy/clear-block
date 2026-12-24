import { scene } from './scene.js';
import * as pictures from './pictures.js';
import { stl } from './stl.js';

const N = 256, FAR = 1.5, $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cv = $('scene'), view = scene(cv, N), lift = $('lift');
let h = 0.1, goal = 0.1, name = 'eye', shown = 'an eye', busy = false, job = 0, solid = null, touched = false;

// ---- the shape, solved off the main thread, eased from the last one --------

let from = new Float32Array(N * N * 2), to = from, now = new Float32Array(N * N * 2), t0 = 0;
const work = new Worker(new URL('work.js', import.meta.url), { type: 'module' });
work.onmessage = ({ data }) => {
  if (data.id !== job) return;
  from = now.slice(); to = data.tilt; t0 = performance.now();
  if (data.done) { solid = data.z; busy = false; $('save').disabled = false; let top = 0; for (const v of solid) top = Math.max(top, v); $('depth').textContent = `For this picture its surface rises and falls by ${(top * 100).toFixed(1)} mm.`; tell(true); }
  ask();
};
work.onerror = () => { busy = false; $('state').textContent = 'The shape could not be worked out in this browser.'; };
function put(grey, label) { shown = label; busy = true; solid = null; $('save').disabled = true; work.postMessage({ id: ++job, grey, n: N, far: FAR }); tell(); }

// ---- the picture on screen ------------------------------------------------

let W = 0, H = 0, queued = false;
function frame() { // where the scene sits: beside the words when there is room, below them when there is not
  const wide = W > 860, d = $('grab').style; let z, x, y;
  if (wide) { z = Math.max(2.5, 1.45 * H / (W * 0.46)); x = W / H * 0.2; y = -0.5 + 1.13 / z; Object.assign(d, { left: '44%', right: '0', top: '0', bottom: '0' }); }
  else { const top = document.querySelector('.say').offsetHeight; z = Math.max(1.3 * H / W, 2.34 * H / (H - top)); x = 0; y = -0.5 + 1.13 / z; Object.assign(d, { left: '0', right: '0', top: `${top}px`, bottom: '0' }); }
  return { zoom: z, shift: [x, y] };
}
let fit = null;
function size() { const r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (r.width * r.height))); W = r.width; H = r.height; cv.width = Math.round(W * k); cv.height = Math.round(H * k); fit = frame(); ask(); }
function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
function draw() {
  queued = false; let more = false; const t = performance.now();
  if (to !== from) { const e = calm.matches ? 1 : Math.min(1, (t - t0) / 500), q = e * e * (3 - 2 * e); for (let i = 0; i < now.length; i++) now[i] = from[i] + (to[i] - from[i]) * q; view.shape(now); if (e >= 1) from = to; else more = true; }
  const gap = goal - h; if (Math.abs(gap) > 0.0008) { h += calm.matches ? gap : gap * 0.22; more = true; } else h = goal;
  view.draw({ h, aim: 0.55 + 0.55 * Math.max(0, h - 1.55), ...fit }); if (more) ask();
}

// ---- lifting --------------------------------------------------------------

let said = '';
function tell(loud) {
  const c = goal * 10, near = Math.abs(c - 15);
  const s = busy && near < 6 ? 'Working out a surface for the new picture.' : c < 3 ? 'It is clear all the way through. Lift it off the floor.' : c < 8 ? 'The square of light is starting to pull apart.' : c < 13.2 ? 'The light is gathering. Keep lifting.' : near <= 1.8 ? `There is ${shown}, made only of moved sunlight.` : c < 19.5 ? 'Too high. The bright parts are squeezing together.' : 'Higher still, and the light starts to cross over itself.';
  if (s !== said) { said = s; $('state').textContent = s; } $('cm').textContent = `${c.toFixed(1)} cm`; lift.setAttribute('aria-valuetext', `${c.toFixed(1)} centimetres. ${s}`);
  if (loud) $('heard').textContent = s;
}
function raise(v, set = true) { goal = Math.max(0.05, Math.min(2.2, v)); if (set) lift.value = goal * 10; tell(); ask(); }
lift.oninput = () => { touched = true; raise(lift.value / 10, false); };
let drag = null; const grab = $('grab');
grab.addEventListener('pointerdown', (e) => { drag = { y: e.clientY, h: goal }; grab.setPointerCapture(e.pointerId); touched = true; });
grab.addEventListener('pointermove', (e) => { if (drag) raise(drag.h + (drag.y - e.clientY) / H * fit.zoom * 1.5); });
for (const k of ['pointerup', 'pointercancel']) grab.addEventListener(k, () => { drag = null; });

// ---- choosing a picture -----------------------------------------------------

function press(p) { name = p; for (const b of document.querySelectorAll('[data-pic]')) b.setAttribute('aria-pressed', b.dataset.pic === p); $('spell').hidden = p !== 'word'; fit = frame(); ask(); }
const show = () => { if (Math.abs(goal - FAR) > 0.18) raise(FAR); }; // a new picture is only worth seeing in focus
async function spell() { const w = $('word').value.trim() || 'vanakkam'; await document.fonts.load('700 100px Arima', w).catch(() => {}); put(pictures.word(N, w), `“${w}”`); }
for (const b of document.querySelectorAll('[data-pic]')) b.onclick = () => {
  const p = b.dataset.pic; if (p === 'file') return $('file').click();
  press(p); show(); if (p === 'word') { spell(); $('word').select(); } else put(pictures[p](N), p === 'eye' ? 'an eye' : 'a knot');
};
$('spell').onsubmit = (e) => { e.preventDefault(); show(); spell(); };
$('file').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const g = await pictures.file(N, f); press('file'); show(); put(g, 'your picture'); } catch { said = ''; $('state').textContent = 'That file could not be read as a picture. Try a JPG or PNG.'; $('heard').textContent = $('state').textContent; }
};
$('save').onclick = () => { if (!solid) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([stl(solid, N)], { type: 'model/stl' })); a.download = `clear-block-${name}.stl`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

if (view) { new ResizeObserver(size).observe(cv); size(); document.fonts.ready.then(size); put(pictures.eye(N), 'an eye'); }
else { document.querySelector('.desk').hidden = true; $('state').textContent = 'This page needs WebGL 2, and this browser does not offer it.'; }
