(() => {
  const params = new URLSearchParams(location.search);
  let language = params.get('lang') === 'es' ? 'es' : 'en';
  const MENU = '/menu/';
  const pathWithLang = (path, lang) => {
    const url = new URL(path, location.origin);
    if (url.origin !== location.origin || url.pathname === MENU || url.pathname === '/menu') return '/?lang=' + lang;
    url.searchParams.set('lang', lang);
    return url.pathname + url.search + url.hash;
  };
  const withCurrentSiteOnly = (value) => {
    if (!value || !value.startsWith('/') || value.startsWith('//')) return '/';
    try {
      const url = new URL(value, location.origin);
      if (url.origin === location.origin) return url.pathname + url.search + url.hash;
    } catch { /* ignore malformed return destination */ }
    return '/';
  };
  if (document.body.classList.contains('archive-menu-page')) {
    const startLanguage = language;
    const returnPath = withCurrentSiteOnly(params.get('from'));
    const close = document.querySelector('.archive-close');
    const mark = document.querySelector('.archive-menu-mark');
    const nav = document.querySelector('.archive-menu-main nav');
    const group = document.querySelector('.archive-menu-language');
    const buttons = [...group.querySelectorAll('button')];
    const setLang = (lang) => {
      language = lang;
      document.documentElement.lang = lang;
      close.href = pathWithLang(returnPath, lang);
      mark.href = pathWithLang('/', lang);
      close.setAttribute('aria-label', lang === 'es' ? 'Cerrar menú' : 'Close menu');
      nav.setAttribute('aria-label', lang === 'es' ? 'Secciones' : 'Sections');
      group.setAttribute('aria-label', lang === 'es' ? 'Idioma' : 'Language');
      nav.querySelectorAll('a').forEach((a) => { a.href = pathWithLang(a.dataset.path, lang); a.textContent = a.dataset[lang]; });
      buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.lang === lang)));
    };
    document.addEventListener('keydown', (e) => {if (e.key === 'Escape') {e.preventDefault(); close.click();}});
    close.addEventListener('click', (e) => {
      if (startLanguage !== language || !params.has('from') || !document.referrer) return;
      const ref = new URL(document.referrer);
      const back = new URL(returnPath, location.origin);
      if (ref.origin === back.origin && ref.pathname === back.pathname && ref.search === back.search) {e.preventDefault(); history.back();}
    });
    buttons.forEach((button) => button.addEventListener('click', () => setLang(button.lang)));
    setLang(language);
    return;
  }
  function activeLanguage(header) {
    const current = header?.querySelector('.wv2-langb[aria-pressed=true],.vb-lang [aria-pressed=true],.lt-lang [aria-pressed=true]');
    const shown = current?.textContent.trim().toLowerCase();
    if (shown === 'es' || shown === 'en') return shown;
    const d = document.documentElement.lang;
    return d === 'es' ? 'es' : language;
  }
  function mount() {
    const header = document.querySelector('header.wv2-top,header.vb-top,header.lt-top');
    if (!header) return;
    const lang = activeLanguage(header);
    if (header.matches('.wv2-top') && document.documentElement.lang !== lang) document.documentElement.lang = lang;
    let link = header.querySelector('.archive-trigger');
    if (!link) {
      link = document.createElement('a');
      link.className = 'archive-trigger';
      for (let i=0;i<2;i++) {const s = document.createElement('span'); s.setAttribute('aria-hidden','true'); link.append(s);}
      header.appendChild(link);
      header.classList.add('archive-has-menu');
    }
    const target = MENU + '?' + new URLSearchParams({lang,from: location.pathname + location.search + location.hash});
    if (link.getAttribute('href') !== target) link.setAttribute('href', target);
    const label = lang === 'es' ? 'Abrir menú' : 'Open menu';
    if (link.getAttribute('aria-label') !== label) link.setAttribute('aria-label',label);
  }
  mount();
  const root = document.getElementById('root');
  if (root) new MutationObserver(mount).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
  window.addEventListener('popstate',mount);
  window.addEventListener('pageshow',mount);
  document.addEventListener('click',(e)=>{if (e.target instanceof Element && e.target.closest('header nav button,header nav a,.wv2-dest a')) requestAnimationFrame(mount);});
})();
