/* Recetario Baking Party: visible al abrir Ingredientes o en la vista de prueba. */
(() => {
  const publicationDate = new Date('2027-01-04T10:00:00-06:00').getTime();
  const previewMode = localStorage.getItem('karenTemporaryAssignmentPreview') === '1';
  const host = document.getElementById('baking-recipe-book');
  if (!host) return;
  if (!previewMode && Date.now() < publicationDate) return;

  const recipes = [
    {
      title: 'Galletas de vainilla y mantequilla', category: 'Galletas', yield: 'Rinde aproximadamente 12 galletas medianas.',
      source: 'La Soleta Arte en Cocina – Galletas de mantequilla',
      ingredients: [['Mantequilla sin sal','125 g'],['Azúcar glass','110 g'],['Harina de trigo','240 g'],['Huevo batido','30 g'],['Esencia de vainilla','½ cucharadita'],['Sal','1 pizca']],
      steps: ['Bate la mantequilla a temperatura ambiente durante unos 5 minutos.','Agrega el azúcar glass y continúa batiendo hasta obtener una mezcla cremosa.','Incorpora el huevo y la vainilla.','Añade la harina y la sal poco a poco. Mezcla solo hasta formar una masa uniforme.','Extiende la masa entre dos hojas de papel para hornear y refrigera durante 1 hora.','Corta las galletas con cortadores y refrigéralas nuevamente durante 30 minutos.','Hornea a 170 °C durante aproximadamente 12 minutos.','Deja enfriar completamente antes de decorar.'],
      note: 'Ideal para usar cortadores y decorar con glaseado, chispitas o chocolates.'
    },
    {
      title: 'Galletas de chocolate', category: 'Galletas', yield: 'Rinde aproximadamente 12 galletas grandes/medianas.',
      source: 'Sweetest Menu – Big Chocolate Cookies',
      ingredients: [['Mantequilla sin sal fría','115 g'],['Azúcar morena','180 g'],['Huevo','1'],['Harina de trigo','210 g'],['Cocoa sin azúcar','40 g'],['Bicarbonato de sodio','½ cucharadita'],['Sal','1 pizca'],['Chocolate oscuro picado','150 g'],['Chispas de chocolate con leche','160 g']],
      steps: ['Precalienta el horno a 180 °C.','Corta la mantequilla fría en cubitos. Bátela con el azúcar morena hasta integrar.','Agrega el huevo y mezcla.','Incorpora la harina, cocoa, bicarbonato y sal.','Añade el chocolate oscuro y las chispas; mezcla hasta distribuirlos.','Divide la masa en 12 porciones y forma bolitas.','Colócalas sobre una charola con papel para hornear, dejando espacio entre ellas.','Hornea de 12 a 13 minutos. Deja enfriar antes de moverlas.'],
      note: 'Reserva algunas chispas para colocarlas encima de las bolitas antes de hornear.'
    },
    {
      title: 'Galletas de canela (Snickerdoodles)', category: 'Galletas', yield: 'Rinde aproximadamente 12 galletas medianas (cantidades reducidas).',
      source: 'Preppy Kitchen – Soft & Chewy Snickerdoodle Cookies',
      ingredients: [['Harina de trigo','132 g'],['Mantequilla sin sal','90 g'],['Azúcar','80 g'],['Huevo batido','40 g'],['Bicarbonato de sodio','■ cucharadita'],['Cremor tártaro','■ cucharadita'],['Canela molida','■ cucharadita'],['Sal','■ cucharadita'],['Vainilla','¾ cucharadita'],['Para cubrir: azúcar','27 g'],['Para cubrir: canela','■ cucharadita']],
      steps: ['Precalienta el horno a 190 °C.','Mezcla la harina, bicarbonato, cremor tártaro, canela y sal.','En otro recipiente, bate la mantequilla con el azúcar hasta que esté cremosa.','Incorpora el huevo y la vainilla.','Añade los ingredientes secos y mezcla solo hasta integrar.','Combina los 27 g de azúcar con los ■ de cucharadita de canela para la cobertura.','Forma 12 bolitas y pásalas por la mezcla de azúcar y canela.','Colócalas en una charola dejando espacio entre ellas.','Hornea de 9 a 11 minutos. Deja reposar 5 minutos y pásalas a una rejilla.'],
      note: 'El cremor tártaro aporta el sabor y la textura característicos de los snickerdoodles.'
    },
    {
      title: 'Galletas con chispas de chocolate', category: 'Galletas', yield: 'Rinde aproximadamente 12 galletas medianas (cantidades reducidas).',
      source: "Sally's Baking Addiction – Chewy Chocolate Chip Cookies",
      ingredients: [['Harina de trigo','170 g'],['Mantequilla sin sal','113 g'],['Azúcar morena','90 g'],['Azúcar blanca','60 g'],['Huevo','1'],['Vainilla','1 cucharadita'],['Bicarbonato de sodio','■ cucharadita'],['Fécula de maíz (maicena)','1 cucharadita'],['Sal','■ cucharadita'],['Chispas de chocolate','150 g']],
      steps: ['Derrite la mantequilla y déjala enfriar unos minutos.','Mezcla la mantequilla con el azúcar morena y el azúcar blanca.','Incorpora el huevo y la vainilla.','En otro recipiente mezcla la harina, bicarbonato, maicena y sal.','Añade los ingredientes secos a los húmedos y mezcla hasta integrar.','Agrega las chispas de chocolate.','Cubre la masa y refrigera al menos 2 horas.','Precalienta el horno a 165 °C. Divide la masa en 12 porciones y forma bolitas altas.','Colócalas separadas sobre papel para hornear y hornea de 12 a 14 minutos.','Deja reposar 10 minutos en la charola antes de pasarlas a una rejilla.'],
      note: 'No hornees hasta que el centro esté completamente firme; las galletas terminan de asentarse al enfriarse.'
    },
    {
      title: 'Cupcakes de vainilla', category: 'Cupcakes', yield: 'Rinde 12 cupcakes.',
      source: 'Brown Eyed Baker – The Absolute Best Vanilla Cupcakes',
      ingredients: [['Harina para pastel','168 g'],['Azúcar blanca','149 g'],['Polvo para hornear','½ cucharadita'],['Bicarbonato de sodio','¼ cucharadita'],['Sal','¼ cucharadita'],['Mantequilla sin sal','113 g'],['Vainilla','1½ cucharaditas'],['Leche entera','120 ml'],['Crema ácida (sour cream)','43 g'],['Huevo','1'],['Clara de huevo','1']],
      steps: ['Precalienta el horno a 175 °C y coloca 12 capacillos en el molde.','Tamiza la harina, azúcar, polvo para hornear, bicarbonato y sal.','En otro recipiente mezcla 60 ml de leche, la crema ácida, el huevo y la clara.','Añade la mantequilla, la vainilla y los otros 60 ml de leche a los ingredientes secos. Bate hasta humedecerlos.','Agrega la mezcla líquida en tres partes, batiendo brevemente después de cada incorporación.','Distribuye la mezcla en los capacillos, llenando aproximadamente ■ de su capacidad.','Hornea de 20 a 25 minutos, o hasta que un palillo salga limpio.','Deja enfriar completamente antes de colocar el betún.'],
      note: 'La receta original utiliza harina para pastel. Si no tienes, no la sustituyas directamente por la misma cantidad de harina común sin ajustar la receta.'
    },
    {
      title: 'Cupcakes de chocolate', category: 'Cupcakes', yield: 'Rinde 12 cupcakes.',
      source: 'Bunsen Burner Bakery – Best Chocolate Cupcakes',
      ingredients: [['Harina de trigo','120 g'],['Azúcar blanca','198 g'],['Cocoa natural sin azúcar','42 g'],['Bicarbonato de sodio','¾ cucharadita'],['Polvo para hornear','½ cucharadita'],['Sal','½ cucharadita'],['Huevo','1'],['Buttermilk (leche fermentada)','171 g'],['Aceite vegetal','66 g'],['Vainilla','2 cucharaditas']],
      steps: ['Precalienta el horno a 175 °C y coloca 12 capacillos en el molde.','Mezcla la harina, azúcar, cocoa, bicarbonato, polvo para hornear y sal.','En otro recipiente bate el huevo, buttermilk, aceite y vainilla.','Incorpora los líquidos a los ingredientes secos y mezcla hasta integrar, sin batir de más.','Distribuye la mezcla en los capacillos, llenándolos un poco más de la mitad.','Hornea de 18 a 22 minutos.','Comprueba con un palillo: debe salir con algunas migas húmedas, pero sin masa líquida.','Deja enfriar unos minutos en el molde y después pásalos a una rejilla.'],
      note: 'Para preparar buttermilk en casa, mezcla 160 ml de leche con 1 cucharada de vinagre blanco y deja reposar de 5 a 10 minutos.'
    },
    {
      title: 'Betún de mantequilla para cupcakes', category: 'Decoración', yield: 'Cantidad para decorar aproximadamente 24 cupcakes con una capa moderada de betún.',
      source: 'Receta base de elaboración propia; sin fuente externa específica.',
      ingredients: [['Mantequilla sin sal','300 g'],['Azúcar glass','600 g'],['Vainilla','2 cucharaditas'],['Leche','3 a 5 cucharadas'],['Cocoa sin azúcar (opcional)','20 a 25 g'],['Colorantes alimentarios','Al gusto']],
      steps: ['Deja que la mantequilla alcance una consistencia suave, pero no líquida.','Bátela durante 4 a 5 minutos hasta que esté cremosa.','Agrega el azúcar glass poco a poco.','Incorpora la vainilla.','Añade la leche gradualmente hasta obtener una consistencia manejable con manga pastelera.','Bate otros 2 minutos hasta que esté esponjosa.','Divide el betún en recipientes y agrega los colorantes que prefieras.','Para hacer betún de chocolate, agrega cocoa a una porción y ajusta la consistencia con un poco de leche.'],
      note: 'Para copetes altos y abundantes, aumenta la receta a 400 g de mantequilla y 800 g de azúcar glass.'
    }
  ];

  const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const renderRecipe = (recipe, index) => `
    <details class="recipe-card" ${index === 0 ? 'open' : ''}>
      <summary><span class="recipe-category">${escapeHtml(recipe.category)}</span><span class="recipe-title">${escapeHtml(recipe.title)}</span><span class="recipe-chevron" aria-hidden="true">⌄</span></summary>
      <div class="recipe-content">
        <p class="recipe-source"><strong>Fuente consultada:</strong> ${escapeHtml(recipe.source)}</p>
        <p class="recipe-yield">${escapeHtml(recipe.yield)}</p>
        <h4>Ingredientes</h4>
        <div class="recipe-ingredients">${recipe.ingredients.map(([name, amount]) => `<div><span>${escapeHtml(name)}</span><strong>${escapeHtml(amount)}</strong></div>`).join('')}</div>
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
      <p class="recipe-book-footer">48 galletas · 24 cupcakes · 1 betún para decorar</p>
    </section>`;
  host.hidden = false;
})();
