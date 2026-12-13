/**
 * ESTUDIANTES JUVENILES
 * Backend inicial para Google Apps Script + Google Sheets.
 *
 * INSTALACIÓN:
 * 1. Crear una planilla nueva en Google Sheets.
 * 2. Extensiones > Apps Script.
 * 3. Reemplazar el contenido de Code.gs por este archivo.
 * 4. Ejecutar setupPortal() y aceptar permisos.
 * 5. Implementar > Nueva implementación > Aplicación web.
 *    Ejecutar como: Yo
 *    Quién tiene acceso: Cualquier persona
 * 6. Copiar la URL /exec en config.js (API_URL).
 *
 * IMPORTANTE:
 * Solo se envían al sitio las columnas previstas para publicación.
 * No guardar DNI, domicilios, teléfonos personales ni información sensible
 * en las hojas públicas. En JUGADORES, publicar solo datos autorizados.
 */

const SHEETS = {
  CONFIG: ["CLAVE", "VALOR"],
  CATEGORIAS: ["AREA", "CATEGORIA", "DESCRIPCION", "ORDEN", "PUBLICAR"],
  PLANTELES: ["AREA", "CATEGORIA", "FOTO_URL", "ENTRENADOR", "DESCRIPCION", "PUBLICAR"],
  JUGADORES: ["AREA", "CATEGORIA", "NOMBRE", "POSICION", "DORSAL", "FOTO_URL", "PUBLICAR"],
  CUERPOS_TECNICOS: ["AREA", "CATEGORIA", "NOMBRE", "ROL", "PUBLICAR"],
  FIXTURE: ["FECHA", "DIA", "AREA", "CATEGORIA", "LOCAL", "VISITANTE", "HORARIO", "CANCHA", "ESTADO", "PUBLICAR"],
  RESULTADOS: ["FECHA", "AREA", "CATEGORIA", "LOCAL", "GOLES_LOCAL", "GOLES_VISITANTE", "VISITANTE", "COMPETENCIA", "PUBLICAR"],
  ENTRENAMIENTOS: ["AREA", "CATEGORIA", "DIAS", "HORARIOS", "LUGAR", "RESPONSABLE", "PUBLICAR"],
  NOTICIAS: ["FECHA", "TITULO", "BAJADA", "TEXTO", "IMAGEN_URL", "ENLACE", "PUBLICAR"],
  GALERIA: ["FECHA", "AREA", "CATEGORIA", "TITULO", "DRIVE_URL", "WHATSAPP_FOTOGRAFA", "PUBLICAR"]
};

function setupPortal() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("Abrí Apps Script desde una planilla de Google Sheets.");

  Object.keys(SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]);
      sh.getRange(1, 1, 1, SHEETS[name].length)
        .setBackground("#0798d2").setFontColor("#ffffff").setFontWeight("bold");
      sh.setFrozenRows(1);
      sh.autoResizeColumns(1, SHEETS[name].length);
    }
  });

  const cat = ss.getSheetByName("CATEGORIAS");
  if (cat.getLastRow() === 1) {
    const rows = [
      ["Femenino", "Primera División", "Fútbol femenino", 1, "SI"],
      ["Femenino", "Sub 15", "Fútbol femenino", 2, "SI"],
      ["Femenino", "Sub 13", "Fútbol femenino", 3, "SI"],
      ["AFA", "Cuarta", "Juveniles AFA", 4, "SI"],
      ["AFA", "Quinta", "Juveniles AFA", 5, "SI"],
      ["AFA", "Sexta", "Juveniles AFA", 6, "SI"],
      ["AFA", "Séptima", "Juveniles AFA", 7, "SI"],
      ["AFA", "Octava", "Juveniles AFA", 8, "SI"],
      ["AFA", "Novena", "Juveniles AFA", 9, "SI"]
    ];
    cat.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  }

  const config = ss.getSheetByName("CONFIG");
  if (config.getLastRow() === 1) {
    config.getRange(2, 1, 4, 2).setValues([
      ["INSTAGRAM_URL", "https://www.instagram.com/estudiantesrio4cd/"],
      ["DRIVE_GALLERY_URL", ""],
      ["PHOTO_WHATSAPP", ""],
      ["COORDINATOR_WHATSAPP", ""]
    ]);
  }

  SpreadsheetApp.flush();
  return "Estructura creada. Completá las hojas y luego implementá la aplicación web.";
}

/**
 * Endpoint público de solo lectura. No recibe ni almacena datos enviados por visitantes.
 * Admite JSONP para evitar problemas CORS desde el sitio estático.
 */
function doGet(e) {
  try {
    const data = getPublicData_();
    const payload = { ok: true, data: data, updatedAt: new Date().toISOString() };
    const callback = e && e.parameter ? e.parameter.callback : "";
    if (callback && /^[a-zA-Z_$][0-9a-zA-Z_$\.]*$/.test(callback)) {
      return ContentService.createTextOutput(callback + "(" + JSON.stringify(payload) + ");")
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    return ContentService.createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    const payload = { ok: false, error: String(err.message || err) };
    return ContentService.createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function getPublicData_() {
  // Cache compartido entre visitantes: evita releer todas las hojas por cada visita.
  const cache = CacheService.getScriptCache();
  const cacheKey = "public_portal_payload_v1";
  const cached = cache.get(cacheKey);
  if (cached) {
    try { return JSON.parse(cached); } catch (_) { /* reconstruir caché inválida */ }
  }

  const data = getPublicDataUncached_();
  try {
    const serialized = JSON.stringify(data);
    if (serialized.length < 95000) cache.put(cacheKey, serialized, 60);
  } catch (err) {
    console.warn("No se pudo guardar la caché pública: " + err);
  }
  return data;
}

function getPublicDataUncached_() {
  return {
    categorias: readSheet_("CATEGORIAS", true).map(r => ({
      area: r.AREA, categoria: r.CATEGORIA, descripcion: r.DESCRIPCION, orden: r.ORDEN
    })),
    fixture: readSheet_("FIXTURE", true).map(r => ({
      fecha: r.FECHA, dia: r.DIA, area: r.AREA, categoria: r.CATEGORIA,
      local: r.LOCAL, visitante: r.VISITANTE, horario: r.HORARIO,
      cancha: r.CANCHA, estado: r.ESTADO, publicar: r.PUBLICAR
    })),
    resultados: readSheet_("RESULTADOS", true).map(r => ({
      fecha: r.FECHA, area: r.AREA, categoria: r.CATEGORIA,
      local: r.LOCAL, goles_local: r.GOLES_LOCAL, goles_visitante: r.GOLES_VISITANTE,
      visitante: r.VISITANTE, competencia: r.COMPETENCIA, publicar: r.PUBLICAR
    })),
    entrenamientos: readSheet_("ENTRENAMIENTOS", true).map(r => ({
      area: r.AREA, categoria: r.CATEGORIA, dias: r.DIAS, horarios: r.HORARIOS,
      lugar: r.LUGAR, responsable: r.RESPONSABLE, publicar: r.PUBLICAR
    })),
    noticias: readSheet_("NOTICIAS", true).map(r => ({
      fecha: r.FECHA, titulo: r.TITULO, bajada: r.BAJADA, texto: r.TEXTO,
      imagen_url: r.IMAGEN_URL, enlace: r.ENLACE
    })),
    galeria: readSheet_("GALERIA", true).map(r => ({
      fecha: r.FECHA, area: r.AREA, categoria: r.CATEGORIA, titulo: r.TITULO,
      drive_url: r.DRIVE_URL, whatsapp_fotografa: r.WHATSAPP_FOTOGRAFA
    }))
  };
}

function readSheet_(name, onlyPublished) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  const values = sh.getDataRange().getDisplayValues();
  const headers = values.shift().map(h => String(h).trim());
  return values.map(row => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = row[i]);
    return obj;
  }).filter(obj => {
    if (!onlyPublished) return true;
    const value = String(obj.PUBLICAR || "").trim().toLowerCase();
    return ["si", "sí", "true", "1", "publicar"].includes(value);
  });
}

/** Prueba manual desde el editor: muestra el JSON público en el registro. */
function testPortalData() {
  Logger.log(JSON.stringify(getPublicData_(), null, 2));
}
