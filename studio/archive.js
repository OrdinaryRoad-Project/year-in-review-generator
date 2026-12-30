const reportArchive = (() => {
  const locale = window.YRLocale;
  const t = (zh, en) => locale.t(zh, en);
  const el = (id) => document.getElementById('archive' + id);
  const shelf = el('');
  const types = () => ({
    year: t('年报', 'Annual'),
    quarter: t('季报', 'Quarterly'),
    month: t('月报', 'Monthly'),
    week: t('周报', 'Weekly'),
  });
  const progressKeys = ['cabinKey', 'menu', 'sideB', 'bookmark'];
  let records = [],
    yearFilter = '',
    draft,
    playing;
  let reading = 0,
    opening = 0;

  // Keep the small catalog separate from the original HTML blobs.
  function database() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('year-in-review-archive', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('entries', { keyPath: 'id' });
        request.result.createObjectStore('files');
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }
  async function transact(mode, action) {
    const db = await database();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(['entries', 'files'], mode);
        let request;
        tx.oncomplete = () => resolve(request?.result);
        tx.onabort = () => reject(tx.error);
        try {
          request = action(tx.objectStore('entries'), tx.objectStore('files'));
        } catch (error) {
          tx.abort();
          reject(error);
        }
      });
    } finally {
      db.close();
    }
  }
  function failure(error) {
    if (error?.name === 'QuotaExceededError')
      return t(
        '本地空间不足，请先下载备份，再清理空间。',
        'Storage is full. Download backups before freeing up space.',
      );
    return t(
      '无法读写历史报告，请检查浏览器的本地存储权限，并保留 HTML 文件。',
      'Cannot access your reports. Check browser storage permissions and keep the HTML files.',
    );
  }
  let updateStatus = () => {};
  function status(message, error = false) {
    updateStatus = () => {
      el('Status').textContent = typeof message === 'function' ? message() : message;
    };
    updateStatus();
    el('Status').classList.toggle('archiveError', error);
  }
  async function store(file, year, title) {
    const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    const id = Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('');
    const item = {
      id,
      title: title.trim().slice(0, 64),
      year,
      type: 'year',
      period: 0,
      created: Date.now(),
    };
    // A single transaction ensures that even two open tabs cannot overwrite an edited title.
    const previous = await transact('readwrite', (entries, files) => {
      const request = entries.get(id);
      request.onsuccess = () => {
        if (!request.result) {
          entries.add(item);
          files.add(file, id);
        }
      };
      return request;
    });
    return { ...(previous || item), duplicate: !!previous };
  }
  async function save(html, { year, title } = {}) {
    let saved;
    try {
      const file = new Blob([html], { type: 'text/html;charset=utf-8' });
      const date = Number(year) || new Date().getFullYear();
      saved = await store(file, date, title || date + t(' 年度回放', ' Year in Review'));
    } catch (error) {
      throw new Error(failure(error));
    }
    if (shelf.open) await refresh();
    return saved;
  }
  async function importFiles(files) {
    if (!files.length) return;
    el('Pick').disabled = true;
    let added = 0,
      duplicates = 0,
      failed = 0,
      reason = '';
    for (const file of files) {
      status(
        () =>
          t('正在导入 ', 'Importing ') +
          (added + duplicates + failed + 1) +
          ' / ' +
          files.length +
          '…',
      );
      try {
        if (!file.size || !/\.html?$/i.test(file.name)) {
          failed++;
          reason = () => t('请选择非空的 HTML 文件。', 'Choose a nonempty HTML file.');
          continue;
        }
        // Import as data only. Do not create a document or let the browser resolve any URLs.
        const head = await file.slice(0, 8192).text();
        const title =
          head.match(/<title(?:\s[^>]*)?>([^<]{1,128})<\/title\s*>/i)?.[1].trim() ||
          file.name.replace(/\.html?$/i, '') ||
          t('未命名报告', 'Untitled report');
        const year =
          Number((title + ' ' + file.name).match(/(?:^|\D)([1-9]\d{3})(?!\d)/)?.[1]) ||
          new Date().getFullYear();
        const saved = await store(
          new Blob([file], { type: 'text/html;charset=utf-8' }),
          year,
          title,
        );
        if (saved.duplicate) duplicates++;
        else added++;
      } catch (error) {
        failed++;
        reason = () => failure(error);
      }
    }
    const loaded = await refresh(true);
    el('Pick').disabled = false;
    if (!loaded) return;
    status(
      () =>
        [
          t('已导入 ' + added + ' 份', 'Imported ' + added),
          duplicates &&
            t('跳过 ' + duplicates + ' 份重复报告', 'Duplicates skipped: ' + duplicates),
          failed && t(failed + ' 份失败。', 'Failed: ' + failed + '. ') + reason(),
          added &&
            t('可通过「编辑」调整年份和分类。', 'Select Edit to change the year or category.'),
        ]
          .filter(Boolean)
          .join(' · '),
      !!failed,
    );
  }
  el('Pick').onclick = () => el('Import').click();
  el('Import').onchange = (event) => {
    const files = [...event.target.files];
    event.target.value = '';
    importFiles(files);
  };

  function choices(container, field, items, active, onChange) {
    const group = el(container);
    const focused = group.contains(document.activeElement);
    group.replaceChildren(
      ...items.map(([value, text]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset[field] = value;
        button.textContent = text;
        button.setAttribute('aria-pressed', String(value === active));
        button.onclick = () => onChange(value);
        return button;
      }),
    );
    if (focused) group.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
  }
  function periodName(type, n) {
    if (locale.en) {
      if (type === 'quarter') return 'Q' + n;
      if (type === 'month')
        return new Date(2000, n - 1, 1).toLocaleString('en', { month: 'short' });
      if (type === 'week') return 'Week ' + n;
    }
    if (type === 'quarter') return '第 ' + n + ' 季度';
    if (type === 'month') return n + ' 月';
    if (type === 'week') return '第 ' + n + ' 周';
    return '';
  }
  function render() {
    const years = [...new Set(records.map((item) => item.year))];
    if (!years.includes(yearFilter)) yearFilter = '';
    choices(
      'Year',
      'year',
      [['', t('全部年份', 'All years')], ...years.map((year) => [year, String(year)])],
      yearFilter,
      (value) => {
        yearFilter = value;
        render();
      },
    );
    const filtered = records.filter((item) => !yearFilter || yearFilter === item.year);
    el('Count').textContent = records.length;
    el('List').replaceChildren(
      ...filtered.map((item) => {
        const card = el('Card').content.firstElementChild.cloneNode(true);
        card.dataset.type = item.type;
        locale.translate(card, studioLocale.labels);
        card.querySelector('.archiveTitle').textContent = item.title;
        card.querySelector('.archiveTitle').title = item.title;
        card.querySelector('.archiveStamp').textContent = [
          item.year + t(' 年', ''),
          periodName(item.type, item.period),
          types()[item.type],
        ]
          .filter(Boolean)
          .join(' · ');
        card.querySelector('[data-action=play]').onclick = (event) =>
          play(item, event.currentTarget);
        card.querySelector('[data-action=download]').onclick = () => download(item);
        card.querySelector('[data-action=edit]').onclick = (event) =>
          edit(item, event.currentTarget);
        card.querySelector('[data-action=delete]').onclick = (event) =>
          confirmDelete(item, event.currentTarget);
        return card;
      }),
    );
    el('Empty').hidden = !!filtered.length;
    el('Empty').textContent = records.length
      ? t('这一年还没有报告，试试其他年份。', 'No reports this year. Try another year.')
      : t(
          '还没有历史报告。生成前可勾选存入个人中心，也可以一次导入多份 HTML 文件。',
          'No reports yet. Select the save option before generating a report, or import one or more HTML files.',
        );
  }
  async function refresh(reset = false) {
    const token = ++reading;
    try {
      const items = await transact('readonly', (entries) => entries.getAll());
      if (reading !== token) return;
      records = items.sort((a, b) => b.year - a.year || b.created - a.created);
      if (reset) yearFilter = '';
      render();
      return true;
    } catch (error) {
      status(() => failure(error), true);
    }
  }

  function periods() {
    const year = el('EditYear').valueAsNumber;
    // ISO week 53 occurs in years beginning on Thursday or leap years beginning on Wednesday.
    const january = new Date(Date.UTC(year, 0, 1)).getUTCDay();
    const leap = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1;
    const weeks = january === 4 || (january === 3 && leap) ? 53 : 52;
    const count = { year: 0, quarter: 4, month: 12, week: weeks }[draft.type];
    draft.period = Math.min(count, draft.period || 1);
    el('Periods').dataset.kind = draft.type;
    const values = Array.from({ length: count }, (_, i) => [i + 1, periodName(draft.type, i + 1)]);
    choices('Periods', 'period', values, draft.period, (value) => {
      draft.period = value;
      periods();
    });
  }
  function kinds(type) {
    if (draft.type !== type) draft.period = 1;
    draft.type = type;
    choices('Kinds', 'type', Object.entries(types()), type, kinds);
    periods();
  }
  function edit(item, trigger) {
    draft = { ...item };
    el('Name').value = item.title;
    el('EditYear').value = item.year;
    el('EditStatus').textContent = '';
    kinds(item.type);
    dialogMotion.show(el('Edit'), trigger);
  }
  el('EditYear').oninput = periods;
  el('Cancel').onclick = () => dialogMotion.close(el('Edit'));
  el('Save').onclick = async () => {
    const name = el('Name');
    name.setCustomValidity(name.value.trim() ? '' : t('请填写名称', 'Enter a name.'));
    if (!name.reportValidity() || !el('EditYear').reportValidity()) return;
    const item = { ...draft, title: name.value.trim(), year: el('EditYear').valueAsNumber };
    try {
      const stored = await transact('readwrite', (entries) => {
        const request = entries.get(item.id);
        request.onsuccess = () => {
          if (request.result) entries.put(item);
        };
        return request;
      });
      await dialogMotion.close(el('Edit'));
      status(() =>
        stored
          ? t('报告信息已更新。', 'Report details updated.')
          : t('这份报告已被移除。', 'This report has been removed.'),
      );
      await refresh(true);
    } catch (error) {
      el('EditStatus').textContent = failure(error);
    }
  };
  function confirmDelete(item, trigger) {
    el('DeleteName').textContent = item.title;
    el('DeleteStatus').textContent = '';
    el('ConfirmDelete').onclick = async () => {
      try {
        await transact('readwrite', (entries, files) => {
          entries.delete(item.id);
          files.delete(item.id);
        });
        for (const key of progressKeys) {
          try {
            localStorage.removeItem(progressName(item.id, key));
          } catch {}
        }
        await dialogMotion.close(el('Delete'));
        status(() => t('已删除这份报告。', 'Report deleted.'));
        await refresh();
      } catch (error) {
        el('DeleteStatus').textContent = failure(error);
      }
    };
    dialogMotion.show(el('Delete'), trigger);
  }
  el('Keep').onclick = () => dialogMotion.close(el('Delete'));

  async function original(item) {
    try {
      const file = await transact('readonly', (_, files) => files.get(item.id));
      if (!file) {
        status(() => t('找不到这份报告，请重新导入。', 'Report not found. Import it again.'), true);
        await refresh();
      }
      return file;
    } catch (error) {
      status(() => failure(error), true);
    }
  }
  async function download(item) {
    const file = await original(item);
    if (!file) return;
    const link = document.createElement('a');
    link.download = item.title.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_') + '.html';
    link.href = URL.createObjectURL(file);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }
  const progressName = (id, key) => 'annual-replay:' + id + ':' + key;
  const valid = (key, value) =>
    progressKeys.includes(key) &&
    (key === 'bookmark' ? typeof value === 'string' && value.length <= 500 : value === '1');
  function progress(id) {
    const state = {};
    try {
      for (const key of progressKeys) {
        const value = localStorage.getItem(progressName(id, key));
        if (valid(key, value)) state[key] = value;
      }
    } catch {}
    return state;
  }
  function remember(event) {
    if (
      !playing ||
      event.source !== playing.frame.contentWindow ||
      event.data?.kind !== 'annual-progress'
    )
      return;
    const { key, value } = event.data;
    if (!valid(key, value)) return;
    try {
      localStorage.setItem(progressName(playing.id, key), value);
    } catch {
      status(
        () => t('浏览器未能保存回看进度。', 'Your browser could not save your reading position.'),
        true,
      );
    }
  }
  async function play(item, trigger) {
    const token = ++opening;
    const file = await original(item);
    if (token !== opening || !shelf.open || !file || playing) return;
    // Only the viewing copy receives a stricter policy. The stored file stays byte-for-byte intact.
    const policy =
      "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; base-uri 'none'; form-action 'none'";
    const start =
      '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
      policy +
      '">';
    const url = URL.createObjectURL(new Blob([start, file], { type: 'text/html;charset=utf-8' }));
    const frame = document.createElement('iframe');
    frame.id = 'archivePlayer';
    frame.title = item.title;
    frame.setAttribute('sandbox', 'allow-scripts allow-downloads');
    frame.referrerPolicy = 'no-referrer';
    frame.name = 'annual-replay:' + JSON.stringify(progress(item.id));
    frame.src = url + '#lang=' + locale.lang;
    playing = { id: item.id, frame, url };
    window.addEventListener('message', remember);
    el('Playing').textContent = item.title;
    dialogMotion.show(el('Playback'), trigger);
    el('Screen').append(frame);
    document.dispatchEvent(new CustomEvent('archiveplay', { detail: playing }));
  }
  function stop() {
    ++opening;
    if (!playing) return;
    const current = playing;
    playing = null;
    window.removeEventListener('message', remember);
    document.dispatchEvent(new CustomEvent('archivestop', { detail: current }));
    current.frame.remove();
    URL.revokeObjectURL(current.url);
    dialogMotion.close(el('Playback'));
  }
  el('ClosePlayer').onclick = stop;
  el('Playback').oncancel = (event) => {
    event.preventDefault();
    stop();
  };
  function show() {
    if (shelf.open) return;
    status('');
    dialogMotion.show(shelf, document.getElementById('openArchive'));
    shelf.scrollTop = 0;
    return refresh(true);
  }
  function close() {
    stop();
    dialogMotion.close(el('Edit'));
    dialogMotion.close(el('Delete'));
    dialogMotion.close(shelf);
    if (location.hash === '#personal-center')
      history.replaceState(history.state, '', location.href.split('#')[0]);
  }
  shelf.oncancel = (event) => {
    event.preventDefault();
    close();
  };
  el('Back').onclick = close;
  function localize() {
    if (!shelf.open) return;
    render();
    updateStatus();
  }
  return { show, save, close, localize };
})();
