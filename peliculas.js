/* Sugerencias de películas: selección de invitado y máximo dos películas en total por persona. */
(() => {
  const endpoint = "https://script.google.com/macros/s/AKfycbxwIIhyy-u4TFNVXUuwWOvWPWdyDxm0kCQ_kEu4cgQV8Y4cK-RD51gc1dRPetfFcMaq/exec";
  const $ = id => document.getElementById(id);
  const rows = $("movie-rows"), status = $("movie-status"), guest = $("movie-guest");
  if (!rows || !$("movie-submit") || !guest) return;
  let remaining = 2;
  function setStatus(message, error=false) {
    status.textContent = message;
    status.classList.toggle("is-error", error);
  }
  function addRow() {
    if (rows.querySelectorAll(".movie-row").length >= remaining) return;
    const row=document.createElement("div"); row.className="movie-row";
    const title=document.createElement("input"); title.className="movie-title"; title.type="text"; title.maxLength=160; title.placeholder="Nombre de la película"; title.setAttribute("aria-label","Nombre de la película");
    const platform=document.createElement("select"); platform.className="movie-platform"; platform.setAttribute("aria-label","Plataforma");
    platform.innerHTML='<option value="">Plataforma</option><option value="Disney+">Disney+</option><option value="Netflix">Netflix</option>';
    row.append(title,platform); rows.appendChild(row);
    $("movie-add").disabled=rows.querySelectorAll(".movie-row").length>=remaining;
  }
  function request(params) {
    return new Promise((resolve,reject)=>{
      const callback="karenMovieCallback";
      const old=document.getElementById("karen-movie-request"); if(old) old.remove();
      const script=document.createElement("script"); script.id="karen-movie-request";
      const timer=setTimeout(()=>{delete window[callback];script.remove();reject(new Error("La solicitud tardó demasiado. Inténtalo de nuevo."));},20000);
      window[callback]=data=>{clearTimeout(timer);delete window[callback];script.remove();resolve(data);};
      script.onerror=()=>{clearTimeout(timer);delete window[callback];script.remove();reject(new Error("No se pudo conectar. Inténtalo más tarde."));};
      script.src=endpoint+"?"+new URLSearchParams({...params,callback,_:Date.now()}).toString();
      document.body.appendChild(script);
    });
  }
  async function loadGuests() {
    try {
      const data=await request({action:"movieGuests"});
      if(!data.ok) throw new Error(data.error||"No se pudieron cargar los invitados.");
      guest.innerHTML='<option value="">Selecciona tu nombre</option>';
      (data.guests||[]).forEach(name=>{const o=document.createElement("option");o.value=name;o.textContent=name;guest.appendChild(o)});
      if(!data.guests?.length) setStatus("Todavía no hay invitados con asistencia confirmada.",true);
    } catch(e) {
      guest.innerHTML='<option value="">No se pudieron cargar los nombres</option>';
      setStatus(e.message,true);
    }
  }
  guest.addEventListener("change",async()=>{
    const name=guest.value;
    if(!name){remaining=2;$("movie-submit").disabled=false;$("movie-add").disabled=false;setStatus("Selecciona tu nombre para consultar cuántas sugerencias te quedan.");return;}
    $("movie-submit").disabled=true;$("movie-add").disabled=true;setStatus("Consultando tus sugerencias guardadas…");
    try{
      const data=await request({action:"movieQuota",name});
      if(!data.ok)throw new Error(data.error||"No se pudo consultar tu límite.");
      remaining=Math.max(0,2-Number(data.savedCount||0));
      rows.innerHTML="";
      if(remaining>0){addRow();$("movie-submit").disabled=false;$("movie-add").disabled=remaining<=1;setStatus(`Te ${remaining===1?"queda":"quedan"} ${remaining} ${remaining===1?"película":"películas"} por sugerir. Puedes guardar ahora o regresar después para completar tu límite.`);}
      else{ $("movie-submit").disabled=true;$("movie-add").disabled=true;setStatus("Ya registraste tus dos películas. ¡Gracias por tus sugerencias!");}
    }catch(e){setStatus(e.message,true);$("movie-submit").disabled=true;}
  });
  $("movie-add").addEventListener("click",addRow);
  $("movie-submit").addEventListener("click",async()=>{
    const name=guest.value;
    const movies=[...rows.querySelectorAll(".movie-row")].map(r=>({title:r.querySelector(".movie-title").value.trim(),platform:r.querySelector(".movie-platform").value})).filter(m=>m.title||m.platform);
    if(!name){setStatus("Selecciona tu nombre de la lista.",true);return;}
    if(!movies.length){setStatus("Agrega al menos una película antes de guardar.",true);return;}
    if(movies.length>remaining){setStatus("Solo puedes registrar dos películas en total.",true);return;}
    if(movies.some(m=>!m.title||!m.platform)){setStatus("Completa el nombre y la plataforma de cada película.",true);return;}
    const button=$("movie-submit");button.disabled=true;setStatus("Guardando tus sugerencias…");
    try{
      const data=await request({action:"submitMovieSuggestions",name,movies:encodeURIComponent(JSON.stringify(movies))});
      if(!data.ok)throw new Error(data.error||"No se pudieron guardar las sugerencias.");
      remaining=Math.max(0,2-Number(data.savedCount||0));
      rows.innerHTML="";
      if(remaining>0){addRow();button.disabled=false;$("movie-add").disabled=true;setStatus(`¡Guardado! Ya registraste ${data.savedCount} de 2 películas. Puedes volver después para agregar la última.`);}
      else{button.disabled=true;$("movie-add").disabled=true;setStatus("¡Tus dos películas ya quedaron guardadas! Gracias por las sugerencias.");}
    }catch(e){button.disabled=false;setStatus(e.message,true);}
  });
  loadGuests();
})();
