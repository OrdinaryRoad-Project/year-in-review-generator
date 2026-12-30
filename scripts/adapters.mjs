// Each explicitly chosen file gets fresh state. Usage and user text travel separately.
// This module is also embedded as plain JavaScript in the standalone browser editor.
// Keep only counts of fixed messages, never filenames, keys, identifiers or text.
export function createUsageNotices() {
  const counts = new Map();
  function add(reason) {
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  function summary() {
    if (!counts.size) return '';
    return 'Token 用量提示：' + Array.from(counts, ([reason, n]) => n + ' 条' + reason).join('');
  }
  return { add, summary };
}

// Convert provider IDs to a closed vocabulary at the import boundary. Never emit raw model names.
export function modelFamily(value) {
  if (typeof value !== 'string') return;
  const id = value
    .trim()
    .toLowerCase()
    .split('/')
    .pop()
    .replace(/^(?:openai|anthropic|google|meta)[.:_-]/, '');
  if (!id || /^(?:unknown|auto|default|<synthetic>|none|null)$/.test(id)) return;
  if (/^o[1-9]\d*(?:$|[-_.:])/.test(id)) return 'o';
  if (/^(?:chat)?gpt(?:$|[-_.:\d])/.test(id)) return 'gpt';
  if (/^mixtral(?:$|[-_.:\d])/.test(id)) return 'mistral';
  return (
    /^(claude|gemini|deepseek|qwen|grok|llama|mistral|kimi|glm)(?:$|[-_.:\d])/.exec(id)?.[1] ??
    'other'
  );
}

export function createAdapter(
  emit,
  format = 'auto',
  onUsage = () => {},
  warn = () => {},
  onModel = () => {},
) {
  const labels = {
    codex: 'Codex',
    claude: 'Claude Code',
    gemini: 'Gemini CLI',
    opencode: 'OpenCode',
    chatgpt: 'ChatGPT',
    copilot: 'Copilot CLI',
    workbuddy: 'WorkBuddy',
  };
  if (!['auto', 'standard', 'generic', ...Object.keys(labels)].includes(format))
    throw new Error('不支持的导入格式。');
  let lineNumber = 0,
    codexId,
    codexModel,
    skipCodex = false,
    geminiId,
    skipGemini = false,
    copilotId;
  let accepted = 0;
  const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const usageFields = new Set([
    'total',
    'input',
    'output',
    'cacheRead',
    'cacheWrite',
    'reasoning',
    'model',
  ]);
  function checkUsageShape(row) {
    if (
      row.usage == null &&
      ['tokens', 'token_usage', 'tokenUsage', 'usageMetadata', 'total_tokens', 'token_count'].some(
        (key) => row[key] != null,
      )
    )
      warn('记录的用量字段不在标准 usage 中，已跳过该用量。');
  }
  const invalid = () => {
    throw new Error('无法识别记录格式。请使用受支持的会话导出或标准消息。');
  };
  const check = (kind) => {
    if (format !== 'auto' && format !== kind) throw new Error('记录与所选格式不一致。');
  };
  function timestamp(value) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      const stamp = new Date(Math.round(Math.abs(value) < 1e11 ? value * 1000 : value));
      if (Number.isFinite(stamp.getTime())) return stamp.toISOString();
    }
    const match =
      typeof value === 'string' &&
      /^(\d{4}-\d\d-\d\d)T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)$/i.exec(
        value,
      );
    if (
      !match ||
      !Number.isFinite(Date.parse(value)) ||
      new Date(match[1] + 'T00:00:00Z').toISOString().slice(0, 10) !== match[1]
    ) {
      throw new Error('记录缺少有效时间，请使用带时区的日期时间。');
    }
    return value;
  }
  function send(kind, when, text, id, agent) {
    check(kind);
    if (typeof text !== 'string') throw new Error('用户消息正文需要字符串。');
    if (!text.trim()) return;
    if (id != null && typeof id !== 'string' && !Number.isSafeInteger(id))
      throw new Error('会话标识需要字符串或安全整数。');
    const row = { time: timestamp(when), text };
    if (id != null && (typeof id !== 'string' || id.trim())) row.conversation = id;
    const label = labels[kind] ?? agent;
    if (label != null) {
      if (typeof label !== 'string') throw new Error('工具名称需要字符串。');
      if (label.trim()) row.agent = label.trim();
    }
    emit(row);
    accepted++;
  }
  function count(n) {
    if (n == null) return null;
    if (!Number.isSafeInteger(n) || n < 0) throw new Error('Token 计数需要非负安全整数。');
    return n;
  }
  // Add only explicitly reported, disjoint components. Never invent a missing base.
  function inclusive(base, ...extra) {
    let sum = count(base);
    for (const part of extra) {
      if (part != null && sum != null) sum = count(sum + count(part));
    }
    return sum;
  }
  function response(kind, time, conversation, id, model, agent) {
    const family = modelFamily(model);
    if (!family || time == null) return;
    let at;
    try {
      at = timestamp(time);
    } catch {
      return; // Optional assistant metadata without a valid instant cannot be dated.
    }
    onModel({ time: at, agent: labels[kind] ?? agent, conversation, id, family });
  }
  function reportUsage(kind, time, conversation, id, u, cumulative = false, agent, last, model) {
    check(kind);
    if (!object(u)) throw new Error('usage 需要包含 Token 计数的对象。');
    let input = count(u.input),
      output = count(u.output);
    let cacheRead = count(u.cacheRead),
      cacheWrite = count(u.cacheWrite),
      reasoning = count(u.reasoning);
    const total =
      count(u.total) ?? (input !== null && output !== null ? count(input + output) : null);
    if (total === null) {
      if (!cumulative) response(kind, time, conversation, id, model ?? u.model, agent);
      return warn('用量无法识别，已跳过。请提供总量或完整的输入与输出。');
    }
    if (time == null && kind !== 'standard') return warn('用量缺少时间，已跳过。');
    if (
      (kind === 'standard' || kind === 'generic') &&
      Object.keys(u).some((key) => !usageFields.has(key))
    )
      warn('用量含有额外字段，仅使用已识别的计数。');
    // Preserve provider totals, but never present a contradictory breakdown as complete.
    if (input > total) input = null;
    if (output > total) output = null;
    if (input !== null && output !== null && input + output > total) input = output = null;
    const maximum = input ?? total;
    if (
      cacheRead > maximum ||
      cacheWrite > maximum ||
      (cacheRead !== null && cacheWrite !== null && cacheRead + cacheWrite > maximum)
    )
      cacheRead = cacheWrite = null;
    if (reasoning > (output ?? total)) reasoning = null;
    if (typeof cumulative !== 'boolean') throw new Error('cumulative 需要布尔值。');
    const label = labels[kind] ?? agent;
    if (label != null && typeof label !== 'string') throw new Error('工具名称需要字符串。');
    const event = {
      time: timestamp(time),
      agent: label?.trim() || undefined,
      input,
      output,
      cacheRead,
      cacheWrite,
      reasoning,
      total,
      cumulative,
    };
    // A fork can inherit its parent's running counters. Keep a single event
    // and use the paired request as its contribution when available.
    if (kind === 'codex' && cumulative && object(last)) {
      const input = count(last.input_tokens),
        output = count(last.output_tokens);
      const value =
        count(last.total_tokens) ??
        (input !== null && output !== null ? count(input + output) : null);
      if (value !== null && value <= total)
        event.last = {
          total: value,
          input,
          output,
          cacheRead: count(last.cached_input_tokens),
          cacheWrite: count(last.cache_write_input_tokens),
          reasoning: count(last.reasoning_output_tokens),
        };
    }
    for (const [name, value] of [
      ['conversation', conversation],
      ['id', id],
    ]) {
      if (value == null || (typeof value === 'string' && !value.trim())) continue;
      if (typeof value !== 'string' && !Number.isSafeInteger(value))
        throw new Error('Token 记录标识需要字符串或安全整数。');
      event[name] = value;
    }
    if (cumulative && event.conversation == null)
      return warn('累计用量缺少会话标识，已跳过。请保留会话头或提供 conversation。');
    const family = modelFamily(model ?? u.model);
    if (family) event.family = family;
    onUsage(event);
  }
  function standardUsage(r, container) {
    if (typeof r.time !== 'string') throw new Error('Token 记录需要带时区的 time。');
    reportUsage(
      'standard',
      r.time,
      r.conversation ?? container.conversation,
      r.id,
      r.usage,
      r.cumulative,
      r.agent ?? container.agent,
      undefined,
      r.model,
    );
  }
  function parts(blocks, kind) {
    if (kind !== 'opencode' && typeof blocks === 'string') return blocks;
    if (kind === 'gemini' && object(blocks)) blocks = [blocks];
    if (!Array.isArray(blocks)) throw new Error('用户消息的文本块格式不正确。');
    if (kind === 'claude' && blocks.some((b) => b?.type === 'tool_result')) return '';
    return blocks
      .map((b) => {
        if (typeof b === 'string' && kind !== 'opencode') return b;
        if (
          !object(b) ||
          b.synthetic ||
          b.ignored ||
          b.thought ||
          b.functionResponse ||
          b.functionCall
        )
          return '';
        const allowed =
          b.type === 'text' ||
          (kind === 'generic' && b.type === 'input_text') ||
          ((kind === 'gemini' || kind === 'generic') && b.type == null);
        return allowed && typeof b.text === 'string' ? b.text : '';
      })
      .filter(Boolean)
      .join('\n');
  }
  function workbuddy(r) {
    check('workbuddy');
    if (r.role !== 'user' || !Array.isArray(r.content)) return;
    const body = parts(
      r.content.filter((b) => b?.type === 'input_text'),
      'generic',
    );
    if (body.trimStart().startsWith('<cb_summary>')) return;
    // Earlier queries can be quoted history. Never fall back to the surrounding context.
    const start = body.lastIndexOf('<user_query>');
    if (start < 0) return;
    const from = start + '<user_query>'.length;
    const end = body.indexOf('</user_query>', from);
    if (end < 0) return;
    send('workbuddy', r.timestamp, body.slice(from, end).trim(), r.sessionId);
  }
  function codex(r) {
    check('codex');
    const data = r.payload;
    if (r.type === 'session_meta') {
      if (!object(data)) invalid();
      codexId = data.id ?? data.session_id;
      codexModel = data.model;
      skipCodex = Boolean(
        data.source?.subagent ||
          data.source?.sub_agent ||
          data.source === 'subagent' ||
          data.parent_thread_id,
      );
    } else if (r.type === 'turn_context') {
      codexModel = data?.model;
    } else if (r.type === 'event_msg' && !skipCodex) {
      if (!object(data)) invalid();
      // response_item can mirror the prompt and contain injected instructions.
      if (data.type === 'user_message') send('codex', r.timestamp, data.message, codexId);
      if (data.type === 'token_count') {
        const cumulative = data.info?.total_token_usage;
        const last = data.info?.last_token_usage;
        const hasTotal = (u) =>
          u?.total_tokens != null || (u?.input_tokens != null && u?.output_tokens != null);
        // A request can stand on its own. A running counter without a session cannot.
        const scoped = codexId != null && String(codexId).trim() !== '';
        const fallback = cumulative != null && (!scoped || !hasTotal(cumulative)) && hasTotal(last);
        if (fallback) warn('累计用量缺少会话标识或完整计数，已改用单次用量。');
        const u = fallback ? last : (cumulative ?? last);
        if (!u && object(data.info)) warn('用量无法识别，请检查 Codex 导出格式。');
        if (u)
          reportUsage(
            'codex',
            r.timestamp,
            codexId,
            r.id ?? data.id,
            {
              input: u.input_tokens,
              output: u.output_tokens,
              cacheRead: u.cached_input_tokens,
              cacheWrite: u.cache_write_input_tokens,
              reasoning: u.reasoning_output_tokens,
              total: u.total_tokens,
              model: data.info?.model ?? data.model ?? u.model ?? codexModel,
            },
            cumulative != null && !fallback,
            undefined,
            last,
          );
      }
    }
  }
  function claude(r) {
    check('claude');
    if (
      r.isMeta ||
      r.isSidechain ||
      r.isCompactSummary ||
      r.isSynthetic ||
      r.toolUseResult != null ||
      r.parent_tool_use_id != null
    )
      return;
    const session = r.sessionId ?? r.session_id;
    if (r.type === 'assistant') {
      const u = r.message?.usage;
      if (r.message.role && r.message.role !== 'assistant') return;
      if (!u) return response('claude', r.timestamp, session, r.message.id, r.message.model);
      reportUsage('claude', r.timestamp, session, r.message.id, {
        model: r.message.model,
        input: inclusive(u.input_tokens, u.cache_read_input_tokens, u.cache_creation_input_tokens),
        output: u.output_tokens,
        cacheRead: u.cache_read_input_tokens,
        cacheWrite: u.cache_creation_input_tokens,
        total: u.total_tokens,
      });
      return;
    }
    if (!object(r.message)) invalid();
    if (!r.message.role) invalid();
    if (r.message.role !== 'user') return;
    const text = parts(r.message.content, 'claude');
    if (
      /^\s*<(?:local-command-[\w-]+|command-name|command-message|system-reminder|task-notification|teammate-message|ide_[\w-]+)(?:\s|>)/i.test(
        text,
      )
    )
      return;
    send('claude', r.timestamp, text, session);
  }
  function copilot(r) {
    check('copilot');
    if (r.type === 'session.start') {
      copilotId = r.data?.sessionId;
    } else if (r.type === 'assistant.usage' && !r.agentId && !r.data?.agentId && object(r.data)) {
      const u = r.data;
      reportUsage('copilot', r.timestamp, u.sessionId ?? copilotId, r.id, {
        model: u.model ?? u.modelId,
        input: u.inputTokens,
        output: u.outputTokens,
        cacheRead: u.cacheReadTokens,
        cacheWrite: u.cacheWriteTokens,
        reasoning: u.reasoningTokens,
        total: u.totalTokens,
      });
    } else if (r.type === 'user.message' && !r.agentId && !r.data?.agentId) {
      const text = r.data?.content;
      if (typeof text !== 'string') invalid();
      const clean = text.replace(/^\s*<current_datetime>[^<]*<\/current_datetime>\s*/i, '');
      send('copilot', r.timestamp, clean, r.data.sessionId ?? copilotId);
    }
  }
  function gemini(r, id) {
    check('gemini');
    if (r.type === 'user')
      send('gemini', r.timestamp, parts(r.displayContent ?? r.content, 'gemini'), id);
    if (r.type === 'gemini') {
      if (!r.tokens) return response('gemini', r.timestamp, id, r.id, r.model);
      const u = r.tokens;
      reportUsage('gemini', r.timestamp, id, r.id, {
        model: r.model,
        input: inclusive(u.input, u.tool),
        output: inclusive(u.output, u.thoughts),
        cacheRead: u.cached,
        reasoning: u.thoughts,
        total: u.total,
      });
    }
  }
  function opencode(r, id) {
    check('opencode');
    if (!object(r.info)) invalid();
    if (r.info.role === 'user')
      send('opencode', r.info.time?.created, parts(r.parts, 'opencode'), r.info.sessionID ?? id);
    const { info } = r;
    if (info.role === 'assistant') {
      if (!info.tokens)
        return response(
          'opencode',
          info.time?.created ?? info.time?.completed,
          info.sessionID ?? id,
          info.id,
          info.modelID,
        );
      const u = info.tokens;
      const input = inclusive(u.input, u.cache?.read, u.cache?.write);
      // Some older exports already count reasoning within output. Respect the reported total.
      const output =
        u.total != null && input != null && count(u.output) != null && u.total === input + u.output
          ? u.output
          : inclusive(u.output, u.reasoning);
      reportUsage(
        'opencode',
        info.time?.created ?? info.time?.completed,
        info.sessionID ?? id,
        info.id,
        {
          input,
          output,
          cacheRead: u.cache?.read,
          model: info.modelID,
          cacheWrite: u.cache?.write,
          reasoning: u.reasoning,
          total: u.total,
        },
      );
    }
  }
  function chatgpt(doc) {
    check('chatgpt');
    const seen = new Set(),
      branch = [];
    let key = doc.current_node;
    if (!object(doc.mapping) || !key) throw new Error('ChatGPT 记录缺少当前分支。');
    while (key != null) {
      if (
        typeof key !== 'string' ||
        seen.has(key) ||
        !Object.hasOwn(doc.mapping, key) ||
        !object(doc.mapping[key])
      )
        throw new Error('ChatGPT 当前分支不完整或存在循环。');
      const node = doc.mapping[key];
      branch.push(node.message);
      seen.add(key);
      key = node.parent;
    }
    for (const msg of branch.reverse()) {
      if (msg?.metadata?.is_visually_hidden_from_conversation) continue;
      if (msg?.author?.role === 'assistant' && (!msg.recipient || msg.recipient === 'all'))
        response(
          'chatgpt',
          msg.create_time,
          doc.conversation_id ?? doc.id,
          msg.id,
          msg.metadata?.model_slug,
        );
      if (msg?.author?.role !== 'user') continue;
      const body = msg.content;
      if (!['text', 'multimodal_text'].includes(body?.content_type ?? 'text')) continue;
      const text = parts(body?.parts, 'chatgpt');
      send('chatgpt', msg.create_time, text, doc.conversation_id ?? doc.id);
    }
  }
  const codexTypes = new Set([
    'session_meta',
    'response_item',
    'event_msg',
    'turn_context',
    'compacted',
  ]);
  const claudeMeta = new Set([
    'assistant',
    'system',
    'progress',
    'summary',
    'file-history-snapshot',
    'queue-operation',
    'attachment',
    'last-prompt',
    'custom-title',
    'agent-name',
    'agent-color',
    'agent-setting',
    'tag',
    'pr-link',
    'permission-mode',
    'ai-title',
    'mode',
    'worktree-state',
    'link',
    'bridge-state',
    'terminal-title',
    'attribution-snapshot',
  ]);
  function record(r, container = {}) {
    if (!object(r)) invalid();
    if (r.sessionId && r.projectHash && !r.type) {
      check('gemini');
      geminiId = r.sessionId;
      skipGemini = r.kind === 'subagent' || Boolean(r.subagentMetadata);
      return;
    }
    if (r.kind === 'subagent' || r.subagentMetadata || r.isSidechain) return;
    if (['function_call', 'function_call_result', 'reasoning'].includes(r.type)) return;
    if (r.type === 'usage') return standardUsage(r, container);
    if (codexTypes.has(r.type)) return codex(r);
    if (
      r.type === 'session.start' ||
      r.type === 'user.message' ||
      r.type === 'assistant.usage' ||
      (typeof r.type === 'string' && r.type.includes('.') && object(r.data) && r.timestamp)
    )
      return copilot(r);
    if (r.info?.role && (Array.isArray(r.parts) || r.info.role === 'assistant'))
      return opencode(r, container.info?.id);
    if (
      Object.hasOwn(r, 'message') &&
      (r.type === 'user' || (r.type === 'assistant' && (r.message?.usage || r.message?.model)))
    )
      return claude(r);
    if (Object.hasOwn(r, 'role')) {
      if (
        r.isMeta ||
        r.isSynthetic ||
        r.isSidechain ||
        r.isCompactSummary ||
        r.type === 'tool_result'
      )
        return;
      const agent = r.agent ?? container.agent;
      if (
        r.type === 'message' &&
        r.sessionId &&
        (agent == null || agent === labels.workbuddy) &&
        (format === 'workbuddy' ||
          (format === 'auto' &&
            Array.isArray(r.content) &&
            r.content.some((b) => b?.type === 'input_text' || b?.type === 'output_text')))
      )
        return workbuddy(r);
      checkUsageShape(r);
      const time = r.timestamp ?? r.time ?? r.created_at ?? r.create_time;
      const conversation =
        r.conversation ??
        r.conversation_id ??
        r.sessionId ??
        container.conversation ??
        container.conversation_id ??
        container.sessionId ??
        container.id;
      if (r.role !== 'user') {
        if (r.role === 'assistant') response('generic', time, conversation, r.id, r.model, agent);
        if (r.usage != null) warn('非用户角色的通用用量已跳过。请另附标准 usage 事件。');
        return;
      }
      if (r.usage != null) {
        if (object(r.usage))
          reportUsage(
            'generic',
            time,
            conversation,
            r.id,
            r.usage,
            r.cumulative,
            agent,
            undefined,
            r.model,
          );
        else warn('通用用量格式无法识别，请提供标准 usage 对象。');
      }
      return send('generic', time, parts(r.content ?? r.text, 'generic'), conversation, agent);
    }
    if ((geminiId || format === 'gemini') && (r.$set || r.$patch || r.$rewindTo)) return;
    if (
      (r.type === 'gemini' && (r.tokens || r.model)) ||
      (r.type === 'user' &&
        Object.hasOwn(r, 'content') &&
        (container.sessionId || r.sessionId || geminiId || format === 'gemini'))
    ) {
      if (!skipGemini) return gemini(r, container.sessionId ?? r.sessionId ?? geminiId);
      return;
    }
    if (claudeMeta.has(r.type) || ['gemini', 'info', 'warning', 'error', 'tool'].includes(r.type))
      return;
    if (!r.type && ('time' in r || 'text' in r)) {
      if (typeof r.time !== 'string') throw new Error('标准消息需要带时区的 time。');
      checkUsageShape(r);
      if (r.usage != null) standardUsage(r, container);
      return send(
        'standard',
        r.time,
        r.text,
        r.conversation ?? container.conversation,
        r.agent ?? container.agent,
      );
    }
    // New Claude metadata records have no prompt body; never interpret them as standard text.
    if (r.type && r.type !== 'user' && (r.sessionId || r.uuid) && !r.text && !r.content) return;
    invalid();
  }
  function documentItem(doc) {
    if (!object(doc)) invalid();
    if ('mapping' in doc) return chatgpt(doc);
    if ('messages' in doc) {
      if (!Array.isArray(doc.messages)) invalid();
      if (doc.kind === 'subagent' || doc.subagentMetadata || doc.info?.parentID) return;
      for (const item of doc.messages) record(item, doc);
      return;
    }
    record(doc);
  }
  function addDocument(doc) {
    if (!Array.isArray(doc)) return documentItem(doc);
    for (const [i, item] of doc.entries()) {
      try {
        documentItem(item);
      } catch (error) {
        throw new Error('记录第 ' + (i + 1) + ' 项，' + error.message);
      }
    }
  }
  function addLine(raw) {
    lineNumber++;
    const line = raw.trim();
    if (!line) return;
    try {
      let obj;
      try {
        obj = JSON.parse(line);
      } catch {
        throw new Error('无效的 JSON。');
      }
      addDocument(obj);
    } catch (error) {
      throw new Error('输入第 ' + lineNumber + ' 行，' + error.message);
    }
  }
  return { addLine, addDocument, finish: () => accepted };
}

export function importRecords(raw, emit, format = 'auto', onUsage = () => {}, warn, onModel) {
  if (typeof raw !== 'string') throw new Error('导入需要 UTF-8 JSON 或 JSONL 文本。');
  const adapter = createAdapter(emit, format, onUsage, warn, onModel);
  const text = raw.trim();
  if (text.startsWith('[') || (text.startsWith('{') && /[\n\r]/.test(text))) {
    let doc;
    try {
      doc = JSON.parse(text);
    } catch {
      /* If this is a stream, report the physical line number below. */
    }
    if (doc !== undefined) {
      adapter.addDocument(doc);
      return adapter.finish();
    }
  }
  for (const line of raw.split(/\r\n|[\r\n]/)) adapter.addLine(line);
  return adapter.finish();
}
