# 参与互动年报生成器

欢迎提交工具适配、统计修正、动画改进和文档补充。只想生成个人年报，可以直接看[使用手册](docs/usage.md)。让 Agent 协助开发时，请先读[仓库约定](AGENTS.md)。

## 反馈问题

说明使用的是浏览器、命令行还是已部署的网站，附上浏览器或 Node.js 版本、复现步骤、预期结果和实际结果。涉及统计时，给出能复现问题的几条**虚构记录**及预期数字。涉及布局时，附上屏幕尺寸和虚构示例截图。

请勿在公开议题、附件或拉取请求中放入真实对话、私有文件路径、访问凭据或个人年报。涉及隐私泄露或其他安全问题时，请通过维护者提供的私密渠道报告。

## 开发和维护

使用 Node.js 20 或更高版本。需要复现 [Pages 工作流](.github/workflows/pages.yml)时，选用 Node.js 24。所有命令都在仓库根目录执行。

**先备份同名成品。** 打包和检查会写入 `dist/index.html`、`dist/year-in-review-generator.html`。请把要保留的年报另存到其他位置。

```sh
npm ci
npx playwright install chromium
npm run bundle
npm run check
```

如果已经安装兼容的 Chrome 或 Edge，可跳过 Chromium 安装，运行检查前将环境变量 `BROWSER_CHANNEL` 设为 `chrome` 或 `msedge`。例如在 PowerShell 中执行 `$env:BROWSER_CHANNEL = "msedge"`。

### 改动从哪里开始

| 想改什么 | 主要入口 | 同步检查 |
| --- | --- | --- |
| 接入新工具 | [导入适配器](scripts/adapters.mjs) | [导入格式](docs/formats.md)、[适配测试](tests/adapters.test.mjs) |
| 消息和 Token 统计 | [消息汇总](scripts/accumulate.mjs)、[用量处理](scripts/usage.mjs) | [统计口径](docs/usage.md#统计口径)、[用量测试](tests/usage.test.mjs) |
| 文案、字段和校验 | [文案生成](scripts/story.mjs)、[数据格式](schema/) | [虚构示例](examples/)、旧版输入兼容性 |
| 年报布局和动画 | [年报模板](src/)、[素材](assets/) | [浏览器测试](tests/browser.cjs)、[转场测试](tests/transitions.cjs)、[滚动与定位测试](tests/continuity.cjs) |
| B 面年度特写 | [图表组件](src/components/)、[选取规则](src/components/select.js) | [数据边界测试](tests/components.test.mjs)、`npm run test:highlights` |
| 生成器表单和预览 | [编辑器](studio/)、[交互逻辑](studio/editor.js) | [离线导入导出测试](tests/studio.cjs) |
| 静态站点 | [构建脚本](scripts/pages.mjs)、[部署说明](docs/deployment.md) | [站点测试](tests/pages.test.mjs) |

新增适配器时，依据记录结构识别来源。分别为正常用户消息、助手回复、工具输出、缺失字段和重复记录添加虚构测试。工具名应使用可公开的简称，避免从用户名和文件路径中推断。来源提供用量时，写明单次值或累计值的含义，覆盖重复请求和跨年边界。

### 单独构建

开发时可以只重建正在检查的部分。下列命令依次生成虚构示例年报、离线生成器和仓库随附的发布文件。

```sh
npm run build
npm run studio
npm run bundle
```

`npm run bundle` 会更新根目录的 `year-in-review-generator.html` 和预编译校验器 `scripts/validators.mjs`。请从源文件修改，重新打包后将实际变化一并提交。`npm run check` 只在 `dist/` 重建预览，不会刷新这两个发布文件。命令行从根目录离线版读取模板与素材，[Pages 工作流](.github/workflows/pages.yml)也会重新打包并检查两个文件是否与提交版本一致。

想单独检查统计和渲染，可以在 `private/` 放一份虚构的消息文件和一份匹配的文案，再分步运行。开发构建会直接写入目标文件，请使用新的输出路径。

```sh
npm run stats -- --input private/messages.ndjson --config private/report.json --out private/stats.json
npm run build -- --config private/report.json --stats private/stats.json --out dist/custom.html
```

### 素材与截图

- 按[素材规格](assets/README.md)保留文件名与格式，[同步更新署名和许可说明](assets/README.md#同步署名并重新打包)。替换插画时检查窄屏裁切和海报导出，替换配乐时试听循环接缝，保留离线播放能力。
- 使用有权分发的资源，记录来源和授权。保留[字体许可](assets/OFL.txt)，同步更新[第三方与素材声明](THIRD_PARTY_NOTICES.md)。项目的 [MIT 许可](LICENSE)覆盖原创代码和文档。[默认插画、纹理、配乐](THIRD_PARTY_NOTICES.md#默认素材使用许可)仅可随生成器和年报非商用使用、分享。
- 可选的 `npm run build -- --compact` 只保留本次年报所需字形。它需要 Python 3 和 `python -m pip install fonttools brotli`。检查动态数字、按钮、来信和海报的字形，保留仓库内的完整字体。
- 用虚构示例截取文档配图，发布前检查画面里的文字和浏览器界面。选用的图片放在 `docs/images/`，配上能说明画面内容的替代文字。自动测试截图留在 `test-results/`。

## 验证改动

提交代码前执行 `npm run bundle` 和 `npm run check`。后者依次执行下列步骤，定位问题时可以单独重跑对应命令。

| 命令 | 重点 |
| --- | --- |
| `npm test` | 多来源解析、统计与去重、无依赖命令行、站点构建和隐私边界 |
| `npm run build`、`npm run studio` | 重建浏览器测试所需的年报和离线生成器 |
| `npm run test:browser` | 桌面和手机尺寸下的布局、交互和资源加载 |
| `npm run test:transitions` | 14 个场景间的 13 处衔接、反向滚动和减少动态效果模式 |
| `npm run test:continuity` | 桌面、手机正反向逐段采样，原生滚轮横向转场、缩放和共享物件对齐 |
| `npm run test:studio` | 离线生成器的预览、文件导入与成品下载 |
| `npm run test:parity` | 比较同一组输入在浏览器和命令行生成的成品，核对各工具的数据和模板 |
| `npm run test:highlights` | B 面年度特写的图表和交互 |

调整动画时，也请在手机和桌面上打开虚构年报，试一次连续往返滚动。检查切换工具、打开明细再返回、在原处拆信和保存海报，留意内容被遮挡、章节间闪白或滚动位置跳变。

涉及网站时额外执行 `npm run pages`。本地 `_site/` 应只含 `index.html`、`year-in-review-generator.html` 和 `demo/index.html`。旧文件有差异时，脚本会停止。先确认旧目录内容并将其移到别处，再重新构建。远程发布和回退见[部署说明](docs/deployment.md)。

## 提交变更

1. 从最新的 `main` 创建分支，将改动集中在一个问题上。修复缺陷时优先补上能复现问题的测试。
2. 运行相关验证。修改数据格式时同步更新 Schema、示例和文档。修改模板、素材、脚本或示例后，检查重新打包产生的差异。
3. 只暂存这次需要的文件。运行 `git status --short`、`git diff --cached --stat` 和 `git diff --cached --check`，再核对暂存内容。排除个人输入、成品、测试截图、本机路径和临时文件。
4. 在拉取请求中说明改动原因、用户能看到的变化、已运行的命令和结果。列出未完成的验证。界面修改请附相同尺寸的前后对比图，统计修改请附虚构输入和预期结果。
