/* Sugerencias musicales: el backend valida el invitado, el límite y agrega la canción a Spotify. */
(() => {
  const endpoint = window.KAREN_CONFIG && window.KAREN_CONFIG.SCRIPT_URL;
  const $ = id => document.getElementById(id);
  const guest = $("music-guest"), link = $("music-link"), submit = $("music-submit");
  const status = $("music-status-message"), toggle = $("music-list-toggle");
  const panel = $("music-list-panel"), content = $("music-list-content");
  if (!guest || !submit) return;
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

  let limit = 3, saved = 0, requestNo = 0;
  let musicListLoading = false;
  let lastMusicListSnapshot = "";

  function say(message, error=false) {
    status.textContent = message;
    status.classList.toggle("is-error", error);
  }
  function request(params) {
    return new Promise((resolve, reject) => {
      const cb = "karenMusicCallback_" + (++requestNo) + "_" + Date.now();
      const script = document.createElement("script");
      let settled = false;
      let timer;

      function cleanup(removeCallback = true) {
        clearTimeout(timer);
        script.onerror = null;
        script.remove();
        if (removeCallback) delete window[cb];
      }

      window[cb] = data => {
        if (settled) return;
        settled = true;
        cleanup(true);
        resolve(data);
      };

      // Mantiene un callback nulo durante dos minutos tras un timeout para
      // absorber respuestas tardías de Apps Script sin lanzar ReferenceError.
      timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup(false);
        window[cb] = function lateMusicResponseNoop() {};
        setTimeout(() => { delete window[cb]; }, 120000);
        reject(new Error("La solicitud tardó más de lo esperado. Comprueba tu conexión e inténtalo de nuevo."));
      }, 30000);

      script.onerror = () => {
        if (settled) return;
        settled = true;
        cleanup(true);
        reject(new Error("No se pudo cargar la respuesta del servidor. Inténtalo más tarde."));
      };

      script.src = endpoint + "?" + new URLSearchParams({ ...params, callback: cb, _: Date.now() }).toString();
      document.body.appendChild(script);
    });
  }
  function renderSongs(songs) {
    content.innerHTML = "";
    if (!songs.length) { content.textContent = "Todavía no hay canciones sugeridas."; return; }
    const table = document.createElement("table"); table.className = "movie-list-table";
    const head = document.createElement("thead"), hr = document.createElement("tr");
    const canModerate=remoteConnectionActive() && !!targetGuestName();
    const headers=canModerate?["Canción","Artista","Acción"]:["Canción","Artista"];
    headers.forEach(t=>{const th=document.createElement("th");th.textContent=t;hr.appendChild(th);});
    head.appendChild(hr);table.appendChild(head);
    const body=document.createElement("tbody");
    songs.forEach(song=>{
      const tr=document.createElement("tr"),td=document.createElement("td"),artist=document.createElement("td");
      const a=document.createElement("a");a.href=song.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=song.title;
      td.appendChild(a);artist.textContent=song.artist||"—";
      if(canModerate && normalizeGuestName(song.name) === normalizeGuestName(targetGuestName())){
        const actions=document.createElement("td"),remove=document.createElement("button");
        remove.type="button";remove.className="karen-suggestion-delete";remove.textContent="Eliminar canción";
        remove.addEventListener("click",async()=>{
          if(!confirm(`¿Eliminar “${song.title}” sugerida por ${song.name}?`))return;
          remove.disabled=true;
          try{
            const result=await request({action:"deleteMusicSuggestion",row:song.row,name:song.name,deleteKey:"KarenProyect01"});
            if(!result||!result.ok)throw new Error(result&&result.error||"No se pudo eliminar.");
            if(typeof window.elizaPlayLocalTease==="function")window.elizaPlayLocalTease("¡Ups! Esa canción desapareció. Jijiji.");
            if(remoteConnectionActive()&&typeof window.elizaSendRemoteAction==="function")window.elizaSendRemoteAction(window.ELIZA_CONTROLLER_MASCOT === "Eliza" ? "eliza-8" : "burlarse", "¡Ups! Esa canción desapareció. Jijiji.");
            if(remoteConnectionActive()&&typeof window.elizaSendRemoteList==="function")window.elizaSendRemoteList("music",true);
            await loadList();
          }catch(error){remove.disabled=false;alert(error.message||"No se pudo eliminar la canción.");}
        });
        actions.appendChild(remove);tr.append(td,artist,actions);
      }else tr.append(td,artist);
      body.appendChild(tr);
    });
    table.appendChild(body);content.appendChild(table);
  }
  async function loadList(options = {}){
    if(musicListLoading)return;
    const silent=options.silent===true;
    musicListLoading=true;
    if(!silent&&!lastMusicListSnapshot)content.textContent="Cargando canciones…";
    try{
      const data=await request({action:"publicMusicList"});
      if(!data||!data.ok)throw new Error(data&&data.error||"No se pudo cargar la lista.");
      const songs=data.songs||[];
      const snapshot=JSON.stringify(songs);
      if(options.forceRender===true || snapshot!==lastMusicListSnapshot){
        lastMusicListSnapshot=snapshot;
        renderSongs(songs);
      }
    }catch(e){
      if(!silent)content.textContent=e.message||"No se pudo cargar la lista de canciones.";
    }finally{musicListLoading=false;}
  }

  // Recalcula la columna de acciones al entrar o salir de la conexión remota.
  window.addEventListener("eliza:remote-mode-change",()=>{
    // Re-renderiza aunque las canciones no hayan cambiado: los permisos de
    // moderación dependen de la conexión remota activa.
    if(panel&&!panel.hidden)loadList({forceRender:true});
  });

  // Detecta sugerencias nuevas hechas desde la sesión visitada.
  window.setInterval(()=>{
    if(panel&&!panel.hidden&&remoteConnectionActive())loadList({silent:true});
  },5000);
  toggle.addEventListener("click",async()=>{
    const opening=panel.hidden;panel.hidden=!opening;toggle.setAttribute("aria-expanded",String(opening));
    toggle.textContent=opening?"Ocultar canciones sugeridas":"Ver canciones sugeridas";
    if(opening)await loadList();
    if(window.ELIZA_REMOTE_MODE&&typeof window.elizaSendRemoteList==="function")window.elizaSendRemoteList("music",opening);
  });
  window.addEventListener("eliza:remote-list",async event=>{
    if(!event.detail||event.detail.kind!=="music")return;
    const opening=event.detail.visible===true;panel.hidden=!opening;toggle.setAttribute("aria-expanded",String(opening));
    toggle.textContent=opening?"Ocultar canciones sugeridas":"Ver canciones sugeridas";
    if(opening)await loadList();
  });
  async function loadGuests(){
    submit.disabled=true;
    try{
      const data=await request({action:"musicGuests"});
      if(!data.ok)throw new Error(data.error||"No se pudieron cargar los invitados.");
      guest.innerHTML='<option value="">Selecciona tu nombre</option>';
      (data.guests||[]).forEach(name=>{const o=document.createElement("option");o.value=name;o.textContent=name;guest.appendChild(o);});
      if(!(data.guests||[]).length)say("No se encontraron personas confirmadas.",true);
      else say("Selecciona tu nombre para consultar cuántas canciones puedes agregar.");
    }catch(e){guest.innerHTML='<option value="">No se pudieron cargar los nombres</option>';say(e.message,true);}
  }
  guest.addEventListener("change",async()=>{
    window.dispatchEvent(new CustomEvent("karen:guest-name", { detail: { name: guest.value || "" } }));
    submit.disabled=true;link.value="";saved=0;
    if(!guest.value){say("Selecciona tu nombre para continuar.");return;}
    say("Consultando tu límite de canciones…");
    try{
      const data=await request({action:"musicQuota",name:guest.value});
      if(!data.ok)throw new Error(data.error||"No se pudo consultar tu límite.");
      saved=Number(data.savedCount||0);limit=Number(data.limit||3);
      const left=Math.max(0,limit-saved);
      submit.disabled=left<=0;
      say(left?`Te quedan ${left} de ${limit} canciones por sugerir.`:`Ya alcanzaste el máximo de ${limit} canciones.`);
    }catch(e){say(e.message,true);}
  });
  submit.addEventListener("click",async()=>{
    if(!guest.value)return say("Selecciona tu nombre.",true);
    const url=link.value.trim();
    if(!/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[A-Z]{2})?\/)?track\/[A-Za-z0-9]{22}(?:[/?#].*)?$/i.test(url) && !/^spotify:track:[A-Za-z0-9]{22}$/i.test(url))
      return say("Pega el enlace de una canción individual de Spotify.",true);
    submit.disabled=true;say("Agregando la canción a la playlist…");
    try{
      const data=await request({action:"submitMusicSuggestion",name:guest.value,trackUrl:url});
      if(!data.ok)throw new Error(data.error||"No se pudo agregar la canción.");
      saved=Number(data.savedCount||saved+1);limit=Number(data.limit||limit);link.value="";
      const left=Math.max(0,limit-saved);
      say(`¡"${data.title}" se agregó a la playlist! ${left?`Te quedan ${left} de ${limit} canciones.`:"Ya alcanzaste tu límite."}`);
      submit.disabled=left<=0;
      if(!panel.hidden)await loadList();
    }catch(e){
      const message = e.message || "No se pudo agregar la canción.";
      say(message.toLowerCase().includes("ya fue sugerida") ? "¡Esa canción ya está en la lista! Elige otra para evitar repetirla." : message, true);
      submit.disabled=false;
    }
  });
  loadGuests();
})();