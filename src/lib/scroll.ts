// From portfolio_v2.
export function scrollToId(id: string) {
  if (id === 'top') {
    window.scrollTo({ top: 0 });
    return;
  }
  document.getElementById(id)?.scrollIntoView({ block: 'start' });
}

/** Height of the fixed navbar (h-14), which hides the top of the viewport. */
const NAVBAR_HEIGHT = 56;

/**
 * Scrolls so the element sits in the middle of what the navbar leaves
 * visible. Taller than that, it is aligned to the top instead, like
 * scrollToId, so its first lines are never cut off.
 */
export function scrollToCenter(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const visible = window.innerHeight - NAVBAR_HEIGHT;
  const offset = Math.max(NAVBAR_HEIGHT + 16, NAVBAR_HEIGHT + (visible - rect.height) / 2);
  window.scrollTo({ top: window.scrollY + rect.top - offset, behavior: 'smooth' });
}

/** True when a key press should go to a form field, not to page shortcuts. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  );
}
