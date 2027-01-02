/**
 * aes.js - Titulación de antiepilépticos · PSQ AL DÍA v2.0
 *
 * Lee la pestaña AES: A fármaco · después, por cada paso, tres columnas:
 *   pauta "mañana-mediodía-noche" (mg) · objetivo (informativo, no se usa) · días hasta el siguiente paso.
 * El total de cada paso se calcula siempre sumando la pauta.
 * Funciona en su propia página (aes.html) y en el modal de la portada (acción iniciarAES).
 */
(function () {
    'use strict';

    const SHEET = 'AES';
    const LS_KEY = 'psq_idioma';

    const norm = s => String(s ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const num = s => parseFloat(String(s ?? '').trim().replace(',', '.'));

    const EN_DRUG = {
        'lamotrigina': 'Lamotrigine', 'valproico (planta)': 'Valproate (inpatient)', 'valproico (ambulatorio)': 'Valproate (outpatient)',
        'carbamazepina': 'Carbamazepine', 'oxcarbazepina': 'Oxcarbazepine', 'eslicarbazepina': 'Eslicarbazepine acetate',
        'topiramato': 'Topiramate', 'zonisamida': 'Zonisamide', 'gabapentina': 'Gabapentin', 'pregabalina': 'Pregabalin'
    };

    const I18N = {
        es: {
            title: 'Titulación de antiepilépticos', drug: 'Fármaco', select: 'Selecciona un fármaco…', target: 'Dosis objetivo',
            start: 'Fecha de inicio', generate: 'GENERAR PLAN', copy: 'COPIAR PAUTA', copied: '¡Copiada!',
            labels: { m: 'Mañana', md: 'Mediodía', n: 'Noche', total: 'Total' },
            step: 'PASO', perDay: 'mg/día', days: n => `${n} ${n === 1 ? 'día' : 'días'}`,
            range: (a, b) => `${a} – ${b}`, maint: 'dosis objetivo · mantener', from: 'Desde',
            reach: d => `Dosis objetivo el ${d}`,
            incomplete: 'Elige el fármaco, la dosis objetivo y la fecha de inicio.',
            loadError: 'No se han podido cargar los datos. Recarga la página.',
            adult: 'Pautas para adultos sin insuficiencia renal ni hepática. Ajusta el ritmo a la tolerancia y a la situación clínica.',
            disclaimer: 'Fuentes: fichas técnicas (CIMA, AEMPS), notas de seguridad de la AEMPS y Stahl. Guía del prescriptor. La dosificación debe supervisarse según la tolerancia clínica.'
        },
        en: {
            title: 'Antiseizure medication titration', drug: 'Drug', select: 'Select a drug…', target: 'Target dose',
            start: 'Start date', generate: 'GENERATE PLAN', copy: 'COPY SCHEDULE', copied: 'Copied!',
            labels: { m: 'Morning', md: 'Midday', n: 'Night', total: 'Total' },
            step: 'STEP', perDay: 'mg/day', days: n => `${n} ${n === 1 ? 'day' : 'days'}`,
            range: (a, b) => `${a} – ${b}`, maint: 'target dose · maintain', from: 'From',
            reach: d => `Target dose on ${d}`,
            incomplete: 'Choose the drug, target dose and start date.',
            loadError: 'Data could not be loaded. Please reload the page.',
            adult: 'Schedules for adults without renal or hepatic impairment. Adjust the pace to tolerability and the clinical situation.',
            disclaimer: 'Sources: summaries of product characteristics (CIMA, AEMPS), AEMPS safety notes and Stahl\'s Prescriber\'s Guide. Dosing should be supervised according to clinical tolerability.'
        }
    };

    const PAGE = {
        es: {
            'ui-main-title': 'Titulación de FAE',
            'ui-main-subtitle': 'Calendario de inicio de fármacos antiepilépticos con avisos de seguridad de ficha técnica.',
            'ui-i1-t': 'Seguridad', 'ui-i1-p': 'Escalada progresiva y avisos por fármaco: exantema, hiponatremia, HLA, embarazo e interacciones.',
            'ui-i2-t': 'Precisión', 'ui-i2-p': 'Calendario con fechas, duración de cada paso y día en que se alcanza la dosis objetivo.',
            'ui-i3-t': 'Individualizado', 'ui-i3-p': 'Selección de la dosis objetivo según la indicación y la respuesta del paciente.',
            'ui-loading': 'Cargando motor de titulación…',
            'ui-b-title': 'Fuentes', 'ui-back': 'VOLVER A HERRAMIENTAS'
        },
        en: {
            'ui-main-title': 'AED Titration',
            'ui-main-subtitle': 'Start-up calendar for antiseizure medications with safety warnings from the product information.',
            'ui-i1-t': 'Safety', 'ui-i1-p': 'Gradual escalation and drug-specific warnings: rash, hyponatraemia, HLA, pregnancy and interactions.',
            'ui-i2-t': 'Precision', 'ui-i2-p': 'Calendar with dates, the length of each step and the day the target dose is reached.',
            'ui-i3-t': 'Individualised', 'ui-i3-p': 'Choose the target dose according to the indication and the patient\'s response.',
            'ui-loading': 'Loading titration engine…',
            'ui-b-title': 'Sources', 'ui-back': 'BACK TO TOOLS'
        }
    };

    // Avisos por fármaco (independientes de la hoja). Fuentes: fichas técnicas en CIMA y notas de seguridad de la AEMPS.
    const AVISOS = [
        {
            re: /lamotrig/,
            es: {
                tit: 'Lamotrigina: esta pauta es SIN valproato y SIN inductores',
                items: [
                    '<b>Con valproato</b> (duplica sus niveles): la mitad de dosis y de ritmo. 25 mg a días alternos las semanas 1-2, 25 mg/día las semanas 3-4, 50 mg/día la semana 5 y 100 mg/día la semana 6.',
                    '<b>Con inductores</b> (carbamazepina, fenitoína, fenobarbital, primidona, rifampicina): el doble. 50 mg/día las semanas 1-2, 100 mg/día las semanas 3-4, 200 mg/día la semana 5, 300 mg/día la semana 6 y hasta 400 mg/día la semana 7.',
                    'Los anticonceptivos con estrógenos bajan sus niveles.',
                    'Si se interrumpe más de 5 semividas, hay que volver a titular desde el principio: unos 7 días en monoterapia (semivida ≈ 33 h), unos 15 con valproato (≈ 70 h) y unos 3 con inductores (≈ 14 h).',
                    'Ante cualquier exantema, suspender y valorar: el riesgo de exantema grave (Stevens-Johnson) aumenta con dosis iniciales altas o escaladas más rápidas de lo indicado.'
                ]
            },
            en: {
                tit: 'Lamotrigine: this schedule is WITHOUT valproate and WITHOUT inducers',
                items: [
                    '<b>With valproate</b> (doubles its levels): half the dose and pace. 25 mg every other day in weeks 1-2, 25 mg/day in weeks 3-4, 50 mg/day in week 5 and 100 mg/day in week 6.',
                    '<b>With inducers</b> (carbamazepine, phenytoin, phenobarbital, primidone, rifampicin): double. 50 mg/day in weeks 1-2, 100 mg/day in weeks 3-4, 200 mg/day in week 5, 300 mg/day in week 6 and up to 400 mg/day in week 7.',
                    'Oestrogen-containing contraceptives lower its levels.',
                    'If stopped for more than 5 half-lives, re-titrate from the start: about 7 days on monotherapy (half-life ≈ 33 h), about 15 with valproate (≈ 70 h) and about 3 with inducers (≈ 14 h).',
                    'Stop and assess at any rash: the risk of serious rash (Stevens-Johnson) rises with high starting doses or faster escalation than recommended.'
                ]
            }
        },
        {
            re: /valpro/,
            es: {
                tit: 'Valproato',
                items: [
                    '<b>Niñas y mujeres con capacidad de gestación:</b> no usar salvo que no haya alternativa y se cumpla el programa de prevención de embarazos. En el trastorno bipolar no debe usarse durante el embarazo.',
                    '<b>Varones:</b> posible riesgo de trastornos del neurodesarrollo en los hijos por exposición paterna; informar y valorar alternativas (AEMPS, 2024).',
                    'La dosis depende del peso. En manía, inicio de 750 mg/día o 20 mg/kg; dosis media de 1000-2000 mg/día; vigilancia estrecha por encima de 45 mg/kg/día. Las pautas de la tabla son para adultos de peso medio.',
                    'Rango de eficacia de niveles comunicado: 50-125 µg/mL.',
                    'Duplica los niveles de lamotrigina. En insuficiencia renal aumenta la fracción libre: reducir la dosis.',
                    'Controlar función hepática y hemograma (plaquetas); vigilar hepatotoxicidad, pancreatitis e hiperamoniemia.'
                ]
            },
            en: {
                tit: 'Valproate',
                items: [
                    '<b>Girls and women of childbearing potential:</b> do not use unless there is no alternative and the pregnancy prevention programme is followed. In bipolar disorder it must not be used during pregnancy.',
                    '<b>Men:</b> possible risk of neurodevelopmental disorders in children after paternal exposure; inform and consider alternatives (AEMPS, 2024).',
                    'Dose depends on weight. In mania, start at 750 mg/day or 20 mg/kg; mean dose 1000-2000 mg/day; monitor closely above 45 mg/kg/day. The table schedules are for adults of average weight.',
                    'Reported effective level range: 50-125 µg/mL.',
                    'Doubles lamotrigine levels. In renal impairment the free fraction rises: reduce the dose.',
                    'Monitor liver function and blood count (platelets); watch for hepatotoxicity, pancreatitis and hyperammonaemia.'
                ]
            }
        },
        {
            re: /^carbamaz/,
            es: {
                tit: 'Carbamazepina',
                items: [
                    'Antes de iniciar en pacientes de origen chino Han o tailandés, determinar HLA-B*1502 siempre que sea posible (riesgo de Stevens-Johnson). El alelo HLA-A*3101 también se asocia a reacciones cutáneas graves.',
                    'Niveles habituales en epilepsia: 4-12 µg/mL. Induce su propio metabolismo: repetir niveles tras las primeras semanas.',
                    'Inductor enzimático potente: reduce los niveles de anticonceptivos hormonales, lamotrigina, antipsicóticos y otros fármacos.',
                    'Hemograma, función hepática y sodio al inicio y durante el tratamiento. Contraindicada con antecedentes de depresión medular, porfiria hepática o bloqueo AV.'
                ]
            },
            en: {
                tit: 'Carbamazepine',
                items: [
                    'Before starting in patients of Han Chinese or Thai origin, test for HLA-B*1502 whenever possible (risk of Stevens-Johnson syndrome). HLA-A*3101 is also associated with serious skin reactions.',
                    'Usual levels in epilepsy: 4-12 µg/mL. It induces its own metabolism: repeat levels after the first weeks.',
                    'Potent enzyme inducer: lowers levels of hormonal contraceptives, lamotrigine, antipsychotics and other drugs.',
                    'Blood count, liver function and sodium at baseline and during treatment. Contraindicated with a history of bone marrow depression, hepatic porphyria or AV block.'
                ]
            }
        },
        {
            re: /^oxcarbaz/,
            es: {
                tit: 'Oxcarbazepina',
                items: [
                    'Ficha técnica: inicio de 600 mg/día en dos tomas y subidas de 600 mg/día como máximo a intervalos aproximadamente semanales.',
                    'Aclaramiento de creatinina < 30 mL/min: empezar con 300 mg/día y subir a intervalos de al menos una semana.',
                    'Riesgo de hiponatremia: controlar el sodio, sobre todo en ancianos o con diuréticos o ISRS.',
                    'Reduce la eficacia de los anticonceptivos hormonales.'
                ]
            },
            en: {
                tit: 'Oxcarbazepine',
                items: [
                    'SmPC: start at 600 mg/day in two doses and increase by no more than 600 mg/day at roughly weekly intervals.',
                    'Creatinine clearance < 30 mL/min: start at 300 mg/day and increase at intervals of at least one week.',
                    'Risk of hyponatraemia: monitor sodium, especially in older adults or with diuretics or SSRIs.',
                    'Reduces the efficacy of hormonal contraceptives.'
                ]
            }
        },
        {
            re: /^eslicarbaz/,
            es: { tit: 'Eslicarbazepina', items: ['Riesgo de hiponatremia: controlar el sodio.', 'Reduce la eficacia de los anticonceptivos hormonales.'] },
            en: { tit: 'Eslicarbazepine acetate', items: ['Risk of hyponatraemia: monitor sodium.', 'Reduces the efficacy of hormonal contraceptives.'] }
        },
        {
            re: /^topiram/,
            es: {
                tit: 'Topiramato',
                items: [
                    '<b>Programa de prevención de embarazos (AEMPS, 2023):</b> en mujeres con capacidad de gestación, anticoncepción altamente eficaz (o dos métodos complementarios) durante el tratamiento y hasta 4 semanas después.',
                    'Riesgo de litiasis renal (asegurar hidratación), acidosis metabólica, miopía aguda con glaucoma de ángulo cerrado y enlentecimiento cognitivo.',
                    'Por encima de 200 mg/día puede reducir la eficacia de los anticonceptivos con estrógenos.'
                ]
            },
            en: {
                tit: 'Topiramate',
                items: [
                    '<b>Pregnancy prevention programme (AEMPS, 2023):</b> women of childbearing potential need highly effective contraception (or two complementary methods) during treatment and for 4 weeks afterwards.',
                    'Risk of kidney stones (ensure hydration), metabolic acidosis, acute myopia with angle-closure glaucoma and cognitive slowing.',
                    'Above 200 mg/day it may reduce the efficacy of oestrogen-containing contraceptives.'
                ]
            }
        },
        {
            re: /^zonisam/,
            es: { tit: 'Zonisamida', items: ['Es una sulfonamida: contraindicada si hay hipersensibilidad a sulfonamidas.', 'Riesgo de litiasis renal, acidosis metabólica y oligohidrosis; asegurar hidratación.'] },
            en: { tit: 'Zonisamide', items: ['It is a sulfonamide: contraindicated in sulfonamide hypersensitivity.', 'Risk of kidney stones, metabolic acidosis and oligohidrosis; ensure hydration.'] }
        },
        {
            re: /^gabapent/,
            es: { tit: 'Gabapentina', items: ['Ajustar la dosis según el aclaramiento de creatinina (ficha técnica).', 'Somnolencia y mareo; riesgo de abuso y dependencia y de depresión respiratoria con opioides.'] },
            en: { tit: 'Gabapentin', items: ['Adjust the dose to creatinine clearance (SmPC).', 'Somnolence and dizziness; risk of misuse and dependence, and of respiratory depression with opioids.'] }
        },
        {
            re: /^pregabal/,
            es: {
                tit: 'Pregabalina',
                items: [
                    'Ficha técnica (TAG): inicio de 150 mg/día; 300 mg/día tras una semana, 450 mg/día tras otra y 600 mg/día tras otra. La pauta de la tabla empieza más bajo (75 mg/día).',
                    'Función renal (aclaramiento de creatinina): 30-60 mL/min, inicio 75 y máximo 300 mg/día; 15-30 mL/min, inicio 25-50 y máximo 150 mg/día; < 15 mL/min, inicio 25 y máximo 75 mg/día.',
                    'Riesgo de abuso y dependencia y de depresión respiratoria con opioides.'
                ]
            },
            en: {
                tit: 'Pregabalin',
                items: [
                    'SmPC (GAD): start at 150 mg/day; 300 mg/day after one week, 450 mg/day after another and 600 mg/day after another. The table schedule starts lower (75 mg/day).',
                    'Renal function (creatinine clearance): 30-60 mL/min, start 75 and maximum 300 mg/day; 15-30 mL/min, start 25-50 and maximum 150 mg/day; < 15 mL/min, start 25 and maximum 75 mg/day.',
                    'Risk of misuse and dependence, and of respiratory depression with opioids.'
                ]
            }
        }
    ];

    const st = {
        lang: (() => { try { return localStorage.getItem(LS_KEY) === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } })(),
        db: [], sel: { drug: '', target: '', start: '' }, ultimo: null
    };
    const T = () => I18N[st.lang];
    const $ = id => document.getElementById(id);
    const nombre = n => st.lang === 'en' ? (EN_DRUG[norm(n)] || n) : n;
    const fmtN = v => String(Math.round(v * 100) / 100).replace('.', st.lang === 'es' ? ',' : '.');

    function hoyLocal() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    // ------------------------------------------------------------------
    // Datos
    // ------------------------------------------------------------------
    function parsePauta(txt) {
        const partes = String(txt ?? '').split('-').map(p => p.trim());
        if (partes.length !== 3) return null;
        const v = partes.map(p => (p === '' ? 0 : num(p)));
        if (v.some(x => isNaN(x) || x < 0)) return null;
        return v;
    }

    function construirDB(rows) {
        return rows.filter(r => r && String(r[0] || '').trim() && norm(r[0]) !== 'farmaco').map(r => {
            const pasos = [];
            for (let i = 1; i < r.length; i += 3) {
                const tomas = parsePauta(r[i]);
                if (!tomas) continue;
                const total = tomas.reduce((a, b) => a + b, 0);
                if (!(total > 0)) continue;
                pasos.push({ tomas, total, dias: parseInt(r[i + 2], 10) || 0 });
            }
            return { nombre: String(r[0]).trim(), pasos };
        }).filter(d => d.pasos.length);
    }

    // ------------------------------------------------------------------
    // Motor
    // ------------------------------------------------------------------
    function generarPlan(drug, idxObjetivo, inicioISO) {
        if (!drug || !(idxObjetivo >= 0) || idxObjetivo >= drug.pasos.length || !/^\d{4}-\d{2}-\d{2}$/.test(inicioISO || '')) return null;
        const [y, m, d] = inicioISO.split('-').map(Number);
        const inicio = new Date(y, m - 1, d);
        if (isNaN(inicio.getTime())) return null;
        const pasos = [];
        let dia = 0;
        for (let i = 0; i <= idxObjetivo; i++) {
            const p = drug.pasos[i];
            const ultimo = i === idxObjetivo;
            // Un paso intermedio sin intervalo en la hoja dura 1 día para no solaparse con el siguiente
            const dur = ultimo ? null : Math.max(1, p.dias);
            const desde = new Date(inicio); desde.setDate(inicio.getDate() + dia);
            const hasta = dur ? new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + dia + dur - 1) : null;
            pasos.push({ n: i + 1, tomas: p.tomas, total: p.total, diaInicio: dia + 1, dur, desde, hasta, ultimo });
            if (dur) dia += dur;
        }
        return { pasos, diaObjetivo: dia + 1, fechaObjetivo: pasos[pasos.length - 1].desde };
    }

    function avisosPara(nombreFarmaco) {
        const n = norm(nombreFarmaco);
        return AVISOS.filter(a => a.re.test(n)).map(a => a[st.lang] || a.es);
    }

    // ------------------------------------------------------------------
    // Interfaz
    // ------------------------------------------------------------------
    function estilos() {
        if ($('aes-styles')) return;
        const style = document.createElement('style');
        style.id = 'aes-styles';
        style.textContent = `
            .aes-container { padding: 1.5rem; font-family: inherit; }
            .aes-head { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1.5rem; padding-right: 45px; flex-wrap: wrap; }
            .aes-head h2 { font-weight: 900; margin: 0; font-size: 1.3rem; }
            .aes-head .lang-toggle { display: flex; background: var(--surface-2, #f0f3f7); border-radius: .8rem; padding: 2px; }
            .aes-head .lang-btn { padding: 4px 10px; border-radius: .6rem; border: none; cursor: pointer; font-family: inherit; font-size: .72rem; font-weight: 800; color: var(--text-muted, #475569); background: transparent; }
            .aes-head .lang-btn.active { background: var(--surface, #fff); color: var(--brand, #256095); box-shadow: 0 2px 4px rgba(0,0,0,.06); }
            .aes-header-ui { background: var(--card, #fff); padding: 1.5rem; border-radius: 1.5rem; border: 1px solid var(--border, #e2e8f0); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); margin-bottom: 2rem; }
            .aes-input-group { margin-bottom: 1.2rem; }
            .aes-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
            @media (max-width: 480px) { .aes-grid { grid-template-columns: 1fr; gap: 0; } }
            .aes-label { display: block; font-size: 0.7rem; font-weight: 800; color: var(--text-muted, #475569); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem; }
            .aes-input { width: 100%; box-sizing: border-box; padding: 0.8rem 1rem; border-radius: 0.8rem; border: 2px solid var(--border, #e2e8f0); background: var(--bg, #fcfdfe); color: var(--text-main, #0f172a); font-size: 1rem; font-weight: 600; outline: none; transition: all 0.2s; }
            .aes-input:focus { border-color: var(--primary, #2563eb); box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12); }
            .aes-input:disabled { opacity: 0.6; }
            .btn-aes-gen { width: 100%; padding: 1rem; background: var(--primary, #2563eb); color: #fff; border: none; border-radius: 1rem; font-weight: 800; font-size: 0.9rem; cursor: pointer; transition: transform 0.2s; }
            .btn-aes-gen:active { transform: scale(0.98); }
            .aes-msg { text-align: center; color: var(--text-muted, #475569); font-size: 0.9rem; margin: 0.8rem 0 0; }
            .aes-timeline { position: relative; padding-left: 20px; border-left: 3px solid var(--border, #e2e8f0); margin-left: 10px; }
            .aes-card { background: var(--card, #fff); border: 1px solid var(--border, #e2e8f0); border-radius: 1.2rem; padding: 1.2rem; margin-bottom: 1rem; position: relative; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
            .aes-card::before { content: ''; position: absolute; left: -31px; top: 22px; width: 14px; height: 14px; background: var(--primary, #2563eb); border: 3px solid var(--card, #fff); border-radius: 50%; }
            .aes-card.final { border-color: var(--primary, #2563eb); }
            .aes-card-header { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 0.8rem; }
            .aes-step-badge { font-weight: 900; font-size: 0.65rem; color: var(--primary, #2563eb); background: rgba(37, 99, 235, 0.1); padding: 4px 8px; border-radius: 6px; }
            .aes-date-label { font-size: 0.85rem; font-weight: 700; color: var(--text-main, #0f172a); text-align: right; }
            .aes-date-sub { display: block; font-size: 0.72rem; font-weight: 600; color: var(--text-muted, #475569); }
            .aes-dose-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
            .dose-item { text-align: center; padding: 8px 4px; border-radius: 10px; background: var(--bg, #fcfdfe); border: 1px solid var(--border, #e2e8f0); }
            .dose-item.zero { opacity: 0.45; }
            .dose-item.highlight { background: var(--primary-light, #eff6ff); color: var(--primary, #2563eb); border-color: var(--primary, #2563eb); }
            .dose-val { display: block; font-weight: 900; font-size: 1rem; }
            .dose-lab { display: block; font-size: 0.6rem; text-transform: uppercase; font-weight: 700; opacity: 0.7; margin-bottom: 2px; }
            .aes-reach { font-weight: 800; font-size: 0.85rem; color: var(--primary, #2563eb); margin: 0 0 1rem; }
            .aes-aviso { background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.5); border-left: 4px solid #f59e0b; border-radius: 1rem; padding: 1rem 1.1rem; margin-bottom: 1.2rem; font-size: 0.85rem; line-height: 1.5; color: var(--text-main, #0f172a); }
            .aes-aviso .tit { display: block; font-weight: 800; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.05em; color: #b45309; margin-bottom: 0.4rem; }
            .aes-aviso ul { margin: 0.3rem 0 0; padding-left: 1.1rem; }
            .aes-aviso li { margin: 0.2rem 0; }
            .aes-note { font-size: 0.8rem; color: var(--text-muted, #475569); background: var(--bg, #f8fafc); border-left: 4px solid #94a3b8; border-radius: 0.8rem; padding: 0.8rem 1rem; margin-bottom: 1.2rem; }
            .aes-disclaimer { font-size: 0.7rem; color: var(--text-muted, #475569); text-align: center; margin-top: 2rem; line-height: 1.4; border-top: 1px dashed var(--border, #e2e8f0); padding-top: 1rem; }
            .btn-copiar-aes { width: 100%; margin-top: 1rem; background: var(--primary, #2563eb); color: #fff; border: none; padding: 0.8rem; border-radius: 0.8rem; font-weight: 700; cursor: pointer; transition: 0.2s; }
            .btn-copiar-aes:hover { opacity: 0.9; }
        `;
        document.head.appendChild(style);
    }

    function aplicarIdiomaPagina() {
        document.documentElement.lang = st.lang;
        const t = PAGE[st.lang];
        Object.keys(t).forEach(id => { const el = $(id); if (el) el.textContent = t[id]; });
    }

    function render() {
        const t = T();
        const c = $('modalData');
        if (!c) return;
        const opts = st.db.map((d, i) => `<option value="${i}" ${String(i) === st.sel.drug ? 'selected' : ''}>${esc(nombre(d.nombre))}</option>`).join('');
        c.innerHTML = `
        <div class="aes-container">
            <div class="aes-head">
                <h2>${t.title}</h2>
                <div class="lang-toggle">
                    <button type="button" class="lang-btn ${st.lang === 'es' ? 'active' : ''}" data-lang="es">ES</button>
                    <button type="button" class="lang-btn ${st.lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
                </div>
            </div>
            <div class="aes-header-ui">
                <div class="aes-input-group">
                    <label class="aes-label" for="aes_drug">${t.drug}</label>
                    <select id="aes_drug" class="aes-input">
                        <option value="" ${st.sel.drug ? '' : 'selected'} disabled>${t.select}</option>${opts}
                    </select>
                </div>
                <div class="aes-grid">
                    <div class="aes-input-group">
                        <label class="aes-label" for="aes_target">${t.target}</label>
                        <select id="aes_target" class="aes-input" disabled><option value="">—</option></select>
                    </div>
                    <div class="aes-input-group">
                        <label class="aes-label" for="aes_start">${t.start}</label>
                        <input type="date" id="aes_start" class="aes-input" value="${esc(st.sel.start || hoyLocal())}">
                    </div>
                </div>
                <button type="button" class="btn-aes-gen" id="aes_gen">${t.generate}</button>
                <p class="aes-msg" id="aes_msg" hidden></p>
            </div>
            <div id="aes-res-box" hidden></div>
        </div>`;
        actualizarObjetivos(st.sel.target);
        $('aes_drug').addEventListener('change', e => { st.sel.drug = e.target.value; st.sel.target = ''; actualizarObjetivos(); ocultarResultado(); });
        $('aes_target').addEventListener('change', e => { st.sel.target = e.target.value; ocultarResultado(); });
        $('aes_start').addEventListener('change', e => { st.sel.start = e.target.value; ocultarResultado(); });
        $('aes_gen').addEventListener('click', generar);
        c.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => cambiarIdioma(b.getAttribute('data-lang'))));
    }

    function actualizarObjetivos(sel) {
        const t = T();
        const s = $('aes_target');
        const drug = st.db[st.sel.drug];
        if (!drug) { s.innerHTML = '<option value="">—</option>'; s.disabled = true; return; }
        const def = sel !== undefined && sel !== '' ? String(sel) : String(drug.pasos.length - 1);
        s.innerHTML = drug.pasos.map((p, i) => `<option value="${i}" ${String(i) === def ? 'selected' : ''}>${fmtN(p.total)} ${t.perDay}</option>`).join('');
        s.disabled = false;
        st.sel.target = s.value;
    }

    function ocultarResultado() {
        const box = $('aes-res-box');
        if (box) { box.hidden = true; box.innerHTML = ''; }
        st.ultimo = null;
    }

    function fecha(d, largo) {
        const loc = st.lang === 'es' ? 'es-ES' : 'en-GB';
        return d.toLocaleDateString(loc, largo ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short' });
    }

    function generar() {
        const t = T();
        const msg = $('aes_msg');
        st.sel.start = $('aes_start').value;
        const drug = st.db[st.sel.drug];
        const plan = generarPlan(drug, parseInt(st.sel.target, 10), st.sel.start);
        if (!plan) { msg.textContent = t.incomplete; msg.hidden = false; return; }
        msg.hidden = true;
        st.ultimo = { drug, plan };

        const celda = (lab, v) => `<div class="dose-item ${v === 0 ? 'zero' : ''}"><span class="dose-lab">${lab}</span><span class="dose-val">${fmtN(v)}</span></div>`;
        const tarjetas = plan.pasos.map(p => `
            <div class="aes-card ${p.ultimo ? 'final' : ''}">
                <div class="aes-card-header">
                    <span class="aes-step-badge">${t.step} ${p.n}</span>
                    <span class="aes-date-label">${p.ultimo ? `${t.from} ${fecha(p.desde)}` : t.range(fecha(p.desde), fecha(p.hasta))}
                        <span class="aes-date-sub">${p.ultimo ? t.maint : t.days(p.dur)}</span></span>
                </div>
                <div class="aes-dose-grid">
                    ${celda(t.labels.m, p.tomas[0])}${celda(t.labels.md, p.tomas[1])}${celda(t.labels.n, p.tomas[2])}
                    <div class="dose-item highlight"><span class="dose-lab">${t.labels.total}</span><span class="dose-val">${fmtN(p.total)} <small>mg</small></span></div>
                </div>
            </div>`).join('');
        const avisos = avisosPara(drug.nombre).map(a => `<div class="aes-aviso"><span class="tit">${a.tit}</span><ul>${a.items.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('');

        const box = $('aes-res-box');
        box.innerHTML = `
            ${avisos}
            <div class="aes-note">${t.adult}</div>
            <p class="aes-reach">${t.reach(fecha(plan.fechaObjetivo, true))}</p>
            <div class="aes-timeline">${tarjetas}</div>
            <button type="button" class="btn-copiar-aes" id="aes_copy"><i class="far fa-copy"></i> ${t.copy}</button>
            <div class="aes-disclaimer">${t.disclaimer}</div>`;
        box.hidden = false;
        $('aes_copy').addEventListener('click', copiar);
    }

    function copiar() {
        const t = T();
        if (!st.ultimo) return;
        const { drug, plan } = st.ultimo;
        const L = t.labels;
        let txt = `${t.title.toUpperCase()}: ${nombre(drug.nombre)}\n--------------------------\n`;
        plan.pasos.forEach(p => {
            const cuando = p.ultimo ? `${t.from} ${fecha(p.desde)} (${t.maint})` : `${t.range(fecha(p.desde), fecha(p.hasta))} (${t.days(p.dur)})`;
            txt += `${t.step} ${p.n} · ${cuando}: ${L.m} ${fmtN(p.tomas[0])} | ${L.md} ${fmtN(p.tomas[1])} | ${L.n} ${fmtN(p.tomas[2])} | ${L.total} ${fmtN(p.total)} mg\n`;
        });
        const avisos = avisosPara(drug.nombre);
        avisos.forEach(a => { txt += `\n${a.tit}\n${a.items.map(x => '- ' + x.replace(/<[^>]+>/g, '')).join('\n')}\n`; });
        txt += `\n${t.adult}\n${t.disclaimer}`;
        const btn = $('aes_copy');
        const ok = () => { if (btn) { btn.innerHTML = `<i class="fas fa-check"></i> ${t.copied}`; setTimeout(() => { btn.innerHTML = `<i class="far fa-copy"></i> ${t.copy}`; }, 1800); } };
        try { navigator.clipboard.writeText(txt).then(ok, ok); } catch (e) { ok(); }
    }

    function cambiarIdioma(lang) {
        if (lang !== 'es' && lang !== 'en') return;
        const habiaPlan = !!st.ultimo;
        if ($('aes_start')) st.sel.start = $('aes_start').value;
        st.lang = lang;
        try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* sin almacenamiento */ }
        aplicarIdiomaPagina();
        render();
        if (habiaPlan) generar();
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
                console.error('AES: error cargando datos', e);
                c.innerHTML = `<p class="aes-msg" style="padding:4rem 2rem">${T().loadError}</p>`;
                return;
            }
        }
        render();
    }

    window.iniciarAES = iniciar;
    window.AESCore = { construirDB, generarPlan, parsePauta, avisosPara };
})();
