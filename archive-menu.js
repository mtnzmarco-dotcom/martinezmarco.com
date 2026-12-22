(() => {
  const MENU = '/menu/';
  const returnFocusKey = 'archive-menu-keyboard-return';
  const returnPathKey = 'archive-menu-origin';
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
    let prior = params.get('from'); // Compatibility with old menu links.
    if (!prior && document.referrer && new URL(document.referrer).origin === location.origin) {
      // Referrers omit fragments. Match the saved entry to this referrer before using its fragment.
      const ref = new URL(document.referrer);
      let saved = '';
      try { saved = sessionStorage.getItem(returnPathKey) || ''; } catch {}
      const remembered = new URL(returnDestination(saved), location.origin);
      prior = remembered.pathname === ref.pathname && remembered.search === ref.search ? (remembered.pathname + remembered.search + remembered.hash) : (ref.pathname + ref.search);
    }
    if (params.has('from')) history.replaceState(history.state, '', MENU);
    const returnPath = returnDestination(prior);
    const close = document.querySelector('.archive-close');
    close.href = returnPath;
    const normalize = (path) => path.replace(/\/$/, '') || '/';
    const rawPath = normalize(new URL(returnPath, location.origin).pathname);
    const fromPath = rawPath.startsWith('/work/') ? '/craft' : rawPath;
    const routes = ['/story', '/craft', '/vision', '/letters'];
    const current = routes.find((route) => fromPath === route || fromPath.startsWith(route + '/')) || (fromPath === '/' ? '/' : null);
    for (const section of document.querySelectorAll('.archive-menu-main nav a')) {
      if (normalize(new URL(section.href).pathname) === current) section.setAttribute('aria-current', 'page');
    }
    document.addEventListener('keydown', (e) => {if (e.key === 'Escape') {e.preventDefault(); close.click();}});
    close.addEventListener('click', (e) => {
      if (e.detail === 0) {try { sessionStorage.setItem(returnFocusKey, returnPath); } catch {}}
      if (!prior || !document.referrer) return;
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
    const header = document.querySelector('header.wv2-top,header.vb-top,header.lt-top,header.masthead');
    if (!header) return;
    let link = header.querySelector('.archive-trigger');
    if (!link) {
      link = document.createElement('a');
      link.className = 'archive-trigger';
      link.setAttribute('aria-label', 'Open menu');
      link.href = MENU;
      link.addEventListener('click', () => {
        try { sessionStorage.setItem(returnPathKey, location.pathname + location.search + location.hash); } catch {}
      });
      for (let i=0;i<2;i++) {const s = document.createElement('span'); s.setAttribute('aria-hidden','true'); link.append(s);}
      header.appendChild(link);
      header.classList.add('archive-has-menu');
    }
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

(() => {
  const mobile = matchMedia('(max-width:719.98px)');
  const sections = [['home','/'], ['story','/story/'], ['craft','/craft/'], ['vision','/vision/'], ['letters','/letters/']];
  const mounts = new WeakMap();
  const normalize = path => path.replace(/\/+$/, '') || '/';
  function update() {
    const header = document.querySelector('header.wv2-top,header.vb-top,header.lt-top,header.masthead');
    if (!header || !header.querySelector('a.archive-trigger')) return;
    let mount = mounts.get(header);
    if (!mount) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'archive-trigger archive-inline-toggle';
      button.setAttribute('aria-expanded','false');
      button.setAttribute('aria-controls','archive-inline-nav');
      button.setAttribute('aria-label','Open menu');
      for (let i = 0; i < 2; i++) {
        const bar = document.createElement('span');
        bar.setAttribute('aria-hidden','true');
        button.append(bar);
      }
      const nav = document.createElement('nav');
      nav.id = 'archive-inline-nav';
      nav.className = 'archive-inline-nav';
      nav.setAttribute('aria-label','Sections');
      nav.hidden = true;
      const links = sections.map(([title,path]) => {
        const link = document.createElement('a');
        link.href = path;
        link.textContent = title;
        nav.append(link);
        return link;
      });
      mount = { button, nav, links };
      mounts.set(header,mount);
      button.addEventListener('click',() => setOpen(mount, nav.hidden));
      nav.addEventListener('click',event => {
        const link = event.target.closest('a');
        if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (link.getAttribute('aria-current') === 'page') {
          event.preventDefault();
          button.focus({preventScroll:true});
        }
        setOpen(mount,false);
      });
      header.append(button);
      header.after(nav);
      header.classList.add('archive-inline-ready');
    }
    // A React route change can remount the same header or clear an injected sibling.
    if (!mount.button.isConnected) header.append(mount.button);
    if (header.nextElementSibling !== mount.nav) header.after(mount.nav);
    const rawPath = normalize(location.pathname);
    const current = rawPath.startsWith('/work/') ? '/craft' : rawPath;
    for (const link of mount.links) {
      const path = normalize(new URL(link.href).pathname);
      if (current === path || (path !== '/' && current.startsWith(path + '/'))) {
        link.setAttribute('aria-current', current === path ? 'page' : 'location');
      } else if (link.hasAttribute('aria-current')) link.removeAttribute('aria-current');
    }
    return mount;
  }
  function setOpen(mount, open) {
    mount.nav.hidden = !open;
    mount.button.setAttribute('aria-expanded',String(open));
    mount.button.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');
  }
  function close() {
    const mount = update();
    if (mount && !mount.nav.hidden) setOpen(mount,false);
  }
  function init() {
    update();
    const root = document.getElementById('root');
    if (root) new MutationObserver(update).observe(root,{childList:true,subtree:true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
  window.addEventListener('pageshow',close);
  window.addEventListener('popstate',close);
  mobile.addEventListener('change',close);
  document.addEventListener('keydown',event => {
    if (event.key !== 'Escape' || !mobile.matches) return;
    const mount = update();
    if (mount && !mount.nav.hidden) {
      setOpen(mount,false);
      mount.button.focus({preventScroll:true});
    }
  });
})();
