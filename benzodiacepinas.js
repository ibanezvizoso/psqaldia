/**
 * benzodiacepinas.js — Conversor de benzodiacepinas y fármacos Z.
 * Se usa en dos sitios con el mismo código: la página /benzodiacepinas y la ventana de la portada
 * (entrada de Hoja 1 con acción «iniciarConversorBZ» y script «benzodiacepinas.js»).
 * Pinta la herramienta dentro de #modalData.
 */
(function () {
    // Datos: pestaña Data_BZ del Google Sheets (el Worker omite la fila de cabecera).
    // Columnas: A Fármaco · B Tipo (BZ/Z) · C Inada, mg ≈ 5 mg de diazepam · D Ashton mín y E Ashton máx, mg ≈ 10 mg de diazepam
    //           (E vacía si no hay rango) · F DDD oral de la OMS (mg)
    const LS_KEY = 'psq_idioma';
    const METODOS = { inada: 1, ashton: 1, ddd: 1 };
    const EN_DRUG = {
        'Clorazepato': 'Clorazepate', 'Clordiazepóxido': 'Chlordiazepoxide', 'Eszopiclona': 'Eszopiclone',
        'Loflazepato de etilo': 'Ethyl loflazepate', 'Rilmazafona': 'Rilmazafone', 'Zaleplón': 'Zaleplon', 'Zopiclona': 'Zopiclone'
    };
    const I18N = {
        es: {
            metodo: { inada: 'la tabla de Inada', ashton: 'el Manual de Ashton', ddd: 'las DDD de la OMS' },
            avisos: {
                inada: [
                    'Tabla basada sobre todo en ensayos realizados en Japón; los autores la presentan como valores aproximados que deben usarse con prudencia.'
                ],
                ashton: [
                    'Equivalencias basadas en la experiencia clínica de la autora (revisión de 2002). Ella misma advierte que no coinciden con las de otros autores y que pueden variar entre personas. Cuando da un rango, el resultado es un rango.',
                    'En sus pautas, el paso a diazepam se hace de forma escalonada, sustituyendo una toma cada vez.'
                ],
                ddd: [
                    'La DDD es la dosis de mantenimiento media supuesta en adultos para la indicación principal: una unidad para estudios de consumo, no una dosis de equivalencia terapéutica.',
                    'Incluye ansiolíticos (N05BA), hipnóticos benzodiacepínicos (N05CD) y fármacos Z (N05CF); en los hipnóticos la DDD se refiere a su uso como hipnótico. El clonazepam no tiene DDD en estos grupos.'
                ],
                comun: [
                    'Las tablas de equivalencia son orientativas y pueden diferir entre fuentes en dos o tres veces. Ajusta la dosis según la respuesta clínica.',
                    '<b>Comprueba que la dosis resultante no supera la dosis máxima autorizada del fármaco nuevo</b> (ficha técnica), sobre todo con dosis altas o en personas mayores.'
                ]
            },
            titulo: 'Calculadora de equivalencia de benzodiacepinas', grupoMetodo: 'Método', zDrug: ' (fármaco Z)',
            actual: 'Fármaco actual', nuevo: 'Fármaco nuevo', dosis: 'Dosis actual (mg/día)', ej: 'Ej.: 10', swap: 'Intercambiar fármacos',
            cargando: 'Cargando datos…', escribe: 'Escribe la dosis diaria del fármaco actual.', distintos: 'Elige dos fármacos distintos.', sinDatoOp: ' — sin dato', sinDato: (m, f) => `No se puede calcular con ${m}: no incluye ${f}.`, ni: 'ni', prueba: 'Elige otro método u otro fármaco.',
            de: 'de', mgDe: (d, o) => `mg de ${o} ≈ ${d} mg de diazepam.`, con: 'Con', errorCarga: 'No se pudieron cargar los datos. Recarga la página en unos segundos.',
            fuentes: 'Fuentes', ashtonRef: 'Ashton CH. <i>Benzodiazepines: How They Work and How to Withdraw</i> (Manual de Ashton). Revisión de agosto de 2002, tabla 1 (dosis orales aproximadamente equivalentes).',
            inadaTabla: '(tabla 6)', dddRef: 'ATC/DDD Index, DDD por vía oral', ans: 'ansiolíticos', hip: 'hipnóticos benzodiacepínicos', zf: 'fármacos Z', consultado: 'Consultado en noviembre de 2026.'
        },
        en: {
            metodo: { inada: 'the Inada table', ashton: 'the Ashton Manual', ddd: 'the WHO DDDs' },
            avisos: {
                inada: [
                    'Table based mainly on trials carried out in Japan; the authors present it as approximate values to be used with caution.'
                ],
                ashton: [
                    'Equivalences based on the author\'s clinical experience (2002 revision). She herself warns that they differ from those of other authors and may vary between individuals. Where she gives a range, the result is a range.',
                    'In her schedules, the switch to diazepam is done stepwise, replacing one dose at a time.'
                ],
                ddd: [
                    'The DDD is the assumed average maintenance dose per day in adults for the main indication: a unit for drug utilisation studies, not a therapeutic equivalence dose.',
                    'Covers anxiolytics (N05BA), benzodiazepine hypnotics (N05CD) and Z-drugs (N05CF); for hypnotics the DDD refers to hypnotic use. Clonazepam has no DDD in these groups.'
                ],
                comun: [
                    'Equivalence tables are approximate and may differ between sources by a factor of two or three. Adjust the dose to clinical response.',
                    '<b>Check that the resulting dose does not exceed the maximum licensed dose of the new drug</b> (SmPC), especially with high doses or in older people.'
                ]
            },
            titulo: 'Benzodiazepine equivalence calculator', grupoMetodo: 'Method', zDrug: ' (Z-drug)',
            actual: 'Current drug', nuevo: 'New drug', dosis: 'Current dose (mg/day)', ej: 'E.g. 10', swap: 'Swap drugs',
            cargando: 'Loading data…', escribe: 'Enter the daily dose of the current drug.', distintos: 'Choose two different drugs.', sinDatoOp: ' — no data', sinDato: (m, f) => `Cannot be calculated with ${m}: ${f} not included.`, ni: 'and', prueba: 'Choose another method or another drug.',
            de: 'of', mgDe: (d, o) => `mg of ${o} ≈ ${d} mg of diazepam.`, con: 'With', errorCarga: 'The data could not be loaded. Reload the page in a few seconds.',
            fuentes: 'Sources', ashtonRef: 'Ashton CH. <i>Benzodiazepines: How They Work and How to Withdraw</i> (the Ashton Manual). August 2002 revision, table 1 (approximate equivalent oral doses).',
            inadaTabla: '(table 6)', dddRef: 'ATC/DDD Index, oral DDDs', ans: 'anxiolytics', hip: 'benzodiazepine hypnotics', zf: 'Z-drugs', consultado: 'Accessed November 2026.'
        }
    };
    // Textos fijos de la página /benzodiacepinas (id del elemento → texto)
    const PAGE = {
        es: {
            'ui-nav': 'Herramientas', 'ui-main-title': 'Calculadora de equivalencia de benzodiacepinas', 'ui-main-subtitle': 'Dosis equivalente al cambiar de una benzodiacepina o un fármaco Z a otro.',
            'ui-c1-t': 'Tres fuentes en un clic', 'ui-c1-p': 'Calcula con el Manual de Ashton, la tabla de Inada e Inagaki o las DDD de la OMS, y compara al momento lo que da cada una.',
            'ui-c2-t': 'Ansiolíticos, hipnóticos y fármacos Z', 'ui-c2-p': 'Más de 40 fármacos, de diazepam y lorazepam a lormetazepam o zolpidem. Si la fuente da un rango, el resultado también.',
            'ui-c3-t': 'Ida y vuelta', 'ui-c3-p': 'Obtén la dosis del fármaco nuevo y, con un toque, la conversión inversa para revisar el cambio antes de pautarlo.',
            'ui-volver': 'VOLVER A HERRAMIENTAS'
        },
        en: {
            'ui-nav': 'Tools', 'ui-main-title': 'Benzodiazepine equivalence calculator', 'ui-main-subtitle': 'Equivalent dose when switching from one benzodiazepine or Z-drug to another.',
            'ui-c1-t': 'Three sources, one click', 'ui-c1-p': 'Calculate with the Ashton Manual, the Inada and Inagaki table or the WHO DDDs, and compare what each one gives at a glance.',
            'ui-c2-t': 'Anxiolytics, hypnotics and Z-drugs', 'ui-c2-p': 'Over 40 drugs, from diazepam and lorazepam to lormetazepam or zolpidem. If the source gives a range, so does the result.',
            'ui-c3-t': 'There and back', 'ui-c3-p': 'Get the dose of the new drug and, with one tap, the reverse conversion to check the switch before prescribing it.',
            'ui-volver': 'BACK TO TOOLS'
        }
    };
    let lang = (() => { try { return localStorage.getItem(LS_KEY) === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } })();
    const T = () => I18N[lang];
    const nombre = n => lang === 'en' ? (EN_DRUG[n] || n) : n;

    const $ = id => document.getElementById(id);
    const num = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return x > 0 ? x : null; };
    const redondear = x => x >= 100 ? Math.round(x) : x >= 10 ? Math.round(x * 2) / 2 : x >= 1 ? Math.round(x * 10) / 10 : Math.round(x * 100) / 100;
    const fmt = x => String(redondear(x)).replace('.', lang === 'es' ? ',' : '.');
    const fmtR = ([a, b]) => redondear(a) === redondear(b) ? fmt(a) : `${fmt(a)}–${fmt(b)}`;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    function cargar(filas) {
        F = {};
        filas.forEach(r => {
            const n = String(r[0] || '').trim(); if (!n) return;
            const amin = num(r[3]), amax = num(r[4]) || amin;
            F[n] = {
                z: String(r[1] || '').trim().toUpperCase() === 'Z',
                inada: num(r[2]) ? [num(r[2]), num(r[2])] : null,
                ashton: amin ? [amin, amax] : null,
                ddd: num(r[5]) ? [num(r[5]), num(r[5])] : null
            };
        });
    }

    // Equivalencia como rango [mín, máx]: dosis × destino / origen, combinando los extremos de ambos rangos
    const convertir = (dosis, o, d, m) => (F[o]?.[m] && F[d]?.[m]) ? [dosis * F[d][m][0] / F[o][m][1], dosis * F[d][m][1] / F[o][m][0]] : null;

    // --- Tabla visible de la página (#bz-tabla) ---
    // Marcas comercializadas en España, comprobadas en CIMA (AEMPS) en diciembre de 2026
    const MARCAS = {
        'Alprazolam': 'Trankimazin', 'Bromazepam': 'Lexatin', 'Clobazam': 'Noiafren', 'Clonazepam': 'Rivotril', 'Clorazepato': 'Tranxilium',
        'Clordiazepóxido': 'Huberplex', 'Diazepam': 'Valium', 'Flurazepam': 'Dormodor', 'Ketazolam': 'Sedotime', 'Loprazolam': 'Somnovit',
        'Lorazepam': 'Orfidal', 'Lormetazepam': 'Noctamid, Loramet', 'Triazolam': 'Halcion', 'Zolpidem': 'Stilnox', 'Zopiclona': 'Limovan'
    };
    const TABLA = {
        es: {
            h: 'Tabla de equivalencia de benzodiacepinas',
            intro: 'Dosis oral diaria, en mg, aproximadamente equivalente a <b>10 mg de diazepam</b> según cada fuente. Entre paréntesis, una marca comercializada en España.',
            farmaco: 'Fármaco', inada: 'Inada', ddd: 'DDD (OMS)',
            nota: 'Inada e Inagaki dan sus valores frente a 5 mg de diazepam; aquí se muestra el doble. La DDD es una unidad para estudios de consumo, no una dosis de equivalencia terapéutica. «—»: la fuente no incluye el fármaco.',
            resto: n => `Ver otros ${n} fármacos que no figuran en el Manual de Ashton`,
            ej: 'Equivalencias frecuentes con diazepam', y: 'y', segun: (a, i) => `${a} mg de diazepam según Ashton y ${i} mg según Inada`,
            aviso: 'Son valores orientativos: las fuentes difieren entre sí y la dosis se ajusta según la respuesta clínica.',
            mas: 'Para cambiar o retirar un hipnótico, consulta el <a href="/hipnoticos">cambio de hipnóticos</a>. Para retirar una benzodiacepina de forma gradual, la <a href="/deprescripcion">deprescripción hiperbólica</a>.'
        },
        en: {
            h: 'Benzodiazepine equivalence table',
            intro: 'Daily oral dose, in mg, approximately equivalent to <b>10 mg of diazepam</b> according to each source. In brackets, a brand marketed in Spain.',
            farmaco: 'Drug', inada: 'Inada', ddd: 'DDD (WHO)',
            nota: 'Inada and Inagaki give their values against 5 mg of diazepam; twice that value is shown here. The DDD is a unit for drug utilisation studies, not a therapeutic equivalence dose. “—”: drug not included in the source.',
            resto: n => `Show ${n} more drugs not listed in the Ashton Manual`,
            ej: 'Common equivalences with diazepam', y: 'and', segun: (a, i) => `${a} mg of diazepam according to Ashton and ${i} mg according to Inada`,
            aviso: 'These are approximate values: sources differ and the dose should be adjusted to clinical response.',
            mas: 'To switch or stop a hypnotic, see <a href="/hipnoticos">hypnotic switching</a>. To taper a benzodiazepine gradually, see <a href="/deprescripcion">hyperbolic deprescribing</a>.'
        }
    };
    // Devuelve el HTML de la tabla con los datos cargados. La usa también scripts/generar-tablas.js
    function tablaHTML() {
        const t = TABLA[lang], D = F.Diazepam;
        const celda = (f, m) => f[m] && D[m] ? fmtR(f[m].map(x => x * 10 / D[m][0])) : '—';
        const conMarca = n => esc(nombre(n)) + (MARCAS[n] ? ` <small>(${MARCAS[n]})</small>` : '');
        const tabla = lista => `<div class="psq-tabla-caja"><table class="psq-tabla"><thead><tr><th scope="col">${t.farmaco}</th><th scope="col">Ashton</th><th scope="col">${t.inada}</th><th scope="col">${t.ddd}</th></tr></thead><tbody>${
            lista.map(n => `<tr><th scope="row">${conMarca(n)}</th><td>${celda(F[n], 'ashton')}</td><td>${celda(F[n], 'inada')}</td><td>${celda(F[n], 'ddd')}</td></tr>`).join('')}</tbody></table></div>`;
        const todos = Object.keys(F).sort((a, b) => nombre(a).localeCompare(nombre(b), lang));
        const conAshton = todos.filter(n => F[n].ashton), resto = todos.filter(n => !F[n].ashton);
        const ejemplos = [['Lorazepam', 1], ['Alprazolam', 0.5], ['Clorazepato', 15], ['Bromazepam', 3], ['Lormetazepam', 1]]
            .filter(([n]) => F[n]?.ashton && F[n]?.inada)
            .map(([n, d]) => `<li><b>${fmt(d)} mg ${t === TABLA.es ? 'de' : 'of'} ${esc(nombre(n).toLowerCase())}</b>${MARCAS[n] ? ` (${MARCAS[n]})` : ''} ≈ ${t.segun(fmtR(convertir(d, n, 'Diazepam', 'ashton')), fmtR(convertir(d, n, 'Diazepam', 'inada')))}.</li>`);
        return `<h2>${t.h}</h2><p>${t.intro}</p>${tabla(conAshton)}${resto.length ? `<details><summary>${t.resto(resto.length)}</summary>${tabla(resto)}</details>` : ''}<p class="psq-tabla-nota">${t.nota}</p><h2>${t.ej}</h2><ul>${ejemplos.join('')}</ul><p>${t.aviso} ${t.mas}</p>`;
    }
    function pintarTabla() { const s = $('bz-tabla'); if (s && F.Diazepam) s.innerHTML = tablaHTML(); }
    window.tablaBZ = filas => { cargar(filas); return tablaHTML(); };

    function rellenar(sel, elegido, otro) {
        // El fármaco elegido se mantiene aunque el método no lo incluya: se marca «sin dato» y no se sustituye por otro
        const lista = Object.keys(F).filter(n => F[n][metodo] || n === elegido).sort((a, b) => nombre(a).localeCompare(nombre(b), lang));
        const reserva = ['Diazepam', 'Lorazepam'].find(n => lista.includes(n) && n !== otro) || lista.find(n => n !== otro);
        sel.innerHTML = lista.map(n => `<option value="${esc(n)}">${esc(nombre(n))}${F[n].z ? T().zDrug : ''}${F[n][metodo] ? '' : T().sinDatoOp}</option>`).join('');
        sel.value = lista.includes(elegido) ? elegido : reserva;
    }

    function calcular() {
        const t = T();
        const o = $('bz-orig').value, d = $('bz-dest').value, dosis = num($('bz-dosis').value);
        const res = $('bz-res');
        $('bz-aviso').innerHTML = [...t.avisos[metodo], ...t.avisos.comun].map(x => `<li>${x}</li>`).join('');
        ultimo = null;
        if (!dosis) { res.innerHTML = `<div class="bz-vacio">${t.escribe}</div>`; return; }
        if (o === d) { res.innerHTML = `<div class="bz-vacio">${t.distintos}</div>`; return; }
        const equiv = convertir(dosis, o, d, metodo);
        const lineas = [];
        if (!equiv) {
            const faltan = [o, d].filter(n => !F[n]?.[metodo]).map(n => esc(nombre(n).toLowerCase())).join(` ${t.ni} `);
            const conDato = Object.keys(METODOS).map(m => [m, convertir(dosis, o, d, m)]).filter(x => x[1])
                .map(([m, r]) => `${t.con} ${t.metodo[m]}: ≈ ${fmtR(r)} ${lang === 'es' ? 'mg/día' : 'mg/day'} ${t.de} ${esc(nombre(d).toLowerCase())}`);
            res.innerHTML = `<div class="t"><b>${t.sinDato(t.metodo[metodo], faltan)}</b></div><div class="s">${conDato.length ? conDato.join('<br>') : t.prueba}</div>`;
            return;
        }
        if (o !== 'Diazepam' && d !== 'Diazepam' && F.Diazepam?.[metodo]) lineas.push(`${fmt(dosis)} ${t.mgDe(fmtR(convertir(dosis, o, 'Diazepam', metodo)), esc(nombre(o).toLowerCase()))}`);
        const otros = Object.keys(METODOS).filter(m => m !== metodo).map(m => [m, convertir(dosis, o, d, m)]).filter(x => x[1]);
        if (otros.length) lineas.push(otros.map(([m, r]) => `${t.con} ${t.metodo[m]}: ≈ ${fmtR(r)} ${lang === 'es' ? 'mg/día' : 'mg/day'}`).join('<br>'));
        res.innerHTML = `
            <div class="n">≈ ${fmtR(equiv)} <small>${lang === 'es' ? 'mg/día' : 'mg/day'}</small></div>
            <div class="t">${t.de} ${esc(nombre(d).toLowerCase())}</div>
            <div class="s">${lineas.join('<br>')}</div>`;
        ultimo = (equiv[0] + equiv[1]) / 2;
    }

    function cambiarMetodo(m) {
        metodo = m;
        document.querySelectorAll('.bz-metodo button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
        const o = $('bz-orig').value, d = $('bz-dest').value;
        rellenar($('bz-orig'), o, null);
        rellenar($('bz-dest'), d, $('bz-orig').value);
        try { localStorage.setItem('psq_bz_metodo', m); } catch (e) {}
        calcular();
    }


    const ESTILOS = `
.bz-card { background: var(--surface, #fff); border: 1px solid var(--border); border-radius: var(--radius, 18px); box-shadow: var(--shadow-sm); padding: 1.4rem; }
.bz-metodo { display: flex; background: var(--border); border-radius: 14px; padding: 3px; gap: 3px; margin-bottom: 1.2rem; }
.bz-metodo button { flex: 1; min-width: 0; border: none; background: transparent; border-radius: 11px; padding: .6rem .5rem; font: inherit; font-size: .85rem; font-weight: 700; color: var(--text-muted); cursor: pointer; line-height: 1.25; }
.bz-metodo button.on { background: var(--surface, #fff); color: var(--brand); box-shadow: 0 1px 3px rgba(0,0,0,.12); }
.bz-metodo small { display: block; font-weight: 500; font-size: .72rem; opacity: .8; }
.bz-campo { margin-bottom: .9rem; }
.bz-campo label { display: block; font-size: .72rem; font-weight: 800; text-transform: uppercase; letter-spacing: .05em; color: var(--text-muted); margin-bottom: .35rem; }
.bz-campo select, .bz-campo input { width: 100%; box-sizing: border-box; padding: .8rem .9rem; border-radius: 12px; border: 2px solid var(--border); background: var(--bg, #f8fafc); color: var(--text-main); font: inherit; font-size: 1rem; }
.bz-campo select:focus, .bz-campo input:focus { outline: none; border-color: var(--brand); }
.bz-fila { display: grid; grid-template-columns: 1fr auto 1fr; gap: .5rem; align-items: end; }
.bz-swap { margin-bottom: .9rem; width: 44px; height: 44px; border-radius: 12px; border: 2px solid var(--border); background: var(--surface, #fff); color: var(--brand); cursor: pointer; }
.bz-res { margin-top: .4rem; border-radius: 16px; background: var(--brand-soft, #eef4fb); padding: 1.1rem 1.2rem; text-align: center; }
.bz-res .n { font-size: 2.3rem; font-weight: 900; color: var(--text-main); line-height: 1.1; }
.bz-res .n small { font-size: 1rem; font-weight: 700; }
.bz-res .t { font-size: .95rem; color: var(--text-main); margin-top: .2rem; }
.bz-res .s { font-size: .82rem; color: var(--text-muted); margin-top: .45rem; line-height: 1.45; }
.bz-vacio { color: var(--text-muted); font-size: .92rem; }
.bz-aviso { margin-top: 1.2rem; font-size: .84rem; color: var(--text-muted); line-height: 1.5; }
.bz-aviso li { margin-bottom: .35rem; }
.bz-ref { margin-top: 1.5rem; font-size: .8rem; color: var(--text-muted); line-height: 1.5; border-top: 1px solid var(--border); padding-top: 1rem; }
.bz-ref a { color: var(--brand); }
@media (max-width: 420px) { .bz-fila { grid-template-columns: 1fr; } .bz-swap { justify-self: center; transform: rotate(90deg); } }
.bz-app { padding: 1.5rem; }
.bz-titulo { margin: 0 0 1rem; font-size: 1.35rem; color: var(--text-main); }
.bz-top { display: flex; justify-content: flex-end; margin-bottom: .8rem; }
.bz-top .lang-toggle { display: flex; background: var(--surface-2, #f0f3f7); border-radius: .8rem; padding: 2px; }
.bz-top .lang-btn { padding: 4px 10px; border-radius: .6rem; border: none; cursor: pointer; font-size: .72rem; font-weight: 800; color: var(--text-muted); background: transparent; }
.bz-top .lang-btn.active { background: var(--surface, #fff); color: var(--brand); box-shadow: 0 2px 4px rgba(0,0,0,.06); }
.bz-main .bz-app { padding: 0; }
.bz-main .bz-titulo { display: none; }`;

    const plantilla = t => `
    <div class="bz-app">
        <h2 class="bz-titulo">${t.titulo}</h2>
        <div class="bz-card">
            <div class="bz-top">
                <div class="lang-toggle">
                    <button type="button" class="lang-btn ${lang === 'es' ? 'active' : ''}" data-lang="es">ES</button>
                    <button type="button" class="lang-btn ${lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
                </div>
            </div>
            <div class="bz-metodo" role="group" aria-label="${t.grupoMetodo}">
                <button type="button" data-m="ashton" class="on">Ashton<small>2002</small></button>
                <button type="button" data-m="inada">Inada<small>2015</small></button>
                <button type="button" data-m="ddd">DDD<small>${lang === 'es' ? 'OMS' : 'WHO'}</small></button>
            </div>

            <div class="bz-fila">
                <div class="bz-campo"><label for="bz-orig">${t.actual}</label><select id="bz-orig"></select></div>
                <button type="button" class="bz-swap" id="bz-swap" aria-label="${t.swap}"><i class="fas fa-right-left"></i></button>
                <div class="bz-campo"><label for="bz-dest">${t.nuevo}</label><select id="bz-dest"></select></div>
            </div>
            <div class="bz-campo"><label for="bz-dosis">${t.dosis}</label><input id="bz-dosis" type="number" inputmode="decimal" min="0" step="any" placeholder="${t.ej}"></div>

            <div class="bz-res" id="bz-res" aria-live="polite"><div class="bz-vacio">${t.cargando}</div></div>

            <ul class="bz-aviso" id="bz-aviso"></ul>
        </div>

        <div class="bz-ref">
            <b>${t.fuentes}</b><br>
            Inada T, Inagaki A. Psychotropic dose equivalence in Japan. <i>Psychiatry Clin Neurosci</i>. 2015;69(8):440-447. <a href="https://doi.org/10.1111/pcn.12275" target="_blank" rel="noopener noreferrer">doi:10.1111/pcn.12275</a> ${t.inadaTabla}.<br>
            ${t.ashtonRef}<br>
            WHO Collaborating Centre for Drug Statistics Methodology. ${t.dddRef}: <a href="https://atcddd.fhi.no/atc_ddd_index/?code=N05BA" target="_blank" rel="noopener noreferrer">N05BA</a> (${t.ans}), <a href="https://atcddd.fhi.no/atc_ddd_index/?code=N05CD" target="_blank" rel="noopener noreferrer">N05CD</a> (${t.hip}) ${lang === 'es' ? 'y' : 'and'} <a href="https://atcddd.fhi.no/atc_ddd_index/?code=N05CF" target="_blank" rel="noopener noreferrer">N05CF</a> (${t.zf}). ${t.consultado}
        </div>
    </div>`;

    function aplicarIdiomaPagina() {
        const p = PAGE[lang];
        Object.keys(p).forEach(id => { const el = $(id); if (el) el.textContent = p[id]; });
        if ($('ui-main-title')) document.documentElement.lang = lang;   // solo en la página propia, no en el modal de la portada
    }

    let F = {}, metodo = 'ashton', ultimo = null;

    // Pinta la herramienta; conserva la selección y la dosis al cambiar de idioma
    function montar(estado) {
        const destino = document.getElementById('modalData');
        destino.innerHTML = plantilla(T());
        document.querySelectorAll('.bz-metodo button').forEach(b => b.addEventListener('click', () => cambiarMetodo(b.dataset.m)));
        ['bz-orig', 'bz-dest', 'bz-dosis'].forEach(id => $(id).addEventListener('input', calcular));
        $('bz-swap').addEventListener('click', () => {
            // Al intercambiar, la dosis pasa a ser la equivalente calculada (el punto medio si es un rango)
            const o = $('bz-orig').value, d = $('bz-dest').value;
            rellenar($('bz-orig'), d, null);
            rellenar($('bz-dest'), o, d);
            if (ultimo !== null) $('bz-dosis').value = redondear(ultimo);
            calcular();
        });
        destino.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => {
            const nuevo = b.getAttribute('data-lang');
            if (nuevo === lang) return;
            const actual = { o: $('bz-orig').value, d: $('bz-dest').value, dosis: $('bz-dosis').value };
            lang = nuevo;
            try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* sin almacenamiento */ }
            aplicarIdiomaPagina();
            pintarTabla();
            montar(actual);
        }));
        if (!F.Diazepam) return;
        rellenar($('bz-orig'), estado ? estado.o : 'Diazepam', null);
        rellenar($('bz-dest'), estado ? estado.d : 'Lorazepam', $('bz-orig').value);
        if (estado) $('bz-dosis').value = estado.dosis;
        cambiarMetodo(metodo);
    }

    window.iniciarConversorBZ = async function () {
        const destino = document.getElementById('modalData');
        if (!destino) return;
        if (!document.getElementById('bz-estilos')) {
            const st = document.createElement('style'); st.id = 'bz-estilos'; st.textContent = ESTILOS;
            document.head.appendChild(st);
        }
        F = {}; ultimo = null; metodo = 'ashton';
        aplicarIdiomaPagina();
        montar(null);
        try {
            const r = await fetch('/?sheet=Data_BZ');
            const j = await r.json();
            cargar(j.values || []);
            if (!F.Diazepam) throw new Error('sin datos');
            pintarTabla();
        } catch (e) {
            $('bz-res').innerHTML = `<div class="bz-vacio">${T().errorCarga}</div>`;
            return;
        }
        // Arranque: diazepam → lorazepam con el método que se usó la última vez
        try { const g = localStorage.getItem('psq_bz_metodo'); if (METODOS[g]) metodo = g; } catch (e) {}
        montar(null);
    };
})();
