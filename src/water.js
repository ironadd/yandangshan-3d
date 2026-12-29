import * as T from 'three';
import {
  noise,
  clamp,
  smooth,
  seedRandom,
  basins,
  poolRadius,
  streams,
  streamShape,
  streamPoint,
} from './height.js';
import { TAU } from './geometry.js';
const { sin, cos, hypot, PI } = Math;
// A periodic coordinate in the direction of flow avoids a visible seam
// when the waterfall crosses from one texture row into the next.
function pattern(kind, seed) {
  const width = 256,
    height = 512,
    pixels = new Uint8Array(width * height * 4),
    rand = seedRandom(seed);
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const u = i / width,
        v = j / height;
      const field = (sx, sy) =>
        noise(sx * u + seed, sy * v) * (1 - v) + noise(sx * u + seed, sy * (v - 1)) * v;
      let a, t;
      if (kind === 'fall') {
        const rivulet =
          0.43 * field(15, 2) +
          0.31 * field(55, 4) +
          0.21 * field(113, 8) +
          0.17 * field(6, 4) +
          0.17 * (rand() - 0.5);
        a = clamp(0.48 + rivulet * 1.9) * smooth(0, 0.24, u) * (1 - smooth(0.76, 1, u));
        t = clamp(0.87 + rivulet * 0.34, 0.42, 1);
      } else if (kind === 'spray') {
        const dust =
          0.42 * field(6, 8) + 0.24 * field(19, 26) + 0.19 * field(57, 60) + 0.14 * (rand() - 0.5);
        a = (1 - smooth(0.14, 0.98, hypot(2 * u - 1, 2 * v - 1))) * clamp(0.58 + dust * 1.43);
        t = clamp(0.91 + 0.24 * dust);
      } else {
        const wave =
          0.32 * field(3, 29) +
          0.27 * field(9, 76) +
          0.4 * field(11, 128) +
          0.28 * field(33, 196) +
          0.04 * (rand() - 0.5);
        t = clamp(0.66 + wave * 0.45);
        a = 1;
      }
      pixels.set([t * 238, t * 248, t * 255, a * 255], 4 * (i + j * width));
    }
  const map = new T.DataTexture(pixels, width, height);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  map.userData.keepAlpha = kind !== 'pool';
  return map;
}
export function torrents(scene, g, m) {
  const rand = seedRandom(8410),
    scroll = [];
  const spray = pattern('spray', 847);
  const ripples = pattern('pool', 201);
  const film = new T.MeshStandardMaterial({
    name: '潭水 · 细波',
    color: 0xffffff,
    map: ripples,
    bumpMap: ripples,
    bumpScale: 0.1,
    roughness: 0.24,
    metalness: 0.18,
    vertexColors: true,
    side: T.DoubleSide,
  });
  function veil(name, map, opacity, light) {
    return new T.MeshStandardMaterial({
      name,
      map,
      color: 0xf5fbff,
      opacity,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      emissive: 0xd9eeff,
      emissiveIntensity: light,
      roughness: 0.51,
    });
  }
  const mist = veil('水雾', spray, 0.19, 0.27);
  const foam = veil('浪花', spray, 0.61, 0.44);
  const falls = Array.from({ length: 5 }, (_, k) => {
    const map = pattern('fall', 196 + k * 113);
    scroll.push([map, (k % 2 ? 0.38 : 0.31) + k * 0.011]);
    return veil('落水 ' + k, map, [0.78, 0.64, 0.45, 0.34, 0.29][k], 0.42 - k * 0.051);
  });
  const ray = veil('水丝', falls[0].map, 0.82, 0.68);
  const pale = new T.Color(0x77ada5),
    deep = new T.Color(0x075b64),
    edge = new T.Color(0xc1c4a3);
  for (const [i, b] of basins.entries()) {
    const { x, y, z, lip, rx, rz, dx, dz } = b,
      scale = i === 0 ? 1 : 0.57,
      X = x + dx,
      Z = z + dz;
    g.sheet(
      film,
      136,
      49,
      (u, v) => {
        const theta = u * TAU,
          r = 0.0003 + v * 1.31;
        const px = -rx * r * sin(theta),
          pz = rz * r * cos(theta);
        const jitter =
          0.105 * noise(px * 1.42, pz * 1.81) + 0.066 * sin(r * rx * 2.4 + noise(px, pz));
        return [X + px, y + jitter, Z + pz];
      },
      9,
      2,
    );
    g.flush(i ? '小龙湫' : '大龙湫', (geo, mat) => {
      const pos = geo.getAttribute('position'),
        colors = [],
        uv = geo.getAttribute('uv'),
        c = new T.Color();
      for (let n = 0; n < pos.count; n++) {
        const px = pos.getX(n),
          pz = pos.getZ(n),
          r = poolRadius(px, pz, b);
        c.copy(deep)
          .lerp(pale, clamp(0.45 + 0.36 * noise(px * 0.06, pz * 0.07)))
          .lerp(edge, smooth(0.78, 1.24, r));
        c.lerp(new T.Color(0xb4ddce), 1 - smooth(0, 0.59, r));
        colors.push(c.r, c.g, c.b);
        uv.setXY(n, (px - X) / 15, (pz - Z) / 15);
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    });
    // A ballistic centreline with sideways entrainment. Texture v measures
    // elapsed time, so individual streams naturally accelerate as they fall.
    function point(t, k, side = 0) {
      const gust = 2.36 * sin(11.8 * t + k * 0.57) * t * t + 2.47 * noise(t * 13, k * 0.61) * t;
      const spread = (1.36 + 3.9 * t * t) * scale;
      return [
        x + dx * t + gust * scale + side * spread - scale * (7 * sin(t * PI) + 1.77 * sin(6 * t)),
        y + lip * (1 - t * t),
        z - 1.6 + dz * t + 0.48 * sin(t * 6 + k * 0.84) + t * t * k * scale,
      ];
    }
    for (let k = 0; k < falls.length; k++) {
      g.sheet(
        falls[k],
        13,
        118,
        (u, v) => {
          const t = v * 1.008;
          const side =
            (0.5 - u) * (2.1 + k * 0.69) + 0.19 * sin(k + t * 8) * k + 0.16 * noise(4 * u, 22 * t);
          const p = point(t, k, side);
          p[2] += scale * (0.48 * sin(13 * u + 5 * t + k) + 0.83 * noise(9 * u, 11 * t) + k * 0.28);
          return p;
        },
        1,
        3.3 + k * 0.53,
      );
    }
    for (let k = 0; k < 79; k++) {
      const start = 0.021 + rand() * 0.74,
        stop = Math.min(1.004, start + 0.07 + rand() * 0.48),
        side = rand() * 4 - 2;
      const w = 0.036 + 0.088 * rand();
      g.sheet(
        ray,
        2,
        16,
        (u, v) => point(start + (stop - start) * v, 1 + rand() * 0.22, side + (u - 0.5) * w),
        1,
        1,
      );
    }
    // Cross-cut jets and airborne droplets over the impact point.
    for (let k = 0; k < 115; k++) {
      const a = k * 2.4,
        d = scale * rand() * 13,
        h = 1 + scale * rand() * 7,
        w = scale * (3.5 + rand() * 7.2);
      const px = X + sin(a) * d,
        pz = Z + cos(a) * d;
      g.sheet(
        foam,
        6,
        5,
        (u, v) => [
          px + w * (u - 0.5) * cos(a),
          y - 0.3 + h * v,
          pz + w * (u - 0.5) * sin(a) + h * v * v * 0.45,
        ],
        1,
        1,
      );
    }
    for (let k = 0; k < 45; k++) {
      const r = scale * (4 + k * 0.49),
        h = scale * (4 + 14 * rand()),
        theta = k * 2.4;
      const px = X + r * sin(theta),
        pz = Z + r * cos(theta);
      g.sheet(
        mist,
        4,
        6,
        (u, v) => [
          px + h * (u - 0.5) * 2.9 * cos(theta),
          y - 3 + v * h * 1.66,
          pz + h * (u - 0.5) * 2.9 * sin(theta),
        ],
        1,
        1,
      );
    }
    for (let k = 0; k < 93; k++) {
      const a = rand() * TAU,
        d = scale * (3 + 16 * rand()),
        r = scale * (0.5 + rand() * 5);
      g.sheet(
        foam,
        3,
        3,
        (u, v) => [
          X + cos(a) * d + r * (u - 0.5) * 2,
          y + 0.15 + rand() * 0.03,
          Z + sin(a) * d + r * (v - 0.5),
        ],
        1,
        1,
      );
    }
    g.flush(i ? '小龙湫 · 飞瀑' : '连云嶂 · 飞瀑');
    for (let k = 0; k < 159; k++) {
      const a = TAU * rand(),
        r = 0.908 + rand() * 0.34;
      const px = X + sin(a) * rx * r,
        pz = Z + cos(a) * rz * r;
      if (pz < z - 4) continue;
      const w = 0.49 + rand() * 2.5;
      g.oval(
        k % 4 === 0 ? m.weathered : m.edge,
        px,
        y - 0.31,
        pz,
        w * 1.21,
        w * 0.73,
        w,
        0.86 * (rand() - 0.5),
        8,
        5,
      );
    }
    g.flush('水际 · 砾石滩');
  }

  const stream = film.clone();
  stream.name = '溪水 · 倒影';
  stream.vertexColors = false;
  stream.color.set(0x46968b);
  for (const p of streams) {
    g.sheet(
      stream,
      129,
      20,
      (u, v) => {
        const s = 138 * u - 69,
          { bend, width, y } = streamShape(p, s);
        const [x, , z] = streamPoint(p, s, bend + width * 1.51 * (2 * v - 1));
        return [x, y + 0.043 * noise(x * 0.9, z * 0.68), z];
      },
      8,
      1,
    );
    for (let k = 0; k < 176; k++) {
      const s = 128 * rand() - 64,
        { bend, width, y } = streamShape(p, s);
      const d = bend + width * (rand() > 0.5 ? 1 : -1) * (0.82 + 0.61 * rand());
      const [x, , z] = streamPoint(p, s, d);
      const w = 0.29 + rand() * 1.9;
      g.oval(
        k % 3 ? m.edge : m.weathered,
        x,
        y - 0.34,
        z,
        w,
        0.92 * w,
        w * 1.17,
        0.81 * rand(),
        8,
        4,
      );
    }
    g.flush(p.id === 'bridge' ? '鸣玉溪与凝碧潭' : '锦溪');
  }
  return (t, night) => {
    for (const [map, speed] of scroll) map.offset.y = -t * speed;
    ripples.offset.set(t * 0.019, t * 0.03);
    mist.opacity = 0.187 + 0.041 * sin(t * 0.69);
    foam.opacity = 0.64 + 0.041 * sin(t * 3.71);
    for (const [i, mat] of falls.entries()) mat.emissiveIntensity = night ? 0.11 : 0.42 - i * 0.051;
    ray.emissiveIntensity = night ? 0.086 : 0.68;
  };
}
