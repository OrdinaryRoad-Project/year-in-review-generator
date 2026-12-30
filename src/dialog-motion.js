// Shared by the offline editor and report. Remember the button's position even
// if a save or deletion replaces the row before the dialog finishes closing.
const dialogMotion = (() => {
  const states = new WeakMap();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function endpoint(from, dialog) {
    const to = dialog.getBoundingClientRect();
    const x = from.left - to.left + (from.width - to.width) / 2;
    const y = from.top - to.top + (from.height - to.height) / 2;
    const scale = Math.min(1, from.width / to.width, from.height / to.height);
    return { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')', opacity: 0.15 };
  }
  function show(dialog, trigger) {
    const from = trigger?.getBoundingClientRect();
    dialog.showModal();
    if (!dialog.oncancel)
      dialog.oncancel = (event) => {
        event.preventDefault();
        close(dialog);
      };
    if (reduced.matches || !from?.width || !from.height || !dialog.animate) return;
    const animation = dialog.animate([endpoint(from, dialog), { transform: 'none', opacity: 1 }], {
      id: 'dialog-expand',
      duration: 300,
      easing: 'cubic-bezier(.22,.75,.24,1)',
    });
    states.set(dialog, { from, trigger, animation });
  }
  function close(dialog, value = '') {
    if (!dialog.open) return;
    const state = states.get(dialog);
    if (state?.closing) return state.closing;
    if (!state || reduced.matches) {
      state?.animation.cancel();
      states.delete(dialog);
      dialog.close(value);
      return;
    }
    const style = getComputedStyle(dialog);
    const current = { transform: style.transform, opacity: style.opacity };
    state.animation.cancel();
    const rect = state.trigger.getBoundingClientRect();
    const end = endpoint(rect.width && rect.height ? rect : state.from, dialog);
    dialog.inert = true;
    const animation = dialog.animate([current, end], {
      id: 'dialog-collapse',
      duration: 190,
      easing: 'cubic-bezier(.5,0,.7,.45)',
    });
    function finish() {
      states.delete(dialog);
      dialog.inert = false;
      dialog.close(value);
    }
    state.closing = animation.finished.then(finish, finish);
    return state.closing;
  }
  return { show, close };
})();
