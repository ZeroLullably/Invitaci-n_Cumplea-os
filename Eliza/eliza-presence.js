(() => {
  "use strict";
  const statusEl = document.getElementById("eliza-presence-status");
  const listEl = document.getElementById("eliza-presence-list");
  const countEl = document.getElementById("eliza-online-count");
  const selectedEl = document.getElementById("eliza-presence-selected");
  if (!statusEl || !listEl || !countEl || !selectedEl) return;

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
        id = window.crypto && crypto.randomUUID
          ? crypto.randomUUID()
          : "tab-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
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

  function renderSessions(snapshot, ownUid, ownSessionId) {
    const sessions = [];
    snapshot.forEach(userNode => {
      userNode.forEach(sessionNode => {
        if (userNode.key === ownUid && sessionNode.key === ownSessionId) return;
        const data = sessionNode.val() || {};
        sessions.push({
          path: `${userNode.key}/${sessionNode.key}`,
          data
        });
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
      label.textContent = `Invitado ${index + 1} · ${session.data.page || "En la invitación"}`;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Entrar";
      button.setAttribute("aria-label", `Elegir la sesión de ${label.textContent}`);
      button.addEventListener("click", () => {
        window.ELIZA_TARGET_SESSION_PATH = session.path;
        window.ELIZA_TARGET_SESSION_LABEL = label.textContent;
        try { localStorage.setItem("eliza-target-session", session.path); } catch (_) {}
        selectedEl.textContent = `Sesión elegida: ${label.textContent}.`;
        if (typeof window.elizaSay === "function") window.elizaSay("¡Ya elegí a mi próxima víctima! Jejeje.");
      });
      row.append(label, button);
      listEl.appendChild(row);
    });
  }

  Promise.all(scriptUrls.map(loadScript)).then(() => {
    const appName = "eliza-presence";
    const app = firebase.apps.find(item => item.name === appName) ||
      firebase.initializeApp(config, appName);
    const auth = app.auth();
    const db = app.database();

    statusEl.textContent = "Identificando esta sesión…";
    return auth.signInAnonymously().then(credential => {
      const ownUid = credential.user.uid;
      const ownSessionId = getSessionId();
      const presenceRoot = db.ref("eliza/presence");
      const ownRef = presenceRoot.child(ownUid).child(ownSessionId);
      const connectedRef = db.ref(".info/connected");

      statusEl.textContent = "Conectando con la invitación…";
      connectedRef.on("value", snapshot => {
        if (snapshot.val() !== true) {
          statusEl.textContent = "Reconectando…";
          return;
        }
        ownRef.onDisconnect().remove().then(() => ownRef.set({
          page: pageLabel(),
          connectedAt: firebase.database.ServerValue.TIMESTAMP
        })).then(() => {
          statusEl.textContent = "Conexión en vivo activa.";
        }).catch(error => {
          statusEl.textContent = "Firebase rechazó la conexión. Revisa las reglas de la base de datos.";
          console.error("Eliza presence:", error);
        });
      });

      presenceRoot.on("value",
        snapshot => renderSessions(snapshot, ownUid, ownSessionId),
        error => {
          statusEl.textContent = "No se pudo leer la lista de invitados. Revisa las reglas de Firebase.";
          console.error("Eliza presence:", error);
        }
      );

      window.addEventListener("pagehide", () => ownRef.remove());
    });
  }).catch(error => {
    statusEl.textContent = "No se pudo conectar con Firebase. Revisa la configuración e inténtalo de nuevo.";
    console.error("Eliza Firebase:", error);
  });
})();
