/**
 * KAREN — GOOGLE SHEETS / ASIGNACIONES / PELÍCULAS
 *
 * Mantiene intacta la pestaña de respuestas de Google Forms.
 * Crea y actualiza únicamente las pestañas:
 * - Asignaciones
 * - Películas
 * - Integración con Spotify
 */

const SPREADSHEET_ID = '1Qizz0juGoALukDa0B4UVDLt3XTtj1JFCtdp9jnwktJg';
const RESPONSES_SHEET_ID = 375683171;
const ASSIGNMENTS_SHEET_NAME = 'Asignaciones';
const API_KEY_PROPERTY = 'KAREN_SHEETS_API_KEY';

// Nombres exactos configurados en Configuración del proyecto > Propiedades de la secuencia de comandos.
const SPOTIFY_PROPERTIES = {
  CLIENT_ID: 'SPOTIFY_CLIENT_ID',
  CLIENT_SECRET: 'SPOTIFY_CLIENT_SECRET',
  REDIRECT_URI: 'SPOTIFY_REDIRECT_URI',
  STATE: 'SPOTIFY_OAUTH_STATE',
  TOKEN: 'SPOTIFY_TOKEN_DATA',
  PLAYLIST_ID: 'SPOTIFY_PLAYLIST_ID'
};
const PUBLICATION_DATE = '2027-01-04T10:00:00-06:00';

/**
 * CONFIGURACIÓN INICIAL DE LA CLAVE PRIVADA
 * 1. Reemplaza el texto de ejemplo por una clave privada elegida por ti.
 * 2. Ejecuta esta función una sola vez desde el editor de Apps Script.
 * 3. Escribe exactamente esa misma clave en el campo del panel privado.
 * 4. Después puedes borrar el valor de esta constante o eliminar esta función;
 *    la clave permanecerá guardada en Script Properties.
 */
function setKarenApiKey() {
  const key = 'REEMPLAZA_ESTE_TEXTO_POR_TU_CLAVE_PRIVADA';
  if (!key || key === 'REEMPLAZA_ESTE_TEXTO_POR_TU_CLAVE_PRIVADA' || key.length < 12) {
    throw new Error('Edita primero la constante key con una clave privada de al menos 12 caracteres.');
  }
  PropertiesService.getScriptProperties().setProperty(API_KEY_PROPERTY, key.trim());
  Logger.log('KAREN_SHEETS_API_KEY quedó configurada. No compartas esta clave.');
}

/** La clave existente se conserva en Script Properties. No se vuelve a generar aquí. */
function doGet(e) {
  const p = (e && e.parameter) || {};

  // Spotify devuelve aquí el código OAuth. Se procesa antes de las rutas JSONP.
  if (p.code || p.error) return handleSpotifyCallback_(p);

  const callback = String(p.callback || '');
  let result;

  try {
    const action = String(p.action || 'guests');

    if (action === 'movieGuests') {
      result = getMovieGuests_();
    } else if (action === 'movieQuota') {
      result = getMovieQuota_(String(p.name || ''));
    } else if (action === 'getMovieLimit') {
      result = { ok: true, limit: getMovieLimit_() };
    } else if (action === 'setMovieLimit') {
      requireApiKey_(String(p.key || ''));
      result = setMovieLimit_(Number(p.limit || 0));
    } else if (action === 'submitMovieSuggestions') {
      result = submitMovieSuggestions_(String(p.name || ''), String(p.movies || ''));
    } else if (action === 'musicGuests') {
      result = getMovieGuests_();
    } else if (action === 'musicQuota') {
      result = getMusicQuota_(String(p.name || ''));
    } else if (action === 'publicMusicList') {
      result = getPublicMusicList_();
    } else if (action === 'submitMusicSuggestion') {
      result = submitMusicSuggestion_(String(p.name || ''), String(p.trackUrl || ''));
    } else if (action === 'getMusicLimit') {
      result = { ok: true, limit: getMusicLimit_() };
    } else if (action === 'setMusicLimit') {
      requireApiKey_(String(p.key || ''));
      result = setMusicLimit_(Number(p.limit || 0));
    } else if (action === 'publicAssignments') {
      result = getPublicAssignments_();
    } else if (action === 'previewAssignments') {
      if (String(p.previewKey || '') !== 'Prueba348') throw new Error('El código de prueba no coincide.');
      result = getPreviewAssignments_();
    } else if (action === 'publicMovieList') {
      result = getPublicMovieList_();
    } else if (action === 'deleteMovieSuggestion') {
      requireKarenRemoteDeleteCode_(String(p.code || ''));
      result = deleteMovieSuggestion_(Number(p.row || 0), String(p.name || ''));
    } else if (action === 'deleteMusicSuggestion') {
      requireKarenRemoteDeleteCode_(String(p.code || ''));
      result = deleteMusicSuggestion_(Number(p.row || 0), String(p.name || ''));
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
  const saved = String(PropertiesService.getScriptProperties().getProperty(API_KEY_PROPERTY) || '').trim();
  const candidate = String(supplied || '').trim();

  if (!saved) throw new Error('La clave no está configurada. Abre Configuración del proyecto > Propiedades de la secuencia de comandos y crea KAREN_SHEETS_API_KEY.');
  if (!candidate || candidate !== saved) throw new Error('Clave de conexión incorrecta. Verifica que KAREN_SHEETS_API_KEY coincida exactamente con la clave escrita en el panel privado.');
}

/**
 * Localiza la hoja original de respuestas por ID y, como respaldo, por nombre.
 */
function getResponsesSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheets = ss.getSheets();

  // Identifica la pestaña por sus encabezados reales de Google Forms.
  // Esto evita depender de un ID de pestaña antiguo o de su nombre exacto.
  const hasResponseHeaders = sheet => {
    if (sheet.getLastColumn() < 3 || sheet.getLastRow() < 1) return false;
    const headers = sheet.getRange(1, 2, 1, 2).getDisplayValues()[0];
    return normalizeResponseText_(headers[0]) === 'cual es tu nombre' &&
      normalizeResponseText_(headers[1]) === 'puedes asistir';
  };

  // Primero busca la pestaña que realmente contiene las respuestas.
  let sheet = sheets.find(hasResponseHeaders);
  if (sheet) return sheet;

  // Respaldo: ID configurado, pero solo si sus encabezados coinciden.
  sheet = ss.getSheetById(RESPONSES_SHEET_ID);
  if (sheet && hasResponseHeaders(sheet)) return sheet;

  // Último respaldo: nombre de pestaña, admitiendo "de" o "del".
  sheet = sheets.find(s => {
    const name = normalizeResponseText_(s.getName()).replace(/\bdel?\b/g, '').replace(/\s+/g, ' ').trim();
    return name === 'respuestas formulario 1' && hasResponseHeaders(s);
  });

  if (!sheet) {
    throw new Error('No se encontró la pestaña de respuestas. Se esperaba que las columnas B y C tuvieran los encabezados "¿Cuál es tu nombre?" y "¿Puedes asistir?".');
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

function getPreviewAssignments_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(ASSIGNMENTS_SHEET_NAME);
  if (!sheet || sheet.getLastRow() < 2) return { ok: true, assignments: [] };
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getDisplayValues();
  const assignments = values.map(r => ({
    name: String(r[0] || '').trim(),
    ingredient1: String(r[1] || '').trim(),
    ingredient2: String(r[2] || '').trim()
  })).filter(a => a.name);
  return { ok: true, assignments: assignments };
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

const MOVIE_LIMIT_PROPERTY = 'KAREN_MOVIE_LIMIT';
const DEFAULT_MOVIE_LIMIT = 2;

function getMovieLimit_() {
  const raw = PropertiesService.getScriptProperties().getProperty(MOVIE_LIMIT_PROPERTY);
  const limit = Number(raw || DEFAULT_MOVIE_LIMIT);
  return Number.isInteger(limit) && limit >= 1 && limit <= 20 ? limit : DEFAULT_MOVIE_LIMIT;
}

function setMovieLimit_(limit) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
    throw new Error('El límite debe ser un número entero entre 1 y 20.');
  }
  PropertiesService.getScriptProperties().setProperty(MOVIE_LIMIT_PROPERTY, String(limit));
  return { ok: true, limit: limit };
}

function getMovieQuota_(name) {
  name = String(name || '').trim();
  if (!name) throw new Error('Selecciona tu nombre.');
  const limit = getMovieLimit_();

  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName('Películas');

  if (!sheet || sheet.getLastRow() < 2) {
    return { ok: true, savedCount: 0, limit: limit };
  }

  const vals = sheet
    .getRange(2, 2, sheet.getLastRow() - 1, 3)
    .getDisplayValues();

  const normalized = s => normalizeResponseText_(s);
  const count = vals.filter(r =>
    normalized(r[0]) === normalized(name) && String(r[1] || '').trim()
  ).length;

  return { ok: true, savedCount: count, limit: limit };
}


function normalizeMovieUrl_(rawUrl) {
  const value = String(rawUrl || '').trim();

  // Apps Script no siempre expone el constructor URL; analizar el enlace con
  // expresiones regulares evita que un enlace válido sea rechazado por ello.
  const match = value.match(/^https:\/\/([^\/?#]+)(\/[^?#]*)?(?:\?([^#]*))?(?:#.*)?$/i);
  if (!match) throw new Error('Pega un enlace válido de Netflix o Disney+.');

  const host = String(match[1] || '').toLowerCase().replace(/^www\./, '');
  const path = match[2] || '/';
  const query = match[3] || '';
  let platform = '';
  if (host === 'netflix.com' || host.endsWith('.netflix.com')) platform = 'Netflix';
  if (host === 'disneyplus.com' || host.endsWith('.disneyplus.com')) platform = 'Disney+';
  if (!platform) throw new Error('Pega un enlace válido de Netflix o Disney+.');

  if (platform === 'Netflix') {
    const titleMatch = path.match(/^\/title\/(\d+)/i);
    const jbvMatch = query.match(/(?:^|&)jbv=(\d+)(?:&|$)/i);
    const titleId = titleMatch ? titleMatch[1] : (jbvMatch ? jbvMatch[1] : '');
    if (!titleId) {
      throw new Error('Pega el enlace de la ficha individual de una película de Netflix.');
    }
    return { url: 'https://www.netflix.com/title/' + titleId, platform: platform };
  }

  // Los enlaces de Disney+ deben apuntar a una ruta de contenido, no solo al inicio.
  if (!path || path === '/') {
    throw new Error('Pega el enlace de la ficha individual de una película de Disney+.');
  }
  return { url: 'https://' + host + path, platform: platform };
}

// Código de acceso de la función privada de moderación de Karen.
// Es una barrera funcional, no un secreto criptográfico: el sitio es estático y
// cualquier código incluido en JavaScript del navegador puede inspeccionarse.
const KAREN_REMOTE_DELETE_CODE = 'KarenProyect01';
function requireKarenRemoteDeleteCode_(supplied) {
  if (String(supplied || '') !== KAREN_REMOTE_DELETE_CODE) {
    throw new Error('No tienes permiso para eliminar sugerencias desde Karen.');
  }
}

function submitMovieSuggestions_(name, encodedMovies) {
  name = String(name || '').trim();
  if (!name) throw new Error('Selecciona tu nombre.');
  let movies;
  try { movies = JSON.parse(decodeURIComponent(encodedMovies)); }
  catch (e) { throw new Error('La lista de películas no tiene un formato válido.'); }
  if (!Array.isArray(movies) || !movies.length || movies.length > 20) throw new Error('Puedes guardar hasta 20 películas por envío.');

  const clean = movies.map(m => {
    const title = String(m.title || '').trim();
    if (!title) throw new Error('Escribe el nombre de cada película.');
    const normalized = normalizeMovieUrl_(m.url || '');
    return { title: title, url: normalized.url, platform: normalized.platform };
  });
  if (new Set(clean.map(m => m.url)).size !== clean.length) throw new Error('Incluiste el mismo enlace más de una vez.');

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const responseSheet = getResponsesSheet_();
    const n = responseSheet.getLastRow();
    const rows = n >= 2 ? responseSheet.getRange(2, 2, n - 1, 2).getDisplayValues() : [];
    const normalizedName = normalizeResponseText_(name);
    if (!rows.some(r => normalizeResponseText_(r[0]) === normalizedName && isAttendanceConfirmed_(r[1]))) {
      throw new Error('Ese nombre no aparece entre las personas que confirmaron asistencia.');
    }

    let sheet = ss.getSheetByName('Películas');
    if (!sheet) {
      sheet = ss.insertSheet('Películas');
      sheet.getRange(1, 1, 1, 5).setValues([['Fecha de envío','Nombre','Película','Plataforma','Enlace']]);
      sheet.setFrozenRows(1);
    } else if (sheet.getLastColumn() < 5) sheet.getRange(1, 5).setValue('Enlace');

    const last = sheet.getLastRow();
    const existing = last >= 2 ? sheet.getRange(2, 2, last - 1, 4).getDisplayValues() : [];
    const existingUrls = new Set(existing.map(r => {
      const u = String(r[3] || '').trim();
      if (!u) return '';
      try { return normalizeMovieUrl_(u).url; } catch (e) { return u; }
    }).filter(Boolean));
    for (const m of clean) if (existingUrls.has(m.url)) {
      throw new Error('Esa película ya fue sugerida. Revisa la lista y elige otra para evitar repetirla.');
    }

    const count = existing.filter(r => normalizeResponseText_(r[0]) === normalizedName && String(r[1] || '').trim()).length;
    const limit = getMovieLimit_();
    if (count + clean.length > limit) throw new Error('Ya alcanzaste el límite de ' + limit + ' películas por persona.');
    const now = new Date();
    const output = clean.map(m => [now, name, m.title, m.platform, m.url]);
    sheet.getRange(last + 1, 1, output.length, 5).setValues(output);
    sheet.getRange(last + 1, 1, output.length, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    sheet.autoResizeColumns(1, 5);
    return { ok: true, savedCount: count + clean.length, limit: limit };
  } finally { lock.releaseLock(); }
}

function getPublicMovieList_() {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('Películas');
  if (!sheet || sheet.getLastRow() < 2) return { ok: true, movies: [] };
  const values = sheet.getRange(2, 2, sheet.getLastRow() - 1, 4).getDisplayValues();
  const movies = values.map((r, i) => ({
    name: String(r[0] || '').trim(),
    title: String(r[1] || '').trim(),
    platform: String(r[2] || '').trim(),
    url: String(r[3] || '').trim(),
    row: i + 2
  })).filter(m => ['Netflix','Disney+'].includes(m.platform) && m.title && m.url);
  return { ok: true, movies: movies };
}

function deleteMovieSuggestion_(rowNumber, expectedName) {
  if (!Number.isInteger(rowNumber) || rowNumber < 2) throw new Error('La película seleccionada no es válida.');
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('Películas');
    if (!sheet || rowNumber > sheet.getLastRow()) throw new Error('La película ya no está disponible.');
    const row = sheet.getRange(rowNumber, 2, 1, 4).getDisplayValues()[0];
    if (normalizeResponseText_(row[0]) !== normalizeResponseText_(expectedName)) {
      throw new Error('Solo puedes eliminar películas sugeridas por la persona de la conexión activa.');
    }
    const title = String(row[1] || '').trim();
    sheet.deleteRow(rowNumber);
    return { ok: true, title: title };
  } finally { lock.releaseLock(); }
}

function authorizeSpotify() {
  const props = PropertiesService.getScriptProperties();
  const clientId = props.getProperty(SPOTIFY_PROPERTIES.CLIENT_ID);
  const redirectUri = props.getProperty(SPOTIFY_PROPERTIES.REDIRECT_URI);

  if (!clientId || !props.getProperty(SPOTIFY_PROPERTIES.CLIENT_SECRET)) {
    throw new Error('Faltan SPOTIFY_CLIENT_ID o SPOTIFY_CLIENT_SECRET en las propiedades.');
  }
  if (!redirectUri) {
    throw new Error('Falta SPOTIFY_REDIRECT_URI en las propiedades.');
  }

  const state = Utilities.getUuid() + Utilities.getUuid();
  props.setProperty(SPOTIFY_PROPERTIES.STATE, state);

  const scopes = [
    'playlist-modify-public',
    'playlist-modify-private'
  ].join(' ');

  const url = 'https://accounts.spotify.com/authorize?' + [
    'client_id=' + encodeURIComponent(clientId),
    'response_type=code',
    'redirect_uri=' + encodeURIComponent(redirectUri),
    'state=' + encodeURIComponent(state),
    'scope=' + encodeURIComponent(scopes),
    'show_dialog=true'
  ].join('&');

  Logger.log('Abre esta URL para autorizar Spotify:');
  Logger.log(url);
  return url;
}

/**
 * Procesa el retorno de Spotify y guarda el refresh token en propiedades privadas.
 */
function handleSpotifyCallback_(params) {
  if (params.error) {
    return HtmlService.createHtmlOutput(
      '<h2>Autorización de Spotify cancelada</h2><p>' +
      escapeHtml_(String(params.error)) +
      '</p><p>Puedes cerrar esta pestaña.</p>'
    );
  }

  const props = PropertiesService.getScriptProperties();
  const expectedState = props.getProperty(SPOTIFY_PROPERTIES.STATE);
  const receivedState = String(params.state || '');

  if (!expectedState || !receivedState || expectedState !== receivedState) {
    return HtmlService.createHtmlOutput(
      '<h2>No se pudo validar la autorización</h2><p>El parámetro de seguridad no coincide. Ejecuta authorizeSpotify() otra vez.</p>'
    );
  }

  props.deleteProperty(SPOTIFY_PROPERTIES.STATE);

  try {
    const token = spotifyTokenRequest_({
      grant_type: 'authorization_code',
      code: String(params.code || ''),
      redirect_uri: props.getProperty(SPOTIFY_PROPERTIES.REDIRECT_URI)
    });

    if (!token.refresh_token) {
      throw new Error('Spotify no devolvió un refresh token. Vuelve a autorizar.');
    }

    props.setProperty(SPOTIFY_PROPERTIES.TOKEN, JSON.stringify({
      refresh_token: token.refresh_token,
      access_token: token.access_token,
      expires_at: Date.now() + (Number(token.expires_in || 3600) * 1000),
      scope: token.scope || ''
    }));

    return HtmlService.createHtmlOutput(
      '<div style="font-family:Arial,sans-serif;max-width:560px;margin:60px auto;line-height:1.6">' +
      '<h2>Spotify conectado correctamente</h2>' +
      '<p>La autorización se guardó de forma privada en Google Apps Script.</p>' +
      '<p>Ya puedes cerrar esta pestaña.</p></div>'
    );
  } catch (err) {
    return HtmlService.createHtmlOutput(
      '<h2>Error al conectar Spotify</h2><pre>' + escapeHtml_(String(err.message || err)) + '</pre>'
    );
  }
}

function spotifyTokenRequest_(payload) {
  const props = PropertiesService.getScriptProperties();
  const clientId = props.getProperty(SPOTIFY_PROPERTIES.CLIENT_ID);
  const clientSecret = props.getProperty(SPOTIFY_PROPERTIES.CLIENT_SECRET);

  const response = UrlFetchApp.fetch('https://accounts.spotify.com/api/token', {
    method: 'post',
    payload: payload,
    headers: {
      Authorization: 'Basic ' + Utilities.base64Encode(clientId + ':' + clientSecret)
    },
    muteHttpExceptions: true
  });

  const data = JSON.parse(response.getContentText() || '{}');
  if (response.getResponseCode() < 200 || response.getResponseCode() >= 300) {
    throw new Error(data.error_description || data.error || 'Spotify rechazó la solicitud de token.');
  }
  return data;
}

/** Obtiene un access token vigente o renueva el existente. */
function getSpotifyAccessToken_() {
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty(SPOTIFY_PROPERTIES.TOKEN);
  if (!raw) throw new Error('Spotify todavía no está autorizado. Ejecuta authorizeSpotify().');

  const saved = JSON.parse(raw);
  if (saved.access_token && Number(saved.expires_at || 0) > Date.now() + 60000) {
    return saved.access_token;
  }

  const refreshed = spotifyTokenRequest_({
    grant_type: 'refresh_token',
    refresh_token: saved.refresh_token
  });

  const updated = {
    refresh_token: refreshed.refresh_token || saved.refresh_token,
    access_token: refreshed.access_token,
    expires_at: Date.now() + (Number(refreshed.expires_in || 3600) * 1000),
    scope: refreshed.scope || saved.scope || ''
  };
  props.setProperty(SPOTIFY_PROPERTIES.TOKEN, JSON.stringify(updated));
  return updated.access_token;
}

/** Prueba la autorización consultando los datos básicos de la playlist configurada. */
function testSpotifyConnection() {
  const props = PropertiesService.getScriptProperties();
  const playlistId = props.getProperty(SPOTIFY_PROPERTIES.PLAYLIST_ID);
  if (!playlistId) throw new Error('Falta SPOTIFY_PLAYLIST_ID en las propiedades.');

  const response = UrlFetchApp.fetch(
    'https://api.spotify.com/v1/playlists/' + encodeURIComponent(playlistId),
    {
      headers: { Authorization: 'Bearer ' + getSpotifyAccessToken_() },
      muteHttpExceptions: true
    }
  );

  const data = JSON.parse(response.getContentText() || '{}');
  if (response.getResponseCode() < 200 || response.getResponseCode() >= 300) {
    throw new Error(data.error && data.error.message ? data.error.message : 'No se pudo consultar la playlist.');
  }
  Logger.log('Conexión correcta. Playlist: ' + data.name);
  return data.name;
}

function escapeHtml_(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}


// ======================================================
// MÚSICA — SUGERENCIAS Y PLAYLIST DE SPOTIFY
// ======================================================

const MUSIC_SHEET_NAME = 'Música';
const MUSIC_LIMIT_PROPERTY = 'SPOTIFY_MUSIC_LIMIT';
const DEFAULT_MUSIC_LIMIT = 3;

function getMusicLimit_() {
  const raw = PropertiesService.getScriptProperties().getProperty(MUSIC_LIMIT_PROPERTY);
  const limit = Number(raw || DEFAULT_MUSIC_LIMIT);
  return Number.isInteger(limit) && limit >= 1 && limit <= 20 ? limit : DEFAULT_MUSIC_LIMIT;
}

function setMusicLimit_(limit) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
    throw new Error('El límite debe ser un número entero entre 1 y 20.');
  }
  PropertiesService.getScriptProperties().setProperty(MUSIC_LIMIT_PROPERTY, String(limit));
  return { ok: true, limit: limit };
}

function getOrCreateMusicSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(MUSIC_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(MUSIC_SHEET_NAME);
    sheet.getRange(1, 1, 1, 6).setValues([[
      'Fecha de envío', 'Nombre', 'Canción', 'Artista', 'Enlace de Spotify', 'Track ID'
    ]]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getSpotifyTrackId_(url) {
  const value = String(url || '').trim();
  let match = value.match(/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[A-Z]{2})?\/)?track\/([A-Za-z0-9]{22})/i);
  if (match) return match[1];
  match = value.match(/^spotify:track:([A-Za-z0-9]{22})$/i);
  if (match) return match[1];
  throw new Error('Pega un enlace válido de una canción de Spotify (no de un álbum o playlist).');
}

function spotifyApiRequest_(url, options) {
  const opts = Object.assign({}, options || {});
  opts.headers = Object.assign({}, opts.headers || {}, {
    Authorization: 'Bearer ' + getSpotifyAccessToken_()
  });
  opts.muteHttpExceptions = true;
  const response = UrlFetchApp.fetch(url, opts);
  const body = JSON.parse(response.getContentText() || '{}');
  if (response.getResponseCode() < 200 || response.getResponseCode() >= 300) {
    const message = body.error && body.error.message ? body.error.message :
      (body.error_description || body.error || 'Spotify rechazó la solicitud.');
    throw new Error(String(message));
  }
  return body;
}

function getMusicQuota_(name) {
  name = String(name || '').trim();
  if (!name) throw new Error('Selecciona tu nombre.');
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(MUSIC_SHEET_NAME);
  if (!sheet || sheet.getLastRow() < 2) {
    return { ok: true, savedCount: 0, limit: getMusicLimit_() };
  }
  const rows = sheet.getRange(2, 2, sheet.getLastRow() - 1, 5).getDisplayValues();
  const count = rows.filter(row =>
    normalizeResponseText_(row[0]) === normalizeResponseText_(name) && String(row[4] || '').trim()
  ).length;
  return { ok: true, savedCount: count, limit: getMusicLimit_() };
}

function submitMusicSuggestion_(name, trackUrl) {
  name = String(name || '').trim();
  if (!name) throw new Error('Selecciona tu nombre.');
  const trackId = getSpotifyTrackId_(trackUrl);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    const responseSheet = getResponsesSheet_();
    const lastResponseRow = responseSheet.getLastRow();
    const responseRows = lastResponseRow >= 2
      ? responseSheet.getRange(2, 2, lastResponseRow - 1, 2).getDisplayValues()
      : [];
    const normalizedName = normalizeResponseText_(name);
    const confirmed = responseRows.some(row =>
      normalizeResponseText_(row[0]) === normalizedName && isAttendanceConfirmed_(row[1])
    );
    if (!confirmed) throw new Error('Ese nombre no aparece entre las personas que confirmaron asistencia.');

    const sheet = getOrCreateMusicSheet_();
    const last = sheet.getLastRow();
    const existing = last >= 2 ? sheet.getRange(2, 2, last - 1, 5).getDisplayValues() : [];
    if (existing.some(row => String(row[4] || '').trim() === trackId)) {
      throw new Error('Esta canción ya fue sugerida. Elige otra para evitar duplicados.');
    }

    const count = existing.filter(row =>
      normalizeResponseText_(row[0]) === normalizedName && String(row[4] || '').trim()
    ).length;
    const limit = getMusicLimit_();
    if (count >= limit) {
      throw new Error('Ya alcanzaste tu límite de ' + limit + ' canciones.');
    }

    const track = spotifyApiRequest_(
      'https://api.spotify.com/v1/tracks/' + encodeURIComponent(trackId),
      { method: 'get' }
    );
    const title = String(track.name || '').trim();
    const artists = (track.artists || []).map(a => a.name).join(', ');
    if (!title) throw new Error('Spotify no devolvió información de esa canción.');

    const playlistId = PropertiesService.getScriptProperties().getProperty(SPOTIFY_PROPERTIES.PLAYLIST_ID);
    if (!playlistId) throw new Error('Falta configurar SPOTIFY_PLAYLIST_ID.');
    spotifyApiRequest_(
      'https://api.spotify.com/v1/playlists/' + encodeURIComponent(playlistId) + '/items',
      {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({ uris: ['spotify:track:' + trackId] })
      }
    );

    const now = new Date();
    sheet.appendRow([now, name, title, artists, 'https://open.spotify.com/track/' + trackId, trackId]);
    sheet.getRange(sheet.getLastRow(), 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    return { ok: true, title: title, artist: artists, savedCount: count + 1, limit: limit };
  } finally {
    lock.releaseLock();
  }
}

function getPublicMusicList_() {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(MUSIC_SHEET_NAME);
  if (!sheet || sheet.getLastRow() < 2) return { ok: true, songs: [] };
  const values = sheet.getRange(2, 2, sheet.getLastRow() - 1, 4).getDisplayValues();
  const songs = values.map((row, i) => ({
    name: String(row[0] || '').trim(),
    title: String(row[1] || '').trim(),
    artist: String(row[2] || '').trim(),
    url: String(row[3] || '').trim(),
    row: i + 2
  })).filter(song => song.title && song.url);
  return { ok: true, songs: songs };
}


/** Elimina la sugerencia de la hoja y también de la playlist compartida de Spotify. */
function deleteMusicSuggestion_(rowNumber, expectedName) {
  if (!Number.isInteger(rowNumber) || rowNumber < 2) throw new Error('La canción seleccionada no es válida.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(MUSIC_SHEET_NAME);
    if (!sheet || rowNumber > sheet.getLastRow()) throw new Error('La canción ya no está disponible.');
    const row = sheet.getRange(rowNumber, 2, 1, 5).getDisplayValues()[0];
    if (normalizeResponseText_(row[0]) !== normalizeResponseText_(expectedName)) {
      throw new Error('Solo puedes eliminar canciones sugeridas por la persona de la conexión activa.');
    }
    const trackId = String(row[4] || '').trim();
    if (!trackId) throw new Error('No se encontró el identificador de Spotify de esta canción.');
    const playlistId = PropertiesService.getScriptProperties().getProperty(SPOTIFY_PROPERTIES.PLAYLIST_ID);
    if (!playlistId) throw new Error('Falta configurar SPOTIFY_PLAYLIST_ID.');
    spotifyApiRequest_(
      'https://api.spotify.com/v1/playlists/' + encodeURIComponent(playlistId) + '/items',
      { method: 'delete', contentType: 'application/json', payload: JSON.stringify({ items: [{ uri: 'spotify:track:' + trackId }] }) }
    );
    const title = String(row[1] || '').trim();
    sheet.deleteRow(rowNumber);
    return { ok: true, title: title };
  } finally { lock.releaseLock(); }
}
