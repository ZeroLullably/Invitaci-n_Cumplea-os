/* Reproductor ambiental integrado: el elemento de audio vive en el documento persistente. */
(function () {
  const STORAGE_KEY = 'karenInvitationTheme';
  const TRACK_KEY = 'karenLofiTrack';
  const VOLUME_KEY = 'karenLofiVolume';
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
  const base = new URL('./', document.querySelector('script[src*="personalizacion.js"]')?.src || location.href);
  const audio = new Audio();
  audio.preload = 'auto';
  audio.volume = Math.max(0, Math.min(1, Number(localStorage.getItem(VOLUME_KEY) || 0.65)));
  let index = Math.max(0, Math.min(playlist.length - 1, Number(localStorage.getItem(TRACK_KEY) || 0)));
  let seeking = false;

  function applyTheme(theme) {
    const dark = theme === 'dark';
    root.classList.toggle('theme-dark', dark);
    const button = document.getElementById('personalization-mode');
    if (button) button.textContent = dark ? 'Claro' : 'Oscuro';
    localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light');
  }
  function time(value) {
    if (!Number.isFinite(value) || value < 0) return '0:00';
    return Math.floor(value / 60) + ':' + String(Math.floor(value % 60)).padStart(2, '0');
  }
  function loadTrack(autoplay) {
    const track = playlist[index];
    audio.src = new URL('assets/music/' + track.file, base).href;
    localStorage.setItem(TRACK_KEY, String(index));
    const title = document.getElementById('lofi-title');
    const artist = document.getElementById('lofi-artist');
    if (title) title.textContent = track.title;
    if (artist) artist.textContent = track.artist;
    if (autoplay) audio.play().catch(() => {
      const msg = document.getElementById('lofi-message');
      if (msg) msg.textContent = 'Presiona reproducir para iniciar la música.';
    });
  }
  function update() {
    const play = document.getElementById('lofi-play');
    const current = document.getElementById('lofi-current');
    const duration = document.getElementById('lofi-duration');
    const seek = document.getElementById('lofi-seek');
    const msg = document.getElementById('lofi-message');
    if (play) { play.textContent = audio.paused ? '▶' : 'Ⅱ'; play.setAttribute('aria-label', audio.paused ? 'Reproducir' : 'Pausar'); }
    if (current) current.textContent = time(audio.currentTime);
    if (duration) duration.textContent = time(audio.duration);
    if (seek && !seeking && Number.isFinite(audio.duration) && audio.duration > 0) seek.value = String(audio.currentTime / audio.duration * 100);
    if (msg) msg.textContent = audio.paused ? 'Presiona reproducir para comenzar.' : 'Reproduciendo música ambiental. Puedes cambiar de sección sin interrumpirla.';
  }
  function buildPanel() {
    if (document.getElementById('personalization-widget')) return;
    const widget = document.createElement('aside');
    widget.id = 'personalization-widget';
    widget.className = 'personalization-widget';
    widget.innerHTML = `
      <section class="lofi-player" id="lofi-player" aria-label="Reproductor de música" hidden>
        <div class="lofi-player-heading"><div><span class="lofi-eyebrow">MÚSICA AMBIENTAL</span><strong>Un rinconcito lofi</strong></div><button type="button" class="lofi-close" id="lofi-close" aria-label="Cerrar reproductor">×</button></div>
        <div class="lofi-track"><div class="lofi-disc" aria-hidden="true">♫</div><div class="lofi-track-info"><strong id="lofi-title"></strong><span id="lofi-artist"></span></div></div>
        <div class="lofi-progress-wrap"><input id="lofi-seek" class="lofi-seek" type="range" min="0" max="100" value="0" step="0.1" aria-label="Posición de la canción"><div class="lofi-times"><span id="lofi-current">0:00</span><span id="lofi-duration">0:00</span></div></div>
        <div class="lofi-controls"><button type="button" id="lofi-prev" aria-label="Canción anterior">|◀</button><button type="button" id="lofi-play" class="lofi-play" aria-label="Reproducir">▶</button><button type="button" id="lofi-next" aria-label="Siguiente canción">▶|</button></div>
        <div class="lofi-volume-row"><span aria-hidden="true">♪</span><input id="lofi-volume" type="range" min="0" max="1" step="0.01" aria-label="Volumen"><span class="lofi-volume-label">Volumen</span></div>
        <p class="lofi-message" id="lofi-message" role="status">Presiona reproducir para comenzar.</p>
      </section>
      <div class="personalization-options" id="personalization-options" hidden><button type="button" class="personalization-option" id="personalization-music" aria-expanded="false" aria-controls="lofi-player">Música <span>Reproductor ambiental</span></button><button type="button" class="personalization-option" id="personalization-mode">Oscuro</button></div>
      <button type="button" class="personalization-toggle" id="personalization-toggle" aria-expanded="false" aria-controls="personalization-options">Personalización</button>`;
    document.body.appendChild(widget);
    const $ = id => document.getElementById(id);
    const options = $('personalization-options'), player = $('lofi-player'), toggle = $('personalization-toggle'), music = $('personalization-music');
    toggle.addEventListener('click', () => { options.hidden = !options.hidden; toggle.setAttribute('aria-expanded', String(!options.hidden)); });
    music.addEventListener('click', () => { player.hidden = !player.hidden; music.setAttribute('aria-expanded', String(!player.hidden)); options.hidden = true; toggle.setAttribute('aria-expanded','false'); });
    $('lofi-close').addEventListener('click', () => { player.hidden = true; music.setAttribute('aria-expanded','false'); });
    $('personalization-mode').addEventListener('click', () => applyTheme(root.classList.contains('theme-dark') ? 'light' : 'dark'));
    $('lofi-play').addEventListener('click', () => audio.paused ? (audio.src || loadTrack(false), audio.play().catch(update)) : audio.pause());
    $('lofi-prev').addEventListener('click', () => { index = (index - 1 + playlist.length) % playlist.length; loadTrack(!audio.paused); });
    $('lofi-next').addEventListener('click', () => { index = (index + 1) % playlist.length; loadTrack(!audio.paused); });
    $('lofi-seek').addEventListener('input', () => { seeking = true; });
    $('lofi-seek').addEventListener('change', e => { if (Number.isFinite(audio.duration)) audio.currentTime = audio.duration * Number(e.target.value) / 100; seeking = false; update(); });
    $('lofi-volume').value = String(audio.volume);
    $('lofi-volume').addEventListener('input', e => { audio.volume = Number(e.target.value); localStorage.setItem(VOLUME_KEY, String(audio.volume)); });
    document.addEventListener('click', e => { if (!widget.contains(e.target) && !options.hidden) { options.hidden = true; toggle.setAttribute('aria-expanded','false'); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { player.hidden = true; options.hidden = true; toggle.setAttribute('aria-expanded','false'); music.setAttribute('aria-expanded','false'); } });
    applyTheme(localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light');
    loadTrack(false);
    update();
  }
  audio.addEventListener('timeupdate', update);
  audio.addEventListener('loadedmetadata', update);
  audio.addEventListener('play', update);
  audio.addEventListener('pause', update);
  audio.addEventListener('ended', () => { index = (index + 1) % playlist.length; loadTrack(true); });
  applyTheme(localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildPanel, { once: true }); else buildPanel();
  window.KarenLofiAudio = audio;
})();
