/* Preferencias visuales locales: tema claro/oscuro y panel de personalización. */
(function () {
  const STORAGE_KEY = 'karenInvitationTheme';
  const root = document.documentElement;
  const dark = localStorage.getItem(STORAGE_KEY) === 'dark';

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    root.classList.toggle('theme-dark', isDark);
    const modeButton = document.getElementById('personalization-mode');
    if (modeButton) {
      modeButton.textContent = isDark ? 'Claro' : 'Oscuro';
      modeButton.setAttribute('aria-label', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    }
    localStorage.setItem(STORAGE_KEY, isDark ? 'dark' : 'light');
  }

  function buildPanel() {
    if (document.getElementById('personalization-widget')) return;
    const widget = document.createElement('aside');
    widget.id = 'personalization-widget';
    widget.className = 'personalization-widget';
    widget.innerHTML = `
      <div class="personalization-options" id="personalization-options" hidden>
        <button type="button" class="personalization-option" id="personalization-music" disabled aria-disabled="true">Música <span>Próximamente</span></button>
        <button type="button" class="personalization-option" id="personalization-mode">Oscuro</button>
      </div>
      <button type="button" class="personalization-toggle" id="personalization-toggle" aria-expanded="false" aria-controls="personalization-options">Personalización</button>
    `;
    document.body.appendChild(widget);

    const toggle = document.getElementById('personalization-toggle');
    const options = document.getElementById('personalization-options');
    toggle.addEventListener('click', () => {
      const open = options.hidden;
      options.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.getElementById('personalization-mode').addEventListener('click', () => {
      applyTheme(root.classList.contains('theme-dark') ? 'light' : 'dark');
    });
    document.addEventListener('click', (event) => {
      if (!widget.contains(event.target) && !options.hidden) {
        options.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !options.hidden) {
        options.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
    applyTheme(root.classList.contains('theme-dark') ? 'dark' : 'light');
  }

  applyTheme(dark ? 'dark' : 'light');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildPanel, { once: true });
  else buildPanel();
})();
