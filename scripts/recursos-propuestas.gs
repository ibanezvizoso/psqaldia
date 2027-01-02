/**
 * Propuestas del mapa de recursos (psqaldia.com/recursos)
 *
 * Va en una hoja de Google nueva y PRIVADA, no en la de la web: las pestañas de la hoja de la web son públicas.
 * El formulario del mapa apunta aquí cada propuesta. Al marcar la casilla «Publicar», la fila pasa a la
 * pestaña «Recursos» de la hoja de la web y aparece en el mapa.
 *
 * Instalación: Extensiones > Apps Script, pegar este archivo, ejecutar «instalar» una vez y después
 * Implementar > Nueva implementación > Aplicación web (ejecutar como: yo; acceso: cualquier usuario).
 */
const HOJA_WEB = '18tWsnm5_hUN6oDA-DpzXMJMgIffcMkOJOyr8ugoLgEY';
const PESTANA_WEB = 'Recursos';
const PESTANA = 'Propuestas';
const CABECERA = ['Publicar', 'Nombre', 'Área', 'Direccion', 'Telefono', 'Web', 'Coordenadas', 'Categoria', 'Descripcion',
  'Tipo', 'Qué corregir', 'Ver en el mapa', 'Fecha', 'Estado'];
const COL_TIPO = 10, COL_ESTADO = 14;
const MAX_POR_HORA = 40;

function instalar() {
  const libro = SpreadsheetApp.getActive();
  const hoja = libro.getSheetByName(PESTANA) || libro.insertSheet(PESTANA, 0);
  hoja.getRange(1, 1, 1, CABECERA.length).setValues([CABECERA]).setFontWeight('bold');
  hoja.setFrozenRows(1);
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('alMarcar').forSpreadsheet(libro).onEdit().create();
  // Comprueba que llega a la hoja de la web, y de paso pide ese permiso
  if (!SpreadsheetApp.openById(HOJA_WEB).getSheetByName(PESTANA_WEB)) throw new Error('No encuentro la pestaña ' + PESTANA_WEB);
  PropertiesService.getScriptProperties().setProperty('libro', libro.getId());
  MailApp.getRemainingDailyQuota();
}

// El apóstrofo inicial hace que Sheets lo guarde como texto: ni fórmulas ni coordenadas reinterpretadas
const comoTexto = v => v === '' ? '' : "'" + v;
const limpio = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
const COORDS = /^-?\d{1,2}(\.\d+)?, ?-?\d{1,3}(\.\d+)?$/;

function doPost(e) {
  const responder = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return responder({ ok: false }); }
  if (!d || typeof d !== 'object') return responder({ ok: false });
  if (d.trampa) return responder({ ok: true }); // campo oculto relleno: es un robot

  const nombre = limpio(d.nombre, 120), correccion = d.tipo === 'corrección', comentario = limpio(d.comentario, 600);
  const direccion = limpio(d.direccion, 200), coords = COORDS.test(limpio(d.coords, 40)) ? limpio(d.coords, 40) : '';
  const web = /^https?:\/\//i.test(limpio(d.web, 300)) ? limpio(d.web, 300) : '';
  if (!nombre || (correccion ? !comentario : !direccion && !coords)) return responder({ ok: false });

  const candado = LockService.getScriptLock();
  if (!candado.tryLock(15000)) return responder({ ok: false });
  try {
    const cache = CacheService.getScriptCache(), clave = 'n' + Math.floor(Date.now() / 3600000);
    const van = Number(cache.get(clave) || 0);
    if (van >= MAX_POR_HORA) return responder({ ok: false });
    cache.put(clave, String(van + 1), 3600);

    const libro = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('libro'));
    const hoja = libro.getSheetByName(PESTANA), fila = hoja.getLastRow() + 1;
    const ver = coords ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(coords)
      : direccion ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(nombre + ', ' + direccion) : '';
    const datos = [nombre, limpio(d.area, 60), direccion, limpio(d.telefono, 20), web, coords, limpio(d.categoria, 40) || (correccion ? '' : 'Otros'),
      limpio(d.descripcion, 300), correccion ? 'corrección' : 'nuevo', comentario].map(comoTexto);
    hoja.getRange(fila, 2, 1, 13).setValues([datos.concat([ver, new Date(), coords || correccion ? '' : 'Faltan las coordenadas'])]);
    hoja.getRange(fila, 1).insertCheckboxes();
    SpreadsheetApp.flush();
    try {
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Mapa de recursos: ' + (correccion ? 'corrección de ' : '') + nombre,
        (correccion ? comentario : [direccion, limpio(d.descripcion, 300), ver].filter(String).join('\n')) + '\n\nRevisar: ' + libro.getUrl());
    } catch (err) { /* sin correo, la propuesta queda igualmente apuntada */ }
    return responder({ ok: true });
  } finally { candado.releaseLock(); }
}

function alMarcar(e) {
  const r = e.range, hoja = r.getSheet();
  if (hoja.getName() !== PESTANA || r.getColumn() !== 1 || r.getRow() < 2 || r.getNumRows() > 1 || r.getNumColumns() > 1 || r.getValue() !== true) return;
  const fila = r.getRow(), v = hoja.getRange(fila, 1, 1, CABECERA.length).getDisplayValues()[0].map(x => x.trim());
  const estado = hoja.getRange(fila, COL_ESTADO);
  if (/^(Publicado|Revisado)/.test(v[COL_ESTADO - 1])) return;
  if (v[COL_TIPO - 1] === 'corrección') { estado.setValue('Revisado (el cambio se hace a mano en «Recursos»)'); return; }
  const falta = !v[1] ? 'el nombre' : !v[2] ? 'el área' : !COORDS.test(v[6]) ? 'las coordenadas (p. ej. 42.230278, -8.716667)' : '';
  if (falta) { r.setValue(false); estado.setValue('Falta ' + falta); return; }

  const candado = LockService.getScriptLock();
  candado.waitLock(15000);
  try {
    const destino = SpreadsheetApp.openById(HOJA_WEB).getSheetByName(PESTANA_WEB);
    const nombres = destino.getRange(1, 1, destino.getMaxRows(), 1).getDisplayValues().map(x => x[0].trim());
    if (nombres.some(n => n.toLowerCase() === v[1].toLowerCase())) { r.setValue(false); estado.setValue('Ya hay un recurso con ese nombre'); return; }
    let ultima = nombres.length;
    while (ultima > 0 && !nombres[ultima - 1]) ultima--;
    if (ultima === nombres.length) destino.insertRowAfter(ultima);
    destino.getRange(ultima + 1, 1, 1, 8).setValues([v.slice(1, 9).map(comoTexto)]);
    estado.setValue('Publicado');
  } finally { candado.releaseLock(); }
}
