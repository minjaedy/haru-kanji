// iOS pans the visual viewport as well as shrinking it when its keyboard opens.
// Follow both events without resizing React's tree on every animation frame.
export function viewportFrame(viewport, width, height) {
  if (!viewport || Math.abs((viewport.scale || 1) - 1) > .05) {
    // Leave pinch zoom to the browser instead of counteracting magnification.
    return {height, top: 0, left: 0, width};
  }
  return {
    height: viewport.height > 0 ? viewport.height : height,
    width: viewport.width > 0 ? viewport.width : width,
    top: Math.max(0, viewport.offsetTop || 0),
    left: Math.max(0, viewport.offsetLeft || 0),
  };
}

export function bindViewport(win, doc) {
  const viewport = win.visualViewport, style = doc.documentElement.style;
  const properties = ['--visible-height', '--visible-top', '--visible-left', '--visible-width'];
  const previous = properties.map(name => style.getPropertyValue(name));
  let frame = 0, revealInput = false;
  const update = () => {
    frame = 0;
    const values = viewportFrame(viewport, win.innerWidth, win.innerHeight);
    properties.forEach((name, i) => style.setProperty(name, [values.height, values.top, values.left, values.width][i] + 'px'));
    if (revealInput) {
      const input = doc.activeElement;
      const scroller = input?.matches('input:not([type=radio]):not([type=checkbox]),textarea')
        ? input.closest('.session-body, .modal, .main-shell') : null;
      if (scroller) {
        const rect = input.getBoundingClientRect(), bounds = scroller.getBoundingClientRect();
        const bottom = Math.min(bounds.bottom, values.top + values.height), top = Math.max(bounds.top, values.top);
        if (rect.bottom > bottom - 16) scroller.scrollTop += rect.bottom - bottom + 16;
        else if (rect.top < top + 16) scroller.scrollTop -= top + 16 - rect.top;
      }
    }
    revealInput = false;
  };
  const schedule = (event) => {
    // A user scrolling through choices must not be pulled back to the input.
    revealInput ||= event?.type === 'focusin' || event?.type === 'resize';
    if (!frame) frame = win.requestAnimationFrame(update);
  };
  const listeners = [[viewport, 'resize'], [viewport, 'scroll'], [win, 'resize'],
    [win, 'orientationchange'], [win, 'pageshow'], [doc, 'focusin'], [doc, 'focusout']];
  listeners.forEach(([target, event]) => target?.addEventListener(event, schedule));
  update();
  return () => {
    if (frame) win.cancelAnimationFrame(frame);
    listeners.forEach(([target, event]) => target?.removeEventListener(event, schedule));
    properties.forEach((name, i) => previous[i] ? style.setProperty(name, previous[i]) : style.removeProperty(name));
  };
}
