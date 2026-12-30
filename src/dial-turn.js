// Follow the same scroll coordinate in both directions. A gentle detent slows
// the hand near each bearing without snapping the page or locking the wheel.
function createDialTurn(dial, roles) {
  const needle = dial.querySelector('#dialNeedle');
  const trail = dial.querySelector('#dialTrail');
  const wrap = (degrees) => (((degrees % 360) + 540) % 360) - 180;
  // Number the bearings continuously across the two north crossings. Align
  // smaller role sets to their actual buttons, including a single role.
  const angles = [
    ...Array.from({ length: roles }, (_, i) =>
      roles === 1 ? -135 : (roles === 2 ? -90 : -45) + (360 * i) / roles,
    ),
    ...Array.from({ length: 8 }, (_, i) => (roles > 1 ? 315 : -45) + 90 * i),
  ];
  const detent = (t) => t - (0.68 * Math.sin(t * Math.PI * 2)) / (Math.PI * 2);
  let angle = 0,
    offset = 0,
    last;
  return (phase, tap) => {
    const p = quiet ? Math.round(phase) : phase;
    if (p === last) return;
    last = p;
    const i = Math.min(Math.floor(p), angles.length - 2);
    const target = mix(angles[i], angles[i + 1], detent(p - i));
    // A tap takes the short arc. Keep that turn offset for subsequent scrolling.
    if (tap) offset = angle + wrap(target - angle) - target;
    angle = target + offset;
    dial.classList.toggle('tracking', !tap || quiet);
    needle.style.transform = 'rotate(' + angle + 'deg)';
    trail.style.strokeDashoffset = 1 - p / (angles.length - 1);
  };
}
