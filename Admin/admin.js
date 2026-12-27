/* Panel privado Karen: sincroniza Forms, sortea y publica asignaciones en Sheets. */
const SHEETS_ENDPOINT = window.KAREN_CONFIG.SCRIPT_URL;
const $=id=>document.getElementById(id);
let assignments=[];
function getLines(id){return $(id).value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);}
function jsonp(params,callbackName){return new Promise((resolve,reject)=>{const old=document.getElementById('karen-sheets-jsonp');if(old)old.remove();const timer=setTimeout(()=>{cleanup();reject(new Error('La conexión tardó demasiado.'))},20000);function cleanup(){clearTimeout(timer);delete window[callbackName];const s=document.getElementById('karen-sheets-jsonp');if(s)s.remove();}window[callbackName]=data=>{cleanup();resolve(data)};const script=document.createElement('script');script.id='karen-sheets-jsonp';script.onerror=()=>{cleanup();reject(new Error('No se pudo conectar con Apps Script.'))};script.src=SHEETS_ENDPOINT+'?'+new URLSearchParams({...params,callback:callbackName,_:Date.now()}).toString();document.body.appendChild(script);});}
function renderRows(){const body=$('admin-rows');body.innerHTML='';if(!assignments.length){body.innerHTML='<tr><td colspan="4">Aún no hay asignaciones.</td></tr>';}else assignments.forEach(a=>{const tr=document.createElement('tr');[a.name,a.ingredient1||'—',a.ingredient2||'—'].forEach(value=>{const td=document.createElement('td');td.textContent=value;tr.appendChild(td)});const actionCell=document.createElement('td');const lockButton=document.createElement('button');lockButton.type='button';lockButton.className='assignment-lock'+(a.locked?' is-locked':'');lockButton.dataset.guest=a.name;lockButton.setAttribute('aria-pressed',a.locked?'true':'false');lockButton.textContent=a.locked?'Fijado':'Fijar';actionCell.appendChild(lockButton);tr.appendChild(actionCell);if(a.locked)tr.classList.add('assignment-is-locked');body.appendChild(tr)});renderAllergyReference();}
function renderAllergyReference(){const box=$('admin-allergy-reference');if(!box)return;box.innerHTML='';const guests=getLines('admin-guests'),allergies=getLines('admin-allergies');if(!guests.length){box.textContent='Sin datos importados todavía.';return}guests.forEach((name,i)=>{const item=document.createElement('div');item.className='allergy-person';const guest=document.createElement('strong');guest.textContent=name;const detail=document.createElement('span');detail.textContent=allergies[i]||'Sin respuesta';item.append(guest,detail);box.appendChild(item)});$('guest-count').textContent=guests.length+' invitado(s) confirmado(s) importado(s).'}
function saveLocal(){const data={guests:$('admin-guests').value,allergies:$('admin-allergies').value,recipes:$('admin-recipes').value,decor:$('admin-decor').value,assignments};localStorage.setItem('karenPartyIngredients2027',JSON.stringify(data));}
function loadLocal(){try{const d=JSON.parse(localStorage.getItem('karenPartyIngredients2027')||'null');if(!d)return;$('admin-guests').value=d.guests||'';$('admin-allergies').value=d.allergies||'';$('admin-recipes').value=d.recipes||'';$('admin-decor').value=d.decor||'';assignments=Array.isArray(d.assignments)?d.assignments:[];renderRows()}catch(e){}}

function openAdminWorkspace(){
  $('admin-workspace').hidden=false;
  const loginError=$('admin-error');if(loginError)loginError.textContent='';
  loadLocal();
  renderAllergyReference();
  loadMusicLimit();
  loadMovieLimit();
}
$('admin-logout').addEventListener('click',()=>{
  localStorage.removeItem('karenAdminSession');
  sessionStorage.removeItem('karen-unlocked');
  window.location.assign('../');
});
if(localStorage.getItem('karenAdminSession')==='1') openAdminWorkspace(); else window.location.replace('../');
$('admin-sync').addEventListener('click',async()=>{const key=$('sheets-key').value.trim();if(!key){$('sync-status').textContent='Introduce tu clave privada de conexión.';return}$('sync-status').textContent='Consultando respuestas de Google Forms…';try{const data=await jsonp({action:'guests',key},'karenGuestsCallback');if(!data||!data.ok)throw new Error(data?.error||'Respuesta no válida');const guests=data.guests||[];$('admin-guests').value=guests.map(g=>g.name).join('\n');$('admin-allergies').value=guests.map(g=>g.allergy||'Sin respuesta').join('\n');const previous=assignments;assignments=guests.map(g=>{const old=previous.find(a=>a.name===g.name);return old?{...old,allergy:g.allergy||'Sin respuesta'}:{name:g.name,allergy:g.allergy||'Sin respuesta',ingredient1:'',ingredient2:''}});renderRows();saveLocal();$('sync-status').textContent=guests.length+' persona(s) confirmada(s) importada(s). El sorteo anterior se conservó para los nombres coincidentes.'}catch(e){$('sync-status').textContent='No se pudo leer la hoja: '+e.message}});
$('admin-rows').addEventListener('click',event=>{const button=event.target.closest('.assignment-lock');if(!button)return;const assignment=assignments.find(a=>a.name===button.dataset.guest);if(!assignment)return;assignment.locked=!assignment.locked;renderRows();saveLocal();$('admin-status').textContent=assignment.locked?'Asignación de '+assignment.name+' fijada. No cambiará en los próximos sorteos.':'Asignación de '+assignment.name+' liberada. Sus ingredientes volverán a participar en el próximo sorteo.'});
$('admin-draw').addEventListener('click',()=>{const guests=getLines('admin-guests'),rp=getLines('admin-recipes'),dp=getLines('admin-decor');if(!guests.length){$('admin-status').textContent='Primero sincroniza los invitados.';return}if(!rp.length&&!dp.length){$('admin-status').textContent='Añade ingredientes antes de sortear.';return}const shuffle=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};const previous=new Map(assignments.map(a=>[a.name,a]));const current=guests.map((name,i)=>{const old=previous.get(name);return old?{...old,allergy:getLines('admin-allergies')[i]||old.allergy||'Sin dato'}:{name,allergy:getLines('admin-allergies')[i]||'Sin dato',ingredient1:'',ingredient2:'',locked:false}});const fixed=current.filter(a=>a.locked);const usedRecipes=new Set(fixed.map(a=>a.ingredient1).filter(Boolean));const usedDecor=new Set(fixed.map(a=>a.ingredient2).filter(Boolean));const recipes=shuffle(rp.filter(item=>!usedRecipes.has(item)));const decor=shuffle(dp.filter(item=>!usedDecor.has(item)));let recipeIndex=0,decorIndex=0;current.forEach(a=>{if(a.locked)return;a.ingredient1=recipes[recipeIndex++]||'';a.ingredient2=decor[decorIndex++]||''});assignments=current;renderRows();saveLocal();const partial=assignments.filter(a=>!a.ingredient1||!a.ingredient2).length;$('admin-status').textContent='Sorteo generado. '+fixed.length+' asignación(es) fijada(s) se conservaron. '+(partial?partial+' persona(s) tienen una categoría sin ingrediente.':'Todos recibieron dos ingredientes.')+' Recuerda guardar en Google Sheets.'});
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