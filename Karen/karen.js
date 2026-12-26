(() => {
  "use strict";

  const ACCESS_CODE = "KarenProyect01";
  const ADMIN_CODE = "Eli0102";
  const PREVIEW_CODE = "Prueba348";
  const base = new URL("./", document.currentScript.src);
  // karen.js siempre vive en /Karen/, así que su carpeta padre es la raíz del sitio.
  const siteRoot = new URL("../", base);
  const expression = name => new URL(`assets/expressions/${name}.png`, base).href;
  const navFaces = {
    "inicio": { face: "welcome", message: "¡Bienvenida!" },
    "detalles": { face: "details", message: "¿Ya revisaste todos los detalles?" },
    "asistencia": { face: "sparkle", message: "¡Qué emoción que puedas venir!" },
    "extras": { face: "extras", message: "Aquí hay cosas interesantes..." },
    "ingredientes": { face: "ingredients", message: "Mmm... ¿qué prepararemos?" }
  };

  const actions = {
    burlarse: { face: "tease", message: "¡JA! ¡Te vi!" },
    saludar: { face: "greet", message: "¡Holiiii! ¡Qué gusto verte!" },
    sonreir: { face: "content", message: "Jejeje. Todo está precioso." },
    enojarse: { face: "angry", message: "¡OYE! ¡Eso no se hace!" },
    llorar: { face: "crying", message: "Buaaa... ¡necesito un abrazo!" },
    nervios: { face: "embarrassed", message: "E-esto... ¿qué está pasando?" }
  };

  const widget = document.createElement("div");
  widget.id = "eliza-widget";
  widget.innerHTML = `
    <div id="eliza-popover" aria-live="polite" aria-hidden="true">
      <div class="eliza-stage" aria-hidden="true"></div>
      <div id="eliza-speech">¡Holiii! ¿Qué vamos a hacer hoy?</div>
      <div id="eliza-menu" class="eliza-menu">
        <button type="button" id="eliza-codes-open">Códigos</button>
        <button type="button" id="eliza-messages-open">Hablar con Karen</button>
      </div>
      <form id="eliza-login" autocomplete="off" hidden>
        <label for="eliza-code">Acceso privado. ¿Qué código tienes?</label>
        <div class="eliza-login-row">
          <input id="eliza-code" type="password" placeholder="Código de acceso" autocomplete="off" required>
          <button type="submit">Entrar</button>
        </div>
        <p id="eliza-login-error" role="alert"></p>
        <p class="eliza-login-hint">Karen · Administración · Prueba de ingredientes</p>
      </form>
      <section id="eliza-chat" hidden aria-label="Mensajes para Karen">
        <p class="eliza-panel-title">Un mensajito para Karen</p>
        <div id="eliza-chat-list" class="eliza-chat-list" aria-live="polite"><p class="eliza-chat-empty">Todavía no hay mensajes. ¡Sé la primera persona en escribir!</p></div>
        <form id="eliza-chat-form" class="eliza-chat-form">
          <textarea id="eliza-chat-input" maxlength="500" rows="3" placeholder="Escribe lo que quieras decirle a Karen…" required></textarea>
          <button type="submit">Enviar mensaje</button>
        </form>
        <p id="eliza-chat-status" class="eliza-chat-status" aria-live="polite"></p>
      </section>
      <div id="eliza-controls" hidden>
        <p class="eliza-panel-title">Pequeñas travesuras</p>
        <div class="eliza-action-grid">
          <button type="button" data-eliza-action="burlarse">Burlarse</button>
          <button type="button" data-eliza-action="saludar">Saludar</button>
          <button type="button" data-eliza-action="sonreir">Sonreír</button>
          <button type="button" data-eliza-action="enojarse">Enojarse</button>
          <button type="button" data-eliza-action="llorar">Llorar</button>
          <button type="button" data-eliza-action="nervios">Nervios</button>
        </div>
        <div id="eliza-custom-message" hidden>
          <label for="eliza-message-input" class="eliza-custom-label">Mensaje para tu invitado</label>
          <div class="eliza-message-row">
            <input id="eliza-message-input" type="text" maxlength="100" placeholder="Escribe algo travieso…">
            <span>Elige una reacción para enviarlo.</span>
          </div>
        </div>
        <div id="eliza-presence">
          <p class="eliza-presence-heading"><strong>Invitados conectados</strong><span id="eliza-online-count">—</span></p>
          <p id="eliza-presence-status">Preparando la conexión…</p>
          <div id="eliza-presence-list" class="eliza-presence-list"></div>
          <p id="eliza-presence-selected">Todavía no has elegido una sesión.</p>
          <button id="eliza-enter-session" type="button" disabled>Entrar a la sesión</button>
          <button id="eliza-exit-session" class="eliza-presence-logout" type="button" hidden>Salir de la conexión</button>
          <p id="eliza-remote-status" aria-live="polite"></p>
        </div>
        <button id="eliza-private-logout" class="eliza-presence-logout" type="button">Cerrar sesión privada de Karen</button>
      </div>
    </div>
    <div id="eliza-showcase" aria-live="polite" aria-atomic="true">
      <img id="eliza-showcase-character" src="${expression("welcome")}" alt="Karen saluda al entrar">
      <div id="eliza-showcase-speech">¡Holiii! ¡Qué gusto verte por aquí!</div>
    </div>
    <div id="eliza-peek" aria-hidden="true">
      <img id="eliza-peek-character" src="${expression("curious")}" alt="">
      <span id="eliza-peek-message"></span>
    </div>
    <button id="eliza-toggle" type="button" aria-expanded="false" aria-controls="eliza-popover">
      <span class="eliza-toggle-spark" aria-hidden="true">✧</span><span>Mensajes</span>
    </button>
    <div id="visitor-name-gate" class="visitor-name-gate" role="dialog" aria-modal="true" aria-labelledby="visitor-name-title">
      <form id="visitor-name-form" class="visitor-name-card" autocomplete="on">
        <p id="visitor-name-title">¡Antes de entrar! ¿Cómo te llamas?</p>
        <label for="visitor-name-input">Tu nombre aparecerá en la lista de invitados conectados.</label>
        <input id="visitor-name-input" name="visitor-name" type="text" maxlength="32" placeholder="Escribe tu nombre" required autocomplete="name">
        <button type="submit">Entrar a la invitación</button>
      </form>
    </div>`;
  document.body.appendChild(widget);

  // El nombre se solicita al abrir o recargar una página, pero no al navegar
  // entre las secciones mediante los enlaces internos.
  const nameGate = widget.querySelector("#visitor-name-gate");
  const nameForm = widget.querySelector("#visitor-name-form");
  const nameInput = widget.querySelector("#visitor-name-input");
  let resolveNameReady;
  window.KAREN_NAME_READY = new Promise(resolve => { resolveNameReady = resolve; });
  const storedName = (() => {
    try { return localStorage.getItem("cumple-visitor-name") || ""; }
    catch (_) { return ""; }
  })();
  let isSectionNavigation = false;
  try {
    isSectionNavigation = sessionStorage.getItem("karen-section-navigation") === "1";
    sessionStorage.removeItem("karen-section-navigation");
  } catch (_) {}
  if (isSectionNavigation) {
    window.KAREN_VISITOR_NAME = storedName || "Invitado";
    nameGate.classList.remove("is-open");
    resolveNameReady(window.KAREN_VISITOR_NAME);
  } else {
    nameInput.value = storedName;
    nameGate.classList.add("is-open");
    window.setTimeout(() => nameInput.focus(), 100);
    nameForm.addEventListener("submit", event => {
      event.preventDefault();
      const value = String(nameInput.value || "").trim().replace(/\\s+/g, " ").slice(0, 32);
      if (!value) { nameInput.focus(); return; }
      window.KAREN_VISITOR_NAME = value;
      try { localStorage.setItem("cumple-visitor-name", value); } catch (_) {}
      nameGate.classList.remove("is-open");
      resolveNameReady(value);
    });
  }

  const toggle = widget.querySelector("#eliza-toggle");
  const popover = widget.querySelector("#eliza-popover");
  const character = widget.querySelector("#eliza-character");
  const showcase = widget.querySelector("#eliza-showcase");
  const showcaseCharacter = widget.querySelector("#eliza-showcase-character");
  const showcaseSpeech = widget.querySelector("#eliza-showcase-speech");
  const peek = widget.querySelector("#eliza-peek");
  const peekCharacter = widget.querySelector("#eliza-peek-character");
  const peekMessage = widget.querySelector("#eliza-peek-message");
  const speech = widget.querySelector("#eliza-speech");
  const login = widget.querySelector("#eliza-login");
  const menu = widget.querySelector("#eliza-menu");
  const chat = widget.querySelector("#eliza-chat");
  const codesOpen = widget.querySelector("#eliza-codes-open");
  const messagesOpen = widget.querySelector("#eliza-messages-open");
  const codeInput = widget.querySelector("#eliza-code");
  const loginError = widget.querySelector("#eliza-login-error");
  const controls = widget.querySelector("#eliza-controls");
  const customMessageBox = widget.querySelector("#eliza-custom-message");
  const customMessageInput = widget.querySelector("#eliza-message-input");
  let open = false;
  let showcaseTimer;
  let actionTimer;

  function setFace(face, message) {
    const src = expression(face);
    if (character) { character.src = src; character.alt = `Karen: ${face}`; }
    showcaseCharacter.src = src;
    showcaseCharacter.alt = `Karen: ${face}`;
    if (message) say(message);
  }

  function say(message) {
    speech.textContent = message;
    showcaseSpeech.textContent = message;
    widget.classList.remove("is-talking");
    void speech.offsetWidth;
    widget.classList.add("is-talking");
    showcase.classList.remove("is-speaking");
    void showcase.offsetWidth;
    showcase.classList.add("is-speaking");
  }

  function showShowcase(face, message, duration = 3200) {
    showcaseCharacter.src = expression(face);
    showcaseCharacter.alt = `Karen: ${face}`;
    showcaseSpeech.textContent = message;
    showcase.classList.remove("is-visible", "is-celebrating", "is-speaking");
    void showcase.offsetWidth;
    showcase.classList.add("is-visible", "is-celebrating", "is-speaking");
    window.clearTimeout(showcaseTimer);
    showcaseTimer = window.setTimeout(() => {
      showcase.classList.remove("is-visible", "is-celebrating", "is-speaking");
    }, duration);
  }

  function showPeek(target, placement, face, message, fromRemote = false) {
    if (!fromRemote && !isUnlocked()) return;
    const rect = target.getBoundingClientRect();
    peekCharacter.src = expression(face);
    peekMessage.textContent = message;
    peek.className = `is-visible ${placement}`;
    const width = 112;
    let left = rect.right + 8;
    let top = rect.top + rect.height / 2 - 55;
    if (placement === "peek-above") {
      left = rect.left + rect.width / 2 - width / 2;
      top = rect.top - 112;
    } else if (placement === "peek-below") {
      left = rect.left + rect.width / 2 - width / 2;
      top = rect.bottom + 3;
    }
    left = Math.max(8, Math.min(window.innerWidth - width - 8, left));
    top = Math.max(8, Math.min(window.innerHeight - 118, top));
    peek.style.left = `${left}px`;
    peek.style.top = `${top}px`;
  }

  function hidePeek() {
    peek.className = "";
    peek.removeAttribute("style");
  }

  let peekTimer;
  function bindPeek(selector, placement, face, message, kind) {
    document.querySelectorAll(selector).forEach(target => {
      const show = () => {
        showPeek(target, placement, face, message);
        if (window.ELIZA_REMOTE_MODE && typeof window.elizaSendRemotePeek === "function") {
          window.elizaSendRemotePeek(kind, true);
        }
      };
      const hide = () => {
        hidePeek();
        if (window.ELIZA_REMOTE_MODE && typeof window.elizaSendRemotePeek === "function") {
          window.elizaSendRemotePeek(kind, false);
        }
      };
      target.addEventListener("mouseenter", show);
      target.addEventListener("focus", show);
      target.addEventListener("mouseleave", hide);
      target.addEventListener("blur", hide);
      target.addEventListener("click", () => {
        show();
        window.clearTimeout(peekTimer);
        peekTimer = window.setTimeout(hide, 2400);
      });
    });
  }
  window.elizaSay = say;
  window.elizaPlayLocalTease = message => {
    performAction("burlarse", message || actions.burlarse.message);
  };

  function isUnlocked() {
    try { return sessionStorage.getItem("eliza-unlocked") === "1"; }
    catch (_) { return false; }
  }

  function showUnlockedPanel() {
    menu.hidden = true;
    chat.hidden = true;
    login.hidden = true;
    controls.hidden = false;
    setFace("sparkle", "¡Holiii! ¡Ahora sí, vamos a hacer travesuras!");
  }

  function setOpen(next) {
    open = next;
    widget.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    popover.setAttribute("aria-hidden", String(!open));
    if (open) {
      // Mantener abierto el panel privado mientras siga desbloqueado en esta pestaña,
      // incluso después de navegar entre las secciones del sitio.
      if (isUnlocked()) showUnlockedPanel();
      else showMenu();
    }
  }

  function showMenu() {
    menu.hidden = false; login.hidden = true; chat.hidden = true; controls.hidden = true;
    setFace("welcome", "¿Qué te gustaría hacer?");
  }
  codesOpen.addEventListener("click", () => {
    menu.hidden = true; chat.hidden = true; login.hidden = false; controls.hidden = true;
    setFace("curious", "¡Alto ahí! Primero necesito la clave secreta.");
    window.setTimeout(() => codeInput.focus(), 100);
  });
  messagesOpen.addEventListener("click", () => {
    menu.hidden = true; login.hidden = true; controls.hidden = true; chat.hidden = false;
    setFace("greet", "¡Te leo! Déjame un mensajito.");
    if (typeof window.elizaLoadChat === "function") window.elizaLoadChat();
    window.setTimeout(() => widget.querySelector("#eliza-chat-input").focus(), 100);
  });
  toggle.addEventListener("click", () => {
    if (open) setOpen(false);
    else { setOpen(true); showMenu(); }
  });

  const privateLogout = widget.querySelector("#eliza-private-logout");
  if (privateLogout) privateLogout.addEventListener("click", () => {
    try { sessionStorage.removeItem("eliza-unlocked"); } catch (_) {}
    controls.hidden = true;
    showMenu();
    loginError.textContent = "";
    codeInput.value = "";
    setFace("curious", "¡Hasta luego! La próxima vez necesitarás la clave.");
    if (typeof window.elizaLeaveRemoteSession === "function") window.elizaLeaveRemoteSession();
  });

  login.addEventListener("submit", event => {
    event.preventDefault();
    const enteredCode = String(codeInput.value || "").trim();

    if (enteredCode === ACCESS_CODE) {
      try { sessionStorage.setItem("eliza-unlocked", "1"); } catch (_) {}
      loginError.textContent = "";
      codeInput.value = "";
      showUnlockedPanel();
      return;
    }

    if (enteredCode === ADMIN_CODE) {
      try {
        localStorage.setItem("karenAdminSession", "1");
        localStorage.removeItem("karenTemporaryAssignmentPreview");
      } catch (_) {}
      loginError.textContent = "Abriendo el panel de administración…";
      codeInput.value = "";
      window.location.assign(new URL("../Admin/", base).href);
      return;
    }

    if (enteredCode === PREVIEW_CODE) {
      try {
        localStorage.setItem("karenTemporaryAssignmentPreview", "1");
        localStorage.removeItem("karenAdminSession");
      } catch (_) {}
      loginError.textContent = "Abriendo la prueba de ingredientes…";
      codeInput.value = "";
      window.location.assign(new URL("../Ingredientes/", base).href);
      return;
    }

    loginError.textContent = "Ese código no es válido. Inténtalo otra vez.";
    codeInput.select();
    setFace("angry", "¡Mmm! Ese código no me convence.");
  });

  function performAction(actionName, customMessage) {
    const action = actions[actionName];
    if (!action) return;
    setFace(action.face, customMessage || action.message);
    showShowcase(action.face, customMessage || action.message, 3200);
    window.clearTimeout(actionTimer);
    actionTimer = window.setTimeout(() => showcase.classList.remove("is-celebrating"), 2700);
  }

  controls.querySelectorAll("[data-eliza-action]").forEach(button => {
    button.addEventListener("click", () => {
      const actionName = button.dataset.elizaAction;
      const customMessage = customMessageInput ? customMessageInput.value.trim() : "";
      // La reacción se reproduce localmente y también se envía a la sesión visitada.
      // Así Karen aparece en ambas pantallas cuando está conectada a otra persona.
      performAction(actionName, customMessage || undefined);
      if (window.ELIZA_REMOTE_MODE && typeof window.elizaSendRemoteAction === "function") {
        window.elizaSendRemoteAction(actionName, customMessage);
      }
      if (customMessageInput) customMessageInput.value = "";
    });
  });

  // Reacciones remotas recibidas desde la sesión de Eliza.
  window.addEventListener("eliza:remote-enter", () => {
    performAction("saludar", "¡Holiiii! Karen se coló en tu sesión.");
  });
  window.addEventListener("eliza:remote-leave", () => {
    performAction("llorar", "Buaaa... ¡Karen salió de tu conexión!");
  });
  window.addEventListener("eliza:remote-action", event => {
    const detail = event.detail || {};
    if (detail.action && actions[detail.action]) {
      performAction(detail.action, detail.message || actions[detail.action].message);
    }
  });
  window.addEventListener("eliza:remote-navigate", event => {
    const section = event.detail && event.detail.section;
    const map = {
      inicio: "index.html", detalles: "Detalles/index.html", asistencia: "Asistencia/index.html",
      extras: "Extras/index.html", ingredientes: "Ingredientes/index.html"
    };
    if (!map[section]) return;
    try { sessionStorage.setItem("karen-section-navigation", "1"); } catch (_) {}
    location.assign(new URL(map[section], siteRoot).href);
  });
  window.addEventListener("eliza:remote-peek", event => {
    const detail = event.detail || {};
    const specs = {
      movie: { selector: "#movie-list-toggle", placement: "peek-above", face: "movie", message: "jijiji" },
      music: { selector: "#music-list-toggle", placement: "peek-below", face: "music", message: ":p" }
    };
    const spec = specs[detail.kind];
    if (!spec) return;
    const target = document.querySelector(spec.selector);
    if (!target) return;
    if (detail.visible) showPeek(target, spec.placement, spec.face, spec.message, true);
    else hidePeek();
  });

  document.querySelectorAll("nav a").forEach(link => {
    const label = (link.textContent || "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const item = navFaces[label];
    if (!item) return;
    link.addEventListener("mouseenter", () => showShowcase(item.face, item.message, 3200));
    link.addEventListener("focus", () => showShowcase(item.face, item.message, 3200));
    link.addEventListener("click", async event => {
      const normalClick = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && link.target !== "_blank";
      if (normalClick) {
        event.preventDefault();
        try { sessionStorage.setItem("karen-section-navigation", "1"); } catch (_) {}
        if (open && isUnlocked()) {
          try { sessionStorage.setItem("eliza-open", "1"); } catch (_) {}
        }
        const section = label;
        const key = section === "inicio" ? "inicio" : section;
        if (window.ELIZA_REMOTE_MODE && typeof window.elizaSendRemoteNavigate === "function") {
          await window.elizaSendRemoteNavigate(key);
        }
        location.assign(link.href);
      }
      showShowcase(item.face, item.message, 3200);
    });
  });

  bindPeek(".cta", "peek-side", "curious", "¿?");
  bindPeek("#movie-list-toggle", "peek-above", "movie", "jijiji", "movie");
  bindPeek("#music-list-toggle", "peek-below", "music", ":p", "music");

  // La primera carga/recarga muestra la bienvenida; al navegar entre secciones
  // se muestra la expresión asignada a la sección de destino.
  window.KAREN_NAME_READY.then(() => {
    window.setTimeout(() => {
      const path = location.pathname.toLowerCase();
      const sectionKey = path.includes("ingredientes") ? "ingredientes" :
        path.includes("extras") ? "extras" :
        path.includes("asistencia") ? "asistencia" :
        path.includes("detalles") ? "detalles" : "inicio";
      const item = isSectionNavigation ? navFaces[sectionKey] :
        { face: "welcome", message: "¡Holiii! ¡Qué gusto verte por aquí!" };
      showShowcase(item.face, item.message, 3600);
    }, 180);
  });

  try {
    if (sessionStorage.getItem("eliza-open") === "1") {
      sessionStorage.removeItem("eliza-open");
      setOpen(true);
    }
  } catch (_) {}
})();
