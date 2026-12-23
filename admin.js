/* Funciones del panel privado. Mantiene sorteo, sincronización y guardado de v46. */

const ADMIN_CODE='Eli0102';
const $=id=>document.getElementById(id);
let assignments=[];
function getLines(id){return $(id).value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);}
function renderRows(){
 const body=$('admin-rows'); body.innerHTML='';
 if(!assignments.length){body.innerHTML='<tr><td colspan="3">Aún no hay asignaciones.</td></tr>';}
 else assignments.forEach(a=>{
  const tr=document.createElement('tr');
  const nameCell=document.createElement('td');nameCell.textContent=a.name;tr.appendChild(nameCell);
  ['ingredient1','ingredient2'].forEach(key=>{
   const td=document.createElement('td');td.textContent=a[key] || '—';tr.appendChild(td);
  });
  body.appendChild(tr);
 });
 renderAllergyReference();
 renderAssignmentPreview();
}
function renderAllergyReference(){
 const box=$('admin-allergy-reference');
 if(!box)return;
 box.innerHTML='';
 const guests=getLines('admin-guests'), allergies=getLines('admin-allergies');
 if(!guests.length){box.textContent='Sin datos importados todavía.';return;}
 guests.forEach((name,i)=>{
  const item=document.createElement('div');item.className='allergy-person';
  const guest=document.createElement('strong');guest.textContent=name;
  const detail=document.createElement('span');detail.textContent=allergies[i]||'Sin respuesta';
  item.append(guest,detail);box.appendChild(item);
 });
 $('guest-count').textContent=guests.length+' invitado(s) confirmado(s) importado(s).';
}

async function renderAssignmentPreview(){
 const grid=$('admin-preview-grid'),selector=$('admin-preview-name');
 if(!grid||!selector)return;
 grid.innerHTML='';
 const previous=selector.value;
 selector.innerHTML='<option value="">Selecciona una persona</option>';
 if(!assignments.length){
  const option=document.createElement('option');option.textContent='Primero realiza un sorteo';option.disabled=true;selector.appendChild(option);
  grid.textContent='Primero realiza un sorteo para generar las asignaciones de prueba.';
  return;
 }
 assignments.forEach((a,i)=>{
  const option=document.createElement('option');option.value=String(i);option.textContent=a.name;
  selector.appendChild(option);
 });
 if(previous!=='' && Number(previous)<assignments.length) selector.value=previous;
 await KarenTarjetas.ensureInvitationFonts();
 if(selector.value!==''){
  const selected=assignments[Number(selector.value)];
  if(selected)grid.appendChild(KarenTarjetas.createAssignmentPreviewCard(selected));
 } else {
  grid.textContent='Selecciona un nombre para consultar su tarjeta.';
 }
}
$('admin-preview-name').addEventListener('change',async()=>{
 const grid=$('admin-preview-grid'),idx=$('admin-preview-name').value;
 grid.innerHTML='';
 if(idx===''){grid.textContent='Selecciona un nombre para consultar su tarjeta.';return;}
 const assignment=assignments[Number(idx)];
 await KarenTarjetas.ensureInvitationFonts();
 if(assignment)grid.appendChild(KarenTarjetas.createAssignmentPreviewCard(assignment));
});
$('admin-preview-toggle').addEventListener('click',()=>{
 const panel=$('admin-preview'),open=panel.hidden;
 panel.hidden=!open;$('admin-preview-toggle').textContent=open?'Ocultar prueba individual':'Probar consulta individual de tarjetas';
 $('admin-preview-toggle').setAttribute('aria-expanded',String(open));
 if(open)renderAssignmentPreview();
});
function saveLocal(show=true){
 const data={guests:$('admin-guests').value,allergies:$('admin-allergies').value,recipes:$('admin-recipes').value,decor:$('admin-decor').value,assignments};
 try{localStorage.setItem('karenPartyIngredients2027',JSON.stringify(data));if(show)$('admin-status').textContent='Cambios guardados en este navegador.';}
 catch(e){$('admin-status').textContent='No se pudieron guardar los cambios en este navegador.';}
}
function loadLocal(){
 try{const data=JSON.parse(localStorage.getItem('karenPartyIngredients2027')||'null');if(!data)return;
  $('admin-guests').value=data.guests||'';$('admin-allergies').value=data.allergies||'';$('admin-recipes').value=data.recipes||'';$('admin-decor').value=data.decor||'';assignments=Array.isArray(data.assignments)?data.assignments:[];renderRows();
 }catch(e){}
}
$('admin-open').addEventListener('click',()=>{$('admin-login').hidden=!$('admin-login').hidden;});
$('admin-unlock').addEventListener('click',()=>{
 if($('admin-pin').value===ADMIN_CODE){$('admin-login').hidden=true;$('admin-workspace').hidden=false;$('admin-error').textContent='';loadLocal();renderAllergyReference();}
 else $('admin-error').textContent='El código no coincide. Inténtalo de nuevo.';
});
$('admin-pin').addEventListener('keydown',e=>{if(e.key==='Enter')$('admin-unlock').click();});

$('admin-sync').addEventListener('click',()=>{
 const endpoint='https://script.google.com/macros/s/AKfycbyii3wJYepzJ8SpqWZrB1_7krdWJrJi4T8ym_FYloZ_65mx5hgrwYOtATLCqA3n-U26/exec', key=$('sheets-key').value.trim();
 if(!key){$('sync-status').textContent='Introduce tu clave privada de conexión.';return;}
 if(!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(endpoint)){ $('sync-status').textContent='La URL debe ser la URL /exec de tu aplicación web de Apps Script.';return;}
 $('sync-status').textContent='Consultando respuestas de Google Forms…';
 const callback='karenSheetsCallback';
 if(window[callback]){delete window[callback];}
 window[callback]=(payload)=>{
  try{
   if(!payload||payload.ok!==true)throw new Error(payload&&payload.error?payload.error:'Respuesta no válida.');
   const guests=payload.guests||[];
   $('admin-guests').value=guests.map(g=>g.name).join('\n');
   $('admin-allergies').value=guests.map(g=>g.allergy||'Sin respuesta').join('\n');
   $('sync-status').textContent=guests.length+' persona(s) confirmada(s) importada(s) desde Google Sheets.';
   const previous=assignments;
   assignments=guests.map(g=>{
    const old=previous.find(a=>a.name===g.name);
    return old?{...old,allergy:g.allergy||'Sin respuesta'}:{name:g.name,allergy:g.allergy||'Sin respuesta',ingredient1:'',ingredient2:''};
   });
   renderRows();renderAllergyReference();saveLocal(false);
  }catch(err){$('sync-status').textContent='No se pudo leer la hoja: '+err.message;}
  finally{delete window[callback];const s=document.getElementById('karen-sheets-jsonp');if(s)s.remove();}
 };
 const script=document.createElement('script');
 script.id='karen-sheets-jsonp';
 script.src=endpoint+'?key='+encodeURIComponent(key)+'&callback='+callback+'&_='+Date.now();
 script.onerror=()=>{$('sync-status').textContent='No se pudo conectar. Revisa la URL, la clave y que Apps Script esté implementado como aplicación web.';delete window[callback];script.remove();};
 document.body.appendChild(script);
});

$('admin-draw').addEventListener('click',()=>{
 const guests=getLines('admin-guests');
 const recipePool=getLines('admin-recipes');
 const decorPool=getLines('admin-decor');
 if(!guests.length){$('admin-status').textContent='Primero sincroniza los invitados confirmados desde Google Sheets.';return;}
 if(!recipePool.length&&!decorPool.length){$('admin-status').textContent='Añade al menos un ingrediente de receta o uno decorativo antes de sortear.';return;}
 const shuffle=list=>{const copy=[...list];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;};
 const recipes=shuffle(recipePool), decorations=shuffle(decorPool);
 assignments=guests.map((name,i)=>({
  name,
  allergy:getLines('admin-allergies')[i]||'Sin dato',
  ingredient1:recipes[i]||'',
  ingredient2:decorations[i]||''
 }));
 const recipeAssigned=Math.min(recipes.length,guests.length);
 const decorAssigned=Math.min(decorations.length,guests.length);
 const peopleWithOne=assignments.filter(a=>Boolean(a.ingredient1)!==Boolean(a.ingredient2)).length;
 renderRows();saveLocal(false);
 $('admin-status').textContent='Sorteo generado sin repetir ingredientes. '+recipeAssigned+' ingrediente(s) de receta y '+decorAssigned+' decorativo(s) asignados. '+(peopleWithOne?peopleWithOne+' invitado(s) recibieron solo un ingrediente.':'Cada invitado recibió dos ingredientes.');
});
$('admin-save').addEventListener('click',()=>{saveLocal(true);});
$('admin-recipes').addEventListener('change',()=>saveLocal(false));
$('admin-decor').addEventListener('change',()=>saveLocal(false));
