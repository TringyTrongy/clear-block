import test from 'node:test';
import assert from 'node:assert/strict';
import { dct2, poisson, ctransform, push, slope } from '../src/transport.js';
import { carve, trace, bend, target, misplaced, likeness, GLASS, SUN } from '../src/lens.js';
import { stl } from '../src/stl.js';

let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const N = 128, face = new Float64Array(N * N);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N - 0.5, v = y / N - 0.5, r = Math.hypot(u, v); face[y * N + x] = (r < 0.38 && r > 0.3) || Math.hypot(u + 0.12, v + 0.1) < 0.05 || Math.hypot(u - 0.12, v + 0.1) < 0.05 || (r < 0.22 && r > 0.16 && v > 0.03) ? 1 : 0; }
const finish = (g, n, o) => { let s; for (s of carve(g, n, o)); return s; };
const block = finish(face, N, { rounds: 16 });

test('cosine transform goes there and back', () => { const a = Float64Array.from({ length: 1024 }, rnd), b = dct2(dct2(Float64Array.from(a), 32), 32, true); a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-12)); });
test('poisson solve undoes the laplacian', () => {
  const n = 32, u = Float64Array.from({ length: n * n }, rnd), m = u.reduce((a, b) => a + b) / u.length, f = new Float64Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + a >= 0 && x + a < n && y + b >= 0 && y + b < n) f[i] += (u[i] - u[(y + b) * n + x + a]) * n * n; }
  poisson(f, n).forEach((v, i) => assert.ok(Math.abs(v - (u[i] - m)) < 1e-9));
});
test('fast c-transform equals trying every pair', () => {
  const n = 16, f = Float64Array.from({ length: n * n }, () => rnd() * 0.05), g = ctransform(f, n);
  for (let i = 0; i < n * n; i++) { let best = Infinity; for (let j = 0; j < n * n; j++) best = Math.min(best, (((i % n) - (j % n)) ** 2 + ((i / n | 0) - (j / n | 0)) ** 2) / (2 * n * n) - f[j]); assert.ok(Math.abs(best - g[i]) < 1e-12); }
});
test('carrying light neither makes nor loses any', () => { const out = push(new Float64Array(N * N).fill(1), block.psi, N); assert.ok(Math.abs(out.reduce((a, b) => a + b) - N * N) < 1e-6); });
test("bending agrees with Snell's law", () => {
  for (const a of [0.02, 0.1, 0.3, 0.6]) { const [dx] = bend(a, 0), tilt = Math.atan(a), out = Math.asin(GLASS * Math.sin(tilt)); assert.ok(Math.abs(Math.abs(Math.atan(dx)) - (out - tilt)) < 1e-12); }
  assert.equal(bend(1.2, 0), null); // past the critical angle, 42 degrees
});
test('rays through the finished block make the picture', () => {
  const seen = trace(block.z, N, 1.5), miss = misplaced(seen.light, block.nu);
  assert.ok(miss < 0.07, `${miss}`); assert.ok(likeness(seen.light, block.nu) > 0.97); assert.ok(seen.lost < 0.001);
});
test('the picture is best at the height asked for, and still clear with a real sun', () => {
  const at = (far, sun = 0) => likeness(trace(block.z, N, far, { sun, rays: 4, rnd }).light, block.nu);
  assert.ok(at(1.5) > at(0.75) && at(1.5) > at(2.6)); assert.ok(at(1.5, SUN) > 0.94);
});
test('an even picture needs a flat block', () => { const s = finish(new Float64Array(32 * 32).fill(0.5), 32, { rounds: 3 }); assert.ok(Math.max(...s.z) < 1e-9); });
test('darkest parts keep the light that was asked for', () => { const t = target([0, 1, 1, 0], 0.1); assert.ok(Math.abs(t[0] / t[1] - 0.1) < 1e-12); });
test('the STL is closed and has the volume of the block', () => {
  const v = new DataView(stl(block.z, N)), count = v.getUint32(80, true), edges = new Map(); let vol = 0; assert.equal(v.byteLength, 84 + 50 * count);
  for (let t = 0; t < count; t++) {
    const p = [0, 1, 2].map((k) => [0, 1, 2].map((c) => v.getFloat32(84 + t * 50 + 12 + k * 12 + c * 4, true))), [a, b, c] = p;
    vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    for (let k = 0; k < 3; k++) { const e = p[k].join() + '|' + p[(k + 1) % 3].join(), back = p[(k + 1) % 3].join() + '|' + p[k].join(); if (edges.get(back)) { edges.set(back, edges.get(back) - 1); } else edges.set(e, (edges.get(e) || 0) + 1); }
  }
  assert.equal([...edges.values()].filter(Boolean).length, 0, 'every edge has its partner');
  const mean = block.z.reduce((a, b) => a + b) / block.z.length; assert.ok(Math.abs(vol / (100 * 100 * (8 + mean * 100)) - 1) < 0.01, `${vol}`);
});
test('the exported solid, turned over, throws the picture the right way round', () => {
  // Reads only the STL. Turns the part over, sends light straight down, bends it with the vector form of Snell's law.
  const n = 64, ell = new Float64Array(n * n); for (let y = 8; y < 56; y++) for (let x = 14; x < 46; x++) if (x < 22 || y > 47) ell[y * n + x] = 1; // a capital L
  const s = finish(ell, n, { rounds: 12 }), v = new DataView(stl(s.z, n)), seen = new Float64Array(n * n);
  for (let t = 0; t < v.getUint32(80, true); t++) {
    const p = [0, 1, 2].map((k) => { const [x, y, z] = [0, 1, 2].map((c) => v.getFloat32(84 + t * 50 + 12 + k * 12 + c * 4, true)); return [100 - x, y, -z]; }); // turned about the line down its middle
    const a = p[1].map((q, i) => q - p[0][i]), b = p[2].map((q, i) => q - p[0][i]), m = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...m); if (!(m[2] / l < -0.3)) continue; // keep the carved underside
    const N = m.map((q) => q / l), c = -N[2], k = 1 - GLASS ** 2 * (1 - c * c), out = [0, 0, -1].map((d, i) => GLASS * d + (Math.sqrt(k) - GLASS * c) * N[i]);
    const px = (p[0][0] + p[1][0] + p[2][0]) / 3 - 150 * out[0] / out[2], py = (p[0][1] + p[1][1] + p[2][1]) / 3 - 150 * out[1] / out[2];
    const gx = Math.round(px / 100 * n - 0.5), gy = Math.round((100 - py) / 100 * n - 0.5); if (gx >= 0 && gy >= 0 && gx < n && gy < n) seen[gy * n + gx] += l; // seen from above: right is right, up is up
  }
  const flip = (g, f) => g.map((_, i) => g[f(i % n, i / n | 0)]), right = likeness(seen, s.nu);
  const wrong = [flip(s.nu, (x, y) => y * n + n - 1 - x), flip(s.nu, (x, y) => (n - 1 - y) * n + x), flip(s.nu, (x, y) => x * n + y)].map((g) => likeness(seen, g));
  assert.ok(right > 0.8 && wrong.every((w) => w < right - 0.3));
});
test('light leans towards the thicker side, in both directions', () => { assert.ok(bend(0.2, 0)[0] > 0 && bend(-0.2, 0)[0] < 0 && bend(0, 0.2)[1] > 0 && bend(0, -0.2)[1] < 0); assert.equal(bend(0.2, 0)[1], 0); });
test('the picture asked for holds exactly as much light as falls on the block', () => { const t = target([0, 1, 1, 0.3], 0.1); assert.ok(Math.abs(t.reduce((a, b) => a + b) - 4) < 1e-12); });
