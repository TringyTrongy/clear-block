/** The block as a closed binary STL, in millimetres. The carved face is up, the flat face sits on the bed. */
export function stl(z, n, { width = 100, base = 8 } = {}) {
  const top = (x, y) => [x / (n - 1) * width, (1 - y / (n - 1)) * width, base + z[y * n + (n - 1 - x)] * width]; // turned over, so left and right swap
  const count = (n - 1) * (n - 1) * 2 + (n - 1) * 4 * 2 + (n - 1) * 4, buf = new DataView(new ArrayBuffer(84 + 50 * count)); let at = 84;
  buf.setUint32(80, count, true);
  const tri = (a, b, c) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1;
    for (const w of [m.map((q) => q / l), a, b, c]) for (const q of w) { buf.setFloat32(at, q, true); at += 4; } at += 2;
  };
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const a = top(x, y), b = top(x + 1, y), c = top(x, y + 1), d = top(x + 1, y + 1); tri(a, c, b); tri(b, c, d); }
  const ring = []; for (let i = 0; i < n - 1; i++) ring.push(top(i, n - 1)); for (let i = n - 1; i > 0; i--) ring.push(top(n - 1, i)); for (let i = n - 1; i > 0; i--) ring.push(top(i, 0)); for (let i = 0; i < n - 1; i++) ring.push(top(0, i));
  const mid = [width / 2, width / 2, 0];
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], pb = [p[0], p[1], 0], qb = [q[0], q[1], 0]; tri(pb, qb, q); tri(pb, q, p); tri(mid, qb, pb); });
  return buf.buffer;
}
