import * as T from 'three';
import { noise, smooth, clamp, seedRandom, basins } from './height.js';
import { sides, TAU } from './geometry.js';
import { gallery, nearby, place } from './plan.js';
const { sin, cos, max, min, abs, PI, hypot } = Math;
const signed = (a, k) => Math.sign(a) * abs(a) ** k;
const blend = (a, b, t) => a + (b - a) * t;
export function sculpt(g, m, plants, obstacles, height) {
  const rand = seedRandom(8123);
  function spire(
    x,
    y,
    z,
    profile,
    {
      quality = 0,
      front = 0,
      power = 0.62,
      rough = 0.12,
      coat = m.rock,
      trees = 0,
      brush = 0,
      exclude = false,
    } = {},
  ) {
    const phi = rand() * 25,
      ca = cos(front),
      sa = sin(front);
    const a = quality === 2 ? 88 : quality ? 40 : 21,
      b = quality === 2 ? 222 : quality ? 64 : 28;
    const bottom = profile[0][0],
      top = profile.at(-1)[0];
    const radii = profile.map((p) => p[2] + p[3]);
    const diameter = radii.reduce((a, b) => a + b, 0) / profile.length;
    let minX = Infinity,
      maxX = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    const f = (u, t) => {
      const h = blend(bottom, top, t);
      let i = 1;
      while (i < profile.length - 1 && profile[i][0] < h) i++;
      const p = profile[i - 1],
        q = profile[i],
        v = clamp((h - p[0]) / (q[0] - p[0]));
      const s = (k) => blend(p[k] ?? 0, q[k] ?? 0, v * 0.76 + 0.24 * smooth(0, 1, v));
      const angle = TAU * u,
        du = cos(angle),
        dv = sin(angle);
      const l = phi + du * 2.1 + kink(h, phi),
        r = dv * 2.35 + phi - h * 0.006;
      const layer = noise(l + h * 0.044, r + h * 0.015);
      const joint = Math.abs(noise(l * 1.91, r * 2.14));
      const blocks = 1 - smooth(0.014, 0.137, joint);
      const grain = noise(phi + h * 0.26 + du * 16, dv * 15 - h * 0.07);
      const beds = abs(noise(phi + du * 0.72 + h * 0.001, dv * 0.24 + h * 0.086));
      const ridge =
        1 +
        rough *
          (noise(l, r) * 1.11 +
            layer * 0.47 +
            grain * 0.37 -
            blocks * 0.88 -
            (1 - smooth(0.012, 0.092, beds)) * 0.61);
      const side = s(1) + s(2) * signed(du, power) * ridge;
      const depth = s(4) + s(3) * signed(dv, power) * ridge;
      const X = x + ca * depth + sa * side,
        Z = z + ca * side - sa * depth;
      const H = y + h + min(top - h, diameter) * rough * (0.15 * grain + 0.22 * layer);
      const foot = t < 0.53 ? min(0, height(X, Z) - y - bottom - 16) * (1 - smooth(0, 0.53, t)) : 0;
      return [X, H + foot, Z];
    };
    g.sheet(
      coat,
      a,
      b,
      (u, v) => {
        const p = f(u, v);
        if (v > 0.05) {
          minX = min(minX, p[0]);
          maxX = max(maxX, p[0]);
          minZ = min(minZ, p[2]);
          maxZ = max(maxZ, p[2]);
        }
        return p;
      },
      max(1, Math.round((PI * diameter) / 18)),
      (top - bottom) / 17,
    );
    if (!exclude) obstacles.push([minX, minZ, maxX, maxZ, y + top]);
    for (let i = 0; i < trees + brush; i++) {
      const pine = i < trees,
        u = Math.floor(rand() * a) / a,
        v = Math.round(b * (pine ? 0.955 + rand() * 0.044 : 0.24 + rand() * 0.73)) / b;
      const [X, H, Z] = f(u, v);
      if ((nearby(X, Z)?.d ?? 49) < 6 || H < height(X, Z) - 1) continue;
      const d = 1.3 + 2.1 * rand();
      if (pine) plants.tree(X, H - 0.21, Z, 3.6 + 4.5 * rand(), true, quality ? 'rock' : false);
      else
        for (let j = 0; j < 4; j++) {
          const [x0, y0, z0] = f((u + (j % 2) / a) % 1, max(0.02, v - Math.floor(j / 2) / b));
          plants.clump(x0, y0, z0, d * 1.37, d * 0.72, d * 1.39, true, 0.89 + rand() * 0.38);
        }
    }
    return f;
  }
  function kink(h, seed) {
    return 0.09 * sin(seed + h * 0.083) + 0.034 * sin(seed * 3 + h * 0.31);
  }
  function tor(x, z, H, r, d, lean = 0, opts = {}) {
    const ground = height(x, z),
      size = max(8, H - ground),
      bottom = min(ground - 14, H - 42);
    const x0 = rand() * 0.17;
    const p = [
      [bottom - H, -lean, 1.46, 1.26],
      [-size * 0.73, -lean * 0.8, 1.12, 1.1],
      [-size * 0.38, -lean * 0.4, 0.91, 1],
      [-size * 0.35, -lean * 0.35, 0.87, 0.94],
      [-size * 0.29, -lean * 0.27, 0.94, 0.98],
      [-size * (0.1 + x0 * 0.3), 0, 0.86, 0.81],
      [-size * 0.032, lean * 0.13, 0.63 - x0, 0.62],
      [0, lean * 0.25, 0.001, 0.001],
    ];
    spire(
      x,
      H,
      z,
      p.map(([y, s, u, v]) => [y, s, r * u, d * v, lean * v * 0.29]),
      opts,
    );
  }

  carveWaterfallCliffs();
  function carveWaterfallCliffs() {
    for (const [i, b] of basins.entries()) {
      const { x, y, z, lip } = b,
        width = i ? 69 : 153;
      const mat = m.rock.clone();
      mat.name = '流纹岩 · ' + (i ? '小龙湫' : '连云嶂');
      mat.vertexColors = true;
      const na = i ? 144 : 308,
        nb = i ? 89 : 207;
      function edge(u, t) {
        const X = (u * 2 - 1) * width,
          r = abs(X) / width;
        const wall =
          0.61 * sin(X * 0.087) +
          0.33 * sin(0.22 * X + 1.45 * t) +
          1.27 * noise(X * 0.022, t * 1.64);
        const ledges = noise(X * 0.013, t * 11.7) + 0.71 * noise(X * 0.048 + t * 0.72, t * 21);
        const joint = 1 - smooth(0.005, 0.116, abs(noise(X * 0.075 + 1.7 * t, t * 4.2)));
        const small = 0.56 * noise(X * 0.22, t * 69) + 0.34 * noise(X * 0.53, t * 119);
        const seam = 1 - smooth(0.007, 0.112, abs(noise(X * 0.023, t * 15)));
        const w = smooth(2, 19, abs(X)) + 1 - smooth(0.74, 0.99, t);
        const rise =
          smooth(1, 72, abs(X)) *
            ((X < 0 ? 0.057 : 0.098) + 0.048 * noise(X * 0.021, 27) + 0.023 * sin(X * 0.108)) +
          0.048 * smooth(24, 86, X);
        const H = lip * (1 + rise) * t + w * (0.46 * small + 0.62 * ledges) - 21 * (1 - t);
        const jut =
          lip *
          (0.75 * r ** 2.36 +
            0.028 * wall +
            0.012 * ledges -
            0.009 * joint +
            0.004 * small -
            0.004 * seam);
        const bowl = -lip * (0.038 + 0.114 * sin(PI * t)) * (1 - smooth(0.37, 0.96, r));
        const notch = 1 - smooth(0, 0.89, abs(X) / (i ? 12 : 35));
        const Z =
          blend(jut + bowl, 0, (1 - smooth(2, 17, abs(X))) * smooth(0.76, 1, t)) -
          1.8 +
          notch * (1 - t) * 4;
        return [x + X + 0.47 * small * w, y + H, z + Z];
      }
      function rear(u, v) {
        const front = edge(u, 1),
          Z = front[2] - (i ? 52 : 152) * v;
        const x0 = front[0] + v * 8 * noise(34 * u, 3 * v);
        const H = front[1] + (i ? 6 : 22) * smooth(0, 0.61, v) * noise(19 * u, v * 8);
        return [x0, blend(H, min(H - 25, height(x0, Z) - 25), smooth(0.45, 1, v)), Z];
      }
      g.sheet(mat, na, nb, edge, width / 13, lip / 24);
      g.sheet(mat, na, 48, rear, width / 13, i ? 2.2 : 6.1);
      for (const s of [0, 1]) {
        const low = edge(s, 0.01);
        g.sheet(
          mat,
          15,
          nb,
          (u, v) => {
            const p = v > 0.81 ? rear(s, (v - 0.81) / 0.19) : edge(s, v / 0.81);
            return [p[0] + (s ? 1 : -1) * 31 * u, blend(p[1], low[1] - 32, u), p[2]];
          },
          2,
          8,
        );
      }
      g.flush(i ? '卧龙谷' : '连云嶂', (geo) => {
        const p = geo.attributes.position,
          colors = [];
        for (let k = 0; k < p.count; k++) {
          const px = p.getX(k) - x,
            t = (p.getY(k) - y) / lip,
            pz = p.getZ(k) - z;
          const f = noise(px * 0.11, t * 7.1) + 0.73 * noise(px * 0.39, t * 46);
          const wet = 1 - smooth(6, lip * 0.38, abs(px) + 0.24 * pz + f * 6);
          const a = clamp(
            0.47 + 0.49 * t + 0.17 * f - 0.28 * wet - 0.27 * (1 - smooth(0.08, 0.46, t)),
            0.083,
            1,
          );
          const rust = smooth(0.22, 0.68, noise(px * 0.024, t * 4));
          colors.push(
            a * (1 - 0.12 * wet),
            a * (0.96 - 0.091 * rust),
            a * (0.9 - 0.14 * rust + 0.14 * wet),
          );
        }
        geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      });
      for (let n = 0; n < (i ? 306 : 878); n++) {
        const u = Math.floor(rand() * na) / na;
        const [X, H, Z] =
          n % 3 === 1
            ? rear(u, Math.floor(rand() * 25) / 48)
            : edge(u, (6 + Math.floor(rand() * (nb - 6))) / nb);
        if (abs(X - x) < lip * 0.058 || (nearby(X, Z)?.d ?? 49) < 7) continue;
        if (n % 13 === 1)
          plants.tree(X, H - 0.39, Z, 4.1 + rand() * 6, true, n % 3 === 0 ? 'rock' : false);
        else if (n % 3 === 1 || noise(X / 18, H / 22) > 0.26) {
          const d = 0.83 + rand() * 3.1;
          plants.clump(X, H, Z, d * 2, d * 1.2, d * 1.65, false, 0.88 + rand() * 0.36);
        }
      }
      for (let j = -6; j <= 6; j++) {
        const p = edge((j + 6) / 12, 0.5),
          q = edge((j + 6) / 12, 1);
        obstacles.push([p[0] - width / 12, p[2] - 27, p[0] + width / 12, p[2] + 4, q[1]]);
      }
      for (let n = 0; n < (i ? 115 : 395); n++) {
        const u = Math.round(rand() * na) / na;
        const [X, H, Z] = rear(u, Math.floor(rand() * 19) / 48);
        if (abs(X - x) < 8 || (nearby(X, Z)?.d ?? 49) < 5) continue;
        if (n % 5 === 2)
          plants.tree(X, H - 0.27, Z, 4.9 + rand() * 8, true, n % 13 === 2 ? 'rock' : false);
        else
          plants.clump(
            X,
            H,
            Z,
            4.2 + rand() * 3.3,
            2 + rand() * 3,
            5.5,
            true,
            0.82 + rand() * 0.44,
          );
      }
      g.flush(i ? '小龙湫 · 岩檐' : '大龙湫 · 岩檐');
    }
  }
  // The two narrow blades of the scissor peak share a flared base.
  spire(
    -3573,
    54,
    1063,
    [
      [-16, 0, 33, 32],
      [23, -3, 26, 25],
      [73, -6, 17, 18],
      [112, -10, 11, 14],
      [154, -19, 7.9, 11],
      [168, -21, 2, 5],
      [170, -22, 0.02, 0.02],
    ],
    { quality: 1, front: 1.2, trees: 2, brush: 17 },
  );
  spire(
    -3573,
    54,
    1063,
    [
      [-17, 0, 27, 31],
      [44, 0, 20, 20],
      [81, 7, 15, 21],
      [113, 13, 8, 13],
      [132, 21, 4, 6],
      [138, 24, 0.02, 0.02],
    ],
    { quality: 1, front: 1.2, brush: 13 },
  );
  for (const [x, z, H, r, d] of [
    [-4115, 798, 311, 42, 59],
    [-4094, 865, 258, 33, 42],
    [-4076, 960, 221, 32, 45],
    [-3801, 786, 295, 31, 63],
    [-3811, 831, 278, 39, 36],
    [-4077, 721, 313, 49, 29],
    [-3736, 904, 217, 26, 31],
    [-3713, 899, 189, 21, 32],
    [-3636, 819, 197, 28, 32],
    [-3635, 1251, 182, 23, 28],
    [-3604, 1268, 149, 17, 29],
    [-271, 138, 154, 37, 46],
    [-330, 176, 132, 28, 43],
    [-306, 158, 115, 36, 38],
  ])
    tor(x, z, H, r, d, 11 * (rand() - 0.5), {
      quality: 1,
      trees: 5,
      brush: 16,
      power: 0.54,
      rough: 0.176,
    });
  g.flush('大龙湫 · 剪刀峰与群崖');
  // Tianzhu and Zhanqi are the two abutments of the high wire.
  spire(
    -152,
    -46,
    216,
    [
      [-78, 0, 62, 57],
      [19, 8, 58, 53],
      [76, 3, 51, 42],
      [100, -1, 38, 37],
      [165, -8, 35, 34],
      [228, -4, 31, 29],
      [244, 2, 35, 32],
      [261, 0, 21, 21],
      [266, 0, 0.07, 0.07],
    ],
    { quality: 2, power: 0.61, trees: 6, brush: 20, front: 1.46 },
  );
  spire(
    192,
    -46,
    244,
    [
      [-60, 0, 78, 64],
      [24, 16, 69, 64],
      [105, 10, 57, 45],
      [172, 4, 52, 36],
      [206, -3, 55, 37],
      [228, -6, 49, 26],
      [246, -4, 30, 19],
      [257, -1, 15, 10],
      [260, 0, 0.03, 0.03],
    ],
    { quality: 2, power: 0.51, trees: 7, brush: 18, front: 1.38 },
  );
  tor(-148, 103, 113, 18, 16, 4, { quality: 1, trees: 3, brush: 7 });
  tor(-176, 122, 133, 18, 16, -2, { quality: 1, trees: 3, brush: 7 });
  // Horizontal welded tuff bands curve across the back of Lingyan temple.
  for (let i = 0; i < 7; i++) {
    const x = -58 + 54 * i;
    const z = -104 - Math.cos(i * 0.68) * 13;
    const H = 156 + 24 * sin(1.52 * i);
    tor(x, z, H, 39 + rand() * 13, 36 + rand() * 9, 6 * (rand() - 0.5), {
      quality: 1,
      power: 0.57,
      rough: 0.135,
      trees: 6,
      brush: 15,
    });
  }
  g.flush('天柱与展旗');
  // A slit cuts the joined palms from the bottom shrine to the high skylight.
  const base = 2258;
  for (const side of sides) {
    const nx = 161,
      ny = 166;
    const inner = (v, t) => {
      const z = -2070 + v * 180;
      const a = noise(6 * v, t * 4) + noise(v * 14, t * 10) * 0.42;
      const H = (side < 0 ? 173 : 203) * (0.85 + 0.15 * sin(v * PI)) + (side > 0 ? 10 : 6) * a;
      const lip = 4.8 + 1.67 * smooth(-0.04, 0.71, t) - 5.34 * smooth(0.49, 1, t) + 0.68 * a;
      return [base + side * lip, -128 + (H + 25) * t, z];
    };
    const outer = (v, t) => {
      const x0 = inner(v, 1);
      const theta = sin(PI * v);
      const a = noise(2 * v, t * 3) + noise(v * 13, t * 8) * 0.5 + noise(v * 45, t * 29) * 0.2;
      const width = (side > 0 ? 89 : 65) * (0.74 + 0.26 * theta);
      return [
        x0[0] + side * width * 1.36 * (0.38 + t * 0.77) * (0.9 + 0.14 * a),
        blend(x0[1] + 8 * a, -142, t ** 1.84),
        x0[2] + t * 9 * a,
      ];
    };
    const roof = (v, t) => {
      const p = inner(v, 1),
        q = outer(v, 0);
      return [
        blend(p[0], q[0], t),
        blend(p[1], q[1], t) + sin(PI * t) * (9 + noise(v * 12, t * 5) * 9),
        p[2],
      ];
    };

    // The front is constrained on all four edges so no slit opens where
    // either shoulder runs into the crest. Match the endpoint grid exactly.
    const front = (v, t) => {
      const a = inner(1, t),
        b = outer(1, 1 - t),
        c = roof(1, v);
      const rim = noise(v * 7, t * 3) + noise(v * 22, t * 21) * 0.42;
      const y = blend(a[1], b[1], v) + (c[1] - blend(inner(1, 1)[1], outer(1, 0)[1], v)) * t ** 3;
      const z = blend(a[2], b[2], v) + sin(v * PI) * smooth(1, 0.53, t) * (23 + 7 * rim);
      return [blend(a[0], b[0], v), y + 3 * rim * sin(v * PI) * (1 - t), z];
    };
    g.sheet(m.edge, nx, ny, (u, t) => inner(side < 0 ? 1 - u : u, t), 10, 9);
    g.sheet(m.rock, nx, ny, (u, t) => outer(side < 0 ? 1 - u : u, t), 10, 9);
    g.sheet(m.weathered, nx, 68, (u, t) => roof(side < 0 ? 1 - u : u, t), 9, 2);
    g.sheet(m.rock, 68, ny, (u, t) => front(side < 0 ? 1 - u : u, t), 5, 8.5);
    obstacles.push([
      side > 0 ? base + 3 : base - 82,
      -2070,
      side > 0 ? base + 92 : base - 3,
      -1872,
      side > 0 ? 104 : 76,
    ]);
    for (let i = 0; i < 148; i++) {
      const u = Math.floor(rand() * 63 + 3) / 68,
        v = Math.floor(rand() * 162 + 2) / ny;
      const [x, h, z] = front(u, v);
      if ((nearby(x, z)?.d ?? 49) < 6) continue;
      if (i % 14 === 1) plants.tree(x, h - 0.15, z, 4.7 + rand() * 5.5, true, 'rock');
      else if (noise(x * 0.14, h * 0.22) > 0.15)
        plants.clump(x, h, z, 4 + rand() * 3, 2.14 + rand() * 1.1, 4.7, true, 1);
    }
  }
  tor(2171, -1949, 28, 19, 45, 9, { quality: 1, trees: 6, brush: 26 });
  tor(2340, -1998, 97, 35, 41, 5, { quality: 1, trees: 8, brush: 13 });
  tor(2397, -1930, 16, 19, 26, 3, { quality: 1, trees: 4, brush: 12 });
  g.flush('合掌峰及观音洞');

  const stations = gallery.path.filter(
    (p, i) => i % 4 === 0 && p.s > gallery.at.gallery.s - 10 && p.s < gallery.at.suspension.s - 3,
  );
  function shelf(i, t) {
    const p = stations[i],
      a = noise(p.s * 0.029, t * 0.64),
      b = noise(p.s * 0.14, t * 5.3),
      c = noise(p.s * 0.52, t * 17);
    const d = 2.1 + 1.9 * a + 0.78 * b + 0.38 * c;
    const overhang = 1 - smooth(0, 73, abs(p.s - gallery.at.cavity.s));
    const inside =
      2.67 + max(0.12, d) + (t < 0.32 ? -8 * (1 - t / 0.32) : 0.43 * b) + smooth(0.84, 1, t) * 12;
    const [x, , z] = place(p, inside - overhang * 4 * smooth(0.68, 0.83, t));
    const h = p.y + blend(-54, 69 + 32 * a + 9 * b, t);
    return [x, h, z];
  }
  g.sheet(m.rock, stations.length - 1, 68, (_, v, i) => shelf(i, v), 26, 6);
  for (let i = 2; i < stations.length; i += 2) {
    const p = stations[i],
      [X, , Z] = place(p, 39);
    if (i % 10 === 2 && (nearby(X, Z)?.d ?? 49) > 27)
      tor(X, Z, p.y + 82 + rand() * 29, 11 + rand() * 6, 14, 2, { quality: 1, trees: 4, brush: 4 });
    const [x, y, z] = shelf(i, Math.floor(48 + 18 * rand()) / 68);
    plants.clump(x, y, z, 4, 2, 4, true, 1);
  }
  for (const [x, z, H, r, d] of [
    [-2019, 394, 302, 33, 36],
    [-2032, 404, 285, 16, 28],
    [-2045, 385, 319, 24, 33],
    [-2199, 403, 305, 22, 27],
    [-2176, 410, 275, 17, 26],
    [-2243, 356, 336, 44, 23],
    [-2210, 483, 221, 26, 23],
    [-2017, 481, 208, 19, 26],
    [-2043, 507, 190, 26, 22],
  ]) {
    tor(x, z, H, r, d, 8 * (rand() - 0.5), {
      quality: 1,
      power: 0.63,
      trees: 5,
      brush: 16,
      rough: 0.144,
    });
  }
  g.flush('方洞栈道 · 倒悬岩壁');
  for (let j = 0; j < 122; j++) {
    const x = -4230 + rand() * 7610,
      z = -2240 + rand() * 3890;
    if (
      nearby(x, z) ||
      hypot(x + 3948, z - 819) < 425 ||
      hypot(x, z) < 480 ||
      hypot(x - 2258, z + 1975) < 512
    )
      continue;
    const y = height(x, z);
    if (y < -34 || y > 643) continue;
    const r = 12 + rand() * 21;
    tor(x, z, y + 44 + rand() * 45, r * 0.84, r, rand() * 14 - 7, {
      trees: 2,
      brush: 4,
      power: 0.48 + rand() * 0.22,
    });
  }
  g.flush('凝灰岩 · 远峰');
}
