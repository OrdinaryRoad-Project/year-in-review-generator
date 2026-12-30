function selectPlaylist(data) {
  // Curated reports keep their own track order, captions and story links.
  // Automatic reports can repeat terms to satisfy the fixed-size export schema.
  const seen = new Set();
  return data.albums.flatMap((album) => {
    const rows = album.terms.map((term) => [term, data.terms[term]]);
    if (!data.activity) return [{ ...album, rows }];
    const matches = rows.filter(([term, count]) => {
      if (!(count > 0) || seen.has(term)) return false;
      seen.add(term);
      return true;
    });
    return matches.length ? [{ ...album, rows: matches }] : [];
  });
}

// Automatic stories have no hand-picked quotations. Avoid using an empty
// chart or a second rendering of the same monthly totals to fill its place.
function selectChapters(data, albums) {
  const varied = (values) => values?.filter((v) => v > 0).length >= 2;
  const days = data.yearDays ?? [];
  const weekdays = new Set(days.map(([iso]) => new Date(iso + 'T00:00:00Z').getUTCDay()));
  const monthlyRates = data.months.filter((m) => m.days > 1).map((m) => m.total / m.days);
  return {
    streak: data.daily.length > 1,
    dusk: varied(data.hr),
    single: data.songHits > 0,
    mixes: albums.length >= 2,
    channelPage: data.agents?.filter((a) => a.total > 0).length > 1,
    pulsePage: days.length >= 7 && weekdays.size > 1,
    lengthPage: data.writing?.characters > 0 && varied(data.writing.lengths),
    tokenPage: !!data.usage?.some((row) => row.total > 0),
    signal: !data.activity || (monthlyRates.length >= 3 && new Set(monthlyRates).size > 1),
    details: !data.activity,
  };
}
