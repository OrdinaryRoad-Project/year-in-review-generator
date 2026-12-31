function communityText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
// Enabled only on the community server's own top-level pages. In particular
// a standalone file, a preview or an archived report cannot call this API.
const communityMode =
  window === window.top && /^https?:$/.test(location.protocol)
    ? document.querySelector('meta[name="yr-account"]')?.content
    : null;
const communityEnabled = ['login', 'signed', 'rehearsal'].includes(communityMode);
function confirmCommunityAction(question, action, trigger = document.activeElement) {
  const dialog = $('#communityConfirm');
  if (dialog.open) return Promise.resolve(false);
  if (!dialog.showModal) return Promise.resolve(window.confirm(question));
  $('#communityQuestion').textContent = question;
  $('#communityCancel').textContent = YRLocale.t('取消', 'Cancel', '取消', 'キャンセル', '취소');
  $('#communityAccept').textContent = action;
  dialog.returnValue = '';
  return new Promise((resolve) => {
    dialog.onclose = () => resolve(dialog.returnValue === 'accept');
    dialog.querySelector('form').onsubmit = (event) => {
      event.preventDefault();
      dialogMotion.close(dialog, event.submitter?.value || 'cancel');
    };
    dialogMotion.show(dialog, trigger);
  });
}
const communityApi = (() => {
  let csrf;
  return async function request(action, body) {
    if (!communityEnabled)
      throw new Error(
        communityText(
          '请在已开启登录的个人中心中打开报告。',
          'Open this report in an account center with sign-in enabled.',
        ),
      );
    const reading = action === 'me' || (action === 'reports' && !body);
    if (!reading && !csrf) throw new Error(communityText('请先登录。', 'Sign in first.'));
    let result, response;
    try {
      const send = typeof window.YRCommunityFetch === 'function' ? window.YRCommunityFetch : fetch;
      response = await send('/api/' + action, {
        mode: 'same-origin',
        redirect: 'error',
        credentials: 'same-origin',
        cache: 'no-store',
        ...(reading
          ? {}
          : {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'X-YR-CSRF': csrf },
              body: JSON.stringify(body),
            }),
      });
      result = await response.json();
    } catch {
      throw new Error(
        communityText(
          '暂时连不上服务器，请稍后再试。',
          'Cannot reach the server. Try again later.',
        ),
      );
    }
    if (action === 'me') csrf = result.csrf;
    if (!response.ok)
      throw new Error(
        result.error || communityText('请求失败，请重试。', 'Request failed. Please try again.'),
      );
    return result;
  };
})();

// Exported reports do not make network requests. On the hosted page only a
// deliberate upload can associate the local summary with an account.
const cloudReport = (() => {
  const requested = communityEnabled && new URLSearchParams(location.search).get('profile');
  let current,
    original,
    data = DATA,
    busy = false;
  const modal = $('#cloudUpload');
  const note = (text) => ($('#cloudMessage').textContent = text);
  if (requested) document.documentElement.classList.add('profileOnly', 'profilePending');
  function selectLocal() {
    const match = $('#notes')?.textContent.match(/UTC([+-])(\d\d):(\d\d)/);
    return window.reportMerge.select(
      DATA,
      DATA.offsetMinutes ??
        (match
          ? (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]))
          : undefined),
    );
  }
  function label(p) {
    return (
      p.year +
      communityText(' 年 · ', ' · ') +
      p.agents.map((a) => window.reportMerge.tools[a.tool]).join(' + ') +
      ' · ' +
      p.days +
      communityText(' 天 · ', ' days · ') +
      fmt(p.total) +
      communityText(' 条消息', ' messages')
    );
  }
  function use(row) {
    data = row ? window.reportMerge.view(row.profile) : DATA;
    current = row;
    renderHighlights(data);
    const calendar = $('.pulsePage');
    if (calendar) {
      calendar.hidden = !data.yearDays?.length;
      if (!calendar.hidden) renderCalendar(data);
      else {
        // A hosted summary can omit daily activity. Remove the underlying demo calendar too.
        for (const id of ['pulseGrid', 'weekHits', 'weekRead', 'weekPeak', 'pulseCount', 'pulseMark'])
          $('#' + id)?.replaceChildren();
        $('#pulseYear').textContent = data.year;
      }
    }
    $('#crewYear').textContent = communityText('船票　/　', 'Ticket / ') + data.year;
    $('.backHead b').textContent = data.year;
    $('#worldYear').textContent = data.year + communityText('　/　年度榜单', ' / Yearly rankings');
    if (requested) {
      document.title =
        data.year +
        ' · ' +
        label(row.profile).split(' · ')[1] +
        communityText(' · 年度特写', ' · Highlights');
      $('#highlights .returnScene').textContent = communityText('个人中心', 'My account');
    }
    updateLink(true);
    window.dispatchEvent(new Event('yr-report'));
  }
  function updateLink(signed) {
    const link = $('#bAccount');
    link.hidden = false;
    link.href = signed
      ? current ? '/year-in-review/reports' : '/year-in-review/reports#upload-report'
      : '/auth/login?next=upload-report';
    link.textContent = signed
      ? current
        ? communityText('我的报告', 'My reports')
        : communityText('上传摘要', 'Upload summary')
      : communityMode === 'rehearsal'
        ? communityText('模拟登录 ↗', 'Demo sign-in ↗')
        : communityText('登录回看 ↗', 'Sign in ↗');
    link.onclick = signed && current
      ? (e) => {
          e.preventDefault();
          open(e);
        }
      : null;
    link.title = signed && current
      ? communityText('查看和合并统计摘要', 'View and merge summaries')
      : communityText('选择年报和要保存的统计', 'Choose a report and the stats to save');
    // Keep uploading separate from entering the lounge or browsing rankings.
    for (const upload of [$('#crewReports'), $('#worldReports')]) {
      upload.hidden = signed;
      if (signed) continue;
      upload.href = '/auth/login?next=upload-report';
      upload.target = '_blank';
      upload.rel = 'noopener noreferrer';
      upload.textContent = communityText('登录并上传年报统计 ↗', 'Sign in to upload stats ↗');
    }
  }
  const reports = async () => (await communityApi('reports')).reports;
  async function sync(account) {
    if (!communityEnabled) return;
    const has = (row) => row && account.reports?.some((r) => r.id === row.id);
    if (!account.csrf || !has(current)) {
      if (requested && current) {
        location.replace('/year-in-review/reports');
        return;
      }
      if (current) {
        current = original = undefined;
        use(null);
      }
      if (account.csrf && !requested && account.reports?.some((r) => r.year === DATA.year)) {
        const local = JSON.stringify(selectLocal());
        const rows = await reports();
        original = current = rows.find((r) => JSON.stringify(r.profile) === local);
      }
    }
    updateLink(!!account.csrf);
  }
  async function open(event) {
    if (busy) return;
    if (!current) {
      location.assign('/year-in-review/reports#upload-report');
      return;
    }
    if (!modal.open) dialogMotion.show(modal, event?.currentTarget ?? document.activeElement);
    $('#cloudMerge').disabled = true;
    $('#cloudChoices').hidden = $('#cloudOriginal').hidden = true;
    $('#cloudLabel').textContent = '';
    note('');
    try {
      $('#cloudLabel').textContent = label(current.profile);
      const source = current;
      const rows = await reports();
      if (source !== current || !modal.open) return;
      $('#cloudOriginal').hidden =
        !original || current.id === original.id || !rows.some((r) => r.id === original.id);
      const choices = $('#cloudRows');
      choices.replaceChildren();
      for (const row of rows) {
        if (row.id === source.id) continue;
        try {
          window.reportMerge.combine([source.profile, row.profile]);
        } catch {
          continue;
        }
        const line = document.createElement('label');
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.value = row.id;
        line.append(box, label(row.profile));
        choices.append(line);
      }
      $('#cloudChoices').hidden = !choices.childElementCount;
      if (!choices.childElementCount)
        note(
          communityText(
            '这份摘要已保存。可在个人中心上传其他工具的年报。',
            'Summary saved. Upload other tools’ reports in your account.',
          ),
        );
      const chosen = () => [
        source,
        ...rows.filter((r) =>
          Array.from(choices.querySelectorAll(':checked')).some((b) => b.value === r.id),
        ),
      ];
      choices.onchange = () => {
        const selected = chosen();
        note('');
        $('#cloudMerge').disabled = true;
        if (selected.length < 2) return;
        try {
          note(
            communityText('合并预览　', 'Merge preview · ') +
              label(window.reportMerge.combine(selected.map((r) => r.profile))),
          );
          $('#cloudMerge').disabled = false;
        } catch (e) {
          note(e.message);
        }
      };
      $('#cloudMerge').onclick = () => saveMerge(chosen().map((r) => r.id));
    } catch (e) {
      note(e.message);
    }
  }
  async function saveMerge(ids) {
    if (busy) return;
    busy = true;
    modal.setAttribute('aria-busy', 'true');
    const actionButton = $('#cloudMerge');
    actionButton.disabled = true;
    try {
      const row = await communityApi('merge', { ids, consent: true });
      use(row);
      dialogMotion.close(modal);
    } catch (e) {
      note(e.message);
      actionButton.disabled = false;
    } finally {
      busy = false;
      modal.removeAttribute('aria-busy');
    }
  }
  $('#cloudClose').onclick = () => dialogMotion.close(modal);
  $('#cloudOriginal').onclick = () => {
    use(original);
    dialogMotion.close(modal);
  };
  async function boot() {
    try {
      const acct = await communityApi('me');
      if (!acct.csrf) throw new Error();
      const row = (await reports()).find((r) => r.id === requested);
      if (!row) throw new Error();
      original = row;
      use(row);
      return true;
    } catch {
      location.replace('/year-in-review/reports');
      return false;
    }
  }
  let accountChannel;
  if (communityEnabled) {
    const check = () =>
      communityApi('me')
        .then(sync)
        .catch(() => {});
    if (!requested && communityMode === 'signed') check();
    window.addEventListener('focus', () => {
      if (insetState?.sheet.id === 'highlights' || requested) check();
    });
    if ('BroadcastChannel' in window) {
      accountChannel = new BroadcastChannel('yr-account');
      accountChannel.onmessage = event => {
        if (requested && event.data !== 'profile') location.reload();
        else {
          window.dispatchEvent(new Event('yr-account-changed'));
          if (insetState?.sheet.id === 'highlights') check();
        }
      };
    }
  }
  return {
    get id() {
      return current?.id;
    },
    get data() {
      return data;
    },
    get stats() {
      return current?.profile || (communityEnabled ? {} : data);
    },
    portal: !!requested,
    notifyProfile() {
      accountChannel?.postMessage('profile');
    },
    sync,
    open,
    boot,
  };
})();
