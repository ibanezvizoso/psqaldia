// Recursos que añade la gente en /recursos: se publican al momento, sin revisión previa.
// Base de datos D1 enlazada como RECURSOS_DB (tablas en scripts/recursos-d1.sql).
// El mapa la llama en psqaldia.pages.dev porque el Worker de psqaldia.com no deja pasar rutas que no conoce.
const CATEGORIAS = ['Psiquiatría', 'Adicciones', 'Comunitaria', 'TEA/DI', 'Familias', 'Vulnerabilidad', 'Otros'];
const MAX_ORIGEN_DIA = 20, MAX_DIA = 150, AVISOS_PARA_OCULTAR = 2;
const ORIGEN_OK = /^https:\/\/(www\.)?psqaldia\.com$|^https:\/\/([a-z0-9-]+\.)?psqaldia\.pages\.dev$|^http:\/\/localhost(:\d+)?$/;

const limpio = (v, max) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const clave = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const ENLACE = /https?:|www\.|\.(com|net|org|ru|xyz|info|top|shop)\b|@/i;

function cabeceras(request) {
  const o = request.headers.get('Origin') || '';
  return { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Vary': 'Origin',
    ...(ORIGEN_OK.test(o) ? { 'Access-Control-Allow-Origin': o } : {}) };
}
const json = (request, datos, status = 200) => new Response(JSON.stringify(datos), { status, headers: cabeceras(request) });

export async function onRequestGet({ request, env }) {
  const { results } = await env.RECURSOS_DB.prepare(
    'SELECT id, nombre, area, direccion, telefono, web, lat, lon, categoria, descripcion FROM recursos WHERE oculto = 0 ORDER BY id LIMIT 2000').all();
  return json(request, { recursos: results });
}

async function huella(request, db) {
  const sal = await db.prepare("SELECT valor FROM ajustes WHERE clave = 'sal'").first('valor');
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + (request.headers.get('CF-Connecting-IP') || '')));
  return [...new Uint8Array(b)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
}

export async function onRequestPost({ request, env }) {
  const error = (texto, status = 400) => json(request, { ok: false, error: texto }, status);
  if (!ORIGEN_OK.test(request.headers.get('Origin') || '')) return error('Origen no permitido.', 403);
  const cuerpo = await request.text();
  if (cuerpo.length > 5000) return error('Demasiado texto.', 413);
  let d;
  try { d = JSON.parse(cuerpo); } catch { return error('Datos no válidos.'); }
  if (!d || typeof d !== 'object') return error('Datos no válidos.');
  if (d.trampa) return json(request, { ok: true, id: 0 }); // campo oculto relleno: es un robot

  const db = env.RECURSOS_DB, origen = await huella(request, db);

  // Aviso de error: cuando lo señalan dos personas distintas, el recurso deja de mostrarse
  if (d.tipo === 'aviso') {
    const id = Number(d.id);
    if (!Number.isInteger(id)) return error('Datos no válidos.');
    const hoy = await db.prepare("SELECT COUNT(*) n FROM avisos WHERE origen = ? AND creado > datetime('now', '-1 day')").bind(origen).first('n');
    if (hoy >= MAX_ORIGEN_DIA) return error('Demasiados avisos hoy. Prueba mañana.', 429);
    await db.batch([
      db.prepare('INSERT OR IGNORE INTO avisos (recurso, origen) SELECT id, ? FROM recursos WHERE id = ?').bind(origen, id),
      db.prepare('UPDATE recursos SET oculto = 1 WHERE id = ?1 AND (SELECT COUNT(*) FROM avisos WHERE recurso = ?1) >= ?2').bind(id, AVISOS_PARA_OCULTAR)]);
    return json(request, { ok: true });
  }

  const r = { nombre: limpio(d.nombre, 120), area: limpio(d.area, 60) || 'Sin área', direccion: limpio(d.direccion, 200), telefono: limpio(d.telefono, 20),
    web: limpio(d.web, 300), lat: Number(d.lat), lon: Number(d.lon), categoria: CATEGORIAS.includes(d.categoria) ? d.categoria : 'Otros', descripcion: limpio(d.descripcion, 300) };
  const k = clave(r.nombre);
  if (k.length < 3) return error('Falta el nombre.');
  // España, con Canarias, Ceuta y Melilla
  if (!(r.lat > 27 && r.lat < 44.5 && r.lon > -18.5 && r.lon < 4.6)) return error('Falta situarlo en el mapa, dentro de España.');
  if (r.telefono && !/^\+?\d{9,15}$/.test(r.telefono)) return error('El teléfono no parece correcto.');
  if (r.web) {
    let u; try { u = new URL(r.web); } catch { /* no es una dirección */ }
    if (!u || !/^https?:$/.test(u.protocol) || !u.hostname.includes('.') || u.username) return error('La web no parece correcta.');
    r.web = u.href;
  }
  if ([r.nombre, r.area, r.direccion, r.descripcion].some(t => ENLACE.test(t))) return error('Pon la web solo en su casilla, sin enlaces ni correos en el resto.');

  const limites = await db.prepare(`SELECT COUNT(*) total, COALESCE(SUM(origen = ?), 0) suyos FROM recursos WHERE creado > datetime('now', '-1 day')`).bind(origen).first();
  if (limites.suyos >= MAX_ORIGEN_DIA || limites.total >= MAX_DIA) return error('Se ha llegado al máximo de hoy. Prueba mañana.', 429);
  // Mismo nombre a menos de unos 500 m: ya está (o se retiró por los avisos)
  const fila = await db.prepare(`INSERT INTO recursos (nombre, clave, area, direccion, telefono, web, lat, lon, categoria, descripcion, origen)
    SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11
    WHERE NOT EXISTS (SELECT 1 FROM recursos WHERE clave = ?2 AND abs(lat - ?7) < 0.005 AND abs(lon - ?8) < 0.006) RETURNING id`)
    .bind(r.nombre, k, r.area, r.direccion, r.telefono, r.web, r.lat, r.lon, r.categoria, r.descripcion, origen).first();
  if (!fila) return error('Ese recurso ya se había añadido.', 409);
  return json(request, { ok: true, recurso: { id: fila.id, ...r } });
}
