(() => {
  const MENU = '/menu/';
  const returnFocusKey = 'archive-menu-keyboard-return';
  function isMenu(url) {return !!url && new URL(url, location.href).pathname.replace(/\/$/, '') === '/menu';}
  const allowMotion = matchMedia('(max-width: 719.98px) and (prefers-reduced-motion: no-preference)');
  function scopeTransition(event, other) {
    if (event.viewTransition && (!allowMotion.matches || !(isMenu(location.href) || isMenu(other)))) event.viewTransition.skipTransition();
  }
  window.addEventListener('pageswap', (e) => scopeTransition(e, e.activation?.entry?.url));
  window.addEventListener('pagereveal', (e) => scopeTransition(e, window.navigation?.activation?.from?.url));
  function returnDestination(value) {
    if (!value || !value.startsWith('/') || value.startsWith('//')) return '/';
    try {
      const url = new URL(value, location.origin);
      if (url.origin !== location.origin || /^\/menu\/?$/.test(url.pathname)) return '/';
      url.searchParams.delete('lang');
      return url.pathname + url.search + url.hash;
    } catch {
      return '/';
    }
  }
  if (document.body.classList.contains('archive-menu-page')) {
    const params = new URLSearchParams(location.search);
    const returnPath = returnDestination(params.get('from'));
    const close = document.querySelector('.archive-close');
    close.href = returnPath;
    const normalize = (path) => path.replace(/\/$/, '') || '/';
    const fromPath = normalize(new URL(returnPath, location.origin).pathname);
    const routes = ['/story', '/vision', '/letters'];
    const current = routes.find((route) => fromPath === route || fromPath.startsWith(route + '/')) || (fromPath === '/' ? '/' : null);
    for (const section of document.querySelectorAll('.archive-menu-main nav a')) {
      if (normalize(new URL(section.href).pathname) === current) section.setAttribute('aria-current', 'page');
    }
    document.addEventListener('keydown', (e) => {if (e.key === 'Escape') {e.preventDefault(); close.click();}});
    close.addEventListener('click', (e) => {
      if (e.detail === 0) {try { sessionStorage.setItem(returnFocusKey, returnPath); } catch {}}
      if (!params.has('from') || !document.referrer) return;
      const ref = new URL(document.referrer);
      const back = new URL(returnPath, location.origin);
      if (ref.origin === back.origin && ref.pathname === back.pathname && ref.search === back.search) {
        e.preventDefault();
        history.back();
      }
    });
    return;
  }
  function mount() {
    const header = document.querySelector('header.wv2-top,header.vb-top,header.lt-top');
    if (!header) return;
    let link = header.querySelector('.archive-trigger');
    if (!link) {
      link = document.createElement('a');
      link.className = 'archive-trigger';
      link.setAttribute('aria-label', 'Open menu');
      for (let i=0;i<2;i++) {const s = document.createElement('span'); s.setAttribute('aria-hidden','true'); link.append(s);}
      const label = document.createElement('span');
      label.setAttribute('aria-hidden', 'true');
      label.className = 'archive-index-label';
      label.textContent = 'Index';
      link.append(label);
      header.appendChild(link);
      header.classList.add('archive-has-menu');
    }
    const target = MENU + '?' + new URLSearchParams({from: location.pathname + location.search + location.hash});
    if (link.getAttribute('href') !== target) link.setAttribute('href', target);
    try {
      const pending = sessionStorage.getItem(returnFocusKey);
      if (pending === location.pathname + location.search + location.hash) {
        sessionStorage.removeItem(returnFocusKey);
        link.focus({preventScroll: true});
      }
    } catch {}
  }
  mount();
  const root = document.getElementById('root');
  if (root) new MutationObserver(mount).observe(root,{childList:true,subtree:true});
  window.addEventListener('popstate',mount);
  window.addEventListener('pageshow',mount);
  window.addEventListener('hashchange',mount);
  document.addEventListener('click',(e)=>{if (e.target instanceof Element && e.target.closest('header nav a,.wv2-dest a')) requestAnimationFrame(mount);});
})();
