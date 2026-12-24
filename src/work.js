import { carve } from './lens.js';
import { slope } from './transport.js';
self.onmessage = ({ data: { id, grey, n, far } }) => {
  for (const s of carve(grey, n, { far, rounds: 16 })) {
    if (s.round % 3 && s.round !== 16) continue;
    const [gx, gy] = slope(s.z, n), tilt = new Float32Array(n * n * 2); for (let i = 0; i < n * n; i++) { tilt[2 * i] = gx[i]; tilt[2 * i + 1] = gy[i]; }
    const done = s.round === 16; self.postMessage({ id, tilt, z: done ? Float32Array.from(s.z) : null, off: s.off, done });
  }
};
