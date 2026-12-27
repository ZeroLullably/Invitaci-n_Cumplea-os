/* Preferencias visuales y reproductor ambiental global. */
(function () {
  const STORAGE_KEY = 'karenInvitationTheme';
  const MUSIC_TRACK_KEY = 'karenLofiTrack';
  const MUSIC_TIME_KEY = 'karenLofiTime';
  const MUSIC_VOLUME_KEY = 'karenLofiVolume';
  const root = document.documentElement;

  const playlist = [
    { file: 'lofi-01.mp3', title: 'Chill Vlog Beats', artist: 'Alex Morgan' },
    { file: 'lofi-02.mp3', title: 'Midnight Club', artist: 'Alex Morgan' },
    { file: 'lofi-03.mp3', title: 'Lofi Music', artist: 'BleskSound' },
    { file: 'lofi-04.mp3', title: 'Lofi Beats Instrumental', artist: 'Sub Clair' },
    { file: 'lofi-05.mp3', title: 'Lofi Vlog', artist: 'Sub Clair' },
    { file: 'lofi-06.mp3', title: 'Abstract Lofi', artist: 'Zephira Music' },
    { file: 'lofi-07.mp3', title: 'Lofi Pop', artist: 'Zephira Music' },
    { file: 'lofi-08.mp3', title: 'Lofi Reel', artist: 'Zephira Music' },
    { file: 'lofi-09.mp3', title: 'Tokyo Lofi', artist: 'Zephira Music' }
  ];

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
      <section class="lofi-player" id="lofi-player" aria-label="Reproductor de música" hidden>
        <div class="lofi-player-heading">
          <div>
            <span class="lofi-eyebrow">MÚSICA AMBIENTAL</span>
            <strong>Un rinconcito lofi</strong>
          </div>
          <button type="button" class="lofi-close" id="lofi-close" aria-label="Cerrar reproductor">×</button>
        </div>
        <div class="lofi-track">
          <div class="lofi-disc" aria-hidden="true">♫</div>
          <div class="lofi-track-info">
            <strong id="lofi-title">Chill Vlog Beats</strong>
            <span id="lofi-artist">Alex Morgan</span>
          </div>
        </div>
        <div class="lofi-progress-wrap">
          <input id="lofi-seek" class="lofi-seek" type="range" min="0" max="100" value="0" step="0.1" aria-label="Posición de la canción">
          <div class="lofi-times"><span id="lofi-current">0:00</span><span id="lofi-duration">0:00</span></div>
        </div>
        <div class="lofi-controls">
          <button type="button" id="lofi-prev" aria-label="Canción anterior" title="Anterior">|◀</button>
          <button type="button" id="lofi-play" class="lofi-play" aria-label="Reproducir">▶</button>
          <button type="button" id="lofi-next" aria-label="Siguiente canción" title="Siguiente">▶|</button>
        </div>
        <div class="lofi-volume-row">
          <span aria-hidden="true">♪</span>
          <input id="lofi-volume" type="range" min="0" max="1" value="0.65" step="0.01" aria-label="Volumen">
          <span class="lofi-volume-label">Volumen</span>
        </div>
        <p class="lofi-message" id="lofi-message" role="status">Presiona reproducir para comenzar.</p>
      </section>
      <div class="personalization-options" id="personalization-options" hidden>
        <button type="button" class="personalization-option" id="personalization-music" aria-expanded="false" aria-controls="lofi-player">Música <span>Reproductor ambiental</span></button>
        <button type="button" class="personalization-option" id="personalization-mode">Oscuro</button>
      </div>
      <button type="button" class="personalization-toggle" id="personalization-toggle" aria-expanded="false" aria-controls="personalization-options">Personalización</button>
    `;
    document.body.appendChild(widget);

    const toggle = document.getElementById('personalization-toggle');
    const options = document.getElementById('personalization-options');
    const musicButton = document.getElementById('personalization-music');
    const player = document.getElementById('lofi-player');
    const playButton = document.getElementById('lofi-play');
    const title = document.getElementById('lofi-title');
    const artist = document.getElementById('lofi-artist');
    const seek = document.getElementById('lofi-seek');
    const current = document.getElementById('lofi-current');
    const duration = document.getElementById('lofi-duration');
    const volume = document.getElementById('lofi-volume');
    const message = document.getElementById('lofi-message');
    const channel = ('BroadcastChannel' in window) ? new BroadcastChannel('zero-lullably-persistent-music') : null;
    const sectionPrefix = /\/(Admin|Asistencia|Detalles|Extras|Ingredientes)\//.test(location.pathname) ? '../' : './';
    const playerUrl = new URL(sectionPrefix + 'reproductor.html', document.baseURI);
    let playerWindow = null;
    let trackIndex = Math.max(0, Math.min(playlist.length - 1, Number(localStorage.getItem(MUSIC_TRACK_KEY) || 0)));
    let isPlaying = false;
    let seeking = false;

    volume.value = localStorage.getItem(MUSIC_VOLUME_KEY) || '0.65';

    function formatTime(seconds) {
      if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
      return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
    }

    function sendCommand(type, extra = {}) {
      const messageData = { type, ...extra };
      if (channel) channel.postMessage(messageData);
      try {
        if (playerWindow && !playerWindow.closed && playerWindow.lofiPersistentCommand) {
          playerWindow.lofiPersistentCommand(messageData);
        }
      } catch (_) {}
    }

    function openPersistentPlayer(autoplay = false, initialCommand = '') {
      try {
        const params = new URLSearchParams();
        if (autoplay) params.set('autoplay', '1');
        if (initialCommand) params.set('cmd', initialCommand);
        playerWindow = window.open(playerUrl.href + (params.toString() ? '?' + params.toString() : ''), 'ZeroLullablyPersistentMusic', 'popup=yes,width=390,height=360,resizable=yes');
      } catch (_) { playerWindow = null; }
      if (!playerWindow) {
        message.textContent = 'Permite las ventanas emergentes para mantener la música entre secciones.';
        return false;
      }
      message.textContent = 'Reproductor independiente abierto. Déjalo abierto al cambiar de sección.';
      return true;
    }

    function updatePlayerState(state) {
      if (!state) return;
      if (Number.isInteger(state.trackIndex)) trackIndex = Math.max(0, Math.min(playlist.length - 1, state.trackIndex));
      const track = playlist[trackIndex];
      title.textContent = track.title;
      artist.textContent = track.artist;
      isPlaying = !!state.playing;
      playButton.textContent = isPlaying ? 'Ⅱ' : '▶';
      playButton.setAttribute('aria-label', isPlaying ? 'Pausar' : 'Reproducir');
      if (Number.isFinite(state.currentTime)) current.textContent = formatTime(state.currentTime);
      if (Number.isFinite(state.duration)) {
        duration.textContent = formatTime(state.duration);
        if (!seeking && state.duration > 0) seek.value = String((state.currentTime / state.duration) * 100);
      }
      if (Number.isFinite(state.volume)) volume.value = String(state.volume);
      message.textContent = state.message || (isPlaying ? 'Reproduciendo música ambiental.' : 'El reproductor independiente está en pausa.');
      localStorage.setItem(MUSIC_TRACK_KEY, String(trackIndex));
    }

    if (channel) channel.addEventListener('message', event => {
      if (event.data?.type === 'STATE') updatePlayerState(event.data.state);
    });

    try {
      if (localStorage.getItem('karenLofiPopupActive') === 'true') {
        playerWindow = window.open('', 'ZeroLullablyPersistentMusic');
        if (playerWindow && playerWindow.location.href === 'about:blank') { playerWindow.close(); playerWindow = null; }
        if (playerWindow) sendCommand('GET_STATE');
      }
    } catch (_) {}

    function renderTrack() {
      const track = playlist[trackIndex];
      title.textContent = track.title;
      artist.textContent = track.artist;
      seek.value = '0'; current.textContent = '0:00'; duration.textContent = '0:00';
      localStorage.setItem(MUSIC_TRACK_KEY, String(trackIndex));
    }

    toggle.addEventListener('click', () => {
      const open = options.hidden;
      options.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
    });

    musicButton.addEventListener('click', () => {
      const open = player.hidden;
      player.hidden = !open;
      musicButton.setAttribute('aria-expanded', String(open));
      options.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
    });

    document.getElementById('lofi-close').addEventListener('click', () => {
      player.hidden = true;
      musicButton.setAttribute('aria-expanded', 'false');
    });

    document.getElementById('personalization-mode').addEventListener('click', () => {
      applyTheme(root.classList.contains('theme-dark') ? 'light' : 'dark');
    });

    playButton.addEventListener('click', () => {
      if (!playerWindow || playerWindow.closed) {
        try { playerWindow = window.open('', 'ZeroLullablyPersistentMusic'); if (playerWindow && playerWindow.location.href === 'about:blank') { playerWindow.close(); playerWindow = null; } } catch (_) { playerWindow = null; }
        if (!playerWindow) openPersistentPlayer(true); else sendCommand(isPlaying ? 'PAUSE' : 'PLAY');
        return;
      }
      sendCommand(isPlaying ? 'PAUSE' : 'PLAY');
    });
    document.getElementById('lofi-prev').addEventListener('click', () => {
      if (!playerWindow || playerWindow.closed) { openPersistentPlayer(false, 'PREV'); return; }
      sendCommand('PREV');
    });
    document.getElementById('lofi-next').addEventListener('click', () => {
      if (!playerWindow || playerWindow.closed) { openPersistentPlayer(false, 'NEXT'); return; }
      sendCommand('NEXT');
    });

    seek.addEventListener('input', () => { seeking = true; });
    seek.addEventListener('change', () => {
      sendCommand('SEEK', { percent: Number(seek.value) });
      seeking = false;
    });
    volume.addEventListener('input', () => {
      const value = Number(volume.value);
      localStorage.setItem(MUSIC_VOLUME_KEY, String(value));
      sendCommand('VOLUME', { volume: value });
    });
    document.addEventListener('click', (event) => {
      if (!widget.contains(event.target) && !options.hidden) {
        options.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (!player.hidden) {
          player.hidden = true;
          musicButton.setAttribute('aria-expanded', 'false');
        } else if (!options.hidden) {
          options.hidden = true;
          toggle.setAttribute('aria-expanded', 'false');
          toggle.focus();
        }
      }
    });

    renderTrack();
    applyTheme(root.classList.contains('theme-dark') ? 'dark' : 'light');
  }

  applyTheme(localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light');
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildPanel, { once: true });
  } else {
    buildPanel();
  }
})();
