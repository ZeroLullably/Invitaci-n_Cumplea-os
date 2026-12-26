/* Panel privado Karen: sincroniza Forms, sortea y publica asignaciones en Sheets. */
const ADMIN_CODE='Eli0102';
const TEMP_PREVIEW_CODE='Prueba348';
const SHEETS_ENDPOINT = window.KAREN_CONFIG.SCRIPT_URL;
const $=id=>document.getElementById(id);
let assignments=[];
function getLines(id){return $(id).value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);}
function jsonp(params,callbackName){return new Promise((resolve,reject)=>{const old=document.getElementById('karen-sheets-jsonp');if(old)old.remove();const timer=setTimeout(()=>{cleanup();reject(new Error('La conexión tardó demasiado.'))},20000);function cleanup(){clearTimeout(timer);delete window[callbackName];const s=document.getElementById('karen-sheets-jsonp');if(s)s.remove();}window[callbackName]=data=>{cleanup();resolve(data)};const script=document.createElement('script');script.id='karen-sheets-jsonp';script.onerror=()=>{cleanup();reject(new Error('No se pudo conectar con Apps Script.'))};script.src=SHEETS_ENDPOINT+'?'+new URLSearchParams({...params,callback:callbackName,_:Date.now()}).toString();document.body.appendChild(script);});}
function renderRows(){const body=$('admin-rows');body.innerHTML='';if(!assignments.length){body.innerHTML='<tr><td colspan="3">Aún no hay asignaciones.</td></tr>';}else assignments.forEach(a=>{const tr=document.createElement('tr');[a.name,a.ingredient1||'—',a.ingredient2||'—'].forEach(value=>{const td=document.createElement('td');td.textContent=value;tr.appendChild(td)});body.appendChild(tr)});renderAllergyReference();renderAssignmentPreview();}
function renderAllergyReference(){const box=$('admin-allergy-reference');if(!box)return;box.innerHTML='';const guests=getLines('admin-guests'),allergies=getLines('admin-allergies');if(!guests.length){box.textContent='Sin datos importados todavía.';return}guests.forEach((name,i)=>{const item=document.createElement('div');item.className='allergy-person';const guest=document.createElement('strong');guest.textContent=name;const detail=document.createElement('span');detail.textContent=allergies[i]||'Sin respuesta';item.append(guest,detail);box.appendChild(item)});$('guest-count').textContent=guests.length+' invitado(s) confirmado(s) importado(s).'}
async function renderAssignmentPreview(){const grid=$('admin-preview-grid'),selector=$('admin-preview-name');if(!grid||!selector)return;grid.innerHTML='';const previous=selector.value;selector.innerHTML='<option value="">Selecciona una persona</option>';if(!assignments.length){const o=document.createElement('option');o.textContent='Primero realiza un sorteo';o.disabled=true;selector.appendChild(o);grid.textContent='Primero realiza un sorteo para generar las asignaciones de prueba.';return}assignments.forEach((a,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=a.name;selector.appendChild(o)});if(previous!==''&&Number(previous)<assignments.length)selector.value=previous;await KarenTarjetas.ensureInvitationFonts();if(selector.value!==''){const a=assignments[Number(selector.value)];if(a)grid.appendChild(KarenTarjetas.createAssignmentPreviewCard(a))}else grid.textContent='Selecciona un nombre para consultar su tarjeta.'}
$('admin-preview-name').addEventListener('change',async()=>{const grid=$('admin-preview-grid'),idx=$('admin-preview-name').value;grid.innerHTML='';if(idx===''){grid.textContent='Selecciona un nombre para consultar su tarjeta.';return}await KarenTarjetas.ensureInvitationFonts();const a=assignments[Number(idx)];if(a)grid.appendChild(KarenTarjetas.createAssignmentPreviewCard(a))});
$('admin-preview-toggle').addEventListener('click',()=>{const p=$('admin-preview'),open=p.hidden;p.hidden=!open;$('admin-preview-toggle').textContent=open?'Ocultar prueba individual':'Probar consulta individual de tarjetas';$('admin-preview-toggle').setAttribute('aria-expanded',String(open));if(open)renderAssignmentPreview()});
function saveLocal(){const data={guests:$('admin-guests').value,allergies:$('admin-allergies').value,recipes:$('admin-recipes').value,decor:$('admin-decor').value,assignments};localStorage.setItem('karenPartyIngredients2027',JSON.stringify(data));}
function loadLocal(){try{const d=JSON.parse(localStorage.getItem('karenPartyIngredients2027')||'null');if(!d)return;$('admin-guests').value=d.guests||'';$('admin-allergies').value=d.allergies||'';$('admin-recipes').value=d.recipes||'';$('admin-decor').value=d.decor||'';assignments=Array.isArray(d.assignments)?d.assignments:[];renderRows()}catch(e){}}

function openAdminWorkspace(){
  $('admin-login').hidden=true;
  $('admin-workspace').hidden=false;
  $('admin-error').textContent='';
  loadLocal();
  renderAllergyReference();
  loadMusicLimit();
  loadMovieLimit();
}
function unlockAccess(){
  const code=$('admin-pin').value;
  if(code===ADMIN_CODE){
    localStorage.setItem('karenAdminSession','1');
    $('admin-pin').value='';
    openAdminWorkspace();
  }else if(code===TEMP_PREVIEW_CODE){
    localStorage.setItem('karenTemporaryAssignmentPreview','1');
    $('admin-pin').value='';
    window.location.href='../Ingredientes/';
  }else{
    $('admin-error').textContent='El código no coincide. Inténtalo de nuevo.';
  }
}
$('admin-unlock').addEventListener('click',unlockAccess);
$('admin-pin').addEventListener('keydown',e=>{if(e.key==='Enter')unlockAccess()});
$('admin-enter-preview').addEventListener('click',()=>{
  localStorage.setItem('karenTemporaryAssignmentPreview','1');
  window.location.assign('../Ingredientes/');
});
$('admin-logout').addEventListener('click',()=>{
  localStorage.removeItem('karenAdminSession');
  localStorage.removeItem('karenTemporaryAssignmentPreview');
  sessionStorage.removeItem('eliza-unlocked');
  sessionStorage.removeItem('karen-remote-session-active');
  window.location.assign('../');
});
if(localStorage.getItem('karenAdminSession')==='1') openAdminWorkspace();
$('admin-sync').addEventListener('click',async()=>{const key=$('sheets-key').value.trim();if(!key){$('sync-status').textContent='Introduce tu clave privada de conexión.';return}$('sync-status').textContent='Consultando respuestas de Google Forms…';try{const data=await jsonp({action:'guests',key},'karenGuestsCallback');if(!data||!data.ok)throw new Error(data?.error||'Respuesta no válida');const guests=data.guests||[];$('admin-guests').value=guests.map(g=>g.name).join('\n');$('admin-allergies').value=guests.map(g=>g.allergy||'Sin respuesta').join('\n');const previous=assignments;assignments=guests.map(g=>{const old=previous.find(a=>a.name===g.name);return old?{...old,allergy:g.allergy||'Sin respuesta'}:{name:g.name,allergy:g.allergy||'Sin respuesta',ingredient1:'',ingredient2:''}});renderRows();saveLocal();$('sync-status').textContent=guests.length+' persona(s) confirmada(s) importada(s). El sorteo anterior se conservó para los nombres coincidentes.'}catch(e){$('sync-status').textContent='No se pudo leer la hoja: '+e.message}});
$('admin-draw').addEventListener('click',()=>{const guests=getLines('admin-guests'),rp=getLines('admin-recipes'),dp=getLines('admin-decor');if(!guests.length){$('admin-status').textContent='Primero sincroniza los invitados.';return}if(!rp.length&&!dp.length){$('admin-status').textContent='Añade ingredientes antes de sortear.';return}const shuffle=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};const recipes=shuffle(rp),decor=shuffle(dp);assignments=guests.map((name,i)=>({name,allergy:getLines('admin-allergies')[i]||'Sin dato',ingredient1:recipes[i]||'',ingredient2:decor[i]||''}));renderRows();saveLocal();const partial=assignments.filter(a=>!a.ingredient1||!a.ingredient2).length;$('admin-status').textContent='Sorteo generado. '+(partial?partial+' persona(s) tienen una categoría sin ingrediente.':'Todos recibieron dos ingredientes.')+' Recuerda guardar en Google Sheets.'});
$('admin-save').addEventListener('click',async()=>{const key=$('sheets-key').value.trim();if(!key){$('admin-status').textContent='Introduce la clave privada antes de guardar en Google Sheets.';return}if(!assignments.length){$('admin-status').textContent='No hay asignaciones que guardar.';return}const publicRows=assignments.map(a=>({name:String(a.name||'').trim(),ingredient1:String(a.ingredient1||''),ingredient2:String(a.ingredient2||'')}));if(publicRows.some(a=>!a.name)){ $('admin-status').textContent='Hay una asignación sin nombre. Corrige la tabla antes de guardar.';return}$('admin-save').disabled=true;$('admin-status').textContent='Guardando asignaciones en Google Sheets…';try{const payload=encodeURIComponent(JSON.stringify(publicRows));const result=await jsonp({action:'saveAssignments',key,payload},'karenSaveCallback');if(!result||!result.ok)throw new Error(result?.error||'No se pudo guardar');saveLocal();$('admin-status').textContent='Guardado correctamente en Google Sheets: '+result.count+' asignaciones. La consulta pública podrá leer esta tabla cuando llegue la fecha de apertura.'}catch(e){$('admin-status').textContent='No se guardó en Google Sheets: '+e.message+' Los cambios siguen guardados localmente.'}finally{$('admin-save').disabled=false}});
$('admin-recipes').addEventListener('change',saveLocal);$('admin-decor').addEventListener('change',saveLocal);

// Configuración persistente del límite de canciones en Apps Script.
async function loadMusicLimit(){
  const status=$('admin-music-limit-status');
  try{
    const data=await jsonp({action:'getMusicLimit'},'karenMusicLimitReadCallback');
    if(!data||!data.ok)throw new Error(data&&data.error||'No se pudo consultar el límite.');
    $('admin-music-limit').value=data.limit||3;
    status.textContent='Límite actual: '+data.limit+' canciones por persona.';
  }catch(e){status.textContent='No se pudo consultar el límite: '+e.message;}
}
$('admin-music-limit-save').addEventListener('click',async()=>{
  const limit=Number($('admin-music-limit').value);
  const key=$('sheets-key').value.trim();
  const status=$('admin-music-limit-status');
  if(!key){status.textContent='Introduce primero tu clave privada de conexión.';return;}
  if(!Number.isInteger(limit)||limit<1||limit>20){status.textContent='Elige un número entero entre 1 y 20.';return;}
  $('admin-music-limit-save').disabled=true;status.textContent='Guardando límite…';
  try{
    const data=await jsonp({action:'setMusicLimit',key,limit:String(limit)},'karenMusicLimitSaveCallback');
    if(!data||!data.ok)throw new Error(data&&data.error||'No se pudo guardar.');
    status.textContent='Guardado: máximo de '+data.limit+' canciones por persona.';
  }catch(e){status.textContent='No se pudo guardar el límite: '+e.message;}
  finally{$('admin-music-limit-save').disabled=false;}
});


// Configuración persistente del límite de películas en Apps Script.
async function loadMovieLimit(){
  const status=$('admin-movie-limit-status');
  try{
    const data=await jsonp({action:'getMovieLimit'},'karenMovieLimitReadCallback');
    if(!data||!data.ok)throw new Error(data&&data.error||'No se pudo consultar el límite.');
    $('admin-movie-limit').value=data.limit||2;
    status.textContent='Límite actual: '+data.limit+' películas por persona.';
  }catch(e){status.textContent='No se pudo consultar el límite: '+e.message;}
}
$('admin-movie-limit-save').addEventListener('click',async()=>{
  const limit=Number($('admin-movie-limit').value);
  const key=$('sheets-key').value.trim();
  const status=$('admin-movie-limit-status');
  if(!key){status.textContent='Introduce primero tu clave privada de conexión.';return;}
  if(!Number.isInteger(limit)||limit<1||limit>20){status.textContent='Elige un número entero entre 1 y 20.';return;}
  $('admin-movie-limit-save').disabled=true;status.textContent='Guardando límite…';
  try{
    const data=await jsonp({action:'setMovieLimit',key,limit:String(limit)},'karenMovieLimitSaveCallback');
    if(!data||!data.ok)throw new Error(data&&data.error||'No se pudo guardar.');
    status.textContent='Guardado: máximo de '+data.limit+' películas por persona.';
  }catch(e){status.textContent='No se pudo guardar el límite: '+e.message;}
  finally{$('admin-movie-limit-save').disabled=false;}
});
