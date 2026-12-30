# 年报素材

本目录提供一套可离线使用的默认素材。四幅插画由 OpenAI 图像生成工具为本项目原创，配乐由 OpenAI Sound 生成。插画和音乐均未使用第三方平台的品牌素材或歌曲。

默认插画、纹理和配乐仅允许随生成器和年报（含配套海报）非商用使用、分享。请保留来源及许可说明，详见[默认素材使用许可](../THIRD_PARTY_NOTICES.md#默认素材使用许可)。

滚动过程中的帆船、电车、热气球等物件用 Canvas 绘制。轨迹和绘图函数在 `src/objects.js`，其余插画在 `src/voyage.js`、`src/airwaves.js` 和 `src/keepsakes.js`。[罗盘](../src/astrolabe.js)和[纪念物](../src/relics.js)使用内联 SVG，[藏品卡](../src/gallery-print.js)使用 Canvas 绘制。信封与信纸由 `src/letter.js` 和 `src/letter.css` 控制。[预览图](../docs/images/)使用虚构示例。

## 更换插画和配乐

请选用有权按预期用途使用和分发的素材，保留文件名及格式。商用前须替换下表中的全部默认素材及含有这些素材的预览图。

| 文件 | 当前规格 | 替换建议 |
| --- | --- | --- |
| `rider.webp`、`train.webp`、`desk.webp`、`night.webp` | 1254 × 1254 像素，WebP | 使用边长至少 1200 像素的正方形图片，主体尽量居中，四边留出裁切余量。避免在图片中写死年份。 |
| `grain.png` | 128 × 128 像素，PNG | 用可平铺的小尺寸颗粒纹理，保持低对比度。 |
| `replay.mp3` | 48 秒，48 kHz，双声道 MP3 | 选用音量平稳的短曲，留意循环接缝。建议 45 至 60 秒、约 128 至 160 kbps。 |

### 同步署名并重新打包

替换文件后，页面中的署名和许可文字仍会保留原值。请按实际使用的素材核对以下位置。只替换部分文件时，保留其余默认素材的来源和非商用说明。

| 位置 | 需要核对的内容 |
| --- | --- |
| 本页与[第三方声明](../THIRD_PARTY_NOTICES.md#默认素材与内容来源) | 文件规格、来源、许可范围和署名要求 |
| [生成器](../studio/index.html)与[年报模板](../src/template.html) | 页脚的使用提示、年报中的插画和配乐署名 |
| [内嵌声明](../scripts/assets.mjs)、[年度海报](../src/poster.js)与[藏品卡](../src/gallery-print.js) | `template().license` 中的素材许可。两种 PNG 共用 `poster.js` 绘制的手柄图标、OrdinaryRoad.fun 域名和非商用分享提示。修改后请核对各语言的预览与下载文件。 |
| [项目预览图](../docs/images/) | 使用虚构记录重新截取含旧素材的画面，核对仓库头像、分享图和中英文首页配图 |

按[开发步骤](../CONTRIBUTING.md#开发和维护)运行 `npm run bundle` 和 `npm run check`。用新版生成器重新生成年报并导出 PNG，断网打开成品，核对插画、配乐和署名。旧 HTML 和 PNG 不会自动更新。

## 字体来源与许可

`font.woff2` 由随 Windows 分发的 `NotoSansSC-VF.ttf` 转换而来。字体的名称表记录了以下信息。

- 字体家族为 Noto Sans SC，版本标识为 `Version 2.04;241114210130;non-release`。
- © 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'.
- 字体适用 [SIL Open Font License 1.1](OFL.txt)。保留版权和许可信息，随字体或其子集一同分发。此许可仅适用于字体。

转换使用 fontTools 4.55.3 和 Brotli，保留了原文件的 31,036 个字形、30,890 个 Unicode 码位及 100 至 900 的可变字重。原始 TTF 的 SHA-256 为 `763146584cf0710223441356b4395e279021b0806c196614377a7a0174ae074a`。

需要减小报告体积时，可在构建阶段从完整字体提取当次报告所需的字形。应包含标题、图表、按钮、来信、海报、数字和动态文案。保留本目录的完整字体，方便再次生成不同内容的报告。
