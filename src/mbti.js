function mbtiText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
// The four preference pairs use the standard MBTI order. A reading is editorial:
// never turn message times, token counts or the number of tools into a personality.
const preferencePairs = [
  {
    label: mbtiText('能量方向', 'Energy'),
    letters: 'EI',
    names: [mbtiText('外向', 'Extraversion'), mbtiText('内向', 'Introversion')],
    question: mbtiText(
      '你更常从与人互动中获得能量，还是在独处和思考中恢复精力？',
      'Do you recharge by spending time with people or by reflecting alone?',
    ),
  },
  {
    label: mbtiText('获取信息', 'Information'),
    letters: 'SN',
    names: [mbtiText('感觉', 'Sensing'), mbtiText('直觉', 'Intuition')],
    question: mbtiText(
      '面对新信息，你先注意眼前的事实与细节，还是背后的联系和可能性？',
      'Do you notice facts and details first, or connections and possibilities?',
    ),
  },
  {
    label: mbtiText('做出决定', 'Decisions'),
    letters: 'TF',
    names: [mbtiText('思考', 'Thinking'), mbtiText('情感', 'Feeling')],
    question: mbtiText(
      '做决定时，你更先考虑逻辑是否一致，还是个人价值和对他人的影响？',
      'Do you first consider consistency or the impact on people and your values?',
    ),
  },
  {
    label: mbtiText('生活方式', 'Lifestyle'),
    letters: 'JP',
    names: [mbtiText('判断', 'Judging'), mbtiText('知觉', 'Perceiving')],
    question: mbtiText(
      '安排生活时，你更喜欢提前确定计划，还是留出随时调整的余地？',
      'Do you prefer planning ahead or keeping your options open?',
    ),
  },
];
const mbtiTypes = preferencePairs.reduce(
  (types, pair) => types.flatMap((type) => Array.from(pair.letters, (letter) => type + letter)),
  [''],
);
function mbtiLabels(code) {
  if (!mbtiTypes.includes(code)) return [];
  return preferencePairs.map(({ label, letters, names }, i) => [
    label,
    names[letters.indexOf(code[i])],
  ]);
}
// This choice belongs only to this viewing session. It never enters DATA or
// the report's evidence. Scrolling past this stop does not pick a role.
function manualRolePicker(onChange) {
  const t = YRLocale.t;
  const choices = [
    ['CEO', t('战略统筹', 'Strategy', '策略統籌', '戦略立案', '전략 기획')],
    ['CPO', t('产品策划', 'Product', '產品企劃', '製品企画', '제품 기획')],
    ['CTO', t('技术架构', 'Engineering', '技術架構', '技術設計', '기술 설계')],
    ['Design', t('视觉设计', 'Designer', '視覺設計', 'デザイン', '디자인')],
    ['Research', t('研究员', 'Analyst', '研究員', 'リサーチ', '연구')],
    ['QA', t('质量把关', 'Testing', '品質把關', '品質管理', '품질 관리')],
    ['Writer', t('撰稿人', 'Author', '撰稿人', '執筆', '글쓰기')],
    ['Community', t('社区联络', 'Host', '社群聯絡', '交流企画', '커뮤니티')],
  ];
  const editor = document.createElement('div');
  editor.id = 'roleEditor';
  editor.className = 'typeTools';
  const menu = document.createElement('select');
  menu.id = 'roleSelect';
  menu.autocomplete = 'off';
  const prompt = t('选择岗位', 'Choose a role', '選擇角色', '役割を選ぶ', '역할 선택');
  menu.setAttribute('aria-label', prompt);
  menu.add(new Option(prompt, ''));
  for (const [label, name] of choices) menu.add(new Option(name + ' · ' + label, label));
  const clear = document.createElement('button');
  clear.id = 'clearRole';
  clear.type = 'button';
  clear.textContent = t('清空', 'Clear', '清除', 'クリア', '지우기');
  clear.disabled = true;
  editor.append(menu, clear);
  $('#typeEditor').before(editor);
  const picker = { editor, role: undefined };
  function change() {
    const entry = choices.find(([label]) => label === menu.value);
    picker.role = entry ? { label: entry[0], name: entry[1] } : undefined;
    clear.disabled = !entry;
    onChange();
  }
  menu.onchange = change;
  clear.onclick = () => {
    menu.value = '';
    change();
    menu.focus({ preventScroll: true });
  };
  return picker;
}
function createPreferenceDial(style, reading, roles, onChange, seekReading) {
  const { axes } = style;
  const t = YRLocale.t;
  const roleStops = roles.length || 1;
  const starts = { roles: 0, type: roleStops, facts: roleStops + 4 };
  let roleIndex = 0,
    mode = 'roles';
  const manual = roles.length
    ? null
    : manualRolePicker(() => {
        render();
        onChange();
      });
  const rolesBox = $('#roleChoices'),
    roleTab = $('#showRoles'),
    typeTab = $('#showType');
  roleTab.textContent = t('岗位侧写', 'Role', '職務側寫', '役割タイプ', '역할 유형');
  $('#showFacts').textContent = t(
    '协作风格',
    'Work style',
    '協作風格',
    '協働スタイル',
    '협업 스타일',
  );
  const dial = $('#starDial'),
    facts = $('#bearings'),
    pairs = $('#typePairs'),
    menu = $('#typeSelect');
  const clear = $('#clearType'),
    restore = $('#restoreType'),
    toggle = $('#showFacts');
  const supplied = mbtiTypes.includes(reading?.type) ? reading.type : '';
  const pick = Array(4).fill('');
  let inferred = Boolean(supplied),
    index = 0;
  const setLetters = (code) =>
    pick.forEach((_, i) => {
      pick[i] = code[i] || '';
    });
  setLetters(supplied);
  const code = () => (pick.every(Boolean) ? pick.join('') : '');
  dial.innerHTML = astrolabe() + '<span></span>';
  const hand = createDialTurn(dial, roleStops);
  const viewAt = (i) => (i < starts.type ? 'roles' : i < starts.facts ? 'type' : 'facts');
  const tabs = [
    [roleTab, 'roles'],
    [typeTab, 'type'],
    [toggle, 'facts'],
  ];
  function follow(phase, tap = false) {
    const i = Math.round(phase);
    const next = viewAt(i);
    hand(phase, tap);
    if (next === mode && index === i - starts[next]) return;
    const previous = mode;
    mode = next;
    index = i - starts[next];
    render();
    if (previous !== next && !quiet && !$('#bearing').inert) {
      const direction = Math.sign(starts[next] - starts[previous]);
      for (const el of [$('#traitName'), $('#dialOptions'), $('.dialRead')]) {
        el.getAnimations()
          .find((a) => a.id === 'reading')
          ?.cancel();
        el.animate([{ translate: direction * 12 + 'px 0' }, { translate: '0 0' }], {
          id: 'reading',
          duration: 260,
          easing: 'cubic-bezier(.18,.72,.22,1)',
        });
      }
    }
  }
  function render() {
    const showingFacts = mode === 'facts',
      showingRoles = mode === 'roles';
    const value = code();
    const complete = Boolean(value);
    const selected = preferencePairs[index];
    facts.hidden = !showingFacts;
    pairs.hidden = mode !== 'type';
    rolesBox.hidden = !showingRoles || !!manual;
    if (manual) manual.editor.hidden = !showingRoles;
    $('#typeEditor').hidden = mode !== 'type';
    clear.disabled = !pick.some(Boolean);
    restore.hidden = !supplied || inferred;
    for (const [el, target] of tabs) {
      el.setAttribute('aria-pressed', String(mode === target));
    }
    menu.value = value;
    const origin = $('#typeOrigin'),
      heading = $('#traitName'),
      badge = dial.querySelector('span');
    const proof = $('#traitProof');
    const cue = $('#roleCue');
    wireStoryCue(cue, showingRoles ? roles[index]?.cue : null, mbtiText('回罗盘', 'Compass'));
    if (showingRoles && manual) {
      const role = manual.role;
      origin.textContent = t(
        '自选岗位 · 仅本次查看',
        'Your role · This session',
        '自選角色 · 僅限本次',
        '自分で選択 · 今回のみ',
        '직접 선택 · 이번에만',
      );
      heading.textContent = role
        ? (complete ? value + ' · ' : '') + role.name
        : t('我的协作岗位', 'My role', '我的協作角色', '私の役割', '나의 역할');
      badge.textContent = role?.label ?? t('自选', 'Choose', '自選', '選択', '선택');
      proof.textContent = role
        ? t(
            '可在定制藏品卡时勾选这个岗位。',
            'You can add this role to your keepsake card.',
            '可在自訂藏品卡時勾選這個角色。',
            '記念カードにこの役割を入れられます。',
            '기념 카드에 이 역할을 넣을 수 있어요.',
          )
        : t(
            '年报没有附带岗位。你可以自己选，也可以跳过。',
            'No role supplied. Choose one or skip this step.',
            '年報未附角色。可以自行選擇或略過。',
            '役割は未設定です。選ばずに進むこともできます。',
            '역할이 비어 있어요. 선택하거나 건너뛰세요.',
          );
    } else if (showingRoles) {
      const role = roles[index];
      origin.textContent = complete
        ? inferred
          ? mbtiText('年度角色 · MBTI 推测', 'Role · Inferred MBTI')
          : mbtiText('年度角色 · 自选 MBTI', 'Role · Your MBTI')
        : mbtiText('年度角色 · 工作方式', 'Role · Work style');
      heading.textContent = (complete ? value + mbtiText(' 型', ' · ') : '') + role.name;
      badge.textContent = role.label;
      press('#roleChoices', index);
      proof.textContent = role.reason;
    } else if (showingFacts) {
      origin.textContent = mbtiText('协作风格 · 年度数据', 'Work style · Year in review');
      heading.textContent = style.title;
      badge.textContent = style.code || String(DATA.year);
      press('#bearings', index);
      proof.textContent = axes[index].detail;
    } else {
      origin.textContent = inferred
        ? mbtiText('MBTI 推测 · 非官方测评', 'Inferred MBTI · Unofficial')
        : complete
          ? mbtiText('MBTI · 自选偏好', 'MBTI · Your choice')
          : mbtiText('MBTI · 自选四组偏好', 'MBTI · Choose four preferences');
      heading.textContent = value || mbtiText('我的 MBTI', 'My MBTI');
      badge.textContent = selected.label;
      for (const [i, group] of Array.from(pairs.children).entries()) {
        group.classList.toggle('pointed', i === index);
        for (const button of group.children)
          button.setAttribute('aria-pressed', String(button.dataset.letter === pick[i]));
      }
      proof.textContent = inferred ? reading.reasons[index] : selected.question;
    }
    heading.classList.toggle('longTitle', heading.textContent.length > 8);
    heading.classList.toggle('extraLong', heading.textContent.length > 11);
  }
  for (const type of mbtiTypes) menu.add(new Option(type, type));
  preferencePairs.forEach(({ letters, names, label }, i) => {
    const group = document.createElement('div');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', label);
    pairs.append(group);
    Array.from(letters).forEach((letter, j) => {
      const key = document.createElement('button');
      key.type = 'button';
      key.dataset.letter = letter;
      key.innerHTML = '<b>' + letter + '</b>' + names[j];
      key.setAttribute('aria-label', label + ' · ' + letter + ' ' + names[j]);
      key.onclick = () => {
        seekReading(starts.type + i);
        if (pick[i] === letter) return;
        pick[i] = letter;
        inferred = false;
        render();
        onChange();
      };
      group.append(key);
    });
  });
  axes.forEach((entry, i) =>
    btn(
      '#bearings',
      entry.label + ' · ' + entry.value,
      () => seekReading(starts.facts + i),
      '<b>' +
        (style.code[i] || num(i + 1)) +
        '</b><span><small>' +
        esc(entry.label) +
        '</small>' +
        esc(entry.value) +
        '</span>',
    ),
  );
  const changeType = (type, fromReport = false) => {
    setLetters(type);
    inferred = fromReport;
    render();
    onChange();
  };
  menu.onchange = () => changeType(menu.value);
  clear.onclick = () => changeType('');
  restore.onclick = () => changeType(supplied, true);
  const pickRole = (i) => {
    roleIndex = i;
    seekReading(i);
    onChange();
  };
  roles.forEach((role, i) =>
    btn(
      '#roleChoices',
      role.name,
      () => pickRole(i),
      '<b>' + esc(role.label) + '</b><span>' + esc(role.name) + '</span>',
    ),
  );
  for (const [button, next] of tabs) {
    button.onclick = () => {
      if (mode !== next) seekReading(next === 'roles' ? roleIndex : starts[next]);
    };
  }
  dial.onclick = () => {
    if (mode === 'roles' && manual) return seekReading(starts.type);
    if (mode === 'roles') return pickRole((index + 1) % roles.length);
    seekReading(starts[mode] + ((index + 1) % 4));
  };
  hand(0, false);
  render();
  return {
    follow,
    starts,
    get mode() {
      return mode;
    },
    get home() {
      return roleIndex;
    },
    get code() {
      return code();
    },
    get inferred() {
      return inferred;
    },
    get role() {
      return manual ? manual.role : roles[roleIndex];
    },
  };
}
