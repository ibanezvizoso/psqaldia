/**
 * Psicosis autoinmune · criterios de Pollak et al. (Lancet Psychiatry 2020;7:93-108)
 * - Panel 1: criterios de psicosis autoinmune posible, probable y definitiva.
 * - Panel 2: red flags de encefalitis autoinmune en pacientes con psicosis.
 * - Recomendaciones por nivel según los apartados de estudio y tratamiento del artículo.
 * Página bilingüe ES/EN (misma clave de idioma que el resto de herramientas).
 */
(function () {
    'use strict';

    const LS_KEY = 'psq_idioma';
    const $ = id => document.getElementById(id);

    // ---------- Criterios (Panel 1) ----------
    const CLINICOS = ['tumor', 'movimiento', 'snm', 'cognitivo', 'conciencia', 'crisis', 'autonomica'];
    const MAYORES = ['lcr_pleocitosis', 'rm_temporal'];          // basta uno
    const MENORES = ['eeg', 'lcr_bandas', 'suero_ab'];            // hacen falta dos
    const EXCLUSION = 'exclusion';
    const DEFINITIVO = 'lcr_igg';

    const I18N = {
        es: {
            title: 'Psicosis autoinmune',
            redflagsBtn: 'Red flags',
            reset: 'Reiniciar',
            base: 'Síntomas psicóticos actuales de inicio abrupto (progresión en menos de 3 meses)',
            secClin: 'Criterios clínicos · al menos 1',
            secMay: 'Paraclínicos · basta 1',
            secMen: 'Paraclínicos · o bien 2 de estos',
            secExc: 'Para probable',
            secDef: 'Para definitiva',
            labels: {
                tumor: 'Tumor actual o diagnosticado recientemente',
                movimiento: 'Trastorno del movimiento (catatonía o discinesia)',
                snm: 'Reacción adversa a antipsicóticos con sospecha de SNM (rigidez, hipertermia o CK elevada)',
                cognitivo: 'Disfunción cognitiva grave o desproporcionada',
                conciencia: 'Disminución del nivel de conciencia',
                crisis: 'Crisis epilépticas no explicadas por una epilepsia previa',
                autonomica: 'Disfunción autonómica significativa (TA, temperatura o FC anormales o fluctuantes)',
                lcr_pleocitosis: 'LCR: pleocitosis > 5 leucocitos/µL',
                rm_temporal: 'RM: alteración T2-FLAIR bilateral limitada a los temporales mediales',
                eeg: 'EEG encefalopático (puntas, punta-onda, enlentecimiento rítmico o focal, extreme delta brush)',
                lcr_bandas: 'LCR: bandas oligoclonales o índice IgG elevado',
                suero_ab: 'Suero: anticuerpo antineuronal por ensayo celular (CBA)',
                exclusion: 'Diagnósticos alternativos excluidos',
                lcr_igg: 'LCR: anticuerpos IgG antineuronales'
            },
            status: {
                pendiente: 'Marca el criterio de inicio',
                fuera: 'Fuera de criterios',
                sinClin: 'Sin criterios de posible',
                posible: 'Posible',
                posibleExc: 'Posible · falta excluir otras causas',
                probable: 'Probable',
                definitiva: 'Definitiva'
            },
            rec: {
                fuera: 'Los criterios exigen inicio abrupto (menos de 3 meses). Un cuadro más crónico no descarta el origen autoinmune: si hay sospecha, coméntalo con neurología.',
                sinClin: 'No cumple criterios de posible. El estudio de anticuerpos queda a criterio clínico; es obligado si hay red flags.',
                posible: '<b>Estudio:</b> EEG, RM, LCR (células, bandas oligoclonales, índice IgG y anticuerpos) y anticuerpos en suero (de superficie neuronal y paraneoplásicos según la clínica; pedir LGI1/CASPR2, no VGKC).<br><b>Manejo:</b> antipsicóticos a dosis bajas y escalada lenta; benzodiacepinas si hay catatonía.',
                posibleExc: 'Los hallazgos paraclínicos ya cumplen criterios de probable, pero antes hay que excluir otras causas (infección, tumor, enfermedad desmielinizante, vasculitis…). Completa los anticuerpos en LCR si faltan.',
                probable: '<b>Inmunoterapia:</b> puede considerarse, junto con neurología.<br>Completa los anticuerpos en LCR si faltan. Si hay anticuerpos onconeuronales, cribado tumoral.',
                definitiva: '<b>Inmunoterapia:</b> indicación clara, junto con neurología.<br>Si hay anticuerpos onconeuronales, cribado tumoral (TC o PET corporal; ovario en mujeres, testículo en hombres).'
            },
            nota: 'Son criterios conservadores: un resultado negativo no descarta el origen autoinmune. Un episodio previo ya resuelto no excluye el diagnóstico.',
            rfTitle: 'Red flags de encefalitis autoinmune en psicosis',
            rfNote: 'Con red flags, el estudio de anticuerpos es obligado. Pollak et al., 2020 (panel 2).',
            rfClose: 'Cerrar',
            flags: [
                'Pródromo infeccioso',
                'Cefalea intensa de nuevo inicio o cambio relevante en su patrón',
                'Progresión rápida',
                'Reacción adversa a antipsicóticos o SNM',
                'Respuesta insuficiente a antipsicóticos',
                'Trastorno del movimiento (catatonía, discinesias)',
                'Focalidad neurológica',
                'Disminución del nivel de conciencia',
                'Disautonomía',
                'Afasia, mutismo o disartria',
                'Crisis epilépticas',
                'Tumor actual o reciente',
                'Hiponatremia no explicada por fármacos (ISRS, carbamazepina…)',
                'Otras enfermedades autoinmunes (LES, tiroiditis autoinmune…)',
                'Parestesias'
            ]
        },
        en: {
            title: 'Autoimmune psychosis',
            redflagsBtn: 'Red flags',
            reset: 'Reset',
            base: 'Current psychotic symptoms of abrupt onset (progression within 3 months)',
            secClin: 'Clinical criteria · at least 1',
            secMay: 'Paraclinical · 1 is enough',
            secMen: 'Paraclinical · or 2 of these',
            secExc: 'For probable',
            secDef: 'For definite',
            labels: {
                tumor: 'Current or recently diagnosed tumour',
                movimiento: 'Movement disorder (catatonia or dyskinesia)',
                snm: 'Adverse response to antipsychotics suggesting NMS (rigidity, hyperthermia or raised CK)',
                cognitivo: 'Severe or disproportionate cognitive dysfunction',
                conciencia: 'Decreased level of consciousness',
                crisis: 'Seizures not explained by a known seizure disorder',
                autonomica: 'Clinically significant autonomic dysfunction (abnormal or fluctuating BP, temperature or heart rate)',
                lcr_pleocitosis: 'CSF: pleocytosis > 5 white cells/µL',
                rm_temporal: 'MRI: bilateral T2-FLAIR abnormalities restricted to the medial temporal lobes',
                eeg: 'Encephalopathic EEG (spikes, spike-wave, rhythmic or focal slowing, extreme delta brush)',
                lcr_bandas: 'CSF: oligoclonal bands or raised IgG index',
                suero_ab: 'Serum: anti-neuronal antibody on cell-based assay (CBA)',
                exclusion: 'Alternative diagnoses excluded',
                lcr_igg: 'CSF: IgG anti-neuronal antibodies'
            },
            status: {
                pendiente: 'Tick the onset criterion',
                fuera: 'Criteria not met',
                sinClin: 'Criteria for possible not met',
                posible: 'Possible',
                posibleExc: 'Possible · alternative causes still to exclude',
                probable: 'Probable',
                definitiva: 'Definite'
            },
            rec: {
                fuera: 'The criteria require abrupt onset (within 3 months). A more chronic picture does not rule out an autoimmune cause: if suspected, discuss with neurology.',
                sinClin: 'Criteria for possible not met. Antibody testing is at the clinician’s discretion; it is mandatory if red flags are present.',
                posible: '<b>Work-up:</b> EEG, MRI, CSF (cells, oligoclonal bands, IgG index and antibodies) and serum antibodies (neuronal surface and paraneoplastic as clinically indicated; request LGI1/CASPR2, not VGKC).<br><b>Management:</b> antipsychotics at low dose, titrated slowly; benzodiazepines if catatonia.',
                posibleExc: 'The paraclinical findings already meet criteria for probable, but alternative causes must be excluded first (infection, tumour, demyelinating disease, vasculitis…). Complete CSF antibody testing if missing.',
                probable: '<b>Immunotherapy:</b> may be considered, together with neurology.<br>Complete CSF antibody testing if missing. If onconeural antibodies are found, screen for tumour.',
                definitiva: '<b>Immunotherapy:</b> clear indication, together with neurology.<br>If onconeural antibodies are found, screen for tumour (CT or whole-body PET; ovaries in women, testes in men).'
            },
            nota: 'These criteria are conservative: a negative result does not rule out an autoimmune cause. A previous, resolved episode does not exclude the diagnosis.',
            rfTitle: 'Red flags for autoimmune encephalitis in psychosis',
            rfNote: 'If red flags are present, antibody testing is mandatory. Pollak et al., 2020 (panel 2).',
            rfClose: 'Close',
            flags: [
                'Infectious prodrome',
                'New-onset severe headache or significant change in headache pattern',
                'Rapid progression',
                'Adverse response to antipsychotics or NMS',
                'Insufficient response to antipsychotics',
                'Movement disorder (catatonia, dyskinesia)',
                'Focal neurological signs',
                'Decreased consciousness',
                'Autonomic disturbance',
                'Aphasia, mutism or dysarthria',
                'Seizures',
                'Current or recent tumour',
                'Hyponatraemia not explained by medication (SSRIs, carbamazepine…)',
                'Other autoimmune disorders (SLE, autoimmune thyroid disease…)',
                'Paraesthesia'
            ]
        }
    };

    // Textos estáticos de la página (id del elemento → texto)
    const PAGE = {
        es: {
            'ui-main-title': 'Psicosis autoinmune',
            'ui-main-subtitle': 'Criterios de consenso internacional para la psicosis de sospecha autoinmune: posible, probable o definitiva.',
            'ui-c1-t': 'Criterios de Pollak',
            'ui-c1-p': 'Consenso internacional publicado en Lancet Psychiatry (2020) para identificar la psicosis de origen autoinmune.',
            'ui-c2-t': 'Tres niveles',
            'ui-c2-p': 'Posible, probable o definitiva, con el estudio y el manejo que recomienda el consenso en cada nivel.',
            'ui-c3-t': 'Red flags',
            'ui-c3-p': 'Las señales de alarma que obligan a estudiar una encefalitis autoinmune en un paciente con psicosis.',
            'ui-loading': 'Cargando criterios…',
            'ui-g-title': 'Guía de interpretación',
            'ui-g-intro': 'Todos los niveles parten de síntomas psicóticos de inicio abrupto (menos de 3 meses). Los cuadros más crónicos, sin red flags o con pruebas normales pueden comentarse con neurología.',
            'ui-g1': 'POSIBLE: inicio abrupto + al menos 1 criterio clínico.',
            'ui-g2': 'PROBABLE: posible + pleocitosis o RM típica (o 2 de: EEG, bandas/índice IgG, anticuerpo en suero), con otras causas excluidas.',
            'ui-g3': 'DEFINITIVA: probable + IgG antineuronal en LCR.',
            'ui-b-title': 'Fuentes',
            'ui-rel': 'Herramienta relacionada:',
            'ui-rel-link': 'encefalitis autoinmune o infecciosa'
        },
        en: {
            'ui-main-title': 'Autoimmune psychosis',
            'ui-main-subtitle': 'International consensus criteria for psychosis of suspected autoimmune origin: possible, probable or definite.',
            'ui-c1-t': 'Pollak criteria',
            'ui-c1-p': 'International consensus published in Lancet Psychiatry (2020) to identify psychosis of autoimmune origin.',
            'ui-c2-t': 'Three levels',
            'ui-c2-p': 'Possible, probable or definite, with the work-up and management the consensus recommends at each level.',
            'ui-c3-t': 'Red flags',
            'ui-c3-p': 'Warning signs that make investigation for autoimmune encephalitis mandatory in a patient with psychosis.',
            'ui-loading': 'Loading criteria…',
            'ui-g-title': 'How to read it',
            'ui-g-intro': 'Every level requires psychotic symptoms of abrupt onset (within 3 months). More chronic cases, cases without red flags or with normal tests can be discussed with neurology.',
            'ui-g1': 'POSSIBLE: abrupt onset + at least 1 clinical criterion.',
            'ui-g2': 'PROBABLE: possible + pleocytosis or typical MRI (or 2 of: EEG, bands/IgG index, serum antibody), with alternative causes excluded.',
            'ui-g3': 'DEFINITE: probable + IgG anti-neuronal antibodies in CSF.',
            'ui-b-title': 'Sources',
            'ui-rel': 'Related tool:',
            'ui-rel-link': 'autoimmune or infectious encephalitis'
        }
    };

    const st = {
        lang: (() => { try { return localStorage.getItem(LS_KEY) === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } })(),
        marcados: new Set()
    };
    const T = () => I18N[st.lang];

    // ---------- Lógica ----------
    function evaluar() {
        const m = st.marcados;
        const base = m.has('base');
        const nClin = CLINICOS.filter(id => m.has(id)).length;
        const paraProbable = MAYORES.some(id => m.has(id)) || MENORES.filter(id => m.has(id)).length >= 2;
        const posible = base && nClin >= 1;
        const paraOk = posible && paraProbable;
        const probable = paraOk && m.has(EXCLUSION);
        const definitiva = probable && m.has(DEFINITIVO);
        const algoMarcado = [...m].some(id => id !== 'base');

        let nivel;
        if (definitiva) nivel = 'definitiva';
        else if (probable) nivel = 'probable';
        else if (paraOk) nivel = 'posibleExc';
        else if (posible) nivel = 'posible';
        else if (base) nivel = 'sinClin';
        else nivel = algoMarcado ? 'fuera' : 'pendiente';

        return { nivel, posible, probable, definitiva };
    }

    const COLORES = {
        posible: { txt: '#a16207', bg: '#fef9c3', bd: '#fde68a', bar: '#facc15' },
        probable: { txt: '#c2410c', bg: '#ffedd5', bd: '#fed7aa', bar: '#fb923c' },
        definitiva: { txt: '#be123c', bg: '#ffe4e6', bd: '#fda4af', bar: '#f43f5e' },
        neutro: { txt: '#475569', bg: '#f1f5f9', bd: '#e2e8f0' }
    };

    function actualizar() {
        const t = T();
        const r = evaluar();
        $('pa-seg-1').style.background = r.posible ? COLORES.posible.bar : '';
        $('pa-seg-2').style.background = r.probable ? COLORES.probable.bar : '';
        $('pa-seg-3').style.background = r.definitiva ? COLORES.definitiva.bar : '';

        const col = r.definitiva ? COLORES.definitiva
            : r.probable ? COLORES.probable
            : r.posible ? COLORES.posible : COLORES.neutro;

        const lab = $('pa-status');
        lab.textContent = t.status[r.nivel];
        lab.style.color = col.txt;

        const box = $('pa-rec');
        const txt = t.rec[r.nivel];
        if (txt) {
            box.hidden = false;
            box.innerHTML = txt;
            box.style.background = col.bg;
            box.style.borderColor = col.bd;
            box.style.color = col.txt === COLORES.neutro.txt ? '#334155' : col.txt;
        } else {
            box.hidden = true;
        }
    }

    // ---------- Interfaz ----------
    function estilos() {
        if ($('pa-styles')) return;
        const s = document.createElement('style');
        s.id = 'pa-styles';
        s.textContent = `
            .pa-ui { padding: 1.4rem; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: var(--text-main); }
            .pa-sticky { position: sticky; top: 0; background: var(--card, #fff); z-index: 5; padding: 0.6rem 0 0.8rem; border-bottom: 1px solid var(--border); }
            .pa-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 0.9rem; }
            #modal .pa-head { padding-right: 3rem; } /* hueco para la X de la ventana de la portada */
            .pa-head h2 { font-weight: 800; font-size: 1.1rem; margin: 0; }
            .lang-toggle { display: flex; background: var(--bg-alt, #f0f3f7); border-radius: 0.8rem; padding: 2px; }
            .lang-btn { padding: 4px 10px; border-radius: 0.6rem; border: none; cursor: pointer; font-size: 0.72rem; font-weight: 800; color: var(--text-muted); background: transparent; }
            .lang-btn.active { background: var(--card, #fff); color: var(--primary); box-shadow: 0 2px 4px rgba(0,0,0,0.06); }
            .pa-bar { display: flex; gap: 4px; height: 10px; margin-bottom: 0.5rem; }
            .pa-bar div { flex: 1; background: var(--border); transition: background 0.3s; }
            .pa-bar div:first-child { border-radius: 5px 0 0 5px; }
            .pa-bar div:last-child { border-radius: 0 5px 5px 0; }
            .pa-bar-labels { display: flex; font-size: 0.68rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.3px; margin-bottom: 0.4rem; }
            .pa-bar-labels span { flex: 1; text-align: center; }
            #pa-status { text-align: center; font-size: 0.85rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; margin: 0.3rem 0 0.6rem; }
            .pa-actions { display: flex; justify-content: center; gap: 8px; }
            .pa-btn { border: none; padding: 7px 16px; border-radius: 50px; font-size: 0.78rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
            .pa-btn-main { background: var(--primary); color: #fff; }
            .pa-btn-sec { background: var(--bg-alt, #f0f3f7); color: var(--text-muted); }
            #pa-rec { margin-top: 1.4rem; padding: 0.85rem 1rem; border-radius: 12px; border: 1px solid; font-size: 0.85rem; line-height: 1.45; }
            .pa-base { display: flex; align-items: flex-start; gap: 10px; background: var(--primary-light); padding: 0.85rem; border-radius: 12px; cursor: pointer; border: 2px solid var(--primary); font-size: 0.9rem; font-weight: 700; margin: 1rem 0 0.4rem; color: var(--primary); line-height: 1.35; }
            .pa-sec { font-size: 0.72rem; font-weight: 800; color: var(--text-muted); margin: 1.1rem 0 0.45rem; text-transform: uppercase; letter-spacing: 0.5px; }
            .pa-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
            .pa-check { display: flex; align-items: flex-start; gap: 8px; background: var(--bg, #f5f7fa); padding: 0.6rem; border-radius: 10px; cursor: pointer; border: 1px solid var(--border); font-size: 0.82rem; line-height: 1.3; }
            .pa-check:has(input:checked) { border-color: var(--primary); background: var(--primary-light); }
            .pa-base input, .pa-check input { width: 17px; height: 17px; min-width: 17px; margin: 1px 0 0; accent-color: var(--primary); }
            .pa-nota { font-size: 0.78rem; color: var(--text-muted); margin: 1.2rem 0 0; line-height: 1.45; }
            @media (max-width: 600px) { .pa-ui { padding: 1rem; } .pa-grid { grid-template-columns: 1fr; } }
            #pa-rf { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.85); backdrop-filter: blur(4px); z-index: 3000; display: flex; align-items: center; justify-content: center; padding: 1rem; }
            #pa-rf .pa-rf-box { background: var(--card, #fff); color: var(--text-main); padding: 1.5rem; border-radius: 1.5rem; max-width: 440px; width: 100%; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 25px rgba(0,0,0,0.4); font-family: system-ui, -apple-system, sans-serif; }
            #pa-rf h3 { margin: 0 0 0.8rem; font-weight: 800; font-size: 1.05rem; }
            #pa-rf ul { font-size: 0.88rem; line-height: 1.45; padding-left: 1.1rem; margin: 0; }
            #pa-rf li { margin-bottom: 4px; }
            #pa-rf p { font-size: 0.78rem; color: var(--text-muted); margin: 0.9rem 0 0; }
            #pa-rf button { background: var(--primary); color: #fff; border: none; width: 100%; padding: 0.8rem; border-radius: 12px; font-weight: 700; cursor: pointer; margin-top: 1rem; }
        `;
        document.head.appendChild(s);
    }

    function check(id) {
        const on = st.marcados.has(id) ? 'checked' : '';
        return `<label class="pa-check"><input type="checkbox" data-id="${id}" ${on}><span>${T().labels[id]}</span></label>`;
    }

    function render() {
        const t = T();
        const c = $('modalData');
        if (!c) return;
        const lvl = st.lang === 'es' ? ['Posible', 'Probable', 'Definitiva'] : ['Possible', 'Probable', 'Definite'];
        c.innerHTML = `
        <div class="pa-ui">
            <div class="pa-head">
                <h2>${t.title}</h2>
                <div class="lang-toggle">
                    <button type="button" class="lang-btn ${st.lang === 'es' ? 'active' : ''}" data-lang="es">ES</button>
                    <button type="button" class="lang-btn ${st.lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
                </div>
            </div>
            <div class="pa-sticky" id="pa-sticky">
                <div class="pa-bar"><div id="pa-seg-1"></div><div id="pa-seg-2"></div><div id="pa-seg-3"></div></div>
                <div class="pa-bar-labels">${lvl.map(l => `<span>${l}</span>`).join('')}</div>
                <div id="pa-status" aria-live="polite"></div>
                <div class="pa-actions">
                    <button type="button" class="pa-btn pa-btn-main" id="pa-rf-open"><i class="fas fa-flag"></i> ${t.redflagsBtn}</button>
                    <button type="button" class="pa-btn pa-btn-sec" id="pa-reset"><i class="fas fa-rotate-left"></i> ${t.reset}</button>
                </div>
            </div>

            <label class="pa-base"><input type="checkbox" data-id="base" ${st.marcados.has('base') ? 'checked' : ''}><span>${t.base}</span></label>

            <p class="pa-sec">${t.secClin}</p>
            <div class="pa-grid">${CLINICOS.map(check).join('')}</div>

            <p class="pa-sec">${t.secMay}</p>
            <div class="pa-grid">${MAYORES.map(check).join('')}</div>

            <p class="pa-sec">${t.secMen}</p>
            <div class="pa-grid">${MENORES.map(check).join('')}</div>

            <p class="pa-sec">${t.secExc}</p>
            <div class="pa-grid">${check(EXCLUSION)}</div>

            <p class="pa-sec">${t.secDef}</p>
            <div class="pa-grid">${check(DEFINITIVO)}</div>

            <div id="pa-rec" hidden></div>

            <p class="pa-nota">${t.nota}</p>
        </div>`;

        c.querySelectorAll('input[data-id]').forEach(inp => inp.addEventListener('change', () => {
            const id = inp.getAttribute('data-id');
            if (inp.checked) st.marcados.add(id); else st.marcados.delete(id);
            actualizar();
        }));
        c.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => cambiarIdioma(b.getAttribute('data-lang'))));
        $('pa-rf-open').addEventListener('click', abrirRedFlags);
        $('pa-reset').addEventListener('click', () => { st.marcados.clear(); render(); });
        ajustarSticky();
        actualizar();
    }

    // La cabecera de estado queda fija justo debajo de la barra superior de la web
    function ajustarSticky() {
        const tb = document.querySelector('.psq-topbar');
        const sk = $('pa-sticky');
        if (sk) sk.style.top = (tb && !$('modal') && getComputedStyle(tb).position === 'sticky' ? tb.offsetHeight : 0) + 'px';
    }
    window.addEventListener('resize', ajustarSticky);

    // ---------- Red flags (Panel 2) ----------
    function cerrarRedFlags() {
        const m = $('pa-rf');
        if (m) m.remove();
        document.removeEventListener('keydown', escRedFlags);
        const b = $('pa-rf-open');
        if (b) b.focus();
    }
    function escRedFlags(e) { if (e.key === 'Escape') cerrarRedFlags(); }

    function abrirRedFlags() {
        const t = T();
        if ($('pa-rf')) return;
        const m = document.createElement('div');
        m.id = 'pa-rf';
        m.className = 'psq-light-island';
        m.innerHTML = `
            <div class="pa-rf-box" role="dialog" aria-modal="true" aria-labelledby="pa-rf-title">
                <h3 id="pa-rf-title">${t.rfTitle}</h3>
                <ul>${t.flags.map(f => `<li>${f}</li>`).join('')}</ul>
                <p>${t.rfNote}</p>
                <button type="button" id="pa-rf-close">${t.rfClose}</button>
            </div>`;
        m.addEventListener('click', e => { if (e.target === m) cerrarRedFlags(); });
        document.body.appendChild(m);
        $('pa-rf-close').addEventListener('click', cerrarRedFlags);
        $('pa-rf-close').focus();
        document.addEventListener('keydown', escRedFlags);
    }

    // ---------- Idioma ----------
    function aplicarIdiomaPagina() {
        document.documentElement.lang = st.lang;
        const p = PAGE[st.lang];
        Object.keys(p).forEach(id => { const el = $(id); if (el) el.textContent = p[id]; });
    }

    function cambiarIdioma(lang) {
        if (lang !== 'es' && lang !== 'en' || lang === st.lang) return;
        st.lang = lang;
        try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* sin almacenamiento */ }
        aplicarIdiomaPagina();
        cerrarRedFlags();
        render();
    }

    function iniciar() {
        estilos();
        aplicarIdiomaPagina();
        render();
    }

    // Desde la ventana de la portada: la llama ejecutarAccion() (columna G de «Hoja 1») y empieza en blanco
    window.openAutoimmuneUI = function () {
        st.marcados.clear();
        return iniciar();
    };

    // En su página propia arranca sola (la portada se reconoce por su ventana #modal)
    if (!$('modal')) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
        else iniciar();
    }
})();
