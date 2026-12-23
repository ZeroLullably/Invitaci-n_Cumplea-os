/**
 * KAREN — GOOGLE SHEETS / ASIGNACIONES / PELÍCULAS
 *
 * Mantiene intacta la pestaña de respuestas de Google Forms.
 * Crea y actualiza únicamente las pestañas:
 * - Asignaciones
 * - Películas
 */

const SPREADSHEET_ID = '1Qizz0juGoALukDa0B4UVDLt3XTtj1JFCtdp9jnwktJg';
const RESPONSES_SHEET_ID = 375683171;
const ASSIGNMENTS_SHEET_NAME = 'Asignaciones';
const API_KEY_PROPERTY = 'KAREN_SHEETS_API_KEY';
const PUBLICATION_DATE = '2027-01-03T00:00:00-06:00';

/**
 * Ejecutar manualmente UNA VEZ después de sustituir el marcador
 * por una clave privada nueva de al menos 20 caracteres.
 */
function setKarenApiKey() {
  const nuevaClave = 'CAMBIA_ESTA_CLAVE_POR_UNA_NUEVA_Y_SEGURA';

  if (
    nuevaClave === 'CAMBIA_ESTA_CLAVE_POR_UNA_NUEVA_Y_SEGURA' ||
    nuevaClave.length < 20
  ) {
    throw new Error('Coloca una clave privada nueva de al menos 20 caracteres.');
  }

  PropertiesService.getScriptProperties().setProperty(API_KEY_PROPERTY, nuevaClave);
  Logger.log('Clave privada guardada correctamente.');
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  const callback = String(p.callback || '');
  let result;

  try {
    const action = String(p.action || 'guests');

    if (action === 'movieGuests') {
      result = getMovieGuests_();
    } else if (action === 'movieQuota') {
      result = getMovieQuota_(String(p.name || ''));
    } else if (action === 'submitMovieSuggestions') {
      result = submitMovieSuggestions_(String(p.name || ''), String(p.movies || ''));
    } else if (action === 'publicAssignments') {
      result = getPublicAssignments_();
    } else if (action === 'publicMovieList') {
      result = getPublicMovieList_();
    } else {
      requireApiKey_(String(p.key || ''));

      if (action === 'guests') {
        result = getConfirmedGuests_();
      } else if (action === 'saveAssignments') {
        result = saveAssignments_(String(p.payload || ''));
      } else {
        throw new Error('Acción no reconocida.');
      }
    }
  } catch (err) {
    result = { ok: false, error: String(err && err.message ? err.message : err) };
  }

  const json = JSON.stringify(result).replace(/</g, '\\u003c');

  if (callback) {
    if (!/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) {
      throw new Error('Callback no válido.');
    }

    return ContentService
      .createTextOutput(callback + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }

  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

function requireApiKey_(supplied) {
  const saved = PropertiesService.getScriptProperties().getProperty(API_KEY_PROPERTY);

  if (!saved) throw new Error('La clave no está configurada. Ejecuta setKarenApiKey.');
  if (!supplied || supplied !== saved) throw new Error('Clave de conexión incorrecta.');
}

/**
 * Localiza la hoja original de respuestas por ID y, como respaldo, por nombre.
 */
function getResponsesSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetById(RESPONSES_SHEET_ID);

  if (sheet) return sheet;

  const expected = 'respuestas del formulario 1';
  sheet = ss.getSheets().find(s =>
    String(s.getName()).trim().toLowerCase() === expected
  );

  if (!sheet) {
    throw new Error('No se encontró la pestaña "Respuestas del formulario 1".');
  }

  return sheet;
}

function normalizeResponseText_(value) {
  return String(value == null ? '' : value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function isAttendanceConfirmed_(value) {
  const answer = normalizeResponseText_(value);
  return answer === 'si asistire' || answer.startsWith('si asistire ');
}

/**
 * ÚNICA fuente de lectura para administración y películas.
 * Columnas de Google Forms: B = nombre, C = asistencia, D = alergias.
 */
function getConfirmedGuestRows_() {
  const sheet = getResponsesSheet_();
  const lastRow = sheet.getLastRow();

  if (lastRow < 2) return [];

  const rows = sheet.getRange(2, 2, lastRow - 1, 3).getDisplayValues();

  return rows
    .filter(row => isAttendanceConfirmed_(row[1]))
    .map(row => ({
      name: String(row[0] || '').trim(),
      allergy: String(row[2] || '').trim() || 'Sin respuesta'
    }))
    .filter(person => person.name);
}

function getConfirmedGuests_() {
  return {
    ok: true,
    guests: getConfirmedGuestRows_()
  };
}

function getMovieGuests_() {
  const guests = getConfirmedGuestRows_();

  const uniqueGuests = [
    ...new Map(
      guests.map(person => [
        normalizeResponseText_(person.name),
        person.name
      ])
    ).values()
  ];

  return {
    ok: true,
    guests: uniqueGuests
  };
}

function getOrCreateAssignmentsSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(ASSIGNMENTS_SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(ASSIGNMENTS_SHEET_NAME);
    sheet.getRange(1, 1, 1, 3).setValues([[
      'Nombre',
      'Ingrediente 1 · Receta',
      'Ingrediente 2 · Decoración'
    ]]);
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function saveAssignments_(payload) {
  let rows;

  try {
    rows = JSON.parse(decodeURIComponent(payload));
  } catch (err) {
    throw new Error('Los datos recibidos no tienen un formato válido.');
  }

  if (!Array.isArray(rows) || !rows.length) {
    throw new Error('No hay asignaciones para guardar.');
  }

  const clean = rows.map(x => [
    String(x.name || '').trim(),
    String(x.ingredient1 || '').trim(),
    String(x.ingredient2 || '').trim()
  ]);

  if (clean.some(r => !r[0])) {
    throw new Error('Hay una asignación sin nombre.');
  }

  const names = clean.map(r => normalizeResponseText_(r[0]));
  if (new Set(names).size !== names.length) {
    throw new Error('Hay nombres repetidos. Revisa la tabla antes de guardar.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const sheet = getOrCreateAssignmentsSheet_();
    sheet.clearContents();

    sheet.getRange(1, 1, 1, 3).setValues([[
      'Nombre',
      'Ingrediente 1 · Receta',
      'Ingrediente 2 · Decoración'
    ]]);

    sheet.getRange(2, 1, clean.length, 3).setValues(clean);
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, 3);
  } finally {
    lock.releaseLock();
  }

  return {
    ok: true,
    count: clean.length,
    savedAt: new Date().toISOString()
  };
}

function getPublicAssignments_() {
  const now = new Date();
  const opens = new Date(PUBLICATION_DATE);

  if (now < opens) {
    return { ok: true, unlocked: false, assignments: [] };
  }

  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(ASSIGNMENTS_SHEET_NAME);

  if (!sheet || sheet.getLastRow() < 2) {
    return { ok: true, unlocked: true, assignments: [] };
  }

  const values = sheet
    .getRange(2, 1, sheet.getLastRow() - 1, 3)
    .getDisplayValues();

  const assignments = values
    .map(r => ({
      name: String(r[0]).trim(),
      ingredient1: String(r[1]).trim(),
      ingredient2: String(r[2]).trim()
    }))
    .filter(a => a.name);

  return { ok: true, unlocked: true, assignments: assignments };
}

function getMovieQuota_(name) {
  name = String(name || '').trim();
  if (!name) throw new Error('Selecciona tu nombre.');

  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName('Películas');

  if (!sheet || sheet.getLastRow() < 2) {
    return { ok: true, savedCount: 0 };
  }

  const vals = sheet
    .getRange(2, 2, sheet.getLastRow() - 1, 3)
    .getDisplayValues();

  const normalized = s => normalizeResponseText_(s);
  const count = vals.filter(r =>
    normalized(r[0]) === normalized(name) && String(r[1] || '').trim()
  ).length;

  return { ok: true, savedCount: count };
}

function submitMovieSuggestions_(name, encodedMovies) {
  name = String(name || '').trim();
  if (!name) throw new Error('Selecciona tu nombre.');

  let movies;

  try {
    movies = JSON.parse(decodeURIComponent(encodedMovies));
  } catch (err) {
    throw new Error('La lista de películas no tiene un formato válido.');
  }

  if (!Array.isArray(movies) || !movies.length || movies.length > 2) {
    throw new Error('Puedes guardar una o dos películas por envío.');
  }

  const cleanMovies = movies.map(m => ({
    title: String(m.title || '').trim(),
    platform: String(m.platform || '').trim()
  }));

  if (cleanMovies.some(m =>
    !m.title || !['Disney+', 'Netflix'].includes(m.platform)
  )) {
    throw new Error('Cada película debe tener nombre y plataforma Disney+ o Netflix.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const responseSheet = getResponsesSheet_();
    const lastResponseRow = responseSheet.getLastRow();

    const responseRows = lastResponseRow >= 2
      ? responseSheet.getRange(2, 2, lastResponseRow - 1, 2).getDisplayValues()
      : [];

    const normalizedName = normalizeResponseText_(name);

    const confirmed = responseRows.some(r =>
      normalizeResponseText_(r[0]) === normalizedName &&
      isAttendanceConfirmed_(r[1])
    );

    if (!confirmed) {
      throw new Error('Ese nombre no aparece entre las personas que confirmaron asistencia.');
    }

    let sheet = ss.getSheetByName('Películas');

    if (!sheet) {
      sheet = ss.insertSheet('Películas');
      sheet.getRange(1, 1, 1, 4).setValues([[
        'Fecha de envío',
        'Nombre',
        'Película',
        'Plataforma'
      ]]);
      sheet.setFrozenRows(1);
    }

    const last = sheet.getLastRow();
    let count = 0;

    if (last >= 2) {
      const existing = sheet.getRange(2, 2, last - 1, 3).getDisplayValues();

      count = existing.filter(r =>
        normalizeResponseText_(r[0]) === normalizedName &&
        String(r[1] || '').trim()
      ).length;
    }

    if (count + cleanMovies.length > 2) {
      throw new Error('Ya registraste dos películas. No puedes agregar más.');
    }

    const now = new Date();
    const output = cleanMovies.map(m => [
      now,
      name,
      m.title,
      m.platform
    ]);

    sheet.getRange(last + 1, 1, output.length, 4).setValues(output);
    sheet.getRange(last + 1, 1, output.length, 1)
      .setNumberFormat('yyyy-mm-dd hh:mm:ss');
    sheet.autoResizeColumns(1, 4);

    return {
      ok: true,
      savedCount: count + cleanMovies.length
    };
  } finally {
    lock.releaseLock();
  }
}


// ======================================================
// 13. LISTA PÚBLICA DE PELÍCULAS SUGERIDAS
// ======================================================

/**
 * Devuelve únicamente los títulos y plataformas registrados.
 * No expone el nombre de quien hizo cada sugerencia.
 */
function getPublicMovieList_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName('Películas');

  if (!sheet || sheet.getLastRow() < 2) {
    return { ok: true, movies: [] };
  }

  const values = sheet
    .getRange(2, 3, sheet.getLastRow() - 1, 2)
    .getDisplayValues();

  const movies = values
    .map(row => ({
      title: String(row[0] || '').trim(),
      platform: String(row[1] || '').trim()
    }))
    .filter(movie =>
      movie.title &&
      ['Disney+', 'Netflix'].includes(movie.platform)
    );

  return {
    ok: true,
    movies: movies
  };
}
