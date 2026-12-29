import * as T from 'three';
import { workshop } from './geometry.js';
import { finishes } from './finishes.js';
import { walkwayHeight, streamPoint } from './height.js';
import { vegetation } from './flora.js';
import { sculpt } from './rhyolite.js';
import { architecture } from './architecture.js';
import { torrents } from './water.js';
import {
  trails,
  positions,
  place,
  palms,
  cave,
  temple,
  gallery,
  pool,
  dragon,
  river,
} from './plan.js';
const eye = (id, y = 1.78, x = 0) => place(positions[id], x, y);
const along = (section, id, k, y = 1.83, x = 0) => place(section.path[section.stops[id] + k], x, y);
const shots = [
  [
    'dalong',
    '大龙湫',
    '连云嶂的缺口悬着一线飞瀑。水柱离开岩檐后下坠、散开，落入深潭。',
    [-3892, 162, 1034],
    [-3948, 154, 753],
    5,
  ],
  [
    'palms',
    '灵峰合掌',
    '两片流纹岩相向而立。白天沿天隙可见洞内楼阁，月夜抬头，石峰又似相依的一对人影。',
    [2251, -25, -1663],
    [2258, -2, -1912],
    1,
  ],
  [
    'temple',
    '灵岩寺',
    '屏霞嶂下，黄墙、重檐和石灯围合成一处山间院落。',
    [11, -45, 32],
    [0, -44, 4],
    3,
  ],
  [
    'valley',
    '灵岩飞渡',
    '天柱峰与展旗峰隔谷相对，细索从两峰的石脊间跨过。',
    [39, 144, 779],
    [11, 64, 140],
    3,
  ],
  [
    'foam',
    '小龙湫',
    '从石崖前看瀑布直落水潭，卧龙谷藏在高处的林间。',
    [-202, -2, 69],
    [-187, -8, -36],
    4,
  ],
  [
    'mist',
    '听瀑台',
    '走近水边，水珠从崖壁前散开，在石滩边聚作白沫。',
    eye('mist', 1.85),
    [-3940, 90, 781],
    5,
    true,
  ],
  [
    'cape',
    '连云嶂',
    '顺着瀑布仰望，岩色在迎光面和湿润的凹壁上渐变。',
    eye('poolside'),
    [-3942, 138, 750],
    5,
    true,
  ],
  [
    'scissors',
    '剪刀峰',
    '双刃状的顶峰从同一条石脊分开。沿路移动，剪口就会变窄。',
    [-3672, 163, 1212],
    [-3573, 152, 1063],
    5,
  ],
  [
    'sails',
    '双帆峰',
    '从山涧望向相邻的两块岩壁，如同一前一后的风帆。',
    [-3830, 124, 963],
    [-3726, 151, 901],
    5,
  ],
  [
    'monastery',
    '罗汉寺',
    '顺溪入谷，在古寺屋檐下稍作停留。',
    [-3461, 72, 1199],
    [-3467, 66, 1171],
    5,
  ],
  [
    'pavilion',
    '观瀑亭',
    '凉亭立在山道转角。穿过屋檐，继续走向瀑布。',
    along(dragon, 'shower', -28),
    eye('shower', 2.36),
    5,
    true,
  ],
  [
    'hall',
    '观音洞',
    '穿过合掌峰的狭缝，沿四百零三级石阶探访依次抬升的九层楼阁。',
    along(cave, 'hall8', 34),
    eye('hall8', 2.31),
    1,
    true,
  ],
  [
    'court',
    '灵峰庭院',
    '两扇石壁前的小院，连着枕溪的下山路。',
    [2355, -96, -1831],
    [2348, -96, -1858],
    1,
  ],
  [
    'halltop',
    '天光隙',
    '在洞阁上层回望，木柱和天光指向入口。',
    eye('hall1', 2.15),
    along(cave, 'hall1', 35, 2.31),
    1,
    true,
  ],
  [
    'couple',
    '夫妻峰夜景',
    '从东边的山谷回看合掌峰。切换为月夜可观察山脊剪影。',
    [2447, 74, -1677],
    [2258, 16, -1943],
    1,
  ],
  [
    'guohe',
    '凝碧潭',
    '从鸣玉溪岸望向果盒岩。六角石亭在桥背后，拱桥下的潭水映着两岸树影。',
    streamPoint(positions.bridge, -23, -3, 2.7),
    streamPoint(positions.bridge, 0, -2, 1.42),
    1,
  ],
  [
    'bridge',
    '果盒桥',
    '林间石径跨过低处的小溪，雁荡东口就在前方。',
    along(palms, 'bridge', -19),
    along(palms, 'bridge', 24, 2.5),
    1,
    true,
  ],
  [
    'fold',
    '谷底溪径',
    '从响岭头沿虚拟连线向西，进入灵岩峡谷。',
    eye('fold'),
    along(river, 'fold', 58, 3),
    2,
    true,
  ],
  ['banner', '展旗峰', '从灵岩入口处望向东侧旗形的岩壁。', [366, 42, 485], [192, 81, 244], 3],
  ['pillar', '天柱峰', '转过寺前空地，从南侧望向擎天的石柱。', [-47, 27, 492], [-152, 92, 216], 3],
  [
    'grove',
    '小龙湫水际',
    '从松荫下走到观瀑台，在水边回望瀑帘。',
    eye('little', 2.4),
    [-183, -21, -28],
    4,
    true,
  ],
  [
    'wolong',
    '卧龙谷',
    '循着小龙湫旁的山路，来到卧龙谷上方的林缘。',
    eye('wolong'),
    along(pool, 'wolong', 24, 2.1),
    4,
    true,
  ],
  [
    'gallery',
    '方洞栈道',
    '沿火山岩壁横行，栈道在悬崖与云谷之间转折。',
    [-1693, 272, 516],
    [-1690, 215, 342],
    6,
  ],
  [
    'cavity',
    '方洞',
    '向前探出的岩檐替步道遮住日光，出口外就是高悬的索桥。',
    eye('cavity'),
    along(gallery, 'cavity', 24, 1.79),
    6,
    true,
  ],
  [
    'suspension',
    '铁索桥',
    '沿弧形桥面跨过谷口，两端的支座分别嵌入石壁。',
    [-2092, 257, 547],
    [-2108, 234, 449],
    6,
  ],
  [
    'wire',
    '索桥东岸',
    '跨上桥头，观察缆索如何随桥面弯向谷心。',
    eye('suspension'),
    eye('other', 1.42),
    6,
    true,
  ],
  [
    'ridge',
    '马鞍岭',
    '走到岭西，下方的山涧通向大龙湫。',
    eye('ridge'),
    along(gallery, 'ridge', 65, 2),
    6,
    true,
  ],
];
export const views = shots.map(([id, name, desc, eye, target, route = 0, fixed = false]) => ({
  id,
  name,
  desc,
  eye,
  target,
  route,
  fixed,
}));
export function buildLandmarks({ scene, height }) {
  const g = workshop(scene),
    m = finishes(),
    obstacles = [];
  const lights = new T.MeshStandardMaterial({
    name: '灯笼',
    emissive: 0xffb657,
    emissiveIntensity: 0.74,
    color: 0xf4b04d,
  });
  const plants = vegetation(scene, height, g, m, obstacles);
  sculpt(g, m, plants, obstacles, height);
  architecture(g, m, lights);
  const water = torrents(scene, g, m);
  plants.understory();
  return {
    views,
    trails,
    obstacles,
    walk: trails[0].walk,
    walkwayHeight,
    update(t, camera, options) {
      const night = options?.mode === 'night';
      lights.emissiveIntensity = night ? 3.5 + 0.15 * Math.sin(t * 3) : 0.74;
      water(t, night);
    },
  };
}
