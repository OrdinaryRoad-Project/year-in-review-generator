// The case stays in place while two adjacent exhibits pass behind the glass.
// No gesture handler: a position halfway through a turn can be redrawn from
// either direction, including after resizing and returning from a story link.
function createRelicCarousel(items, current, choose, goTo) {
  const display = $('#heroRelic'),
    words = $('#relicWords');
  let other,
    lastValue = -1;
  function reset() {
    other?.art.remove();
    other = null;
    lastValue = -1;
    display.firstElementChild.style.removeProperty('transform');
    words.style.removeProperty('transform');
  }
  function neighbor(index) {
    if (other?.index === index) return;
    other?.art.remove();
    const art = document.createElement('div');
    art.innerHTML = relicArt(items[index].kind);
    art.className = 'relicGhost';
    display.append(art);
    other = { index, art };
  }
  function pose(art, x) {
    const d = Math.abs(x);
    art.style.transform =
      'translate3d(' +
      x * 101 +
      '%, ' +
      d * d * 6 +
      '%,0) scale(' +
      (1 - d * 0.21) +
      ') rotate(' +
      x * 9 +
      'deg)';
  }
  function follow(value) {
    if (lastValue === value) return;
    const left = Math.floor(value),
      t = cue(value - left, 0.13, 0.87),
      index = left + Number(t >= 0.5);
    if (index !== current()) {
      reset();
      choose(index);
    }
    if (quiet || t === 0 || t === 1) {
      if (other) reset();
    } else {
      for (const a of display.firstElementChild.getAnimations()) a.cancel();
      const step = index === left ? 1 : -1;
      neighbor(index + step);
      const x = index - left - t;
      pose(display.firstElementChild, x);
      pose(other.art, x + step);
      // The one caption changes faces when its printed edge faces the reader.
      const angle = Math.sign(x) * 90 * cue(Math.abs(x), 0.19, 0.5);
      words.style.transform = 'perspective(640px) rotateX(' + angle + 'deg)';
    }
    lastValue = value;
  }
  for (const [id, step] of [
    ['#prevRelic', -1],
    ['#nextRelic', 1],
  ]) {
    $(id).onclick = () => {
      const next = (current() + step + items.length) % items.length;
      goTo(next, Math.abs(next - current()) !== 1);
    };
  }
  return { reset, follow };
}
