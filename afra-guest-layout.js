(() => {
  const sidebar = document.getElementById('guest-sidebar');
  const button = document.querySelector('.menu-button');
  const mobile = matchMedia('(max-width:900px)');
  function drawer(open) {
    open = open && mobile.matches;
    document.body.classList.toggle('sidebar-open', open);
    sidebar.inert = mobile.matches && !open;
    document.querySelector('.app-main').inert = open;
    button.setAttribute('aria-expanded', String(open));
    if (open) sidebar.querySelector('a').focus();
  }
  button.onclick = () => drawer(button.getAttribute('aria-expanded') !== 'true');
  function close() { drawer(false); button.focus(); }
  document.querySelector('.sidebar-overlay').onclick = close;
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('sidebar-open')) close();
  });
  mobile.addEventListener('change', () => drawer(false));
  drawer(false);
})();
