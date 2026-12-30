function crewText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
// Only a community-hosted report can request a ticket. Examples, names,
// comparisons and the group photo stay in this tab.
(function mountCrew() {
  let model = createCrewModel(DATA);
  let { me, examples } = model;
  const field = (key) => document.getElementById('crew' + key);
  const say = (key, text) => {
    field(key).textContent = text;
  };
  const status = (text) => say('Status', text);
  const t = YRLocale.t;
  const traits = {
    role: t('岗位侧写', 'Role', '職務側寫', '役割タイプ', '역할 유형'),
    mbti: 'MBTI',
    style: t('协作风格', 'Collaboration style', '協作風格', '協働スタイル', '협업 스타일'),
  };
  const el = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const percent = (n) => (n == null ? crewText('暂无数据', 'No data') : n + '%');
  const axes = {
    hours: crewText('时段', 'Time'),
    week: crewText('星期', 'Day'),
    season: crewText('季度', 'Quarter'),
  };
  let selected = 0,
    peers = [],
    demo = false,
    key = 'days',
    pair = false;
  const shortCode = /^(?=.*[A-Z])(?=.*[2-9])[A-HJKMNP-Z2-9]{6}$/;
  function resetTraitConsent() {
    field('OfferCheck').checked = field('CompareCheck').checked = false;
  }
  // Consent belongs to one attempt, including failed requests and local validation.
  function takeConsent(key) {
    const check = field(key + 'Check');
    const include = check.checked && !field(key).hidden;
    check.checked = false;
    return include;
  }
  let lastInput = '';
  field('Input').oninput = () => {
    const code = field('Input').value.trim().toUpperCase();
    if (shortCode.test(lastInput) && code !== lastInput) field('CompareCheck').checked = false;
    lastInput = code;
  };
  new MutationObserver(() => {
    if ($('#crew').hidden) resetTraitConsent();
  }).observe($('#crew'), { attributes: true, attributeFilter: ['hidden'] });
  let expiresTimer,
    busy = false;
  $('#openCrew').onclick = () => {
    openInset('crew', insetState.button);
    if (communityEnabled) refreshAccount();
  };
  const everyone = () => [{ name: crewText('我', 'Me'), data: me }, ...peers];
  function preview() {
    const series = Object.keys(axes).map(
      (k) =>
        axes[k] +
        crewText('占比 ', ' share ') +
        (me[k]?.join(' / ') || crewText('缺失', 'Missing')),
    );
    say(
      'Preview',
      [
        crewText('活跃 ', 'Active for ') +
          (me.days ?? '—') +
          crewText(' 天，最长连续 ', ' days, longest streak ') +
          (me.streak ?? '—') +
          crewText(' 天', ' days'),
        ...series,
      ].join(crewText('。', '.')),
    );
  }
  function displayTicket(ticket) {
    clearTimeout(expiresTimer);
    const active =
      ticket &&
      typeof ticket.code === 'string' &&
      shortCode.test(ticket.code) &&
      ticket.expires > Date.now();
    const same = active && ticket.profile?.id === cloudReport.id;
    field('Issued').hidden = !active;
    field('Code').parentElement.hidden = !same;
    field('Code').value = same ? ticket.code : '';
    field('Generate').hidden = !!same;
    const available = cloudReport.id && cloudReport.data?.traits;
    field('Offer').hidden = !available || same;
    field('Compare').hidden = !available;
    if (available) {
      const labels = Object.keys(traits)
        .filter((k) => available[k])
        .map((k) => traits[k])
        .join(' · ');
      say(
        'OfferText',
        t(
          '允许持码好友比较以下项目，只显示相同项数和岗位是否相同。',
          'Let friends with this code compare the following. They see only counts and whether our roles match.',
          '允許持碼好友比較以下項目，只顯示相同項數和職務是否相同。',
          'コードを持つ友達に一致した項目の数と役割が同じかどうかを表示します。',
          '코드가 있는 친구에게 일치한 항목 수와 역할이 같은지만 표시해요.',
        ) +
          ' ' +
          labels,
      );
      say(
        'CompareText',
        t(
          '这次加入时，也比较双方都选了的项目。',
          'Compare shared traits when I join this friend.',
          '這次加入時，也比較雙方都選了的項目。',
          '今回、お互いに選んだ項目も比べます。',
          '이번에 서로 선택한 항목도 비교해요.',
        ) +
          ' ' +
          labels,
      );
    }
    if (!active) return;
    const until = new Date(ticket.expires).toLocaleString(globalThis.YRLocale?.lang || 'zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    say(
      'Expiry',
      same
        ? until +
            crewText(' 到期', ' expiry') +
            (ticket.traits
              ? t(
                  ' · 可比侧写',
                  ' · Traits on',
                  ' · 可比側寫',
                  ' · タイプ比較あり',
                  ' · 유형 비교 켜짐',
                )
              : '')
        : crewText(
            '生成新码后，上份年报的码将失效。',
            'A new code will invalidate your previous report’s code.',
          ),
    );
    expiresTimer = setTimeout(() => {
      displayTicket(null);
      status(crewText('好友码已到期，可以重新生成。', 'Code expired. Generate a new one.'));
    }, ticket.expires - Date.now());
  }
  async function refreshAccount() {
    if (!communityEnabled || busy) return;
    busy = true;
    field('Local').hidden = true;
    const login = field('Login');
    const signed = field('Signed');
    if (login.hidden && signed.hidden) status(crewText('正在确认登录状态…', 'Checking sign-in…'));
    try {
      const account = await communityApi('me');
      const { csrf, ticket } = account;
      await cloudReport.sync(account);
      field('Upload').hidden = !csrf || !!cloudReport.id;
      if (login.hidden !== !!csrf || signed.hidden !== !csrf) status('');
      login.hidden = !!csrf;
      const incomplete = cloudReport.id && (!me.week || !me.hours);
      signed.hidden = !csrf || !cloudReport.id || incomplete;
      displayTicket(!signed.hidden && ticket);
      if (incomplete)
        status(
          crewText(
            '好友匹配需要逐日和分时统计。请在「我的年报」选择含这两项的报告。',
            'Friend matching needs daily and hourly stats. Choose a report with both in My reports.',
          ),
        );
    } catch (e) {
      login.hidden = false;
      signed.hidden = true;
      field('Upload').hidden = true;
      displayTicket(null);
      status(e.message);
    } finally {
      busy = false;
    }
  }
  if (communityEnabled) {
    if (communityMode === 'rehearsal') say('Online', crewText('模拟登录 ↗', 'Demo sign-in ↗'));
    for (const event of ['focus', 'yr-account-changed'])
      window.addEventListener(event, () => {
        if (!$('#crew').hidden) refreshAccount();
      });
  }
  async function request(action) {
    if (!communityEnabled || field('Signed').hidden || busy) return;
    busy = true;
    const controls = ['Generate', 'Revoke', 'Input', 'Name', 'Add', 'OfferCheck', 'CompareCheck'];
    for (const id of controls) field(id).disabled = true;
    status('');
    try {
      await action();
    } catch (e) {
      status(e.message);
      if (/登录|sign in/i.test(e.message)) {
        field('Login').hidden = false;
        field('Signed').hidden = true;
        displayTicket(null);
      }
    } finally {
      busy = false;
      for (const id of controls) field(id).disabled = false;
    }
  }
  field('Generate').onclick = () =>
    request(async () => {
      const include = takeConsent('Offer');
      const ticket = await communityApi('ticket', {
        year: me.year,
        reportId: cloudReport.id,
        consent: true,
        ...(include && { compareTraits: true }),
      });
      displayTicket({ ...ticket, traits: include, profile: { id: cloudReport.id } });
      if (!field('Code').value)
        return status(
          crewText('好友码暂不可用，请重新生成。', 'Code unavailable. Generate a new one.'),
        );
      status(crewText('好友码已生成，有效期 24 小时。', 'Code ready. Valid for 24 hours.'));
    });
  field('Revoke').onclick = () =>
    request(async () => {
      const question = YRLocale.t(
        '撤销好友码？此码将失效，好友已收到的统计会保留。房间分享和侧写比较需在房间内另行撤回。',
        'Revoke this code? Friends keep the stats they received. To stop sharing stats and comparing traits in a room, withdraw there separately.',
        '撤銷好友碼？此碼將失效，好友已收到的統計會保留。房間分享和側寫比較需在房間內另行撤回。',
        'フレンドコードを無効にしますか？友達が取得した統計は残ります。ルームでの統計共有とタイプ比較は、ルーム内で別途取り消してください。',
        '친구 코드를 취소할까요? 친구가 이미 받은 통계는 유지됩니다. 방에서 통계 공유와 유형 비교를 중단하려면 해당 방에서 별도로 철회하세요.',
      );
      if (
        !(await confirmCommunityAction(
          question,
          t('撤销', 'Revoke', '撤銷', '無効にする', '코드 취소'),
          field('Revoke'),
        ))
      )
        return;
      if (field('Issued').hidden) return;
      await communityApi('revoke', {});
      displayTicket(null);
      status(
        crewText(
          '好友码已撤销。已加入的好友仍可看到之前取得的统计。',
          'Code revoked. Friends who joined can still see stats they received.',
        ),
      );
    });
  field('Copy').onclick = async () => {
    const input = field('Code');
    if (!input.value) return;
    input.select();
    try {
      await navigator.clipboard.writeText(input.value);
      status(
        crewText(
          '好友码已复制。把它单独发给朋友就好。',
          'Copied. Send only this code to your friend.',
        ),
      );
    } catch {
      status(
        crewText(
          '已选中好友码，请长按或按 Ctrl / ⌘ + C 复制。',
          'Code selected. Press and hold or use Ctrl / ⌘ + C to copy.',
        ),
      );
    }
  };
  function paintPhoto() {
    if (!peers.length) return;
    const group = pair ? [everyone()[0], peers[selected]] : everyone();
    const { score } = model.group(group.map((p) => p.data));
    const preset = globalThis.YRSiteLanguage?.exampleLabel ?? ((value) => value);
    // The example badge already identifies the fictional crew. Keep the nameplates short.
    const people = group.map((p, i) => {
      if (i === 0) return preset(p.name);
      return demo ? preset(p.name).split(' · ').at(-1) : p.name;
    });
    const caption =
      field('Wish').value.trim() ||
      preset(crewText('下一年，也要一起看流星。', 'Same stars, same time next year.'));
    drawCrewCard(field('Canvas'), { year: me.year, people, score, caption, demo });
    field('PhotoMode').hidden = peers.length < 2;
    say('PhotoMode', pair ? crewText('改为全员', 'Show all') : crewText('改为双人', 'Just us'));
  }
  field('Wish').oninput = paintPhoto;
  field('PhotoMode').onclick = () => {
    pair = !pair;
    paintPhoto();
  };
  field('Download').onclick = () => {
    const a = document.createElement('a');
    a.href = field('Canvas').toDataURL('image/png');
    a.download =
      me.year + crewText('-航行合照', '-crew') + (demo ? crewText('-示例', '-demo') : '') + '.png';
    a.click();
  };
  function ranks() {
    const group = everyone(),
      list = field('Ranks');
    list.replaceChildren();
    for (const b of field('Metric').children)
      b.setAttribute('aria-pressed', String(b.dataset.key === key));
    const rows = model.rank(
      group.map((p) => p.data),
      key,
    );
    for (const { index, rank, value } of rows) {
      const row = el('div', '');
      row.dataset.rank = rank ?? '';
      row.append(
        el('b', rank ?? '—'),
        el('span', group[index].name),
        el(
          'strong',
          value == null
            ? crewText('缺失', 'Missing')
            : value + (key === 'night' ? '%' : crewText(' 天', ' days')),
        ),
      );
      row.style.setProperty('--width', (value / (rows[0].value || 1)) * 100 + '%');
      list.append(row);
    }
  }
  for (const b of field('Metric').children)
    b.onclick = () => {
      key = b.dataset.key;
      ranks();
    };
  function describe(a, b) {
    for (const [k, labels] of [
      [
        'hours',
        [
          crewText('凌晨', 'Overnight'),
          crewText('上午', 'Morning'),
          crewText('下午', 'Afternoon'),
          crewText('晚间', 'Evening'),
        ],
      ],
      [
        'week',
        globalThis.YRLocale?.en
          ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
          : Array.from('一二三四五六日', (c) => '周' + c),
      ],
      [
        'season',
        [
          crewText('第一季度', 'Q1'),
          crewText('第二季度', 'Q2'),
          crewText('第三季度', 'Q3'),
          crewText('第四季度', 'Q4'),
        ],
      ],
    ]) {
      if (!a[k] || !b[k]) continue;
      const largest = (v) => v.indexOf(Math.max(...v));
      const overlap = a[k].map((x, i) => Math.min(x, b[k][i]));
      const gap = a[k].map((x, i) => Math.abs(x - b[k][i]));
      const peak = largest(overlap),
        apart = largest(gap);
      const common = overlap[peak]
        ? crewText('交集最多在', 'Most overlap in ') + labels[peak] + crewText('。', '.')
        : crewText('这一项里，你们刚好错开了。', 'No overlap here.');
      return (
        common +
        (globalThis.YRLocale?.en ? ' ' : '') +
        (gap[apart]
          ? labels[apart] +
            crewText('的差距最大，你占 ', ' has the largest gap. You had ') +
            a[k][apart] +
            crewText('%，对方占 ', '% and they had ') +
            b[k][apart] +
            crewText('%。', '%.')
          : crewText('这一项的分布一致。', 'Same distribution here.'))
      );
    }
    return crewText(
      '没有共同记录的维度，仍然可以一起留影。',
      'No shared dimensions. You can still save a photo.',
    );
  }
  function renderTraits(comparisons) {
    const card = field('Traits');
    card.replaceChildren();
    card.hidden = !comparisons;
    if (!comparisons) return;
    for (const [key, label] of Object.entries(traits)) {
      if (!Object.hasOwn(comparisons, key)) continue;
      const value = comparisons[key];
      const result =
        key === 'role'
          ? value
            ? t('相同', 'Same', '相同', '一致', '같음')
            : t('不同', 'Different', '不同', '異なる', '다름')
          : value +
            t(' / 4 项相同', ' of 4 in common', ' / 4 項相同', ' / 4 項目が一致', ' / 4개 일치');
      const row = el('div', '');
      row.append(el('span', label), el('b', result));
      card.append(row);
    }
  }
  function show() {
    renderTraits(peers[selected]?.comparisons);
    field('Empty').hidden = !!peers.length;
    for (const id of ['Result', 'Board', 'Photo']) field(id).hidden = !peers.length;
    field('Example').hidden = !!peers.length;
    field('Peers').replaceChildren();
    field('Ranks').replaceChildren();
    if (!peers.length) {
      demo = pair = false;
      field('Wish').value = '';
      field('Canvas').width = 1080;
      for (const id of ['Headline', 'Score', 'Story', 'Together', 'Bars']) say(id, '');
      return;
    }
    say(
      'Headline',
      (demo ? crewText('示例 · ', 'Demo · ') : '') +
        (peers.length + 1) +
        crewText(' 人同行', ' aboard'),
    );
    peers.forEach((p, i) => {
      const btn = el('button', p.name);
      btn.setAttribute('aria-pressed', String(i === selected));
      btn.onclick = () => {
        selected = i;
        show();
        field('Peers').children[i].focus({ preventScroll: true });
      };
      field('Peers').append(btn);
    });
    const other = peers[selected].data,
      match = model.match(me, other);
    say('Score', percent(match.score));
    field('Bars').replaceChildren();
    for (const [k, label] of Object.entries(axes)) {
      const row = el('div', ''),
        track = el('i', '');
      track.style.setProperty('--width', (match[k] ?? 0) + '%');
      row.append(el('span', label), track, el('b', percent(match[k])));
      field('Bars').append(row);
    }
    say('Story', describe(me, other));
    say(
      'Together',
      peers.length > 1
        ? crewText('全员共同节奏 · ', 'Group match · ') +
            percent(model.group(everyone().map((p) => p.data)).score)
        : '',
    );
    ranks();
    paintPhoto();
  }
  function revealResult() {
    show();
    field('Result').scrollIntoView({ block: 'nearest', behavior: quiet ? 'instant' : 'smooth' });
  }
  field('Example').onclick = () => {
    demo = true;
    peers = examples.map((data, i) => ({
      name:
        crewText('示例 · ', 'Demo · ') +
        crewText(['朝露', '晚星', '晴川'], ['Dew', 'Vega', 'Brooke'])[i],
      data,
    }));
    selected = 0;
    status(
      crewText(
        '三位好友均为虚构。添加真实好友会自动移除示例。',
        'All three friends are fictional. Adding a real friend clears the examples.',
      ),
    );
    revealResult();
  };
  field('Clear').onclick = () => {
    resetTraitConsent();
    peers = [];
    selected = 0;
    show();
    status(crewText('好友已清空。', 'Friends cleared.'));
    field('Body').scrollTop = 0;
  };
  field('Remove').onclick = () => {
    peers.splice(selected, 1);
    selected = 0;
    show();
    status(crewText('已从本页移除。', 'Removed from this page.'));
  };
  field('Add').onclick = () =>
    request(async () => {
      const include = takeConsent('Compare');
      const code = field('Input').value.trim().toUpperCase();
      if (!shortCode.test(code))
        return status(
          crewText(
            '请填写 6 位好友码，含数字和大写字母。',
            'Enter a 6-character friend code with digits and uppercase letters.',
          ),
        );
      if (code === field('Code').value)
        return status(
          crewText(
            '这是你自己的码。请填写朋友的好友码。',
            'That is your own code. Enter a friend’s code.',
          ),
        );
      if (peers.length >= 5)
        return status(
          crewText('船上已有六个人，请先移除一位。', 'Six aboard already. Remove someone first.'),
        );
      const { profile: data, comparisons } = await communityApi('match', {
        year: me.year,
        reportId: cloudReport.id,
        code,
        ...(include && { compareTraits: true }),
      });
      // Check the year, id and percentage ranges before changing the group.
      model.encode(data);
      if (data.id === me.id)
        return status(
          crewText(
            '这是你自己的码。请粘贴朋友的好友码。',
            'That is your own code. Paste a friend’s code.',
          ),
        );
      if (peers.some((p) => p.data.id === data.id))
        return status(crewText('这位朋友已经在船上了。', 'This friend is already aboard.'));
      const existing = demo ? [] : peers;
      let name = field('Name').value.trim();
      if (!name) {
        let count = 1;
        while (existing.some((p) => p.name === crewText('朋友 ', 'Friend ') + count)) count++;
        name = crewText('朋友 ', 'Friend ') + count;
      }
      if (name === crewText('我', 'Me') || existing.some((p) => p.name === name))
        return status(
          crewText('这个备注已经用过了，换一个吧。', 'That name is taken. Choose another.'),
        );
      if (demo) {
        peers = [];
        demo = false;
        pair = false;
        field('Wish').value = '';
      }
      selected = peers.push({ name, data, comparisons }) - 1;
      lastInput = '';
      field('Input').value = field('Name').value = '';
      status(
        include && !comparisons
          ? t(
              '已加入。双方没有共同选择的侧写项目。',
              'Joined. No shared traits selected.',
              '已加入。雙方沒有共同選擇的側寫項目。',
              '参加しました。共通の比較項目はありません。',
              '참여했어요. 함께 선택한 항목이 없어요.',
            )
          : crewText('已加入。匹配结果刷新后清空。', 'Joined. Results reset on refresh.'),
      );
      revealResult();
    });
  field('Input').onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) field('Add').click();
  };
  field('Upload').onclick = cloudReport.open;
  window.addEventListener('yr-report', () => {
    resetTraitConsent();
    status('');
    displayTicket(null);
    model = createCrewModel(cloudReport.data);
    ({ me, examples } = model);
    peers = [];
    demo = pair = false;
    selected = 0;
    show();
    preview();
    if (!$('#crew').hidden) refreshAccount();
  });
  preview();
})();
