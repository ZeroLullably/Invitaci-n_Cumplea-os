/* Navegación interna: cambia de sección sin destruir el documento que mantiene el audio. */
(() => {
  if (window.__karenSoftNavigationInstalled) return;
  window.__karenSoftNavigationInstalled = true;

  const persistentScripts = ['personalizacion.js', 'navegacion.js'];
  let navigating = false;
  document.head.querySelectorAll('link[rel="stylesheet"]').forEach(node => { node.dataset.sectionStyle = 'true'; });

  function isLocalPage(url) {
    return url.origin === location.origin &&
      /\.(?:html?)$/i.test(url.pathname) &&
      !/\/(reproductor)\.html$/i.test(url.pathname);
  }

  async function navigate(url, addHistory = true) {
    if (navigating || url.href === location.href) return;
    navigating = true;
    document.documentElement.classList.add('is-section-loading');

    try {
      const response = await fetch(url.href, { credentials: 'same-origin' });
      if (!response.ok) throw new Error('No se pudo cargar la sección.');
      const html = await response.text();
      const parsed = new DOMParser().parseFromString(html, 'text/html');
      const currentMain = document.querySelector('main.page');
      const nextMain = parsed.querySelector('main.page');
      if (!currentMain || !nextMain) throw new Error('La sección no tiene una estructura compatible.');

      // Actualiza las hojas de estilo de la sección sin recargar el documento.
      const oldStyles = [...document.head.querySelectorAll('link[rel="stylesheet"][data-section-style]')];
      oldStyles.forEach(node => node.remove());
      [...parsed.head.querySelectorAll('link[rel="stylesheet"]')].forEach(link => {
        const copy = document.createElement('link');
        copy.rel = 'stylesheet';
        copy.href = new URL(link.getAttribute('href'), url).href;
        copy.dataset.sectionStyle = 'true';
        document.head.appendChild(copy);
      });

      currentMain.replaceWith(nextMain);
      document.title = parsed.title || document.title;
      if (addHistory) history.pushState({ softNavigation: true }, '', url.href);

      // Reinicia únicamente los scripts propios de la sección; el reproductor global permanece vivo.
      document.querySelectorAll('script[data-section-script]').forEach(node => node.remove());
      const sourceScripts = [...parsed.body.querySelectorAll('script[src]')];
      for (const source of sourceScripts) {
        const absolute = new URL(source.getAttribute('src'), url);
        const filename = absolute.pathname.split('/').pop().split('?')[0].toLowerCase();
        if (persistentScripts.includes(filename)) continue;
        const script = document.createElement('script');
        script.src = absolute.href;
        script.dataset.sectionScript = 'true';
        script.async = false;
        await new Promise(resolve => {
          script.onload = resolve;
          script.onerror = resolve;
          document.body.appendChild(script);
        });
      }

      window.scrollTo(0, 0);
      window.dispatchEvent(new CustomEvent('karen:section-changed', { detail: { url: url.href } }));
    } catch (error) {
      console.error('Navegación interna:', error);
      // Respaldo seguro: la navegación normal sigue disponible si falla la carga parcial.
      location.href = url.href;
    } finally {
      document.documentElement.classList.remove('is-section-loading');
      navigating = false;
    }
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        link.target || link.hasAttribute('download')) return;
    const url = new URL(link.href, location.href);
    if (!isLocalPage(url) || url.pathname === location.pathname && url.search === location.search) return;
    event.preventDefault();
    navigate(url, true);
  });

  window.addEventListener('popstate', () => navigate(new URL(location.href), false));
})();
