# 雁荡山 · 温州 ｜ Yandang Mountains

**[在线游览 · Live tour ↗](https://ironadd.github.io/yandangshan-3d/)**　·　[模型下载 · Blender + GLB](https://github.com/ironadd/yandangshan-3d/releases/latest/download/yandangshan-3d-models.zip)　·　[山河入境 · Explore China in 3D](https://ironadd.github.io/)

在听瀑台看大龙湫水雾，切到月夜穿过灵峰合掌进入观音洞。<br>
[Stand on the viewing platform](https://ironadd.github.io/yandangshan-3d/#mist) beneath Dalongqiu Falls to see the stream break into mist. Switch to moonlight and follow the gap between the peaks into Guanyin Cave.

[![连云嶂与大龙湫飞瀑](docs/preview.jpg)](https://ironadd.github.io/yandangshan-3d/)

[版本记录](https://github.com/ironadd/yandangshan-3d/releases)

先从连云嶂外看整道瀑布，再走到 [听瀑台](https://ironadd.github.io/yandangshan-3d/#mist) 看水丝散成雾。另一头的 [灵峰合掌](https://ironadd.github.io/yandangshan-3d/#palms) 可以切换为月夜，沿峰隙走进观音洞。中间的 [灵岩寺](https://ironadd.github.io/yandangshan-3d/#temple) 背靠屏霞嶂，寺前的石径另有一条支线，通往小龙湫和卧龙谷。

本项目用 Three.js 制作了 27 个取景点和 8 条虚拟游线。打开网页即可游览，无需下载模型。浏览器在本地生成峰林、洞阁、亭桥、步道、瀑布和水雾。

## 游线与操作

| 游线 | 场景内里程 | 看点 |
| --- | ---: | --- |
| 灵峰至大龙湫 | 10.37 km | 从观音洞出发，穿过灵峰景区和灵岩寺，越马鞍岭，抵达听瀑台 |
| 灵峰 | 1.34 km | 合掌峰、九层洞阁、夫妻峰、凝碧潭与果盒桥 |
| 响岭头 | 2.91 km | 东西两处景区之间的林间连线 |
| 灵岩 | 1.12 km | 展旗峰、飞渡钢索、灵岩寺和天柱峰 |
| 小龙湫 | 0.82 km | 近潭步道、卧龙谷和屏霞嶂 |
| 大龙湫 | 0.97 km | 罗汉寺、剪刀峰、临溪小桥和连云嶂 |
| 方洞 | 4.04 km | 贴壁栈道、铁索桥和马鞍岭 |
| 灵岩入口至卧龙谷 | 1.52 km | 串接灵岩寺与小龙湫岔口，向上游走 |

- 点击「巡游」依次切换机位，点击「观瀑」自动走向大龙湫。「徒步」支持选站、拖动高程图、查看路线图和自动前行。复制地址可保留机位和步道进度。
- 桌面上拖动环顾、滚轮缩放，← → 换机位。徒步时用 W / S 前后走、A / D 横移，Shift 加速，Esc 退出。按 H 隐藏界面。
- 手机可单指环顾、双指缩放，徒步时按住屏幕箭头前进或后退。光照菜单可选择日出、晴昼、晚霞或月夜，调整云量、积雪、画质和动画。环境声默认关闭，可手动开启风声、水声和脚步声。

**游览范围**　这是根据公开地形和实景资料编排的艺术化场景。各景区之间的连接道路与跨岭走向为虚拟设计，表中里程按模型三维路径计算。洞阁、建筑、植被和步道细节由代码重建，未逐点实测。灵岩飞渡展示两峰之间的钢索。大、小龙湫展示丰水时的形态，不反映实时水量。场景不能用于实地导航、测绘、工程或判断开放情况。

## 制作方法

- 原点位于灵岩寺附近，北纬 28.36474°、东经 121.08347°，Y = 0 对应海拔 200 米。坐标以米为单位，向东为 +X，向南为 +Z，向上为 +Y。Copernicus GLO-30 高程重采样为 1537 × 1537 个采样点，间距 24 米，量化步长 0.25 米，覆盖约 36.9 千米见方。采样和量化步长不代表实测精度。
- 大龙湫的崖头与潭面在模型中相差 197 米。水帘按抛落时间展开，五层流纹叠加水丝、飞沫与雾。各层独立流动，岩壁下部另有湿润色带和节理。合掌峰内外壁由山脊曲面相接，洞内九个门槛之间布置 403 级石阶。近处树木根系跟随分块地形或直接锚在崖壁网格。
- WebGL 2 版本按距离切换植被细节，使用分块地形、局部阴影、远山遮蔽和体积云。GLB 包含约 9.22 千米见方的核心地形、镜头、步道、寺院、实体树冠和静态水面。Blender 脚本补齐远山、天光、太阳和大气透视，并打包贴图。静态模型不带网页的水流动画和操作界面。

## 构建与导出

建议使用 Node.js 20 或更新版本。无需重新下载高程即可运行。

```sh
npm ci
npm run dev
npm test
npm run build
npm run export
```

`npm run build` 会先运行测试，再将网页输出到 `dist/`。测试会检查地形、步级、镜头视线、路线长度和飞行净空。程序沿主线和卧龙谷支线每隔 0.28 米在 5 个横向位置检测真实三角面，每隔 0.27 米对路中和两侧做垂直落脚测试。

导出命令生成 `exports/yandangshan-3d.glb`，也可在命令末尾指定文件名。题字使用系统字体，建议安装支持中文的楷体或思源宋体。在装有 Blender 5.3 的系统上运行下列命令可生成打包的 `.blend` 和 `.jpg`，加上 `--preview-only` 仅保存预览。

```sh
blender -b --factory-startup -P tools/blender_scene.py -- --width 1600 --samples 32
```

若要重建高程和纹理，请安装 Python 3、NumPy、SciPy 和 Pillow。第一步下载公开的 GLO-30 瓦片，可在命令尾部指定已有缓存目录。后两步分别烘焙三种太阳方向的地形阴影和程序化岩石纹理。

```sh
python tools/terrain.py
python tools/shade.py
python tools/stone.py
```

## 资料与照片

- 游线分区、合掌峰、天柱峰、展旗峰和连云嶂的关系参考浙江省公开的[地方志《卷四　雁荡山》](https://zjjcmspublic.oss-cn-hangzhou-zwynet-d01-a.internet.cloud.zj.gov.cn/jcms_files/jcms1/web1828/site/attach/0/baf9f01361104d6f93028713ed97b53e.pdf#page=3)。[生态中国网](https://eco.gov.cn/news_info/40316.html)介绍了季节对大龙湫形态的影响。不同资料对落差的描述略有差异，模型采用[雁荡山游览资料](https://parkofchina.com/en/yandangshan.html)所列的 197 米。
- 位置参照 [灵岩寺](https://mapcarta.com/W686702244)、[大龙湫](https://mapcarta.com/zh/N9795838417) 与 [观音洞](https://www.showcaves.com/english/cn/showcaves/GuanyinYandang.html)。古桥和石亭参考[果盒桥资料](https://www.china-qiao.com/ql15/wzql/wzql074.htm)及地方志。
- 实景照片来自 Wikimedia Commons 的[仰望大龙湫](https://commons.wikimedia.org/wiki/File:仰望大龙湫_-_Look_up_at_Dalongqiu_Waterfall_-_2010.04_-_panoramio.jpg)、[灵峰合掌](https://commons.wikimedia.org/wiki/File:Lingfeng.JPG)和[灵岩寺](https://commons.wikimedia.org/wiki/File:雁荡山_灵岩寺_Ling_Yan_Si_,_Yan_Dang_Shan_-_panoramio.jpg)。照片仅用于比对崖面轮廓、水势、檐口和色彩，未嵌入项目或制成贴图。

## 许可

项目由 AI 辅助编程与建模，原创代码、程序纹理和原创几何采用 [MIT](LICENSE)。[Three.js](public/THREE-LICENSE.txt) 保留原许可。高程及相关衍生成果单独适用 [Copernicus 数据条款、署名及免责说明](public/DATA.txt)，再分发相关地形和模型时须一并保留。

produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

## 下一站 · Where to next?

<table>
<tr>
<td align="center" width="33%"><a href="https://ironadd.github.io/changbaishan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/changbaishan.webp" alt="长白山 · Changbai Mountain"><br><strong>长白山</strong><br><sub>Changbai Mountain</sub></a><br><a href="https://github.com/ironadd/changbaishan-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/sanqingshan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/sanqingshan.webp" alt="三清山 · Mount Sanqing"><br><strong>三清山</strong><br><sub>Mount Sanqing</sub></a><br><a href="https://github.com/ironadd/sanqingshan-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/putuoshan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/putuoshan.webp" alt="普陀山 · Mount Putuo"><br><strong>普陀山</strong><br><sub>Mount Putuo</sub></a><br><a href="https://github.com/ironadd/putuoshan-3d">源码 · Code</a></td>
</tr>
</table>

**[山河入境 · 数字中国 3D 山河](https://ironadd.github.io/)**　·　[查找游线 · Find a route](https://ironadd.github.io/#routes)　·　[系列索引 · All 35 projects](https://github.com/ironadd/ironadd.github.io)

---

**[访问统计说明 · Privacy](https://ironadd.github.io/privacy.html)**　官方演示页只按日期和项目汇总浏览次数，不设置统计 Cookie。自行部署的副本不会上报。

The official demo counts page views by day and project. No analytics cookies. Self-hosted copies do not report.
