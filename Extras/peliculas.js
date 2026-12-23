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

  let remaining = 2;
  let requestId = 0;
  const limitMessage = "Upsy! Solo dos películas máximo por persona. Si quieres hacer una modificación o aclaración, contacta a la cumpleañera.";

  function setStatus(message, error = false) {
    status.textContent = message;
    status.classList.toggle("is-error", error);
  }

  function request(params) {
    return new Promise((resolve, reject) => {
      const callback = "karenMovieCallback_" + (++requestId);
      const script = document.createElement("script");
      const timer = setTimeout(() => {
        delete window[callback];
        script.remove();
        reject(new Error("La solicitud tardó demasiado. Inténtalo de nuevo."));
      }, 20000);
      window[callback] = data => {
        clearTimeout(timer);
        delete window[callback];
        script.remove();
        resolve(data);
      };
      script.onerror = () => {
        clearTimeout(timer);
        delete window[callback];
        script.remove();
        reject(new Error("No se pudo conectar con la lista de invitados. Inténtalo más tarde."));
      };
      script.src = endpoint + "?" + new URLSearchParams({ ...params, callback, _: Date.now() }).toString();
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

    ["Película", "Plataforma"].forEach(label => {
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
        a.textContent = movie.platform || "Abrir película";
        title.appendChild(a);
      } else title.textContent = movie.title || "";
      platform.textContent = movie.platform || "";

      tr.append(title, platform);
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    listContent.appendChild(table);
  }

  async function loadMovieList() {
    if (!listContent) return;

    listContent.textContent = "Cargando películas sugeridas…";

    try {
      const data = await request({ action: "publicMovieList" });
      if (!data || !data.ok) {
        throw new Error(data && data.error || "No se pudo cargar la lista.");
      }
      renderMovieList(data.movies || []);
    } catch (e) {
      listContent.textContent = e.message || "No se pudo cargar la lista de películas.";
    }
  }

  if (listToggle && listPanel) {
    listToggle.addEventListener("click", async () => {
      const opening = listPanel.hidden;
      listPanel.hidden = !opening;
      listToggle.setAttribute("aria-expanded", String(opening));
      listToggle.textContent = opening
        ? "Ocultar películas sugeridas"
        : "Ver películas sugeridas";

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
    title.type = "url";
    title.maxLength = 500;
    title.placeholder = "Pega el enlace de Netflix o Disney+";
    title.setAttribute("aria-label", "Enlace de Netflix o Disney+");
    const platform = document.createElement("select");
    platform.className = "movie-platform";
    platform.setAttribute("aria-label", "Plataforma");
    platform.innerHTML = '<option value="">Plataforma</option><option value="Disney+">Disney+</option><option value="Netflix">Netflix</option>';
    title.addEventListener("input", () => {
      const host = title.value.trim().toLowerCase();
      platform.value = host.includes("netflix.com") ? "Netflix" : host.includes("disneyplus.com") ? "Disney+" : "";
    });
    row.append(title, platform);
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
      remaining = Math.max(0, 2 - Number(data.savedCount || 0));
      if (listPanel && !listPanel.hidden) await loadMovieList();
      rows.innerHTML = "";
      if (remaining === 0) {
        updateButtons();
        setStatus(limitMessage);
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
    if (!guest.value) {
      remaining = 2;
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
      url: row.querySelector(".movie-title").value.trim(),
      platform: row.querySelector(".movie-platform").value
    })).filter(movie => movie.title || movie.platform);
    if (!name) return setStatus("Selecciona tu nombre de la lista.", true);
    if (!movies.length) return setStatus("Agrega al menos una película antes de guardar.", true);
    if (movies.length > remaining) return setStatus("Solo puedes registrar dos películas en total.", true);
    if (movies.some(movie => !movie.url)) return setStatus("Pega el enlace de cada película.", true);
    if (movies.some(movie => !/^https:\/\/(www\.)?(netflix\.com|disneyplus\.com)(\/|$)/i.test(movie.url))) return setStatus("Usa un enlace de Netflix o Disney+.", true);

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
      remaining = Math.max(0, 2 - Number(data.savedCount || 0));
      rows.innerHTML = "";
      if (remaining === 0) {
        updateButtons();
        setStatus(limitMessage);
      } else {
        addRow();
        setStatus(`¡Guardado! Ya registraste ${data.savedCount} de 2 películas. Puedes volver después para agregar la última.`);
      }
    } catch (e) {
      button.disabled = false;
      $("movie-add").disabled = false;
      setStatus(e.message, true);
    }
  });

  loadGuests();
})();