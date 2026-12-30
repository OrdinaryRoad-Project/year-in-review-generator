function playlistDragText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
// All input stays on the page's vertical scroll. One sleeve pivots in
// front of the record. Swap the printing when the card is edge-on.
function createAlbumTurn() {
  const deck = $('.mixes .lp'),
    cover = deck.querySelector('.sleeve');
  const hint = document.createElement('span');
  hint.className = 'mixHint';
  hint.setAttribute('aria-hidden', 'true');
  if (albums.length > 1) cover.append(hint);
  let previous = -1,
    selected = 0;
  return function follow(value, force) {
    if (previous === value && !force) return;
    previous = value;
    const index = Math.round(value);
    if (selected !== index) {
      selected = index;
      setMix(index);
    }
    const label =
      index === albums.length - 1
        ? playlistDragText('继续上滑', 'Keep swiping')
        : playlistDragText('上滑换碟', 'Swipe to switch');
    if (hint.textContent !== label) hint.textContent = label;
    const t = quiet ? 0 : cue(value % 1, 0.17, 0.83);
    const arc = Math.sin(Math.PI * t);
    deck.classList.toggle('turning', arc > 0.001);
    if (arc > 0.001) {
      deck.style.setProperty('--turn', -180 * (t > 0.5 ? t - 1 : t) + 'deg');
      deck.style.setProperty('--slide', -7 * arc + '%');
      deck.style.setProperty('--lift', -3 * arc + '%');
      const caption = 90 * cue(Math.min(t, 1 - t), 0.19, 0.5);
      deck.style.setProperty('--caption-turn', (t > 0.5 ? -caption : caption) + 'deg');
    }
  };
}
