/**
 * Deprescripción hiperbólica v2.0 · PSQ AL DÍA © 2026
 *
 * Lee Data_Farmacocinetica: A fármaco · F familia · G escalones de retirada (mg) ·
 * H presentación líquida (concentración en mg/mL) o nota de administración (texto).
 * Funciona en su propia página (deprescripcion.html) y en el modal de la portada.
 */
(function () {
    'use strict';

    const SHEET = 'Data_Farmacocinetica';
    const COL = { NOMBRE: 0, FAMILIA: 5, ESCALONES: 6, PRESENTACION: 7 };
    const LS_KEY = 'psq_idioma';
    const CHART_SRC = '/js/vendor/chart.umd.min.js';
    const ML_MIN = 0.1;               // por debajo, el volumen es difícil de medir con precisión
    const LINEAL_SEMANAS = 8;         // comparador didáctico: retirada lineal en 2 meses

    const norm = s => String(s ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const num = s => parseFloat(String(s ?? '').trim().replace(',', '.'));

    const EN_DRUG = {
        sertralina: 'Sertraline', fluoxetina: 'Fluoxetine', paroxetina: 'Paroxetine', escitalopram: 'Escitalopram',
        citalopram: 'Citalopram', fluvoxamina: 'Fluvoxamine', duloxetina: 'Duloxetine', 'venlafaxina ir': 'Venlafaxine IR',
        vortioxetina: 'Vortioxetine', clomipramina: 'Clomipramine', mirtazapina: 'Mirtazapine', trazodona: 'Trazodone',
        diazepam: 'Diazepam', clorazepato: 'Clorazepate', lorazepam: 'Lorazepam', lormetazepam: 'Lormetazepam',
        alprazolam: 'Alprazolam', clonazepam: 'Clonazepam'
    };
    const EN_NOTA = {
        'partir comprimidos, romperlos y disolverlos, abrir capsulas, etc.': 'Split tablets, crush and dissolve them, open capsules, etc.'
    };

    const I18N = {
        es: {
            drug: 'Fármaco', dose: 'Dosis actual (mg/día)', speed: 'Intervalo entre reducciones',
            every2: 'Cada 2 semanas', every4: 'Cada 4 semanas', placeholder: 'Selecciona un fármaco…',
            dosePh: 'Introduce la dosis', thWeek: 'SEMANA', thDose: 'DOSIS', thPres: 'PRESENTACIÓN',
            week: 'Semana', wk: 'S', stop: 'Suspender', plan: 'PLAN DE REDUCCIÓN', copy: 'Copiar pauta', copied: '¡Copiada!',
            note: 'Nota', duration: 'Duración estimada', weeks: 'semanas',
            hint: 'Selecciona el fármaco e introduce la dosis actual para generar la pauta.',
            badDose: 'Introduce una dosis mayor que 0 mg.',
            aboveMax: (m, p) => `La dosis supera el escalón más alto de la tabla (${m} mg): hasta llegar a él, cada paso baja como mucho un ${p} % de la dosis anterior, la misma proporción que el primer escalón de la tabla; después sigue la tabla.`,
            pace: 'Ajusta el ritmo a la tolerancia: si aparecen síntomas de retirada, mantén la dosis o vuelve al escalón anterior hasta que se estabilicen antes de seguir bajando.',
            smallVol: m => `Los volúmenes por debajo de ${m} mL (marcados con ⚠) son difíciles de medir con precisión. Valora diluir la solución, prepararla en el momento y ajustar el volumen al factor de dilución, o consultar con farmacia.`,
            lblHiper: 'Hiperbólica (escalones)', lblLineal: 'Lineal rápida (2 meses)',
            loadError: 'No se han podido cargar los datos. Recarga la página.',
            infoBtn: '¿Qué es la deprescripción hiperbólica?', infoTitle: 'Deprescripción hiperbólica',
            infoHtml: `<p>Es un método de retirada gradual basado en la relación entre la dosis y la ocupación de receptores, pensado para reducir el riesgo de síntomas de retirada.</p>
                <ul>
                    <li><strong>Relación dosis-ocupación:</strong> la unión del fármaco a su diana no es lineal sino hiperbólica. A dosis altas los receptores están casi saturados; a dosis bajas la pendiente es máxima, y reducciones pequeñas en mg producen caídas grandes de ocupación.</li>
                    <li><strong>El problema de la reducción lineal:</strong> bajar siempre la misma cantidad de mg hace que los últimos pasos (de una dosis baja a cero) supongan una caída de ocupación mucho mayor que los primeros.</li>
                    <li><strong>Objetivo:</strong> que cada paso reduzca la ocupación en una magnitud parecida. En la práctica se consigue bajando un porcentaje de la dosis actual, con pasos en mg cada vez más pequeños a medida que se acerca a cero, y terminando en una dosis muy baja antes de suspender.</li>
                </ul>
                <p class="depre-gold"><strong>Regla de oro:</strong> cuanto menor es la dosis, mayor es la sensibilidad y más pequeños deben ser los pasos.</p>`
        },
        en: {
            drug: 'Drug', dose: 'Current dose (mg/day)', speed: 'Interval between reductions',
            every2: 'Every 2 weeks', every4: 'Every 4 weeks', placeholder: 'Select a drug…',
            dosePh: 'Enter the dose', thWeek: 'WEEK', thDose: 'DOSE', thPres: 'FORMULATION',
            week: 'Week', wk: 'W', stop: 'Stop', plan: 'TAPERING PLAN', copy: 'Copy plan', copied: 'Copied!',
            note: 'Note', duration: 'Estimated duration', weeks: 'weeks',
            hint: 'Select the drug and enter the current dose to build the plan.',
            badDose: 'Enter a dose above 0 mg.',
            aboveMax: (m, p) => `The dose is above the highest step in the table (${m} mg): until it is reached, each step reduces the previous dose by at most ${p}%, the same proportion as the first step of the table; the plan then follows the table.`,
            pace: 'Adjust the pace to tolerability: if withdrawal symptoms appear, hold the dose or go back to the previous step until they settle before reducing further.',
            smallVol: m => `Volumes below ${m} mL (marked ⚠) are hard to measure accurately. Consider diluting the solution, preparing it fresh and scaling the volume by the dilution factor, or ask the pharmacy.`,
            lblHiper: 'Hyperbolic (steps)', lblLineal: 'Fast linear (2 months)',
            loadError: 'Data could not be loaded. Please reload the page.',
            infoBtn: 'What is hyperbolic deprescribing?', infoTitle: 'Hyperbolic deprescribing',
            infoHtml: `<p>A gradual withdrawal method based on the relationship between dose and receptor occupancy, designed to reduce the risk of withdrawal symptoms.</p>
                <ul>
                    <li><strong>Dose–occupancy relationship:</strong> drug binding to its target is hyperbolic, not linear. At high doses receptors are nearly saturated; at low doses the slope is steepest, and small reductions in mg cause large drops in occupancy.</li>
                    <li><strong>The problem with linear tapering:</strong> reducing by the same number of mg each time makes the last steps (from a low dose to zero) a much larger drop in occupancy than the first ones.</li>
                    <li><strong>Goal:</strong> each step should reduce occupancy by a similar amount. In practice this means reducing by a percentage of the current dose, with ever smaller steps in mg as the dose approaches zero, ending at a very low dose before stopping.</li>
                </ul>
                <p class="depre-gold"><strong>Golden rule:</strong> the lower the dose, the greater the sensitivity and the smaller the steps should be.</p>`
        }
    };

    // Textos de la página (deprescripcion.html); en la portada no existen y no se tocan
    const PAGE = {
        es: {
            hero_t: 'Deprescripción Hiperbólica',
            hero_p: 'Pautas de reducción gradual de antidepresivos y benzodiacepinas para minimizar el riesgo de síntomas de retirada.',
            c1_t: 'Base neurobiológica', c1_p: 'Escalones basados en la ocupación de receptores, comparados con una retirada lineal rápida.',
            c2_t: 'Presentaciones líquidas', c2_p: 'Cálculo automático del volumen en mL cuando existe solución oral o gotas.',
            c3_t: '¿Cuándo usarla?', c3_p: 'Tratamientos largos, fármacos de semivida corta o antecedentes de síntomas de retirada.',
            src_h: 'Fuentes', back: 'VOLVER A HERRAMIENTAS'
        },
        en: {
            hero_t: 'Hyperbolic Deprescribing',
            hero_p: 'Gradual tapering schedules for antidepressants and benzodiazepines to minimise the risk of withdrawal symptoms.',
            c1_t: 'Neurobiological basis', c1_p: 'Steps based on receptor occupancy, compared with a fast linear withdrawal.',
            c2_t: 'Liquid formulations', c2_p: 'Automatic volume in mL when an oral solution or drops are available.',
            c3_t: 'When to use it?', c3_p: 'Long-term treatment, short half-life drugs or a history of withdrawal symptoms.',
            src_h: 'Sources', back: 'BACK TO TOOLS'
        }
    };

    const st = {
        lang: (() => { try { return localStorage.getItem(LS_KEY) === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } })(),
        db: [], chart: null, sel: { drug: '', dose: '', weeks: '4' }
    };
    const T = () => I18N[st.lang];
    const $ = id => document.getElementById(id);
    const nombre = n => st.lang === 'en' ? (EN_DRUG[norm(n)] || n) : n;
    const fmtMg = v => String(Math.round(v * 10000) / 10000).replace('.', st.lang === 'es' ? ',' : '.');
    const fmtMl = v => v.toFixed(2).replace('.', st.lang === 'es' ? ',' : '.');

    // ------------------------------------------------------------------
    // Datos
    // ------------------------------------------------------------------
    function construirDB(rows) {
        return rows.filter(r => {
            const fam = norm(r && r[COL.FAMILIA]);
            return r && r[COL.NOMBRE] && String(r[COL.ESCALONES] || '').trim() &&
                (fam.startsWith('antidepresivo') || fam.startsWith('benzodiazepina'));
        }).map(r => {
            const pres = String(r[COL.PRESENTACION] || '').trim();
            const conc = num(pres);
            return {
                nombre: String(r[COL.NOMBRE]).trim(),
                escalones: [...new Set(String(r[COL.ESCALONES]).split(',').map(num).filter(v => !isNaN(v) && v > 0))].sort((a, b) => b - a),
                conc: !isNaN(conc) && conc > 0 && /^[\d.,\s]+$/.test(pres) ? conc : null,
                nota: isNaN(conc) && pres && pres.toUpperCase() !== 'PROTECTED' ? pres : ''
            };
        }).filter(d => d.escalones.length);
    }

    // ------------------------------------------------------------------
    // Motor
    // ------------------------------------------------------------------
    function generarPlan(drug, dosis, semanas) {
        if (!drug || !(dosis > 0)) return null;
        const tabla = drug.escalones, max = tabla[0];
        const pasos = [dosis];
        let bajada = 0;
        // Por encima de la tabla no se salta de golpe al primer escalón: se baja en la misma
        // proporción que el primer paso de la tabla (redondeando hacia arriba al medio escalón),
        // para que ningún paso sea mayor, en proporción, que los de la propia tabla.
        if (dosis > max && tabla.length > 1) {
            const ratio = tabla[1] / tabla[0];
            const q = (tabla[0] - tabla[1]) / 2;
            bajada = Math.round((1 - ratio) * 100);
            let d = dosis;
            for (let i = 0; i < 100; i++) {
                let sig = Math.ceil((d * ratio) / q - 1e-9) * q;
                if (sig >= d) sig = d - q;
                if (sig <= max) break;
                pasos.push(sig);
                d = sig;
            }
        }
        pasos.push(...tabla.filter(s => s < pasos[pasos.length - 1]));
        const filas = pasos.map((mg, i) => ({ semana: i * semanas, mg, ml: drug.conc ? mg / drug.conc : null }));
        filas.push({ semana: pasos.length * semanas, mg: 0, ml: null, fin: true });
        return { filas, porEncima: dosis > max, max, bajada, duracion: pasos.length * semanas };
    }

    function linealComparada(filas, semanas) {
        const ini = filas[0].mg;
        return filas.map(f => Math.max(0, ini * (1 - f.semana / LINEAL_SEMANAS)));
    }

    // ------------------------------------------------------------------
    // Interfaz
    // ------------------------------------------------------------------
    function estilos() {
        if ($('depre-styles')) return;
        const s = document.createElement('style');
        s.id = 'depre-styles';
        s.textContent = `
            .depre-container { padding: 1.5rem; position: relative; }
            .depre-top { display: flex; gap: 6px; margin-bottom: 20px; border-bottom: 1px solid var(--border, #e2e8f0); padding-bottom: 10px; align-items: center; flex-wrap: wrap; }
            .depre-tab { padding: 6px 12px; border-radius: 8px; font-size: 0.7rem; font-weight: 800; cursor: pointer; border: 1px solid var(--border, #e2e8f0); background: var(--bg, #f8fafc); color: var(--text-muted, #64748b); }
            .depre-tab.active { background: var(--primary, #4338ca); color: #fff; border-color: var(--primary, #4338ca); }
            .depre-info-trigger { margin-left: auto; font-size: 0.7rem; font-weight: 800; color: var(--primary, #4338ca); cursor: pointer; display: flex; align-items: center; gap: 5px; background: var(--primary-light, #eef2ff); padding: 5px 12px; border-radius: 20px; border: none; }
            .depre-modal-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.4); backdrop-filter: blur(4px); z-index: 9999; align-items: center; justify-content: center; padding: 20px; }
            .depre-modal-content { background: #fff; color: #1e293b; padding: 2rem; border-radius: 1.5rem; max-width: 600px; width: 100%; position: relative; font-size: 0.85rem; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); }
            .depre-modal-content h3 { color: var(--primary, #4338ca); margin-top: 0; font-weight: 800; }
            .depre-modal-content ul { padding-left: 1.2rem; margin: 15px 0; }
            .depre-modal-content li { margin-bottom: 10px; }
            .depre-modal-close { position: absolute; top: 1rem; right: 1rem; cursor: pointer; color: #64748b; font-size: 1.2rem; background: none; border: none; }
            .depre-gold { background: var(--primary-light, #eef2ff); padding: 10px; border-radius: 10px; border-left: 4px solid var(--primary, #4338ca); font-size: 0.8rem; }
            .depre-label { font-size: 0.65rem; font-weight: 800; color: var(--text-muted, #64748b); text-transform: uppercase; margin-bottom: 5px; display: block; }
            .depre-input { width: 100%; padding: 10px; border-radius: 10px; border: 1px solid var(--border, #e2e8f0); background: var(--bg, #f8fafc); color: var(--text-main, #1e293b); font-size: 1rem; margin-bottom: 15px; box-sizing: border-box; }
            .depre-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
            @media (max-width: 480px) { .depre-grid { grid-template-columns: 1fr; gap: 0; } }
            .depre-box { padding: 12px; border-radius: 12px; font-size: 0.82rem; line-height: 1.45; margin-bottom: 12px; }
            .depre-alert { background: #fff7ed; border-left: 4px solid #f97316; color: #7c2d12; }
            .depre-note { background: var(--primary-light, #eef2ff); color: var(--primary, #4338ca); border-left: 4px solid var(--primary, #4338ca); }
            .depre-pace { background: #f8fafc; color: #475569; border-left: 4px solid #94a3b8; }
            .depre-hint { text-align: center; color: var(--text-muted, #64748b); padding: 2rem 1rem; font-size: 0.9rem; }
            .depre-chart-box { background: #fff; border-radius: 15px; border: 1px solid var(--border, #e2e8f0); padding: 10px; height: 250px; margin-bottom: 20px; }
            .depre-table-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; gap: 10px; flex-wrap: wrap; }
            .depre-dur { font-size: 0.75rem; color: var(--text-muted, #64748b); }
            .depre-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
            .depre-table th { text-align: left; padding: 10px; background: #f8fafc; font-size: 0.7rem; color: var(--text-muted, #64748b); border-bottom: 2px solid var(--border, #e2e8f0); }
            .depre-table td { padding: 10px; border-bottom: 1px solid var(--border, #e2e8f0); }
            .depre-warn { color: #c2410c; font-weight: 700; }
            .btn-copy { padding: 8px 15px; border-radius: 10px; background: var(--primary-light, #eef2ff); color: var(--primary, #4338ca); border: 1px solid var(--primary, #4338ca); font-size: 0.75rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 8px; }
            .btn-copy:hover { background: var(--primary, #4338ca); color: #fff; }
        `;
        document.head.appendChild(s);
    }

    function aplicarIdiomaPagina() {
        document.documentElement.lang = st.lang;
        const t = PAGE[st.lang];
        document.querySelectorAll('[data-depre-i18n]').forEach(el => {
            const v = t[el.getAttribute('data-depre-i18n')];
            if (typeof v === 'string') el.textContent = v;
        });
    }

    function render() {
        const t = T();
        const c = $('modalData');
        if (!c) return;
        const opts = st.db.slice().sort((a, b) => nombre(a.nombre).localeCompare(nombre(b.nombre)))
            .map(d => `<option value="${esc(d.nombre)}" ${d.nombre === st.sel.drug ? 'selected' : ''}>${esc(nombre(d.nombre))}</option>`).join('');
        c.innerHTML = `
        <div class="depre-container">
            <div class="depre-top">
                <button type="button" class="depre-tab ${st.lang === 'es' ? 'active' : ''}" data-lang="es">ES</button>
                <button type="button" class="depre-tab ${st.lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
                <button type="button" class="depre-info-trigger" id="depre-info-open"><i class="fas fa-info-circle"></i> ${t.infoBtn}</button>
            </div>
            <div id="depre-info-modal" class="depre-modal-overlay">
                <div class="depre-modal-content" role="dialog" aria-modal="true" aria-labelledby="depre-info-title">
                    <button type="button" class="depre-modal-close" id="depre-info-close" aria-label="Cerrar">&times;</button>
                    <h3 id="depre-info-title">${t.infoTitle}</h3>
                    ${t.infoHtml}
                </div>
            </div>
            <div class="depre-grid">
                <div>
                    <label class="depre-label" for="drug-select">${t.drug}</label>
                    <select id="drug-select" class="depre-input">
                        <option value="" ${st.sel.drug ? '' : 'selected'} disabled>${t.placeholder}</option>${opts}
                    </select>
                </div>
                <div>
                    <label class="depre-label" for="current-dose">${t.dose}</label>
                    <input type="number" id="current-dose" class="depre-input" min="0" step="any" inputmode="decimal" placeholder="${t.dosePh}" value="${esc(st.sel.dose)}">
                </div>
            </div>
            <label class="depre-label" for="interval-select">${t.speed}</label>
            <select id="interval-select" class="depre-input">
                <option value="2" ${st.sel.weeks === '2' ? 'selected' : ''}>${t.every2}</option>
                <option value="4" ${st.sel.weeks !== '2' ? 'selected' : ''}>${t.every4}</option>
            </select>
            <div id="depre-out"></div>
        </div>`;

        $('drug-select').addEventListener('change', e => {
            st.sel.drug = e.target.value;
            st.sel.dose = '';
            $('current-dose').value = '';
            $('current-dose').focus();
            actualizar();
        });
        $('current-dose').addEventListener('input', e => { st.sel.dose = e.target.value; actualizar(); });
        $('interval-select').addEventListener('change', e => { st.sel.weeks = e.target.value; actualizar(); });
        c.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => cambiarIdioma(b.getAttribute('data-lang'))));
        const modal = $('depre-info-modal');
        $('depre-info-open').addEventListener('click', () => { modal.style.display = 'flex'; });
        $('depre-info-close').addEventListener('click', () => { modal.style.display = 'none'; });
        modal.addEventListener('click', e => { if (e.target === modal) modal.style.display = 'none'; });
        actualizar();
    }

    function actualizar() {
        const t = T();
        const out = $('depre-out');
        if (!out) return;
        if (st.chart) { st.chart.destroy(); st.chart = null; }
        const drug = st.db.find(d => d.nombre === st.sel.drug);
        const dosisTxt = String(st.sel.dose).trim();
        if (!drug || dosisTxt === '') { out.innerHTML = `<p class="depre-hint">${t.hint}</p>`; return; }
        const dosis = num(dosisTxt);
        if (!(dosis > 0)) { out.innerHTML = `<div class="depre-box depre-alert"><i class="fas fa-exclamation-triangle"></i> ${t.badDose}</div>`; return; }

        const semanas = st.sel.weeks === '2' ? 2 : 4;
        const plan = generarPlan(drug, dosis, semanas);
        const hayPequenos = plan.filas.some(f => f.ml !== null && f.ml < ML_MIN);
        const notaTxt = drug.nota ? (st.lang === 'en' ? (EN_NOTA[norm(drug.nota)] || drug.nota) : drug.nota) : '';

        const filasHtml = plan.filas.map((f, i) => {
            let pres = '—';
            if (f.fin) pres = t.stop;
            else if (f.ml !== null) pres = f.ml < ML_MIN ? `<span class="depre-warn">${fmtMl(f.ml)} mL ⚠</span>` : `${fmtMl(f.ml)} mL`;
            else if (notaTxt && i === 0) pres = `${t.note} ↓`;
            return `<tr><td>${t.week} ${f.semana}</td><td><b>${f.fin ? '0' : fmtMg(f.mg)} mg</b></td><td>${pres}</td></tr>`;
        }).join('');

        out.innerHTML = `
            ${plan.porEncima ? `<div class="depre-box depre-alert"><i class="fas fa-exclamation-triangle"></i> ${t.aboveMax(fmtMg(plan.max), plan.bajada)}</div>` : ''}
            <div class="depre-chart-box"><canvas id="taperChart" aria-label="${t.plan}"></canvas></div>
            <div class="depre-table-header">
                <span class="depre-label" style="margin:0">${t.plan} · <span class="depre-dur">${t.duration}: ${plan.duracion} ${t.weeks}</span></span>
                <button type="button" class="btn-copy" id="depre-copy"><i class="far fa-copy"></i> ${t.copy}</button>
            </div>
            <table class="depre-table">
                <thead><tr><th>${t.thWeek}</th><th>${t.thDose}</th><th>${t.thPres}</th></tr></thead>
                <tbody id="plan-body">${filasHtml}</tbody>
            </table>
            <div style="margin-top:14px">
                ${notaTxt ? `<div class="depre-box depre-note"><i class="fas fa-info-circle"></i> ${t.note}: ${esc(notaTxt)}</div>` : ''}
                ${hayPequenos ? `<div class="depre-box depre-alert"><i class="fas fa-eye-dropper"></i> ${t.smallVol(fmtMl(ML_MIN))}</div>` : ''}
                <div class="depre-box depre-pace"><i class="fas fa-user-clock"></i> ${t.pace}</div>
            </div>`;

        $('depre-copy').addEventListener('click', () => copiar(drug, dosis, semanas, plan, notaTxt, hayPequenos));
        dibujar(plan, semanas);
    }

    async function asegurarChart() {
        if (window.Chart) return true;
        try {
            await new Promise((res, rej) => {
                const s = document.createElement('script');
                s.src = CHART_SRC; s.onload = res; s.onerror = rej;
                document.head.appendChild(s);
            });
            return !!window.Chart;
        } catch (e) { return false; }
    }

    async function dibujar(plan, semanas) {
        const t = T();
        if (!(await asegurarChart())) { const b = document.querySelector('.depre-chart-box'); if (b) b.style.display = 'none'; return; }
        const cv = $('taperChart');
        if (!cv) return;
        if (st.chart) st.chart.destroy();
        const labels = plan.filas.map(f => `${t.wk}${f.semana}`);
        const hiper = plan.filas.map(f => f.mg);
        const lineal = linealComparada(plan.filas, semanas);
        const fmt = v => `${fmtMg(Math.round(v * 1000) / 1000)} mg`;
        st.chart = new window.Chart(cv.getContext('2d'), {
            type: 'line',
            data: {
                labels,
                datasets: [
                    { label: t.lblHiper, data: hiper, borderColor: '#4338ca', backgroundColor: 'rgba(67, 56, 202, 0.06)', fill: true, stepped: 'before', pointRadius: 3 },
                    { label: t.lblLineal, data: lineal, borderColor: '#ec4899', borderDash: [5, 5], pointRadius: 0, tension: 0, fill: false }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false, animation: false,
                plugins: {
                    legend: { labels: { font: { size: 10, weight: '800' } } },
                    tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmt(c.raw)}` } }
                },
                scales: { y: { beginAtZero: true, title: { display: true, text: 'mg' } }, x: { ticks: { font: { size: 9 } } } }
            }
        });
    }

    function copiar(drug, dosis, semanas, plan, notaTxt, hayPequenos) {
        const t = T();
        let txt = `${t.plan}: ${nombre(drug.nombre)} ${fmtMg(dosis)} mg · ${semanas === 2 ? t.every2 : t.every4}\n--------------------------\n`;
        plan.filas.forEach(f => {
            const extra = f.fin ? ` (${t.stop})` : (f.ml !== null ? ` (${fmtMl(f.ml)} mL${f.ml < ML_MIN ? ' ⚠' : ''})` : '');
            txt += `${t.week} ${f.semana}: ${f.fin ? '0' : fmtMg(f.mg)} mg${extra}\n`;
        });
        txt += `\n${t.duration}: ${plan.duracion} ${t.weeks}\n`;
        if (plan.porEncima) txt += `\n${t.aboveMax(fmtMg(plan.max), plan.bajada)}\n`;
        if (notaTxt) txt += `\n${t.note}: ${notaTxt}\n`;
        if (hayPequenos) txt += `\n${t.smallVol(fmtMl(ML_MIN))}\n`;
        txt += `\n${t.pace}\n\nThe Maudsley Deprescribing Guidelines (Horowitz & Taylor, 2024) · psqaldia.com`;
        const btn = $('depre-copy');
        const ok = () => { if (btn) { btn.innerHTML = `<i class="fas fa-check"></i> ${t.copied}`; setTimeout(() => { btn.innerHTML = `<i class="far fa-copy"></i> ${t.copy}`; }, 1800); } };
        try { navigator.clipboard.writeText(txt).then(ok, ok); } catch (e) { ok(); }
    }

    function cambiarIdioma(lang) {
        if (lang !== 'es' && lang !== 'en') return;
        st.lang = lang;
        try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* sin almacenamiento */ }
        aplicarIdiomaPagina();
        render();
    }

    async function iniciar() {
        const c = $('modalData');
        if (!c) return;
        estilos();
        aplicarIdiomaPagina();
        if (!st.db.length) {
            try {
                const res = await fetch(`/?sheet=${SHEET}`);
                const data = await res.json();
                st.db = construirDB(data.values || []);
                if (!st.db.length) throw new Error('sin datos');
            } catch (e) {
                console.error('Deprescripción: error cargando datos', e);
                c.innerHTML = `<p class="depre-hint">${T().loadError}</p>`;
                return;
            }
        }
        render();
        asegurarChart();
    }

    window.iniciarDeprescripcion = iniciar;
    window.DeprescripcionCore = { construirDB, generarPlan, linealComparada };
})();
