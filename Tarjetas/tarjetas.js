/* Generación de tarjetas individuales. Se carga antes que Admin/admin.js. */
(function(){
const scriptUrl = document.currentScript ? document.currentScript.src : document.baseURI;
const imageRoot = new URL('../assets/images/', scriptUrl);
function createAssignmentPreviewCard(a){
 const card=document.createElement('article');card.className='assignment-preview-card';
 const title=document.createElement('h5');title.textContent=a.name;
 const intro=document.createElement('p');intro.className='card-intro';intro.textContent='¡Estos son los ingredientes que te tocaron!';
 const recipe=document.createElement('p');recipe.className='card-item';
 const recipeLabel=document.createElement('strong');recipeLabel.textContent='Ingrediente para la receta';
 recipe.append(recipeLabel,document.createTextNode(a.ingredient1||'Sin asignar'));
 const decor=document.createElement('p');decor.className='card-item';
 const decorLabel=document.createElement('strong');decorLabel.textContent='Para decorar';
 decor.append(decorLabel,document.createTextNode(a.ingredient2||'Sin asignar'));
 const note=document.createElement('p');note.className='card-note';note.textContent='Gracias';
 const seal=document.createElement('img');seal.className='card-seal';
 seal.src=new URL('sello-tarjeta.webp', imageRoot).href;seal.alt='Sello decorativo';
 card.append(title,intro,recipe,decor,note,seal);
 return card;
}
async function ensureInvitationFonts(){
 if(!document.fonts)return;
 await Promise.all([
  document.fonts.load('400 24px "InviteAesthetic"'),
  document.fonts.load('400 18px "InviteAppleGaramond"'),
  document.fonts.load('700 18px "InviteAppleGaramond"'),
  document.fonts.load('400 48px "Western Choice"'),
  document.fonts.load('400 32px "Western Choice"'),
  document.fonts.load('400 48px "InviteJellyka"', "Gracias")
 ]);
 await document.fonts.ready;
}
window.KarenTarjetas={createAssignmentPreviewCard,ensureInvitationFonts};
})();
