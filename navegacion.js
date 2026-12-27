/* Navegación interna: conserva vivo el documento que contiene el audio. */
(() => {
  if (window.__karenSoftNavigationInstalled) return;
  window.__karenSoftNavigationInstalled = true;

  const persistentScripts = ['personalizacion.js', 'navegacion.js'];
  const mainSelector = 'main.page, main.admin-page-main';
  let navigating = false;

  document.head.querySelectorAll('link[rel="stylesheet"]').forEach(node => {
    node.dataset.sectionStyle = 'true';
  });

  function isLocalPage(url) {
    return url.origin === location.origin &&
      /\.html?$/i.test(url.pathname) &&
      !/\/reproductor\.html$/i.test(url.pathname);
  }

  async function navigate(url, addHistory = true, force = false) {
    if (navigating || (!force && url.href === location.href)) return;
    navigating = true;
    document.documentElement.classList.add('is-section-loading');

    try {
      const response = await fetch(url.href, { credentials: 'same-origin' });
      if (!response.ok) throw new Error('No se pudo cargar la sección (' + response.status + ').');

      const html = await response.text();
      const parsed = new DOMParser().parseFromString(html, 'text/html');
      const currentMain = document.querySelector(mainSelector);
      const nextMain = parsed.querySelector(mainSelector);
      if (!currentMain || !nextMain) {
        throw new Error('No se encontró el contenedor principal de la sección.');
      }

      // Prepara los estilos de la nueva sección antes de sustituir el contenido.
      const nextStyles = [...parsed.head.querySelectorAll('link[rel="stylesheet"]')];
      document.head.querySelectorAll('link[rel="stylesheet"][data-section-style]').forEach(node => node.remove());
      nextStyles.forEach(link => {
        const copy = document.createElement('link');
        copy.rel = 'stylesheet';
        copy.href = new URL(link.getAttribute('href'), url).href;
        copy.dataset.sectionStyle = 'true';
        document.head.appendChild(copy);
      });

      // El reproductor está fuera del main y permanece intacto, incluido su elemento Audio.
      currentMain.replaceWith(nextMain);
      document.title = parsed.title || document.title;
      if (addHistory) history.pushState({ softNavigation: true }, '', url.href);

      // Reinicia solo los scripts propios de la sección. Los scripts globales persisten.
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
          script.onerror = () => {
            console.error('No se pudo cargar el script de sección:', absolute.href);
            resolve();
          };
          document.body.appendChild(script);
        });
      }

      window.scrollTo(0, 0);
      window.dispatchEvent(new CustomEvent('karen:section-changed', { detail: { url: url.href } }));
    } catch (error) {
      // No se recarga el documento como respaldo: hacerlo detendría inevitablemente la música.
      console.error('Navegación interna:', error);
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
    if (!isLocalPage(url)) return;
    if (url.pathname === location.pathname && url.search === location.search) return;

    event.preventDefault();
    navigate(url, true);
  });

  // En atrás/adelante la URL ya cambió; forzamos la carga parcial del destino.
  window.addEventListener('popstate', () => navigate(new URL(location.href), false, true));
})();
