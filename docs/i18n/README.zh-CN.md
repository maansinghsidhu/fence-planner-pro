# Fence Planner Pro

> **语言：** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | **简体中文** | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

面向施工队和 DIY 用户的围栏算量工具：支持五大围栏类型的立柱间距、基坑规格、混凝土用量、材料清单与造价估算，支持公制与英制，并内置全美 50 州冻土深度数据。

计算和导出无需订阅、付费或登录账号——账号仅用于在多台设备之间同步项目与自定义价格表。

- 网页应用：https://fence-planner.web.app
- Android：包名 `app.fenceplanner.pro`

## 核心功能

- **立柱间距与数量：** 精确计算中间柱、端柱、转角柱和门柱，并自动解释因风荷载、高度或材质触发的柱距缩减。
- **基坑规格：** 结合当地冻土线与碎石排水垫层，给出各类型立柱的坑径、埋深和总深度。
- **混凝土算量：** 计算总体积、需要购买的袋数以及施工损耗余量。
- **材料清单：** 依据实际刨光尺寸（而非名义尺寸）核算木板、横杆、围栏板、网片和五金件。
- **PDF 报价与 CSV 采购清单：** 手机端一键生成报价单并分享。
- **自定义价格表：** 替换为您的实际供应商价格与人工费率。
- **多项目对比与方案推演：** 并排对比 2 至 4 个项目，模拟不同柱距、高度与包工费用。
- **拍照测算：** 本机离线识别照片中的立柱数量（Play 版可选云端 AI 辅助）。
- **无信号离线可用：** 除两项云端 AI 功能外，其余全部功能均完全离线运行。

## 构建与测试

```bash
npm install
npm test
npm run typecheck
npm run lint
node tools/sync-android-flavors.mjs
cd android && ./gradlew lintFossDebug testFossDebugUnitTest testPlayDebugUnitTest
```
