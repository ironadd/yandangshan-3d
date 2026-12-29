import { CatmullRomCurve3, Vector3 } from 'three';

const { hypot } = Math;
const seg = (x, y, z, id, label) => ({ x, y, z, grade: y, id, label });
function line(points, zone, w) {
  let s = 0;
  const stops = {},
    labels = [],
    at = {};
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(i + 1, points.length - 1)];
    if (i) s += hypot(a.x - p.x, a.z - p.z);
    const d = hypot(a.x - b.x, a.z - b.z);
    p.s = s;
    p.w = p.w ?? w;
    p.zone = zone;
    p.nx = (a.z - b.z) / d;
    p.nz = (b.x - a.x) / d;
    p.angle = Math.atan2(p.nx, p.nz);
    if (p.id) {
      stops[p.id] = i;
      labels.push([p.label, i]);
      at[p.id] = p;
    }
  });
  return { path: points, stops, labels, zone, at };
}
function sample(controls, zone, w) {
  const path = [],
    n = controls.length - 1,
    curve = new CatmullRomCurve3(controls.map(([x, , z]) => new Vector3(x, 0, z)));
  for (let i = 0; i < n; i++) {
    const [x, y, z] = controls[i],
      [X, Y, Z] = controls[i + 1];
    const count = Math.ceil(Math.max(hypot(x - X, z - Z) / 0.76, Math.abs(y - Y) / 0.142)),
      steps = Math.round(Math.abs(Y - y) / 0.142);
    for (let j = 0; j < count; j++) {
      if (j === 0) {
        path.push(seg(...controls[i]));
        continue;
      }
      const t = j / count,
        p = curve.getPoint((i + t) / n);
      const grade = y + (Y - y) * t,
        h = steps ? y + ((Y - y) * Math.round(t * steps)) / steps : y;
      path.push({ ...seg(p.x, h, p.z), grade });
    }
  }
  path.push(seg(...controls[n]));
  return line(path, zone, w);
}
export const place = (p, side = 0, dy = 0) => [p.x + side * p.nx, p.y + dy, p.z + side * p.nz];

// The eastern approach passes nine timber bays. Distribute the 403 risers
// over a series of flights with level stone thresholds between them.
const steps = [],
  counts = [42, 43, 46, 44, 46, 46, 50, 53, 33];
let z0 = -2050,
  step = 0;
for (const [i, n] of counts.entries()) {
  for (let j = 0; j < 9; j++) {
    const label = [
      '观音殿',
      '天光隙',
      '上层木廊',
      '漱玉泉',
      '罗汉龛',
      '洗心泉',
      '洞内曲廊',
      '天王殿',
      '观音洞口',
    ][i];
    steps.push(seg(2258, -38 - step * 0.15, z0, !j ? 'hall' + i : null, !j ? label : null));
    z0 += 0.68;
  }
  for (let j = 0; j < n; j++) {
    const p = seg(2258, -38 - step * 0.15, z0);
    p.step = ++step;
    steps.push(p);
    z0 += 0.296;
  }
}
steps.push(seg(2258, -38 - step * 0.15, z0, 'foot', '合掌峰下'));
export const cave = line(steps, 'cave', 1.58);
export const palms = sample(
  [
    [2258, cave.at.foot.y, z0, 'palms', '合掌峰下'],
    [2258, -99, -1850],
    [2292, -101, -1828],
    [2348, -102, -1843, 'court', '灵峰庭院'],
    [2396, -102, -1845],
    [2462, -104, -1884],
    [2484, -105, -1916],
    [2581, -113, -1909],
    [2628, -117, -1856, 'couple', '夫妻峰夜景'],
    [2689, -117, -1807],
    [2713, -117, -1759],
    [2694, -120, -1642],
    [2651, -118, -1568, 'bridge', '果盒桥'],
    [2614, -119, -1483],
    [2570, -120, -1459],
    [2528, -119, -1396],
    [2489, -119, -1307, 'gate', '灵峰入口'],
    [2470, -119, -1285, 'riverside', '谷底溪径起点'],
  ],
  'palms',
  1.76,
);
export const river = sample(
  [
    [2470, -119, -1285, 'east', '灵峰入口'],
    [2434, -116, -1231],
    [2403, -110, -1199],
    [2368, -107, -1060],
    [2292, -121, -975],
    [2299, -121, -891],
    [2210, -126, -815, 'village', '响岭头'],
    [2177, -125, -731],
    [2082, -122, -672],
    [1928, -119, -649],
    [1837, -120, -591],
    [1694, -116, -541],
    [1607, -106, -518, 'fold', '三折瀑岔口'],
    [1521, -101, -444],
    [1459, -93, -396],
    [1338, -101, -402],
    [1251, -107, -335],
    [1233, -104, -225],
    [1150, -96, -165],
    [1106, -89, -72],
    [1001, -97, -23, 'brook', '谷底溪径'],
    [897, -95, 41],
    [844, -98, 154],
    [765, -91, 257],
    [676, -87, 299],
    [575, -75, 265],
    [482, -65, 195],
    [446, -65, 174, 'yanGate', '灵岩入口'],
  ],
  'river',
  1.7,
);
export const temple = sample(
  [
    [446, -65, 174, 'entrance', '灵岩入口'],
    [378, -62, 134],
    [321, -62, 98],
    [259, -60, 125],
    [198, -58, 158, 'banner', '展旗峰下'],
    [137, -56, 125],
    [86, -54, 141],
    [47, -50, 114],
    [34, -49, 82, 'ropes', '飞渡观景坪'],
    [34, -49, 48],
    [21, -49, 33],
    [0, -49, 33, 'temple', '灵岩寺'],
    [-32, -49, 33],
    [-76, -45, 46],
    [-83, -42, 64],
    [-80, -42, 94, 'junction', '小龙湫岔口'],
    [-80, -42, 113],
    [-62, -47, 172],
    [-38, -51, 253, 'pillar', '天柱峰下'],
    [-54, -49, 318],
    [-99, -43, 357],
    [-176, -34, 381],
    [-218, -33, 381, 'ridgeGate', '方洞山脚'],
  ],
  'temple',
  1.63,
);
export const pool = sample(
  [
    [-80, -42, 94, 'poolGate', '小龙湫岔口'],
    [-106, -42, 94],
    [-134, -40, 59],
    [-176, -36, 58],
    [-213, -34, 57, 'little', '小龙湫'],
    [-234, -34, 33],
    [-239, -34, 22, 'foam', '观瀑台'],
    [-248, -34, 20],
    [-266, -24, 25],
    [-304, -3, 16],
    [-328, 14, -43, 'ladder', '登云梯'],
    [-371, 32, -52],
    [-363, 46, -87],
    [-350, 62, -139],
    [-318, 74, -184],
    [-282, 82, -211, 'wolong', '卧龙谷'],
    [-217, 88, -205],
    [-154, 92, -220],
    [-128, 96, -197],
    [-119, 98, -136, 'summit', '屏霞嶂顶'],
  ],
  'pool',
  1.52,
);
export const gallery = sample(
  [
    [-218, -33, 381, 'fang', '方洞山脚'],
    [-301, -32, 381],
    [-411, -39, 458],
    [-528, -54, 495],
    [-690, -55, 614],
    [-790, -51, 622],
    [-915, -33, 548, 'pass', '灵峰古道'],
    [-940, -20, 470],
    [-1046, 10, 451],
    [-1095, 34, 366],
    [-1185, 69, 318],
    [-1272, 107, 331, 'climb', '石阶折返'],
    [-1286, 138, 251],
    [-1387, 162, 278],
    [-1433, 186, 346],
    [-1511, 204, 326],
    [-1580, 208, 364, 'gallery', '方洞栈道'],
    [-1645, 207, 367],
    [-1715, 219, 309],
    [-1781, 220, 346],
    [-1817, 226, 394, 'cavity', '方洞'],
    [-1893, 230, 399],
    [-1969, 234, 449],
    [-2057, 234, 449, 'suspension', '铁索桥'],
    [-2117, 234, 449],
    [-2159, 234, 449, 'other', '索桥西岸'],
    [-2228, 241, 449],
    [-2333, 264, 494],
    [-2379, 273, 565, 'ridge', '马鞍岭'],
    [-2495, 252, 661],
    [-2578, 231, 798],
    [-2682, 206, 902],
    [-2669, 181, 991],
    [-2788, 140, 1111, 'slope', '岭西林阶'],
    [-2816, 126, 1185],
    [-2935, 95, 1264],
    [-3051, 77, 1310],
    [-3144, 62, 1311],
    [-3251, 57, 1263],
    [-3303, 57, 1263, 'dragonGate', '大龙湫入口'],
  ],
  'gallery',
  1.6,
);
for (const p of gallery.path) {
  const a = gallery.at.suspension.s,
    b = gallery.at.other.s;
  if (p.s >= a && p.s <= b) {
    p.y = p.grade = 234 - 4.62 * Math.sin((Math.PI * (p.s - a)) / (b - a));
    p.suspended = true;
  }
}
export const dragon = sample(
  [
    [-3303, 57, 1263, 'trailhead', '大龙湫入口'],
    [-3359, 57, 1263],
    [-3411, 58, 1199],
    [-3442, 61, 1187],
    [-3467, 61, 1185, 'monastery', '罗汉寺'],
    [-3522, 61, 1188],
    [-3566, 62, 1154],
    [-3622, 66, 1134, 'scissors', '剪刀峰'],
    [-3639, 64, 1086],
    [-3681, 63, 1041],
    [-3714, 63, 1008, 'wood', '锦溪桥'],
    [-3762, 64, 1010],
    [-3809, 66, 984],
    [-3830, 69, 963, 'twins', '双帆峰'],
    [-3863, 72, 946],
    [-3911, 74, 927],
    [-3948, 74, 912, 'shower', '连云嶂'],
    [-3978, 74, 883],
    [-3974, 75, 846],
    [-3987, 75, 802, 'poolside', '大龙湫'],
    [-3980, 75, 773],
    [-3967, 75, 765, 'mist', '听瀑台'],
  ],
  'dragon',
  1.69,
);
export const sections = [cave, palms, river, temple, pool, gallery, dragon];
export const positions = Object.assign({}, ...sections.map((s) => s.at));

// Short, plan-space segments shared by the DEM, vegetation and clearance queries.
const grid = new Map();
const key = (i, j) => i + j * 8192;
const tile = 24;
for (const { path, zone } of sections) {
  let a = path[0];
  for (let i = 1; i < path.length; i++) {
    const b = path[i];
    if (b.s - a.s < 4.8 && i < path.length - 1) continue;
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const e = { a, b, dx, dz, zone, len: Math.hypot(dx, dz) };
    for (let u = Math.floor((a.x - 56) / tile); u <= Math.floor((a.x + 56) / tile); u++) {
      for (let v = Math.floor((a.z - 56) / tile); v <= Math.floor((a.z + 56) / tile); v++) {
        const id = key(u, v);
        if (!grid.has(id)) grid.set(id, []);
        grid.get(id).push(e);
      }
    }
    a = b;
  }
}
export function nearby(x, z, zone = null) {
  const segments = grid.get(key(Math.floor(x / tile), Math.floor(z / tile)));
  if (!segments) return null;
  let best = 49 * 49,
    selected,
    u;
  for (const edge of segments) {
    if (zone && edge.zone !== zone) continue;
    const { a, dx, dz, len } = edge;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (len * len)));
    const d = (x - a.x - dx * t) ** 2 + (z - a.z - dz * t) ** 2;
    if (d >= best) continue;
    best = d;
    selected = edge;
    u = t;
  }
  if (!selected) return null;
  const { a, b, dx, dz, len } = selected;
  const mix = (k) => a[k] + u * (b[k] - a[k]);
  return {
    d: Math.sqrt(best),
    lateral: ((z - a.z) * dx - (x - a.x) * dz) / len,
    y: mix('grade'),
    w: mix('w'),
    s: mix('s'),
    zone: a.zone,
  };
}

function route(name, parts) {
  const walk = [],
    labels = [];
  let length = 0;
  for (const section of parts) {
    for (const point of section.path) {
      const p = place(point),
        q = walk.at(-1);
      const d = q ? hypot(...q.map((x, i) => p[i] - x)) : 0;
      if (walk.length && d < 0.0001) continue;
      length += d;
      if (point.label) labels.push([point.label, length]);
      walk.push(p);
    }
  }
  const stops = labels.map(([label, d]) => [label, d / length]);
  return { name, walk, stops, length, start: labels[0][0], end: labels.at(-1)[0] };
}

export const trails = [
  route('全程 · 灵峰至大龙湫', [cave, palms, river, temple, gallery, dragon]),
  route('灵峰 · 九叠洞阁与果盒桥', [cave, palms]),
  route('响岭头 · 谷底溪径', [river]),
  route('灵岩 · 展旗峰至天柱峰', [temple]),
  route('小龙湫 · 卧龙谷', [pool]),
  route('大龙湫 · 剪刀峰至听瀑台', [dragon]),
  route('方洞 · 悬崖栈道与马鞍岭', [gallery]),
  route('灵岩寺 · 溯溪上屏霞嶂', [{ path: temple.path.slice(0, temple.stops.junction + 1) }, pool]),
];
