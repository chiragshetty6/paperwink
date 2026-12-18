(() => {
  const key = 'paperwink-theme';
  const media = matchMedia('(prefers-color-scheme: dark)');
  let mode = 'system';
  try { const saved = localStorage.getItem(key); if (['system','light','dark'].includes(saved)) mode = saved; } catch {}
  function apply() {
    const dark = mode === 'dark' || (mode === 'system' && media.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#101321' : '#f7f8ff';
    const select = document.getElementById('themeMode');
    if (select) select.value = mode;
  }
  apply();
  media.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('themeMode');
    apply();
    select.addEventListener('change', () => {
      mode = select.value;
      try { localStorage.setItem(key, mode); } catch {}
      apply();
    });
  });
})();