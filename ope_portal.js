/**
 * ope_portal.js — Portal OPE SERGAS: un único motor para todas las especialidades.
 *
 * AÑADIR UN EXAMEN NUEVO
 *   1. Crear en la hoja una pestaña con las columnas: Pregunta | Opción A | Opción B | Opción C | Opción D |
 *      Respuesta correcta (A/B/C/D o NULA) | Explicación (puede ir vacía).
 *   2. Añadir una línea { año: 'AA', hoja: 'Nombre_de_la_pestaña' } en la especialidad que toque de
 *      OPE_ESPECIALIDADES (o una especialidad nueva con el mismo formato).
 *   3. Ejecutar `node scripts/generar-paginas-ope.js`: regenera las páginas /opesergas/<especialidad>
 *      (las que indexa Google) y la lista de /opesergas. Sin este paso el examen funciona en el simulador
 *      pero no tiene página propia.
 *
 * Cada examen a medias se guarda en el navegador por separado («guardado:año»). Los guardados con el formato
 * anterior (uno por especialidad) se convierten solos.
 * La ventana del examen necesita /css/ope.css: desde la portada, abrirPortalExamenes() lleva a /opesergas.
 */

/* ============================================================
 * 1. Utilidades comunes
 * ============================================================ */
window.OPE = {
    // La hoja marca las anuladas con «NULA»: no puntúan ni como acierto ni como fallo.
    anulada(p) { return !/^[ABCD]$/.test(String(p && p.correcta || '').trim()); },
    etiqueta(p) { return this.anulada(p) ? 'PREGUNTA ANULADA (no puntúa)' : 'CORRECTA: ' + p.correcta; },
    // Algunos textos traen notación LaTeX ($PaCO_2$, $\geq 60$…) que la web no interpreta.
    limpiar(s) {
        s = (s == null ? '' : String(s)).trim();
        if (s.indexOf('$') < 0) return s;
        return s.replace(/\$([^$]{1,60})\$/g, (_, m) => m
            .replace(/\\text\{([^}]*)\}/g, '$1')
            .replace(/\\(?:geq|ge)(?![a-z])/g, '≥')
            .replace(/\\(?:leq|le)(?![a-z])/g, '≤')
            .replace(/\\times(?![a-z])/g, '×')
            .replace(/\\alpha(?![a-z])/g, 'α')
            .replace(/\\beta(?![a-z])/g, 'β')
            .replace(/_\{([^}]*)\}|_(\w)/g, (_, a, b) => '<sub>' + (a || b) + '</sub>')
            .replace(/\^\{([^}]*)\}|\^(\S)/g, (_, a, b) => '<sup>' + (a || b) + '</sup>')
            .replace(/\s+/g, ' ').trim());
    },
    // Algunas pestañas traen la letra dentro del texto («A) …»): se quita, porque la página la escribe siempre
    sinLetra(opciones) {
        const re = /^([A-D])[).]\s*/;
        const todas = opciones.every((o, i) => !o || (re.exec(o) || [])[1] === 'ABCD'[i]);
        return todas ? opciones.map(o => o.replace(re, '')) : opciones;
    }
};

/* ============================================================
 * 2. Especialidades y exámenes (lo único que hay que tocar para añadir exámenes)
 *    - año: lo que se muestra («20» → «Convocatoria 2020»)
 *    - hoja: nombre exacto de la pestaña
 *    - guardado: clave del examen a medias en el navegador (no cambiarla)
 *    - snack: nº de preguntas aleatorias del modo Snack (de todas sus convocatorias)
 *    - color: se usa de fondo con texto blanco (contraste mínimo 4,5:1)
 *    - filtroAño (solo Parte Común): todas las convocatorias están en una pestaña y se filtran por la columna H
 * ============================================================ */
const OPE_ESPECIALIDADES = [
    { id: 'anest', nombre: 'Anestesia', titulo: 'OPE Anestesia', icono: 'fa-syringe', color: '#0f766e', guardado: 'psq_save_anest', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_Anest22' }, { año: '20', hoja: 'Ope_Anest20' }] },
    { id: 'dig', nombre: 'Aparato Digestivo', titulo: 'OPE Aparato Digestivo', icono: 'fa-bacteria', color: '#b45309', guardado: 'psq_save_dig', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_Dig22' }, { año: '20', hoja: 'Ope_Dig20' }] },
    { id: 'car', nombre: 'Cardiología', titulo: 'OPE Cardiología', icono: 'fa-heart-pulse', color: '#b91c1c', guardado: 'psq_save_car', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_Car22' }, { año: '20', hoja: 'Ope_Car20' }] },
    { id: 'cirgen', nombre: 'Cirugía General', titulo: 'OPE Cirugía General y del Aparato Digestivo', icono: 'fa-scissors', color: '#475569', guardado: 'psq_save_cirgen', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_CirGen22' }, { año: '20', hoja: 'Ope_CirGen20' }] },
    { id: 'endo', nombre: 'Endocrinología', titulo: 'OPE Endocrinología y Nutrición', icono: 'fa-vial', color: '#8a6100', guardado: 'psq_save_endo', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_Endo22' }, { año: '20', hoja: 'Ope_Endo20' }] },
    { id: 'geri', nombre: 'Geriatría', titulo: 'OPE Geriatría', icono: 'fa-person-cane', color: '#a16207', guardado: 'psq_save_geri', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_Geri22' }] },
    { id: 'gine', nombre: 'Ginecología', titulo: 'OPE Ginecología', icono: 'fa-female', color: '#db2777', guardado: 'psq_save_gine', snack: 10,
      examenes: [{ año: '20', hoja: 'Ope_Gine20' }] },
    { id: 'hemato', nombre: 'Hematología', titulo: 'OPE Hematología y Hemoterapia', icono: 'fa-droplet', color: '#991b1b', guardado: 'psq_save_hemato', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_Hemato22' }, { año: '20', hoja: 'Ope_Hemato20' }] },
    { id: 'mf', nombre: 'Medicina de Familia', titulo: 'OPE Médico/a de Familia', icono: 'fa-user-doctor', color: '#047857', guardado: 'psq_save_mf', snack: 10,
      examenes: [{ año: '2021-2023', hoja: 'Ope_MF24' }, { año: '2019', hoja: 'Ope_MF19' }] },
    { id: 'miv', nombre: 'Medicina Intensiva', titulo: 'OPE Medicina Intensiva', icono: 'fa-bed-pulse', color: '#be123c', guardado: 'psq_save_miv', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_MIV22' }, { año: '20', hoja: 'Ope_MIV20' }] },
    { id: 'min', nombre: 'Medicina Interna', titulo: 'OPE Med. Interna', icono: 'fa-stethoscope', color: '#7c3aed', guardado: 'psq_save_min', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_Min22' }, { año: '20', hoja: 'Ope_Min20' }] },
    { id: 'neumo', nombre: 'Neumología', titulo: 'OPE Neumología', icono: 'fa-lungs', color: '#0e7490', guardado: 'psq_save_neumo', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_Neumo22' }, { año: '20', hoja: 'Ope_Neumo20' }] },
    { id: 'nfc', nombre: 'Neurofisiología Clínica', titulo: 'OPE Neurofisiología Clínica', icono: 'fa-chart-line', color: '#1d4ed8', guardado: 'psq_save_nfc', snack: 10,
      examenes: [{ año: '20', hoja: 'Ope_NFC20' }] },
    { id: 'neuro', nombre: 'Neurología', titulo: 'OPE Neurología', icono: 'fa-wave-square', color: '#6d28d9', guardado: 'psq_save_neuro', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_Neuro22' }, { año: '20', hoja: 'Ope_Neuro20' }] },
    { id: 'ped', nombre: 'Pediatría', titulo: 'OPE Pediatría', icono: 'fa-baby', color: '#dc2626', guardado: 'psq_save_ped', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_Ped22' }, { año: '20', hoja: 'Ope_Ped20' }] },
    { id: 'psicli', nombre: 'Psicología Clínica', titulo: 'OPE Psicología Clínica', icono: 'fa-comments', color: '#115e59', guardado: 'psq_save_psicli', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_PsiCli22' }, { año: '20', hoja: 'Ope_PsiCli20' }] },
    { id: 'psq', nombre: 'Psiquiatría', titulo: 'OPE Psiquiatría', icono: 'fa-brain', color: '#4338ca', guardado: 'psq_save_ope', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_PSQ22' }, { año: '20', hoja: 'Ope_PSQ20' }] },
    { id: 'reuma', nombre: 'Reumatología', titulo: 'OPE Reumatología', icono: 'fa-hand-dots', color: '#9333ea', guardado: 'psq_save_reuma', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_Reuma22' }, { año: '20', hoja: 'Ope_Reuma20' }] },
    { id: 'cot', nombre: 'Traumatología', titulo: 'OPE Traumatología', icono: 'fa-bone', color: '#0369a1', guardado: 'psq_save_cot', snack: 10,
      examenes: [{ año: '20', hoja: 'Ope_Cot20' }] },
    { id: 'urg', nombre: 'Urgencias Hospitalarias', titulo: 'OPE Urgencias Hospitalarias', icono: 'fa-ambulance', color: '#b81c1c', guardado: 'psq_save_urg', snack: 10,
      examenes: [{ año: '20', hoja: 'Ope_Urg20' }] },
    { id: 'uro', nombre: 'Urología', titulo: 'OPE Urología', icono: 'fa-microscope', color: '#075985', guardado: 'psq_save_uro', snack: 10,
      examenes: [{ año: '22', hoja: 'Ope_Uro22' }, { año: '20', hoja: 'Ope_Uro20' }] },
    { id: 'comun', nombre: 'Parte Común', titulo: 'OPE Común', icono: 'fa-gavel', color: '#b45309', guardado: 'psq_save_comun', snack: 5,
      examenes: [{ año: '2022', hoja: 'Ope_Comun', filtroAño: '2022' }, { año: '2020', hoja: 'Ope_Comun', filtroAño: '2020' }] },
];
// Orden en el portal y en las páginas: Parte Común primero y el resto por orden alfabético (las nuevas se colocan solas)
OPE_ESPECIALIDADES.sort((a, b) => (b.id === 'comun') - (a.id === 'comun') || a.nombre.localeCompare(b.nombre, 'es'));
window.OPE_ESPECIALIDADES = OPE_ESPECIALIDADES;

// Puntuación y tiempo de cada ejercicio. Anexo III de la convocatoria de FEA de 2025 (DOG 128, 7/7/2025): cada error resta
// un cuarto; las preguntas de reserva sustituyen a las anuladas; el valor sale de dividir la puntuación máxima entre las válidas.
const OPE_BASES = 'https://www.xunta.gal/dog/Publicados/2025/20250707/AnuncioG0003-030725-0001_es.html';
const OPE_EJERCICIO = { ordinarias: 100, puntos: 50, minimo: 25, minutos: 150 };
const OPE_EJERCICIO_COMUN = { ordinarias: 10, puntos: 5, minimo: 0, minutos: 15 };

/* ============================================================
 * 3. Estado y persistencia
 * ============================================================ */
const opeEstado = { esp: null, año: '', preguntas: [], respuestas: {}, corregidas: {}, segundos: 0, corregido: false };
let opeVentana = null, opeCarga = 0, opeReloj = null, opeUltimo = 0;

const opeEsp = id => OPE_ESPECIALIDADES.find(e => e.id === id);
const opeAñoLargo = a => (/^\d{2}$/.test(a) ? '20' + a : a);
const opeSlug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const opeEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const opeNum = n => (Math.round(n * 100) / 100).toLocaleString('es-ES', { maximumFractionDigits: 2 }).replace('-', '−');
const opePlural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const opeEsConvocatoria = (e, año) => e.examenes.some(x => x.año === año);
function opeHora(s) {
    s = Math.max(0, Math.floor(s));
    return [Math.floor(s / 3600), Math.floor(s % 3600 / 60), s % 60].map(x => String(x).padStart(2, '0')).join(':');
}
// «22» → «Examen 2022», «snack» → «Snack», «22 (Fallos)» → «Fallos de 2022»
function opeModo(año) {
    const fallos = / \(Fallos\)$/.test(año), base = año.replace(/ \(Fallos\)$/, '');
    if (base === 'snack') return fallos ? 'Fallos del Snack' : 'Snack';
    return (fallos ? 'Fallos de ' : 'Examen ') + opeAñoLargo(base);
}

const opeClave = (e, año) => `${e.guardado}:${año}`;
function opeJSON(clave) { try { return JSON.parse(localStorage.getItem(clave) || 'null'); } catch (err) { return null; } }
function opeEscribir(e, año, d) { try { localStorage.setItem(opeClave(e, año), JSON.stringify(d)); return true; } catch (err) { return false; } }
function opeBorrar(e, año) { try { localStorage.removeItem(opeClave(e, año)); } catch (err) { /* bloqueado */ } }
// Formato anterior: un solo examen por especialidad, con las preguntas dentro
function opeMigrar(e) {
    const d = opeJSON(e.guardado);
    if (!d || !Array.isArray(d.preguntas)) return;
    const año = String(d.año), respuestas = d.respuestas || {};
    if (Object.keys(respuestas).length && !opeJSON(opeClave(e, año))) {
        const nuevo = { respuestas, corregidas: {}, segundos: 0, total: d.preguntas.length };
        if (!opeEsConvocatoria(e, año)) nuevo.preguntas = d.preguntas;
        if (!opeEscribir(e, año, nuevo)) return;
    }
    try { localStorage.removeItem(e.guardado); } catch (err) { /* bloqueado */ }
}
function opeLeer(e, año) {
    opeMigrar(e);
    const d = opeJSON(opeClave(e, año));
    if (!d || !d.respuestas || !Object.keys(d.respuestas).length) return null;
    return opeEsConvocatoria(e, año) || (Array.isArray(d.preguntas) && d.preguntas.length) ? d : null;
}
function opeGuardar() {
    const { esp, año, preguntas, respuestas, corregidas, segundos, corregido } = opeEstado;
    if (!esp || corregido || !Object.keys(respuestas).length) return;
    const d = { respuestas, corregidas, segundos: Math.round(segundos), total: preguntas.length };
    // Las convocatorias se vuelven a leer de la hoja; el Snack y los repasos no se pueden reconstruir
    if (!opeEsConvocatoria(esp, año)) d.preguntas = preguntas;
    opeEscribir(esp, año, d);
}
// Exámenes a medias, de una especialidad o de todas
function opePendientes(id) {
    const lista = [];
    OPE_ESPECIALIDADES.filter(e => !id || e.id === id).forEach(e => {
        opeMigrar(e);
        const pre = e.guardado + ':', claves = [];
        try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(pre)) claves.push(k.slice(pre.length)); } } catch (err) { /* bloqueado */ }
        claves.sort().reverse().forEach(año => {
            const d = opeLeer(e, año);
            if (d) lista.push({ id: e.id, nombre: e.nombre, color: e.color, slug: opeSlug(e.nombre), año, modo: opeModo(año),
                hechas: Object.keys(d.respuestas).length, total: d.total || 0, segundos: d.segundos || 0 });
        });
    });
    return lista;
}

/* ============================================================
 * 4. Ventana del examen
 * ============================================================ */
function opeCrearVentana() {
    if (opeVentana) return opeVentana;
    const v = document.createElement('dialog');
    v.className = 'ope-ventana';
    v.setAttribute('aria-labelledby', 'ope-titulo');
    document.body.appendChild(v);
    v.addEventListener('cancel', ev => { if (ev.target === v) { ev.preventDefault(); opeCerrar(); } });
    v.addEventListener('close', ev => { if (ev.target === v) opeAlCerrar(); });
    window.addEventListener('popstate', () => { if (v.open && !(history.state && history.state.ope)) v.close(); });
    document.addEventListener('visibilitychange', () => { opeUltimo = Date.now(); if (document.hidden && v.open) opeGuardar(); });
    window.addEventListener('pagehide', () => { if (v.open) opeGuardar(); });
    return (opeVentana = v);
}
function opeAbrirVentana(e) {
    const v = opeCrearVentana();
    v.style.setProperty('--esp', e.color);
    if (!v.open) {
        v.showModal();
        document.documentElement.classList.add('ope-abierta');
        // El botón atrás del móvil cierra el examen en lugar de salir de la página
        if (!(history.state && history.state.ope)) history.pushState({ ope: true }, '');
    }
    return v;
}
function opeCerrar() {
    if (!opeVentana || !opeVentana.open) return;
    opeVentana.close();
    if (history.state && history.state.ope) history.back();
}
function opeAlCerrar() {
    opeCarga++;  // descarta una carga en curso
    opePararReloj();
    opeGuardar();
    opeEstado.esp = null;
    document.querySelectorAll('.ope-dialogo').forEach(d => d.close());
    opeVentana.innerHTML = '';
    document.documentElement.classList.remove('ope-abierta');
    document.dispatchEvent(new CustomEvent('ope:cerrado'));
}
// Pregunta con botones [{ valor, texto, clase }]. Devuelve el valor elegido, o null si se cancela
function opePreguntar(titulo, texto, botones) {
    return new Promise(ok => {
        const d = document.createElement('dialog');
        d.className = 'ope-dialogo';
        d.setAttribute('aria-labelledby', 'ope-dialogo-t');
        d.style.setProperty('--esp', opeVentana.style.getPropertyValue('--esp'));
        d.innerHTML = `<h3 id="ope-dialogo-t">${opeEsc(titulo)}</h3><p>${opeEsc(texto)}</p>
            <div class="ope-dialogo-botones">${botones.map((b, i) => `<button type="button" data-i="${i}" class="ope-boton ${b.clase || ''}">${opeEsc(b.texto)}</button>`).join('')}</div>`;
        let valor = null;
        d.addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { valor = botones[b.dataset.i].valor; d.close(); } });
        d.addEventListener('close', () => { d.remove(); ok(valor); });
        document.body.appendChild(d);
        d.showModal();
    });
}
const opeX = '<button type="button" class="ope-x" onclick="opeCerrar()" aria-label="Cerrar"><i class="fas fa-xmark" aria-hidden="true"></i></button>';

/* --- Tiempo: solo corre con el examen a la vista y se guarda con él --- */
const OPE_CUENTA_ATRAS = 'psq_ope_cuenta_atras';
const opeBases = () => (!opeEstado.esp || !opeEsConvocatoria(opeEstado.esp, opeEstado.año) ? null : (opeEstado.esp.id === 'comun' ? OPE_EJERCICIO_COMUN : OPE_EJERCICIO));
const opeEsCuentaAtras = () => { try { return !!opeBases() && localStorage.getItem(OPE_CUENTA_ATRAS) === '1'; } catch (err) { return false; } };
function opePintarReloj() {
    const b = document.getElementById('ope-reloj'); if (!b) return;
    const bases = opeBases(), atras = opeEsCuentaAtras(), resto = atras ? bases.minutos * 60 - opeEstado.segundos : 0;
    b.querySelector('b').textContent = atras ? (resto < 0 ? '+' + opeHora(-resto) : opeHora(Math.ceil(resto))) : opeHora(opeEstado.segundos);
    b.querySelector('small').textContent = atras ? (resto < 0 ? 'fuera de tiempo' : `quedan, de ${bases.minutos} min`) : 'tiempo';
    b.classList.toggle('fuera', resto < 0);
}
function opeCambiarReloj() {
    try { localStorage.setItem(OPE_CUENTA_ATRAS, opeEsCuentaAtras() ? '0' : '1'); } catch (err) { /* bloqueado */ }
    opePintarReloj();
}
function opePararReloj() { clearInterval(opeReloj); opeReloj = null; }
function opeArrancarReloj() {
    opePararReloj();
    opeUltimo = Date.now();
    let vueltas = 0;
    opeReloj = setInterval(() => {
        const ahora = Date.now();
        if (!document.hidden) { opeEstado.segundos += Math.min((ahora - opeUltimo) / 1000, 5); opePintarReloj(); }
        opeUltimo = ahora;
        if (++vueltas % 15 === 0) opeGuardar();
    }, 1000);
}

/* ============================================================
 * 5. Carga de un examen
 * ============================================================ */
// Entrada desde la portada (columna G de «Hoja 1»)
function abrirPortalExamenes() { location.href = '/opesergas#especialidades'; }

function opeFila(row) {
    return {
        pregunta: OPE.limpiar(row[0]),
        opciones: [row[1], row[2], row[3], row[4]].map(x => OPE.limpiar(x)),
        correcta: String(row[5] || '').trim().toUpperCase(),
        explicacion: OPE.limpiar(row[6])
    };
}
async function opeLeerHoja(hoja) {
    let r;
    try { r = await fetch(`/?sheet=${encodeURIComponent(hoja)}`); }
    catch (err) { throw new Error('No hay conexión. Inténtalo de nuevo.'); }
    const data = await r.json().catch(() => null);
    if (!r.ok || !data || data.error || !Array.isArray(data.values)) throw new Error('No se han podido leer las preguntas. Inténtalo de nuevo en un momento.');
    return data.values;
}
// Filas con pregunta de una convocatoria (la Parte Común se filtra por la columna H)
function opeFiltrar(filas, filtro) {
    const rows = filas.filter(r => r && String(r[0] || '').trim() !== '' && !/^pregunta$/i.test(String(r[0]).trim()));
    return filtro ? rows.filter(r => String(r[7] || '').trim().replace(/\.0+$/, '') === filtro) : rows;
}
async function opeCargarPreguntas(e, año) {
    const lista = año === 'snack' ? e.examenes : e.examenes.filter(x => x.año === año);
    const datos = {};
    await Promise.all([...new Set(lista.map(x => x.hoja))].map(async h => { datos[h] = await opeLeerHoja(h); }));
    let preguntas = [].concat(...lista.map(x => opeFiltrar(datos[x.hoja], x.filtroAño))).map(opeFila);
    if (año === 'snack') {
        // Fisher-Yates: mezcla uniforme
        for (let i = preguntas.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [preguntas[i], preguntas[j]] = [preguntas[j], preguntas[i]]; }
        preguntas = preguntas.slice(0, e.snack);
    }
    return preguntas;
}

// continuar: true = seguir el guardado, false = empezar de cero, sin indicar = preguntar si hay uno a medias
async function opeIniciar(id, año, continuar) {
    const e = opeEsp(id); if (!e) return;
    const guardado = opeLeer(e, año), v = opeAbrirVentana(e);
    opePararReloj();
    v.innerHTML = `<div class="ope-aviso">${opeX}<i class="fas fa-circle-notch fa-spin fa-2x" aria-hidden="true"></i><p id="ope-titulo" role="status">Preparando examen…</p></div>`;
    const carga = ++opeCarga;
    if (guardado && continuar === undefined) {
        const r = await opePreguntar('Tienes este examen a medias',
            `${opeModo(año)}: ${Object.keys(guardado.respuestas).length} de ${guardado.total} contestadas en ${opeHora(guardado.segundos || 0)}.`,
            [{ valor: true, texto: 'Continuar', clase: 'principal' }, { valor: false, texto: 'Empezar de cero' }]);
        if (carga !== opeCarga) return;
        if (r === null) { opeCerrar(); return; }
        continuar = r;
    }
    const previo = continuar ? guardado : null;
    try {
        const preguntas = previo && previo.preguntas ? previo.preguntas : await opeCargarPreguntas(e, año);
        if (carga !== opeCarga) return;  // se cerró la ventana o se abrió otro examen
        if (!preguntas.length) throw new Error('No se encontraron preguntas para esta convocatoria.');
        if (!previo) opeBorrar(e, año);
        opeEmpezar(e, año, preguntas, previo);
    } catch (err) {
        if (carga !== opeCarga) return;
        v.innerHTML = `<div class="ope-aviso">${opeX}<i class="fas fa-exclamation-triangle fa-2x" aria-hidden="true"></i>
            <p id="ope-titulo"><b>No se ha podido abrir el examen</b></p><p role="alert">${opeEsc(err.message)}</p>
            <button type="button" class="ope-boton principal">Reintentar</button></div>`;
        v.querySelector('.ope-boton').onclick = () => opeIniciar(id, año, !!continuar);
    }
}
function opeEmpezar(e, año, preguntas, previo) {
    Object.assign(opeEstado, { esp: e, año, preguntas, respuestas: (previo && previo.respuestas) || {}, corregidas: (previo && previo.corregidas) || {},
        segundos: (previo && previo.segundos) || 0, corregido: false });
    opeRenderizar();
    opeArrancarReloj();
    // Al continuar, ir a la primera sin contestar
    const i = previo ? preguntas.findIndex((p, k) => !opeEstado.respuestas[k]) : 0;
    if (i > 0) opeIr(i); else document.getElementById('ope-titulo').focus();
}

/* ============================================================
 * 6. Examen: preguntas, índice y corrección
 * ============================================================ */
// Preguntas de reserva: las que siguen a las ordinarias en una convocatoria completa
const opeReserva = i => { const b = opeBases(); return b && i >= b.ordinarias ? i - b.ordinarias + 1 : 0; };
const opeEtiquetaNum = i => (opeReserva(i) ? 'R' + opeReserva(i) : String(i + 1));
// El resultado de una pregunta se ve al corregir, salvo el de las que siguen en blanco
function opeResultado(i) {
    const p = opeEstado.preguntas[i], r = opeEstado.respuestas[i];
    if (!opeEstado.corregido && !opeEstado.corregidas[i]) return r ? 'contestada' : '';
    if (OPE.anulada(p)) return 'anulada';
    return !r ? 'blanco' : (r === p.correcta ? 'acierto' : 'error');
}
const OPE_TEXTOS = { '': 'sin contestar', contestada: 'contestada', anulada: 'anulada', blanco: 'en blanco', acierto: 'acierto', error: 'error' };

function opeBloque(p, i) {
    const res = opeResultado(i), r = opeEstado.respuestas[i], visto = ['acierto', 'error', 'anulada'].includes(res), cerrada = visto || res === 'blanco';
    const reserva = opeReserva(i), convocatoria = !!opeBases();
    const meta = [reserva ? `Reserva ${reserva}` : (convocatoria ? '' : `${i + 1} de ${opeEstado.preguntas.length}`),
        cerrada ? `<span class="ope-sello">${{ acierto: 'Acierto', error: 'Error', anulada: 'Anulada', blanco: 'En blanco' }[res]}</span>` : ''].filter(Boolean).join(' ');
    const textos = OPE.sinLetra(p.opciones);
    const opciones = ['A', 'B', 'C', 'D'].map((letra, k) => {
        if (!textos[k]) return '';
        const ok = visto && !OPE.anulada(p) && letra === p.correcta, mia = cerrada && letra === r;
        const marca = ok ? (mia ? 'Tu respuesta, correcta' : 'Correcta') : (mia ? 'Tu respuesta' : '');
        return `<label class="ope-op${ok ? ' ok' : ''}${mia && !ok ? (res === 'anulada' ? ' mia' : ' mal') : ''}">
            <input type="radio" name="preg-${i}" value="${letra}"${r === letra ? ' checked' : ''}${cerrada ? ' disabled' : ''} onchange="opeResponder(${i}, '${letra}')">
            <b>${letra})</b><span>${textos[k]}${marca ? `<small>${marca}</small>` : ''}</span></label>`;
    }).join('');
    return `<section class="ope-bloque ${res}" id="bloque-${i}">
        ${meta ? `<p class="ope-meta">${meta}</p>` : ''}
        <p class="ope-enunciado" id="enunciado-${i}" tabindex="-1">${p.pregunta}</p>
        <div class="ope-opciones" role="radiogroup" aria-labelledby="enunciado-${i}">${opciones}</div>
        <button type="button" class="ope-ver" onclick="opeVerExplicacion(${i})" aria-expanded="${visto}" aria-controls="feedback-${i}"><i class="fas fa-lightbulb" aria-hidden="true"></i> <span>${visto ? 'Ocultar' : 'Ver'} explicación</span></button>
        <div class="ope-explicacion" id="feedback-${i}"${visto ? '' : ' hidden'}>
            <strong>${OPE.etiqueta(p)}</strong>
            <div>${p.explicacion || '<i>Sin explicación por ahora.</i>'}</div>
        </div>
    </section>`;
}

function opeRenderizar() {
    const { esp: e, año, preguntas } = opeEstado, bases = opeBases(), n = preguntas.length;
    const reservas = bases ? Math.max(0, n - bases.ordinarias) : 0;
    opeVentana.innerHTML = `
        <div class="ope-barra">
            <button type="button" id="ope-reloj" ${bases ? 'onclick="opeCambiarReloj()" title="Cambiar entre tiempo empleado y cuenta atrás"' : 'disabled'}>
                <i class="fas fa-clock" aria-hidden="true"></i><span><b></b><small></small></span></button>
            <button type="button" id="ope-contador" onclick="opeIndice()" aria-expanded="false" aria-controls="ope-indice-preg">
                <i class="fas fa-list" aria-hidden="true"></i><span><b></b><small>contestadas</small></span></button>
            ${opeX}
        </div>
        <div class="ope-progreso" aria-hidden="true"><i></i></div>
        <nav id="ope-indice-preg" aria-label="Ir a una pregunta" hidden></nav>
        <div class="ope-cuerpo">
            <h2 id="ope-titulo" tabindex="-1">${opeEsc(opeEsConvocatoria(e, año) ? `${e.titulo} ${opeAñoLargo(año)}` : `${opeModo(año)} · ${e.nombre}`)}</h2>
            <p class="ope-sub">${reservas ? `${n - reservas} preguntas y ${reservas} de reserva` : opePlural(n, 'pregunta', 'preguntas')}. Cada error resta un cuarto de acierto.</p>
            <div id="ope-resultado"></div>
            <div id="contenedor-preguntas">${preguntas.map(opeBloque).join('')}</div>
        </div>
        <div class="ope-pie"></div>`;
    opeVentana.querySelector('#ope-indice-preg').addEventListener('click', ev => {
        const b = ev.target.closest('button'); if (b) { opeIndice(false); opeIr(+b.dataset.i); }
    });
    opePintarReloj(); opePintarProgreso(); opePintarPie();
}
function opePintarProgreso() {
    const n = opeEstado.preguntas.length, h = Object.keys(opeEstado.respuestas).length;
    opeVentana.querySelector('#ope-contador b').textContent = `${h} de ${n}`;
    opeVentana.querySelector('.ope-progreso i').style.width = `${100 * h / n}%`;
}
function opePintarPie() {
    const pie = opeVentana.querySelector('.ope-pie'), { corregido, preguntas } = opeEstado;
    if (!corregido) { pie.innerHTML = '<button type="button" class="ope-boton principal" onclick="opeFinalizar()">Finalizar y corregir</button>'; return; }
    const errores = preguntas.filter((p, i) => opeResultado(i) === 'error').length, blancos = preguntas.filter((p, i) => opeResultado(i) === 'blanco').length;
    pie.innerHTML = (errores ? `<button type="button" class="ope-boton principal" onclick="opeRepasarFallos()">Repasar ${opePlural(errores, 'fallo', 'fallos')}</button>` : '')
        + (blancos ? '<button type="button" class="ope-boton" onclick="opeSeguir()">Seguir con las que faltan</button>' : '')
        + (!errores || !blancos ? '<button type="button" class="ope-boton" onclick="opeCerrar()">Salir</button>' : '');
}
function opeIndice(abrir) {
    const nav = document.getElementById('ope-indice-preg'), b = document.getElementById('ope-contador');
    if (abrir === undefined) abrir = nav.hidden;
    if (abrir) nav.innerHTML = opeEstado.preguntas.map((p, i) => { const r = opeResultado(i);
        return `<button type="button" data-i="${i}" class="${r}" aria-label="${opeReserva(i) ? 'Reserva ' + opeReserva(i) : 'Pregunta ' + (i + 1)}, ${OPE_TEXTOS[r]}">${opeEtiquetaNum(i)}</button>`; }).join('');
    nav.hidden = !abrir;
    b.setAttribute('aria-expanded', String(abrir));
}
function opeIr(i) {
    document.getElementById(`enunciado-${i}`).focus({ preventScroll: true });
    document.getElementById(`bloque-${i}`).scrollIntoView({ block: 'start' });
}
function opeResponder(i, letra) {
    if (opeEstado.corregido || opeEstado.corregidas[i]) return;
    opeEstado.respuestas[i] = letra;
    document.getElementById(`bloque-${i}`).classList.add('contestada');
    opePintarProgreso();
    opeGuardar();
}
function opeVerExplicacion(i) {
    const fb = document.getElementById(`feedback-${i}`), b = fb.previousElementSibling;
    fb.hidden = !fb.hidden;
    b.setAttribute('aria-expanded', String(!fb.hidden));
    b.querySelector('span').textContent = (fb.hidden ? 'Ver' : 'Ocultar') + ' explicación';
}

// Puntuación con las reglas del SERGAS (OPE_EJERCICIO)
function opePuntuar(preguntas, respuestas, bases) {
    const validas = (a, b) => preguntas.map((p, i) => i).slice(a, b).filter(i => !OPE.anulada(preguntas[i]));
    const corte = bases ? bases.ordinarias : preguntas.length;
    let cuentan = validas(0, corte);
    const anuladas = Math.min(corte, preguntas.length) - cuentan.length;
    const reservas = validas(corte).slice(0, anuladas);
    cuentan = cuentan.concat(reservas);
    const aciertos = cuentan.filter(i => respuestas[i] === preguntas[i].correcta).length;
    const blancos = cuentan.filter(i => !respuestas[i]).length, errores = cuentan.length - aciertos - blancos;
    const neto = aciertos - errores / 4;
    return { aciertos, errores, blancos, anuladas, total: cuentan.length, neto, reservas: reservas.map(i => i - corte + 1),
        nota: bases && cuentan.length ? neto * bases.puntos / cuentan.length : null };
}

async function opeFinalizar() {
    const n = opeEstado.preguntas.length, h = Object.keys(opeEstado.respuestas).length;
    const nuevas = Object.keys(opeEstado.respuestas).some(i => !opeEstado.corregidas[i]);
    const r = await opePreguntar(h < n ? `Has contestado ${h} de ${n}` : '¿Corregir el examen?',
        !h ? 'Contesta al menos una pregunta para corregir.' : (!nuevas ? 'No has contestado ninguna pregunta nueva desde la última corrección.'
            : (h < n ? 'Las preguntas en blanco no restan. Después de corregir podrás seguir con ellas.' : 'Has contestado todas. Ya no podrás cambiar las respuestas.')),
        h ? [{ valor: true, texto: 'Corregir', clase: 'principal' }, { valor: null, texto: 'Seguir contestando' }] : [{ valor: null, texto: 'Seguir contestando', clase: 'principal' }]);
    if (r && opeEstado.esp) opeCorregir();
}
function opeCorregir() {
    const { esp: e, año, preguntas, respuestas } = opeEstado, bases = opeBases();
    opePararReloj();
    opeEstado.corregido = true;
    opeBorrar(e, año);  // ya está corregido: no se ofrece continuarlo (salvo que siga con las que dejó en blanco)
    opeRenderizar();
    const p = opePuntuar(preguntas, respuestas, bases), dato = (n, t, c) => `<div class="${c}"><b>${n}</b><span>${t}</span></div>`;
    const notas = [];
    if (p.anuladas) {
        const r = p.reservas, sust = !r.length ? '' : (r.length === 1 ? ` Entra la reserva ${r[0]}.` : ` Entran las reservas ${r.slice(0, -1).join(', ')} y ${r[r.length - 1]}.`);
        notas.push(`${opePlural(p.anuladas, 'pregunta anulada no puntúa', 'preguntas anuladas no puntúan')}.${sust}`);
    }
    if (bases && preguntas.length > bases.ordinarias) notas.push(p.anuladas ? 'Las demás reservas no cuentan para la nota.' : 'Las reservas no cuentan para la nota.');
    if (bases) notas.push(`Nota orientativa, con las reglas de la <a href="${OPE_BASES}" target="_blank" rel="noopener">convocatoria de especialistas de 2025</a>.`);
    document.getElementById('ope-resultado').innerHTML = `
        <section class="ope-panel" aria-label="Resultado">
            <p class="ope-nota"><b>${opeNum(bases ? p.nota : p.neto)}</b> <span>de ${bases ? bases.puntos + ' puntos' : p.total}</span></p>
            ${bases && bases.minimo ? `<p class="ope-minimo">${p.nota >= bases.minimo ? 'Supera el mínimo de' : 'No llega al mínimo de'} ${bases.minimo} puntos</p>` : ''}
            <div class="ope-datos">${dato(p.aciertos, p.aciertos === 1 ? 'acierto' : 'aciertos', 'acierto')}${dato(p.errores, p.errores === 1 ? 'error' : 'errores', 'error')}${dato(p.blancos, 'en blanco', 'blanco')}${dato(opeHora(opeEstado.segundos), 'tiempo', '')}</div>
            ${notas.length ? `<p class="ope-notas">${notas.join(' ')}</p>` : ''}
        </section>`;
    opeVentana.querySelector('.ope-cuerpo').scrollTop = 0;
    document.getElementById('ope-titulo').focus({ preventScroll: true });
}
// Seguir tras corregir: lo contestado queda corregido y las preguntas en blanco se pueden responder
function opeSeguir() {
    Object.keys(opeEstado.respuestas).forEach(i => { opeEstado.corregidas[i] = 1; });
    opeEstado.corregido = false;
    opeGuardar();
    opeRenderizar();
    opeArrancarReloj();
    opeIr(opeEstado.preguntas.findIndex((p, i) => !opeEstado.respuestas[i]));
}
function opeRepasarFallos() {
    const { esp, año, preguntas } = opeEstado;
    opeEmpezar(esp, año.replace(/ \(Fallos\)$/, '') + ' (Fallos)', preguntas.filter((p, i) => opeResultado(i) === 'error'), null);
}

// Exponer en window lo que se usa desde los onclick y desde /js/ope-pagina.js
Object.assign(window, { abrirPortalExamenes, opeIniciar, opeCerrar, opeCambiarReloj, opeIndice, opeResponder, opeVerExplicacion, opeFinalizar, opeRepasarFallos, opeSeguir,
    opePendientes, opePuntuar, opeHora, opeLeerHoja, opeFiltrar, opeFila });
