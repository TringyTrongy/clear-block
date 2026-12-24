/** Pictures for the block to hold, drawn in code. Each returns an n by n grid of 0 (dark) to 1 (light). */
const sheet = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, n, n); return x; };
export function read(x, n, soften = 1) {
  const d = x.getImageData(0, 0, n, n).data, g = new Float64Array(n * n), o = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) g[i] = (0.2126 * d[4 * i] + 0.7152 * d[4 * i + 1] + 0.0722 * d[4 * i + 2]) / 255;
  const k = soften ? [0.25, 0.5, 0.25] : [0, 1, 0], c = (v) => Math.max(0, Math.min(n - 1, v));
  for (let y = 0; y < n; y++) for (let q = 0; q < n; q++) { let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += k[a + 1] * k[b + 1] * g[c(y + b) * n + c(q + a)]; o[y * n + q] = s; }
  return o;
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function eye(n) {
  const x = sheet(n); seed = 7; x.scale(n / 256, n / 256); x.lineCap = 'round';
  const top = (s) => { x.moveTo(24, 146); x.bezierCurveTo(66, 74 + s, 168, 52 + s, 232, 132); }, low = (s) => x.bezierCurveTo(190, 190 + s, 84, 200 + s, 24, 146);
  const skin = x.createRadialGradient(128, 130, 40, 128, 130, 190); skin.addColorStop(0, '#5a5a5a'); skin.addColorStop(1, '#161616'); x.fillStyle = skin; x.fillRect(0, 0, 256, 256);
  x.save(); x.beginPath(); top(0); low(0); x.closePath(); x.clip();
  const ball = x.createRadialGradient(130, 130, 20, 130, 134, 112); ball.addColorStop(0, '#fff'); ball.addColorStop(0.62, '#d8d8d8'); ball.addColorStop(1, '#4a4a4a'); x.fillStyle = ball; x.fillRect(0, 0, 256, 256);
  const X = 133, Y = 125, R = 47; const iris = x.createRadialGradient(X, Y, 12, X, Y, R); iris.addColorStop(0, '#8d8d8d'); iris.addColorStop(0.55, '#5c5c5c'); iris.addColorStop(0.9, '#262626'); iris.addColorStop(1, '#000'); x.fillStyle = iris; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill();
  for (let i = 0; i < 170; i++) { const a = rnd() * 6.283, p = 18 + rnd() * 6, q = 26 + rnd() * 17, w = Math.max(0, Math.sin(a - 0.3)); x.strokeStyle = `rgba(255,255,255,${0.12 + 0.55 * w * rnd() + 0.1 * rnd()})`; x.lineWidth = 0.7 + rnd() * 1.1; x.beginPath(); x.moveTo(X + p * Math.cos(a), Y + p * Math.sin(a)); x.lineTo(X + q * Math.cos(a + 0.05), Y + q * Math.sin(a + 0.05)); x.stroke(); }
  x.fillStyle = '#000'; x.beginPath(); x.arc(X, Y, 18.5, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.ellipse(X + 15, Y - 17, 9, 7, -0.6, 0, 7); x.fill(); x.fillStyle = '#ffffffaa'; x.beginPath(); x.arc(X - 14, Y + 18, 3.6, 0, 7); x.fill();
  const lid = x.createLinearGradient(0, 74, 0, 122); lid.addColorStop(0, '#000000e0'); lid.addColorStop(1, '#00000000'); x.fillStyle = lid; x.fillRect(0, 0, 256, 256); x.restore();
  x.strokeStyle = '#000'; x.lineWidth = 6; x.beginPath(); top(0); x.stroke(); x.lineWidth = 2.4; x.beginPath(); x.moveTo(232, 132); low(0); x.stroke();
  x.strokeStyle = '#e8e8e8'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(30, 124); x.bezierCurveTo(70, 56, 168, 34, 236, 112); x.stroke(); // fold of the lid catches light
  x.strokeStyle = '#b8b8b8'; x.lineWidth = 2; x.beginPath(); x.moveTo(46, 172); x.bezierCurveTo(90, 206, 180, 204, 222, 158); x.stroke();
  const B = (t) => { const u = 1 - t; return [u ** 3 * 24 + 3 * u * u * t * 66 + 3 * u * t * t * 168 + t ** 3 * 232, u ** 3 * 146 + 3 * u * u * t * 74 + 3 * u * t * t * 52 + t ** 3 * 132]; };
  for (let i = 0; i < 30; i++) { const t = 0.05 + i / 30 * 0.93, [a, b] = B(t), l = 17 + 15 * Math.sin(Math.PI * t) + rnd() * 6, s = (t - 0.42) * 34; x.strokeStyle = '#000'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + s * 0.3, b - l * 0.7, a + s, b - l); x.stroke(); }
  for (let i = 0; i < 60; i++) { const t = i / 60, a = 20 + t * 212, b = 46 - Math.sin(Math.PI * Math.min(1, t * 1.15)) * 26 + rnd() * 9; x.strokeStyle = `rgba(0,0,0,${0.55 + 0.4 * rnd()})`; x.lineWidth = 2.6; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 15 + rnd() * 5, b - 7 + t * 13); x.stroke(); }
  return read(x, n);
}

export function knot(n) { // one unbroken line, three times round, eight loops
  const x = sheet(n); x.scale(n / 256, n / 256); x.fillStyle = '#121212'; x.fillRect(0, 0, 256, 256); x.translate(128, 128); x.strokeStyle = '#fff'; x.lineJoin = 'round'; x.lineWidth = 6; x.beginPath();
  for (let i = 0; i < 900; i++) { const t = i / 900 * 6 * Math.PI, r = 66 + 40 * Math.cos(8 * t / 3); x.lineTo(r * Math.cos(t), r * Math.sin(t)); } x.closePath(); x.stroke();
  x.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 2 * Math.PI; x.beginPath(); x.arc(Math.cos(a) * 112, Math.sin(a) * 112, 4.5, 0, 7); x.fill(); } x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill();
  return read(x, n);
}

export function word(n, text) {
  const x = sheet(n), t = text.trim().slice(0, 24) || 'hello', rows = t.length > 9 && /\s/.test(t) ? t.split(/\s+/).reduce((r, w) => { if (r.length && (r.at(-1) + ' ' + w).length <= 9) r[r.length - 1] += ' ' + w; else r.push(w); return r; }, []) : [t];
  x.fillStyle = '#101010'; x.fillRect(0, 0, n, n); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; let f = n * 0.5;
  const set = () => { x.font = `700 ${f}px Arima, sans-serif`; }; set(); while (f > 14 && (Math.max(...rows.map((r) => x.measureText(r).width)) > n * 0.84 || rows.length * f * 1.1 > n * 0.84)) { f *= 0.95; set(); }
  const m = x.measureText(rows.length > 1 ? 'Hxg' : rows[0]), up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent, h = (rows.length - 1) * f * 1.05; rows.forEach((r, i) => x.fillText(r, n / 2, n / 2 - h / 2 + i * f * 1.05 + (up - down) / 2));
  return read(x, n);
}

/** Someone's own picture: cropped to a square, stretched to use the full range of light. */
export async function file(n, blob) {
  const im = await createImageBitmap(blob), x = sheet(n), s = Math.min(im.width, im.height); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.imageSmoothingQuality = 'high'; x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, n, n); im.close();
  const g = read(x, n), v = Float64Array.from(g).sort(), lo = v[Math.floor(v.length * 0.02)], hi = v[Math.floor(v.length * 0.98)]; if (hi - lo < 0.03) throw new Error('flat'); return g.map((q) => Math.max(0, Math.min(1, (q - lo) / (hi - lo))));
}
