function calendarText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
function renderCalendar(DATA) {
  const { year, yearDays } = DATA;
  const days = new Map(yearDays);
  const names = globalThis.YRLocale?.en
    ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    : [...'一二三四五六日'].map((day) => '周' + day);
  const buckets = names.map(() => ({ count: 0, active: 0, cells: [] }));
  const peak = Math.max(...days.values(), 1);
  const box = document.querySelector('#pulseGrid');
  const controls = document.querySelector('#weekHits');
  box.replaceChildren();
  controls.replaceChildren();
  const format = (n) => n.toLocaleString('en-US');
  const write = (id, value) => {
    document.getElementById(id).textContent = value;
  };

  for (let month = 0; month < 12; month++) {
    const item = document.createElement('div');
    const caption = document.createElement('b');
    caption.textContent = globalThis.YRLocale?.en
      ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][
          month + 1 - 1
        ]
      : month + 1 + ' 月';
    const grid = document.createElement('div');
    item.append(caption, grid);
    const first = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
    const size = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    let sum = 0;
    for (let day = 1; day <= size; day++) {
      const index = (first + day - 1) % 7;
      const bucket = buckets[index];
      const date =
        year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      const count = days.get(date) || 0;
      const cell = document.createElement('i');
      if (day === 1) cell.style.gridColumnStart = first + 1;
      if (count) {
        cell.dataset.tone = Math.ceil(4 * Math.sqrt(count / peak));
        bucket.count += count;
        bucket.active++;
        sum += count;
      }
      cell.title =
        date +
        ' · ' +
        names[index] +
        ' · ' +
        (count
          ? format(count) + calendarText(' 条', ' msgs')
          : calendarText('无记录', 'No records'));
      bucket.cells.push(cell);
      grid.append(cell);
    }
    grid.setAttribute('role', 'img');
    grid.setAttribute(
      'aria-label',
      caption.textContent +
        calendarText('，', ', ') +
        (sum
          ? format(sum) + calendarText(' 条消息', ' messages')
          : calendarText('无记录', 'No records')),
    );
    box.append(item);
  }

  const hi = Math.max(...buckets.map((d) => d.count));
  const winners = buckets.flatMap((v, i) => (v.count === hi ? [i] : []));
  const leader = winners[0];
  write(
    'weekPeak',
    winners.length === 7
      ? calendarText('每天一样多。', 'A tie all week.')
      : winners.length === 1
        ? names[leader] + calendarText('消息最多。', ' leads.')
        : names[leader] + calendarText('并列第一。', ' ties for first.'),
  );
  write('pulseYear', year);
  write(
    'pulseCount',
    calendarText('有记录的 ', 'Active on ') + days.size + calendarText(' 天', ' days'),
  );
  const choose = (index) => {
    buckets.forEach((bucket, i) => {
      const on = index === i;
      controls.children[i].setAttribute('aria-pressed', String(on));
      bucket.cells.forEach((cell) => cell.classList.toggle('marked', on));
    });
    const { active, count } = buckets[index];
    write(
      'weekRead',
      active
        ? active +
            calendarText(' 个', ' ') +
            names[index] +
            calendarText('，共 ', ', ') +
            format(count) +
            calendarText(' 条消息。', ' messages.')
        : calendarText('这份记录里没有', 'No messages on ') +
            names[index] +
            calendarText('的消息。', '.'),
    );
    write('pulseMark', names[index]);
  };
  buckets.forEach(({ count, active }, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    const label =
      names[i] +
      calendarText('，', ', ') +
      active +
      calendarText(' 天有记录，', ' active days, ') +
      format(count) +
      calendarText(' 条消息', ' messages');
    button.setAttribute('aria-label', label);
    button.title = label;
    const bar = document.createElement('i');
    bar.style.setProperty('--fill', hi ? count / hi : 0);
    const name = document.createElement('span');
    name.textContent = names[i];
    button.append(bar, name);
    button.onclick = () => choose(i);
    controls.append(button);
  });
  choose(leader);
}
renderCalendar(DATA);
