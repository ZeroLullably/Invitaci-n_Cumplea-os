(() => {
  "use strict";

  const ACCESS_CODE = "KarenProyect01";
  const base = new URL("./", document.currentScript.src);
  const expression = name => new URL(`assets/expressions/${name}.png`, base).href;
  const navFaces = {
    "inicio": { face: "laughing", message: "¡Bienvenida de nuevo!" },
    "detalles": { face: "surprised", message: "¿Ya revisaste todos los detalles?" },
    "asistencia": { face: "content", message: "¡Qué emoción que puedas venir!" },
    "extras": { face: "thinking", message: "Aquí hay cosas interesantes..." },
    "ingredientes": { face: "curious", message: "Mmm... ¿qué prepararemos?" }
  };

  const actions = {
    burlarse: { face: "shy", message: "¡JA! ¡Te vi!" },
    saludar: { face: "sparkle", message: "¡Holiiii! ¡Qué gusto verte!" },
    sonreir: { face: "content", message: "Jejeje. Todo está precioso." },
    enojarse: { face: "angry", message: "¡OYE! ¡Eso no se hace!" }
  };

  const widget = document.createElement("div");
  widget.id = "eliza-widget";
  widget.innerHTML = `
    <div id="eliza-popover" aria-live="polite" aria-hidden="true">
      <div class="eliza-stage" aria-hidden="true"></div>
      <div id="eliza-speech">¡Holiii! ¿Qué vamos a hacer hoy?</div>
      <form id="eliza-login" autocomplete="off">
        <label for="eliza-code">Un rinconcito secreto. ¿Tienes la clave?</label>
        <div class="eliza-login-row">
          <input id="eliza-code" type="password" placeholder="Código de acceso" autocomplete="off" required>
          <button type="submit">Entrar</button>
        </div>
        <p id="eliza-login-error" role="alert"></p>
      </form>
      <div id="eliza-controls" hidden>
        <p class="eliza-panel-title">Pequeñas travesuras</p>
        <div class="eliza-action-grid">
          <button type="button" data-eliza-action="burlarse">Burlarse</button>
          <button type="button" data-eliza-action="saludar">Saludar</button>
          <button type="button" data-eliza-action="sonreir">Sonreír</button>
          <button type="button" data-eliza-action="enojarse">Enojarse</button>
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
          <button id="eliza-exit-session" class="eliza-presence-logout" type="button" hidden>Salir de la sesión de Karen</button>
          <p id="eliza-remote-status" aria-live="polite"></p>
        </div>
        <button id="eliza-private-logout" class="eliza-presence-logout" type="button">Cerrar sesión privada de Karen</button>
      </div>
    </div>
    <div id="eliza-showcase" aria-live="polite" aria-atomic="true">
      <img id="eliza-showcase-character" src="${expression("sparkle")}" alt="Karen saluda al entrar">
      <div id="eliza-showcase-speech">¡Holiii! ¡Qué gusto verte por aquí!</div>
    </div>
    <div id="eliza-peek" aria-hidden="true">
      <img id="eliza-peek-character" src="${expression("curious")}" alt="">
      <span id="eliza-peek-message"></span>
    </div>
    <button id="eliza-toggle" type="button" aria-expanded="false" aria-controls="eliza-popover">
      <span class="eliza-toggle-spark" aria-hidden="true">✧</span><span>Karen</span>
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

  function showPeek(target, placement, face, message) {
    if (!isUnlocked() || window.ELIZA_REMOTE_MODE !== true) return;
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

  function bindPeek(selector, placement, face, message) {
    document.querySelectorAll(selector).forEach(target => {
      target.addEventListener("mouseenter", () => showPeek(target, placement, face, message));
      target.addEventListener("focus", () => showPeek(target, placement, face, message));
      target.addEventListener("mouseleave", hidePeek);
      target.addEventListener("blur", hidePeek);
    });
  }
  window.elizaSay = say;

  function isUnlocked() {
    try { return sessionStorage.getItem("eliza-unlocked") === "1"; }
    catch (_) { return false; }
  }

  function showUnlockedPanel() {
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
      if (isUnlocked()) showUnlockedPanel();
      else {
        login.hidden = false;
        controls.hidden = true;
        setFace("curious", "¡Alto ahí! Primero necesito la clave secreta.");
        window.setTimeout(() => codeInput.focus(), 220);
      }
    }
  }

  toggle.addEventListener("click", () => setOpen(!open));

  const privateLogout = widget.querySelector("#eliza-private-logout");
  if (privateLogout) privateLogout.addEventListener("click", () => {
    try { sessionStorage.removeItem("eliza-unlocked"); } catch (_) {}
    controls.hidden = true;
    login.hidden = false;
    loginError.textContent = "";
    codeInput.value = "";
    setFace("curious", "¡Hasta luego! La próxima vez necesitarás la clave.");
    if (typeof window.elizaLeaveRemoteSession === "function") window.elizaLeaveRemoteSession();
  });

  login.addEventListener("submit", event => {
    event.preventDefault();
    if (codeInput.value === ACCESS_CODE) {
      try { sessionStorage.setItem("eliza-unlocked", "1"); } catch (_) {}
      loginError.textContent = "";
      codeInput.value = "";
      showUnlockedPanel();
    } else {
      loginError.textContent = "Esa no es la clave. ¡Inténtalo otra vez!";
      codeInput.select();
      setFace("angry", "¡Mmm! Esa clave no me convence.");
    }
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
      if (window.ELIZA_REMOTE_MODE && typeof window.elizaSendRemoteAction === "function") {
        const sent = window.elizaSendRemoteAction(actionName, customMessage);
        if (sent) {
          say(`Jejeje... ¡${actionName === "burlarse" ? "a molestar" : "allá voy"}!`);
          if (customMessageInput) customMessageInput.value = "";
          return;
        }
      }
      performAction(actionName, customMessage || undefined);
      if (customMessageInput) customMessageInput.value = "";
    });
  });

  // Reacciones remotas recibidas desde la sesión de Eliza.
  window.addEventListener("eliza:remote-enter", () => {
    performAction("saludar", "¡Holiiii! Karen se coló en tu sesión.");
  });
  window.addEventListener("eliza:remote-action", event => {
    const detail = event.detail || {};
    if (detail.action && actions[detail.action]) {
      performAction(detail.action, detail.message || actions[detail.action].message);
    }
  });

  document.querySelectorAll("nav a").forEach(link => {
    const label = (link.textContent || "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const item = navFaces[label];
    if (!item) return;
    link.addEventListener("mouseenter", () => showShowcase(item.face, item.message, 3200));
    link.addEventListener("focus", () => showShowcase(item.face, item.message, 3200));
    link.addEventListener("click", () => {
      showShowcase(item.face, item.message, 3200);
      if (open && isUnlocked()) {
        try { sessionStorage.setItem("eliza-open", "1"); } catch (_) {}
      }
    });
  });

  bindPeek(".cta", "peek-side", "curious", "¿?");
  bindPeek("#movie-list-toggle", "peek-above", "laugh", "jijiji");
  bindPeek("#music-list-toggle", "peek-below", "mischievous", ":p");

  // Eliza da la bienvenida al cargar cada página, sin necesitar abrir su panel.
  window.setTimeout(() => {
    setFace("laughing", "¡Holiii! ¡Qué gusto verte por aquí!");
    showShowcase("laughing", "¡Holiii! ¡Qué gusto verte por aquí!", 3600);
  }, 350);

  try {
    if (sessionStorage.getItem("eliza-open") === "1") {
      sessionStorage.removeItem("eliza-open");
      setOpen(true);
    }
  } catch (_) {}
})();
