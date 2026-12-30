// The report engine supplies sorted local calendar dates. DATA.daily only covers the longest streak.
function selectHighlights(data) {
  const items = [];
  const comparable = (counts) => counts.filter((n) => n > 0).length >= 2;
  const days = data.yearDays ?? [];
  if (days.length) {
    items.push({ kind: 'dates', first: days[0][0], last: days.at(-1)[0], days: days.length });
  } else if (data.days > 0 && data.total > 0) {
    items.push({ kind: 'overview', days: data.days, total: data.total });
  }
  if (days.length > 1) {
    const week = Array(7).fill(0);
    const season = Array(4).fill(0);
    let [date, count] = days[0];
    for (const [key, n] of days) {
      // Keep the report's weekday even if the viewer has a different time zone.
      const day = new Date(key + 'T00:00:00Z');
      week[(day.getUTCDay() + 6) % 7] += n;
      season[Math.floor(day.getUTCMonth() / 3)] += n;
      if (n > count) {
        date = key;
        count = n;
      }
    }
    // The weekend card contrasts weekends with weekdays, not individual days.
    if (week.slice(0, 5).some(Boolean) && week.slice(5).some(Boolean))
      items.push({ kind: 'week', counts: week });
    if (comparable(season)) items.push({ kind: 'season', counts: season });
    const average = data.total / days.length;
    if (count > average) items.push({ kind: 'peak', date, count, average });
  }
  if (data.hr?.length === 24 && data.hr.some(Boolean)) {
    const counts = Array(4).fill(0);
    data.hr.forEach((n, hour) => (counts[Math.floor(hour / 6)] += n));
    if (comparable(counts)) items.push({ kind: 'hours', counts });
  }
  if (data.writing && data.total > 0) {
    const { characters, questions } = data.writing;
    if (characters > 0 && questions > 0)
      items.push({ kind: 'writing', characters, questions, total: data.total });
  }
  if (data.agents?.length > 1) {
    const entries = data.agents.map(({ name, total }) => ({ name, total }));
    items.push({ kind: 'agents', entries });
  }
  if (data.usage?.length) {
    const monthly = Array(12).fill(0);
    let total = 0;
    for (const row of data.usage) {
      if (!row.total || row.monthly?.length !== 12) continue;
      total += row.total;
      row.monthly.forEach((n, i) => (monthly[i] += n));
    }
    if (total && comparable(monthly)) items.push({ kind: 'tokens', total, monthly });
  }
  return items;
}
