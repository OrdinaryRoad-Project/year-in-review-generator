# 将多种 Agent 的对话放进同一份年报

只选你有权处理的文件。生成器只解析手动选择的 UTF-8 JSON、JSONL 或 NDJSON 文本，不搜索会话目录，不读取账号，不解压 ZIP。文件放在本地的 `private/`，分享前核对年报里的工具名、关键词、日期和自写文案。

## 直接导入

下表按文件内容识别工具。每个原始会话请保留独立文件，避免复用上一段会话的标识。各产品可能改变导出格式，遇到缺失的字段或不兼容版本，可按下节转换。

| 来源 | 可识别的结构 | 纳入范围 |
| --- | --- | --- |
| [WorkBuddy](https://github.com/TixXin/Fuyu/blob/main/docs/research/agent/agent-harnesses.md) | 每个会话一个 JSONL，消息包含 `sessionId`、`timestamp`、`type=message` 和 `role=user` | 按[社区导出器](https://github.com/lisaallen0823-art/workbuddy-exporter/blob/main/jsonl2md.py)观察到的结构，从 `content` 的 `input_text` 块中只取最后一个完整的 `<user_query>…</user_query>`。跳过以 `<cb_summary>` 开头的摘要、缺少提问标签或末次标签不完整的消息、工具调用和推理。未确认原生 Token 字段，缺失时显示未知。 |
| [Codex](https://github.com/openai/codex/blob/main/codex-rs/app-server/tests/common/rollout.rs) | rollout JSONL 中的 `session_meta` 和 `event_msg` | 仅 `payload.type=user_message` 的 `message`。跳过标记为子 Agent 的会话及可能重复的 `response_item`。只有后者的日志需先转换。 |
| [Claude Code](https://github.com/anthropics/claude-agent-sdk-python/blob/main/src/claude_agent_sdk/_internal/session_summary.py) | JSONL 中 `type=user`，`message.role=user` | 只取 `message.content` 字符串或文本块。忽略工具结果、摘要、侧链和带有元数据标记的记录。 |
| [Gemini CLI](https://github.com/google-gemini/gemini-cli/blob/main/packages/core/src/services/chatRecordingTypes.ts) | `sessionId` 与 `messages`，或以 `sessionId`、`projectHash` 开头的 JSONL | 取 `type=user` 的 `displayContent` 或 `content` 文字。JSONL 按原始发送事件计数，不执行后续的补丁与回退。仅希望保留最终状态时请提供整理过的 JSON。 |
| [OpenCode](https://github.com/anomalyco/opencode/issues/2803) | 会话 JSON 的 `info` 和 `messages[].{info,parts}`，或对应消息数组 | 取 `info.role=user`、`info.time.created` 与 `type=text`，跳过 `synthetic`、`ignored` 和子会话。Markdown 记录需先转换。 |
| [Copilot CLI](https://github.com/microsoft/What-I-Did-Copilot/blob/main/docs/architecture.md) | `events.jsonl` 里的 `session.start` 和 `user.message` | 取 `data.content` 与 `timestamp`，跳过带有 `agentId` 的委派消息。 |
| [ChatGPT](https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data) | 从导出包里单独选出含 `mapping` 和 `current_node` 的会话 JSON 或会话数组 | 从当前节点沿 `parent` 回溯，只计可见的用户文本，排除其他编辑分支、系统与助手消息。 |
| 通用消息 | 数组、逐行对象或 `messages` 容器 | 每条需要 `role=user`、`content` 或 `text`，以及 `timestamp`、`time`、`created_at`、`create_time` 之一。可用 `agent` 指定工具显示名。 |

原生格式只接收能辨认的用户文字，附件、图片、工具输出和助手答复不作为用户文字统计。若上游程序把自动提示直接写进了用户正文，导入前请自行筛掉。整份文件只包含工具结果、空消息或被排除的角色时，不会产生有效消息。

## 任意工具都能写的标准格式

对于 Cursor、DeepSeek Harness、Cline 或自建 Agent，可以让工具把已授权的用户消息写成 JSONL，每行一条。下例用两种工具演示格式。只统计当前工具时，文件里只保留该工具的记录，`agent` 与 `--only-agent` 使用相同的工具名。

```jsonl
{"time":"2032-02-29T08:01:30+08:00","text":"把海报标题缩短些。","conversation":"A","agent":"Cursor"}
{"time":"2032-02-29T00:22:15Z","text":"接着做一版竖屏的。","conversation":"B","agent":"Cline"}
```

- `time` 是带时区的 ISO 日期时间，`text` 是用户发送的原文。标准格式已假定内容经过用户角色筛选。仅有历史角色而没有时间的记录，不能推算日期和时段。
- `conversation` 可以是匿名字符串或安全整数。缺失时保留消息，相关会话数显示为未知。不同工具恰好使用相同的标识时，分开统计。
- `agent` 会出现在成品中，请使用可公开的简称，避免姓名、文件名、内部项目名与凭据。省略时归为「未标注」。标准格式允许每行指定不同工具。
- 原生导出中数值型时间按 Unix 秒或毫秒读取，转换到毫秒精度。带时区的时间字符串在去重时保留小数位。若将同一份对话同时以原生格式和标准格式导入，务必保持工具名、会话标识、时间和文字一致，否则可能重复计数。

## Token 用量

消息数量按用户发送的文字统计。Token 用量取自模型调用记录，可能包含上下文、系统提示、工具调用和回复。两者覆盖范围可以不同。没有用量字段时，生成器不会用字数估算。只有用量、没有用户消息的文件可与同年的消息文件一起导入。

| 来源 | 计量字段 |
| --- | --- |
| [Codex](https://github.com/openai/codex/blob/main/codex-rs/protocol/src/protocol.rs) | `event_msg` 中的 `token_count`。两种用量同时存在时，`info.total_token_usage` 用于识别累计值变化，每次只计 `last_token_usage`，避免把继承的累计值当作新用量。仅有累计时按会话取差，仅有单次时按请求计数。保留 `session_meta` 才能区分会话。 |
| [Claude Code](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) | 从助手消息的 `message.usage` 取数据。输入包含 `input_tokens`、缓存读取和缓存创建，`message.id` 用于去重。 |
| [Gemini CLI](https://github.com/google-gemini/gemini-cli/blob/main/packages/core/src/services/chatRecordingTypes.ts) | `type=gemini` 的 `tokens`。按 [Gemini 用量定义](https://ai.google.dev/api/generate-content)，输入计入 `tool`，输出计入 `thoughts`，不重复累加 `cached`。 |
| [OpenCode](https://github.com/anomalyco/opencode/blob/dev/packages/core/src/session/usage.ts) | 读取助手消息的 `info.tokens`，输入计入缓存读写，输出计入推理。若旧格式的总量已与输入和输出之和一致，推理不再重复加入。跳过步骤内重复计数。 |
| [Copilot CLI](https://github.com/microsoft/copilot-sdk/blob/main/docs/features/usage-and-billing.md) | 仅使用 `assistant.usage` 事件，输入与输出已包含缓存和推理。此事件通常只在实时调用时出现，历史文件可能没有该事件。 |
| ChatGPT 和其他工具 | 普通聊天记录没有可靠计量时只统计消息。另有带时间的实测用量时可按下方格式追加。 |

### 为任意工具提供用量

以下两条虚构记录分别展示随用户消息附带的单次用量和独立的用量事件。针对同一次请求请选择一种写法，并保持相同的工具简称与会话标识。带 `role: "user"` 的通用消息也可以直接附上同样的 `usage` 对象。若通用导出的用量出现在助手回复里，请单独整理为第二种格式，保留时间和计数即可，无需提供回复正文。

```jsonl
{"time":"2032-02-29T08:01:30+08:00","text":"改一版标题。","conversation":"A","agent":"Cursor","id":"req-1","usage":{"input":100,"cacheRead":25,"output":50,"reasoning":10}}
{"type":"usage","time":"2032-02-29T08:02:30+08:00","conversation":"A","agent":"Cursor","id":"req-2","usage":{"total":80}}
```

第一条记录共 150 Token。缓存读取 `cacheRead`、缓存写入 `cacheWrite` 已包含在 `input` 中，推理 `reasoning` 已包含在 `output` 中。第二条只有总量，不能推出各分项。所有计数须为非负安全整数。缺失的分项保留为未知。总量以 `total` 为先，若没有该字段且输入、输出两个计数都已提供，则相加得到总量。

可选的 `id` 表示单次请求或快照的稳定标识，同一记录重复出现时应保持一致。若来源只提供会话累计值，请在事件顶层添加 `"cumulative":true`，保留 `conversation` 和每个快照的独立时间，避免将累计值当成多次单独请求。跨年会话尽量带上年末最后一个快照作为基线。

### Codex 的混合记录与缺失字段

- **同一会话混合计数。** 前后两次累计之间如果还有单次请求，后一次仅提供累计值时，差额已包含中间的请求。若后一次同时提供本次用量，则保留中间的独立请求。例如三次分别用掉 100、50、20，即使第二次只记录了单次用量，合计仍为 170。
- **不同会话出现相同数值。** 从各自首个请求开始记录的会话分别统计。识别继承的历史时会核对会话开头的累计值、单次分项和可用的事件标识。缺少标识又只保留半段历史时，数值完全相同的首条快照仍可能混淆。仅有累计值且缺少上年末基线时，首条全量计入，跨年或截断可能多计。
- **缺少会话头。** 若累计值无法归属到会话，且同条记录保留了可用的单次计数，生成器只采用单次值。没有可用单次值就跳过该累计记录。优先保留 `session_meta`，以便识别重复快照。

遇到无法计量的用量对象或改用单次值时，网页在生成状态区提示，命令行写入标准错误流。提示按原因汇总本次导入的记录数，可能包括其他年份和重复输入。提示不会写入年报或统计 JSON。请按提示核对源文件再分享，未提供任何用量的正常聊天导出仍可直接制作年报。

## 添加适配器

在 [导入模块](../scripts/adapters.mjs) 中根据明确的结构识别来源。只将用户文本、消息时间、可选的会话标识和工具名交给 `emit`，不要用文件路径、项目名、消息 ID 或账号推导工具名。针对新建、回复、工具结果与缺失字段各加一组 [虚构测试](../tests/adapters.test.mjs)。网页和命令行共用这个模块。

若不想让原文进入生成器，也可让来源工具先在本地生成 [汇总统计](../schema/stats.schema.json) 和 [年报文案](../schema/report.schema.json)，再通过「导入文案与统计」制作年报。
