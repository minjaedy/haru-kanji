// Run in <head> before the app paints; appearance is local to this browser.
(() => {
  const key = 'haru-kanji-theme-v1';
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const normalize = value => ['light', 'dark'].includes(value) ? value : 'system';
  let preference = 'system';
  try {preference = normalize(localStorage.getItem(key));} catch {}
  function apply() {
    const theme = preference === 'system' ? (system.matches ? 'dark' : 'light') : preference;
    root.dataset.theme = theme;
    root.dataset.themePreference = preference;
    root.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#17151f' : '#f8f8fc');
    window.dispatchEvent(new CustomEvent('haru-theme-change'));
  }
  window.addEventListener('haru-theme-select', event => {
    preference = normalize(event.detail);
    try {localStorage.setItem(key, preference);} catch {}
    apply();
  });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    preference = normalize(event.newValue);
    apply();
  });
  system.addEventListener('change', () => {if (preference === 'system') apply();});
  apply();
})();
