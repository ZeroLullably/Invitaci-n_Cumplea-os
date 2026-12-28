/* Navegación interna: cambia de sección sin destruir el documento ni el audio. */
(() => {
  if (window.__karenSpaInstalled) return;
  window.__karenSpaInstalled = true;
  const sharedCss = href => /\/(styles\.css|fonts\.css|karen\.css|tarjetas\.css)$/i.test(new URL(href, location.href).pathname);
  const pageScripts = /\/(admin\.js|peliculas\.js|musica\.js|recetario\.js)$/i;
  async function navigate(url, push = true) {
    const target = new URL(url, location.href);
    if (target.origin !== location.origin) return;
    try {
      const response = await fetch(target.href, { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error('No se pudo cargar la sección.');
      const html = await response.text();
      const nextDoc = new DOMParser().parseFromString(html, 'text/html');
      const nextMain = nextDoc.querySelector('main.page');
      const currentMain = document.querySelector('main.page');
      if (!nextMain || !currentMain) throw new Error('Estructura de página no compatible.');
      currentMain.innerHTML = nextMain.innerHTML;
      document.title = nextDoc.title || document.title;

      // Conserva los estilos globales y sustituye únicamente los propios de la sección.
      document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
        if (!sharedCss(link.href)) link.remove();
      });
      nextDoc.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
        if (!sharedCss(link.href) && ![...document.querySelectorAll('link[rel="stylesheet"]')].some(x => x.href === new URL(link.getAttribute('href'), target).href)) {
          const clone = document.createElement('link');
          clone.rel = 'stylesheet';
          clone.href = new URL(link.getAttribute('href'), target).href;
          document.head.appendChild(clone);
        }
      });

      // Ejecuta solo los módulos propios de la sección; el reproductor y los
      // scripts globales permanecen vivos y no se inicializan por segunda vez.
      for (const oldScript of nextDoc.querySelectorAll('script[src]')) {
        const src = new URL(oldScript.getAttribute('src'), target);
        if (!pageScripts.test(src.pathname)) continue;
        await new Promise(resolve => {
          const script = document.createElement('script');
          script.src = src.href;
          script.onload = resolve;
          script.onerror = resolve;
          document.body.appendChild(script);
        });
      }
      if (push) history.pushState({ spa: true }, '', target.href);
      window.scrollTo(0, 0);
    } catch (error) {
      // No se fuerza una navegación completa: hacerlo destruiría el elemento
      // Audio persistente y detendría la música. Se conserva la sección actual.
      console.error('No se pudo cambiar de sección sin recargar la página.', error);
      const status = document.getElementById('navigation-status');
      if (status) status.textContent = 'No se pudo cargar esta sección. Inténtalo de nuevo.';
    }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('nav a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target) return;
    const target = new URL(link.href, location.href);
    if (target.origin !== location.origin) return;
    event.preventDefault();
    navigate(target.href, true);
  });
  window.addEventListener('popstate', () => navigate(location.href, false));
})();
