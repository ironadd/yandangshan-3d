import { sides } from './geometry.js';
import { sections, positions, place, gallery, cave } from './plan.js';
import { seedRandom, streamPoint, streams } from './height.js';
const { sin, cos, abs, PI } = Math;
function plaque(g, m, name, x, y, z, w, h) {
  g.box(m.frame, x, y, z, w + 0.12, h + 0.11, 0.094);
  g.panel(m.lettering(name, 'plaque'), x, y, z + 0.049, w, h);
}
function roof(g, m, w, d, y, rise) {
  // Swept tiled eaves with raised corners, individual roll tiles and end caps.
  for (const side of sides) {
    const line = (u, v) => {
      const sweep = Math.pow(Math.abs(u * 2 - 1), 4);
      return [
        (u - 0.5) * w,
        y + rise * (1 - v) ** 1.55 + 0.31 * sweep * v ** 2,
        side * v * d * 0.5,
      ];
    };
    g.sheet(m.tile, 24, 7, (u, v) => line(side === 1 ? 1 - u : u, v), w, d * 0.5);
    const count = Math.round(w / 0.23);
    for (let i = 0; i <= count; i++) {
      const p = Array.from({ length: 6 }, (_, j) => line(i / count, j / 5));
      g.tube(i % 4 ? m.cap : m.tile, p, 0.051, 5);
    }
    g.tube(
      m.timber,
      Array.from({ length: 17 }, (_, i) => line(i / 16, 1)),
      0.106,
      7,
    );
    for (const x of sides)
      g.tube(
        m.cap,
        Array.from({ length: 8 }, (_, i) => line((x + 1) / 2, i / 7)),
        0.126,
      );
  }
  g.tube(
    m.cap,
    [
      [-w * 0.55, y + rise + 0.44, 0],
      [-w * 0.485, y + rise + 0.09, 0],
      [w * 0.485, y + rise + 0.09, 0],
      [w * 0.55, y + rise + 0.44, 0],
    ],
    0.155,
    9,
  );
}
function inn(g, m, name, w, d, H, lamps) {
  const W = w / 2,
    D = d / 2;
  for (const side of sides) {
    for (let j = 0; j <= 4; j++) {
      const x = (j / 4 - 0.5) * w;
      if (abs(x) < 1.9) continue;
      g.pillar(m.lacquer, x, H * 0.5, side * D, 0.15, 0.131, H);
      g.pillar(m.stoneRail, x, 0.19, side * D, 0.245, 0.203, 0.42);
      for (const dir of sides) {
        g.box(m.timber, x + dir * 0.24, H - 0.44, side * D, 0.82, 0.13, 0.15, dir * 0.72);
      }
    }
    g.box(m.timber, 0, H - 0.14, side * D, w + 0.8, 0.31, 0.29);
    g.box(m.timber, side * W, H - 0.14, 0, 0.28, 0.26, d + 0.65);
    g.box(m.timber, side * W, 0.55, 0, 0.43, 0.095, d - 0.3);
    g.box(m.lacquer, side * W, 0.24, 0, 0.24, 0.52, d - 0.4);
    g.box(m.timber, side * W, 1.04, 0, 0.14, 0.14, d);
    g.box(m.frame, side * W, H - 0.5, 0, 0.26, 0.39, d);
    for (let j = 0; j < d; j += 1.24)
      g.pillar(m.lacquer, side * W, 0.78, j - D, 0.049, 0.049, 0.52, 6);
    g.tube(
      m.iron,
      [
        [side * (W - 0.54), H - 0.1, D + 0.26],
        [side * (W - 0.54), H - 0.48, D + 0.26],
      ],
      0.022,
    );
    const x = side * (W - 0.54),
      z = D + 0.26;
    g.oval(lamps, x, H - 0.77, z, 0.246, 0.34, 0.246);
    for (const dir of sides) g.pillar(m.brass, x, H - 0.77 + 0.317 * dir, z, 0.144, 0.144, 0.071);
    g.pillar(m.lacquer, x, H - 1.23, z, 0.028, 0.068, 0.29);
  }
  if (w > 10) {
    for (const s of sides) {
      g.box(m.plaster, s * (W - 1), H * 0.46, 0, 2, H * 0.92, d);
      g.box(m.glass, s * (W - 1), 1.91, D + 0.05, 1.65, 1.4, 0.09);
      for (let i = 0; i < 6; i++) {
        g.box(m.frame, s * (W - 0.23 - 0.31 * i), 1.91, D + 0.12, 0.05, 1.52, 0.07);
      }
    }
  }
  roof(g, m, w + 1.84, d + 2.5, H + 0.03, 1.73);
  plaque(g, m, name, 0, H - 0.42, D + 0.22, Math.min(4.6, w * 0.49), 0.79);
}

function terrace(g, m, p, w, d, depth = 3) {
  g.at(p.x, p.y, p.z, 0, () => {
    g.box(m.base, 0, -depth / 2 - 0.18, 0, w, depth, d);
    for (let i = -5; i <= 5; i++)
      g.box(m.paving[(Math.abs(i) + 1) % 3], (i * w) / 11, -0.124, 0, w / 11 - 0.021, 0.19, d);
  });
}

export function architecture(g, m, lights) {
  const rand = seedRandom(1663);

  const { court, temple, monastery, scissors, gate, little, summit, foam, shower } = positions;
  const fork = (p) => Math.hypot(p.x + 80, p.z - 94) < 4;
  for (const { zone, path } of sections) {
    const sea = zone === 'gallery' || zone === 'pool';
    let k = 0,
      depth = 0;
    const title = path[0].label;
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        q = path[i],
        a = place(p, -p.w),
        b = place(p, p.w);
      const at = (f, h) => [f[0], h, f[2]];
      const c = place(q, q.w),
        d = place(q, -q.w);
      const mat = m.paving[i % 4];
      const h = (p.y + q.y) * 0.5,
        h2 = i === path.length - 1 ? q.y : (q.y + path[i + 1].y) * 0.5;
      g.quad(mat, at(a, h), at(b, h), at(c, h), at(d, h), p.w, 0.68);
      if (abs(h2 - h) > 0.003) g.quad(m.base, at(d, h), at(c, h), at(c, h2), at(d, h2), 1, 0.17);
      for (const [u, v] of [
        [b, c],
        [d, a],
      ])
        g.quad(m.base, at(u, h), at(v, h), at(v, v[1] - 0.69), at(u, u[1] - 0.69), 0.56, 0.55);
      if (sea)
        g.quad(m.base, at(a, p.y - 0.69), at(d, q.y - 0.69), at(c, q.y - 0.69), at(b, p.y - 0.69));
    }
    g.flush(title + ' · 路面');
    for (let i = 1; i < path.length; i++) {
      const p = path[i];
      if (
        p.s - depth >= 6.1 &&
        zone === 'gallery' &&
        p.s > gallery.at.gallery.s &&
        p.s < gallery.at.suspension.s
      ) {
        depth = p.s;
        g.tube(m.base, [place(p, -1.35, -0.79), place(p, 4.8, -0.79)], 0.285, 5);
        g.tube(m.base, [place(p, -1.1, -0.86), place(p, 3.1, -4.21)], 0.26, 5);
      }
      if (p.s - path[k].s < (sea ? 3.1 : 4.9) && i !== path.length - 1 && !p.id) continue;
      const from = k,
        q = path[k];
      k = i;
      if (fork(p) || fork(q) || Math.hypot(p.x, p.z - 33) < 31) continue;
      for (const side of sides) {
        const x = p.w - 0.107;
        const rail = streams.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < 10)
          ? m.stoneRail
          : sea
            ? m.frame
            : m.timber;
        const [X, Y, Z] = place(p, side * x);
        g.pillar(rail, X, Y + 0.506, Z, 0.079, 0.063, 1.17, 6);
        g.pillar(m.base, X, Y + 0.087, Z, 0.113, 0.109, 0.189, 6);
        for (const y of [0.31, 1.07])
          g.tube(rail, [place(q, side * x, y), place(p, side * x, y)], y > 0.6 ? 0.056 : 0.035, 5);
        if (sea || zone === 'cave') {
          const mid = path[(i + from) >> 1];
          g.tube(
            rail,
            [
              place(q, side * x, 0.54),
              place(mid, side * x, 0.44 + 0.42 * rand()),
              place(p, side * x, 0.73),
            ],
            0.032,
            4,
          );
          g.tube(rail, [place(mid, side * x, 0.44), place(mid, side * x, 1.08)], 0.035, 4);
        }
      }
      if (p.id && p.s > 18 && path.at(-1).s - p.s > 12) {
        const [x, y, z] = place(p, p.w + 0.07);
        g.at(x, y, z, p.angle + PI, () => {
          g.box(m.frame, 0, 0.77, 0, 0.147, 1.7, 0.14);
          plaque(g, m, p.label, 0, 1.51, 0, 1.61, 0.47);
          g.box(m.cap, 0, 1.821, 0, 1.89, 0.105, 0.35);
        });
      }
    }
    g.flush(title + ' · 仿枝栏杆与里程牌');
  }

  // The arch and the hexagonal pavilion of Guohe bridge.
  for (const p of streams) {
    for (const side of sides) {
      const spring = (v) => -5.37 + 4.26 * Math.sin(Math.PI * v) ** 0.66;
      g.sheet(
        m.base,
        56,
        8,
        (u, v) => streamPoint(p, p.w * side, (u - 0.5) * 15.84, spring(u) * (1 - v) - 0.47 * v),
        5.7,
        3,
      );
      for (let k = 0; k < 27; k++) {
        const start = k / 27,
          end = (k + 1) / 27;
        g.sheet(k % 3 ? m.paving[0] : m.stoneRail, 4, 1, (u, v) => {
          const t = start + u * (end - start - 0.001);
          return streamPoint(
            p,
            side * (p.w + 0.061),
            (t - 0.5) * (15.84 + 0.61 * v),
            spring(t) + v * 0.472,
          );
        });
      }
      const a = streamPoint(p, 0, side * 8.24);
      g.at(...a, p.angle, () => g.box(m.base, 0, -3.34, 0, 1.21, 5.87, 2 * p.w + 0.34));
    }
    g.sheet(
      m.edge,
      41,
      2,
      (u, v) =>
        streamPoint(
          p,
          p.w * (2 * v - 1),
          15.84 * (u - 0.5),
          -5.37 + 4.26 * Math.sin(Math.PI * u) ** 0.66,
        ),
      6,
      1,
    );
  }
  const rock = streamPoint(positions.bridge, 6.4, -12, 0.32);
  g.at(...rock, 0, () => {
    g.oval(m.rock, 0, -3.05, 0, 6.13, 3.5, 5.6, 0.04, 22, 12);
    g.turn(
      m.base,
      [
        [4, -0.7],
        [3.87, 0],
        [3.62, 0.38],
      ],
      12,
    );
    g.pillar(m.stoneRail, 0, 0.49, 0, 3.71, 3.71, 0.25, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3,
        x = 2.59 * sin(a),
        z = 2.59 * cos(a);
      g.pillar(m.stoneRail, x, 2.25, z, 0.145, 0.123, 3.64, 8);
      g.pillar(m.base, x, 0.85, z, 0.217, 0.177, 0.52, 8);
      g.tube(
        m.cap,
        [
          [x, 3.95, z],
          [3.52 * sin(a), 4.23, 3.52 * cos(a)],
        ],
        0.11,
        5,
      );
      g.tube(
        m.cap,
        [
          [0, 5.95, 0],
          [1.35 * sin(a), 4.73, 1.35 * cos(a)],
          [3.52 * sin(a), 4.23, 3.52 * cos(a)],
        ],
        0.088,
        5,
      );
      if (i !== 3)
        g.tube(
          m.stoneRail,
          [
            [x, 1.06, z],
            [2.59 * sin(a + PI / 3), 1.06, 2.59 * cos(a + PI / 3)],
          ],
          0.128,
          6,
        );
    }
    g.turn(
      m.tile,
      [
        [0.03, 3.81],
        [3.41, 4],
        [3.44, 4.22],
        [1.53, 4.6],
        [0.054, 5.93],
      ],
      6,
    );
    g.pillar(m.cap, 0, 6, 0, 0.33, 0.13, 0.61, 9);
    g.oval(m.cap, 0, 6.39, 0, 0.149, 0.235, 0.149);
    plaque(g, m, '果盒亭', 1.26, 3.34, 2.43, 1.51, 0.46);
  });
  g.flush('果盒亭与石拱桥');
  // Yellow plaster, round stone lattice windows and twin swept gables.
  const walls = m.plaster.clone();
  walls.color.set(0xf3c353);
  walls.name = '寺院黄墙';
  const brick = m.frame.clone();
  brick.color.set(0x863b24);
  brick.name = '漆木槛窗';
  const shrine = { ...m, plaster: walls, lacquer: brick };
  function hall(title, x, y, z, w, d, angle = 0) {
    g.at(x, y, z, angle, () => {
      g.box(m.base, 0, -0.37, 0, w + 1.6, 0.76, d + 1.61);
      g.box(walls, 0, 2.12, 0, w, 4.23, d);
      g.box(m.frame, 0, 4.25, 0, w + 0.36, 0.39, d + 0.46);
      for (const side of sides) {
        for (let j = -2; j <= 2; j++)
          g.box(brick, side * (w * 0.5 + 0.028), 2.16, d * 0.234 * j, 0.25, 4.23, 0.196);
        const X = side * w * 0.398;
        g.at(X, 2.45, d * 0.5 + 0.02, 0, () => {
          const rim = Array.from({ length: 33 }, (_, i) => [
            1.01 * cos((i * PI) / 16),
            1.01 * sin((i * PI) / 16),
            0.11,
          ]);
          g.tube(m.stoneRail, rim, 0.115);
          const grid = rim.slice(0, -1).map(([a, b]) => [a * 0.86, b * 0.86, 0.11]);
          grid.push(grid[0]);
          g.tube(m.frame, grid, 0.075);
          for (let i = -2; i <= 2; i++) {
            const h = Math.sqrt(0.77 - i * i * 0.115);
            g.box(m.frame, 0.34 * i, 0, 0.089, 0.052, 2 * h, 0.078);
            g.box(m.frame, 0, 0.34 * i, 0.092, 2 * h, 0.052, 0.078);
          }
        });
      }
      for (let j = -1; j <= 1; j++) {
        const X = j * w * 0.182;
        g.box(m.frame, X, 1.98, d * 0.5 + 0.081, w * 0.179, 3.97, 0.14);
        for (const side of sides) {
          const x0 = X + side * w * 0.046;
          g.box(brick, x0, 1.9, d * 0.5 + 0.2, w * 0.085, 3.72, 0.076);
          g.box(m.frame, x0, 2.61, d * 0.5 + 0.27, w * 0.072, 1.67, 0.09);
          for (let n = 0; n < 7; n++)
            g.box(m.timber, x0 + w * 0.011 * (n - 3), 2.61, d * 0.5 + 0.319, 0.036, 1.66, 0.046);
          for (let n = 0; n < 5; n++)
            g.box(m.timber, x0, 1.9 + n * 0.35, d * 0.5 + 0.323, w * 0.073, 0.035, 0.044);
          g.oval(m.brass, X + side * 0.21, 1.54, d * 0.5 + 0.278, 0.063, 0.083, 0.088);
        }
      }
      for (let i = -2; i <= 2; i++)
        if (i) g.pillar(brick, i * w * 0.145, 2.17, d * 0.5 + 0.64, 0.168, 0.161, 4.34, 9);
      roof(g, m, w + 3.68, d + 3.7, 4.31, 1.59);
      g.box(walls, 0, 6.54, 0, w * 0.84, 2.96, d * 0.83);
      for (let j = -8; j <= 8; j++) {
        g.box(m.frame, j * w * 0.048, 6.65, d * 0.416, w * 0.047, 2.17, 0.077);
        g.box(brick, j * w * 0.048, 6.65, d * 0.426, 0.073, 2.18, 0.082);
      }
      g.box(m.frame, 0, 7.78, 0, w * 0.87, 0.33, d * 0.91);
      roof(g, m, w * 0.88 + 2.19, d * 0.89 + 2.4, 7.88, 2.62);
      plaque(g, m, title, 0, 4.01, d * 0.5 + 1.1, 3.78, 0.97);
      g.panel(m.lettering('大雄宝殿', 'plaque', true), 0, 6.66, d * 0.5 + 0.34, 0.78, 2.25);
      for (const dir of sides) {
        g.oval(lights, dir * w * 0.442, 3.39, d * 0.5 + 1, 0.32, 0.53, 0.32);
        g.pillar(m.lacquer, dir * w * 0.442, 3.77, d * 0.5 + 1, 0.045, 0.058, 1.26);
      }
      for (let i = 0; i < 6; i++)
        g.box(m.paving[i % 4], 0, -0.08 - i * 0.146, d * 0.5 + 1 + i * 0.35, w * 0.61, 0.22, 0.37);
    });
  }
  g.box(m.base, 0, -53.19, 17, 74, 8, 69);
  for (let i = -23; i <= 23; i++)
    for (let j = 0; j < 57; j++) {
      const x = i * 1.55 + (j % 2) * 0.775,
        z = -16.84 + 1.21 * j;
      g.box(m.paving[Math.floor(rand() * 4)], x, -49.161 - 0.014 * rand(), z, 1.531, 0.252, 1.194);
    }

  hall('灵岩寺', 0, -48, 0, 22, 13.8);
  for (const s of sides) {
    g.at(s * 24, -49, 7, -s * PI * 0.5, () => {
      inn(g, shrine, s > 0 ? '钟楼' : '鼓楼', 13, 7.2, 4.1, lights);
      g.box(walls, 0, 1.9, -1.6, 12.73, 3.81, 1.16);
    });
    g.at(s * 12, -49, -16, 0, () => inn(g, shrine, '禅院', 19, 8.8, 4.54, lights));
    for (let i = 0; i < 36; i++) {
      const x = s * (9 + rand() * 9),
        z = 10 + rand() * 15;
      const d = 0.24 + rand() * 0.61;
      g.oval(m.edge, x, -49, z, d * 1.3, d * 0.73, d, 0.31, 7, 5);
      if (i % 5 === 1)
        for (let n = 0; n < 8; n++)
          g.oval(
            m.shrub,
            x + 0.36 * cos(n),
            -48.61 + rand() * 0.47,
            z + 0.36 * sin(n),
            0.38,
            0.39,
            0.4,
            0.16,
            6,
            4,
          );
    }
    for (let i = 0; i < 7; i++) {
      g.box(m.stoneRail, s * 16.7, -48.53, 12 + i * 3, 0.22, 1.13, 0.226);
      if (i < 6) g.box(m.stoneRail, s * 16.7, -48.16, 13.5 + i * 3, 0.161, 0.183, 2.97);
    }
    g.at(s * 6.5, -49, 13.3, 0, () =>
      g.turn(
        m.base,
        [
          [0.48, 0],
          [0.44, 0.29],
          [0.24, 0.35],
          [0.25, 1.24],
          [0.61, 1.38],
          [0.58, 1.49],
          [0.31, 1.53],
          [0.31, 2.11],
          [0.59, 2.16],
          [0.08, 2.67],
        ],
        8,
      ),
    );
  }
  g.at(0, -49, 15, 0, () => {
    g.turn(
      m.iron,
      [
        [0.76, 0],
        [0.81, 0.19],
        [0.38, 0.31],
        [0.29, 0.82],
        [0.85, 1.18],
        [0.95, 1.31],
        [0.04, 1.33],
      ],
      18,
    );
    for (let i = 0; i < 19; i++)
      g.pillar(m.lacquer, (rand() - 0.5) * 0.71, 1.65, (rand() - 0.5) * 0.53, 0.017, 0.015, 0.74);
  });

  const lotus = m.moss.clone(),
    flower = m.plaster.clone();
  lotus.color.set(0x647337);
  flower.color.set(0xf39f9e);
  for (const sign of sides) {
    for (const [a, z] of [
      [5.4, 19.3],
      [7.66, 22.5],
      [12.1, 24.63],
    ]) {
      g.at(sign * a, -49, z, 0, () => {
        g.turn(
          m.base,
          [
            [0.47, 0],
            [0.53, 0.17],
            [0.44, 0.26],
            [0.64, 0.53],
            [0.71, 0.71],
            [0.76, 0.79],
            [0.67, 0.81],
            [0.61, 0.67],
          ],
          14,
        );
        g.pillar(m.glass, 0, 0.69, 0, 0.666, 0.666, 0.053);
        for (let i = 0; i < 15; i++) {
          const x = sin(i * 2.4) * 0.51,
            z = cos(i * 2.4) * 0.51,
            h = 0.84 + rand() * 0.44;
          g.tube(
            m.moss,
            [
              [x * 0.5, 0.61, z * 0.5],
              [x, h, z],
            ],
            0.016,
            4,
          );
          g.oval(lotus, x, h, z, 0.235, 0.036, 0.22, (rand() - 0.5) * 1.12, 9, 4);
          if (i % 5 === 1) {
            for (let j = 0; j < 7; j++)
              g.oval(
                flower,
                x + 0.081 * sin(j * 0.887),
                h + 0.127,
                z + 0.081 * cos(j * 0.887),
                0.079,
                0.159,
                0.09,
                0.31 * sin(j * 0.89),
                6,
                4,
              );
          }
        }
      });
    }
  }
  g.flush('灵岩寺 · 山门与钟鼓楼');
  for (let k = 0; k < 9; k++) {
    const p = positions['hall' + k];
    g.at(p.x, p.y, p.z + 2.28, 0, () => {
      g.box(m.base, 0, -0.41, 0, 6.16, 0.71, 4.66);
      inn(g, shrine, p.label, 5.07, 3.72, 3.19, lights);
      for (const s of sides) {
        g.box(walls, 2.93 * s, 1.11, 0, 0.33, 2.27, 3.35);
        g.box(brick, s * 2.6, 1.75, 0, 0.12, 2.57, 0.23);
        g.box(m.frame, s * 2.13, 1.79, -0.19, 0.83, 2.63, 0.37);
        g.panel(
          m.lettering(s > 0 ? '清凉' : '自在', 'plaque', true),
          2.13 * s,
          1.87,
          0.016,
          0.49,
          1.16,
        );
      }
    });
  }
  terrace(g, m, { x: 2348, y: -102, z: -1856 }, 41, 34, 9);
  hall('灵峰', 2348, -101, -1860, 16, 9);
  terrace(g, m, { x: monastery.x, y: 61, z: 1175 }, 33, 34, 9);
  hall('罗汉寺', monastery.x, 62, 1171, 16, 9);
  for (const p of [gate, scissors, foam, shower, summit]) {
    g.at(p.x, p.y, p.z, p.angle - PI * 0.5, () => {
      g.box(m.base, 0, -0.49, 0, 7.4, 0.86, 6.2);
      inn(g, m, p.label, 6.6, 5, 3.5, lights);
    });
  }
  g.flush('灵峰与山亭');
  // Wires between the two peaks. The trail remains on the valley floor.
  for (const side of sides) {
    const line = Array.from({ length: 53 }, (_, j) => {
      const t = j / 52;
      return [-152 + 344 * t, 221 - 6 * t - 14 * sin(t * PI), 216 + 28 * t + side * 0.14];
    });
    g.tube(m.iron, line, 0.054, 5);
  }
  const a = gallery.at.suspension,
    b = gallery.at.other;
  for (const side of sides) {
    const cable = (t) => [a.x + (b.x - a.x) * t, 241.8 - 10.8 * sin(t * PI), a.z + side * 1.78];
    g.tube(
      m.iron,
      Array.from({ length: 65 }, (_, i) => cable(i / 64)),
      0.092,
      6,
    );
    for (let j = 0; j <= 32; j++) {
      const [x, y, z] = cable(j / 32);
      g.tube(
        m.iron,
        [
          [x, y, z],
          [x, 233.8 - 4.62 * sin((j * PI) / 32), z],
        ],
        0.028,
        4,
      );
    }
    for (const p of [a, b]) g.box(m.base, p.x, p.y + 3.48, p.z + side * 1.86, 0.47, 8.4, 0.47);
  }
  for (const p of [a, b]) {
    g.box(m.base, p.x, p.y + 7.57, p.z, 0.49, 0.54, 4.38);
    for (const s of sides) {
      const x = p.x,
        z = p.z + s * 1.76;
      g.box(m.base, x, p.y + 0.32, z, 1.22, 0.89, 0.69);
      g.tube(
        m.iron,
        [
          [x, p.y + 7.6, z],
          [x + (p === a ? 10 : -10), p.y + 0.34, z],
        ],
        0.103,
      );
      g.box(m.iron, x, p.y + 5.9, z, 0.59, 0.27, 0.66);
      g.pillar(m.cap, x, p.y + 7.96, z, 0.51, 0.29, 0.42, 4);
    }
  }
  g.flush('铁索桥和飞渡钢索');
}
