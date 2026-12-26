/* Sugerencias de películas: máximo dos registros por persona. */
(() => {
  const endpoint = window.KAREN_CONFIG && window.KAREN_CONFIG.SCRIPT_URL;
  const $ = id => document.getElementById(id);
  const rows = $("movie-rows"), status = $("movie-status"), guest = $("movie-guest");
  const listToggle = $("movie-list-toggle");
  const listPanel = $("movie-list-panel");
  const listContent = $("movie-list-content");
  if (!rows || !$("movie-submit") || !guest) return;
  if (!endpoint) {
    guest.innerHTML = '<option value="">No se configuró la conexión</option>';
    if (status) status.textContent = "No se encontró la URL de conexión. Revisa config.js.";
    return;
  }

  // Lee el estado actual de conexión en cada render (no solo al cargar el documento).
  function remoteConnectionActive() {
    if (window.ELIZA_REMOTE_MODE === true) return true;
    try { return sessionStorage.getItem("karen-remote-session-active") === "1"; }
    catch (_) { return false; }
  }
  function normalizeGuestName(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ").trim().toLocaleLowerCase("es");
  }
  function targetGuestName() {
    let name = "";
    try { name = sessionStorage.getItem("karen-target-guest-name") || ""; } catch (_) {}
    if (!name) name = window.ELIZA_TARGET_SESSION_NAME || "";
    if (!name) {
      try {
        name = sessionStorage.getItem("karen-target-session-name") ||
          (sessionStorage.getItem("karen-target-session-label") || "").split(" · ")[0];
      } catch (_) {}
    }
    return String(name || "").trim();
  }

  let remaining = 2;
  let currentLimit = 2;
  let requestId = 0;
  let movieListLoading = false;
  let lastMovieListSnapshot = "";
  const limitMessage = () => `Upsy! Solo ${currentLimit} películas máximo por persona. Si quieres hacer una modificación o aclaración, contacta a la cumpleañera.`;

  function setStatus(message, error = false) {
    status.textContent = message;
    status.classList.toggle("is-error", error);
  }

  // Para acciones que modifican la hoja usamos JSON directo con fetch.
  // Apps Script puede redirigir a script.googleusercontent.com; fetch sigue
  // esa redirección y lee la respuesta JSON sin depender de callbacks globales.
  async function requestJson(params) {
    const query = new URLSearchParams({ ...params, _: Date.now() });
    const response = await fetch(endpoint + "?" + query.toString(), {
      method: "GET",
      mode: "cors",
      cache: "no-store",
      redirect: "follow",
      credentials: "omit"
    });
    if (!response.ok) {
      throw new Error(`El servidor respondió con HTTP ${response.status}.`);
    }
    let data;
    try {
      data = await response.json();
    } catch (_) {
      throw new Error("Apps Script no devolvió una respuesta JSON válida.");
    }
    return data;
  }

  function request(params) {
    return new Promise((resolve, reject) => {
      const callback = "karenMovieCallback_" + (++requestId) + "_" + Date.now();
      const script = document.createElement("script");
      let settled = false;
      let timer;

      // Si Apps Script responde después del tiempo límite, conserva un callback
      // vacío temporalmente. Así una respuesta tardía no provoca
      // "karenMovieCallback_X is not defined" en la consola.
      function cleanup(removeCallback = true) {
        clearTimeout(timer);
        script.onerror = null;
        script.remove();
        if (removeCallback) delete window[callback];
      }

      window[callback] = data => {
        if (settled) return;
        settled = true;
        cleanup(true);
        resolve(data);
      };

      timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup(false);
        window[callback] = function lateMovieResponseNoop() {};
        setTimeout(() => { delete window[callback]; }, 120000);
        reject(new Error("La solicitud tardó más de lo esperado. Comprueba tu conexión e inténtalo de nuevo."));
      }, 30000);

      script.onerror = () => {
        if (settled) return;
        settled = true;
        cleanup(true);
        reject(new Error("No se pudo cargar la respuesta del servidor. Inténtalo más tarde."));
      };

      const query = new URLSearchParams({ ...params, callback, _: Date.now() });
      script.src = endpoint + "?" + query.toString();
      document.body.appendChild(script);
    });
  }

  function renderMovieList(movies) {
    if (!listContent) return;

    listContent.innerHTML = "";

    if (!movies || !movies.length) {
      const empty = document.createElement("p");
      empty.className = "movie-list-empty";
      empty.textContent = "Todavía no hay películas sugeridas. ¡Puedes ser la primera persona en agregar una!";
      listContent.appendChild(empty);
      return;
    }

    const table = document.createElement("table");
    table.className = "movie-list-table";

    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");

    const canModerate = remoteConnectionActive() && !!targetGuestName();
    const headers = canModerate ? ["Película", "Plataforma", "Acción"] : ["Película", "Plataforma"];
    headers.forEach(label => {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = label;
      headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    movies.forEach(movie => {
      const tr = document.createElement("tr");
      const title = document.createElement("td");
      const platform = document.createElement("td");

      if (movie.url) {
        const a = document.createElement("a");
        a.href = movie.url; a.target = "_blank"; a.rel = "noopener noreferrer";
        a.textContent = movie.title || "Abrir película";
        title.appendChild(a);
      } else title.textContent = movie.title || "";
      platform.textContent = movie.platform || "";
      if (canModerate && normalizeGuestName(movie.name) === normalizeGuestName(targetGuestName())) {
        const actions = document.createElement("td");
        const remove = document.createElement("button");
        remove.type = "button"; remove.className = "karen-suggestion-delete"; remove.textContent = "Eliminar película";
        remove.addEventListener("click", async () => {
          if (!confirm(`¿Eliminar “${movie.title}” sugerida por ${movie.name}?`)) return;
          remove.disabled = true;
          try {
            const result = await requestJson({ action: "deleteMovieSuggestion", row: movie.row, name: movie.name, code: "KarenProyect01" });
            if (!result || !result.ok) throw new Error(result && result.error || "No se pudo eliminar.");
            if (typeof window.elizaPlayLocalTease === "function") window.elizaPlayLocalTease("¡Ups! Esa película desapareció. Jijiji.");
            if (remoteConnectionActive() && typeof window.elizaSendRemoteAction === "function") window.elizaSendRemoteAction("burlarse", "¡Ups! Esa película desapareció. Jijiji.");
            if (remoteConnectionActive() && typeof window.elizaSendRemoteList === "function") window.elizaSendRemoteList("movie", true);
            await loadMovieList();
          } catch (error) { remove.disabled = false; alert(error.message || "No se pudo eliminar la película."); }
        });
        actions.appendChild(remove); tr.append(title, platform, actions);
      } else tr.append(title, platform);
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    listContent.appendChild(table);
  }

  async function loadMovieList(options = {}) {
    if (!listContent || movieListLoading) return;
    const silent = options.silent === true;
    movieListLoading = true;
    if (!silent && !lastMovieListSnapshot) listContent.textContent = "Cargando películas sugeridas…";
    try {
      const data = await request({ action: "publicMovieList" });
      if (!data || !data.ok) throw new Error(data && data.error || "No se pudo cargar la lista.");
      const movies = data.movies || [];
      const snapshot = JSON.stringify(movies);
      // En las actualizaciones periódicas no reconstruye la tabla si nada cambió.
      if (snapshot !== lastMovieListSnapshot) {
        lastMovieListSnapshot = snapshot;
        renderMovieList(movies);
      }
    } catch (e) {
      // Una actualización silenciosa no debe borrar una lista que ya se mostró.
      if (!silent) listContent.textContent = e.message || "No se pudo cargar la lista de películas.";
    } finally {
      movieListLoading = false;
    }
  }

  // Al entrar o salir de una sesión remota, reconstruye la tabla para añadir
  // o retirar inmediatamente la columna de acciones.
  window.addEventListener("eliza:remote-mode-change", () => {
    if (listPanel && !listPanel.hidden) loadMovieList();
  });

  // La otra sesión no envía un evento cuando guarda una película. Actualizamos
  // la lista periódicamente mientras Karen está conectada y el panel está abierto.
  window.setInterval(() => {
    if (listPanel && !listPanel.hidden && remoteConnectionActive()) loadMovieList({ silent: true });
  }, 5000);

  if (listToggle && listPanel) {
    listToggle.addEventListener("click", async () => {
      const opening = listPanel.hidden;
      listPanel.hidden = !opening;
      listToggle.setAttribute("aria-expanded", String(opening));
      listToggle.textContent = opening
        ? "Ocultar películas sugeridas"
        : "Ver películas sugeridas";

      if (opening) await loadMovieList();
      if (window.ELIZA_REMOTE_MODE && typeof window.elizaSendRemoteList === "function") window.elizaSendRemoteList("movie", opening);
    });
    window.addEventListener("eliza:remote-list", async event => {
      if (!event.detail || event.detail.kind !== "movie") return;
      const opening = event.detail.visible === true;
      listPanel.hidden = !opening; listToggle.setAttribute("aria-expanded", String(opening));
      listToggle.textContent = opening ? "Ocultar películas sugeridas" : "Ver películas sugeridas";
      if (opening) await loadMovieList();
    });
  }

  function updateButtons() {
    const count = rows.querySelectorAll(".movie-row").length;
    $("movie-add").disabled = remaining <= 0 || count >= remaining;
    $("movie-submit").disabled = remaining <= 0;
  }

  function addRow() {
    if (rows.querySelectorAll(".movie-row").length >= remaining) return;
    const row = document.createElement("div");
    row.className = "movie-row";
    const title = document.createElement("input");
    title.className = "movie-title";
    const name = document.createElement("input");
    name.className = "movie-name";
    name.type = "text";
    name.maxLength = 160;
    name.placeholder = "Nombre de la película";
    name.setAttribute("aria-label", "Nombre de la película");
    title.type = "url";
    title.maxLength = 500;
    title.placeholder = "Pega el enlace de Netflix o Disney+";
    title.setAttribute("aria-label", "Enlace de Netflix o Disney+");
    row.append(name, title);
    rows.appendChild(row);
    updateButtons();
  }

  async function checkQuota(name) {
    $("movie-submit").disabled = true;
    $("movie-add").disabled = true;
    setStatus("Consultando tus sugerencias guardadas…");
    try {
      const data = await request({ action: "movieQuota", name });
      if (!data || !data.ok) throw new Error(data && data.error || "No se pudo consultar tu límite.");
      currentLimit = Number(data.limit || currentLimit);
      remaining = Math.max(0, currentLimit - Number(data.savedCount || 0));
      if (listPanel && !listPanel.hidden) await loadMovieList();
      rows.innerHTML = "";
      if (remaining === 0) {
        updateButtons();
        setStatus(limitMessage());
      } else {
        addRow();
        setStatus(`Te ${remaining === 1 ? "queda" : "quedan"} ${remaining} ${remaining === 1 ? "película" : "películas"} por sugerir. Puedes guardar ahora o regresar después para completar tu límite.`);
      }
    } catch (e) {
      remaining = 0;
      rows.innerHTML = "";
      updateButtons();
      setStatus(e.message, true);
    }
  }

  async function loadGuests() {
    try {
      const data = await request({ action: "movieGuests" });
      if (!data || !data.ok) throw new Error(data && data.error || "No se pudieron cargar los invitados.");
      guest.innerHTML = '<option value="">Selecciona tu nombre</option>';
      (data.guests || []).forEach(name => {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        guest.appendChild(option);
      });
      if (!(data.guests || []).length) setStatus("La conexión respondió, pero no encontró confirmaciones. Revisa la pestaña y las columnas B y C de respuestas.", true);
      else setStatus("Selecciona tu nombre para consultar cuántas sugerencias te quedan.");
    } catch (e) {
      guest.innerHTML = '<option value="">No se pudieron cargar los nombres</option>';
      setStatus(e.message, true);
    }
  }

  guest.addEventListener("change", () => {
    window.dispatchEvent(new CustomEvent("karen:guest-name", { detail: { name: guest.value || "" } }));
    if (!guest.value) {
      remaining = currentLimit;
      rows.innerHTML = "";
      addRow();
      setStatus("Selecciona tu nombre para consultar cuántas sugerencias te quedan.");
      return;
    }
    checkQuota(guest.value);
  });

  $("movie-add").addEventListener("click", addRow);

  $("movie-submit").addEventListener("click", async () => {
    const name = guest.value;
    const movies = [...rows.querySelectorAll(".movie-row")].map(row => ({
      title: row.querySelector(".movie-name").value.trim(),
      url: row.querySelector(".movie-title").value.trim()
    })).filter(movie => movie.title || movie.url);
    if (!name) return setStatus("Selecciona tu nombre de la lista.", true);
    if (!movies.length) return setStatus("Agrega al menos una película antes de guardar.", true);
    if (movies.some(movie => !movie.title)) return setStatus("Escribe el nombre de cada película.", true);
    if (movies.some(movie => !movie.url)) return setStatus("Pega el enlace de cada película.", true);
    if (movies.length > remaining) return setStatus(`Solo puedes registrar ${currentLimit} películas en total.`, true);
    if (movies.some(movie => {
      try {
        const parsed = new URL(movie.url);
        const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
        return parsed.protocol !== "https:" ||
          !(host === "netflix.com" || host.endsWith(".netflix.com") ||
            host === "disneyplus.com" || host.endsWith(".disneyplus.com"));
      } catch (_) { return true; }
    })) return setStatus("Coloca un enlace válido de una película de Netflix o Disney+.", true);

    const button = $("movie-submit");
    button.disabled = true;
    $("movie-add").disabled = true;
    setStatus("Guardando tus sugerencias…");
    try {
      const data = await request({
        action: "submitMovieSuggestions",
        name,
        movies: encodeURIComponent(JSON.stringify(movies))
      });
      if (!data || !data.ok) throw new Error(data && data.error || "No se pudieron guardar las sugerencias.");
      currentLimit = Number(data.limit || currentLimit);
      remaining = Math.max(0, currentLimit - Number(data.savedCount || 0));
      rows.innerHTML = "";
      if (remaining === 0) {
        updateButtons();
        setStatus(limitMessage());
      } else {
        addRow();
        setStatus(`¡Guardado! Ya registraste ${data.savedCount} de ${currentLimit} películas. Puedes volver después para agregar más.`);
      }
    } catch (e) {
      button.disabled = false;
      $("movie-add").disabled = false;
      setStatus(e.message, true);
    }
  });

  loadGuests();
})();