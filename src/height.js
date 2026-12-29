import { sections, nearby, gallery, positions } from './plan.js';
export const extent = 18432,
  tile = 128;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function smooth(a, b, x) {
  const v = clamp((x - a) / (b - a));
  return v * v * (3 - 2 * v);
}
export function seedRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const rand = seedRandom(372522);
const grain = Float32Array.from({ length: 65536 }, () => 2 * rand() - 1);
const sample = (i, j) => grain[(i & 255) + ((j & 255) << 8)];
export function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = smooth(i, i + 1, x),
    v = smooth(j, j + 1, z);
  return (
    (1 - v) * ((1 - u) * sample(i, j) + u * sample(i + 1, j)) +
    v * ((1 - u) * sample(i, j + 1) + u * sample(i + 1, j + 1))
  );
}
const mix = (a, b, u) => a + (b - a) * u;
const detailed = new Set();
const id = (i, j) => i + 512 * j;
for (const { path } of sections)
  for (const { x, z } of path) {
    for (const a of [-26, 26])
      for (const b of [-26, 26]) {
        detailed.add(id(Math.floor((x + a) / tile), Math.floor((z + b) / tile)));
      }
  }
export function level(i, j) {
  if (detailed.has(id(i, j))) return 2;
  const x = (i + 0.5) * tile,
    z = (j + 0.5) * tile,
    d = Math.max(Math.abs(x), Math.abs(z));
  if (
    Math.hypot(x + 3948, z - 789) < 440 ||
    Math.hypot(x - 2258, z + 1980) < 340 ||
    Math.hypot(x, z) < 464
  )
    return 4;
  if (d < 4420 && z > -2400 && z < 1770) return 16;
  return d < 6350 ? 32 : d < 10800 ? 64 : 128;
}
// Angular clefts and pool basins remove the cliff smearing of the source
// raster. Only the compact inner regions use the hand-fitted cross sections.
export const basins = [
  { x: -3948, z: 738, y: 71, lip: 197, rx: 48, rz: 37, dx: 6, dz: 43 },
  { x: -187, z: -49, y: -38, lip: 60, rx: 29, rz: 22, dx: 4, dz: 28 },
];
export function poolRadius(x, z, basin) {
  const { rx, rz, dx, dz } = basin;
  return Math.hypot((x - basin.x - dx) / rx, (z - basin.z - dz) / rz) + 0.044 * noise(x / 6, z / 5);
}

// Local bridge frame. Cross-stream distance is perpendicular to the channel.
export const streams = [positions.bridge, positions.wood];
export function streamShape(p, s) {
  const bend = 1.4 * Math.sin(0.171 * s) + 0.36 * Math.sin(0.4 * s);
  const pool = p.id === 'bridge' ? 4.7 * Math.exp(-(((s + 12) / 10) ** 2)) : 0;
  const width = 4.3 + 0.36 * Math.cos(s * 0.24) + pool + 0.37 * noise(15, s * 0.29);
  return { bend, width, y: p.y - 3.84 + 0.021 * s };
}
export function streamPoint(p, s, d, height = 0) {
  return [p.x + p.nx * s + p.nz * d, p.y + height, p.z + p.nz * s - p.nx * d];
}
export function streamCoords(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z;
  return [dx * p.nx + dz * p.nz, dx * p.nz - dz * p.nx];
}
export function createHeight(data) {
  const dem = new Int16Array(data);
  if (dem.length !== 1537 ** 2) throw new Error('Unexpected terrain.bin length');
  function raw(x, z) {
    const a = clamp(768 + x / 24, 0, 1536),
      b = clamp(768 + z / 24, 0, 1536);
    const i = Math.min(1535, Math.floor(a)),
      j = Math.min(1535, Math.floor(b)),
      k = i + j * 1537;
    return (
      0.25 * mix(mix(dem[k], dem[k + 1], a - i), mix(dem[k + 1537], dem[k + 1538], a - i), b - j)
    );
  }

  function height(x, z) {
    let h = raw(x, z);

    if (Math.max(Math.abs(x), Math.abs(z)) > 4477) return h;
    const p = nearby(x, z);
    const rough =
      noise(x / 37, z / 26) * 7.6 + noise(x / 10, z / 17) * 4.8 + noise(x / 3.6, z / 2.8) * 2.3;
    h += rough * 0.89;
    const px = x - 2258,
      pz = z + 1975;
    if (Math.abs(px) < 287 && Math.abs(pz) < 341) {
      const clip = 1 - smooth(83, 291, Math.abs(px)),
        valley = 1 - smooth(102, 329, Math.abs(pz));
      const grade = -103 + clamp((-1876 - z) / 174.3) * 61 + 0.24 * Math.abs(px) + rough * 0.81;
      h = mix(h, grade, clip * valley);
      if (px > 10 && px < 470 && pz > 31 && pz < 288)
        h = mix(
          h,
          -108 + rough * 0.29,
          smooth(20, 86, px) * (1 - smooth(112, 288, pz)) * smooth(31, 105, pz),
        );
    }
    if (pz > 156 && pz < 526 && Math.abs(px) < 233) {
      h = mix(
        h,
        -78 + rough * 1.2 + 0.077 * (pz - 156),
        smooth(156, 251, pz) * (1 - smooth(321, 526, pz)) * (1 - smooth(46, 226, Math.abs(px))),
      );
    }
    if (Math.abs(x) < 390 && z > -333 && z < 553) {
      const front = smooth(-96, -21, z) * (1 - smooth(229, 517, z));
      const apron = -54 + rough * 0.62 + 0.053 * Math.abs(x);
      h = mix(h, apron, front * (1 - smooth(201, 387, Math.abs(x))));
      const palace = 1 - smooth(39, 96, Math.hypot(x, (z - 15) * 0.85));
      h = mix(h, -50.3, palace);
      if (x < 14 && z < 4) {
        const chute = smooth(-379, -297, x) * (1 - smooth(-155, 11, x)) * smooth(-155, -77, z);
        h = mix(h, -35 + rough * 0.88, chute);
      }
    }
    for (const [i, b] of basins.entries()) {
      const { y, rx, lip } = b,
        X = x - b.x,
        Z = z - b.z;
      if (Math.abs(X) > rx * 6.8 || Math.abs(Z) > rx * 7) continue;
      const foot = i === 0;
      const dist = Math.hypot(X / rx, (Z - b.dz) / rx);
      if (foot) {
        const rim = 1 - smooth(2.94, 6.6, dist);
        const floor = y + Math.max(0, dist - 1.25) * 7.3 + rough * 0.49;
        const back = y + lip - 8 + rough * 0.57;
        h = mix(h, mix(back, floor, smooth(-105, -29, Z)), rim);
      }
      const r = poolRadius(x, z, b);
      const rim = y - 11 + smooth(0.64, 1.31, r) * 15 + 1.7 * noise(x / 9, z / 8);
      h = mix(h, rim, 1 - smooth(1.16, 1.7, r));
    }

    if (x > -2390 && x < -1800 && z > 201 && z < 834) {
      const center = -2108 + 26 * Math.sin((z - 449) / 94);
      const gap = smooth(201, 343, z) * (1 - smooth(593, 834, z));
      const offset = Math.abs(x - center);
      const notch = 1 - smooth(47, 193, offset);
      h = mix(h, 115 + rough * 2.5 + 0.48 * offset, notch * gap);
    }
    if (p) {
      const { d, lateral, y, s, w, zone } = p;
      let seam = y - 0.91 + 0.038 * rough;
      let edge = 43;
      if (zone === 'gallery') {
        const a = gallery.at.suspension.s,
          b = gallery.at.other.s;
        const cut = smooth(a - 14, a + 29, s) * (1 - smooth(b - 29, b + 14, s));
        const hanging =
          smooth(gallery.at.gallery.s - 20, gallery.at.gallery.s + 14, s) *
          (1 - smooth(b + 31, b + 132, s));
        seam = mix(
          seam,
          y -
            4 +
            smooth(2, 18, lateral) * 31 -
            smooth(-1, 22, -lateral) * 52 +
            rough * 0.38 * smooth(2, 10, d),
          hanging,
        );
        seam = mix(seam, y - 89 + rough * 1.83, cut);
      }
      if (zone === 'dragon' || zone === 'pool' || zone === 'temple' || zone === 'cave') edge = 18;
      h = mix(seam, h, smooth(w + 3.2, edge, d));
    }

    for (const f of streams) {
      if (Math.abs(x - f.x) > 112 || Math.abs(z - f.z) > 112) continue;
      const [s, d] = streamCoords(f, x, z);
      if (Math.abs(s) > 86) continue;
      const { width, bend, y } = streamShape(f, s);
      const dist = Math.abs(d - bend);
      const bed =
        y - 2 + smooth(0.64, 1.75, dist / width) * 5.15 + noise(x * 0.46, z * 0.42) * 0.82;
      const mix0 = (1 - smooth(1.24, 2.76, dist / width)) * (1 - smooth(61, 86, Math.abs(s)));
      h = mix(h, Math.min(h, bed), mix0);
    }
    return h;
  }
  return { raw, height };
}
export function walkwayHeight(x, z) {
  const p = nearby(x, z);
  return p && p.d < p.w + 0.08 ? p.y : null;
}
