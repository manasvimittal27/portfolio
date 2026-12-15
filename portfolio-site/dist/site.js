{
  // Theme toggle: follows the system by default, remembers a manual choice
  const root = document.documentElement;
  const btn = document.querySelector('.theme');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const label = () => btn && btn.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme');
  label();
  if (btn) btn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    label();
  });

  // Project filter
  const grid = document.getElementById('grid');
  const btns = document.querySelectorAll('.filters button');
  const count = document.getElementById('fcount');
  btns.forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.f;
    btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    let n = 0;
    grid.querySelectorAll('.card').forEach(c => {
      const show = f === 'all' || c.dataset.f.split('|').includes(f);
      c.hidden = !show;
      if (show) n++;
    });
    if (count) count.textContent = `${n} project${n === 1 ? '' : 's'} shown`;
  }));
}
