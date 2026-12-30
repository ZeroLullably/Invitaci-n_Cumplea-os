(() => {
  "use strict";

  const ACCESS_CODE = "KarenProyect01";
  const ELIZA_ACCESS_CODE = "ElizaProyect02";
  const base = new URL("./", document.currentScript.src);
  // karen.js siempre vive en /Karen/, así que su carpeta padre es la raíz del sitio.
  const siteRoot = new URL("../", base);
  const expression = name => {
    const isDark = document.documentElement.classList.contains("theme-dark");
    // Los archivos del tema claro tienen los nombres correctos; en el tema
    // oscuro se conservaron dos nombres históricos con errores tipográficos.
    const darkAliases = { crying: "criying", embarrassed: "embarased" };
    const file = isDark ? (darkAliases[name] || name) : name;
    const folder = isDark ? "assets/expressions-dark" : "assets/expressions";
    return new URL(`${folder}/${file}.png`, base).href;
  };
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
        <button type="button" id="eliza-messages-open">Hablar con la intrusa</button>
      </div>
      <form id="eliza-login" autocomplete="off" hidden>
        <label for="eliza-code">Acceso privado. ¿Qué código tienes?</label>
        <div class="eliza-login-row">
          <input id="eliza-code" type="password" placeholder="Código de acceso" autocomplete="off" required>
          <button type="submit">Entrar</button>
        </div>
        <p id="eliza-login-error" role="alert"></p>
        <p class="eliza-login-hint">Acceso privado de Karen o Eliza.</p>
      </form>
      <section id="eliza-chat" hidden aria-label="Mensajes para Karen y Eliza">
        <p class="eliza-panel-title" id="eliza-chat-title">Un mensajito para Karen</p>
        <form id="eliza-chat-form" class="eliza-chat-form">
          <textarea id="eliza-chat-input" maxlength="500" rows="3" placeholder="Escribe lo que quieras decirle a Karen…" required></textarea>
          <button type="submit">Enviar mensaje</button>
        </form>
        <p id="eliza-chat-status" class="eliza-chat-status" aria-live="polite"></p>
      </section>
      <div id="eliza-controls" hidden>
        <p class="eliza-panel-title">Pequeñas travesuras</p>
        <div id="karen-action-section">
          <p class="eliza-panel-title">Reacciones de Karen</p>
          <div class="eliza-action-grid">
            <button type="button" data-eliza-action="burlarse">Burlarse</button>
            <button type="button" data-eliza-action="saludar">Saludar</button>
            <button type="button" data-eliza-action="sonreir">Sonreír</button>
            <button type="button" data-eliza-action="enojarse">Enojarse</button>
            <button type="button" data-eliza-action="llorar">Llorar</button>
            <button type="button" data-eliza-action="nervios">Nervios</button>
          </div>
        </div>
        <div id="eliza-action-section" hidden>
          <p class="eliza-panel-title">Reacciones de Eliza</p>
          <div class="eliza-action-grid">
            <button type="button" data-eliza-face="2" data-eliza-label="Burlarse">Burlarse</button>
            <button type="button" data-eliza-face="1" data-eliza-label="Saludar">Saludar</button>
            <button type="button" data-eliza-face="5" data-eliza-label="Sonreír">Sonreír</button>
            <button type="button" data-eliza-face="4" data-eliza-label="Enojarse">Enojarse</button>
            <button type="button" data-eliza-face="7" data-eliza-label="Llorar">Llorar</button>
            <button type="button" data-eliza-face="9" data-eliza-label="Nervios">Nervios</button>
            <button type="button" data-eliza-face="8" data-eliza-label="Reír">Reír</button>
            <button type="button" data-eliza-face="3" data-eliza-label="Payaso">Payaso</button>
          </div>
          <label class="eliza-flag-label" for="eliza-flag-choice">Banderitas</label>
          <div class="eliza-flag-row">
            <select id="eliza-flag-choice">
              <option value="10">México</option>
              <option value="10_1">Género queer</option>
              <option value="10_2">Pansexual</option>
              <option value="10_3">Lésbica</option>
              <option value="10_4">LGBT+</option>
              <option value="10_5">Trans</option>
            </select>
            <button type="button" id="eliza-flag-send">Mostrar</button>
          </div>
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
        <div id="karen-admin-links" hidden>
          <button id="karen-open-admin" class="eliza-presence-logout" type="button">Ir al panel de admin</button>
          <button id="karen-open-project348" class="eliza-presence-logout" type="button">Ir al Proyecto348</button>
        </div>
        <button id="eliza-private-logout" class="eliza-presence-logout" type="button">Cerrar sesión privada de Karen</button>
      </div>
    </div>
    <div id="eliza-showcase" aria-live="polite" aria-atomic="true">
      <img id="eliza-showcase-character" src="${expression("welcome")}" alt="Karen saluda al entrar">
      <div id="eliza-showcase-speech">¡Holiii! ¡Qué gusto verte por aquí!</div>
    </div>
    <div id="eliza-chat-list" class="eliza-chat-display" aria-live="polite" aria-label="Mensajes enviados a Karen" hidden></div>
    <div id="eliza-peek" aria-hidden="true">
      <img id="eliza-peek-character" src="${expression("curious")}" alt="">
      <span id="eliza-peek-message"></span>
    </div>
    <div id="eliza-mascot-reaction" aria-live="polite" aria-atomic="true" hidden>
      <img id="eliza-mascot-reaction-image" src="" alt="Eliza">
      <div id="eliza-mascot-reaction-message"></div>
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

  // Al cambiar de tema, actualiza también las expresiones que ya están visibles.
  // Así no es necesario recargar la página para ver las ilustraciones oscuras.
  function refreshKarenExpressions() {
    widget.querySelectorAll('img').forEach(img => {
      const match = img.src.match(/\/([^/]+)\.png(?:[?#].*)?$/);
      if (!match) return;
      const known = new Set([
        "angry", "content", "criying", "curious", "details", "embarased",
        "extras", "greet", "ingredients", "laugh", "laughing", "mischievous",
        "movie", "music", "shy", "sparkle", "surprised", "tease", "thinking", "welcome"
      ]);
      if (known.has(match[1])) img.src = expression(match[1]);
    });
  }
  const themeObserver = new MutationObserver(() => refreshKarenExpressions());
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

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
  const chatTitle = widget.querySelector("#eliza-chat-title");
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
        if (activeMascotController() === "Eliza") {
          showElizaReaction(kind === "movie" ? "1" : "2",
            kind === "movie" ? "¡A ver esas películas!" : "¡Vamos con la música!", target, 2400);
        } else {
          showPeek(target, placement, face, message);
        }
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
  const elizaReaction = widget.querySelector("#eliza-mascot-reaction");
  const elizaReactionImage = widget.querySelector("#eliza-mascot-reaction-image");
  const elizaReactionMessage = widget.querySelector("#eliza-mascot-reaction-message");
  const elizaAsset = file => new URL(`../Eliza/assets/${file}.png`, base).href;
  let elizaReactionTimer = null;

  function showElizaReaction(file, message, target = null, duration = 3200) {
    if (!elizaReaction || !elizaReactionImage || !elizaReactionMessage) return;
    elizaReactionImage.src = elizaAsset(file);
    elizaReactionImage.alt = `Eliza: ${message || "reacción"}`;
    elizaReactionMessage.textContent = message || "";
    elizaReaction.hidden = false;
    elizaReaction.classList.remove("is-visible", "is-peeking");
    if (target && target.getBoundingClientRect) {
      const rect = target.getBoundingClientRect();
      const isMusic = target.id === "music-list-toggle";
      const width = 116;
      const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2));
      const top = isMusic ? Math.max(8, rect.top - 118) : Math.min(window.innerHeight - 150, rect.bottom + 4);
      elizaReaction.style.left = `${left}px`;
      elizaReaction.style.top = `${top}px`;
      elizaReaction.style.right = "auto";
      elizaReaction.style.bottom = "auto";
      elizaReaction.classList.add("is-peeking");
    } else {
      elizaReaction.style.left = "auto";
      elizaReaction.style.top = "16px";
      elizaReaction.style.right = "16px";
      elizaReaction.style.bottom = "auto";
    }
    void elizaReaction.offsetWidth;
    elizaReaction.classList.add("is-visible");
    window.clearTimeout(elizaReactionTimer);
    elizaReactionTimer = window.setTimeout(() => {
      elizaReaction.classList.remove("is-visible", "is-peeking");
      elizaReaction.hidden = true;
    }, duration);
  }

  function performElizaAction(file, label, customMessage = "") {
    const messages = {
      "1": "¡Holiii! Eliza llegó a la fiesta.",
      "2": "¡JA! ¡Te vi!",
      "3": "¡Payasadas, por supuesto!",
      "4": "¡Estoy enojadísima!",
      "5": "Jejeje. Todo está precioso.",
      "7": "Buaaa... ¡necesito un abrazo!",
      "8": "JAJAJAJA ¡no puedo!",
      "9": "E-esto... ¿qué está pasando?"
    };
    const message = customMessage || messages[file] || `Eliza: ${label}`;
    showElizaReaction(file, message);
    if (window.ELIZA_REMOTE_MODE && typeof window.elizaSendRemoteAction === "function") {
      window.elizaSendRemoteAction(`eliza-${file}`, message);
    }
  }

  window.elizaShowReaction = showElizaReaction;
  window.elizaPlayLocalTease = message => {
    if (activeMascotController() === "Eliza") performElizaAction("8", "Reír", message || "¡Ups! ¡Eso desapareció! Jijiji.");
    else performAction("burlarse", message || actions.burlarse.message);
  };

  function isUnlocked() {
    try {
      return sessionStorage.getItem("karen-unlocked") === "1" ||
        sessionStorage.getItem("eliza-unlocked") === "1" ||
        sessionStorage.getItem("eliza-mascot-unlocked") === "1";
    } catch (_) { return false; }
  }

  function activeMascotController() {
    try { return sessionStorage.getItem("eliza-mascot-unlocked") === "1" ? "Eliza" : "Karen"; }
    catch (_) { return "Karen"; }
  }
  window.ELIZA_CONTROLLER_MASCOT = activeMascotController();

  function showUnlockedPanel() {
    menu.hidden = true;
    chat.hidden = true;
    login.hidden = true;
    controls.hidden = false;
    const elizaMode = activeMascotController() === "Eliza";
    const karenSection = widget.querySelector("#karen-action-section");
    const elizaSection = widget.querySelector("#eliza-action-section");
    if (karenSection) karenSection.hidden = elizaMode;
    if (elizaSection) elizaSection.hidden = !elizaMode;
    const adminLinks = widget.querySelector("#karen-admin-links");
    if (adminLinks) adminLinks.hidden = elizaMode;
    if (privateLogout) {
      privateLogout.textContent = elizaMode
        ? "Cerrar sesión privada de la reina"
        : "Cerrar sesión privada de Karen";
    }
    setFace("sparkle", elizaMode
      ? "¡Llegó la intrusa! Eliza está lista para hacer travesuras."
      : "¡Holiii! ¡Ahora sí, vamos a hacer travesuras!");
    if (elizaMode) {
      try { showElizaReaction("1", "¡Llegó Eliza!", null, 3200); }
      catch (error) { console.warn("No se pudo mostrar la reacción inicial de Eliza:", error); }
    }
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
    if (chatTitle) {
      chatTitle.textContent = isUnlocked() && activeMascotController() === "Eliza"
        ? "Un mensajito para la intrusa"
        : "Un mensajito para Karen";
    }
    menu.hidden = true; login.hidden = true; controls.hidden = true; chat.hidden = false;
    setFace("greet", "¡Te leo! Déjame un mensajito.");
    if (typeof window.elizaLoadChat === "function") window.elizaLoadChat();
    window.setTimeout(() => widget.querySelector("#eliza-chat-input").focus(), 100);
  });
  toggle.addEventListener("click", () => {
    if (open) setOpen(false);
    else setOpen(true);
  });

  const privateLogout = widget.querySelector("#eliza-private-logout");
  if (privateLogout) privateLogout.addEventListener("click", () => {
    try {
      sessionStorage.removeItem("eliza-unlocked");
      sessionStorage.removeItem("karen-unlocked");
      sessionStorage.removeItem("eliza-mascot-unlocked");
    } catch (_) {}
    window.ELIZA_CONTROLLER_MASCOT = "Karen";
    controls.hidden = true;
    showMenu();
    loginError.textContent = "";
    codeInput.value = "";
    setFace("curious", "¡Hasta luego! La próxima vez necesitarás la clave.");
    if (typeof window.elizaLeaveRemoteSession === "function") window.elizaLeaveRemoteSession();
  });

  const openAdminButton = widget.querySelector("#karen-open-admin");
  const openProject348Button = widget.querySelector("#karen-open-project348");
  if (openAdminButton) openAdminButton.addEventListener("click", () => {
    try { localStorage.setItem("karenAdminSession", "1"); } catch (_) {}
    window.location.assign(new URL("../Admin/", base).href);
  });
  if (openProject348Button) openProject348Button.addEventListener("click", () => {
    try { localStorage.setItem("karenTemporaryAssignmentPreview", "1"); } catch (_) {}
    window.location.assign(new URL("../Ingredientes/", base).href);
  });

  login.addEventListener("submit", event => {
    event.preventDefault();
    const enteredCode = String(codeInput.value || "").trim();

    if (enteredCode === ACCESS_CODE) {
      try {
        // Los permisos de Karen y Eliza son independientes. Solo cambia
        // cuál de las dos está seleccionada para este panel.
        sessionStorage.setItem("karen-unlocked", "1");
        sessionStorage.removeItem("eliza-mascot-unlocked");
      } catch (_) {}
      window.ELIZA_CONTROLLER_MASCOT = "Karen";
      window.dispatchEvent(new CustomEvent("eliza:controller-unlocked", { detail: { mascot: "Karen" } }));
      if (chatTitle) chatTitle.textContent = "Un mensajito para Karen";
      loginError.textContent = "";
      codeInput.value = "";
      showUnlockedPanel();
      return;
    }

    if (enteredCode === ELIZA_ACCESS_CODE) {
      try {
        // Guardamos tanto el permiso de Eliza como la selección actual.
        // No se elimina el permiso de Karen: ambas pueden coexistir.
        sessionStorage.setItem("eliza-unlocked", "1");
        sessionStorage.setItem("eliza-mascot-unlocked", "1");
      } catch (_) {}
      window.ELIZA_CONTROLLER_MASCOT = "Eliza";
      window.dispatchEvent(new CustomEvent("eliza:controller-unlocked", { detail: { mascot: "Eliza" } }));
      if (chatTitle) chatTitle.textContent = "Un mensajito para la intrusa";
      loginError.textContent = "";
      codeInput.value = "";
      showUnlockedPanel();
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

  controls.querySelectorAll("[data-eliza-face]").forEach(button => {
    button.addEventListener("click", () => {
      const file = button.dataset.elizaFace;
      const label = button.dataset.elizaLabel || "Reacción";
      const customMessage = customMessageInput ? customMessageInput.value.trim() : "";
      performElizaAction(file, label, customMessage);
      if (customMessageInput) customMessageInput.value = "";
    });
  });
  const flagChoice = widget.querySelector("#eliza-flag-choice");
  const flagSend = widget.querySelector("#eliza-flag-send");
  if (flagSend && flagChoice) {
    flagSend.addEventListener("click", () => {
      const file = flagChoice.value;
      const label = flagChoice.options[flagChoice.selectedIndex].textContent;
      const customMessage = customMessageInput ? customMessageInput.value.trim() : "";
      performElizaAction(
        file,
        `Banderita: ${label}`,
        customMessage || `¡Mira esta banderita: ${label}!`
      );
      if (customMessageInput) customMessageInput.value = "";
    });
  }

  // Reacciones remotas recibidas desde la sesión de Eliza.
  window.addEventListener("eliza:remote-enter", event => {
    const sender = event.detail && event.detail.sender;
    if (sender === "Eliza") showElizaReaction("1", "¡Holiii! ¡Eliza se coló en tu sesión!");
    else performAction("saludar", "¡Holiiii! Karen se coló en tu sesión.");
  });
  window.addEventListener("eliza:remote-leave", event => {
    const sender = event.detail && event.detail.sender;
    if (sender === "Eliza") showElizaReaction("7", "Buaaa... ¡Eliza salió de tu conexión!");
    else performAction("llorar", "Buaaa... ¡Karen salió de tu conexión!");
  });
  window.addEventListener("eliza:remote-action", event => {
    const detail = event.detail || {};
    if (String(detail.action || "").startsWith("eliza-")) {
      const file = String(detail.action).slice(6);
      showElizaReaction(file, detail.message || "¡Eliza está haciendo travesuras!");
    } else if (detail.action && actions[detail.action]) {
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
    const target = document.querySelector(detail.kind === "movie" ? "#movie-list-toggle" : "#music-list-toggle");
    if (!target) return;
    if (detail.sender === "Eliza") {
      if (detail.visible) showElizaReaction(detail.kind === "movie" ? "1" : "2",
        detail.kind === "movie" ? "¡A ver esas películas!" : "¡Vamos con la música!", target, 2400);
      return;
    }
    const specs = {
      movie: { selector: "#movie-list-toggle", placement: "peek-above", face: "movie", message: "jijiji" },
      music: { selector: "#music-list-toggle", placement: "peek-below", face: "music", message: ":p" }
    };
    const spec = specs[detail.kind];
    if (!spec) return;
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
