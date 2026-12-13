/**
 * AutoEPP v1.3 - Generador de Exploración Psicopatológica
 * PSQALDÍA © 2026
 *
 * Lee la pestaña «epp»: A esfera · B opciones (separadas por «-», género «m/f») · C opción por defecto ·
 * D categoría (epp | riesgo) · E/F condición y subopciones de nivel 2 · G/H condición y subopciones de nivel 3.
 * Inglés: las frases de la hoja se traducen con EPP_EN (clave = texto de la hoja). Si falta una, se muestra en español.
 */

let dbEPP = [];
let state = {}; 
let config = { genero: 'masculino', formato: 'bloque', mostrarRiesgo: false }; 
window.activeEsfera = null;
let eppLang = (() => { try { return localStorage.getItem('psq_idioma') === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } })();

// Traducción de la hoja. Cadena: se coloca tras la frase base (con espacio, o sin él si empieza por «,»).
// Objeto { pre }: el adjetivo va delante del sustantivo («auditivas» → «Auditory hallucinations»).
const EPP_EN = {
    // Esferas
    'Consciencia': 'Level of consciousness', 'Actitud': 'Attitude', 'Orientación': 'Orientation', 'Atención': 'Attention',
    'Lenguaje': 'Speech', 'Discurso y aspectos formales del pensamiento': 'Thought form', 'Psicomotricidad': 'Psychomotor activity',
    'Contenido del pensamiento': 'Thought content', 'Percepción': 'Perception', 'Humor': 'Mood', 'Otros síntomas afectivos': 'Other affective symptoms',
    'Ansiedad': 'Anxiety', 'Sueño': 'Sleep', 'Apetito y conducta alimentaria': 'Appetite and eating behaviour', 'Agresividad': 'Aggression',
    'Ideas de suicidio': 'Suicidal ideation', 'Antecedentes familiares de suicidio': 'Family history of suicide',
    'Antecedentes personales de suicidio': 'Personal history of suicidal behaviour', 'Planificación': 'Planning', 'Contexto': 'Context',
    'Medio': 'Method', 'Crítica': 'Critical appraisal of the attempt', 'Planes de futuro': 'Future plans', 'Soporte': 'Support',
    'No valorable': 'Not assessable',
    // Consciencia y actitud
    'Consciente': 'Alert', 'Estuporoso/Estuporosa': 'Stuporous', 'Somnoliento/Somnolienta': 'Drowsy', 'Sedado/Sedada': 'Sedated',
    'Abordable y colaborador/colaboradora': 'Approachable and cooperative', 'No abordable': 'Not approachable', 'Oposicionista': 'Oppositional', 'Negativista': 'Negativistic',
    // Orientación y atención
    'Orientado/Orientada globalmente': 'Fully oriented', 'Desorientado/Desorientada en': 'Disoriented to', 'tiempo': 'time', 'espacio': 'place', 'persona': 'person',
    'Atento/Atenta': 'Attentive', 'Distraíble': 'Distractible', 'Inatento/Inatenta': 'Inattentive',
    // Lenguaje y discurso
    'Lenguaje fluido y espontáneo': 'Fluent and spontaneous speech', 'Lenguaje poco fluido': 'Poorly fluent speech', 'Lenguaje poco espontáneo': 'Reduced spontaneous speech',
    'Taquilalia': 'Tachylalia', 'Disartria': 'Dysarthria', 'Tono elevado': 'Increased volume of speech', 'Tono disminuido': 'Decreased volume of speech', 'Prosodia particular': 'Unusual prosody',
    'Discurso coherente': 'Coherent discourse', 'Discurso poco coherente': 'Poorly coherent discourse', 'Discurso incoherente': 'Incoherent discourse',
    'Presión de habla': 'Pressure of speech', 'Verborreico/Verborreica': 'Logorrhoeic', 'Discurso saltígrado': 'Discourse jumping from topic to topic',
    'Discurso desorganizado': 'Disorganised discourse', 'Ensalada de palabras': 'Word salad', 'Ensalasa de palabras': 'Word salad',
    // Psicomotricidad
    'No alteraciones psicomotrices': 'No psychomotor abnormalities', 'Inquietud psicomotriz': 'Psychomotor restlessness', 'Agitación psicomotriz': 'Psychomotor agitation',
    'Marcha alterada': 'Abnormal gait', 'Temblor de reposo': 'Resting tremor', 'Temblor postural': 'Postural tremor', 'Distonía': 'Dystonia', 'Discinesia': 'Dyskinesia',
    'Acatisia': 'Akathisia', 'Rigidez': 'Rigidity', 'Espasticidad': 'Spasticity', 'Paratonía': 'Paratonia', 'Estereotipias': 'Stereotypies', 'Manierismos': 'Mannerisms',
    'Posturismo': 'Posturing', 'Flexibilidad cérea': 'Waxy flexibility',
    // Contenido del pensamiento
    'No alteraciones en el contenido del pensamiento': 'No abnormalities of thought content', 'Ideas sobrevaloradas': 'Overvalued ideas', 'Ideas delirantes': 'Delusional ideas',
    'Rumiaciones': 'Ruminations', 'Ideas obsesivas sin conductas compulsivas asociadas': 'Obsessive ideas without associated compulsive behaviours',
    'Ideas obsesivas con conductas compulsivas asociadas': 'Obsessive ideas with associated compulsive behaviours',
    'Ideas obsesivas con conductas obsesivas asociadas': 'Obsessive ideas with associated compulsive behaviours',
    'de perjuicio': 'of persecution', 'autorreferenciales': 'of reference', 'de perjuicio y autorreferenciales': 'of persecution and reference', 'de ruina': 'of ruin',
    'de culpa': 'of guilt', 'de enfermedad': 'of illness', 'erotomaníacas': 'of an erotomanic type', 'celotípicas': 'of jealousy', 'megalomaníacas': 'of grandeur',
    'nihilistas': 'of a nihilistic type',
    // Percepción
    'No alteraciones sensoperceptivas': 'No perceptual disturbances', 'Ilusiones': 'Illusions', 'Alucinosis': 'Hallucinosis', 'Alucinaciones': 'Hallucinations',
    'Pseudoalucinaciones': 'Pseudohallucinations', 'Sonorización del pensamiento': 'Audible thoughts',
    'auditivas': { pre: 'Auditory' }, 'visuales': { pre: 'Visual' }, 'olfativas': { pre: 'Olfactory' }, 'gustativas': { pre: 'Gustatory' },
    'táctiles': { pre: 'Tactile' }, 'cenestésicas': { pre: 'Coenaesthetic' },
    'imperativas': 'of a commanding type', 'comentadoras': 'of a commenting type', 'en forma de diálogo': 'in the form of a dialogue',
    // Humor y afectividad
    'Eutímico/Eutímica': 'Euthymic', 'Labilidad emocional': 'Emotional lability', 'Ánimo bajo': 'Low mood', 'Ánimo subdepresivo': 'Subdepressive mood',
    'Ánimo deprimido': 'Depressed mood', 'Irritable': 'Irritable', 'Ánimo levemente elevado': 'Mildly elevated mood', 'Eufórico/Eufórica': 'Euphoric',
    'Apatía': 'Apathy', 'Anhedonia': 'Anhedonia', 'Fatiga': 'Fatigue', 'Quejas cognitivas': 'Cognitive complaints', 'No apatía ni anhedonia': 'No apathy or anhedonia',
    // Ansiedad
    'Ansiedad flotante': 'Free-floating anxiety', 'Ansiedad ocasional leve': 'Mild occasional anxiety', 'Ansiedad episódica moderada': 'Moderate episodic anxiety',
    'Ansiedad episódica paroxística': 'Paroxysmal episodic anxiety', 'Ansiedad de predominio social': 'Predominantly social anxiety', 'Agorafobia': 'Agoraphobia',
    'Ansiedad situacional': 'Situational anxiety', 'No ansiedad patológica': 'No pathological anxiety',
    // Sueño y apetito
    'Sueño conservado': 'Sleep preserved', 'Sueño elevado': 'Increased sleep', 'Insomnio de conciliación': 'Initial insomnia', 'Sueño fragmentado': 'Fragmented sleep',
    'Despertar precoz': 'Early morning awakening', 'Insomnio mixto': 'Mixed insomnia', 'Sueño interferido por factores ambientales': 'Sleep disrupted by environmental factors',
    'Sueño interferido por patología médica': 'Sleep disrupted by medical illness', 'Sueño afectado por desorden horario': 'Sleep affected by an irregular schedule',
    'Normorexia': 'Normal appetite', 'Apetito disminuido': 'Decreased appetite', 'Apetito elevado': 'Increased appetite', 'Hiperfagia ansiosa': 'Anxiety-related hyperphagia',
    'Restricción alimentaria': 'Food restriction', 'Atracones': 'Binge eating', 'Conductas purgativas en forma de': 'Purging behaviours in the form of',
    'vómitos autoinducidos': 'self-induced vomiting', 'uso de diuréticos': 'diuretic use', 'uso de laxantes': 'laxative use',
    // Agresividad e ideas de suicidio
    'No auto ni heteroagresividad': 'No self- or other-directed aggression', 'Autolesiones durante la entrevista': 'Self-harm during the interview',
    'Heteroagresividad': 'Aggression towards others', 'verbal': ', verbal', 'física hacia objetos': ', physical, towards objects', 'física hacia personas': ', physical, towards people',
    'No ideas de suicidio en este momento': 'No suicidal ideation at present', 'crónicas': ', chronic',
    'puntuales en contexto de picos de malestar y ansiedad': ', isolated, at peaks of distress and anxiety', 'ocasionales': ', occasional',
    'parcialmente estructuradas': ', partially structured', 'estructuradas': ', structured', 'estructuradas y con planificación': ', structured and with planning',
    // Riesgo suicida
    'No antecedentes familiares de suicidio': 'No family history of suicide', 'Antecedentes familiares de suicidio': 'Family history of suicide',
    'No historia de conducta suicida': 'No history of suicidal behaviour', 'Antecedente de 1 intento de suicidio': 'History of one suicide attempt',
    'Conducta suicida de repetición': 'Repeated suicidal behaviour', 'Intento de suicidio planificado': 'Planned suicide attempt',
    'Cierta planificación del intento de suicidio': 'Some planning of the suicide attempt', 'Intento de suicidio impulsivo': 'Impulsive suicide attempt',
    'Contexto de probable rescatabilidad': 'Context in which rescue was likely', 'Contexto de improbable rescatabilidad': 'Context in which rescue was unlikely',
    'Medio de alta letalidad': 'High-lethality method', 'Medio de moderada letalidad': 'Moderate-lethality method', 'Medio de baja letalidad': 'Low-lethality method',
    'Crítica completa': 'Full critical appraisal of the attempt', 'Crítica parcial': 'Partial critical appraisal of the attempt', 'Crítica nula': 'No critical appraisal of the attempt',
    'Presenta planes de futuro': 'Has plans for the future', 'No presenta planes de futuro': 'No plans for the future',
    'Adecuado soporte sociofamiliar': 'Adequate social and family support', 'Parcial soporte sociofamiliar': 'Partial social and family support',
    'Nulo soporte sociofamiliar': 'No social or family support'
};

const EPP_UI = {
    es: {
        cargando: 'Cargando esferas…', varon: 'Varón', mujer: 'Mujer', bloque: 'Bloque único', apartados: 'Por apartados', reiniciar: 'Reiniciar',
        riesgo: 'Valoración de conducta suicida', opciones: 'Opciones', multiple: 'Selección múltiple', copiar: 'Copiar EPP', copiado: 'Copiada',
        quitar: 'Quitar o recuperar esta esfera', error: 'No se han podido cargar las esferas. Recarga la página.'
    },
    en: {
        cargando: 'Loading domains…', varon: 'Male', mujer: 'Female', bloque: 'Single block', apartados: 'By section', reiniciar: 'Reset',
        riesgo: 'Suicide risk assessment', opciones: 'Options', multiple: 'Multiple selection', copiar: 'Copy MSE', copiado: 'Copied',
        quitar: 'Remove or restore this domain', error: 'The domains could not be loaded. Reload the page.'
    }
};
const EPP_PAGE = {
    es: {
        'ui-nav': 'Herramientas', 'ui-main-title': 'AutoEPP',
        'ui-main-subtitle': 'Genera la exploración psicopatológica para la historia clínica a partir de lo que marques en cada esfera.',
        'ui-c1-t': 'Concordancia de género', 'ui-c1-p': 'El texto se ajusta al sexo del paciente: orientado u orientada, colaborador o colaboradora.',
        'ui-c2-t': 'Opciones en cascada', 'ui-c2-p': 'Los subtipos aparecen según lo que elijas, y el resultado sale en un bloque o por apartados.',
        'ui-c3-t': 'Riesgo suicida', 'ui-c3-p': 'Módulo opcional con antecedentes, planificación, letalidad, rescatabilidad, crítica y soporte.',
        'ui-b-title': 'Fuentes', 'ui-b-p': 'Esferas, frases y lógica de elaboración propia de psq al día, según el esquema habitual de la exploración psicopatológica en la historia clínica de psiquiatría. Es una ayuda de redacción: el texto debe reflejar lo explorado en cada paciente.',
        'ui-volver': 'VOLVER A HERRAMIENTAS'
    },
    en: {
        'ui-nav': 'Tools', 'ui-main-title': 'AutoEPP',
        'ui-main-subtitle': 'Builds the mental state examination for the clinical record from what you select in each domain.',
        'ui-c1-t': 'Gender agreement', 'ui-c1-p': 'In Spanish, the text agrees with the patient\'s sex (orientado or orientada). The English text is gender-neutral.',
        'ui-c2-t': 'Cascading options', 'ui-c2-p': 'Subtypes appear according to what you choose, and the result comes as a single block or by section.',
        'ui-c3-t': 'Suicide risk', 'ui-c3-p': 'Optional module with history, planning, lethality, likelihood of rescue, critical appraisal and support.',
        'ui-b-title': 'Sources', 'ui-b-p': 'Domains, phrases and logic written by psq al día, following the usual structure of the mental state examination in the psychiatric record. It is a writing aid: the text must reflect what was examined in each patient.',
        'ui-volver': 'BACK TO TOOLS'
    }
};
const eppT = () => EPP_UI[eppLang];
const eppEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eppAttr = s => eppEsc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));

function aplicarIdiomaEPP() {
    const p = EPP_PAGE[eppLang];
    Object.keys(p).forEach(id => { const el = document.getElementById(id); if (el) el.textContent = p[id]; });
    if (document.getElementById('ui-main-title')) document.documentElement.lang = eppLang;
}

function cambiarIdiomaEPP(lang) {
    if (lang === eppLang || (lang !== 'es' && lang !== 'en')) return;
    eppLang = lang;
    try { localStorage.setItem('psq_idioma', lang); } catch (e) { /* sin almacenamiento */ }
    aplicarIdiomaEPP();
    renderEPPUI();
}

// Texto de una opción en el idioma actual (sin la parte que va delante del sustantivo)
function etiqueta(texto) {
    if (!texto) return '';
    if (eppLang === 'en') {
        const v = EPP_EN[String(texto).trim()];
        if (typeof v === 'string') return v.replace(/^,\s*/, '');
        if (v && v.pre) return v.pre;
    }
    return procesarGramatica(texto);
}

// Une una subopción (nivel 2 o 3) a la frase base: «Ideas delirantes de perjuicio», «Auditory hallucinations»
function unirSub(base, sub) {
    if (!sub) return base;
    if (eppLang === 'en') {
        const v = EPP_EN[String(sub).trim()];
        if (v && v.pre) return base ? `${v.pre} ${base.charAt(0).toLowerCase()}${base.slice(1)}` : v.pre;
        const t = typeof v === 'string' ? v : procesarGramatica(sub);
        if (t.startsWith(',')) return base + t;
        return base ? `${base} ${t}` : t;
    }
    const t = procesarGramatica(sub);
    // Las subopciones de la hoja continúan la frase (empiezan en minúscula); si no, van como frase aparte
    if (!base) return t;
    return /^[a-záéíóúñü]/.test(t) ? `${base} ${t}` : `${base}. ${t}`;
}

function nombreEsfera(esfera) {
    const k = String(esfera).trim();
    return eppLang === 'en' ? (EPP_EN[k] || k) : k;
}
async function iniciarAutoEPP() {
    const container = document.getElementById('modalData');
    aplicarIdiomaEPP();
    container.innerHTML = `<div style="padding:4rem; text-align:center;"><i class="fas fa-spinner fa-spin fa-2x" style="color:var(--primary);"></i><p>${eppT().cargando}</p></div>`;

    try {
        const res = await fetch(`/?sheet=epp`);
        const data = await res.json();

        if (!data.values) throw new Error("No se encontraron datos");

        dbEPP = data.values.map(row => ({
            esfera: row[0],
            opciones: row[1]?.split('-') || [],
            defecto: row[2],
            categoria: row[3],
            cond1: { if: row[4], then: row[5]?.split('-') || [] },
            cond2: { if: row[6], then: row[7]?.split('-') || [] }
        })).filter(i => i.esfera);

        dbEPP.forEach(item => {
            state[item.esfera] = {
                active: true,
                sel1: item.defecto || item.opciones[0],
                sel2: '',
                sel3: '',
                multi: false 
            };
        });

        window.activeEsfera = dbEPP[0].esfera;
        renderEPPUI();
    } catch (e) {
        container.innerHTML = `<div style="padding:2rem; text-align:center;"><p>${eppT().error}</p></div>`;
    }
}

function renderEPPUI() {
    const t = eppT();
    const container = document.getElementById('modalData');
    container.innerHTML = `
        <style>
            .epp-layout { 
                display: flex; 
                flex-direction: column; 
                gap: 15px; 
                font-family: 'Inter', sans-serif; 
                font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; 
                padding: 15px; 
                background: #f8fafc; 
                color: #1e293b; 
                min-height: 100%; 
                height: auto; 
                overflow: visible; 
            }
            
            .epp-header { display: flex; justify-content: space-between; align-items: center; background: white; padding: 12px; border-radius: 12px; border: 1px solid #e2e8f0; flex-wrap: wrap; gap: 10px; }
            
            .epp-main { display: grid; grid-template-columns: 240px 1fr; gap: 15px; flex-grow: 1; }
            
            @media (max-width: 768px) {
                .epp-main { grid-template-columns: 1fr; }
            }

            .epp-sidebar { background: white; border-radius: 12px; border: 1px solid #e2e8f0; padding: 10px; display: flex; flex-direction: column; gap: 5px; height: fit-content; max-height: 500px; overflow-y: auto; }
            .esfera-item { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border-radius: 8px; cursor: pointer; font-size: 0.85rem; font-weight: 700; transition: 0.2s; border: 1px solid transparent; background: #f8fafc; }
            .esfera-item:hover { background: #f1f5f9; }
            .esfera-item.active-esfera { background: #eef2ff; border-color: #4338ca; color: #4338ca; }
            .esfera-item.inactive { opacity: 0.4; filter: grayscale(1); }
            
            .esfera-riesgo { background: #fef2f2 !important; color: #991b1b !important; border: 1px solid #fee2e2 !important; }
            .esfera-riesgo.active-esfera { background: #fee2e2 !important; border-color: #f87171 !important; color: #b91c1c !important; }

            .epp-content { display: flex; flex-direction: column; gap: 15px; }
            .options-panel { background: white; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; min-height: 150px; }
            .option-group { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px dashed #f1f5f9; }
            .chip { padding: 8px 16px; border-radius: 20px; border: 1px solid #e2e8f0; background: #f8fafc; cursor: pointer; font-size: 0.8rem; font-weight: 600; transition: 0.2s; }
            .chip.selected { background: #4338ca; color: white; border-color: #4338ca; }

            .result-area { background: white; border-radius: 12px; border: 1px solid #e2e8f0; padding: 15px; }
            #epp-text { width: 100%; min-height: 200px; border: none; font-family: 'Georgia', serif; font-size: 1rem; line-height: 1.6; resize: vertical; outline: none; color: #334155; }
            #epp-text { width: 100%; min-height: 200px; border: none; font-family: inherit; font-size: 1rem; line-height: 1.6; resize: vertical; outline: none; color: #334155; }
            
            .btn-epp { padding: 12px 24px; border-radius: 10px; font-weight: 800; cursor: pointer; border: none; font-size: 0.85rem; }
            .btn-primary { background: #4338ca; color: white; }

            .lang-toggle { display: flex; background: #f0f3f7; border-radius: 0.8rem; padding: 2px; }
            .lang-btn { padding: 4px 10px; border-radius: 0.6rem; border: none; cursor: pointer; font-size: 0.72rem; font-weight: 800; color: #64748b; background: transparent; }
            .lang-btn.active { background: #fff; color: #4338ca; box-shadow: 0 2px 4px rgba(0,0,0,0.06); }
            .multi-toggle { display: flex; align-items: center; gap: 8px; font-size: 0.75rem; font-weight: 700; color: var(--text-muted); cursor: pointer; }
        </style>

        <div class="epp-layout">
            <div class="epp-header">
                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <select onchange="updateConfig('genero', this.value)" class="chip" aria-label="${t.varon} / ${t.mujer}">
                        <option value="masculino" ${config.genero === 'masculino' ? 'selected' : ''}>${t.varon}</option>
                        <option value="femenino" ${config.genero === 'femenino' ? 'selected' : ''}>${t.mujer}</option>
                    </select>
                    <select onchange="updateConfig('formato', this.value)" class="chip" aria-label="${t.bloque} / ${t.apartados}">
                        <option value="bloque" ${config.formato === 'bloque' ? 'selected' : ''}>${t.bloque}</option>
                        <option value="apartados" ${config.formato === 'apartados' ? 'selected' : ''}>${t.apartados}</option>
                    </select>
                </div>
                <div style="display:flex; gap:10px; align-items:center;">
                    <button type="button" class="chip" style="background:#f1f5f9;" onclick="reiniciarEPP()">${t.reiniciar}</button>
                    <div class="lang-toggle">
                        <button type="button" class="lang-btn ${eppLang === 'es' ? 'active' : ''}" onclick="cambiarIdiomaEPP('es')">ES</button>
                        <button type="button" class="lang-btn ${eppLang === 'en' ? 'active' : ''}" onclick="cambiarIdiomaEPP('en')">EN</button>
                    </div>
                </div>
            </div>

            <div class="epp-main">
                <div class="epp-sidebar">
                    <div id="sidebar-list"></div>
                    <label style="margin-top:20px; padding-top:10px; border-top:1px solid #f1f5f9; display:flex; align-items:center; gap:8px; font-size:0.75rem; font-weight:800; cursor:pointer; color: #dc2626;">
                        <input type="checkbox" ${config.mostrarRiesgo ? 'checked' : ''} onchange="updateConfig('mostrarRiesgo', this.checked)"> ${t.riesgo}
                    </label>
                </div>
                
                <div class="epp-content">
                    <div class="options-panel" id="options-panel"></div>
                    <div class="result-area">
                        <textarea id="epp-text" readonly aria-label="EPP"></textarea>
                        <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid #f1f5f9; padding-top:10px; margin-top:10px;">
                            <span style="font-size:0.7rem; color:#94a3b8; font-weight:800; letter-spacing:1px;">AUTO EPP v1.3</span>
                            <button type="button" class="btn-epp btn-primary" id="epp-copy" onclick="copiarEPP()"><i class="far fa-copy"></i> <span id="epp-copy-lbl">${t.copiar}</span></button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    renderSidebar();
    selectEsfera(window.activeEsfera);
    generarTextoFinal();
}

function renderSidebar() {
    const list = document.getElementById('sidebar-list');
    list.innerHTML = dbEPP
        .filter(item => config.mostrarRiesgo || item.categoria === 'epp')
        .map(item => {
            const isRiesgo = item.categoria !== 'epp';
            return `
                <div class="esfera-item ${window.activeEsfera === item.esfera ? 'active-esfera' : ''} ${!state[item.esfera].active ? 'inactive' : ''} ${isRiesgo ? 'esfera-riesgo' : ''}" onclick="selectEsfera('${eppAttr(item.esfera)}')">
                    <span>${eppEsc(nombreEsfera(item.esfera))}</span>
                    <i class="fas fa-times btn-del" role="button" aria-label="${eppT().quitar}" title="${eppT().quitar}" onclick="event.stopPropagation(); toggleEsfera('${eppAttr(item.esfera)}')"></i>
                </div>
            `;
        }).join('');
}

function cumpleCondicion(valorSeleccionado, condicion) {
    if (!condicion) return false;
    const opcionesCondicion = condicion.split(' OR ').map(opt => opt.trim());
    if (Array.isArray(valorSeleccionado)) {
        return valorSeleccionado.some(v => opcionesCondicion.includes(v));
    }
    return opcionesCondicion.includes(valorSeleccionado);
}

function selectEsfera(nombre) {
    window.activeEsfera = nombre;
    renderSidebar();
    const item = dbEPP.find(i => i.esfera === nombre);
    const s = state[nombre];
    const panel = document.getElementById('options-panel');

    let html = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <div style="font-weight:800; color:#4338ca; text-transform:uppercase; font-size:0.75rem;">${eppT().opciones}: ${eppEsc(nombreEsfera(nombre))}</div>
            <label class="multi-toggle">
                <input type="checkbox" ${s.multi ? 'checked' : ''} onchange="toggleMulti('${eppAttr(nombre)}', this.checked)"> ${eppT().multiple}
            </label>
        </div>
    `;

    html += `<div class="option-group">`;
    [...item.opciones, "No valorable"].forEach(opt => {
        const isSelected = s.multi && Array.isArray(s.sel1) ? s.sel1.includes(opt) : s.sel1 === opt;
        html += `<div class="chip ${isSelected ? 'selected' : ''}" onclick="setOption('${eppAttr(nombre)}', 1, '${eppAttr(opt)}')">${eppEsc(etiqueta(opt))}</div>`;
    });
    html += `</div>`;

    if (cumpleCondicion(s.sel1, item.cond1.if)) {
        html += `<div class="option-group" style="background:#f1f5f9; padding:10px; border-radius:10px;">`;
        item.cond1.then.forEach(opt => {
            html += `<div class="chip ${s.sel2 === opt ? 'selected' : ''}" onclick="setOption('${eppAttr(nombre)}', 2, '${eppAttr(opt)}')">${eppEsc(etiqueta(opt))}</div>`;
        });
        html += `</div>`;
    }

    if (cumpleCondicion(s.sel2, item.cond2.if)) {
        html += `<div class="option-group" style="background:#e0e7ff; padding:10px; border-radius:10px;">`;
        item.cond2.then.forEach(opt => {
            html += `<div class="chip ${s.sel3 === opt ? 'selected' : ''}" onclick="setOption('${eppAttr(nombre)}', 3, '${eppAttr(opt)}')">${eppEsc(etiqueta(opt))}</div>`;
        });
        html += `</div>`;
    }
    panel.innerHTML = html;
}

function toggleMulti(esfera, val) {
    state[esfera].multi = val;
    const item = dbEPP.find(i => i.esfera === esfera);
    state[esfera].sel1 = val ? [item.defecto || item.opciones[0]] : (item.defecto || item.opciones[0]);
    state[esfera].sel2 = '';
    state[esfera].sel3 = '';
    selectEsfera(esfera);
    generarTextoFinal();
}

function setOption(esfera, nivel, valor) {
    const s = state[esfera];
    if (nivel === 1) {
        if (s.multi) {
            if (!Array.isArray(s.sel1)) s.sel1 = [s.sel1];
            if (valor === "No valorable") {
                s.sel1 = ["No valorable"];
            } else {
                s.sel1 = s.sel1.filter(v => v !== "No valorable");
                if (s.sel1.includes(valor)) {
                    if (s.sel1.length > 1) s.sel1 = s.sel1.filter(v => v !== valor);
                } else {
                    s.sel1.push(valor);
                }
            }
        } else {
            s.sel1 = valor;
        }
        s.sel2 = ''; s.sel3 = ''; 
    }
    if (nivel === 2) { s.sel2 = valor; s.sel3 = ''; }
    if (nivel === 3) { s.sel3 = valor; }
    selectEsfera(esfera);
    generarTextoFinal();
}

function updateConfig(key, val) {
    config[key] = val;
    if (key === 'mostrarRiesgo') renderSidebar();
    // Refrescamos el panel de opciones para aplicar el género a los botones
    if (window.activeEsfera) selectEsfera(window.activeEsfera);
    generarTextoFinal();
}

function toggleEsfera(nombre) {
    state[nombre].active = !state[nombre].active;
    renderSidebar();
    generarTextoFinal();
}

function procesarGramatica(texto, esfera) {
    if (!texto) return "";
    let res = texto;
    res = res.replace(/([^\s/]+)\/([^\s]+)/g, (match, m, f) => {
        return config.genero === 'masculino' ? m : f;
    });
    res = res.replace(/X\s?/g, ''); 
    return res;
}

function formatList(arr) {
    if (arr.length === 0) return "";
    return arr.join('. ');
}

function generarTextoFinal() {
    let eppArr = [];
    let riesgoArr = [];

    dbEPP.forEach(item => {
        const s = state[item.esfera];
        if (!s.active) return;

        let fragmento = "";
        const isNoValorable = s.multi && Array.isArray(s.sel1) ? s.sel1.includes("No valorable") : s.sel1 === "No valorable";

        if (isNoValorable) {
            fragmento = eppLang === 'en' ? `${nombreEsfera(item.esfera)} not assessable` : `${String(item.esfera).trim()} no valorable`;
        } else {
            const lista = (Array.isArray(s.sel1) ? s.sel1 : [s.sel1]).map(v => etiqueta(v));
            // Los subtipos se aplican a la última opción marcada
            let ultima = lista.pop() || '';
            if (s.sel2) ultima = unirSub(ultima, s.sel2);
            if (s.sel3) ultima = unirSub(ultima, s.sel3);
            fragmento = formatList([...lista, ultima].filter(Boolean));
        }

        const line = config.formato === 'apartados' ? `${nombreEsfera(item.esfera)}: ${fragmento}.` : `${fragmento}.`;

        if (item.categoria === 'epp') {
            eppArr.push(line);
        } else if (config.mostrarRiesgo) {
            riesgoArr.push(line);
        }
    });

    if (config.formato === 'apartados') {
        document.getElementById('epp-text').value = [...eppArr, ...riesgoArr].join('\n');
    } else {
        let textoFinal = eppArr.join(' ');
        if (riesgoArr.length > 0) {
            textoFinal += (textoFinal ? '\n\n' : '') + riesgoArr.join(' ');
        }
        document.getElementById('epp-text').value = textoFinal;
    }
}

function copiarEPP() {
    const text = document.getElementById('epp-text').value;
    const ok = () => {
        const lbl = document.getElementById('epp-copy-lbl');
        if (!lbl) return;
        lbl.textContent = eppT().copiado;
        setTimeout(() => { lbl.textContent = eppT().copiar; }, 1500);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok);
    else { const ta = document.getElementById('epp-text'); ta.select(); document.execCommand('copy'); ok(); }
}

function reiniciarEPP() {
    dbEPP.forEach(item => {
        state[item.esfera] = { active: true, sel1: item.defecto || item.opciones[0], sel2: '', sel3: '', multi: false };
    });
    generarTextoFinal();
    if (window.activeEsfera) selectEsfera(window.activeEsfera);
}
