function crewModelText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
// Offline comparisons only. A random label distinguishes guests in this session;
// the share code is readable, editable and never proves anyone's identity.
export function createCrewModel(data) {
  const { year, yearDays, daily, hr } = data;
  const randomPart = () =>
    Math.floor(Math.random() * 0x1000000)
      .toString(16)
      .padStart(6, '0');
  const profile = (days, streak, hours, week, season) => ({
    year,
    id: randomPart() + randomPart(),
    days,
    streak,
    hours,
    week,
    season,
  });
  const sum = (values) => values.reduce((a, b) => a + b, 0);
  const count = (n) => Number.isSafeInteger(n) && n >= 0;

  // Largest remainders keep each dimension at 100%, even for a three-way tie.
  function percentages(counts) {
    const total = sum(counts);
    if (!total || !count(total)) return null;
    const exact = counts.map((n) => (n / total) * 100);
    const parts = exact.map(Math.floor);
    const order = exact
      .map((n, i) => ({ i, fraction: n - parts[i] }))
      .sort((a, b) => b.fraction - a.fraction);
    for (const { i } of order.slice(0, 100 - sum(parts))) parts[i]++;
    return parts;
  }

  function clock() {
    if (!Array.isArray(hr) || hr.length !== 24 || !Array.from(hr).every(count)) return null;
    return percentages([0, 6, 12, 18].map((h) => sum(hr.slice(h, h + 6))));
  }
  function calendar() {
    if (!Array.isArray(yearDays)) return [null, null];
    const week = Array(7).fill(0);
    const season = Array(4).fill(0);
    for (const entry of yearDays) {
      if (!Array.isArray(entry)) return [null, null];
      const [key, n] = entry;
      // These are already local calendar dates. Never shift them to the viewer's zone.
      const date = new Date(key + 'T00:00:00Z');
      if (date.getUTCFullYear() !== year || date.toISOString().slice(0, 10) !== key || !count(n))
        return [null, null];
      week[(date.getUTCDay() + 6) % 7] += n;
      season[Math.floor(date.getUTCMonth() / 3)] += n;
    }
    return [percentages(week), percentages(season)];
  }

  const me = profile(
    Array.isArray(yearDays) ? yearDays.length : (data.days ?? null),
    Array.isArray(daily) ? daily.length : null,
    clock(),
    ...calendar(),
  );
  const examples = [
    profile(187, 14, [4, 50, 35, 11], [20, 18, 17, 15, 16, 8, 6], [20, 33, 26, 21]),
    profile(93, 6, [8, 10, 24, 58], [9, 10, 11, 8, 12, 27, 23], [12, 11, 32, 45]),
    profile(236, 21, [2, 24, 51, 23], [15, 14, 15, 15, 14, 14, 13], [25, 23, 28, 24]),
  ];

  const maxDays = new Date(Date.UTC(year, 1, 29)).getUTCDate() === 29 ? 366 : 365;
  function check(ok) {
    if (!ok)
      throw new Error(
        crewModelText(
          '好友码格式不正确，请复制完整的单行好友码。',
          'Copy the complete friend code on one line.',
        ),
      );
  }
  function checkYear(n) {
    check(Number.isInteger(n) && n >= 2000 && n <= 2199);
    if (n !== year)
      throw new Error(
        crewModelText(
          '好友码与这份年报的年份不同，请使用同一年的好友码。',
          'This code is for a different year. Use a code from the same year.',
        ),
      );
  }

  // YR1 uses exactly seven allowed fields. Each percentage is one hex byte;
  // "-" distinguishes a missing dimension from a measured value of zero.
  function encode(person = me) {
    check(person && typeof person === 'object');
    const { year: n, id, days, streak, hours, week, season } = person;
    checkYear(n);
    check(typeof id === 'string' && /^[0-9a-f]{12}$/.test(id));
    for (const length of [days, streak])
      check(length === null || (count(length) && length <= maxDays));
    check(days === null || streak === null || streak <= days);
    function pack(values, size) {
      if (values === null) return '-';
      check(Array.isArray(values) && values.length === size);
      const numbers = Array.from(values);
      check(numbers.every(count) && sum(numbers) === 100);
      return numbers.map((x) => x.toString(16).padStart(2, '0')).join('');
    }
    return [
      'YR1',
      n,
      id,
      days ?? '-',
      streak ?? '-',
      pack(hours, 4),
      pack(week, 7),
      pack(season, 4),
    ].join('.');
  }

  function decode(code) {
    check(typeof code === 'string' && code.length <= 62);
    const fields = code.split('.');
    check(fields.length === 8 && fields[0] === 'YR1');
    const [, n, id, days, streak, hours, week, season] = fields;
    const number = (s) => (s === '-' ? null : Number(s));
    const unpack = (s) =>
      s === '-' ? null : (s.match(/../g) ?? []).map((pair) => parseInt(pair, 16));
    const person = {
      year: Number(n),
      id,
      days: number(days),
      streak: number(streak),
      hours: unpack(hours),
      week: unpack(week),
      season: unpack(season),
    };
    // Re-encoding validates the values and rejects partial or noncanonical input.
    check(encode(person) === code);
    return person;
  }

  function group(profiles) {
    const result = { score: null, hours: null, week: null, season: null };
    if (profiles.length < 2) return result;
    const scores = [];
    for (const key of ['hours', 'week', 'season']) {
      const parts = profiles.map((p) => p[key]);
      if (!parts.every(Array.isArray)) continue;
      const common = parts.reduce((left, right) => left.map((n, i) => Math.min(n, right[i])));
      result[key] = sum(common);
      scores.push(result[key]);
    }
    if (scores.length) result.score = Math.round(sum(scores) / scores.length);
    return result;
  }
  const match = (a, b) => group([a, b]);

  function rank(profiles, key) {
    if (!['days', 'streak', 'night'].includes(key))
      throw new Error(crewModelText('请选择已有的排行项目。', 'Choose a valid ranking metric.'));
    const rows = profiles
      .map((p, index) => ({
        index,
        rank: null,
        value: (key === 'night' ? p.hours?.[3] : p[key]) ?? null,
      }))
      .sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
    rows.forEach((row, i) => {
      if (row.value !== null)
        row.rank = rows[i - 1]?.value === row.value ? rows[i - 1].rank : i + 1;
    });
    return rows;
  }
  return { me, examples, encode, decode, match, group, rank };
}
