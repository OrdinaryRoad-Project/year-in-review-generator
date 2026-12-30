// Process only files explicitly selected in the editor. Never save raw rows to storage.
async function readExports(files, year, offsetMinutes, word, terms, observe) {
  checkPeriod(year, offsetMinutes);
  const acc = createAccumulator({ year, offsetMinutes, word, observe, terms: new Set(terms) });
  const tracker = createUsageTracker({ year, offsetMinutes });
  const notices = createUsageNotices();
  let accepted = 0;
  for (const [i, file] of files.entries()) {
    try {
      if (/\.(?:ndjson|jsonl)$/i.test(file.name)) {
        const adapter = createAdapter(
          acc.addRecord,
          'auto',
          tracker.add,
          notices.add,
          tracker.addModel,
        );
        const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader();
        let pending = '';
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const lines = (pending + value).split('\n');
            pending = lines.pop();
            for (const line of lines) adapter.addLine(line);
          }
          if (pending) adapter.addLine(pending);
        } finally {
          await reader.cancel();
        }
        accepted += adapter.finish();
      } else {
        accepted += importRecords(
          await file.text(),
          acc.addRecord,
          'auto',
          tracker.add,
          notices.add,
          tracker.addModel,
        );
      }
    } catch (error) {
      throw new Error(
        '第 ' +
          (i + 1) +
          ' 份文件，' +
          (error instanceof DOMException ? '读取失败，请重新选择。' : error.message),
      );
    }
  }
  if (!accepted) throw new Error('未找到可统计的用户文字消息，请检查导出格式。');
  return { stats: finishStats(acc, tracker), warning: notices.summary() };
}
