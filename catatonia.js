/**
 * Exploración de la catatonía · signos, maniobras y criterios
 * Datos: pestaña "catatonia" del Sheets.
 *   A nombre (ES, también id) · B actividad (Aumentada/Anormal/Disminuida) · D maniobra · E definición
 *   G DSM-5 (TRUE/FALSE) · H Fink y Taylor (PRIM / PRIMPLUS / SEC) · I Lohr y Wisniewski (PRIM / SEC)
 *   J nombre EN · K maniobra EN · L definición EN
 * Criterios:
 *   - DSM-5-TR: ≥ 3 de los 12 signos.
 *   - Fink y Taylor: A) inmovilidad/mutismo/estupor (PRIM) + catalepsia, obediencia automática
 *     o posturas (PRIMPLUS); o B) ≥ 2 de PRIMPLUS + SEC. Los ecofenómenos (ecolalia y
 *     ecopraxia) cuentan como un solo signo.
 *   - Lohr y Wisniewski: ≥ 1 rasgo cardinal (PRIM) + ≥ 2 secundarios (SEC).
 * Página bilingüe ES/EN (misma clave de idioma que el resto de herramientas).
 */
(function () {
    'use strict';

    const LS_KEY = 'psq_idioma';
    const $ = id => document.getElementById(id);
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // Paso de la exploración en que se busca cada signo (ids = columna A)
    const METODOS = {
        obs: ['Agitación / Excitación', 'Impulsividad', 'Combatividad', 'Muecas (Grimacing)', 'Estereotipias', 'Manierismos', 'Posturismo', 'Perseveración', 'Estupor', 'Ambitendencia', 'Mirada fija (Staring)'],
        ent: ['Ecolalia', 'Ecopraxia', 'Verbigeración', 'Obediencia automática', 'Negativismo', 'Mutismo', 'Retraimiento (Withdrawal)'],
        fis: ['Flexibilidad cérea', 'Catalepsia', 'Rigidez', 'Gegenhalten', 'Mitgehen', 'Reflejo de prensión (Grasp)']
    };
    // Ecofenómenos: un solo signo en Fink y Taylor
    const ECO = ['Ecolalia', 'Ecopraxia'];
    const ORDEN_ACT = { aum: 0, anor: 1, dism: 2, otra: 3 };
    const COLOR_ACT = { aum: 'hsl(140, 70%, 92%)', anor: 'hsl(50, 85%, 88%)', dism: 'hsl(0, 80%, 92%)', otra: 'hsl(210, 20%, 95%)' };

    const I18N = {
        es: {
            title: 'Catatonía',
            tabExp: 'Explorar',
            tabChk: 'Checklist',
            metodos: { obs: 'Observación', ent: 'Entrevista', fis: 'Examen físico' },
            act: { aum: 'Actividad aumentada', anor: 'Actividad anormal', dism: 'Actividad disminuida' },
            hint: 'Toca un signo para ver su definición y cómo explorarlo.',
            def: 'Definición',
            maneuver: 'Maniobra de exploración',
            noDef: 'Sin definición.',
            noManeuver: 'Sin datos de maniobra.',
            mark: 'Marcar como presente',
            unmark: 'Quitar de presentes',
            present: 'presentes',
            meets: 'Cumple',
            notMeets: 'No cumple',
            finkA: 'Cumple (A)',
            finkB: 'Cumple (B)',
            crit: { dsm: 'DSM-5-TR', fink: 'Fink y Taylor', lohr: 'Lohr y Wisniewski' },
            critHelp: {
                dsm: '3 o más de 12 signos',
                fink: 'A: estupor o mutismo + catalepsia, obediencia automática o posturas · B: 2 signos de la lista (ecofenómenos = 1)',
                lohr: '1 rasgo cardinal + 2 secundarios'
            },
            reset: 'Reiniciar',
            copy: 'Copiar resultado',
            copied: 'Copiado',
            copyFail: 'No se pudo copiar',
            signs: 'Signos presentes',
            none: 'ninguno',
            error: 'No se pudieron cargar los signos. Revisa la conexión y recarga la página.'
        },
        en: {
            title: 'Catatonia',
            tabExp: 'Explore',
            tabChk: 'Checklist',
            metodos: { obs: 'Observation', ent: 'Interview', fis: 'Physical examination' },
            act: { aum: 'Increased activity', anor: 'Abnormal activity', dism: 'Decreased activity' },
            hint: 'Tap a sign to see its definition and how to examine it.',
            def: 'Definition',
            maneuver: 'Examination manoeuvre',
            noDef: 'No definition.',
            noManeuver: 'No manoeuvre data.',
            mark: 'Mark as present',
            unmark: 'Remove from present',
            present: 'present',
            meets: 'Met',
            notMeets: 'Not met',
            finkA: 'Met (A)',
            finkB: 'Met (B)',
            crit: { dsm: 'DSM-5-TR', fink: 'Fink & Taylor', lohr: 'Lohr & Wisniewski' },
            critHelp: {
                dsm: '3 or more of 12 signs',
                fink: 'A: stupor or mutism + catalepsy, automatic obedience or posturing · B: 2 signs from the list (echophenomena = 1)',
                lohr: '1 cardinal + 2 secondary features'
            },
            reset: 'Reset',
            copy: 'Copy result',
            copied: 'Copied',
            copyFail: 'Could not copy',
            signs: 'Signs present',
            none: 'none',
            error: 'The signs could not be loaded. Check your connection and reload the page.'
        }
    };

    const PAGE = {
        es: {
            'ui-main-title': 'Exploración de la catatonía',
            'ui-main-subtitle': 'Signos, maniobras de exploración y criterios diagnósticos de la catatonía.',
            'ui-c1-t': 'Exploración en tres pasos',
            'ui-c1-p': 'Observación, entrevista y examen físico, con los signos que se buscan en cada paso.',
            'ui-c2-t': 'Definiciones y maniobras',
            'ui-c2-p': 'Cada signo con su definición y la forma de explorarlo o provocarlo.',
            'ui-c3-t': 'Tres sistemas de criterios',
            'ui-c3-p': 'Checklist que comprueba a la vez los criterios DSM-5-TR, Fink y Taylor y Lohr y Wisniewski.',
            'ui-loading': 'Cargando signos…',
            'ui-b-title': 'Fuentes'
        },
        en: {
            'ui-main-title': 'Catatonia examination',
            'ui-main-subtitle': 'Signs, examination manoeuvres and diagnostic criteria for catatonia.',
            'ui-c1-t': 'Three-step examination',
            'ui-c1-p': 'Observation, interview and physical examination, with the signs to look for at each step.',
            'ui-c2-t': 'Definitions and manoeuvres',
            'ui-c2-p': 'Each sign with its definition and how to examine or elicit it.',
            'ui-c3-t': 'Three sets of criteria',
            'ui-c3-p': 'A checklist that checks DSM-5-TR, Fink & Taylor and Lohr & Wisniewski criteria at once.',
            'ui-loading': 'Loading signs…',
            'ui-b-title': 'Sources'
        }
    };

    const st = {
        lang: (() => { try { return localStorage.getItem(LS_KEY) === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } })(),
        db: null,          // Map id → signo
        vista: 'exp',
        sel: null,         // signo abierto en Explorar
        marcados: new Set()
    };
    const T = () => I18N[st.lang];

    // ---------- Datos ----------
    function tipoActividad(a) {
        const s = String(a || '').toLowerCase();
        if (/aument|increas/.test(s)) return 'aum';
        if (/anormal|abnormal/.test(s)) return 'anor';
        if (/disminu|decreas/.test(s)) return 'dism';
        return 'otra';
    }

    function cargar(values) {
        const db = new Map();
        values.forEach(r => {
            const id = String(r[0] || '').trim();
            if (!id) return;
            db.set(id, {
                id,
                act: tipoActividad(r[1]),
                es: { nombre: id, expl: r[3] || '', def: r[4] || '' },
                en: { nombre: r[9] || id, expl: r[10] || '', def: r[11] || '' },
                dsm: String(r[6]).trim().toUpperCase() === 'TRUE',
                fink: String(r[7] || '').trim().toUpperCase(),
                lohr: String(r[8] || '').trim().toUpperCase()
            });
        });
        return db.size ? db : null;
    }

    // Signos de cada paso; los que no estén en el mapa van a Observación
    function signosPorMetodo() {
        const asignados = new Set(Object.values(METODOS).flat());
        const out = {};
        Object.keys(METODOS).forEach(m => {
            const ids = METODOS[m].filter(id => st.db.has(id));
            if (m === 'obs') st.db.forEach((_, id) => { if (!asignados.has(id)) ids.push(id); });
            out[m] = ids.map(id => st.db.get(id)).sort((a, b) => ORDEN_ACT[a.act] - ORDEN_ACT[b.act]);
        });
        return out;
    }

    const nombre = s => s[st.lang].nombre;

    // ---------- Criterios ----------
    function evaluar() {
        const act = [...st.marcados].map(id => st.db.get(id)).filter(Boolean);

        const nDsm = act.filter(s => s.dsm).length;

        const finkP = act.filter(s => s.fink === 'PRIM').length;
        const finkPP = act.filter(s => s.fink === 'PRIMPLUS').length;
        const listaB = new Set(act.filter(s => s.fink === 'PRIMPLUS' || s.fink === 'SEC').map(s => ECO.includes(s.id) ? 'eco' : s.id));
        const finkA = finkP >= 1 && finkPP >= 1;
        const finkB = listaB.size >= 2;

        const lP = act.filter(s => s.lohr === 'PRIM').length;
        const lS = act.filter(s => s.lohr === 'SEC').length;

        return {
            dsm: { met: nDsm >= 3, pct: Math.min(nDsm / 3, 1), txt: `${nDsm} / 3` },
            fink: {
                met: finkA || finkB,
                pct: Math.max((Math.min(finkP, 1) + Math.min(finkPP, 1)) / 2, Math.min(listaB.size, 2) / 2),
                via: finkA ? 'A' : (finkB ? 'B' : '')
            },
            lohr: { met: lP >= 1 && lS >= 2, pct: (Math.min(lP, 1) + Math.min(lS, 2)) / 3, txt: `${Math.min(lP, 1)} + ${Math.min(lS, 2)} / 1 + 2` }
        };
    }

    // ---------- Interfaz ----------
    function estilos() {
        if ($('cat-styles')) return;
        const s = document.createElement('style');
        s.id = 'cat-styles';
        s.textContent = `
            .cat-ui { padding: 1.4rem; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: var(--text-main); }
            .cat-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 1rem; }
            #modal .cat-head { padding-right: 3rem; } /* hueco para la X de la ventana de la portada */
            .cat-head h2 { font-weight: 800; font-size: 1.1rem; margin: 0; }
            .lang-toggle { display: flex; background: var(--bg-alt, #f0f3f7); border-radius: 0.8rem; padding: 2px; }
            .lang-btn { padding: 4px 10px; border-radius: 0.6rem; border: none; cursor: pointer; font-size: 0.72rem; font-weight: 800; color: var(--text-muted); background: transparent; }
            .lang-btn.active { background: var(--card, #fff); color: var(--primary); box-shadow: 0 2px 4px rgba(0,0,0,0.06); }
            .cat-tabs { display: flex; background: var(--bg-alt, #f0f3f7); border-radius: 0.9rem; padding: 3px; margin-bottom: 1.1rem; }
            .cat-tab { flex: 1; border: none; background: transparent; padding: 0.6rem; border-radius: 0.7rem; font-weight: 800; font-size: 0.85rem; color: var(--text-muted); cursor: pointer; }
            .cat-tab.active { background: var(--card, #fff); color: var(--primary); box-shadow: 0 2px 4px rgba(0,0,0,0.06); }
            .cat-count { display: inline-block; min-width: 1.4em; margin-left: 4px; padding: 0 6px; border-radius: 20px; background: var(--primary); color: #fff; font-size: 0.72rem; }
            .cat-legend { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 0.75rem; color: var(--text-muted); margin-bottom: 0.4rem; }
            .cat-legend span { display: inline-flex; align-items: center; gap: 6px; }
            .cat-legend i { width: 12px; height: 12px; border-radius: 3px; display: inline-block; border: 1px solid rgba(0,0,0,0.06); }
            .cat-hint { font-size: 0.78rem; color: var(--text-muted); margin: 0 0 1rem; }
            .cat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.8rem; }
            .cat-col h3 { font-size: 0.72rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: var(--primary); margin: 0 0 0.5rem; }
            .cat-chips { display: flex; flex-direction: column; gap: 5px; }
            .cat-chip { border: 1px solid rgba(0,0,0,0.05); border-radius: 8px; padding: 0.5rem 0.6rem; font-size: 0.85rem; text-align: left; cursor: pointer; color: #1e293b; font-family: inherit; display: flex; justify-content: space-between; align-items: center; gap: 6px; line-height: 1.25; }
            .cat-chip.sel { outline: 2px solid var(--primary); font-weight: 700; }
            .cat-chip .fa-check { color: var(--primary); font-size: 0.75rem; }
            .cat-info { margin-top: 1.1rem; padding: 1rem; border-radius: 12px; background: var(--bg-alt, #f0f3f7); border: 1px solid var(--border); scroll-margin-top: 80px; }
            .cat-info h4 { margin: 0 0 0.5rem; font-size: 1rem; color: var(--primary); }
            .cat-info .lab { display: block; font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; color: var(--text-muted); margin-bottom: 2px; }
            .cat-info p { margin: 0 0 0.7rem; font-size: 0.88rem; line-height: 1.45; }
            .cat-man { padding: 0.7rem 0.8rem; border-radius: 8px; background: #f0f4ff; border-left: 4px solid #7c3aed; margin-bottom: 0.8rem; }
            .cat-man .lab { color: #6d28d9; }
            .cat-man p { margin: 0; color: #1e293b; }
            .cat-btn { border: none; padding: 0.6rem 1rem; border-radius: 0.8rem; font-weight: 800; font-size: 0.82rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
            .cat-btn-main { background: var(--primary); color: #fff; }
            .cat-btn-sec { background: var(--bg-alt, #f0f3f7); color: var(--text-main); }
            .cat-crit { display: flex; flex-direction: column; gap: 10px; padding: 0.9rem; border-radius: 12px; background: var(--bg-alt, #f0f3f7); border: 1px solid var(--border); margin-bottom: 1rem; }
            .cat-crit-row { display: grid; grid-template-columns: 9.5rem 1fr 6.5rem; align-items: center; gap: 10px; }
            .cat-crit-name { font-size: 0.78rem; font-weight: 800; }
            .cat-crit-help { grid-column: 1 / -1; font-size: 0.72rem; color: var(--text-muted); margin-top: -6px; line-height: 1.35; }
            .cat-bar { height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }
            .cat-bar div { height: 100%; background: var(--primary); transition: width 0.3s; }
            .cat-bar.met div { background: #10b981; }
            .cat-st { font-size: 0.75rem; font-weight: 800; text-align: right; color: var(--text-muted); }
            .cat-st.met { color: #059669; }
            .cat-actions { display: flex; gap: 8px; justify-content: flex-end; margin-bottom: 1rem; }
            .cat-chk-sec { font-size: 0.72rem; font-weight: 800; color: var(--text-muted); margin: 1rem 0 0.45rem; text-transform: uppercase; letter-spacing: 0.5px; }
            .cat-chk-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
            .cat-chk { display: flex; align-items: center; gap: 8px; padding: 0.55rem; border-radius: 8px; border: 1px solid var(--border); font-size: 0.84rem; cursor: pointer; color: #1e293b; line-height: 1.25; }
            .cat-chk:has(input:checked) { outline: 2px solid var(--primary); font-weight: 700; }
            .cat-chk input { width: 17px; height: 17px; min-width: 17px; margin: 0; accent-color: var(--primary); }
            .cat-err { padding: 2rem; text-align: center; color: var(--text-muted); font-weight: 600; }
            @media (max-width: 700px) {
                .cat-ui { padding: 1rem; }
                .cat-grid { grid-template-columns: 1fr; gap: 1rem; }
                .cat-chk-grid { grid-template-columns: 1fr 1fr; }
                .cat-crit-row { grid-template-columns: 1fr 5.5rem; }
                .cat-crit-row .cat-bar { grid-column: 1 / -1; grid-row: 2; }
                .cat-crit-help { grid-row: 3; margin-top: -4px; }
            }
        `;
        document.head.appendChild(s);
    }

    function render() {
        const t = T();
        const c = $('modalData');
        if (!c) return;
        if (!st.db) { c.innerHTML = `<div class="cat-err">${t.error}</div>`; return; }
        c.innerHTML = `
        <div class="cat-ui">
            <div class="cat-head">
                <h2>${t.title}</h2>
                <div class="lang-toggle">
                    <button type="button" class="lang-btn ${st.lang === 'es' ? 'active' : ''}" data-lang="es">ES</button>
                    <button type="button" class="lang-btn ${st.lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
                </div>
            </div>
            <div class="cat-tabs" role="tablist">
                <button type="button" class="cat-tab ${st.vista === 'exp' ? 'active' : ''}" data-vista="exp" role="tab">${t.tabExp}</button>
                <button type="button" class="cat-tab ${st.vista === 'chk' ? 'active' : ''}" data-vista="chk" role="tab">${t.tabChk}<span class="cat-count" id="cat-count">${st.marcados.size}</span></button>
            </div>
            <div id="cat-body"></div>
        </div>`;
        c.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => cambiarIdioma(b.getAttribute('data-lang'))));
        c.querySelectorAll('[data-vista]').forEach(b => b.addEventListener('click', () => { st.vista = b.getAttribute('data-vista'); render(); }));
        if (st.vista === 'exp') renderExplorar(); else renderChecklist();
    }

    function renderExplorar() {
        const t = T();
        const grupos = signosPorMetodo();
        $('cat-body').innerHTML = `
            <div class="cat-legend">${['aum', 'anor', 'dism'].map(a => `<span><i style="background:${COLOR_ACT[a]}"></i>${t.act[a]}</span>`).join('')}</div>
            <p class="cat-hint">${t.hint}</p>
            <div class="cat-grid">
                ${Object.keys(grupos).map(m => `
                    <div class="cat-col">
                        <h3>${t.metodos[m]}</h3>
                        <div class="cat-chips">
                            ${grupos[m].map(s => `
                                <button type="button" class="cat-chip ${st.sel === s.id ? 'sel' : ''}" data-id="${esc(s.id)}" style="background:${COLOR_ACT[s.act]}">
                                    <span>${esc(nombre(s))}</span>${st.marcados.has(s.id) ? '<i class="fas fa-check" aria-hidden="true"></i>' : ''}
                                </button>`).join('')}
                        </div>
                    </div>`).join('')}
            </div>
            <div id="cat-info"></div>`;
        $('cat-body').querySelectorAll('.cat-chip').forEach(b => b.addEventListener('click', () => {
            st.sel = b.getAttribute('data-id');
            $('cat-body').querySelectorAll('.cat-chip').forEach(x => x.classList.toggle('sel', x === b));
            renderInfo(true);
        }));
        if (st.sel) renderInfo(false);
    }

    function renderInfo(desplazar) {
        const t = T();
        const s = st.db.get(st.sel);
        const box = $('cat-info');
        if (!s || !box) return;
        const d = s[st.lang];
        const on = st.marcados.has(s.id);
        box.className = 'cat-info';
        box.innerHTML = `
            <h4>${esc(d.nombre)}</h4>
            <span class="lab">${t.def}</span>
            <p>${esc(d.def || t.noDef)}</p>
            <div class="cat-man"><span class="lab">${t.maneuver}</span><p>${esc(d.expl || t.noManeuver)}</p></div>
            <button type="button" class="cat-btn ${on ? 'cat-btn-sec' : 'cat-btn-main'}" id="cat-mark">
                <i class="fas ${on ? 'fa-xmark' : 'fa-check'}"></i> ${on ? t.unmark : t.mark}
            </button>`;
        $('cat-mark').addEventListener('click', () => {
            if (st.marcados.has(s.id)) st.marcados.delete(s.id); else st.marcados.add(s.id);
            $('cat-count').textContent = st.marcados.size;
            const chip = $('cat-body').querySelector(`.cat-chip[data-id="${CSS.escape(s.id)}"]`);
            if (chip) chip.innerHTML = `<span>${esc(nombre(s))}</span>${st.marcados.has(s.id) ? '<i class="fas fa-check" aria-hidden="true"></i>' : ''}`;
            renderInfo(false);
        });
        if (desplazar && window.matchMedia('(max-width: 700px)').matches) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function renderChecklist() {
        const t = T();
        const grupos = signosPorMetodo();
        $('cat-body').innerHTML = `
            <div class="cat-crit">
                ${['dsm', 'fink', 'lohr'].map(k => `
                    <div class="cat-crit-row">
                        <span class="cat-crit-name">${t.crit[k]}</span>
                        <div class="cat-bar" id="bar-${k}"><div></div></div>
                        <span class="cat-st" id="st-${k}"></span>
                        <span class="cat-crit-help">${t.critHelp[k]}</span>
                    </div>`).join('')}
            </div>
            <div class="cat-actions">
                <button type="button" class="cat-btn cat-btn-sec" id="cat-reset"><i class="fas fa-rotate-left"></i> ${t.reset}</button>
                <button type="button" class="cat-btn cat-btn-main" id="cat-copy"><i class="far fa-copy"></i> <span>${t.copy}</span></button>
            </div>
            ${Object.keys(grupos).map(m => `
                <p class="cat-chk-sec">${t.metodos[m]}</p>
                <div class="cat-chk-grid">
                    ${grupos[m].map(s => `
                        <label class="cat-chk" style="background:${COLOR_ACT[s.act]}">
                            <input type="checkbox" data-id="${esc(s.id)}" ${st.marcados.has(s.id) ? 'checked' : ''}>
                            <span>${esc(nombre(s))}</span>
                        </label>`).join('')}
                </div>`).join('')}`;
        $('cat-body').querySelectorAll('input[data-id]').forEach(inp => inp.addEventListener('change', () => {
            const id = inp.getAttribute('data-id');
            if (inp.checked) st.marcados.add(id); else st.marcados.delete(id);
            actualizarCriterios();
        }));
        $('cat-reset').addEventListener('click', () => { st.marcados.clear(); renderChecklist(); });
        $('cat-copy').addEventListener('click', copiar);
        actualizarCriterios();
    }

    function actualizarCriterios() {
        const t = T();
        const r = evaluar();
        $('cat-count').textContent = st.marcados.size;
        const pinta = (k, met, pct, txt) => {
            const bar = $('bar-' + k);
            bar.classList.toggle('met', met);
            bar.firstElementChild.style.width = Math.round((met ? 1 : pct) * 100) + '%';
            const s = $('st-' + k);
            s.textContent = txt;
            s.classList.toggle('met', met);
        };
        pinta('dsm', r.dsm.met, r.dsm.pct, r.dsm.met ? `${t.meets} · ${r.dsm.txt}` : r.dsm.txt);
        pinta('fink', r.fink.met, r.fink.pct, r.fink.via === 'A' ? t.finkA : r.fink.via === 'B' ? t.finkB : t.notMeets);
        pinta('lohr', r.lohr.met, r.lohr.pct, r.lohr.met ? t.meets : t.notMeets);
    }

    function textoResultado() {
        const t = T();
        const r = evaluar();
        const grupos = signosPorMetodo();
        const nombres = Object.values(grupos).flat().filter(s => st.marcados.has(s.id)).map(nombre);
        const est = (met, extra) => (met ? t.meets : t.notMeets) + (extra ? ` (${extra})` : '');
        return [
            `${t.title.toUpperCase()}`,
            `${t.signs} (${nombres.length}): ${nombres.length ? nombres.join(', ') : t.none}`,
            `${t.crit.dsm}: ${est(r.dsm.met, r.dsm.txt)}`,
            `${t.crit.fink}: ${est(r.fink.met, r.fink.via)}`,
            `${t.crit.lohr}: ${est(r.lohr.met)}`
        ].join('\n');
    }

    async function copiar() {
        const t = T();
        const span = $('cat-copy').querySelector('span');
        try {
            await navigator.clipboard.writeText(textoResultado());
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
        try {
            const r = await fetch('/?sheet=catatonia');
            const data = await r.json();
            st.db = Array.isArray(data.values) ? cargar(data.values) : null;
        } catch (e) {
            st.db = null;
        }
        render();
    }

    // Desde la ventana de la portada: la llama ejecutarAccion() (columna G de «Hoja 1») y empieza en blanco
    window.iniciarInterfazCatatonia = function () {
        st.marcados.clear(); st.vista = 'exp'; st.sel = null;
        return iniciar();
    };

    // En su página propia arranca sola (la portada se reconoce por su ventana #modal)
    if (!$('modal')) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
        else iniciar();
    }
})();
