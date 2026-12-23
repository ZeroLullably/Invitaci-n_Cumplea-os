const target=new Date('2027-01-10T14:00:00-06:00').getTime();
function tick(){
 const d=Math.max(0,target-Date.now());
 const vals=[Math.floor(d/86400000),Math.floor(d/3600000)%24,Math.floor(d/60000)%60,Math.floor(d/1000)%60];
 ['days','hours','minutes','seconds'].forEach((id,i)=>{
  const el=document.getElementById(id);
  if(el)el.textContent=String(vals[i]).padStart(2,'0');
 });
}
tick();
setInterval(tick,1000);

/*
 * MODO DE PRUEBA TEMPORAL:
 * permite consultar asignaciones antes del 3 de enero de 2027.
 * Lee la misma clave localStorage que guarda Admin/admin.js.
 * Solo funciona en el mismo navegador y dominio donde Karen guardó el sorteo.
 */
(function(){
 const selector=document.getElementById('guest-name');
 const result=document.getElementById('ingredient-result');
 const cardHost=document.getElementById('public-assignment-card');
 if(!selector||!result||!cardHost)return;

 const STORAGE_KEY='karenPartyIngredients2027';
 let assignments=[];

 function showMessage(html){
  result.hidden=false;
  result.innerHTML=html;
  cardHost.hidden=true;
  cardHost.innerHTML='';
 }
 function loadAssignments(){
  try{
   const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');
   assignments=saved&&Array.isArray(saved.assignments)?saved.assignments:[];
  }catch(error){
   assignments=[];
  }
  selector.innerHTML='';
  const placeholder=document.createElement('option');
  placeholder.value='';
  placeholder.textContent=assignments.length?'Selecciona tu nombre':'Todavía no hay asignaciones guardadas';
  selector.appendChild(placeholder);
  assignments.forEach((assignment,index)=>{
   const option=document.createElement('option');
   option.value=String(index);
   option.textContent=assignment.name||('Invitado '+(index+1));
   selector.appendChild(option);
  });
  selector.disabled=assignments.length===0;
  if(assignments.length){
   showMessage('<strong>Vista previa activada.</strong><br>Selecciona tu nombre para ver tu tarjeta individual.');
  }else{
   showMessage('<strong>¡Todavía no hay asignaciones guardadas!</strong><br>Entra al panel privado, sincroniza a los invitados, genera el sorteo y guarda los cambios. Después vuelve a esta página en el mismo navegador.');
  }
 }
 selector.addEventListener('change',async()=>{
  cardHost.innerHTML='';
  const index=selector.value;
  if(index===''){
   showMessage('Selecciona tu nombre para consultar tu tarjeta.');
   return;
  }
  const assignment=assignments[Number(index)];
  if(!assignment)return;
  result.hidden=true;
  cardHost.hidden=false;
  cardHost.textContent='Preparando tu tarjeta…';
  try{
   await window.KarenTarjetas.ensureInvitationFonts();
   cardHost.innerHTML='';
   cardHost.appendChild(window.KarenTarjetas.createAssignmentPreviewCard(assignment));
  }catch(error){
   cardHost.textContent='No se pudo generar la tarjeta. Comprueba que Tarjetas/tarjetas.js y Tarjetas/tarjetas.css estén cargados.';
   console.error(error);
  }
 });
 loadAssignments();
})();
