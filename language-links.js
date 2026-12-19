(() => {
  // Keep shared language URLs working on the English page, on this same route.
  const url = new URL(location.href);
  const previous = url.pathname + url.search + url.hash;
  if (url.searchParams.has('lang')) url.searchParams.delete('lang');
  // Old case links may name the Spanish chapter rather than the English one.
  if (url.pathname.startsWith('/work/') && /^#es-(?:chapter-[0-2]|[1-3]|capstone|division|test|diagram)$/.test(url.hash)) {
    url.hash = '#en-' + url.hash.slice(4);
  }
  const current = url.pathname + url.search + url.hash;
  if (current !== previous) history.replaceState(history.state, '', current);
})();
