import { transport, poisson, slope, drop } from './transport.js';

export const GLASS = 1.49;        // refractive index of acrylic
export const SUN = 0.533 / 2 * Math.PI / 180; // half the sun's width in the sky

/** Turn grey values (0..1) into light to deliver: `dark` is what is left in the blackest part. */
export function target(grey, dark = 0.1) {
  const g = Float64Array.from(grey, (v) => dark + (1 - dark) * v), m = g.reduce((a, b) => a + b, 0) / g.length;
  return g.map((v) => v / m);
}

/**
 * Surface that sends light leaving cell x to x - grad(psi), `far` block-widths away.
 * Light meets the flat back square on, so only the carved face bends it. Snell's law gives the
 * slope wanted at each point; a Poisson solve finds the surface with those slopes.
 */
export function surface(psi, n, far, index = GLASS) {
  const [gx, gy] = slope(psi, n), sx = new Float64Array(n * n), sy = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) { const dx = -gx[i], dy = -gy[i], l = Math.hypot(dx, dy, far), k = 1 / (index - far / l) / l; sx[i] = dx * k; sy[i] = dy * k; }
  const f = new Float64Array(n * n), h = 1 / n; // -divergence, with nothing crossing the edges
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, e = x < n - 1 ? (sx[i] + sx[i + 1]) / 2 : 0, w = x ? (sx[i] + sx[i - 1]) / 2 : 0, s = y < n - 1 ? (sy[i] + sy[i + n]) / 2 : 0, o = y ? (sy[i] + sy[i - n]) / 2 : 0;
    f[i] = -((e - w) + (s - o)) / h;
  }
  const z = poisson(f, n); let lo = Infinity; for (const v of z) lo = Math.min(lo, v); return z.map((v) => v - lo);
}

/** Direction of light leaving a surface of slope (a, b), as sideways travel per unit of distance. Exact Snell. */
export function bend(a, b, index = GLASS) {
  const l = Math.hypot(a, b, 1), nx = a / l, ny = b / l, nz = -1 / l; // normal, facing the light
  const c = -nz, k = 1 - index * index * (1 - c * c); if (k < 0) return null; // trapped inside
  const q = index * c - Math.sqrt(k), ox = q * nx, oy = q * ny, oz = index + q * nz; return [ox / oz, oy / oz];
}

/** Follow rays through the finished surface to a screen `far` away. Knows nothing about how it was designed. */
export function trace(z, n, far, { rays = 3, sun = 0, index = GLASS, rnd = Math.random } = {}) {
  const [gx, gy] = slope(z, n), out = new Float64Array(n * n); let lost = 0;
  const at = (g, x, y) => { x = Math.max(0, Math.min(n - 1, x)); y = Math.max(0, Math.min(n - 1, y)); const i = Math.min(n - 2, Math.floor(x)), j = Math.min(n - 2, Math.floor(y)), u = x - i, v = y - j, k = j * n + i; return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + n] * (1 - u) + g[k + n + 1] * u) * v; };
  const m = 1 / (rays * rays);
  for (let y = 0; y < n * rays; y++) for (let x = 0; x < n * rays; x++) {
    const X = (x + 0.5) / rays - 0.5, Y = (y + 0.5) / rays - 0.5, d = bend(at(gx, X, Y), at(gy, X, Y), index); if (!d) { lost += m; continue; }
    const r = sun ? sun * Math.sqrt(rnd()) : 0, a = sun ? rnd() * 2 * Math.PI : 0, reach = far - 0; // height is small beside the distance
    const px = X + (d[0] + r * Math.cos(a)) * reach * n, py = Y + (d[1] + r * Math.sin(a)) * reach * n;
    if (px < -0.5 || py < -0.5 || px > n - 0.5 || py > n - 0.5) lost += m; else drop(out, n, px, py, m);
  }
  return { light: out, lost: lost / (n * n) };
}

/** Share of the light that lands in the wrong place. */
export const misplaced = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length / 2; };
/** Correlation between two pictures: 1 is a perfect match in shape. */
export function likeness(a, b) { const n = a.length, ma = a.reduce((x, y) => x + y) / n, mb = b.reduce((x, y) => x + y) / n; let p = 0, q = 0, r = 0; for (let i = 0; i < n; i++) { p += (a[i] - ma) * (b[i] - mb); q += (a[i] - ma) ** 2; r += (b[i] - mb) ** 2; } return p / Math.sqrt(q * r); }

export function* carve(grey, n, { far = 1.5, dark = 0.1, rounds = 14 } = {}) {
  const nu = target(grey, dark), mu = new Float64Array(n * n).fill(1);
  for (const s of transport(mu, nu, n, { rounds })) yield { ...s, z: surface(s.psi, n, far), nu };
}
