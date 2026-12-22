(() => {
  const root = document.documentElement;
  const key = 'corpsstats-theme';
  function apply(dark) {
    root.classList.toggle('dark', dark);
    const button = document.getElementById('theme');
    if (button) {
      button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
      button.setAttribute('aria-label', button.title);
    }
  }
  try { apply(localStorage.getItem(key) === 'dark'); } catch {}
  document.addEventListener('DOMContentLoaded', () => {
    apply(root.classList.contains('dark'));
    document.getElementById('theme').onclick = () => {
      const dark = !root.classList.contains('dark');
      apply(dark);
      try { localStorage.setItem(key, dark ? 'dark' : 'light'); } catch {}
    };
  });
  window.addEventListener('storage', event => {
    if (event.key === key) apply(event.newValue === 'dark');
  });
})();
