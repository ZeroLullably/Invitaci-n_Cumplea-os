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
  const scriptLoadPromises = new Map();
  function loadScript(url) {
    if (scriptLoadPromises.has(url)) return scriptLoadPromises.get(url);
    const promise = new Promise((resolve, reject) => {
      const existing = [...document.scripts].find(s => s.src === url);
      if (existing && existing.dataset.loaded === "1") { resolve(); return; }
      const script = existing || document.createElement("script");
      const onLoad = () => { script.dataset.loaded = "1"; resolve(); };
      const onError = () => reject(new Error("No se pudo cargar Firebase: " + url));
      script.addEventListener("load", onLoad, { once: true });
      script.addEventListener("error", onError, { once: true });
      if (!existing) { script.src = url; document.head.appendChild(script); }
    });
    scriptLoadPromises.set(url, promise);
    return promise;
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
  // Se comparte con el manejador del botón, que vive fuera del callback de autenticación.
  let registerChatController = null;
  let unregisterChatController = null;
  let visitorName = "";
  let selectedPath = "";
  let selectedLabel = "";
  let remoteMode = false;

  function isMascotController() {
    try {
      return sessionStorage.getItem("karen-unlocked") === "1" ||
        sessionStorage.getItem("eliza-unlocked") === "1" ||
        sessionStorage.getItem("eliza-mascot-unlocked") === "1";
    } catch (_) { return false; }
  }

  function unlockedControllerMascots() {
    const mascots = [];
    try {
      if (sessionStorage.getItem("karen-unlocked") === "1") mascots.push("Karen");
      if (sessionStorage.getItem("eliza-unlocked") === "1" ||
          sessionStorage.getItem("eliza-mascot-unlocked") === "1") mascots.push("Eliza");
    } catch (_) {}
    return mascots.length ? mascots : ["Karen"];
  }

  function currentControllerMascot() {
    try {
      return sessionStorage.getItem("eliza-mascot-unlocked") === "1" ? "Eliza" : "Karen";
    } catch (_) { return "Karen"; }
  }

  try {
    selectedPath = sessionStorage.getItem("karen-target-session") || "";
    selectedLabel = sessionStorage.getItem("karen-target-session-label") || "";
    window.ELIZA_TARGET_SESSION_NAME = sessionStorage.getItem("karen-target-guest-name") || sessionStorage.getItem("karen-target-session-name") || selectedLabel.split(" · ")[0] || "";
    remoteMode = sessionStorage.getItem("karen-remote-session-active") === "1" && !!selectedPath;
  } catch (_) {}
  let remoteListener = null;
  let targetReconnectTimer = null;
  const TARGET_RECONNECT_GRACE_MS = 12000;

  function clearTargetReconnectTimer() {
    if (targetReconnectTimer) {
      window.clearTimeout(targetReconnectTimer);
      targetReconnectTimer = null;
    }
  }

  function clearSelectedTarget(message) {
    clearTargetReconnectTimer();
    selectedPath = "";
    selectedLabel = "";
    remoteMode = false;
    window.ELIZA_REMOTE_MODE = false;
    try {
      sessionStorage.removeItem("karen-target-session");
      sessionStorage.removeItem("karen-target-session-label");
      sessionStorage.removeItem("karen-target-session-name");
      sessionStorage.removeItem("karen-target-guest-name");
      sessionStorage.removeItem("karen-remote-session-active");
    } catch (_) {}
    enterButton.disabled = true;
    enterButton.hidden = false;
    enterButton.textContent = "Entrar a la sesión";
    if (exitButton) exitButton.hidden = true;
    if (customMessageBox) customMessageBox.hidden = true;
    if (selectedEl) selectedEl.textContent = message || "La sesión elegida se desconectó. Elige otra.";
    if (remoteStatus) remoteStatus.textContent = "El invitado se desconectó.";
    if (remoteListener) { remoteListener.off(); remoteListener = null; }
  }

  function scheduleTargetReconnectCheck() {
    if (!remoteMode || !selectedPath || targetReconnectTimer) return;
    const pathAtDisconnect = selectedPath;
    targetReconnectTimer = window.setTimeout(() => {
      targetReconnectTimer = null;
      if (!db || !remoteMode || selectedPath !== pathAtDisconnect) return;
      db.ref(`eliza/presence/${pathAtDisconnect}`).once("value")
        .then(snapshot => {
          if (snapshot.exists()) return; // La misma pestaña volvió a registrarse.
          leaveRemoteSession();
          clearSelectedTarget("La sesión terminó. Elige otra para volver a conectarte.");
        })
        .catch(error => console.warn("No se pudo verificar la sesión remota:", error));
    }, TARGET_RECONNECT_GRACE_MS);
  }

  const actionNames = new Set([
    "burlarse", "saludar", "sonreir", "enojarse", "llorar", "nervios",
    "eliza-1", "eliza-2", "eliza-3", "eliza-4", "eliza-5", "eliza-7", "eliza-8", "eliza-9",
    "eliza-10", "eliza-10_1", "eliza-10_2", "eliza-10_3", "eliza-10_4", "eliza-10_5"
  ]);

  window.ELIZA_REMOTE_MODE = remoteMode;

  function dispatchRemote(action, message, sender = "Karen") {
    const eventName = action === "enter" ? "eliza:remote-enter" :
      action === "leave" ? "eliza:remote-leave" : "eliza:remote-action";
    window.dispatchEvent(new CustomEvent(eventName, { detail: { action, message, sender } }));
  }

  function dispatchIncomingRemoteEvent(event) {
    if (!event || typeof event !== "object") return;
    const sender = event.sender || "Karen";
    if (event.action === "enter") dispatchRemote("enter", "", sender);
    else if (event.action === "leave") dispatchRemote("leave", "", sender);
    else if (event.action === "peek") {
      window.dispatchEvent(new CustomEvent("eliza:remote-peek", {
        detail: { kind: event.kind, visible: event.visible === true, sender }
      }));
    } else if (event.action === "navigate" && ["inicio", "detalles", "asistencia", "extras", "ingredientes"].includes(event.section)) {
      window.dispatchEvent(new CustomEvent("eliza:remote-navigate", { detail: { section: event.section, sender } }));
    } else if (event.action === "list" && ["movie", "music"].includes(event.kind)) {
      window.dispatchEvent(new CustomEvent("eliza:remote-list", { detail: { kind: event.kind, visible: event.visible === true, sender } }));
    } else if (actionNames.has(event.action)) {
      dispatchRemote(event.action, event.message || "", sender);
    }
  }

  function selectSession(path, label, guestName = "") {
    if (remoteMode) leaveRemoteSession();
    selectedPath = path;
    selectedLabel = label;
    window.ELIZA_TARGET_SESSION_PATH = path;
    window.ELIZA_TARGET_SESSION_LABEL = label;
    const selectedName = String(label || "Invitado").split(" · ")[0].trim();
    const selectedGuestName = String(guestName || selectedName).trim();
    window.ELIZA_TARGET_SESSION_NAME = selectedGuestName;
    try {
      sessionStorage.setItem("karen-target-session", path);
      sessionStorage.setItem("karen-target-session-label", label);
      sessionStorage.setItem("karen-target-session-name", selectedName);
      sessionStorage.setItem("karen-target-guest-name", selectedGuestName);
      sessionStorage.removeItem("karen-remote-session-active");
    } catch (_) {}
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
      const sessionGuestName = String(session.data.guestName || "").trim();
      label.textContent = sessionLabel;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = selectedPath === session.path ? (remoteMode ? "Conectada" : "Elegida") : "Elegir";
      button.setAttribute("aria-label", `Elegir la sesión de ${sessionLabel}`);
      button.addEventListener("click", () => selectSession(session.path, sessionLabel, sessionGuestName));
      row.append(label, button);
      listEl.appendChild(row);
    });
    if (selectedPath) {
      const targetIsPresent = sessions.some(item => item.path === selectedPath);
      if (targetIsPresent) {
        clearTargetReconnectTimer();
      } else if (remoteMode) {
        // Un cambio de sección provoca una reconexión breve de Firebase.
        // Esperamos antes de considerar que el invitado abandonó la sesión.
        scheduleTargetReconnectCheck();
      } else {
        clearSelectedTarget("La sesión elegida ya no está disponible. Elige otra.");
      }
    }
  }

  function pushRemoteEvent(payload, successMessage) {
    if (!remoteMode || !selectedPath || !db) return false;
    const parts = selectedPath.split("/");
    if (parts.length !== 2) return false;
    const [targetUid, targetSessionId] = parts;
    const event = {
      ...payload,
      sender: currentControllerMascot(),
      senderUid: ownUid || "",
      senderClientId: ownSessionId || "",
      createdAt: firebase.database.ServerValue.TIMESTAMP
    };
    const guestWrite = db.ref(`eliza/reactions/${targetUid}/${targetSessionId}`).push(event);
    const controllersWrite = db.ref(`eliza/controllerEvents/${targetUid}/${targetSessionId}`).push(event);
    Promise.all([guestWrite, controllersWrite]).then(() => {
      if (successMessage) remoteStatus.textContent = successMessage;
    }).catch(error => {
      remoteStatus.textContent = "La acción no pudo sincronizarse con todos. Revisa las reglas de Firebase para controllerEvents.";
      console.error("Karen remote event broadcast:", error);
    });
    return true;
  }

  function sendRemote(action, message = "") {
    if (!actionNames.has(action)) return false;
    return pushRemoteEvent({
      action,
      message: String(message || "").slice(0, 100)
    }, `Reacción enviada a ${selectedLabel}.`);
  }
  window.elizaSendRemoteAction = sendRemote;

  window.elizaSendRemotePeek = (kind, visible) => {
    if (kind !== "movie" && kind !== "music") return false;
    return pushRemoteEvent({ action: "peek", kind, visible: Boolean(visible) });
  };
  window.elizaSendRemoteNavigate = async section => {
    if (!remoteMode || !["inicio", "detalles", "asistencia", "extras", "ingredientes"].includes(section)) return false;
    return pushRemoteEvent({ action: "navigate", section });
  };
  window.elizaSendRemoteList = (kind, visible) => {
    if (!remoteMode || !["movie", "music"].includes(kind)) return false;
    return pushRemoteEvent({ action: "list", kind, visible: Boolean(visible) });
  };

  function stopChatRoomIfAvailable() {
    if (typeof window.elizaStopChatRoom === "function") window.elizaStopChatRoom();
  }

  function leaveRemoteSession() {
    if (!remoteMode) return;
    // Avisar al invitado antes de desactivar localmente la conexión.
    pushRemoteEvent({ action: "leave" });
    if (typeof window.elizaStopControllerEvents === "function") window.elizaStopControllerEvents();
    if (selectedPath && db && isMascotController()) {
      if (typeof unregisterChatController === "function") {
        unregisterChatController(selectedPath).catch(error => {
          console.warn("No se pudo retirar este controlador del chat:", error);
        });
      } else {
        console.warn("El registro de salida todavía no está disponible; se cerrará la conexión local.");
      }
    }
    stopChatRoomIfAvailable();
    remoteMode = false;
    window.ELIZA_REMOTE_MODE = false;
    window.dispatchEvent(new CustomEvent("eliza:remote-mode-change", { detail: { active: false } }));
    try { sessionStorage.removeItem("karen-remote-session-active"); } catch (_) {}
    if (customMessageBox) customMessageBox.hidden = true;
    if (exitButton) exitButton.hidden = true;
    enterButton.hidden = false;
    enterButton.disabled = !selectedPath;
    enterButton.textContent = "Entrar a la sesión";
    if (selectedEl) selectedEl.textContent = selectedLabel
      ? `Sesión elegida: ${selectedLabel}. Ya no estás conectada.`
      : "Ya no estás conectada a ninguna sesión.";
    remoteStatus.textContent = "Has salido de la conexión.";
    if (typeof window.elizaSay === "function") window.elizaSay("¡Me voy por ahora! Puedes elegir otra sesión.");
    if (listEl) listEl.querySelectorAll(".eliza-presence-item").forEach(row => {
      const button = row.querySelector("button");
      if (button && button.textContent === "Conectada") button.textContent = "Elegida";
    });
  }

  if (exitButton) exitButton.addEventListener("click", leaveRemoteSession);
  window.elizaLeaveRemoteSession = leaveRemoteSession;

  enterButton.addEventListener("click", () => {
    if (!selectedPath) return;
    const parts = selectedPath.split("/");
    if (parts.length !== 2) return;
    const [targetUid, targetSessionId] = parts;
    let failedStep = "registrar el acceso privado (chatAccess)";
    if (!db || typeof registerChatController !== "function") {
      remoteStatus.textContent = "Firebase todavía está inicializándose. Espera unos segundos e inténtalo de nuevo.";
      console.warn("Karen remote enter: Firebase/chatAccess aún no está listo.", {
        databaseReady: Boolean(db),
        registerReady: typeof registerChatController === "function"
      });
      return;
    }
    const event = {
      action: "enter",
      sender: currentControllerMascot(),
      senderUid: ownUid || "",
      senderClientId: ownSessionId || "",
      createdAt: firebase.database.ServerValue.TIMESTAMP
    };
    const eventRef = db.ref(`eliza/reactions/${targetUid}/${targetSessionId}`).push();
    const controllerEventRef = db.ref(`eliza/controllerEvents/${targetUid}/${targetSessionId}`).push();
    registerChatController(selectedPath).then(() => {
      failedStep = "enviar el aviso de entrada";
      return Promise.all([eventRef.set(event), controllerEventRef.set(event)]);
    }).then(() => {
      remoteMode = true;
      if (typeof window.elizaStartControllerEvents === "function") {
        window.elizaStartControllerEvents(selectedPath);
      } else {
        throw new Error("El canal compartido de controladores todavía no está listo.");
      }
      if (typeof window.elizaStartChatRoom === "function") {
        window.elizaStartChatRoom(selectedPath);
      }
      window.ELIZA_REMOTE_MODE = true;
      window.dispatchEvent(new CustomEvent("eliza:remote-mode-change", { detail: { active: true } }));
      try {
        sessionStorage.setItem("karen-target-session", selectedPath);
        sessionStorage.setItem("karen-target-session-label", selectedLabel);
        sessionStorage.setItem("karen-remote-session-active", "1");
      } catch (_) {}
      enterButton.hidden = true;
      if (exitButton) exitButton.hidden = false;
      if (customMessageBox) customMessageBox.hidden = false;
      remoteStatus.textContent = `${currentControllerMascot()} está visitando: ${selectedLabel}.`;
      if (typeof window.elizaSay === "function") window.elizaSay(`¡${currentControllerMascot()} ya se coló! Ahora puede hacer travesuras aquí.`);
    }).catch(error => {
      const code = String(error && error.code || "sin código");
      const detail = String(error && error.message || error || "Error desconocido");
      remoteStatus.textContent = `No se pudo completar el paso: ${failedStep}. (${code})`;
      console.error("Karen remote enter:", { step: failedStep, code, message: detail, error });
    });
  });

  function requestVisitorName() {
    if (window.KAREN_NAME_READY && typeof window.KAREN_NAME_READY.then === "function") {
      return window.KAREN_NAME_READY.then(name => {
        visitorName = String(name || window.KAREN_VISITOR_NAME || "Invitado");
        return visitorName;
      });
    }
    try { visitorName = localStorage.getItem("cumple-visitor-name") || "Invitado"; }
    catch (_) { visitorName = "Invitado"; }
    return Promise.resolve(visitorName);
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
      // Chat privado y temporal por sesión: solo Karen desbloqueada y el invitado conectado.
      const chatList = document.getElementById("eliza-chat-list");
      const chatForm = document.getElementById("eliza-chat-form");
      const chatInput = document.getElementById("eliza-chat-input");
      const chatStatus = document.getElementById("eliza-chat-status");
      let chatRef = null;
      let chatStarted = false;
      let chatAccessRef = null;
      const CHAT_VISIBLE_MS = 6500;
      let controllerEventsRef = null;
      let controllerEventsPath = "";
      const CONTROLLER_EVENT_WINDOW_MS = 20000;

      function stopControllerEvents() {
        if (controllerEventsRef) controllerEventsRef.off("child_added");
        controllerEventsRef = null;
        controllerEventsPath = "";
      }

      function startControllerEvents(roomPath) {
        if (!roomPath || !isMascotController()) return;
        if (controllerEventsRef && controllerEventsPath === roomPath) return;
        stopControllerEvents();
        controllerEventsPath = roomPath;
        controllerEventsRef = db.ref(`eliza/controllerEvents/${roomPath}`).limitToLast(80);
        const startedAt = Date.now();
        controllerEventsRef.on("child_added", snapshot => {
          const event = snapshot.val() || {};
          // Evita reproducir en esta misma pestaña la acción que acaba de enviar.
          if (event.senderClientId && event.senderClientId === ownSessionId) return;
          const createdAt = Number(event.createdAt || 0);
          if (!createdAt || Date.now() - createdAt > CONTROLLER_EVENT_WINDOW_MS || createdAt < startedAt - 1500) return;
          dispatchIncomingRemoteEvent(event);
        }, error => console.error("Karen controller event broadcast:", error));
      }
      // El botón Entrar vive fuera del callback de autenticación; exponer
      // el inicio del listener evita el ReferenceError de la v47.
      window.elizaStartControllerEvents = startControllerEvents;
      window.elizaStopControllerEvents = stopControllerEvents;

      function accessRefFor(roomPath) {
        return db.ref(`eliza/chatAccess/${roomPath}`);
      }

      registerChatController = function (roomPath) {
        const ref = accessRefFor(roomPath);
        return ref.transaction(current => {
          const access = current || {};
          const controllers = { ...(access.controllers || {}) };
          const roles = { ...(access.controllerRoles || {}) };
          const userRoles = { ...(roles[ownUid] || {}) };
          unlockedControllerMascots().forEach(mascot => { userRoles[mascot] = true; });
          roles[ownUid] = userRoles;
          controllers[ownUid] = true;
          return {
            ...access,
            active: true,
            controllers,
            controllerRoles: roles,
            updatedAt: Date.now()
          };
        }).then(result => {
          if (!result.committed) throw new Error("No se pudo registrar el controlador del chat.");
          return result.snapshot;
        });
      };

      unregisterChatController = function (roomPath) {
        const ref = accessRefFor(roomPath);
        return ref.transaction(current => {
          if (!current) return current;
          const access = current;
          const controllers = { ...(access.controllers || {}) };
          const roles = { ...(access.controllerRoles || {}) };
          // Al salir se retira únicamente esta cuenta controladora.
          // Los demás controladores conservan sus permisos.
          delete roles[ownUid];
          delete controllers[ownUid];
          const active = Object.keys(controllers).length > 0;
          return {
            ...access,
            active,
            controllers,
            controllerRoles: roles,
            updatedAt: Date.now()
          };
        });
      };

      function stopChatRoom() {
        if (chatRef && chatStarted) chatRef.off("child_added");
        chatRef = null;
        chatStarted = false;
        if (chatList) {
          chatList.replaceChildren();
          chatList.hidden = true;
        }
        if (chatForm) {
          chatForm.querySelectorAll("textarea, button").forEach(control => {
            control.disabled = true;
          });
        }
      }

      function startChatRoom(roomPath) {
        if (!roomPath || !chatList || !chatForm || !chatInput) return;
        const nextRef = db.ref(`eliza/messages/${roomPath}`);
        if (chatRef && chatStarted && chatRef.toString() === nextRef.toString()) return;

        stopChatRoom();
        chatRef = nextRef;
        chatStarted = true;
        chatForm.querySelectorAll("textarea, button").forEach(control => {
          control.disabled = false;
        });
        if (chatStatus) chatStatus.textContent = "Conexión privada activa.";

        chatRef.on("child_added", snapshot => {
          const item = snapshot.val() || {};
          const createdAt = Number(item.createdAt || 0);
          const age = Date.now() - createdAt;

          // No recuperar mensajes vencidos; limpiar también el registro de Firebase.
          if (!createdAt || age > CHAT_VISIBLE_MS + 2500) {
            snapshot.ref.remove().catch(error => {
              console.warn("No se pudo limpiar un mensaje vencido:", error);
            });
            return;
          }

          const entry = document.createElement("article");
          entry.className = "eliza-chat-message";
          const author = document.createElement("strong");
          author.textContent = String(item.name || "Invitado").slice(0, 32);
          const body = document.createElement("p");
          body.textContent = String(item.text || "").slice(0, 500);
          entry.append(author, body);
          chatList.appendChild(entry);
          chatList.hidden = false;

          // El mensaje se retira de ambas pantallas y de Firebase tras unos segundos.
          const remaining = Math.max(500, CHAT_VISIBLE_MS - Math.max(0, age));
          window.setTimeout(() => {
            entry.remove();
            if (!chatList.children.length) chatList.hidden = true;
            snapshot.ref.remove().catch(error => {
              console.warn("No se pudo eliminar el mensaje temporal:", error);
            });
          }, remaining);
        }, error => {
          if (chatStatus) chatStatus.textContent = "No se pudieron cargar los mensajes. Revisa el acceso privado de Firebase.";
          console.error("Karen private chat read:", error);
        });
      }

      window.elizaStopChatRoom = stopChatRoom;
      window.elizaStartChatRoom = roomPath => {
        if (isMascotController() && roomPath) startChatRoom(roomPath);
      };

      window.addEventListener("eliza:controller-unlocked", event => {
        if (!event.detail || !["Karen", "Eliza"].includes(event.detail.mascot)) return;
        if (remoteMode && selectedPath) {
          registerChatController(selectedPath)
            .then(() => { startChatRoom(selectedPath); startControllerEvents(selectedPath); })
            .catch(error => {
              if (chatStatus) chatStatus.textContent = "No se pudo activar el chat privado.";
              console.error("Controller chat activation:", error);
            });
        }
      });

      window.elizaLoadChat = () => {
        if (isMascotController()) {
          if (remoteMode && selectedPath) startChatRoom(selectedPath);
          else if (chatStatus) chatStatus.textContent = "No hay ninguna intrusa detectada.";
        } else if (chatStatus) {
          chatStatus.textContent = "El chat estará disponible cuando Karen o Eliza se conecten contigo.";
        }
      };

      if (isMascotController()) {
        // Al navegar entre secciones, recuperar el acceso de la sesión remota seleccionada.
        if (remoteMode && selectedPath) {
          chatAccessRef = accessRefFor(selectedPath);
          registerChatController(selectedPath).then(() => { startChatRoom(selectedPath); startControllerEvents(selectedPath); }).catch(error => {
            if (chatStatus) chatStatus.textContent = "No se pudo activar el chat privado.";
            console.error("Karen chat access restore:", error);
          });
        } else {
          stopChatRoom();
        }
      } else {
        // El invitado solo escucha su propia ruta y únicamente con acceso activo de Karen.
        const ownChatAccessRef = db.ref(`eliza/chatAccess/${ownUid}/${ownSessionId}`);
        ownChatAccessRef.on("value", snapshot => {
          const access = snapshot.val() || {};
          if (access.active === true) {
            startChatRoom(`${ownUid}/${ownSessionId}`);
          } else {
            stopChatRoom();
            if (chatStatus) chatStatus.textContent = "Esperando a que Karen o Eliza se conecten contigo.";
          }
        }, error => {
          if (chatStatus) chatStatus.textContent = "No se pudo comprobar el acceso privado al chat.";
          console.error("Karen chat access read:", error);
        });
      }

      if (chatForm && chatInput) {
        chatForm.addEventListener("submit", event => {
          event.preventDefault();
          const message = String(chatInput.value || "").trim();
          if (!message) return;

          if (!chatRef || !chatStarted) {
            if (chatStatus) chatStatus.textContent = "El chat solo está disponible durante una conexión activa.";
            return;
          }

          if (chatStatus) chatStatus.textContent = "Enviando…";
          const sendButton = chatForm.querySelector("button");
          if (sendButton) sendButton.disabled = true;

          chatRef.push({
            name: String(isMascotController() ? currentControllerMascot() : (visitorName || "Invitado")).slice(0, 32),
            text: message.slice(0, 500),
            createdAt: firebase.database.ServerValue.TIMESTAMP
          }).then(() => {
            chatInput.value = "";
            if (chatStatus) chatStatus.textContent = "Mensaje enviado.";
          }).catch(error => {
            if (chatStatus) chatStatus.textContent = "No se pudo enviar el mensaje. Revisa el acceso privado de Firebase.";
            console.error("Karen private chat send:", error);
          }).finally(() => {
            if (sendButton) sendButton.disabled = !chatStarted;
          });
        });
      }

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
          guestName: (function(){ try { return sessionStorage.getItem("karen-own-guest-name") || ""; } catch (_) { return ""; } })(),
          page: pageLabel(),
          connectedAt: firebase.database.ServerValue.TIMESTAMP
        })).then(() => {
          statusEl.textContent = "Conexión en vivo activa.";
        }).catch(error => {
          statusEl.textContent = "Firebase rechazó la conexión. Revisa las reglas de la base de datos.";
          console.error("Karen presence:", error);
        });
      });

      window.addEventListener("karen:guest-name", event => {
        const guestName = String(event.detail && event.detail.name || "").trim();
        try {
          if (guestName) sessionStorage.setItem("karen-own-guest-name", guestName);
          else sessionStorage.removeItem("karen-own-guest-name");
        } catch (_) {}
        if (ownRef) ownRef.update({ guestName }).catch(error => console.error("Karen guest name:", error));
      });

      // Cada visitante escucha exclusivamente las reacciones dirigidas a su propia pestaña.
      const ownReactionsRef = db.ref(`eliza/reactions/${ownUid}/${ownSessionId}`);
      const listenerStartedAt = Date.now();
      remoteListener = ownReactionsRef;
      ownReactionsRef.on("child_added", snapshot => {
        const event = snapshot.val() || {};
        const createdAt = Number(event.createdAt || 0);
        if (createdAt && createdAt < listenerStartedAt - 15000) return;
        dispatchIncomingRemoteEvent(event);
        // El invitado consume y elimina sus eventos; el canal compartido de controladores
        // no se elimina aquí porque Karen y Eliza deben poder recibir el mismo evento.
        snapshot.ref.remove().catch(error => console.warn("No se pudo limpiar la reacción:", error));
      }, error => console.error("Karen incoming reactions:", error));

      presenceRoot.on("value", snapshot => {
        renderSessions(snapshot);
        if (remoteMode && selectedPath) {
          const targetExists = snapshot.hasChild(selectedPath);
          if (targetExists) {
            clearTargetReconnectTimer();
            window.ELIZA_REMOTE_MODE = true;
            enterButton.hidden = true;
            if (exitButton) exitButton.hidden = false;
            if (customMessageBox) customMessageBox.hidden = false;
            selectedEl.textContent = `Conectada a: ${selectedLabel || "la sesión elegida"}.`;
            remoteStatus.textContent = `Karen sigue dentro de: ${selectedLabel || "esta sesión"}.`;
          } else {
            scheduleTargetReconnectCheck();
          }
        }
      }, error => {
        statusEl.textContent = "No se pudo leer la lista de invitados. Revisa las reglas de Firebase.";
        console.error("Karen presence:", error);
      });
      // No borrar la presencia en pagehide: navegar entre secciones recarga el
      // documento, pero debe conservar la misma sesión hasta que se cierre la pestaña.
      // onDisconnect().remove() se encarga de limpiar al desconectarse realmente.
    });
  }).catch(error => {
    statusEl.textContent = "No se pudo conectar con Firebase. Revisa la configuración e inténtalo de nuevo.";
    console.error("Karen Firebase:", error);
  });
})();
