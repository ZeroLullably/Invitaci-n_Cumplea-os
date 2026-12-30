/* Recetario Baking Party: visible al abrir Ingredientes o en la vista de prueba. */
(() => {
  "use strict";

  const publicationDate = new Date('2027-01-04T10:00:00-06:00').getTime();
  let previewMode = false;
  try {
    previewMode = localStorage.getItem('karenTemporaryAssignmentPreview') === '1';
  } catch (_) {}

  const host = document.getElementById('baking-recipe-book');
  if (!host) return;
  if (!previewMode && Date.now() < publicationDate) return;

  const recipes = [
    {
      title: 'Galletas Betty Crocker',
      category: 'Galletas',
      yield: 'Aproximadamente 24 galletas. Para dos docenas grandes, forma porciones con cucharaditas de masa.',
      source: 'Instrucciones del empaque Betty Crocker (imagen proporcionada).',
      ingredients: [
        ['Mezcla preparada para galletas Betty Crocker', '1 paquete'],
        ['Mantequilla ablandada', 'Cantidad indicada en el empaque'],
        ['Huevo', 'Cantidad indicada en el empaque']
      ],
      steps: [
        'Precalienta el horno a 190 °C (176 °C si utilizas charolas antiadherentes).',
        'En un recipiente mediano, mezcla la preparación para galletas, la mantequilla ablandada y el huevo hasta formar una masa suave.',
        'Forma porciones con cucharaditas y colócalas en una charola para hornear, dejando aproximadamente 5 cm de separación. Para obtener 2 docenas de galletas grandes, forma porciones más abundantes con la masa.',
        'Hornea siguiendo el tiempo indicado en el empaque, o hasta que los bordes tengan un color ligeramente dorado.',
        'Deja enfriar 1 minuto antes de retirar las galletas de la charola. Después, deja que se enfríen completamente.'
      ],
      note: 'La imagen no muestra las cantidades exactas de mantequilla y huevo; utiliza las que aparecen en el empaque de tu mezcla.'
    },
    {
      title: 'Cupcakes Betty Crocker',
      category: 'Cupcakes',
      yield: 'Rendimiento según el tamaño de los capacillos y las indicaciones del paquete.',
      source: 'Instrucciones de preparación Betty Crocker (imagen proporcionada).',
      ingredients: [
        ['Mezcla preparada para pastel Betty Crocker', '1 paquete'],
        ['Agua', '1¼ taza'],
        ['Aceite vegetal', '½ taza'],
        ['Huevo', '3 piezas']
      ],
      steps: [
        'Precalienta el horno a 177 °C para moldes de metal o cristal, o a 163 °C si utilizas moldes antiadherentes. Coloca capacillos en el molde para cupcakes.',
        'Mezcla en un recipiente la preparación para pastel, el agua, el aceite y los huevos.',
        'Bate con batidora eléctrica a velocidad media o vigorosamente a mano durante 2 minutos. Raspa ocasionalmente las paredes del recipiente.',
        'Distribuye la mezcla entre los capacillos, llenándolos aproximadamente hasta la mitad o siguiendo la indicación del empaque.',
        'Hornea siguiendo las instrucciones del paquete para cupcakes o hasta que al insertar un palillo en el centro salga limpio.',
        'Deja enfriar 10 minutos antes de retirar los cupcakes del molde. Enfría completamente antes de colocar el betún.'
      ],
      note: 'El tiempo de horneado depende del tamaño de los cupcakes y de la mezcla. Sigue el tiempo indicado en el empaque para cupcakes.'
    },
    {
      title: 'Betún de mantequilla',
      category: 'Decoración',
      yield: 'Cantidad según el grosor de la capa de betún y el tamaño de los cupcakes.',
      source: 'Receta de la imagen proporcionada.',
      ingredients: [
        ['Mantequilla sin sal, a temperatura ambiente', '½ taza (115 g)'],
        ['Extracto de vainilla', '1½ cucharaditas'],
        ['Azúcar glass, cernida', '2 tazas (250 g)'],
        ['Leche', '2 cucharadas'],
        ['Colorante vegetal (opcional)', '3 gotas o al gusto']
      ],
      steps: [
        'Bate la mantequilla con una batidora eléctrica o palita de madera hasta obtener una consistencia suave y esponjosa.',
        'Sin dejar de batir, incorpora poco a poco el azúcar glass y después la vainilla.',
        'Vierte la leche y bate durante otros 3 a 4 minutos.',
        'Agrega el colorante y bate durante 30 segundos más, o hasta conseguir la consistencia y el color deseados.'
      ],
      note: 'El colorante es opcional. Agrégalo poco a poco hasta alcanzar el tono que quieras.'
    }
  ];

  const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const renderRecipe = (recipe, index) => `
    <details class="recipe-card" ${index === 0 ? 'open' : ''}>
      <summary>
        <span class="recipe-category">${escapeHtml(recipe.category)}</span>
        <span class="recipe-title">${escapeHtml(recipe.title)}</span>
        <span class="recipe-chevron" aria-hidden="true">⌄</span>
      </summary>
      <div class="recipe-content">
        <p class="recipe-source"><strong>Fuente:</strong> ${escapeHtml(recipe.source)}</p>
        <p class="recipe-yield">${escapeHtml(recipe.yield)}</p>
        <h4>Ingredientes</h4>
        <div class="recipe-ingredients">${recipe.ingredients.map(([name, amount]) =>
          `<div><span>${escapeHtml(name)}</span><strong>${escapeHtml(amount)}</strong></div>`
        ).join('')}</div>
        <h4>Preparación</h4>
        <ol class="recipe-steps">${recipe.steps.map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
        <p class="recipe-note"><strong>Nota:</strong> ${escapeHtml(recipe.note)}</p>
      </div>
    </details>`;

  host.innerHTML = `
    <section class="recipe-book-section" aria-labelledby="recipe-book-title">
      <div class="recipe-book-divider">✧</div>
      <p class="recipe-book-kicker">BAKING PARTY · RECETARIO</p>
      <h2 id="recipe-book-title">¡Manos a la masa!</h2>
      <p class="recipe-book-intro">Aquí encontrarás las recetas que prepararemos durante nuestra tarde de repostería.</p>
      ${previewMode ? '<p class="recipe-preview-note">Vista de prueba activada.</p>' : ''}
      <div class="recipe-list">${recipes.map(renderRecipe).join('')}</div>
      <p class="recipe-book-footer">Galletas · Cupcakes · Betún para decorar</p>
    </section>`;
  host.hidden = false;
})();
