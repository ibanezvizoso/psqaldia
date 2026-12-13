/**
 * Síndrome serotoninérgico (SS) o síndrome neuroléptico maligno (SNM)
 * Datos: pestaña "SSSNM" del Sheets.
 *   A id · B etiqueta · C categoría · D mayor Levenson (TRUE/FALSE) · E menor Levenson (TRUE/FALSE) · F ruta Hunter
 * Criterios:
 *   - Hunter (Dunkley et al., QJM 2003, figura 2), en presencia de un serotoninérgico:
 *     1 clonus espontáneo · 2 clonus inducible + (agitación o diaforesis) · 3 clonus ocular + (agitación o diaforesis)
 *     · 4 temblor + hiperreflexia · 5 hipertonía + temperatura > 38 °C + (clonus ocular o inducible).
 *     Gravedad: temperatura ≥ 38,5 °C y/o hipertonía marcada (sobre todo troncal).
 *   - Levenson (Am J Psychiatry 1985): 3 mayores, o 2 mayores + 4 menores.
 *   - Tabla diferencial: Boyer y Shannon, N Engl J Med 2005, tabla 2.
 * Página bilingüe ES/EN (misma clave de idioma que el resto de herramientas).
 */
(function () {
    'use strict';

    const LS_KEY = 'psq_idioma';
    const $ = id => document.getElementById(id);
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // Orden de las categorías de la columna C
    const CATS = ['Antecedente', 'Motor', 'Autonómico', 'Mental', 'Laboratorio'];
    // Ítems que usa Hunter (para la etiqueta "H")
    const HUNTER_IDS = ['exp_serot', 'clonus_esp', 'clonus_ind', 'clonus_ocu', 'agitacion', 'diaforesis', 'temblor', 'hiperreflexia', 'rigidez', 'fiebre'];

    const I18N = {
        es: {
            title: 'SS o SNM',
            cats: { Antecedente: 'Antecedente', Motor: 'Motor', 'Autonómico': 'Autonómico', Mental: 'Estado mental', Laboratorio: 'Laboratorio', Otros: 'Otros' },
            labels: {
                exp_serot: 'Exposición reciente a serotoninérgicos',
                exp_dopa: 'Exposición a antagonistas dopaminérgicos',
                fiebre: 'Fiebre (> 38 °C)',
                rigidez: 'Hipertonía / rigidez',
                cpk: 'Elevación de CPK',
                clonus_esp: 'Clonus espontáneo',
                clonus_ind: 'Clonus inducible',
                clonus_ocu: 'Clonus ocular',
                agitacion: 'Agitación',
                diaforesis: 'Diaforesis',
                temblor: 'Temblor',
                hiperreflexia: 'Hiperreflexia',
                conciencia: 'Alteración de la conciencia',
                taquicardia: 'Taquicardia',
                ta_anormal: 'Presión arterial anormal',
                taquipnea: 'Taquipnea',
                leucocitos: 'Leucocitosis'
            },
            tagMayor: 'L mayor',
            tagMenor: 'L menor',
            hunter: 'Hunter · síndrome serotoninérgico',
            levenson: 'Levenson · neuroléptico maligno',
            meets: 'Cumple',
            notMeets: 'No cumple',
            rule: n => `regla ${n}`,
            rules: {
                1: 'clonus espontáneo',
                2: 'clonus inducible + agitación o diaforesis',
                3: 'clonus ocular + agitación o diaforesis',
                4: 'temblor + hiperreflexia',
                5: 'hipertonía + fiebre > 38 °C + clonus ocular o inducible'
            },
            noExp: 'Los signos cumplen una regla, pero Hunter exige exposición a un serotoninérgico.',
            lev3: '3 criterios mayores',
            lev24: '2 mayores + 4 menores',
            levCount: (M, m) => `${M} ${M === 1 ? 'mayor' : 'mayores'} · ${m} ${m === 1 ? 'menor' : 'menores'}`,
            levNoExp: 'Confirma la exposición a un antagonista dopaminérgico.',
            severe: '<b>Gravedad:</b> con temperatura ≥ 38,5 °C o hipertonía marcada (sobre todo troncal), la toxicidad serotoninérgica es grave y puede progresar a compromiso respiratorio: requiere intervención urgente.',
            both: 'Cumple los dos sistemas de criterios: compara la exposición, el tiempo de inicio y la exploración neuromuscular en la tabla.',
            reset: 'Reiniciar',
            copy: 'Copiar resultado',
            copied: 'Copiado',
            copyFail: 'No se pudo copiar',
            signs: 'Signos presentes',
            none: 'ninguno',
            diffTitle: 'Rasgos diferenciales',
            diffNote: 'Cuadros graves. Boyer y Shannon, N Engl J Med 2005 (tabla 2).',
            diffHead: ['', 'Serotoninérgico', 'Neuroléptico maligno'],
            diff: [
                ['Fármaco', 'Proserotoninérgico', 'Antagonista dopaminérgico'],
                ['Inicio', '< 12 h', '1–3 días'],
                ['Movimiento', 'Hipercinesia', 'Bradicinesia'],
                ['Tono', 'Aumentado, de predominio en miembros inferiores', 'Rigidez en tubo de plomo en todos los grupos musculares'],
                ['Reflejos', 'Hiperreflexia, clonus (salvo si los enmascara la hipertonía)', 'Bradirreflexia'],
                ['Pupilas', 'Midriasis', 'Normales'],
                ['Piel', 'Diaforesis', 'Palidez, diaforesis'],
                ['Ruidos intestinales', 'Hiperactivos', 'Normales o disminuidos'],
                ['Estado mental', 'Agitación, coma', 'Estupor, mutismo alerta, coma']
            ],
            error: 'No se pudieron cargar los criterios. Revisa la conexión y recarga la página.'
        },
        en: {
            title: 'SS or NMS',
            cats: { Antecedente: 'History', Motor: 'Motor', 'Autonómico': 'Autonomic', Mental: 'Mental status', Laboratorio: 'Laboratory', Otros: 'Other' },
            labels: {
                exp_serot: 'Recent exposure to serotonergic drugs',
                exp_dopa: 'Exposure to dopamine antagonists',
                fiebre: 'Fever (> 38 °C)',
                rigidez: 'Hypertonia / rigidity',
                cpk: 'Raised CK',
                clonus_esp: 'Spontaneous clonus',
                clonus_ind: 'Inducible clonus',
                clonus_ocu: 'Ocular clonus',
                agitacion: 'Agitation',
                diaforesis: 'Diaphoresis',
                temblor: 'Tremor',
                hiperreflexia: 'Hyperreflexia',
                conciencia: 'Altered consciousness',
                taquicardia: 'Tachycardia',
                ta_anormal: 'Abnormal blood pressure',
                taquipnea: 'Tachypnoea',
                leucocitos: 'Leucocytosis'
            },
            tagMayor: 'L major',
            tagMenor: 'L minor',
            hunter: 'Hunter · serotonin syndrome',
            levenson: 'Levenson · neuroleptic malignant syndrome',
            meets: 'Met',
            notMeets: 'Not met',
            rule: n => `rule ${n}`,
            rules: {
                1: 'spontaneous clonus',
                2: 'inducible clonus + agitation or diaphoresis',
                3: 'ocular clonus + agitation or diaphoresis',
                4: 'tremor + hyperreflexia',
                5: 'hypertonia + fever > 38 °C + ocular or inducible clonus'
            },
            noExp: 'The signs meet a rule, but Hunter requires exposure to a serotonergic agent.',
            lev3: '3 major criteria',
            lev24: '2 major + 4 minor',
            levCount: (M, m) => `${M} major · ${m} minor`,
            levNoExp: 'Confirm exposure to a dopamine antagonist.',
            severe: '<b>Severity:</b> with temperature ≥ 38.5 °C or marked (especially truncal) hypertonia, serotonin toxicity is severe and may progress to respiratory compromise: urgent intervention is needed.',
            both: 'Both sets of criteria are met: compare exposure, time of onset and neuromuscular examination in the table.',
            reset: 'Reset',
            copy: 'Copy result',
            copied: 'Copied',
            copyFail: 'Could not copy',
            signs: 'Signs present',
            none: 'none',
            diffTitle: 'Distinguishing features',
            diffNote: 'Severe cases. Boyer & Shannon, N Engl J Med 2005 (table 2).',
            diffHead: ['', 'Serotonin syndrome', 'NMS'],
            diff: [
                ['Drug', 'Proserotonergic', 'Dopamine antagonist'],
                ['Onset', '< 12 h', '1–3 days'],
                ['Movement', 'Hyperkinesia', 'Bradykinesia'],
                ['Tone', 'Increased, predominantly in lower limbs', '“Lead-pipe” rigidity in all muscle groups'],
                ['Reflexes', 'Hyperreflexia, clonus (unless masked by increased tone)', 'Bradyreflexia'],
                ['Pupils', 'Mydriasis', 'Normal'],
                ['Skin', 'Diaphoresis', 'Pallor, diaphoresis'],
                ['Bowel sounds', 'Hyperactive', 'Normal or decreased'],
                ['Mental status', 'Agitation, coma', 'Stupor, alert mutism, coma']
            ],
            error: 'The criteria could not be loaded. Check your connection and reload the page.'
        }
    };

    const PAGE = {
        es: {
            'ui-main-title': 'Síndrome serotoninérgico o neuroléptico maligno',
            'ui-main-subtitle': 'Criterios diagnósticos de cada cuadro y rasgos clínicos que los diferencian.',
            'ui-c1-t': 'Criterios de Hunter',
            'ui-c1-p': 'Reglas de decisión para la toxicidad serotoninérgica, con aviso de gravedad.',
            'ui-c2-t': 'Criterios de Levenson',
            'ui-c2-p': 'Criterios mayores y menores del síndrome neuroléptico maligno.',
            'ui-c3-t': 'Rasgos diferenciales',
            'ui-c3-p': 'Inicio, pupilas, tono, reflejos y estado mental de cada cuadro, cara a cara.',
            'ui-loading': 'Cargando criterios…',
            'ui-b-title': 'Fuentes'
        },
        en: {
            'ui-main-title': 'Serotonin syndrome or neuroleptic malignant syndrome',
            'ui-main-subtitle': 'Diagnostic criteria for each syndrome and the clinical features that tell them apart.',
            'ui-c1-t': 'Hunter criteria',
            'ui-c1-p': 'Decision rules for serotonin toxicity, with a severity warning.',
            'ui-c2-t': 'Levenson criteria',
            'ui-c2-p': 'Major and minor criteria for neuroleptic malignant syndrome.',
            'ui-c3-t': 'Distinguishing features',
            'ui-c3-p': 'Onset, pupils, tone, reflexes and mental status of each syndrome, side by side.',
            'ui-loading': 'Loading criteria…',
            'ui-b-title': 'Sources'
        }
    };

    const st = {
        lang: (() => { try { return localStorage.getItem(LS_KEY) === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } })(),
        db: null,
        marcados: new Set()
    };
    const T = () => I18N[st.lang];
    const etiqueta = s => T().labels[s.id] || s.label;
    const on = id => st.marcados.has(id);

    // ---------- Criterios ----------
    function hunterRegla() {
        if (on('clonus_esp')) return 1;
        if (on('clonus_ind') && (on('agitacion') || on('diaforesis'))) return 2;
        if (on('clonus_ocu') && (on('agitacion') || on('diaforesis'))) return 3;
        if (on('temblor') && on('hiperreflexia')) return 4;
        if (on('rigidez') && on('fiebre') && (on('clonus_ocu') || on('clonus_ind'))) return 5;
        return 0;
    }

    function evaluar() {
        const regla = hunterRegla();
        const exp = on('exp_serot');
        const act = st.db.filter(s => on(s.id));
        const M = act.filter(s => s.esMayor).length;
        const m = act.filter(s => s.esMenor).length;
        const lev = M >= 3 ? 'lev3' : (M >= 2 && m >= 4 ? 'lev24' : '');
        const hayDopa = st.db.some(s => s.id === 'exp_dopa');
        return {
            hunter: { met: exp && regla > 0, regla, sinExp: !exp && regla > 0 },
            levenson: { met: !!lev, via: lev, M, m, sinExp: !!lev && hayDopa && !on('exp_dopa') },
            grave: exp && regla > 0 && (on('rigidez') || on('fiebre'))
        };
    }

    // ---------- Interfaz ----------
    function estilos() {
        if ($('ss-styles')) return;
        const s = document.createElement('style');
        s.id = 'ss-styles';
        s.textContent = `
            .ss-ui { padding: 1.4rem; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: var(--text-main); }
            .ss-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 1rem; }
            .ss-head h2 { font-weight: 800; font-size: 1.1rem; margin: 0; }
            .lang-toggle { display: flex; background: var(--bg-alt, #f0f3f7); border-radius: 0.8rem; padding: 2px; }
            .lang-btn { padding: 4px 10px; border-radius: 0.6rem; border: none; cursor: pointer; font-size: 0.72rem; font-weight: 800; color: var(--text-muted); background: transparent; }
            .lang-btn.active { background: var(--card, #fff); color: var(--primary); box-shadow: 0 2px 4px rgba(0,0,0,0.06); }
            .ss-res { display: grid; grid-template-columns: 1fr 1fr; gap: 0.7rem; }
            .ss-card { border-radius: 12px; padding: 0.8rem 0.9rem; border: 1px solid var(--border); background: var(--bg-alt, #f0f3f7); }
            .ss-card h3 { margin: 0 0 0.3rem; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.4px; color: var(--text-muted); font-weight: 800; }
            .ss-card .ss-st { font-size: 1rem; font-weight: 800; }
            .ss-card .ss-det { font-size: 0.8rem; color: var(--text-muted); margin-top: 2px; line-height: 1.35; }
            .ss-card.ss-ss.met { background: #e0f2fe; border-color: #7dd3fc; }
            .ss-card.ss-ss.met .ss-st { color: #0369a1; }
            .ss-card.ss-nms.met { background: #fef9c3; border-color: #fde047; }
            .ss-card.ss-nms.met .ss-st { color: #a16207; }
            .ss-note { font-size: 0.8rem; margin-top: 0.4rem; color: #92400e; line-height: 1.35; }
            .ss-alert { margin-top: 0.8rem; padding: 0.75rem 0.9rem; border-radius: 12px; font-size: 0.84rem; line-height: 1.45; }
            .ss-alert.grave { background: #ffe4e6; border: 1px solid #fda4af; color: #9f1239; }
            .ss-alert.both { background: #f1f5f9; border: 1px solid var(--border); color: #334155; }
            .ss-actions { display: flex; gap: 8px; justify-content: flex-end; margin: 0.9rem 0 0.2rem; }
            .ss-btn { border: none; padding: 0.6rem 1rem; border-radius: 0.8rem; font-weight: 800; font-size: 0.82rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
            .ss-btn-main { background: var(--primary); color: #fff; }
            .ss-btn-sec { background: var(--bg-alt, #f0f3f7); color: var(--text-main); }
            .ss-sec { font-size: 0.72rem; font-weight: 800; color: var(--text-muted); margin: 1.1rem 0 0.45rem; text-transform: uppercase; letter-spacing: 0.5px; }
            .ss-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
            .ss-chk { display: flex; align-items: center; gap: 8px; padding: 0.55rem; border-radius: 8px; border: 1px solid var(--border); background: var(--bg, #f5f7fa); font-size: 0.85rem; cursor: pointer; line-height: 1.25; }
            .ss-chk:has(input:checked) { border-color: var(--primary); background: var(--primary-light); font-weight: 700; }
            .ss-chk input { width: 17px; height: 17px; min-width: 17px; margin: 0; accent-color: var(--primary); }
            .ss-chk .ss-txt { flex: 1; }
            .ss-tags { display: flex; gap: 3px; flex-wrap: wrap; justify-content: flex-end; }
            .ss-tag { font-size: 0.6rem; font-weight: 800; padding: 1px 5px; border-radius: 4px; white-space: nowrap; }
            .ss-tag.h { background: #e0f2fe; color: #0369a1; }
            .ss-tag.l { background: #fef9c3; color: #a16207; }
            .ss-diff { margin-top: 1.6rem; }
            .ss-diff h3 { font-size: 0.95rem; margin: 0 0 0.6rem; }
            .ss-table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
            .ss-table th { text-align: left; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.3px; padding: 0.4rem; color: var(--text-muted); }
            .ss-table th:nth-child(2) { color: #0369a1; }
            .ss-table th:nth-child(3) { color: #a16207; }
            .ss-table td { padding: 0.5rem 0.4rem; border-top: 1px solid var(--border); vertical-align: top; line-height: 1.35; }
            .ss-table td:first-child { font-weight: 700; color: var(--text-muted); width: 26%; }
            .ss-small { font-size: 0.74rem; color: var(--text-muted); margin: 0.5rem 0 0; }
            .ss-err { padding: 2rem; text-align: center; color: var(--text-muted); font-weight: 600; }
            @media (max-width: 700px) {
                .ss-ui { padding: 1rem; }
                .ss-res { grid-template-columns: 1fr; }
                .ss-grid { grid-template-columns: 1fr; }
                .ss-table { font-size: 0.8rem; }
            }
        `;
        document.head.appendChild(s);
    }

    function grupos() {
        const out = {};
        st.db.forEach(s => {
            const c = CATS.includes(s.cat) ? s.cat : 'Otros';
            (out[c] = out[c] || []).push(s);
        });
        return [...CATS, 'Otros'].filter(c => out[c]).map(c => [c, out[c]]);
    }

    function tags(s) {
        const t = T();
        const out = [];
        if (HUNTER_IDS.includes(s.id)) out.push('<span class="ss-tag h">H</span>');
        if (s.esMayor) out.push(`<span class="ss-tag l">${t.tagMayor}</span>`);
        if (s.esMenor) out.push(`<span class="ss-tag l">${t.tagMenor}</span>`);
        return out.join('');
    }

    function render() {
        const t = T();
        const c = $('modalData');
        if (!c) return;
        if (!st.db) { c.innerHTML = `<div class="ss-err">${t.error}</div>`; return; }
        c.innerHTML = `
        <div class="ss-ui">
            <div class="ss-head">
                <h2>${t.title}</h2>
                <div class="lang-toggle">
                    <button type="button" class="lang-btn ${st.lang === 'es' ? 'active' : ''}" data-lang="es">ES</button>
                    <button type="button" class="lang-btn ${st.lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
                </div>
            </div>

            <div class="ss-res">
                <div class="ss-card ss-ss" id="card-ss"><h3>${t.hunter}</h3><div class="ss-st" id="st-ss"></div><div class="ss-det" id="det-ss"></div><div class="ss-note" id="note-ss" hidden></div></div>
                <div class="ss-card ss-nms" id="card-nms"><h3>${t.levenson}</h3><div class="ss-st" id="st-nms"></div><div class="ss-det" id="det-nms"></div><div class="ss-note" id="note-nms" hidden></div></div>
            </div>
            <div class="ss-alert grave" id="alert-grave" hidden>${t.severe}</div>
            <div class="ss-alert both" id="alert-both" hidden>${t.both}</div>

            <div class="ss-actions">
                <button type="button" class="ss-btn ss-btn-sec" id="ss-reset"><i class="fas fa-rotate-left"></i> ${t.reset}</button>
                <button type="button" class="ss-btn ss-btn-main" id="ss-copy"><i class="far fa-copy"></i> <span>${t.copy}</span></button>
            </div>

            ${grupos().map(([cat, items]) => `
                <p class="ss-sec">${t.cats[cat] || cat}</p>
                <div class="ss-grid">
                    ${items.map(s => `
                        <label class="ss-chk">
                            <input type="checkbox" data-id="${esc(s.id)}" ${on(s.id) ? 'checked' : ''}>
                            <span class="ss-txt">${esc(etiqueta(s))}</span>
                            <span class="ss-tags">${tags(s)}</span>
                        </label>`).join('')}
                </div>`).join('')}

            <div class="ss-diff">
                <h3>${t.diffTitle}</h3>
                <table class="ss-table">
                    <thead><tr>${t.diffHead.map(h => `<th>${h}</th>`).join('')}</tr></thead>
                    <tbody>${t.diff.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody>
                </table>
                <p class="ss-small">${t.diffNote}</p>
            </div>
        </div>`;

        c.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => cambiarIdioma(b.getAttribute('data-lang'))));
        c.querySelectorAll('input[data-id]').forEach(inp => inp.addEventListener('change', () => {
            const id = inp.getAttribute('data-id');
            if (inp.checked) st.marcados.add(id); else st.marcados.delete(id);
            actualizar();
        }));
        $('ss-reset').addEventListener('click', () => { st.marcados.clear(); render(); });
        $('ss-copy').addEventListener('click', copiar);
        actualizar();
    }

    function textos(r) {
        const t = T();
        return {
            ssEstado: r.hunter.met ? `${t.meets} · ${t.rule(r.hunter.regla)}` : t.notMeets,
            ssDet: r.hunter.regla ? t.rules[r.hunter.regla] : '',
            nmsEstado: r.levenson.met ? t.meets : t.notMeets,
            nmsDet: r.levenson.met ? t[r.levenson.via] : t.levCount(r.levenson.M, r.levenson.m)
        };
    }

    function actualizar() {
        const t = T();
        const r = evaluar();
        const x = textos(r);
        $('card-ss').classList.toggle('met', r.hunter.met);
        $('st-ss').textContent = x.ssEstado;
        $('det-ss').textContent = x.ssDet;
        $('note-ss').hidden = !r.hunter.sinExp;
        $('note-ss').textContent = t.noExp;
        $('card-nms').classList.toggle('met', r.levenson.met);
        $('st-nms').textContent = x.nmsEstado;
        $('det-nms').textContent = x.nmsDet;
        $('note-nms').hidden = !r.levenson.sinExp;
        $('note-nms').textContent = t.levNoExp;
        $('alert-grave').hidden = !r.grave;
        $('alert-both').hidden = !(r.hunter.met && r.levenson.met);
    }

    function textoResultado() {
        const t = T();
        const r = evaluar();
        const x = textos(r);
        const signos = st.db.filter(s => on(s.id)).map(etiqueta);
        const lineas = [
            t.title.toUpperCase(),
            `${t.signs} (${signos.length}): ${signos.length ? signos.join(', ') : t.none}`,
            `${t.hunter}: ${x.ssEstado}${x.ssDet && r.hunter.met ? ` (${x.ssDet})` : ''}`,
            `${t.levenson}: ${x.nmsEstado} (${x.nmsDet})`
        ];
        if (r.grave) lineas.push(t.severe.replace(/<[^>]+>/g, ''));
        return lineas.join('\n');
    }

    async function copiar() {
        const t = T();
        const span = $('ss-copy').querySelector('span');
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
            const r = await fetch('/?sheet=SSSNM');
            const data = await r.json();
            const vals = Array.isArray(data.values) ? data.values : [];
            const db = vals.filter(row => row && row[0]).map(row => ({
                id: String(row[0]).trim(),
                label: row[1] || row[0],
                cat: String(row[2] || '').trim(),
                esMayor: String(row[3]).trim().toUpperCase() === 'TRUE',
                esMenor: String(row[4]).trim().toUpperCase() === 'TRUE'
            }));
            st.db = db.length ? db : null;
        } catch (e) {
            st.db = null;
        }
        render();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();
