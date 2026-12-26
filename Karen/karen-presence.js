(() => {
  "use strict";
  const statusEl = document.getElementById("eliza-presence-status");
  const listEl = document.getElementById("eliza-presence-list");
  const countEl = document.getElementById("eliza-online-count");
  const selectedEl = document.getElementById("eliza-presence-selected");
  const enterButton = document.getElementById("eliza-enter-session");
  const exitButton = document.getElementById("eliza-exit-session");
  const customMessageInput = document.getElementById("eliza-message-input");
  const customMessageBox = document.getElementById("eliza-custom-message");
  const remoteStatus = document.getElementById("eliza-remote-status");
  const nameGate = document.getElementById("visitor-name-gate");
  const nameForm = document.getElementById("visitor-name-form");
  const nameInput = document.getElementById("visitor-name-input");
  if (!statusEl || !listEl || !countEl || !selectedEl || !enterButton) return;

  const config = window.ELIZA_FIREBASE_CONFIG;
  const configured = window.ELIZA_FIREBASE_ENABLED === true &&
    config && config.apiKey && !String(config.apiKey).startsWith("PEGA_") &&
    config.databaseURL && !String(config.databaseURL).includes("TU_PROYECTO");
  if (!configured) {
    statusEl.textContent = "Falta conectar Firebase para detectar a otros invitados en vivo.";
    countEl.textContent = "—";
    return;
  }

  const scriptUrls = [
    "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js",
    "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js",
    "https://www.gstatic.com/firebasejs/10.14.1/firebase-database-compat.js"
  ];
  function loadScript(url) {
    return new Promise((resolve, reject) => {
      const existing = [...document.scripts].find(s => s.src === url);
      if (existing) { resolve(); return; }
      const script = document.createElement("script");
      script.src = url;
      script.onload = resolve;
      script.onerror = () => reject(new Error("No se pudo cargar Firebase."));
      document.head.appendChild(script);
    });
  }
  function getSessionId() {
    const key = "eliza-presence-session";
    try {
      let id = sessionStorage.getItem(key);
      if (!id) {
        id = window.crypto && crypto.randomUUID ? crypto.randomUUID() :
          "tab-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
        sessionStorage.setItem(key, id);
      }
      return id;
    } catch (_) {
      return "tab-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    }
  }
  function pageLabel() {
    const path = location.pathname.toLowerCase();
    if (path.includes("ingredientes")) return "Ingredientes";
    if (path.includes("extras")) return "Extras";
    if (path.includes("asistencia")) return "Asistencia";
    if (path.includes("detalles")) return "Detalles";
    return "Inicio";
  }

  let app, db, ownUid, ownSessionId, ownRef;
  let visitorName = "";
  let selectedPath = "";
  let selectedLabel = "";
  let remoteMode = false;
  let remoteListener = null;
  const actionNames = new Set(["burlarse", "saludar", "sonreir", "enojarse"]);

  function dispatchRemote(action, message) {
    window.dispatchEvent(new CustomEvent(action === "enter" ? "eliza:remote-enter" : "eliza:remote-action", {
      detail: { action, message }
    }));
  }

  function selectSession(path, label) {
    if (remoteMode) leaveRemoteSession();
    selectedPath = path;
    selectedLabel = label;
    window.ELIZA_TARGET_SESSION_PATH = path;
    window.ELIZA_TARGET_SESSION_LABEL = label;
    try { localStorage.setItem("eliza-target-session", path); } catch (_) {}
    selectedEl.textContent = `Sesión elegida: ${label}.`;
    enterButton.disabled = false;
    enterButton.textContent = remoteMode ? "Ya estás dentro de esta sesión" : "Entrar a la sesión";
    if (typeof window.elizaSay === "function") window.elizaSay("¡Ya elegí a mi próxima víctima! Jejeje.");
  }

  function renderSessions(snapshot) {
    const sessions = [];
    snapshot.forEach(userNode => {
      userNode.forEach(sessionNode => {
        if (userNode.key === ownUid && sessionNode.key === ownSessionId) return;
        const data = sessionNode.val() || {};
        sessions.push({ path: `${userNode.key}/${sessionNode.key}`, data });
      });
    });
    sessions.sort((a, b) => Number(a.data.connectedAt || 0) - Number(b.data.connectedAt || 0));
    countEl.textContent = String(sessions.length + 1);
    listEl.replaceChildren();
    if (!sessions.length) {
      const empty = document.createElement("span");
      empty.textContent = "Por ahora solo estás tú.";
      empty.style.color = "#77745f";
      empty.style.fontSize = "13px";
      listEl.appendChild(empty);
      return;
    }
    sessions.forEach((session, index) => {
      const row = document.createElement("div");
      row.className = "eliza-presence-item";
      const label = document.createElement("span");
      const displayName = String(session.data.name || "Invitado").slice(0, 32);
      const sessionLabel = `${displayName} · ${session.data.page || "En la invitación"}`;
      label.textContent = sessionLabel;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = selectedPath === session.path ? "Elegido" : "Elegir";
      button.setAttribute("aria-label", `Elegir la sesión de ${sessionLabel}`);
      button.addEventListener("click", () => selectSession(session.path, sessionLabel));
      row.append(label, button);
      listEl.appendChild(row);
    });
    if (selectedPath && !sessions.some(item => item.path === selectedPath)) {
      selectedPath = "";
      selectedLabel = "";
      remoteMode = false;
      window.ELIZA_REMOTE_MODE = false;
      enterButton.disabled = true;
      enterButton.hidden = false;
      enterButton.textContent = "Entrar a la sesión";
      if (exitButton) exitButton.hidden = true;
      if (customMessageBox) customMessageBox.hidden = true;
      selectedEl.textContent = "La sesión elegida se desconectó. Elige otra.";
      remoteStatus.textContent = "El invitado salió de la página.";
      if (remoteListener) { remoteListener.off(); remoteListener = null; }
    }
  }

  function sendRemote(action, message = "") {
    if (!remoteMode || !selectedPath || !actionNames.has(action)) return false;
    const parts = selectedPath.split("/");
    if (parts.length !== 2) return false;
    const [targetUid, targetSessionId] = parts;
    const eventsRef = db.ref(`eliza/reactions/${targetUid}/${targetSessionId}`);
    eventsRef.push({
      action,
      message: String(message || "").slice(0, 100),
      sender: "Karen",
      createdAt: firebase.database.ServerValue.TIMESTAMP
    }).then(() => {
      remoteStatus.textContent = `Reacción enviada a ${selectedLabel}.`;
    }).catch(error => {
      remoteStatus.textContent = "No se pudo enviar la reacción. Revisa las reglas de Firebase.";
      console.error("Karen remote action:", error);
    });
    return true;
  }
  window.elizaSendRemoteAction = sendRemote;

  function leaveRemoteSession() {
    remoteMode = false;
    window.ELIZA_REMOTE_MODE = false;
    if (customMessageBox) customMessageBox.hidden = true;
    if (exitButton) exitButton.hidden = true;
    enterButton.hidden = false;
    enterButton.disabled = !selectedPath;
    enterButton.textContent = "Entrar a la sesión";
    remoteStatus.textContent = "Has salido de la sesión de Karen.";
    if (typeof window.elizaSay === "function") window.elizaSay("¡Me voy por ahora! Puedes elegir otra sesión.");
  }

  if (exitButton) exitButton.addEventListener("click", leaveRemoteSession);
  window.elizaLeaveRemoteSession = leaveRemoteSession;

  enterButton.addEventListener("click", () => {
    if (!selectedPath) return;
    const parts = selectedPath.split("/");
    if (parts.length !== 2) return;
    const [targetUid, targetSessionId] = parts;
    const eventRef = db.ref(`eliza/reactions/${targetUid}/${targetSessionId}`).push();
    eventRef.set({
      action: "enter",
      sender: "Karen",
      createdAt: firebase.database.ServerValue.TIMESTAMP
    }).then(() => {
      remoteMode = true;
      window.ELIZA_REMOTE_MODE = true;
      enterButton.hidden = true;
      if (exitButton) exitButton.hidden = false;
      if (customMessageBox) customMessageBox.hidden = false;
      remoteStatus.textContent = `Karen está visitando: ${selectedLabel}.`;
      if (typeof window.elizaSay === "function") window.elizaSay("¡Ya me colé! Ahora puedo hacer travesuras aquí.");
    }).catch(error => {
      remoteStatus.textContent = "No se pudo entrar. Revisa las reglas de Firebase.";
      console.error("Karen remote enter:", error);
    });
  });

  function requestVisitorName() {
    return new Promise(resolve => {
      const saved = (() => { try { return localStorage.getItem("cumple-visitor-name") || ""; } catch (_) { return ""; } })();
      const confirmedThisVisit = (() => { try { return sessionStorage.getItem("cumple-visitor-name-confirmed") === "1"; } catch (_) { return false; } })();

      if (!nameGate || !nameForm || !nameInput) {
        visitorName = saved || "Invitado";
        resolve(visitorName);
        return;
      }

      // sessionStorage persiste al recargar y al navegar entre las páginas del mismo sitio,
      // pero se reinicia al iniciar una nueva sesión de pestaña/navegador.
      if (confirmedThisVisit) {
        visitorName = saved || "Invitado";
        nameGate.classList.remove("is-open");
        resolve(visitorName);
        return;
      }

      nameInput.value = saved;
      nameGate.classList.add("is-open");
      window.setTimeout(() => nameInput.focus(), 80);
      const submitName = event => {
        event.preventDefault();
        const value = String(nameInput.value || "").trim().replace(/\s+/g, " ").slice(0, 32);
        if (!value) { nameInput.focus(); return; }
        visitorName = value;
        try {
          localStorage.setItem("cumple-visitor-name", value);
          sessionStorage.setItem("cumple-visitor-name-confirmed", "1");
        } catch (_) {}
        nameGate.classList.remove("is-open");
        nameForm.removeEventListener("submit", submitName);
        resolve(visitorName);
      };
      nameForm.addEventListener("submit", submitName);
    });
  }

  requestVisitorName().then(() => Promise.all(scriptUrls.map(loadScript))).then(() => {
    const appName = "eliza-presence";
    app = firebase.apps.find(item => item.name === appName) || firebase.initializeApp(config, appName);
    const auth = app.auth();
    db = app.database();
    statusEl.textContent = "Identificando esta sesión…";
    return auth.signInAnonymously().then(credential => {
      ownUid = credential.user.uid;
      ownSessionId = getSessionId();
      const presenceRoot = db.ref("eliza/presence");
      ownRef = presenceRoot.child(ownUid).child(ownSessionId);
      const connectedRef = db.ref(".info/connected");

      statusEl.textContent = "Conectando con la invitación…";
      connectedRef.on("value", snapshot => {
        if (snapshot.val() !== true) {
          statusEl.textContent = "Reconectando…";
          return;
        }
        ownRef.onDisconnect().remove().then(() => ownRef.set({
          name: visitorName,
          page: pageLabel(),
          connectedAt: firebase.database.ServerValue.TIMESTAMP
        })).then(() => {
          statusEl.textContent = "Conexión en vivo activa.";
        }).catch(error => {
          statusEl.textContent = "Firebase rechazó la conexión. Revisa las reglas de la base de datos.";
          console.error("Karen presence:", error);
        });
      });

      // Cada visitante escucha exclusivamente las reacciones dirigidas a su propia pestaña.
      const ownReactionsRef = db.ref(`eliza/reactions/${ownUid}/${ownSessionId}`);
      const listenerStartedAt = Date.now();
      remoteListener = ownReactionsRef;
      ownReactionsRef.on("child_added", snapshot => {
        const event = snapshot.val() || {};
        const createdAt = Number(event.createdAt || 0);
        if (createdAt && createdAt < listenerStartedAt - 15000) return;
        if (event.action === "enter") dispatchRemote("enter");
        else if (actionNames.has(event.action)) dispatchRemote(event.action, event.message || "");
        // El historial se limpia después de reproducir para no repetir reacciones al recargar.
        snapshot.ref.remove().catch(error => console.warn("No se pudo limpiar la reacción:", error));
      }, error => console.error("Karen incoming reactions:", error));

      presenceRoot.on("value", renderSessions, error => {
        statusEl.textContent = "No se pudo leer la lista de invitados. Revisa las reglas de Firebase.";
        console.error("Karen presence:", error);
      });
      window.addEventListener("pagehide", () => ownRef.remove());
    });
  }).catch(error => {
    statusEl.textContent = "No se pudo conectar con Firebase. Revisa la configuración e inténtalo de nuevo.";
    console.error("Karen Firebase:", error);
  });
})();
