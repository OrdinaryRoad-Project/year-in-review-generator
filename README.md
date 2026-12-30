**简体中文** · [繁體中文](README.zh-TW.md) · [English](README.en.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

<h1 align="center">
  <img src="docs/images/header.png" width="100%" alt="互动年报生成器 · Year in Review Generator · 海边电台">
</h1>

<p align="center"><strong>把这一年和 AI 的对话做成一份互动年报，跟着音乐翻看，再拆开一封写给你的年末来信。</strong></p>

你还记得，第一次问起那件事时，自己最拿不准的是什么吗？如果你愿意让助手读一读当时的对话，它会回看这一年，写下对你的新发现、想和你商量的事，还有对来年的期望。

[OrdinaryRoad.fun](https://ordinaryroad.fun/) · [年度回放](https://ordinaryroad.fun/year-in-review?lang=zh-CN) · [试读示例](https://ordinaryroad.fun/year-in-review/demo?lang=zh-CN) · [登录后导入年报](https://ordinaryroad.fun/year-in-review/reports?lang=zh-CN#upload-report)

<p align="center">
  <a href="#先看一份完整示例"><strong>先看示例</strong></a>　·　
  <a href="year-in-review-generator.html">离线生成器</a>　·　
  <a href="docs/agent-guide.md">Agent 指南</a>　·　
  <a href="docs/formats.md">导入格式</a>　·　
  <a href="docs/components.md">组件图鉴</a>　·　
  <a href="docs/deployment.md">部署 Pages</a>
</p>

## 做同款年报

网站支持简体中文、繁體中文、English、日本語和 한국어。独立离线生成器和命令行目前提供简体中文和英文。

**让助手生成。** 把下面这段话发给你正在使用的 AI 助手。想指定年份或工具，可以在后面补上。

```text
请用 https://github.com/OrdinaryRoad-Project/year-in-review-generator 帮我生成一份同款 AI 年报。
```

助手会先问一句「我可以读你今年在这个工具里发的消息，给你写一封年末来信，顺便看看你的协作岗位和 MBTI 倾向吗？你也可以只选写信、只做侧写，或只在本机统计，收一封根据数字写的短笺。」你已经说清楚想要哪一种，就直接按你的选择做。

默认按你所在时区的当年统计，只用你已授权的当前工具记录。找不到记录时，助手会请你选择该工具的导出文件。若要合并本机所有已授权来源，请写明「本机所有工具」。

**年度罗盘。** 授权文字分析后，助手会根据你在对话中的选择解释协作岗位和 MBTI 倾向。直接导入离线生成器时，程序按本地规则分析。MBTI 优先采用你自述的类型，也可根据四组跨日一致的偏好给出趣味建议。线索不足或矛盾时留空。协作风格只看时段、节奏、会话长度和工具数。要跳过岗位和 MBTI 分析，可取消勾选文字分析，或加 `--no-profiles`。

**用浏览器生成。** 在[离线生成器文件页](year-in-review-generator.html)点 **Download raw file**，双击下载的 HTML。[试用虚构示例](#先看一份完整示例)后，在「多工具导入」中选择文件，点「生成并预览」，核对后点「下载年报 HTML」。

**离线生成免费。** 本机统计和模板回信无需账号、模型或 API 密钥。你可以自己写信，也可以选取愿意分享的材料交给 AI 起草。助手的收费和数据处理方式由所选服务决定。

<details>
<summary>给接到请求的 Agent</summary>

如果用户没说明范围，在读取记录、统计或生成前，代入实际年份和工具名，按上面的问题问一次，等回复。仅指定工具、年份或文件时也要问。用户已选过就按所选用途处理。

获准写信后，先读[年末来信提示词](docs/letter-prompt.md)的原文和补充。回看获准使用的各个时段，写下有具体依据的观察和对来年的期望。可以提出不同意见，写法由你决定。导入原始记录时加 `--letter private/letter.txt`，使用配套文案时写入 `report.letter.paragraphs`。只授权写信就加 `--no-profiles`。已有定稿就保留原信，未授权写信且无定稿时保留统计短笺。

已有本机目录就直接使用，否则克隆仓库或解压源码包。按[制作指南](docs/agent-guide.md)用 Node.js 20+ 运行 `node run.mjs`，无需安装依赖。界面支持 `--lang zh-CN`（默认）和 `--lang en`。

只用现有授权范围内的资料。单工具用 `--only-agent` 指定实际工具名，原始记录用 `--year` 指定年份。加 `--summary` 核对来源和消息数。

获准做侧写后，亲自对照对话中的选择，只写有依据的 `roles` 和 `mbti`，简述依据，不引用原文。有结论时加 `--profiles private/profiles.json`。两项都缺依据或仅授权统计时用 `--no-profiles`。仅做统计时，优先使用配套文案和统计，或经授权让本机程序统计导出文件，原文不进入助手上下文。协作风格由程序按统计计算。

先交付本地 HTML 链接，说明来源、日期、时区和缺口，再附上可选的[官网导入](https://ordinaryroad.fun/year-in-review/reports?lang=zh-CN#upload-report)链接。用户自行预览并授权保存统计，助手不代传。

</details>

<p align="center">
  <img src="docs/images/journey.png" width="31%" alt="夕阳下的车窗和一天里的消息分布">
  <img src="docs/images/balloon.png" width="31%" alt="热气球飞入全年日历的转场">
  <img src="docs/images/letter.png" width="31%" alt="在原页拆开的年末来信">
</p>

<p align="center"><em>海边电台 · 主线场景随记录变化，B 面最多有 8 种年度特写。图中使用虚构数据。</em></p>

**一直往下滚就好。** 手机上用手指向上滑，电脑上用滚轮往下滚。车窗横移、罗盘转圈时，手指都不用换方向。想重看一段，往回滚就行。也可以在系统设置里开启「减少动态效果」。[看看转场怎么做](docs/components.md#连续转场)

**挑一句夹进回信。** 在虚构示例的歌单里选「写给听众的信」，点「翻到 11 月 ↗」，再点回形针。你可以去拆信，也可以点左上角回歌单。这一句可以替换或取下，刷新后选择就会清空。[试试从不同章节回看故事](docs/usage.md#回看故事与月度短句)

## 先看一份完整示例

**浏览器**　打开下载的 [year-in-review-generator.html](year-in-review-generator.html)，在预览里向上滑动或向下滚动，先看看示例年报。下载的这个文件可以反复制作年报。点「下载年报 HTML」后得到的另一个文件才是你的成品。

**先选语言。** 点生成器右上角的地球图标，在简体中文和英文之间切换。制作时的语言决定自动文案和回信。阅读成品时，点底部的 **ⓘ**，在「语言 / Language」中切换界面，原有文案和信件会保留。

换成自己的记录时，在「多工具导入」中一次选好所有文件，核对年份与关键词。想放入自己写的信或 AI 起草的回信，把定稿粘贴到信件栏，每行一段。留空就用自动短笺。详见[使用手册](docs/usage.md#浏览器制作)。

想留一份方便回看，可以在生成前勾选「生成后将这份年报存入本机个人中心」。[个人中心](docs/usage.md#个人中心)也支持批量导入旧报告。报告只保存在当前浏览器，登录后也不会同步到云端。

**命令行**　克隆仓库，或在 GitHub 点 **Code → Download ZIP** 并解压。在包含 `run.mjs` 的目录用 Node.js 20+ 运行以下命令，无需 `npm install`。请保留根目录的离线生成器，命令行会从中读取模板和素材。

```sh
node run.mjs --lang zh-CN --config examples/report.json --stats examples/stats.json --out dist/demo.html
```

在浏览器打开 `dist/demo.html`，就能看到来自 **4 个工具、89 个活跃日、2,037 条虚构消息**的年报。[英文示例](README.en.md#try-the-demo)使用 `--lang en` 和配套的 `report.en.json`、`stats.en.json`。

<details>
<summary><strong>展开查看离线生成器和更多交互画面</strong></summary>

![离线生成器与虚构示例的实时预览](docs/images/studio.png)

<p align="center">
  <img src="docs/images/channels.png" width="31%" alt="用收音机切换多个工具">
  <img src="docs/images/calendar.png" width="31%" alt="点选星期查看全年分布">
  <img src="docs/images/tokens.png" width="31%" alt="按月查看已记录的 Token">
</p>

</details>

## 换成你自己的记录

| 手上的资料 | 怎样制作 |
| --- | --- |
| ChatGPT、Claude Code、Codex、Copilot CLI、Gemini CLI、OpenCode、WorkBuddy | 如有压缩包先解压，再选择[支持的导出文件](docs/formats.md#直接导入)，可以混用多个来源。 |
| 其他助手、笔记或自建工具 | 导入通用聊天 JSON，或转换成[一行一条的标准记录](docs/usage.md#有原始记录)。填写带时区的时间 `time` 和用户文字 `text`。使用 `--only-agent` 时，每条记录的 `agent` 还要填指定工具名。 |
| 已经整理好的统计和文案 | 选择「导入文案与统计」，按[文案示例](examples/report.json)和[统计示例](examples/stats.json)导入，无需提供原始对话。 |
| 只能聊天、不能操作本机的助手 | 让助手给出离线生成器链接和导入方法。记录留在自己的电脑上。 |

**几个工具可以放进同一份年报。** 同一天在两个工具里分别发了 3 条和 2 条消息，年报会显示 **1 个活跃日、5 条消息**。在「对话声道」里仍能分开看。Token 总量只包含有用量记录的部分。

**命令行导入原始记录必须指定 `--year`。** 把 `TOOL_NAME` 换成导出记录里的实际工具名，再填好年份和已解压的文件路径。每份文件用一个 `--input`。只有明确要合并多个工具时，才省略 `--only-agent`。

```sh
node run.mjs --lang zh-CN --only-agent "TOOL_NAME" --year 2026 --input private/chat.jsonl --out dist/my.html --summary
```

制作英文版时改用 `--lang en`。两种语言的默认年度词和检索词不同。要对照两版的统计，请显式指定相同的 `--word` 和 `--terms`。

浏览器的「多工具导入」预填本机当前年份，固定按 UTC+8 统计。命令行默认也用 UTC+8，可用 `--offset` 指定固定偏移分钟数，例如 `--offset=-300` 表示 UTC−5。导入配套文案和统计时，年份与时区取自文案，已有统计不会重新计算。详见[命令行与自定义回信](docs/usage.md#命令行)。

**年报会根据你的记录选页。** 只用一个工具，就跳过「对话声道」的工具对比。没有记录 Token 用量，就省略用量页和 B 面的 Token 特写。自动统计时，年度词没出现就跳过年度单曲。三组关键词中至少两组有命中，才会显示歌单页。详见[统计口径](docs/usage.md#统计口径)。

如果看到「Token 用量提示」，请核对[受影响的记录](docs/formats.md#codex-的混合记录与缺失字段)。提示仅在本机显示，不会附在下载的年报里。

## 把这一年装进收藏柜

点日历上的一天，看它变成车站的一盏灯。列车驶过四季，往后的旅程里，你还会捡到车票、打字机和一封盖着邮戳的信。首次打开时，右上角只有音乐开关。随着你往下读，「藏品」「目录」和「B 面」会陆续解锁。浏览器允许本地存储时，会为每份年报记住阅读位置和已解锁的入口。刷新后可以接着读，从头再听也保留这些入口。

<p align="center">
  <img src="docs/images/compass.png" width="30%" alt="转动罗盘，查看四个方位的统计依据">
  <img src="docs/images/collection.png" width="30%" alt="选中灯塔，回看连续活跃日">
  <img src="docs/images/card-editor.png" width="30%" alt="在原处选择藏品、修改卡片标题">
</p>

**跟着示例沿海岸走一圈。** 点选小时，车窗外的风筝、白帆和灯塔会随天色更换。继续往下滚，唱机自动换碟，热气球和火箭朝相反的方向横穿画面。到了信号仪，旋钮升起，变成罗盘。也可以从[章节入口](docs/usage.md#回看故事与月度短句)直达喜欢的场景。

**试试年度罗盘。** 往下滚，指针依次转过「岗位侧写」、MBTI 和「协作风格」。生成时有依据的结果会写入离线 HTML。岗位留空时，可以从八个岗位中自选一个，也可以跳过。浏览时手选的岗位和 MBTI 只在本次查看中保留，不会改写文件或上传。

示例中选 ENFP，再切到「岗位侧写」，就能看到「ENFP 型电台总制作人」。你可以自行选择 16 型中的一种，也可以还原年报中的建议。[了解三项侧写的依据](docs/agent-guide.md#三项侧写如何生成)

**翻看藏品。** 继续往下滚，纪念物会从展柜一侧依次滑入，旁边的文字会讲起它们的来历。往回滚就能重看上一件。选中灯塔，点「回看这一幕」，就能回到记录连续活跃天数的章节。看完最后一件再往下滚，展柜会缩到右上角。之后点「藏品」就能重新展开，点「返回」接着读刚才那一幕。

**定制藏品卡。** 挑选物件，改写标题，分别决定是否印上 MBTI、岗位和风格。完整的 MBTI 和年报自带的岗位默认勾选。自选岗位和风格需另行勾选。PNG 省去推测和岗位的理由、原话、回信与精确用量。**完整年报 HTML 仍保留侧写理由**，分享前请先[检查内容](docs/usage.md#隐私与分享)。

## 翻到 B 面

**先装饰海报。** 相机吐出的海报落稳后，右上角的「目录」就解锁了。点「[装饰海报](docs/usage.md#装饰年度海报)」，换一幅插画，给自己写个称号，从收藏柜挑几件纪念物贴上去。切到「数据」选 1–3 项统计，也可以全部隐藏。检查预览后分享 PNG，整份个人年报 HTML 留给自己。

海报和藏品卡的底栏都印有手柄图标和 OrdinaryRoad.fun 域名。

**听听背面的电台。** 停留约两秒，或在手机上再上滑一次、电脑上再下滚一次，海报右下角就会不时掀起。第一次点纸角或海报翻面，提示就会停止，右上角解锁「B 面」。上下滚动或点纸背上的刻度切换[年度特写](docs/components.md#b-面)，小船背后的天色随调频进度变化。点「返回」或按 `Esc` 翻回正面，这时才会看到「翻到 B 面」按钮。

![B 面的夜航电台和年度特写](docs/images/highlights.png)

## 邀朋友一起看流星

滑到 B 面节目单末尾，点「好友匹配 · 排行」，再点「体验三位示例好友」。离线也能比较双人契合度和全员共同节奏，按活跃日、最长连续天数或晚间消息占比查看好友排行，再写一句留言，保存航行合照。

**离线看示例榜。** 点「全球排行」查看虚构昵称和成绩。你的数值单独显示在「我的记录」，不会上传或排进示例榜。

<p align="center">
  <img src="docs/images/crew.png" width="310" alt="手机上的好友航线，使用虚构数据比较节奏与排行">
</p>

### 官网社区版的可选联网功能

GitHub 下载版和 GitHub Pages 都在浏览器本地生成报告。保存到本机不会上传统计。上传统计需联网并登录官网。

在离线年报 B 面点「登录与回看」→「我的年报」，或打开[官网导入](https://ordinaryroad.fun/year-in-review/reports?lang=zh-CN#upload-report)。登录后选择年报 HTML，预览并勾选要上传的统计。岗位、MBTI 和协作风格默认不勾选，选中也只保存类型代码。原文件、对话、回信和侧写理由留在本机。

**线上邀请好友。** 双方各自保存同一年的逐日和完整分时统计，在[我的年报](https://ordinaryroad.fun/year-in-review/reports?lang=zh-CN#friends)中选「好友匹配」。点「授权并生成好友码」，把 6 位好友码私下发给朋友。好友码 24 小时有效，可随时撤销。

**也想比较侧写？** 双方各自在导入时保存想比较的项目，再在好友匹配时勾选同意比较。只有两人都同意才会显示共同项目的重合结果，不公开任何一方的类型。跳过这一步也能比较活跃节奏。上传摘要、好友匹配和公开上榜分别授权。

**合并不同工具的年报。** 上传时为每份年报保留逐日统计。勾选同年、同时区且工具不重复的报告，点「合并并保存」。同一天只计一个活跃日，原统计仍保留。

**线上查看真实排行。** 首页按已公开的成绩列出年份、工具和指标。打开自己的年报还可以查看已保存的活跃日历和常用模型，并为有数据的指标发起新榜单。仅查看榜单无需上传。想参加时，先上传统计摘要，再选择工具和指标，设置 Fun 昵称，勾选同意向所有访客公开昵称、预设头像和这一项成绩后点「用昵称上榜」。匿名成绩不显示你的昵称或头像。可随时点「退出此榜」。[了解匹配算法与分享范围](docs/usage.md#好友匹配与排行) [查看公开榜单](https://ordinaryroad.fun/year-in-review?lang=zh-CN#world)

## 隐私与发布

- 生成器在本机处理所选文件。年报会内嵌统计、来源名、关键词、文案和信件。**分享前请先打开成品检查**，尤其是手写引语、信件和海报。见[隐私与分享](docs/usage.md#隐私与分享)。
- 个人输入放入 `private/`，成品放入 `dist/`，两者默认由 Git 忽略。不要把个人文件放入 `examples/` 或发到 Issue。敏感问题按[安全说明](SECURITY.md)报告。
- 按[部署指南](docs/deployment.md)启用 GitHub Pages 并选择 GitHub Actions 作为发布来源后，推送到 `main` 会触发[自动检查与部署](.github/workflows/pages.yml)。静态站点只发布在线生成器、离线生成器和虚构演示。私有仓库的 Pages 站点也可能公开可见。

## 参与开发

[贡献指南](CONTRIBUTING.md)包含开发环境、目录分工和测试方法。欢迎补充新的导出格式、特写组件和虚构测试用例。

| 想修改什么 | 从这里开始 |
| --- | --- |
| 数据接入与统计 | [scripts/](scripts/) · [schema/](schema/) · [examples/](examples/) |
| 动画、插画与组件 | [src/](src/) · [src/components/](src/components/) · [assets/](assets/README.md) |
| 离线编辑器与验证 | [studio/](studio/) · [tests/](tests/) · [文档](docs/) |

## 许可与声明

原创代码和文档采用 [MIT](LICENSE)，允许复用、修改与商用，须保留版权和许可声明。

**默认插画、纹理和配乐仅可随生成器及年报（含配套海报）非商用使用、分享**，不授权单独分发。分享时请保留来源和许可说明。商用前请[替换默认素材](assets/README.md#更换插画和配乐)及含有这些素材的预览图，更新署名并重新打包。GSAP、字体等另依各自许可，见[第三方与素材声明](THIRD_PARTY_NOTICES.md)。

导入内容的权利归相应权利人。项目与列出的工具和平台无隶属或代言关系。
