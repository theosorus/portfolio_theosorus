// From portfolio_v2.
/**
 * Opens a URL in a new tab exactly as a link with target="_blank" would: a plain tab, never a
 * popup window (which `window.open` with a features string can give), and without access back
 * to this page.
 */
export function openTab(url: string) {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  link.remove();
}
