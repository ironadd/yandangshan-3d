import * as T from 'three';
import { noise, seedRandom, clamp } from './height.js';
// Two meshes share a rustling silhouette. A branch tuft has its anchor at
// the branch tip, while a whole distant tree starts precisely at its root.
export function canopy(seed, conifer = false, standing = false) {
  const g = new T.BufferGeometry(),
    points = [],
    tints = [],
    uv = [],
    index = [],
    r = seedRandom(seed);
  function vertex(x, y, z, light, woody = false) {
    points.push(x, y, z);
    uv.push(x + 0.5 + 0.14 * y, z + 0.5 + 0.115 * y);
    tints.push(
      Math.min(1, light * (woody ? 1.14 : 1.06)),
      Math.min(1, light * (woody ? 0.76 : 0.99)),
      Math.min(1, light * (woody ? 0.49 : 0.81)),
    );
  }
  function tier(x, y, z, radius, h, count, twist, woody = false) {
    const start = points.length / 3,
      skew = (r() - 0.5) * 0.47;
    for (let i = 0; i < count; i++) {
      const a = twist + (i * 2 * Math.PI) / count + 0.12 * r();
      const size = radius * (woody ? 1 : i % 2 ? 0.46 + r() * 0.39 : 0.86 + r() * 0.35);
      vertex(
        x + size * Math.cos(a),
        y + h * (0.31 * (r() - 0.5) + skew * Math.sin(a)),
        z + size * Math.sin(a),
        0.49 + r() * 0.51,
        woody,
      );
    }
    vertex(x + 0.03 * radius, y + 0.59 * h, z - 0.03 * radius, 1.12, woody);
    vertex(x, y - 0.51 * h, z, 0.19, woody);
    for (let i = 0; i < count; i++) {
      const a = start + i,
        b = start + ((i + 1) % count);
      index.push(a, start + count, b, b, start + count + 1, a);
    }
  }
  if (standing) {
    tier(0, 0.203, 0, 0.034, 0.87, 5, 0, true);
    const lean = (r() - 0.5) * 0.29;
    for (let k = 0; k < 5; k++) {
      const a = 2.4 * k,
        d = 0.144 * (1 - 0.21 * k);
      tier(
        d * Math.cos(a) + k * lean * 0.25,
        0.39 + k * 0.13,
        d * Math.sin(a),
        (0.43 - k * 0.051) * (0.79 + r() * 0.33),
        conifer ? 0.247 : 0.37,
        9,
        a,
      );
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const angle = i * 2.328 + r() * 0.54,
        dist = 0.13 + 0.05 * r();
      tier(
        dist * Math.cos(angle),
        -0.17 + i * 0.137 + 0.13 * r(),
        dist * Math.sin(angle),
        0.275 + 0.057 * r(),
        0.55 + 0.26 * r(),
        6,
        angle,
      );
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
export function crownMaterial() {
  const data = new Uint8Array(256 * 256 * 4),
    rand = seedRandom(3678);
  for (let i = 0; i < 65536; i++) {
    const x = i % 256,
      y = i >> 8;
    const tone = clamp(
      193 + 46 * noise(x / 9, y / 7) + 65 * noise(x / 2.45, y / 2.45) + 139 * (rand() - 0.5),
      47,
      255,
    );
    data.set([tone, Math.min(255, tone * 1.04), tone * 0.9, 255], i * 4);
  }
  const leaf = new T.DataTexture(data, 256, 256);
  leaf.wrapS = leaf.wrapT = T.RepeatWrapping;
  leaf.colorSpace = T.SRGBColorSpace;
  leaf.generateMipmaps = true;
  leaf.minFilter = T.LinearMipMapLinearFilter;
  leaf.magFilter = T.LinearFilter;
  leaf.needsUpdate = true;
  return new T.MeshStandardMaterial({
    name: '林冠',
    color: 0x627d45,
    map: leaf,
    vertexColors: true,
    roughness: 0.94,
  });
}
