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
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = Number(localStorage.getItem(MUSIC_VOLUME_KEY) || 0.65);

    let trackIndex = Math.max(0, Math.min(playlist.length - 1, Number(sessionStorage.getItem(MUSIC_TRACK_KEY) || 0)));
    let seeking = false;

    volume.value = String(audio.volume);

    function formatTime(seconds) {
      if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return mins + ':' + String(secs).padStart(2, '0');
    }

    function rememberPosition() {
      sessionStorage.setItem(MUSIC_TRACK_KEY, String(trackIndex));
      if (Number.isFinite(audio.currentTime)) {
        sessionStorage.setItem(MUSIC_TIME_KEY, String(audio.currentTime));
      }
    }

    function renderTrack() {
      const track = playlist[trackIndex];
      title.textContent = track.title;
      artist.textContent = track.artist;
      const sectionPrefix = /\/(Admin|Asistencia|Detalles|Extras|Ingredientes)\//.test(location.pathname) ? '../' : './';
      audio.src = new URL(sectionPrefix + 'assets/music/' + track.file, document.baseURI).href;
      audio.load();
      seek.value = '0';
      current.textContent = '0:00';
      duration.textContent = '0:00';
      playButton.textContent = '▶';
      playButton.setAttribute('aria-label', 'Reproducir');
      message.textContent = 'Presiona reproducir para comenzar.';
      sessionStorage.setItem(MUSIC_TRACK_KEY, String(trackIndex));
      const savedTime = Number(sessionStorage.getItem(MUSIC_TIME_KEY) || 0);
      if (savedTime > 0) {
        audio.addEventListener('loadedmetadata', function restorePosition() {
          audio.removeEventListener('loadedmetadata', restorePosition);
          if (Number.isFinite(audio.duration)) audio.currentTime = Math.min(savedTime, Math.max(0, audio.duration - 1));
        });
      }
    }

    async function playAudio() {
      try {
        await audio.play();
        playButton.textContent = 'Ⅱ';
        playButton.setAttribute('aria-label', 'Pausar');
        message.textContent = 'Reproduciendo música ambiental.';
      } catch (error) {
        message.textContent = 'El navegador bloqueó la reproducción. Presiona reproducir nuevamente.';
      }
    }

    function pauseAudio() {
      audio.pause();
      playButton.textContent = '▶';
      playButton.setAttribute('aria-label', 'Reproducir');
      message.textContent = 'Música en pausa.';
      rememberPosition();
    }

    function changeTrack(direction, autoplay) {
      trackIndex = (trackIndex + direction + playlist.length) % playlist.length;
      sessionStorage.setItem(MUSIC_TIME_KEY, '0');
      renderTrack();
      if (autoplay) playAudio();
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
      if (audio.paused) playAudio();
      else pauseAudio();
    });
    document.getElementById('lofi-prev').addEventListener('click', () => changeTrack(-1, !audio.paused));
    document.getElementById('lofi-next').addEventListener('click', () => changeTrack(1, !audio.paused));

    audio.addEventListener('ended', () => changeTrack(1, true));
    audio.addEventListener('timeupdate', () => {
      if (!seeking && Number.isFinite(audio.duration) && audio.duration > 0) {
        seek.value = String((audio.currentTime / audio.duration) * 100);
        current.textContent = formatTime(audio.currentTime);
        duration.textContent = formatTime(audio.duration);
      }
      rememberPosition();
    });
    audio.addEventListener('loadedmetadata', () => {
      duration.textContent = formatTime(audio.duration);
    });
    audio.addEventListener('error', () => {
      message.textContent = 'No se pudo cargar esta canción. Prueba con la siguiente.';
    });

    seek.addEventListener('input', () => {
      seeking = true;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        current.textContent = formatTime((Number(seek.value) / 100) * audio.duration);
      }
    });
    seek.addEventListener('change', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = (Number(seek.value) / 100) * audio.duration;
        rememberPosition();
      }
      seeking = false;
    });
    volume.addEventListener('input', () => {
      audio.volume = Number(volume.value);
      localStorage.setItem(MUSIC_VOLUME_KEY, String(audio.volume));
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
