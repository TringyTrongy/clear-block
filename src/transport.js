/**
 * Moves even light into a picture with the least total movement (optimal transport).
 * Back-and-forth method, Jacobs and Léger 2020: two potentials take turns climbing,
 * each step is one Poisson solve and two c-transforms.
 */

/** In-place FFT of interleaved complex data, length 2^k. */
function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = 2 * Math.PI / len * (inv ? 1 : -1), h = len >> 1;
    for (let k = 0; k < h; k++) {
      const c = Math.cos(a * k), s = Math.sin(a * k);
      for (let i = k; i < n; i += len) { const j = i + h, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; }
    }
  }
}
/** Cosine transform of a line and back (Makhoul), so that nothing flows over the edges. */
function dct(line, re, im, inv) {
  const n = line.length;
  if (!inv) {
    for (let i = 0; i < n / 2; i++) { re[i] = line[2 * i]; re[n - 1 - i] = line[2 * i + 1]; } im.fill(0); fft(re, im, false);
    for (let k = 0; k < n; k++) { const a = -Math.PI * k / (2 * n); line[k] = re[k] * Math.cos(a) - im[k] * Math.sin(a); }
  } else {
    for (let k = 0; k < n; k++) { const a = Math.PI * k / (2 * n), x = line[k], y = k ? -line[n - k] : 0; re[k] = x * Math.cos(a) - y * Math.sin(a); im[k] = x * Math.sin(a) + y * Math.cos(a); }
    fft(re, im, true); for (let i = 0; i < n / 2; i++) { line[2 * i] = re[i] / n; line[2 * i + 1] = re[n - 1 - i] / n; }
  }
}
export function dct2(a, n, inv = false) {
  const re = new Float64Array(n), im = new Float64Array(n), l = new Float64Array(n);
  for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) l[x] = a[y * n + x]; dct(l, re, im, inv); for (let x = 0; x < n; x++) a[y * n + x] = l[x]; }
  for (let x = 0; x < n; x++) { for (let y = 0; y < n; y++) l[y] = a[y * n + x]; dct(l, re, im, inv); for (let y = 0; y < n; y++) a[y * n + x] = l[y]; }
  return a;
}
/** Solve -laplacian(u) = f with closed edges, on the unit square. */
export function poisson(f, n) {
  const u = dct2(Float64Array.from(f), n), c = Array.from({ length: n }, (_, k) => 2 * n * n * (1 - Math.cos(Math.PI * k / n)));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) u[y * n + x] = x || y ? u[y * n + x] / (c[x] + c[y]) : 0;
  return dct2(u, n, true);
}

/** out(x) = min over y of |x-y|^2/2 - f(y), one axis at a time, by lower envelopes of parabolas. */
export function ctransform(f, n) {
  const v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n), out = new Float64Array(n * n), s = 1 / (n * n);
  const line = (get, set) => {
    for (let i = 0; i < n; i++) g[i] = get(i);
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < n; q++) { let t; for (;;) { const p = v[k]; t = ((g[q] - g[p]) / s * 2 + q * q - p * p) / (2 * (q - p)); if (t <= z[k]) k--; else break; } v[++k] = q; z[k] = t; z[k + 1] = Infinity; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) ** 2 * s / 2 + g[v[k]]); }
  };
  const mid = new Float64Array(n * n);
  for (let y = 0; y < n; y++) line((x) => -f[y * n + x], (x, w) => { mid[y * n + x] = w; });
  for (let x = 0; x < n; x++) line((y) => mid[y * n + x], (y, w) => { out[y * n + x] = w; });
  return out;
}

/** Slope of a cell-centred field, flat across the edges. */
export function slope(p, n) {
  const gx = new Float64Array(n * n), gy = new Float64Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x; gx[i] = (p[x < n - 1 ? i + 1 : i] - p[x ? i - 1 : i]) * n / 2; gy[i] = (p[y < n - 1 ? i + n : i] - p[y ? i - n : i]) * n / 2;
  }
  return [gx, gy];
}
/** Carry mass along x - grad(p). Each cell is dropped as quarters, shared between the four nearest cells. */
export function push(mass, p, n) {
  const [gx, gy] = slope(p, n), out = new Float64Array(n * n), S = 2;
  const at = (g, x, y) => { x = Math.max(0, Math.min(n - 1, x)); y = Math.max(0, Math.min(n - 1, y)); const i = Math.min(n - 2, Math.floor(x)), j = Math.min(n - 2, Math.floor(y)), u = x - i, v = y - j, k = j * n + i; return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + n] * (1 - u) + g[k + n + 1] * u) * v; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const m = mass[y * n + x] / (S * S); if (!m) continue;
    for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) {
      const X = x + (a + 0.5) / S - 0.5, Y = y + (b + 0.5) / S - 0.5; drop(out, n, X - at(gx, X, Y) * n, Y - at(gy, X, Y) * n, m);
    }
  }
  return out;
}
export function drop(out, n, x, y, m) {
  x = Math.max(0, Math.min(n - 1, x)); y = Math.max(0, Math.min(n - 1, y)); const i = Math.min(n - 2, Math.floor(x)), j = Math.min(n - 2, Math.floor(y)), u = x - i, v = y - j, k = j * n + i;
  out[k] += m * (1 - u) * (1 - v); out[k + 1] += m * u * (1 - v); out[k + n] += m * (1 - u) * v; out[k + n + 1] += m * u * v;
}

/** Potentials that carry `mu` onto `nu` (both sum to n*n). Yields after every round so a page can draw. */
export function* transport(mu, nu, n, { rounds = 40, start } = {}) {
  let phi = start?.phi || new Float64Array(n * n), psi = start?.psi || new Float64Array(n * n), step = 0.6 / nu.reduce((a, b) => Math.max(a, b), 0), was = Infinity;
  const err = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length / 2; };
  const climb = (pot, goal, got) => { const d = goal.map((v, i) => v - got[i]), u = poisson(d, n); for (let i = 0; i < u.length; i++) pot[i] += step * u[i]; return pot; };
  for (let r = 0; r < rounds; r++) {
    const a = push(mu, psi, n), off = err(a, nu); if (off > was) step *= 0.8; else step *= 1.06; was = off;
    phi = climb(phi, nu, a); psi = ctransform(phi, n); phi = ctransform(psi, n);
    psi = climb(psi, mu, push(nu, phi, n)); phi = ctransform(psi, n); psi = ctransform(phi, n);
    yield { phi, psi, off, round: r + 1 };
  }
}
