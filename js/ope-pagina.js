/**
 * js/ope-pagina.js — Piezas comunes de las páginas del Portal OPE (/opesergas y /opesergas/<especialidad>).
 * Necesita /ope_portal.js cargado antes (la ventana del examen está allí).
 *  - Exámenes a medias: accesos para continuarlos.
 *  - Listado de preguntas con respuesta desplegable en las páginas de especialidad: se carga siempre (texto para Google)
 *    pero queda plegado tras «Leer todas las preguntas» para no mezclarlo con «Hacer examen».
 */

/* --- Exámenes a medias: <section class="ope-pendientes" data-esp="psq"> (sin data-esp, los de todas) --- */
function opePintarPendientes() {
    document.querySelectorAll('.ope-pendientes').forEach(sec => {
        const id = sec.dataset.esp || '', lista = opePendientes(id);
        sec.hidden = !lista.length;
        sec.innerHTML = lista.length ? `<h2>Continúa donde lo dejaste</h2><ul>${lista.map((x, i) => `
            <li style="--esp:${x.color}"><a href="/opesergas/${x.slug}?continuar=${encodeURIComponent(x.año)}" data-i="${i}">
                <b>${opeEscapar(id ? x.modo : x.nombre + ' · ' + x.modo)}</b>
                <span>${x.hechas} de ${x.total} contestadas · ${opeHora(x.segundos)}</span></a></li>`).join('')}</ul>` : '';
        if (id) sec.onclick = ev => {
            const a = ev.target.closest('a'); if (!a) return;
            ev.preventDefault();
            opeIniciar(id, lista[a.dataset.i].año, true);
        };
    });
}
document.addEventListener('ope:cerrado', opePintarPendientes);
window.addEventListener('pageshow', opePintarPendientes);
// Enlace de /opesergas a un examen a medias (?continuar=22)
(function continuarDesdeEnlace() {
    const año = new URLSearchParams(location.search).get('continuar'), sec = document.querySelector('.ope-pendientes[data-esp]');
    if (!año || !sec) return;
    history.replaceState(null, '', location.pathname + location.hash);
    if (opePendientes(sec.dataset.esp).some(x => x.año === año)) opeIniciar(sec.dataset.esp, año, true);
})();

/* --- Listado de preguntas (páginas de especialidad) --- */
function opeEscapar(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
async function opePintarListado(el) {
    const hoja = el.dataset.hoja, filtro = el.dataset.filtro || '';
    try {
        const filas = opeFiltrar(await opeLeerHoja(hoja), filtro);
        if (!filas.length) throw new Error('vacío');
        el.innerHTML = filas.map((f, i) => {
            const p = opeFila(f), textos = OPE.sinLetra(p.opciones);
            const anulada = OPE.anulada(p);
            const opciones = ['A', 'B', 'C', 'D'].map((l, k) => p.opciones[k]
                ? `<li${!anulada && l === p.correcta ? ' class="ok"' : ''}><b>${l})</b> ${textos[k]}</li>` : '').join('');
            const resp = anulada ? 'Pregunta anulada por el tribunal.' : `Respuesta correcta: <b>${p.correcta}</b>.`;
            return `<li class="ope-preg" id="${opeEscapar(el.dataset.ancla || 'p')}-${i + 1}">
                <p class="enunciado">${p.pregunta}</p>
                <ol class="opciones">${opciones}</ol>
                <details><summary>Ver respuesta</summary><p>${resp}</p>${p.explicacion ? `<p>${p.explicacion}</p>` : ''}</details>
            </li>`;
        }).join('');
        const sec = el.closest('section');
        sec?.querySelector('.ope-num')?.replaceChildren(document.createTextNode(`${filas.length} preguntas`));
        const b = sec?.querySelector('.ope-leer');
        if (b) { b.dataset.n = filas.length; opeEstadoLeer(b); }
        // Enlace directo a una pregunta (#convocatoria-2022-15): desplegar y llevar hasta ella
        const destino = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
        if (destino && el.contains(destino)) { opeMostrarPreguntas(b, true); destino.scrollIntoView(); }
    } catch (e) {
        el.innerHTML = '<li class="ope-error">No se han podido cargar las preguntas. Puedes hacer el examen con el botón «Hacer examen».</li>';
    }
}
/* --- «Leer todas las preguntas»: abre y cierra el listado --- */
function opeEstadoLeer(b) {
    const abierto = b.getAttribute('aria-expanded') === 'true', n = b.dataset.n;
    b.querySelector('span').textContent = abierto ? 'Ocultar las preguntas' : (n ? `Leer las ${n} preguntas` : 'Leer todas las preguntas');
}
function opeMostrarPreguntas(b, mostrar) {
    if (!b) return;
    const caja = document.getElementById(b.getAttribute('aria-controls'));
    if (mostrar) caja.removeAttribute('hidden'); else caja.setAttribute('hidden', 'until-found');
    b.setAttribute('aria-expanded', String(mostrar));
    opeEstadoLeer(b);
}
document.querySelectorAll('.ope-leer').forEach(b => {
    b.addEventListener('click', () => {
        const abrir = b.getAttribute('aria-expanded') !== 'true';
        opeMostrarPreguntas(b, abrir);
        if (!abrir) b.closest('section').scrollIntoView({ block: 'start' });
    });
    // Buscar en la página (Ctrl+F) también encuentra las preguntas plegadas y las despliega
    document.getElementById(b.getAttribute('aria-controls'))?.addEventListener('beforematch', () => opeMostrarPreguntas(b, true));
});
document.querySelectorAll('ol.ope-listado[data-hoja]').forEach(opePintarListado);
