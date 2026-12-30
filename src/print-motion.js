// measureScenes replaces the frame on resize. Read the resting card once per layout.
const printLayouts = new WeakMap();

function placePrint(f, frame, card) {
  const t = (f - instantCamera.from) / (instantCamera.to - instantCamera.from);
  const gate = printGate(t);
  const { release } = gate;
  const style = card.style;
  if (!gate.feed || release === 1) {
    style.transform = '';
    style.clipPath = gate.feed ? '' : 'inset(100% 0 0)';
    return;
  }
  let layout = printLayouts.get(frame);
  if (!layout) {
    const css = getComputedStyle(card);
    layout = {
      width: parseFloat(css.width),
      height: parseFloat(css.height),
      shift: (parseFloat(css.marginBottom) - parseFloat(css.marginTop)) / 2,
      angle: parseFloat(css.rotate) || 0,
    };
    printLayouts.set(frame, layout);
  }
  // Mirror the fixed camera pose in objects.js. Until the trailing edge clears
  // the rollers the stock moves at its printed size, with the slot as a mask.
  const span = Math.min(frame.width, frame.height);
  const unit = (span * instantCamera.scale) / 505;
  const slot = instantCamera.offset * span + gate.slot * unit;
  const scale = (gate.width * unit) / layout.width;
  const center = slot + layout.shift + (gate.feed - 0.5) * layout.height * scale;
  const swing = Math.sin(Math.PI * release) ** 2;
  const settle =
    release * release * (3 - 2 * release) + 0.102 * Math.sin(Math.PI * release ** 2) ** 2;
  const y = center * (1 - settle);
  const size = scale + (1 - scale) * settle;
  const angle = layout.angle * settle - 6 * swing;
  const top = (1 - gate.feed) * 100 - 40 * settle;
  const bleed = -Math.min(1, gate.feed * 4) * (22 + 18 * settle);
  style.clipPath = `inset(${top}% ${bleed}% ${bleed}%)`;
  // Cancel the card's CSS tilt before moving vertically, then restore it as it lands.
  style.transform = `rotate(${-layout.angle}deg) translateY(${y}px) rotate(${angle}deg) scale(${size})`;
}
