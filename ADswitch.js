/**
 * ADswitch.js - Motor de cambio de antidepresivos · PSQ AL DÍA v17
 *
 * Lee la pestaña Data_Farmacocinetica (familia "Antidepresivos"):
 *   A fármaco · I dosis inicial habitual (med) · J escalones de dosis (desescalada)
 *   K→ matriz de estrategias. La fila de cabecera de la matriz es la fila que
 *   contiene los nombres de los antidepresivos a partir de la columna K.
 *
 * Gramática de la matriz (bloques separados por "|"):
 *   [día:]S:acción[:intervalo]      S = O (origen) | D (destino)
 *   día:     dN (día absoluto) · d+N (N días después del último hito) · @O0 (día en que se suspende el origen)
 *            sin día: el último hito; "D:obj" sin día va un intervalo después del último paso del destino
 *   acción:  med (dosis inicial habitual) · obj (dosis objetivo) · 0 (suspender) · número (mg)
 *            desc_last (escalón más bajo) · desc_all / desc_auto (bajar escalón a escalón hasta suspender)
 *            desc_up / desc_up_all (subir escalón a escalón hasta la dosis objetivo)
 *   condición: [O>20]{...} · operadores <, <=, >, >=, = sobre la dosis actual del origen
 *
 * Reglas de seguridad del motor (independientes de la matriz):
 *   - El fármaco de origen nunca sube por encima de la dosis actual.
 *   - El fármaco de destino nunca supera la dosis objetivo y siempre la alcanza.
 *   - El origen siempre termina suspendido.
 *   - No se repiten órdenes que no cambian la dosis.
 */
(function () {
    'use strict';

    const SHEET_NAME = 'Data_Farmacocinetica';
    const COL = { NOMBRE: 0, FAMILIA: 5, MED: 8, ESCALONES: 9, MATRIZ: 10 };
    const FAMILIA_AD = 'antidepresivos';
    const LS_KEY = 'psq_idioma';
    const ORDEN_RESERVA = ["Sertralina", "Fluoxetina", "Paroxetina", "Escitalopram", "Citalopram",
        "Fluvoxamina", "Duloxetina", "Venlafaxina IR", "Vortioxetina", "Clomipramina", "Mirtazapina", "Trazodona"];

    const norm = s => String(s ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = n => String(Math.round(n * 1000) / 1000);

    const EN_DRUG = {
        sertralina: 'Sertraline', fluoxetina: 'Fluoxetine', paroxetina: 'Paroxetine', escitalopram: 'Escitalopram',
        citalopram: 'Citalopram', fluvoxamina: 'Fluvoxamine', duloxetina: 'Duloxetine', 'venlafaxina ir': 'Venlafaxine IR',
        vortioxetina: 'Vortioxetine', clomipramina: 'Clomipramine', mirtazapina: 'Mirtazapine', trazodona: 'Trazodone'
    };

    // ------------------------------------------------------------------
    // Textos
    // ------------------------------------------------------------------
    const I18N = {
        es: {
            title: 'AD Switch', from: 'Fármaco de origen', currentDose: 'Dosis actual',
            to: 'Fármaco de destino', targetDose: 'Dosis objetivo', btn: 'GENERAR PAUTA',
            copy: 'COPIAR PAUTA', copied: '¡Copiado!', day: 'Día',
            keep: 'Mantener', stop: 'Suspender', reduce: 'Reducir a', start: 'Iniciar con', increase: 'Subir a',
            targetTag: 'dosis objetivo', lastDose: 'última toma el día',
            same: 'Has elegido el mismo fármaco en origen y destino.',
            noRule: 'No hay estrategia definida para este cambio en la matriz.',
            loadError: 'No se han podido cargar los datos. Recarga la página.',
            warnTitle: 'Precauciones para este cambio',
            disclaimer: 'Basado en The Maudsley Prescribing Guidelines (15.ª ed.), las guías de cambio de antidepresivos del SPS (NHS) y las fichas técnicas. Es una propuesta orientativa: ajusta el ritmo a la tolerancia y al perfil clínico del paciente.',
            page: {
                hero_h: 'Switch de antidepresivos',
                hero_p: 'Pautas de cambio entre antidepresivos: cambio directo, cambio con lavado o solapamiento cruzado, con reducción y escalada progresivas.',
                c1_t: 'Pautas personalizadas',
                c1_p: 'Genera una pauta día a día de cambio directo, con lavado o con solapamiento cruzado (cross-tapering), ajustada a la dosis actual y a la dosis objetivo.',
                c2_t: 'Seguridad clínica',
                c2_p: 'El origen nunca sube y el destino nunca supera la dosis objetivo. Avisa de los lavados necesarios, las interacciones por CYP y el riesgo serotoninérgico de cada cambio.',
                c3_t: 'Evidencia actualizada',
                c3_p: 'Estrategias basadas en la <b>Maudsley Prescribing Guidelines (15.ª ed.)</b> y en las guías de cambio de antidepresivos del <b>SPS (NHS)</b>, revisadas en noviembre de 2026.',
                loading: 'Cargando motor de estrategias…',
                info_h: 'Cómo se construye la pauta',
                info_p: 'Cada pareja de fármacos tiene asignada una estrategia: <b>cambio directo</b> (se suspende el origen y se inicia el destino al día siguiente), <b>cambio con lavado</b> (se deja un intervalo sin tratamiento, como al salir de fluoxetina) o <b>solapamiento cruzado</b> (se reduce uno mientras se introduce el otro, habitualmente en 2–4 semanas). Las dosis intermedias salen de los escalones de comprimidos disponibles para cada fármaco.',
                info_note: 'Es un asistente a la decisión clínica y no sustituye el juicio del profesional. Revisa las interacciones con el resto del tratamiento, la edad, la función hepática y renal y los antecedentes de síntomas de discontinuación, y enlentece la pauta si aparecen.',
                src_h: 'Fuentes',
                back: 'VOLVER A HERRAMIENTAS'
            }
        },
        en: {
            title: 'AD Switch', from: 'Current drug', currentDose: 'Current dose',
            to: 'New drug', targetDose: 'Target dose', btn: 'GENERATE SCHEDULE',
            copy: 'COPY SCHEDULE', copied: 'Copied!', day: 'Day',
            keep: 'Keep', stop: 'Stop', reduce: 'Reduce to', start: 'Start', increase: 'Increase to',
            targetTag: 'target dose', lastDose: 'last dose on day',
            same: 'You have chosen the same drug as current and new.',
            noRule: 'No strategy is defined for this switch in the matrix.',
            loadError: 'Data could not be loaded. Please reload the page.',
            warnTitle: 'Cautions for this switch',
            disclaimer: 'Based on The Maudsley Prescribing Guidelines (15th ed.), the NHS SPS antidepressant switching guidance and the summaries of product characteristics. This is a guide only: adjust the pace to the patient\'s tolerability and clinical profile.',
            page: {
                hero_h: 'Antidepressant switching',
                hero_p: 'Antidepressant switching schedules: direct switch, switch with washout or cross-tapering, with gradual tapering and titration.',
                c1_t: 'Tailored schedules',
                c1_p: 'Builds a day-by-day schedule for a direct switch, a switch with washout or a cross-taper, adjusted to the current and target doses.',
                c2_t: 'Clinical safety',
                c2_p: 'The current drug never goes up and the new drug never exceeds the target dose. Flags the washouts, CYP interactions and serotonergic risk of each switch.',
                c3_t: 'Up-to-date evidence',
                c3_p: 'Strategies based on the <b>Maudsley Prescribing Guidelines (15th ed.)</b> and the <b>NHS SPS</b> antidepressant switching guidance, reviewed in November 2026.',
                loading: 'Loading strategy engine…',
                info_h: 'How the schedule is built',
                info_p: 'Each pair of drugs is assigned a strategy: <b>direct switch</b> (stop the current drug and start the new one the next day), <b>switch with washout</b> (a drug-free interval, as when switching from fluoxetine) or <b>cross-taper</b> (reduce one while introducing the other, usually over 2–4 weeks). Intermediate doses come from the tablet strengths available for each drug.',
                info_note: 'This is a clinical decision aid and does not replace professional judgement. Check interactions with the rest of the treatment, age, hepatic and renal function and any history of discontinuation symptoms, and slow the schedule down if they appear.',
                src_h: 'Sources',
                back: 'BACK TO TOOLS'
            }
        }
    };

    // Avisos por pareja (o: origen, d: destino, nombres normalizados)
    const SEROT = ['sertralina', 'fluoxetina', 'paroxetina', 'escitalopram', 'citalopram', 'fluvoxamina', 'duloxetina', 'venlafaxina ir', 'vortioxetina'];
    const AVISOS = [
        {
            si: (o) => o === 'fluoxetina',
            es: 'La fluoxetina y la norfluoxetina pueden seguir causando interacciones hasta 5–6 semanas después de suspenderla.',
            en: 'Fluoxetine and norfluoxetine can still cause interactions for 5–6 weeks after stopping.'
        },
        {
            si: (o, d) => o === 'fluoxetina' && d === 'clomipramina',
            es: 'Fluoxetina → clomipramina: reducir a 20 mg, suspender y esperar 14–21 días (según el caso) antes de iniciar dosis bajas de clomipramina. La pauta usa 14 días; alárgalo si el riesgo lo aconseja.',
            en: 'Fluoxetine → clomipramine: reduce to 20 mg, stop and wait 14–21 days (case by case) before starting low-dose clomipramine. The schedule uses 14 days; extend it if the risk warrants.'
        },
        {
            si: (o, d) => (d === 'clomipramina' && SEROT.includes(o)) || (o === 'clomipramina' && SEROT.includes(d)),
            es: 'No se recomienda solapar la clomipramina con otro inhibidor de la recaptación de serotonina salvo indicación especializada: riesgo de síndrome serotoninérgico.',
            en: 'Cross-tapering clomipramine with another serotonin reuptake inhibitor is not recommended without specialist advice: risk of serotonin syndrome.'
        },
        {
            si: (o, d) => ['fluoxetina', 'paroxetina'].includes(o) && ['clomipramina', 'vortioxetina', 'duloxetina', 'venlafaxina ir'].includes(d),
            es: 'La inhibición potente de CYP2D6 por el fármaco de origen puede elevar los niveles del de destino durante el cambio.',
            en: 'Potent CYP2D6 inhibition by the current drug may raise levels of the new drug during the switch.'
        },
        {
            si: (o, d) => [o, d].includes('fluvoxamina') && [o, d].includes('duloxetina'),
            es: '<b>La combinación de duloxetina y fluvoxamina está contraindicada</b> (ficha técnica): la fluvoxamina, inhibidor potente de CYP1A2, multiplica por 6 el AUC de la duloxetina. No las solapes: inicia el fármaco nuevo solo cuando el anterior esté suspendido.',
            en: '<b>Duloxetine is contraindicated in combination with fluvoxamine</b> (SmPC): fluvoxamine, a potent CYP1A2 inhibitor, increases duloxetine AUC 6-fold. Do not overlap them: start the new drug only once the current one has been stopped.'
        },
        {
            si: (o, d) => ['paroxetina', 'fluvoxamina'].includes(o) && d === 'clomipramina',
            es: 'El SPS admite dos opciones: iniciar la clomipramina a dosis bajas al día siguiente de suspender (la que usa la pauta) o dejar antes un lavado, orientativamente de unas 5 semividas del fármaco suspendido. Decide según el caso.',
            en: 'The SPS accepts two options: start low-dose clomipramine the day after stopping (used in this schedule) or allow a washout first, as a guide around 5 half-lives of the drug being stopped. Decide case by case.'
        },
        {
            si: (o, d) => o === 'fluvoxamina' && ['clomipramina', 'mirtazapina'].includes(d),
            es: 'La fluvoxamina es un inhibidor potente de CYP1A2 y puede elevar los niveles del fármaco de destino.',
            en: 'Fluvoxamine is a potent CYP1A2 inhibitor and may raise levels of the new drug.'
        },
        {
            si: (o, d) => o === 'vortioxetina' || d === 'vortioxetina',
            es: 'Experiencia limitada con los cambios que incluyen vortioxetina: vigila de forma estrecha la toxicidad serotoninérgica.',
            en: 'Limited experience with switches involving vortioxetine: monitor closely for serotonin toxicity.'
        },
        {
            si: (o) => ['paroxetina', 'venlafaxina ir'].includes(o),
            es: 'Semivida corta: riesgo alto de síntomas de discontinuación. Si aparecen, enlentece la reducción.',
            en: 'Short half-life: high risk of discontinuation symptoms. Slow the taper down if they appear.'
        }
    ];

    // ------------------------------------------------------------------
    // Datos
    // ------------------------------------------------------------------
    function construirDB(rows) {
        const ad = rows.filter(r => r && norm(r[COL.FAMILIA]) === FAMILIA_AD && r[COL.NOMBRE]);
        const nombresAD = ad.map(r => norm(r[COL.NOMBRE]));
        // Cabecera de la matriz: la fila cuyas celdas desde K contienen los nombres de los antidepresivos
        let orden = null;
        for (const r of rows) {
            if (!r) continue;
            const cab = r.slice(COL.MATRIZ).map(norm);
            if (cab.filter(c => nombresAD.includes(c)).length >= Math.max(2, Math.ceil(nombresAD.length / 2))) {
                orden = r.slice(COL.MATRIZ).map(c => String(c).trim());
                break;
            }
        }
        if (!orden) orden = ORDEN_RESERVA;
        const ordenN = orden.map(norm);
        const db = ad.map(r => ({
            nombre: String(r[COL.NOMBRE]).trim(),
            med: parseFloat(String(r[COL.MED]).replace(',', '.')) || 0,
            escalones: String(r[COL.ESCALONES] || '').split(',').map(v => parseFloat(v.trim())).filter(v => !isNaN(v) && v > 0).sort((a, b) => b - a),
            matriz: r.slice(COL.MATRIZ)
        }));
        db.forEach(f => {
            f.codigo = destino => {
                const i = ordenN.indexOf(norm(destino));
                return i >= 0 ? String(f.matriz[i] ?? '').trim() : '';
            };
        });
        return db;
    }

    // ------------------------------------------------------------------
    // Motor
    // ------------------------------------------------------------------
    function compara(a, op, b) {
        switch (op) {
            case '<': return a < b;
            case '<=': return a <= b;
            case '>': return a > b;
            case '>=': return a >= b;
            case '=': case '==': return a === b;
            default: return false;
        }
    }

    function generarPauta(codigo, fO, fD, dAct, dTar) {
        // Condiciones sobre la dosis actual del origen
        const code = String(codigo).replace(/\[O(<=|>=|==|<|>|=)(\d+(?:[.,]\d+)?)\]\{(.*?)\}/g,
            (_, op, v, body) => compara(dAct, op, parseFloat(v.replace(',', '.'))) ? '|' + body + '|' : '|');
        const bloques = code.split('|').map(b => b.trim()).filter(Boolean);

        const farm = { O: fO, D: fD };
        const dosis = { O: dAct, D: 0 };
        const ultimoDia = { O: 1, D: 0 };
        const eventos = [];
        let timeline = 1;
        let intervalo = 7;
        let diaSuspO = null;

        function registrar(s, dia, valor) {
            dia = Math.max(1, Math.round(dia));
            if (s === 'O') valor = Math.min(valor, dosis.O);          // el origen nunca sube
            else valor = Math.min(valor, dTar);                       // el destino nunca supera el objetivo
            if (valor === dosis[s]) return;                           // sin cambio, sin orden
            // Una sola orden por fármaco y día: la última manda
            const prev = eventos.findIndex(e => e.s === s && e.dia === dia);
            if (prev >= 0) eventos.splice(prev, 1);
            eventos.push({ s, dia, dosis: valor });
            dosis[s] = valor;
            ultimoDia[s] = Math.max(ultimoDia[s], dia);
            timeline = Math.max(timeline, dia);
            if (s === 'O' && valor === 0) diaSuspO = dia;
        }

        for (const bloque of bloques) {
            const p = bloque.split(':').map(x => x.trim());
            let diaTxt = null, s, accion, extra = '';
            if (p[0] === 'O' || p[0] === 'D') { s = p[0]; accion = p[1] || ''; extra = p[2] || ''; }
            else { diaTxt = p[0]; s = p[1]; accion = p[2] || ''; extra = p[3] || ''; }
            if (s !== 'O' && s !== 'D') continue;
            const f = farm[s];

            let dia;
            if (diaTxt === null) {
                dia = (accion === 'obj' && s === 'D' && dosis.D > 0) ? ultimoDia.D + intervalo : timeline;
            } else if (diaTxt.startsWith('d+')) {
                dia = timeline + (parseInt(diaTxt.slice(2), 10) || 0);
            } else if (diaTxt === '@O0') {
                dia = diaSuspO ?? timeline;
            } else {
                dia = parseInt(diaTxt.slice(1), 10) || timeline;
            }

            const esc_ = [...f.escalones].sort((a, b) => a - b);   // ascendente
            if (/^desc_(all|auto)$/.test(accion)) {
                const intv = Math.max(1, parseInt(extra, 10) || 7);
                intervalo = intv;
                const pasos = esc_.filter(v => v < dosis[s]).sort((a, b) => b - a);
                pasos.forEach((v, i) => registrar(s, dia + i * intv, v));
                registrar(s, dia + pasos.length * intv, 0);
            } else if (/^desc_up(_all)?$/.test(accion)) {
                const intv = Math.max(1, parseInt(extra, 10) || (accion === 'desc_up' ? 2 : 7));
                intervalo = intv;
                const pasos = esc_.filter(v => v > dosis[s] && v < dTar);
                pasos.forEach((v, i) => registrar(s, dia + i * intv, v));
                if (s === 'D') registrar(s, dia + pasos.length * intv, dTar);
            } else {
                let v;
                if (accion === 'med') v = f.med;
                else if (accion === 'obj') v = s === 'D' ? dTar : dosis.O;
                else if (accion === '0') v = 0;
                else if (accion === 'desc_last') v = esc_[0] ?? f.med;
                else v = parseFloat(accion.replace(',', '.'));
                if (isNaN(v)) continue;
                registrar(s, dia, v);
            }
        }

        // Garantías de cierre
        if (dosis.D !== dTar) registrar('D', (dosis.D > 0 ? ultimoDia.D : timeline) + 7, dTar);
        if (dosis.O !== 0) registrar('O', ultimoDia.O + 7, 0);

        eventos.sort((a, b) => a.dia - b.dia || (a.s === 'O' ? -1 : 1));
        return eventos;
    }

    function avisosPara(nOrig, nDest) {
        const o = norm(nOrig), d = norm(nDest);
        return AVISOS.filter(a => a.si(o, d));
    }

    // ------------------------------------------------------------------
    // Interfaz
    // ------------------------------------------------------------------
    const st = {
        lang: (() => { try { return localStorage.getItem(LS_KEY) === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } })(),
        db: [], sel: null, ultimo: null
    };
    const T = () => I18N[st.lang];
    const nombre = n => st.lang === 'en' ? (EN_DRUG[norm(n)] || n) : n;
    const $ = id => document.getElementById(id);

    function aplicarIdiomaPagina() {
        const t = T().page;
        document.documentElement.lang = st.lang;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const v = t[el.getAttribute('data-i18n')];
            if (typeof v === 'string') el.innerHTML = v;
        });
    }

    function opcionesDosis(f, sel) {
        return f.escalones.map(d => `<option value="${d}" ${d === sel ? 'selected' : ''}>${fmt(d)} mg</option>`).join('');
    }

    function render() {
        const t = T();
        const c = $('modalData');
        if (!c) return;
        const s = st.sel || {};
        const ops = sel => st.db.map(f => `<option value="${esc(f.nombre)}" ${f.nombre === sel ? 'selected' : ''}>${esc(nombre(f.nombre))}</option>`).join('');
        c.innerHTML = `
        <div class="calc-ui">
            <div class="calc-header">
                <h2>${t.title}</h2>
                <div class="lang-toggle">
                    <button type="button" class="lang-btn ${st.lang === 'es' ? 'active' : ''}" data-lang="es">ES</button>
                    <button type="button" class="lang-btn ${st.lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
                </div>
                <div></div>
            </div>
            <label for="sw_orig">${t.from}</label><select id="sw_orig">${ops(s.orig)}</select>
            <label for="sw_d_orig">${t.currentDose}</label><select id="sw_d_orig"></select>
            <label for="sw_dest">${t.to}</label><select id="sw_dest">${ops(s.dest)}</select>
            <label for="sw_d_target">${t.targetDose}</label><select id="sw_d_target"></select>
            <button type="button" class="btn-ejecutar" id="sw_run">${t.btn}</button>
            <div id="sw-res-box" class="res-container">
                <div id="sw-res-pauta" class="res-pauta"></div>
                <div class="disclaimer">${t.disclaimer}</div>
            </div>
        </div>`;
        actualizarDosis('orig', s.dAct);
        actualizarDosis('dest', s.dTar);
        // Al cambiar un dato se retira la pauta anterior, que ya no corresponde a lo elegido
        const ocultar = () => { st.ultimo = null; $('sw-res-box').style.display = 'none'; };
        $('sw_orig').addEventListener('change', () => { actualizarDosis('orig'); ocultar(); });
        $('sw_dest').addEventListener('change', () => { actualizarDosis('dest'); ocultar(); });
        ['sw_d_orig', 'sw_d_target'].forEach(id => $(id).addEventListener('change', ocultar));
        $('sw_run').addEventListener('click', ejecutar);
        c.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => cambiarIdioma(b.getAttribute('data-lang'))));
    }

    function actualizarDosis(tipo, sel) {
        const f = st.db.find(x => x.nombre === $(tipo === 'orig' ? 'sw_orig' : 'sw_dest').value);
        const selector = $(tipo === 'orig' ? 'sw_d_orig' : 'sw_d_target');
        if (!f || !selector) return;
        // Por defecto: dosis actual = la más alta habitual del listado; objetivo = dosis inicial habitual o,
        // si no está entre los escalones (clomipramina), el escalón inmediatamente inferior
        const inicial = f.escalones.find(v => v <= f.med) ?? f.escalones[f.escalones.length - 1];
        const def = sel ?? (tipo === 'dest' ? inicial : f.escalones[0]);
        selector.innerHTML = opcionesDosis(f, def);
    }

    function cambiarIdioma(lang) {
        if (lang !== 'es' && lang !== 'en') return;
        guardarSeleccion();
        st.lang = lang;
        try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* sin almacenamiento */ }
        aplicarIdiomaPagina();
        render();
        if (st.ultimo) ejecutar();
    }

    function guardarSeleccion() {
        if (!$('sw_orig')) return;
        st.sel = {
            orig: $('sw_orig').value, dest: $('sw_dest').value,
            dAct: parseFloat($('sw_d_orig').value), dTar: parseFloat($('sw_d_target').value)
        };
    }

    function ejecutar() {
        guardarSeleccion();
        const t = T();
        const { orig, dest, dAct, dTar } = st.sel;
        const fO = st.db.find(f => f.nombre === orig);
        const fD = st.db.find(f => f.nombre === dest);
        const box = $('sw-res-box'), out = $('sw-res-pauta');
        box.style.display = 'block';
        st.ultimo = true;
        if (!fO || !fD || fO === fD) { out.innerHTML = `<p class="sw-msg">${t.same}</p>`; return; }
        const codigo = fO.codigo(fD.nombre);
        if (!codigo || norm(codigo) === 'x') { out.innerHTML = `<p class="sw-msg">${t.noRule}</p>`; return; }

        const eventos = generarPauta(codigo, fO, fD, dAct, dTar);
        const pasos = [];
        const primeroO = eventos.find(e => e.s === 'O');
        if (primeroO && primeroO.dia > 1) pasos.push({ dia: 1, s: 'O', txt: `${t.keep} <b>${fmt(dAct)} mg</b>` });
        let prevD = 0, prevO = dAct;
        for (const e of eventos) {
            let txt;
            if (e.s === 'O') {
                txt = e.dosis === 0
                    ? `<b>${t.stop}</b>` + (e.dia > 1 ? ` <span class="sw-sub">(${t.lastDose} ${e.dia - 1})</span>` : '')
                    : `${t.reduce} <b>${fmt(e.dosis)} mg</b>`;
                prevO = e.dosis;
            } else {
                const verbo = prevD === 0 ? t.start : t.increase;
                txt = `${verbo} <b>${fmt(e.dosis)} mg</b>` + (e.dosis === dTar ? ` <span class="sw-sub">(${t.targetTag})</span>` : '');
                prevD = e.dosis;
            }
            pasos.push({ dia: e.dia, s: e.s, txt });
        }
        pasos.sort((a, b) => a.dia - b.dia || (a.s === 'O' ? -1 : 1));

        const html = pasos.map(p => `
            <div class="pauta-step">
                <div class="step-idx">${t.day} ${p.dia}</div>
                <div class="step-body"><span class="tag-farm ${p.s === 'O' ? 'tag-orig' : 'tag-dest'}">${esc(nombre(p.s === 'O' ? fO.nombre : fD.nombre))}</span><div class="step-txt">${p.txt}</div></div>
            </div>`).join('');
        const avisos = avisosPara(fO.nombre, fD.nombre);
        const avisosHtml = avisos.length
            ? `<div class="sw-avisos"><div class="sw-avisos-t"><i class="fas fa-triangle-exclamation"></i> ${t.warnTitle}</div><ul>${avisos.map(a => `<li>${a[st.lang]}</li>`).join('')}</ul></div>`
            : '';
        out.innerHTML = html + avisosHtml + `<button type="button" class="btn-copiar" id="sw_copy">${t.copy}</button>`;
        $('sw_copy').addEventListener('click', () => copiar(fO, fD, avisos));
    }

    function copiar(fO, fD, avisos) {
        const t = T();
        let txt = `AD SWITCH · PSQ AL DÍA\n${nombre(fO.nombre)} ${fmt(st.sel.dAct)} mg → ${nombre(fD.nombre)} ${fmt(st.sel.dTar)} mg\n\n`;
        document.querySelectorAll('#sw-res-pauta .pauta-step').forEach(s => {
            txt += `${s.querySelector('.step-idx').innerText}: [${s.querySelector('.tag-farm').innerText}] ${s.querySelector('.step-txt').innerText}\n`;
        });
        if (avisos.length) txt += `\n${t.warnTitle}:\n` + avisos.map(a => `- ${a[st.lang].replace(/<[^>]+>/g, '')}`).join('\n') + '\n';
        txt += `\n${t.disclaimer}`;
        const btn = $('sw_copy');
        const ok = () => { if (btn) { btn.textContent = t.copied; setTimeout(() => { btn.textContent = t.copy; }, 1800); } };
        try { navigator.clipboard.writeText(txt).then(ok, ok); } catch (e) { ok(); }
    }

    function estilos() {
        if ($('switch-styles')) return;
        const tag = document.createElement('style');
        tag.id = 'switch-styles';
        tag.textContent = `
            .calc-ui { padding: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem; }
            .calc-header { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; margin-bottom: 1.5rem; width: 100%; }
            .calc-ui h2 { margin: 0; font-weight: 800; font-size: 1.2rem; color: #2563eb; }
            .lang-toggle { display: flex; background: #f1f5f9; border-radius: 0.8rem; padding: 2px; }
            .lang-btn { padding: 4px 12px; border-radius: 0.6rem; border: none; cursor: pointer; font-size: 0.7rem; font-weight: 800; color: #64748b; background: transparent; }
            .lang-btn.active { background: white; color: #2563eb; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
            .calc-ui label { font-size: 0.7rem; font-weight: 800; text-transform: uppercase; color: #64748b; margin-top: 0.8rem; }
            .calc-ui select { width: 100%; padding: 0.9rem; border-radius: 1rem; border: 2px solid #e2e8f0; font-size: 1rem; outline: none; background: #fff; color: #0f172a; appearance: none; }
            .btn-ejecutar { margin-top: 1.5rem; padding: 1.1rem; background: #2563eb; color: white; border: none; border-radius: 1.2rem; cursor: pointer; font-weight: 900; font-size: 1.1rem; }
            .res-container { margin-top: 1.5rem; border-radius: 1.5rem; display: none; border: 1px solid #e2e8f0; background: #fff; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
            .res-pauta { padding: 1.5rem; }
            .sw-msg { text-align: center; padding: 2rem; margin: 0; color: #475569; }
            .pauta-step { display: flex; gap: 1rem; margin-bottom: 1.2rem; position: relative; }
            .pauta-step:not(:last-of-type)::after { content: ''; position: absolute; left: 21px; top: 44px; bottom: -15px; width: 2px; background: #f1f5f9; }
            .step-idx { min-width: 44px; height: 44px; padding: 0 2px; box-sizing: border-box; background: white; border: 2px solid #e2e8f0; border-radius: 50%; display: flex; align-items: center; justify-content: center; text-align: center; line-height: 1.05; font-weight: 900; font-size: 0.62rem; color: #2563eb; z-index: 1; }
            .tag-farm { font-weight: 800; font-size: 0.65rem; text-transform: uppercase; padding: 3px 8px; border-radius: 6px; display: inline-block; margin-bottom: 4px; }
            .tag-orig { background: #fee2e2; color: #b91c1c; }
            .tag-dest { background: #dcfce7; color: #15803d; }
            .step-txt { font-size: 0.95rem; line-height: 1.4; color: #1e293b; }
            .sw-sub { color: #64748b; font-size: 0.82rem; }
            .sw-avisos { margin: 0.5rem 0 1rem; padding: 1rem 1.1rem; background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; border-radius: 0.8rem; }
            .sw-avisos-t { font-weight: 800; font-size: 0.8rem; color: #92400e; margin-bottom: 0.4rem; }
            .sw-avisos ul { margin: 0; padding-left: 1.1rem; }
            .sw-avisos li { font-size: 0.85rem; line-height: 1.45; color: #78350f; margin: 0.25rem 0; }
            .disclaimer { font-size: 0.72rem; color: #64748b; padding: 1.2rem 1.5rem; border-top: 1px solid #f1f5f9; background: #f8fafc; font-style: italic; line-height: 1.5; }
            .btn-copiar { margin-top: 0.5rem; width: 100%; padding: 1rem; background: #f1f5f9; border-radius: 1rem; border: 1px solid #e2e8f0; cursor: pointer; font-weight: 800; font-size: 0.8rem; color: #475569; transition: all 0.2s; }
            .btn-copiar:hover { background: #e2e8f0; color: #1e293b; }
        `;
        document.head.appendChild(tag);
    }

    async function iniciar() {
        const c = $('modalData');
        if (!c) return;
        estilos();
        aplicarIdiomaPagina();
        try {
            const res = await fetch(`/?sheet=${SHEET_NAME}`);
            const data = await res.json();
            st.db = construirDB(data.values || []);
            if (!st.db.length) throw new Error('sin antidepresivos');
            render();
        } catch (e) {
            console.error('AD Switch: error cargando datos', e);
            c.innerHTML = `<p class="sw-msg" style="padding:4rem 2rem">${T().loadError}</p>`;
        }
    }

    window.iniciarADSwitch = iniciar;
    // Núcleo expuesto para pruebas
    window.ADSwitchCore = { construirDB, generarPauta, avisosPara, norm };
})();
