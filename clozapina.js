/**
 * Titulación de clozapina · calendario de inicio por sexo y tabaco
 * - Pauta: pestaña "clozapina" del Sheets (Maudsley Prescribing Guidelines, 15.ª ed.).
 *   Columnas: A día · B–D mujer fumadora · E–G mujer no fumadora · H–J hombre fumador
 *   · K–M hombre no fumador (cada perfil: mañana, noche, total).
 * - Monitorización: ficha técnica de Leponex (AEMPS) y Maudsley 15 (citado en
 *   Gómez-Fontenla et al., Psiquiatr Biol 2026).
 * Página bilingüe ES/EN (misma clave de idioma que el resto de herramientas).
 */
(function () {
    'use strict';

    const LS_KEY = 'psq_idioma';
    const $ = id => document.getElementById(id);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // Primera columna de cada perfil en la fila de datos (A = 0)
    const PERFILES = [
        { id: 'mujer-f', col: 1 },
        { id: 'mujer-nf', col: 4 },
        { id: 'hombre-f', col: 7 },
        { id: 'hombre-nf', col: 10 }
    ];

    const I18N = {
        es: {
            title: 'Titulación de clozapina',
            startDate: 'Fecha de inicio',
            profile: 'Sexo y tabaco',
            profiles: {
                'mujer-f': 'Mujer · fumadora',
                'mujer-nf': 'Mujer · no fumadora',
                'hombre-f': 'Hombre · fumador',
                'hombre-nf': 'Hombre · no fumador'
            },
            generate: 'Generar calendario',
            copy: 'Copiar pauta',
            copied: 'Copiada',
            copyFail: 'No se pudo copiar',
            morning: 'Mañana',
            night: 'Noche',
            total: 'Total',
            day: 'Día',
            start: 'Inicio',
            error: 'No se pudo cargar la pauta. Revisa la conexión y recarga la página.',
            monTitle: 'Monitorización del inicio',
            mon: [
                ['Neutrófilos', 'Recuento absoluto semanal durante las 18 primeras semanas. Hacerlo de inmediato si hay fiebre, dolor de garganta o úlceras orales (ficha técnica).'],
                ['Miocarditis', 'Troponina I o T, PCR y NT-proBNP durante las 8 primeras semanas, junto con el hemograma semanal (Maudsley 15). Puede ser asintomática: vigilar taquicardia y fiebre. El 80 % de los casos aparece en las 4 primeras semanas.']
            ],
            disclaimer: 'Pauta de la guía Maudsley (15.ª ed.). Ajustar la escalada a la tolerancia clínica.'
        },
        en: {
            title: 'Clozapine titration',
            startDate: 'Start date',
            profile: 'Sex and smoking',
            profiles: {
                'mujer-f': 'Woman · smoker',
                'mujer-nf': 'Woman · non-smoker',
                'hombre-f': 'Man · smoker',
                'hombre-nf': 'Man · non-smoker'
            },
            generate: 'Generate schedule',
            copy: 'Copy schedule',
            copied: 'Copied',
            copyFail: 'Could not copy',
            morning: 'Morning',
            night: 'Night',
            total: 'Total',
            day: 'Day',
            start: 'Start',
            error: 'The schedule could not be loaded. Check your connection and reload the page.',
            monTitle: 'Monitoring during initiation',
            mon: [
                ['Neutrophils', 'Absolute count weekly for the first 18 weeks. Check immediately if there is fever, sore throat or mouth ulcers (SmPC).'],
                ['Myocarditis', 'Troponin I or T, CRP and NT-proBNP during the first 8 weeks, alongside the weekly blood count (Maudsley 15). It may be asymptomatic: watch for tachycardia and fever. 80% of cases occur in the first 4 weeks.']
            ],
            disclaimer: 'Schedule from the Maudsley Guidelines (15th ed.). Adjust the titration to clinical tolerance.'
        }
    };

    // Textos estáticos de la página (id del elemento → texto)
    const PAGE = {
        es: {
            'ui-main-title': 'Titulación de clozapina',
            'ui-main-subtitle': 'Calendario de inicio según sexo y tabaco, con la monitorización de las primeras semanas.',
            'ui-c1-t': 'Pauta por sexo y tabaco',
            'ui-c1-p': 'Cuatro pautas de inicio según el efecto del sexo y del tabaco sobre el metabolismo de la clozapina.',
            'ui-c2-t': 'Calendario real',
            'ui-c2-p': 'Convierte los días de la pauta en fechas y permite copiarla para la historia clínica.',
            'ui-c3-t': 'Monitorización',
            'ui-c3-p': 'Hemograma semanal y vigilancia de miocarditis con troponina, PCR y NT-proBNP durante el inicio.',
            'ui-loading': 'Cargando pauta…',
            'ui-b-title': 'Fuentes'
        },
        en: {
            'ui-main-title': 'Clozapine titration',
            'ui-main-subtitle': 'Initiation schedule by sex and smoking status, with monitoring for the first weeks.',
            'ui-c1-t': 'Sex and smoking',
            'ui-c1-p': 'Four initiation schedules based on how sex and smoking affect clozapine metabolism.',
            'ui-c2-t': 'Real calendar',
            'ui-c2-p': 'Turns schedule days into dates and lets you copy the plan into the clinical record.',
            'ui-c3-t': 'Monitoring',
            'ui-c3-p': 'Weekly blood count and myocarditis surveillance with troponin, CRP and NT-proBNP during initiation.',
            'ui-loading': 'Loading schedule…',
            'ui-b-title': 'Sources'
        }
    };

    const st = {
        lang: (() => { try { return localStorage.getItem(LS_KEY) === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } })(),
        db: null,
        sel: { start: '', perfil: 'mujer-f' },
        generado: false
    };
    const T = () => I18N[st.lang];

    // ---------- Fechas (siempre en hora local) ----------
    const pad = n => String(n).padStart(2, '0');
    function hoyLocal() {
        const d = new Date();
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }
    function fechaLocal(iso) {
        const [y, m, d] = iso.split('-').map(Number);
        return new Date(y, m - 1, d);
    }
    function fmtFecha(d) {
        return d.toLocaleDateString(st.lang === 'es' ? 'es-ES' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    }

    // ---------- Dosis ----------
    function num(v) {
        const n = parseFloat(String(v ?? '').replace(',', '.'));
        return Number.isFinite(n) ? n : 0;
    }
    function fmtDosis(n) {
        if (!n) return '—';
        return String(Math.round(n * 100) / 100).replace('.', st.lang === 'es' ? ',' : '.') + ' mg';
    }

    function filas() {
        const p = PERFILES.find(x => x.id === st.sel.perfil) || PERFILES[0];
        return (st.db || [])
            .filter(r => Number.isFinite(parseInt(r[0], 10)))
            .map(r => ({
                dia: parseInt(r[0], 10),
                m: num(r[p.col]),
                n: num(r[p.col + 1]),
                tot: num(r[p.col + 2])
            }))
            .sort((a, b) => a.dia - b.dia);
    }

    // ---------- Interfaz ----------
    function estilos() {
        if ($('cloz-styles')) return;
        const s = document.createElement('style');
        s.id = 'cloz-styles';
        s.textContent = `
            .cloz-ui { padding: 1.4rem; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: var(--text-main); }
            .cloz-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 1.1rem; }
            #modal .cloz-head { padding-right: 3rem; } /* hueco para la X de la ventana de la portada */
            .cloz-head h2 { font-weight: 800; font-size: 1.1rem; margin: 0; }
            .lang-toggle { display: flex; background: var(--bg-alt, #f0f3f7); border-radius: 0.8rem; padding: 2px; }
            .lang-btn { padding: 4px 10px; border-radius: 0.6rem; border: none; cursor: pointer; font-size: 0.72rem; font-weight: 800; color: var(--text-muted); background: transparent; }
            .lang-btn.active { background: var(--card, #fff); color: var(--primary); box-shadow: 0 2px 4px rgba(0,0,0,0.06); }
            .cloz-form { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9rem; }
            .cloz-label { display: block; font-size: 0.72rem; font-weight: 800; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.4rem; }
            .cloz-input { width: 100%; box-sizing: border-box; padding: 0.75rem 0.9rem; border-radius: 0.8rem; border: 2px solid var(--border); background: var(--bg, #f5f7fa); color: var(--text-main); font-size: 1rem; font-weight: 600; font-family: inherit; }
            .cloz-input:focus { outline: none; border-color: var(--primary); }
            .cloz-btn { width: 100%; padding: 0.9rem; border: none; border-radius: 0.9rem; font-weight: 800; font-size: 0.9rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
            .cloz-btn-main { background: var(--primary); color: #fff; margin-top: 1rem; }
            .cloz-btn-sec { background: var(--bg-alt, #f0f3f7); color: var(--text-main); margin-top: 1rem; }
            .cloz-mon { margin-top: 1.2rem; padding: 0.9rem 1rem; border-radius: 12px; background: #fff7ed; border: 1px solid #fed7aa; color: #7c2d12; font-size: 0.85rem; line-height: 1.45; }
            .cloz-mon h3 { margin: 0 0 0.5rem; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.4px; display: flex; align-items: center; gap: 6px; }
            .cloz-mon p { margin: 0.35rem 0 0; }
            .cloz-res { margin-top: 1.5rem; }
            .cloz-res-head { font-size: 0.78rem; font-weight: 800; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 0.7rem; }
            .cloz-table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
            .cloz-table th { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.3px; color: var(--text-muted); text-align: right; padding: 0 0.5rem 0.5rem; font-weight: 800; }
            .cloz-table th:first-child, .cloz-table td:first-child { text-align: left; }
            .cloz-table td { padding: 0.55rem 0.5rem; border-top: 1px solid var(--border); text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
            .cloz-table td.cloz-dia b { display: block; font-size: 0.75rem; color: var(--primary); }
            .cloz-table td.cloz-dia span { font-size: 0.8rem; color: var(--text-muted); }
            .cloz-table td.cloz-tot { font-weight: 800; color: var(--primary); }
            .cloz-table tr.cloz-sube td.cloz-tot::after { content: '↑'; margin-left: 4px; font-size: 0.75rem; }
            .cloz-disc { font-size: 0.75rem; color: var(--text-muted); margin: 1rem 0 0; line-height: 1.4; }
            .cloz-err { padding: 2rem; text-align: center; color: var(--text-muted); font-weight: 600; }
            @media (max-width: 600px) {
                .cloz-ui { padding: 1rem; }
                .cloz-form { grid-template-columns: 1fr; }
                .cloz-table { font-size: 0.82rem; }
                .cloz-table th, .cloz-table td { padding-left: 0.3rem; padding-right: 0.3rem; }
            }
        `;
        document.head.appendChild(s);
    }

    function render() {
        const t = T();
        const c = $('modalData');
        if (!c) return;
        if (!st.db) { c.innerHTML = `<div class="cloz-err">${t.error}</div>`; return; }
        const opts = PERFILES.map(p => `<option value="${p.id}" ${p.id === st.sel.perfil ? 'selected' : ''}>${t.profiles[p.id]}</option>`).join('');
        c.innerHTML = `
        <div class="cloz-ui">
            <div class="cloz-head">
                <h2>${t.title}</h2>
                <div class="lang-toggle">
                    <button type="button" class="lang-btn ${st.lang === 'es' ? 'active' : ''}" data-lang="es">ES</button>
                    <button type="button" class="lang-btn ${st.lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
                </div>
            </div>
            <div class="cloz-form">
                <div>
                    <label class="cloz-label" for="cloz_start">${t.startDate}</label>
                    <input type="date" id="cloz_start" class="cloz-input" value="${esc(st.sel.start)}">
                </div>
                <div>
                    <label class="cloz-label" for="cloz_profile">${t.profile}</label>
                    <select id="cloz_profile" class="cloz-input">${opts}</select>
                </div>
            </div>
            <button type="button" class="cloz-btn cloz-btn-main" id="cloz_gen"><i class="fas fa-calendar-days"></i> ${t.generate}</button>

            <div class="cloz-mon">
                <h3><i class="fas fa-heart-pulse"></i> ${t.monTitle}</h3>
                ${t.mon.map(([k, v]) => `<p><b>${k}:</b> ${v}</p>`).join('')}
            </div>

            <div class="cloz-res" id="cloz_res" hidden></div>
        </div>`;

        $('cloz_start').addEventListener('change', e => { st.sel.start = e.target.value; if (st.generado) generar(); });
        $('cloz_profile').addEventListener('change', e => { st.sel.perfil = e.target.value; if (st.generado) generar(); });
        $('cloz_gen').addEventListener('click', generar);
        c.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => cambiarIdioma(b.getAttribute('data-lang'))));
        if (st.generado) generar();
    }

    function generar() {
        const t = T();
        if (!st.sel.start) { $('cloz_start').focus(); return; }
        const inicio = fechaLocal(st.sel.start);
        const fs = filas();
        let prev = 0;
        const cuerpo = fs.map(f => {
            const d = new Date(inicio);
            d.setDate(inicio.getDate() + f.dia - 1);
            const sube = f.tot > prev && f.dia > 1;
            prev = f.tot;
            return `<tr class="${sube ? 'cloz-sube' : ''}">
                <td class="cloz-dia"><b>${t.day} ${f.dia}</b><span>${fmtFecha(d)}</span></td>
                <td>${fmtDosis(f.m)}</td>
                <td>${fmtDosis(f.n)}</td>
                <td class="cloz-tot">${fmtDosis(f.tot)}</td>
            </tr>`;
        }).join('');

        const res = $('cloz_res');
        res.innerHTML = `
            <div class="cloz-res-head">${t.profiles[st.sel.perfil]} · ${t.start}: ${fmtFecha(inicio)}</div>
            <table class="cloz-table">
                <thead><tr><th></th><th>${t.morning}</th><th>${t.night}</th><th>${t.total}</th></tr></thead>
                <tbody>${cuerpo}</tbody>
            </table>
            <button type="button" class="cloz-btn cloz-btn-sec" id="cloz_copy"><i class="far fa-copy"></i> <span>${t.copy}</span></button>
            <p class="cloz-disc">${t.disclaimer}</p>`;
        res.hidden = false;
        st.generado = true;
        $('cloz_copy').addEventListener('click', copiar);
    }

    function textoPauta() {
        const t = T();
        const inicio = fechaLocal(st.sel.start);
        const lineas = [`${t.title.toUpperCase()} · ${t.profiles[st.sel.perfil]}`, `${t.start}: ${fmtFecha(inicio)}`, ''];
        filas().forEach(f => {
            const d = new Date(inicio);
            d.setDate(inicio.getDate() + f.dia - 1);
            lineas.push(`${t.day} ${f.dia} (${fmtFecha(d)}): ${t.morning.toLowerCase()} ${fmtDosis(f.m)} · ${t.night.toLowerCase()} ${fmtDosis(f.n)} · ${t.total.toLowerCase()} ${fmtDosis(f.tot)}`);
        });
        lineas.push('', `${t.monTitle}:`);
        t.mon.forEach(([k, v]) => lineas.push(`- ${k}: ${v}`));
        return lineas.join('\n');
    }

    async function copiar() {
        const t = T();
        const span = $('cloz_copy').querySelector('span');
        try {
            await navigator.clipboard.writeText(textoPauta());
            span.textContent = t.copied;
        } catch (e) {
            span.textContent = t.copyFail;
        }
        setTimeout(() => { if (span.isConnected) span.textContent = T().copy; }, 2000);
    }

    // ---------- Idioma ----------
    function aplicarIdiomaPagina() {
        document.documentElement.lang = st.lang;
        const p = PAGE[st.lang];
        Object.keys(p).forEach(id => { const el = $(id); if (el) el.textContent = p[id]; });
    }

    function cambiarIdioma(lang) {
        if ((lang !== 'es' && lang !== 'en') || lang === st.lang) return;
        st.lang = lang;
        try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* sin almacenamiento */ }
        aplicarIdiomaPagina();
        render();
    }

    async function iniciar() {
        estilos();
        aplicarIdiomaPagina();
        st.sel.start = hoyLocal();
        try {
            const r = await fetch('/?sheet=clozapina');
            const data = await r.json();
            st.db = Array.isArray(data.values) && data.values.length ? data.values : null;
        } catch (e) {
            st.db = null;
        }
        render();
    }

    // Desde la ventana de la portada: la llama ejecutarAccion() (columna G de «Hoja 1») y empieza en blanco
    window.iniciarClozapina = function () {
        st.generado = false;
        return iniciar();
    };

    // En su página propia arranca sola (la portada se reconoce por su ventana #modal)
    if (!$('modal')) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
        else iniciar();
    }
})();
