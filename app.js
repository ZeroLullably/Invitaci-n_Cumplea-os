
/* Consulta pública de asignaciones. La fecha se valida en Apps Script, no solo aquí. */

const PUBLIC_ENDPOINT = window.KAREN_CONFIG.SCRIPT_URL;

const attendanceDeadline =
  new Date('2027-01-03T21:00:00-06:00').getTime();

const ingredientsPublication =
  new Date('2027-01-04T10:00:00-06:00').getTime();

const partyStart =
  new Date('2027-01-10T14:00:00-06:00').getTime();

function tick() {
  const now = Date.now();

  let target;
  let messageText;

  if (now < attendanceDeadline) {
    target = attendanceDeadline;
    messageText = 'para que cierre el formulario de confirmación de asistencia';
  } else if (now < ingredientsPublication) {
    target = ingredientsPublication;
    messageText = 'para que se desbloquee la consulta de ingredientes';
  } else {
    target = partyStart;
    messageText = '¡Para la fiesta! * ^ *';
  }

  const remaining = Math.max(0, target - now);

  const values = [
    Math.floor(remaining / 86400000),
    Math.floor(remaining / 3600000) % 24,
    Math.floor(remaining / 60000) % 60,
    Math.floor(remaining / 1000) % 60
  ];

  ['days', 'hours', 'minutes', 'seconds'].forEach((id, i) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(values[i]).padStart(2, '0');
  });

  const message = document.getElementById('count-message');

  if (message) {
    message.textContent = messageText;
  }
}

tick();
setInterval(tick, 1000);


/* =====================================================
   CONSULTA PÚBLICA DE INGREDIENTES
   ===================================================== */

(function () {
  const selector = document.getElementById('guest-name');
  const result = document.getElementById('ingredient-result');
  const host = document.getElementById('public-assignment-card');

  if (!selector || !result || !host) return;

  function message(html) {
    result.hidden = false;
    result.innerHTML = html;
    host.hidden = true;
    host.innerHTML = '';
  }

  function jsonp(action = 'publicAssignments', previewKey = '') {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      const cb = 'karenPublicAssignmentsCallback';

      const timer = setTimeout(() => {
        cleanup();
        reject(new Error('La consulta tardó demasiado.'));
      }, 20000);

      function cleanup() {
        clearTimeout(timer);
        delete window[cb];
        s.remove();
      }

      window[cb] = d => {
        cleanup();
        resolve(d);
      };

      s.onerror = () => {
        cleanup();
        reject(new Error('No se pudo conectar con el servidor de asignaciones.'));
      };

      s.src = PUBLIC_ENDPOINT + '?' +
        new URLSearchParams({
          action,
          previewKey,
          callback: cb,
          _: Date.now()
        }).toString();

      document.body.appendChild(s);
    });
  }

  let rows = [];

  const adminPreview =
    localStorage.getItem('karenTemporaryAssignmentPreview') === '1';

  const previewLogout = document.getElementById('preview-session-logout');
  if (previewLogout && adminPreview) previewLogout.hidden = false;
  if (previewLogout) {
    previewLogout.addEventListener('click', () => {
      localStorage.removeItem('karenTemporaryAssignmentPreview');
      window.location.reload();
    });
  }

  async function init() {

    if (adminPreview) {
      try {
        const data = await jsonp('previewAssignments', 'Prueba348');

        if (!data || !data.ok) {
          throw new Error(data?.error || 'No se pudieron consultar las asignaciones.');
        }

        rows = data.assignments || [];

        selector.innerHTML = '<option value="">Selecciona tu nombre</option>';

        rows.forEach((a, i) => {
          const o = document.createElement('option');
          o.value = String(i);
          o.textContent = a.name;
          selector.appendChild(o);
        });

        selector.disabled = !rows.length;

        message(
          rows.length
            ? '<strong>Vista previa temporal activada.</strong><br>Estos datos se consultan directamente desde la hoja de Asignaciones. La consulta pública seguirá bloqueada hasta su fecha de apertura.'
            : '<strong>No hay asignaciones guardadas.</strong><br>Regresa al panel privado, sincroniza, realiza el sorteo y guarda los cambios en Google Sheets.'
        );

        return;

      } catch (e) {
        message('No se pudieron consultar las asignaciones de prueba: ' + e.message);
        return;
      }
    }

    selector.disabled = true;
    selector.innerHTML = '<option value="">Consultando disponibilidad…</option>';

    try {
      const data = await jsonp();

      if (!data.ok) {
        throw new Error(data.error || 'No se pudo consultar');
      }

      if (!data.unlocked) {
        selector.innerHTML =
          '<option value="">Consulta disponible el 4 de enero de 2027 a las 10:00 a. m.</option>';

        message(
          '<strong>Consulta bloqueada.</strong><br>' +
          'Se desbloqueará el 4 de enero de 2027 a las 10:00 a. m. ' +
          'Vuelve ese día para consultar los ingredientes que te tocaron.'
        );

        return;
      }

      rows = data.assignments || [];

      selector.innerHTML = '<option value="">Selecciona tu nombre</option>';

      rows.forEach((a, i) => {
        const o = document.createElement('option');
        o.value = String(i);
        o.textContent = a.name;
        selector.appendChild(o);
      });

      selector.disabled = !rows.length;

      message(
        rows.length
          ? 'Selecciona tu nombre para consultar tu tarjeta.'
          : '<strong>¡Todavía no hay asignaciones guardadas!</strong><br>Vuelve a consultar más tarde.'
      );

    } catch (e) {
      selector.innerHTML =
        '<option value="">Consulta temporalmente no disponible</option>';

      message('No pudimos cargar las asignaciones. Inténtalo más tarde.');

      console.error(e);
    }
  }

  selector.addEventListener('change', async () => {
    const i = selector.value;

    if (i === '') {
      message('Selecciona tu nombre para consultar tu tarjeta.');
      return;
    }

    const a = rows[Number(i)];
    if (!a) return;

    result.hidden = true;
    host.hidden = false;
    host.textContent = 'Preparando tu tarjeta…';

    try {
      await window.KarenTarjetas.ensureInvitationFonts();

      host.innerHTML = '';
      host.appendChild(
        window.KarenTarjetas.createAssignmentPreviewCard(a)
      );

    } catch (e) {
      host.textContent = 'No se pudo generar la tarjeta. Inténtalo de nuevo.';
      console.error(e);
    }
  });

  init();

})();
