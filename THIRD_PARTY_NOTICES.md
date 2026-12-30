# 第三方软件、字体与素材声明

本项目的原创代码与文档采用 [MIT 许可证](LICENSE)。第三方代码、字体、插画、配乐、纹理、预览截图等素材和用户导入的内容均不在该授权范围内。本文件列出随生成器或年报分发的主要组件及其许可，对默认素材的有限授权见下文，用户内容由相应权利人决定。

## 随 HTML 分发的组件

| 组件 | 用途和分发位置 | 许可 |
| --- | --- | --- |
| GSAP 与 ScrollTrigger 3.13.0 | 生成器内的动画脚本，生成的年报 HTML | [GSAP Standard License](https://gsap.com/community/standard-license/) |
| Noto Sans SC 可变字体 | 生成器和年报内嵌的 WOFF2 字体或其子集 | [SIL Open Font License 1.1 全文](assets/OFL.txt) |
| Ajv 8.18.0 | 离线生成器和 [预编译校验器](scripts/validators.mjs) 中的校验代码 | [MIT License](https://github.com/ajv-validator/ajv/blob/v8.18.0/LICENSE)，全文见下方 |

新版年度海报和藏品卡的底栏显示手柄图标和 [OrdinaryRoad.fun](https://ordinaryroad.fun/)。旧版使用的 [GitHub Octicons · mark-github-16](https://github.com/primer/octicons/blob/main/icons/mark-github-16.svg) 仍保留[原许可全文](assets/octicons-LICENSE.txt)。

### GSAP 与 ScrollTrigger

Copyright 2025, GreenSock. All rights reserved.

项目将滚动动画用于固定的年报模板。分发时请保留两个脚本中的原始版权和许可声明。GSAP 采用独立的免费使用许可，对与 Webflow 竞争的可视化动画构建工具设有限制。若要把模板改造成此类编辑器，请先查阅[许可正文与常见问题](https://gsap.com/community/standard-license/)。

### Noto Sans SC

© 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'.

[字体来源与转换记录](assets/README.md)列出了原始字体版本、格式转换和子集处理方式。分发字体或其子集时，请一并保留版权信息及 [OFL 全文](assets/OFL.txt)。字体不得单独出售，修改版须遵守保留名称限制。OFL 对字体的要求不会自动延伸到使用该字体写成的文案。详见 [OFL 官方条款](https://openfontlicense.org/open-font-license-official-text/)。

### Ajv

```text
The MIT License (MIT)

Copyright (c) 2015-2021 Evgeny Poberezkin

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 默认素材使用许可

在项目方有权许可的范围内，允许将四幅默认插画、纹理 `assets/grain.png` 和配乐 `assets/replay.mp3` 随本生成器及其生成的年报（含配套海报）**非商用使用和分享**。分享时请保留来源及许可说明，包括年报 HTML 中的声明和导出海报底部的署名。含默认素材的项目预览图可随本项目文档非商用展示。此许可不含单独分发、提取后另作他用或商业使用。

商业项目可按 MIT 使用原创代码和文档。请先替换以上素材及含有这些素材的预览图，[同步署名并重新打包](assets/README.md#同步署名并重新打包)，重新生成年报和海报，并遵守其余第三方许可。此项限制仅针对默认素材，不改变代码、文档、字体、动画库和用户内容的原有许可。

## 默认素材与内容来源

- `assets/rider.webp`、`train.webp`、`desk.webp` 和 `night.webp` 由 OpenAI 图像生成工具生成。[OpenAI Sound](https://help.openai.com/en/articles/20001764-generating-sound-in-chatgpt-and-codex) 生成了默认配乐 `assets/replay.mp3`。这些素材随模板内嵌，生成个人年报时无需调用生成服务。
- 帆船、电车和热气球等动态物件通过 Canvas 绘制。示例年报和预览截图使用虚构记录。默认素材的文件规格见[素材说明](assets/README.md)。
- 导入的记录、信件、引语和替换素材可能涉及他人权益。分享前请确认有权使用和公开这些内容。若替换默认素材，请同步更新来源、适用许可和年报中的署名。
- 文档中的产品名、商标及服务名称归各自权利人所有。列出这些名称仅为说明兼容格式、技术依赖或素材来源，不代表相关厂商参与开发、授权品牌联名或提供背书。

## 开发依赖

Playwright 用于浏览器测试，Prettier 用于代码格式化。可选的字体裁剪步骤使用 fontTools 和 Brotli。这些工具本身不随年报 HTML 分发。Node.js 依赖版本见 [package-lock.json](package-lock.json)，各工具的许可随其发布包提供。
