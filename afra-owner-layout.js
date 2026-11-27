(() => {
  const sidebar = document.getElementById('owner-sidebar');
  const toggle = document.querySelector('.menu-button');
  const main = document.querySelector('.app-main');
  const mobile = matchMedia('(max-width: 900px)');
  function drawer(open) {
    open = mobile.matches && open;
    document.body.classList.toggle('sidebar-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    sidebar.inert = mobile.matches && !open;
    main.inert = open;
  }
  toggle.onclick = () => drawer(!document.body.classList.contains('sidebar-open'));
  function close() {
    drawer(false);
    if (mobile.matches) toggle.focus();
  }
  document.querySelector('.sidebar-overlay').onclick = close;
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('sidebar-open')) close();
  });
  mobile.addEventListener('change', () => drawer(false));
  drawer(false);
  function expand(button, expanded) {
    button.closest('.nav-group').classList.toggle('open', expanded);
    button.setAttribute('aria-expanded', String(expanded));
    document.getElementById(button.getAttribute('aria-controls')).inert = !expanded;
  }
  const groups = sidebar.querySelectorAll('.nav-group-toggle');
  groups.forEach(button => button.onclick = () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    groups.forEach(other => expand(other, other === button && open));
  });
  function markLocation() {
    const links = [...sidebar.querySelectorAll('.nav-link')];
    const active = links.find(link => link.pathname === location.pathname && link.hash === location.hash)
      || links.find(link => link.pathname === location.pathname && !link.hash);
    links.forEach(link => {
      link.classList.toggle('active', link === active);
      if (link === active) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    const group = active?.closest('.nav-group');
    if (group) expand(group.querySelector('button'), true);
  }
  const home=document.getElementById('owner-home');
  const modulePanel=document.getElementById('owner-module');
  const pages=new Set(['host-finance','host-performance','host-reviews','host-calendar','spec-editor','messages']);
  function showOwnerSection() {
    if(!home || !window.afraMountOwnerPage) return;
    const page=location.hash.replace(/^#owner-/,'');
    const open=pages.has(page) && !document.getElementById('addPropertyButton').disabled;
    const leavingModule=home.hidden && !open;
    home.hidden=open;
    modulePanel.hidden=!open;
    modulePanel.replaceChildren();
    if(!open) {
      if(leavingModule) document.getElementById(location.hash.slice(1))?.scrollIntoView();
      return;
    }
    const heading=document.createElement('div');
    heading.className='page-title';
    // Platform page headings use the same h1 and subtitle structure as standalone pages.
    heading.innerHTML='<h1 tabindex="-1"></h1><p></p>';
    const element=document.createElement('div');
    modulePanel.append(heading,element);
    const task=window.afraMountOwnerPage({page,heading,element});
    heading.firstElementChild.focus();
    window.scrollTo(0,0);
    task.catch(error=>{
      element.replaceChildren();
      const status=document.createElement('p');
      status.setAttribute('role','alert');
      status.textContent=error.message || 'دریافت اطلاعات انجام نشد.';
      const retry=document.createElement('button');
      retry.type='button';retry.className='btn btn-secondary';retry.textContent='تلاش دوباره';
      retry.onclick=showOwnerSection;
      element.append(status,retry);
    });
  }
  window.addEventListener('hashchange',showOwnerSection);
  document.addEventListener('afra:owner-approved',showOwnerSection);
  document.addEventListener('DOMContentLoaded',showOwnerSection,{once:true});
  markLocation();
  window.addEventListener('hashchange', markLocation);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (sidebar.contains(link) && mobile.matches) close();
    if (link.pathname === location.pathname && link.hash === '#new-listing') {
      event.preventDefault();
      const add = document.getElementById('addPropertyButton');
      if (add && !add.disabled) {
        if(home?.hidden){history.pushState(null,'','#new-listing');showOwnerSection();markLocation();}
        add.click();
        document.querySelector('#propertyFormPanel input:not([type="hidden"])')?.focus({preventScroll:true});
      }
    }
  });
})();
