/**
 * abstinencia.js — Abstinencia alcohólica: unidades de alcohol y pauta de benzodiacepinas.
 * Se usa en la página /abstinencia-alcohol y puede abrirse en la ventana de la portada
 * (entrada de Hoja 1 con acción «iniciarAbstinencia» y script «abstinencia.js»).
 * Pinta la herramienta dentro de #modalData. No usa datos del Google Sheets.
 */
(function () {
    const LS_KEY = 'psq_idioma';

    // ---------- Datos clínicos ----------
    // Graduación media de partida (editable). «mix»: 10 % = media si cada tipo aporta la misma cantidad de alcohol puro.
    const BEBIDAS = {
        cerveza: { abv: 5, medidas: [200, 330, 1000] },
        vino: { abv: 13, medidas: [100, 750, 1000] },
        licor: { abv: 40, medidas: [50, 700, 1000] },
        mix: { abv: 10, medidas: [500, 1000] }
    };
    // Maudsley 15: dosis inicial de clordiazepóxido por toma (mg, 4 tomas/día) ≈ unidades británicas/día.
    // Tope: 40 mg por toma, la dosis de la tabla 4.6 (dependencia grave).
    const CDX_MAX = 40;
    // mg de cada fármaco por mg de clordiazepóxido (Ashton: 25 mg ≈ 10 mg de diazepam ≈ 15 mg de clorazepato)
    const FARMACOS = {
        clorazepato: { factor: 15 / 25, paso: () => 5 },
        diazepam: { factor: 10 / 25, paso: total => total >= 40 ? 5 : 2.5 }
    };
    // Dosis diaria como fracción de la del día 1
    const DESCENSOS = {
        5: [80, 60, 40, 20, 10].map(x => x / 80),                                // Maudsley 15, tabla 4.5
        7: [32, 24, 16, 12, 6, 4, 2].map(x => x / 32),                           // Guía británica 2026, tabla 5 (diazepam)
        10: [160, 160, 120, 100, 80, 60, 40, 30, 20, 10].map(x => x / 160)       // Maudsley 15, tabla 4.6 (sin el rescate del día 1)
    };

    const I18N = {
        es: {
            titulo: 'Abstinencia alcohólica',
            s1: 'Consumo diario', tipo: 'Bebida', cantidad: 'Cantidad al día', grad: 'Graduación (%)', anadir: 'Añadir otra bebida', quitar: 'Quitar bebida',
            bebidas: { cerveza: 'Cerveza', vino: 'Vino', licor: 'Licores y destilados', mix: 'Mezcla o sin precisar' },
            medidas: { cerveza: ['caña', 'tercio', 'litro'], vino: ['copa', 'botella', 'litro'], licor: ['copa', 'botella', 'litro'], mix: ['medio litro', 'litro'] },
            notaGrad: 'Graduación media orientativa; corrígela si conoces la de la bebida.',
            uk: 'unidades/día', ukSub: 'unidades británicas (8 g), las que usa Maudsley', g: 'g de alcohol puro', ube: 'UBE españolas (10 g)',
            vacio: 'Indica la cantidad diaria para calcular las unidades y la pauta.',
            s2: 'Situación clínica',
            checks: {
                prev: 'Abstinencia significativa previa',
                grave: 'Convulsiones o delirium tremens previos',
                mitad: 'Edad avanzada, o insuficiencia renal o hepática no grave: <b>pauta al 50 %</b>',
                hepgrave: 'Insuficiencia hepática grave',
                otros: 'Otro criterio de ingreso: embarazo, menor de edad, uso de benzodiacepinas u otras sustancias, comorbilidad médica o psiquiátrica, discapacidad intelectual o deterioro cognitivo, sin hogar o sin apoyo, desintoxicación ambulatoria fallida'
            },
            s3: 'Pauta de benzodiacepina', farmaco: 'Fármaco', regimen: 'Régimen', duracion: 'Duración', inicio: 'Primer día',
            farmacos: { clorazepato: 'Clorazepato', diazepam: 'Diazepam' }, marcas: { clorazepato: 'Tranxilium', diazepam: 'Valium y genéricos' },
            regimenes: { fija: 'Dosis fija', sintomas: 'Según síntomas', carga: 'Carga' },
            dias: 'días', dia: 'Día', tomas: ['Desayuno', 'Comida', 'Tarde', 'Noche'], total: 'Total',
            nivel: {
                bajo: ['Es posible que no necesite benzodiacepinas', 'Con 15 unidades/día o menos y sin abstinencia significativa previa, suele bastar con dosis muy pequeñas o con tratamiento de soporte. Vigila la aparición de síntomas.'],
                bajoAnt: ['Desintoxicación farmacológica probablemente necesaria', 'El consumo no supera 15 unidades/día, pero los antecedentes de abstinencia la justifican.'],
                medio: ['Desintoxicación farmacológica probablemente necesaria', 'Consumo superior a 15 unidades/día. Puede ser ambulatoria si hay un cuidador (idealmente las 24 horas), plan de contingencia, recogida diaria de la medicación y revisiones frecuentes.'],
                alto: ['Desintoxicación preferiblemente hospitalaria', 'Hay al menos un criterio de ingreso: ']
            },
            motivos: { u30: 'consumo superior a 30 unidades/día', grave: 'convulsiones o delirium tremens previos', mitad: 'edad avanzada o comorbilidad orgánica', hepgrave: 'insuficiencia hepática grave', otros: 'otro criterio marcado' },
            verPauta: 'Ver la pauta de todos modos',
            hepTxt: '<b>No se genera pauta.</b> Clorazepato y diazepam están contraindicados en la insuficiencia hepática grave (ficha técnica). Maudsley plantea una benzodiacepina de vida media corta, como lorazepam u oxazepam; precisa manejo hospitalario y dosis individualizada.',
            calc: (cdx, d) => `Dosis inicial equivalente a <b>${cdx} mg de clordiazepóxido 4 veces al día</b> aproximadamente (${d} mg/día).`,
            tope: 'Se aplica el tope de 40 mg de clordiazepóxido por toma, el máximo de las pautas de Maudsley. Por encima de 40 unidades/día no se extrapola: ajusta según la respuesta, con el paciente ingresado.',
            mitadTxt: 'Reducción del 50 % aplicada. Vigila especialmente la sedación por acumulación.',
            rescate: r => `<b>Rescate:</b> si reaparecen síntomas el día 1, una toma extra de ${r}. Si se necesita, revisa la pauta de los días siguientes.`,
            sobresed: '<b>Antes de cada dosis:</b> valora sedación y respiración; omite o reduce la toma si hay sedación excesiva.',
            ftDzp: 'El día 1 supera la dosis de la ficha técnica en la deprivación alcohólica (10 mg, 3 o 4 veces en las primeras 24 horas). La guía de Socidrogalcohol orienta entre 30 y 80 mg en ese periodo.',
            ftClz: 'La desintoxicación etílica figura en la ficha técnica de Tranxilium 50 mg comprimidos y del inyectable, no en la de las cápsulas de 5, 10 y 15 mg (dosis habitual de 5 a 30 mg/día).',
            lunes: 'Si es ambulatoria, conviene empezar en lunes para poder revisar al paciente a diario los primeros días.',
            totalCiclo: 'Total del ciclo', copiar: 'Copiar pauta para la historia', copiado: '¡Copiada!', noCopia: 'No se pudo copiar',
            redondeo: { clorazepato: 'Dosis redondeadas a 5 mg (cápsulas de 5, 10 y 15 mg; comprimidos de 50 mg).', diazepam: 'Dosis redondeadas a 2,5 o 5 mg (comprimidos de 2,5, 5 y 10 mg).' },
            sintomas: {
                clorazepato: 'Clorazepato <b>15 mg</b> por vía oral a demanda',
                diazepam: 'Diazepam <b>10 mg</b> por vía oral a demanda',
                li: ['Solo cuando haya síntomas objetivados con una escala validada, como máximo una dosis cada hora. Equivale a los 20–30 mg de clordiazepóxido de Maudsley (redondeado).',
                    'Reservado a unidades de hospitalización con personal entrenado y, en general, a pacientes sin complicaciones previas.',
                    'Controla pulso, tensión arterial, temperatura y nivel de conciencia.',
                    'Suele durar 24–48 horas; después se pasa a una pauta fija descendente individualizada. La dosis total diaria debería bajar desde el día 2.',
                    'Suele requerir menos dosis total que la pauta fija.']
            },
            carga: {
                t: 'Diazepam <b>20 mg</b> por vía oral cada hora, hasta <b>80 mg en 24 horas</b>',
                li: ['Se administra hasta lograr sedación ligera y no se repite hasta el día siguiente. Es el ejemplo de la guía australiana que recoge la guía británica de 2026; en algunos casos puede ser necesario superar los 80 mg.',
                    'Uso infrecuente: reservado a la abstinencia grave, en medio hospitalario, con personal entrenado y monitorización respiratoria.',
                    'Evítalo si hay riesgo de acumulación: edad avanzada o hepatopatía.'],
                noClz: 'Las guías consultadas no recogen una pauta de carga con clorazepato; se muestra la de diazepam.'
            },
            mitadAviso: 'Has marcado edad avanzada o insuficiencia de órgano: este régimen no lleva ajuste automático. Usa dosis menores y más espaciadas.',
            seg: ['<b>No iniciar</b> con el paciente intoxicado ni con alcoholemia muy alta o en ascenso.',
                'Contraindicaciones de ambos fármacos: miastenia gravis, insuficiencia respiratoria grave, apnea del sueño e insuficiencia hepática grave. Precaución con opioides y otros depresores.',
                'No prolongar la benzodiacepina más allá de la abstinencia aguda.',
                'Alternativa si hay alergia o antecedentes de abuso de benzodiacepinas: carbamazepina.'],
            tabs: { sint: 'Abstinencia', tiam: 'Tiamina', som: 'Síntomas somáticos' },
            sint: [
                ['Abstinencia leve', '3–12 h', 'Pico a las 24–48 h. Hasta 14 días.', 'Ansiedad, irritabilidad, agitación, temblor de manos, lengua y párpados, sudoración, náuseas, vómitos, diarrea, fiebre, taquicardia, hipertensión sistólica y malestar general.', 'Puede empezar antes de que la alcoholemia llegue a cero. Puede ser autolimitada; se alivia con benzodiacepinas y soporte. Vigila las constantes.'],
                ['Convulsiones generalizadas', '12–18 h', 'Pueden aparecer con alcoholemia aún positiva.', 'Una primera crisis obliga a descartar patología orgánica o epilepsia.', 'Las benzodiacepinas de acción prolongada son la profilaxis recomendada si hay antecedentes. La fenitoína no las previene. No hay evidencia para añadir anticonvulsivantes de forma profiláctica.'],
                ['Delirium tremens', '72–96 h', '3–5 % de los ingresados por abstinencia. Mortalidad del 10–20 % sin tratamiento.', 'Obnubilación y confusión, alucinaciones vívidas visuales y táctiles, temblor intenso, hiperactividad autonómica, delirios paranoides, agitación e insomnio. Pródromos: insomnio nocturno, inquietud, miedo y confusión.', '<b>Emergencia médica:</b> traslado urgente a un hospital general. Requiere dosis mayores de benzodiacepinas y más cautela con los antipsicóticos.']
            ],
            riesgoDT: '<b>Factores de riesgo de delirium tremens:</b> dependencia grave, desintoxicación sin supervisión, ingresos previos por abstinencia, enfermedad médica concurrente, delirium tremens o convulsiones previos, hipopotasemia, hipomagnesemia, déficit de tiamina y abstinencia mal tratada.',
            tiam: [
                ['Riesgo bajo', 'Buena nutrición, sin complicaciones neuropsiquiátricas', '<b>300 mg/día v.o.</b> durante la desintoxicación y mientras siga bebiendo.'],
                ['Riesgo alto, ambulatorio', 'Pérdida de peso, dieta pobre, IMC < 18 u otros signos de malnutrición', '<b>200–300 mg i.m. una vez al día, al menos 3 días</b>; después, vía oral.'],
                ['Riesgo alto, hospital', 'Lo anterior, hepatopatía descompensada o enfermedad aguda', '<b>200–300 mg i.m. o i.v. una vez al día, 3–5 días</b>, con revisión diaria; después, vía oral.'],
                ['Sospecha de Wernicke', 'Basta un signo: ataxia, hipotermia, hipotensión, confusión, oftalmoplejía o nistagmo, alteración de la memoria, coma', '<b>Urgencia hospitalaria.</b> 300–500 mg i.v. 3 veces al día, 3–5 días; si persisten los síntomas, 300–500 mg/día otros 3–5 días (guía británica, 2026).']
            ],
            tiamNotas: ['Administra la tiamina antes de aportar glucosa: una sobrecarga de glucosa puede precipitar un Wernicke.', 'La tríada clásica (oftalmoplejía, ataxia y confusión) rara vez está completa. Sin tratamiento, puede evolucionar a síndrome de Korsakoff.', 'En España: Benerva 300 mg comprimidos y Benerva 100 mg/ml, ampollas de 1 ml (i.m. o i.v. lenta). Las pautas parenterales de la tabla superan la posología habitual de la ficha técnica (hasta 200 mg/día, y hasta 1.000 mg en las primeras 12 horas en urgencias). El comprimido no está previsto para más de 2 semanas seguidas.'],
            som: [
                ['Deshidratación', 'Asegurar la ingesta de líquidos y el equilibrio electrolítico. Puede precipitar arritmias graves.'],
                ['Dolor', 'Paracetamol. En alcoholismo crónico, máximo 2 g/día (ficha técnica).'],
                ['Náuseas y vómitos', 'Metoclopramida 10 mg, hasta 3 veces al día, separadas al menos 6 horas. Máximo 30 mg/día y 5 días (ficha técnica).'],
                ['Diarrea', 'Loperamida.'],
                ['Prurito', 'Antihistamínicos orales. Es frecuente, también sin hepatopatía. Si son sedantes, suman sedación a la benzodiacepina.']
            ],
            fuentes: 'Fuentes', aviso: 'Herramienta de apoyo para profesionales. La dosis calculada es un punto de partida: ajústala a diario según los síntomas, la sedación y el contexto clínico.',
            copia: { tit: 'PAUTA DE DESINTOXICACIÓN ALCOHÓLICA', cons: 'Consumo', tiam: 'Tiamina: 300 mg/día v.o. si el riesgo de Wernicke es bajo; 200–300 mg/día i.m. o i.v. (3–5 días) si es alto.', resc: 'Rescate día 1' }
        },
        en: {
            titulo: 'Alcohol withdrawal',
            s1: 'Daily intake', tipo: 'Drink', cantidad: 'Amount per day', grad: 'Strength (% ABV)', anadir: 'Add another drink', quitar: 'Remove drink',
            bebidas: { cerveza: 'Beer', vino: 'Wine', licor: 'Spirits', mix: 'Mixed or unspecified' },
            medidas: { cerveza: ['small glass', 'bottle', 'litre'], vino: ['glass', 'bottle', 'litre'], licor: ['measure', 'bottle', 'litre'], mix: ['half litre', 'litre'] },
            notaGrad: 'Approximate average strength; correct it if you know the actual one.',
            uk: 'units/day', ukSub: 'UK units (8 g), as used by Maudsley', g: 'g of pure alcohol', ube: 'Spanish standard drinks (10 g)',
            vacio: 'Enter the daily amount to calculate the units and the regimen.',
            s2: 'Clinical situation',
            checks: {
                prev: 'Previous significant withdrawal',
                grave: 'Previous seizures or delirium tremens',
                mitad: 'Older age, or non-severe renal or hepatic impairment: <b>50% regimen</b>',
                hepgrave: 'Severe hepatic impairment',
                otros: 'Other in-patient criterion: pregnancy, minor, use of benzodiazepines or other substances, medical or psychiatric comorbidity, learning disability or cognitive impairment, homeless or no support, failed community detoxification'
            },
            s3: 'Benzodiazepine regimen', farmaco: 'Drug', regimen: 'Regimen', duracion: 'Duration', inicio: 'First day',
            farmacos: { clorazepato: 'Clorazepate', diazepam: 'Diazepam' }, marcas: { clorazepato: 'Tranxilium', diazepam: 'Valium and generics' },
            regimenes: { fija: 'Fixed dose', sintomas: 'Symptom-triggered', carga: 'Front-loading' },
            dias: 'days', dia: 'Day', tomas: ['Morning', 'Midday', 'Evening', 'Night'], total: 'Total',
            nivel: {
                bajo: ['Benzodiazepines may not be needed', 'At 15 units/day or less and without previous significant withdrawal, very small doses or supportive care are usually enough. Watch for emerging symptoms.'],
                bajoAnt: ['Assisted withdrawal likely to be needed', 'Intake does not exceed 15 units/day, but the withdrawal history justifies it.'],
                medio: ['Assisted withdrawal likely to be needed', 'Intake above 15 units/day. Community detoxification is possible with a carer (ideally 24 hours a day), a contingency plan, daily medication pick-up and frequent review.'],
                alto: ['In-patient detoxification preferred', 'At least one in-patient criterion is present: ']
            },
            motivos: { u30: 'intake above 30 units/day', grave: 'previous seizures or delirium tremens', mitad: 'older age or physical comorbidity', hepgrave: 'severe hepatic impairment', otros: 'other criterion ticked' },
            verPauta: 'Show the regimen anyway',
            hepTxt: '<b>No regimen is generated.</b> Clorazepate and diazepam are contraindicated in severe hepatic impairment (Spanish SmPC). Maudsley suggests a short-acting benzodiazepine such as lorazepam or oxazepam; this needs hospital care and individualised dosing.',
            calc: (cdx, d) => `Starting dose equivalent to about <b>${cdx} mg of chlordiazepoxide four times a day</b> (${d} mg/day).`,
            tope: 'Capped at 40 mg of chlordiazepoxide per dose, the highest in the Maudsley regimens. Above 40 units/day the dose is not extrapolated: adjust to response, as an in-patient.',
            mitadTxt: '50% reduction applied. Watch closely for sedation due to accumulation.',
            rescate: r => `<b>Rescue:</b> if symptoms break through on day 1, one extra dose of ${r}. If it is needed, review the regimen for the following days.`,
            sobresed: '<b>Before each dose:</b> check sedation and breathing; omit or reduce the dose if the patient is over-sedated.',
            ftDzp: 'Day 1 exceeds the Spanish SmPC dose for alcohol withdrawal (10 mg, 3 or 4 times in the first 24 hours). The Socidrogalcohol guideline suggests 30 to 80 mg over that period.',
            ftClz: 'In Spain, alcohol detoxification is a licensed indication of Tranxilium 50 mg tablets and of the injection, not of the 5, 10 and 15 mg capsules (usual dose 5 to 30 mg/day).',
            lunes: 'For community detoxification, a Monday start makes daily review easier over the first days.',
            totalCiclo: 'Course total', copiar: 'Copy regimen for the notes', copiado: 'Copied!', noCopia: 'Could not copy',
            redondeo: { clorazepato: 'Doses rounded to 5 mg (5, 10 and 15 mg capsules; 50 mg tablets).', diazepam: 'Doses rounded to 2.5 or 5 mg (2.5, 5 and 10 mg tablets).' },
            sintomas: {
                clorazepato: 'Clorazepate <b>15 mg</b> orally as needed',
                diazepam: 'Diazepam <b>10 mg</b> orally as needed',
                li: ['Only when symptoms are confirmed with a validated scale, at most one dose per hour. Equivalent to the 20–30 mg of chlordiazepoxide in Maudsley (rounded).',
                    'Reserved for in-patient units with trained staff and, in general, for patients without previous complications.',
                    'Monitor pulse, blood pressure, temperature and level of consciousness.',
                    'Usually lasts 24–48 hours, followed by an individualised fixed-dose reducing schedule. The total daily dose should fall from day 2.',
                    'Usually requires a lower total dose than the fixed regimen.']
            },
            carga: {
                t: 'Diazepam <b>20 mg</b> orally every hour, up to <b>80 mg in 24 hours</b>',
                li: ['Given until light sedation is achieved and not repeated until the next day. This is the Australian guideline example quoted in the 2026 UK guideline; some cases may need more than 80 mg.',
                    'Infrequently used: reserved for severe withdrawal, in hospital, with trained staff and respiratory monitoring.',
                    'Avoid if there is a risk of accumulation: older age or liver disease.'],
                noClz: 'The guidelines consulted give no front-loading regimen for clorazepate; the diazepam one is shown.'
            },
            mitadAviso: 'You ticked older age or organ impairment: this regimen is not adjusted automatically. Use lower, more widely spaced doses.',
            seg: ['<b>Do not start</b> if the patient is intoxicated or the blood alcohol level is very high or still rising.',
                'Contraindications for both drugs: myasthenia gravis, severe respiratory failure, sleep apnoea and severe hepatic impairment. Caution with opioids and other depressants.',
                'Do not continue the benzodiazepine beyond acute withdrawal.',
                'Alternative in case of allergy to or previous misuse of benzodiazepines: carbamazepine.'],
            tabs: { sint: 'Withdrawal', tiam: 'Thiamine', som: 'Somatic symptoms' },
            sint: [
                ['Mild withdrawal', '3–12 h', 'Peaks at 24–48 h. Up to 14 days.', 'Anxiety, irritability, agitation, tremor of hands, tongue and eyelids, sweating, nausea, vomiting, diarrhoea, fever, tachycardia, systolic hypertension and general malaise.', 'May start before the blood alcohol level reaches zero. May be self-limiting; eased by benzodiazepines and supportive care. Monitor vital signs.'],
                ['Generalised seizures', '12–18 h', 'May occur while blood alcohol is still positive.', 'A first seizure requires investigation to rule out organic disease or epilepsy.', 'Long-acting benzodiazepines are the recommended prophylaxis if there is a history of seizures. Phenytoin does not prevent them. There is no evidence for adding prophylactic anticonvulsants.'],
                ['Delirium tremens', '72–96 h', '3–5% of those admitted for withdrawal. Mortality 10–20% if untreated.', 'Clouding of consciousness and confusion, vivid visual and tactile hallucinations, marked tremor, autonomic hyperactivity, paranoid delusions, agitation and insomnia. Prodrome: night-time insomnia, restlessness, fear and confusion.', '<b>Medical emergency:</b> prompt transfer to a general hospital. Needs larger doses of benzodiazepines and more caution with antipsychotics.']
            ],
            riesgoDT: '<b>Risk factors for delirium tremens:</b> severe dependence, unsupervised detoxification, previous admissions for withdrawal, concurrent medical illness, previous delirium tremens or seizures, low potassium, low magnesium, thiamine deficiency and inadequately treated withdrawal.',
            tiam: [
                ['Low risk', 'Well nourished, no neuropsychiatric complications', '<b>300 mg/day orally</b> during detoxification and while drinking continues.'],
                ['High risk, community', 'Weight loss, poor diet, BMI < 18 or other signs of malnutrition', '<b>200–300 mg IM once daily for at least 3 days</b>, then oral.'],
                ['High risk, hospital', 'As above, decompensated liver disease or acute illness', '<b>200–300 mg IM or IV once daily for 3–5 days</b> with daily review, then oral.'],
                ['Suspected Wernicke’s', 'One sign is enough: ataxia, hypothermia, hypotension, confusion, ophthalmoplegia or nystagmus, memory disturbance, coma', '<b>Hospital emergency.</b> 300–500 mg IV 3 times a day for 3–5 days; if symptoms persist, 300–500 mg/day for a further 3–5 days (UK guideline, 2026).']
            ],
            tiamNotas: ['Give thiamine before glucose: a glucose load can precipitate Wernicke’s encephalopathy.', 'The classic triad (ophthalmoplegia, ataxia and confusion) is rarely complete. Untreated, it may progress to Korsakoff’s syndrome.', 'In Spain: Benerva 300 mg tablets and Benerva 100 mg/ml, 1 ml ampoules (IM or slow IV). The parenteral regimens in the table exceed the usual SmPC dose (up to 200 mg/day, and up to 1,000 mg in the first 12 hours in emergencies). The tablet is not intended for more than 2 weeks of continuous use.'],
            som: [
                ['Dehydration', 'Ensure adequate fluid intake and electrolyte balance. It can precipitate life-threatening arrhythmia.'],
                ['Pain', 'Paracetamol. In chronic alcohol use, maximum 2 g/day (Spanish SmPC).'],
                ['Nausea and vomiting', 'Metoclopramide 10 mg, up to 3 times a day, at least 6 hours apart. Maximum 30 mg/day and 5 days (Spanish SmPC).'],
                ['Diarrhoea', 'Loperamide.'],
                ['Itching', 'Oral antihistamines. Common, even without liver disease. Sedating ones add to benzodiazepine sedation.']
            ],
            fuentes: 'Sources', aviso: 'Support tool for professionals. The calculated dose is a starting point: adjust it daily to symptoms, sedation and clinical context.',
            copia: { tit: 'ALCOHOL DETOXIFICATION REGIMEN', cons: 'Intake', tiam: 'Thiamine: 300 mg/day orally if the risk of Wernicke’s is low; 200–300 mg/day IM or IV (3–5 days) if high.', resc: 'Day 1 rescue' }
        }
    };

    // Textos fijos de la página /abstinencia-alcohol (id del elemento → texto)
    const PAGE = {
        es: {
            'ui-nav': 'Herramientas', 'ui-main-title': 'Abstinencia alcohólica', 'ui-main-subtitle': 'De las unidades de alcohol a la pauta de benzodiacepinas, con calendario.',
            'ui-c1-t': 'Unidades de alcohol', 'ui-c1-p': 'Calcula gramos y unidades a partir de la bebida, la cantidad diaria y la graduación.',
            'ui-c2-t': 'Pauta con calendario', 'ui-c2-p': 'Clorazepato o diazepam en descenso de 5, 7 o 10 días, con fechas y lista para copiar en la historia.',
            'ui-c3-t': 'Tratamiento completo', 'ui-c3-p': 'Complicaciones de la abstinencia, tiamina y síntomas somáticos, según Maudsley 15.',
            'ui-volver': 'VOLVER A HERRAMIENTAS', 'ui-pie': 'Herramientas clínicas'
        },
        en: {
            'ui-nav': 'Tools', 'ui-main-title': 'Alcohol withdrawal', 'ui-main-subtitle': 'From alcohol units to a dated benzodiazepine regimen.',
            'ui-c1-t': 'Alcohol units', 'ui-c1-p': 'Works out grams and units from the drink, the daily amount and its strength.',
            'ui-c2-t': 'Dated regimen', 'ui-c2-p': 'Clorazepate or diazepam tapered over 5, 7 or 10 days, with dates and ready to copy into the notes.',
            'ui-c3-t': 'Complete management', 'ui-c3-p': 'Withdrawal complications, thiamine and somatic symptoms, based on Maudsley 15.',
            'ui-volver': 'BACK TO TOOLS', 'ui-pie': 'Clinical tools'
        }
    };

    let lang = (() => { try { return localStorage.getItem(LS_KEY) === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } })();
    let st;
    const T = () => I18N[lang];
    const $ = id => document.getElementById(id);
    const num = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return x > 0 ? x : 0; };
    const fmt = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB', { maximumFractionDigits: d });
    const mg = x => x ? fmt(x) + ' mg' : '—';
    const pad = n => String(n).padStart(2, '0');
    const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const fecha = n => { const [y, m, d] = st.inicio.split('-').map(Number); return new Date(y, m - 1, d + n); };
    const fmtFecha = d => d.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

    const estadoInicial = () => ({
        filas: [{ tipo: 'cerveza', cant: '', u: 'ml', abv: BEBIDAS.cerveza.abv }],
        checks: { prev: false, grave: false, mitad: false, hepgrave: false, otros: false },
        farmaco: 'clorazepato', regimen: 'fija', dias: null, inicio: iso(new Date()), forzar: false, tab: 'sint'
    });

    // ---------- Cálculo ----------
    const mlPuro = () => st.filas.reduce((s, f) => s + num(f.cant) * (f.u === 'l' ? 1000 : 1) * Math.min(num(f.abv), 100) / 100, 0);

    function calcular() {
        const ml = mlPuro(), u = ml / 10, c = st.checks;
        const cdx = Math.min(u, CDX_MAX) * (c.mitad ? 0.5 : 1);          // mg de clordiazepóxido por toma
        const auto = u > 30 || c.grave ? 10 : u > 20 ? 7 : 5;
        const motivos = [u > 30 && 'u30', c.grave && 'grave', c.mitad && 'mitad', c.hepgrave && 'hepgrave', c.otros && 'otros'].filter(Boolean);
        const antecedentes = c.prev || c.grave;
        const nivel = u <= 15 && !antecedentes ? 'bajo' : motivos.length ? 'alto' : u <= 15 ? 'bajoAnt' : 'medio';
        return { ml, g: ml * 0.8, u, cdx, dias: st.dias || auto, motivos, nivel };
    }

    // Reparte la dosis diaria en 4 tomas; lo que sobra va antes a la noche, luego al desayuno y a la tarde
    function repartir(total, f) {
        const paso = f.paso(total), n = Math.max(1, Math.round(total / paso)), base = Math.floor(n / 4), t = [base, base, base, base];
        [3, 0, 2].slice(0, n % 4).forEach(i => t[i]++);
        return t.map(x => x * paso);
    }
    function pauta(r) {
        const f = FARMACOS[st.farmaco];
        return DESCENSOS[r.dias].map(x => { const tomas = repartir(r.cdx * 4 * f.factor * x, f); return { tomas, total: tomas.reduce((a, b) => a + b, 0) }; });
    }

    // ---------- Interfaz ----------
    const ESTILOS = `
.aa-app { padding: 1.5rem; color: var(--text-main); }
.aa-main .aa-app { padding: 0; }
body.psq-tool .aa-main #modalData { border: none; box-shadow: none; background: transparent; }
.aa-titulo { margin: 0 0 1rem; font-size: 1.35rem; }
.aa-main .aa-titulo { display: none; }
.aa-card { background: var(--surface, #fff); border: 1px solid var(--border); border-radius: var(--radius, 18px); box-shadow: var(--shadow-sm); padding: 1.4rem; margin-bottom: 1.2rem; }
.aa-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1rem; }
.aa-card h3 { margin: 0; font-size: 1.1rem; font-weight: 800; letter-spacing: -.01em; }
.aa-card h3.solo { margin-bottom: 1rem; }
.aa-lang { display: flex; background: var(--surface-2, #f0f3f7); border-radius: .8rem; padding: 2px; }
.aa-lang button { padding: 4px 10px; border-radius: .6rem; border: none; cursor: pointer; font-size: .72rem; font-weight: 800; color: var(--text-muted); background: transparent; }
.aa-lang button.on { background: var(--surface, #fff); color: var(--brand); box-shadow: 0 2px 4px rgba(0,0,0,.06); }
.aa-l { display: block; font-size: .78rem; font-weight: 700; color: var(--text-muted); margin-bottom: .35rem; }
.aa-in { width: 100%; min-width: 0; box-sizing: border-box; height: 48px; padding: 0 .8rem; border-radius: 12px; border: 2px solid var(--border); background: var(--bg, #f8fafc); color: var(--text-main); font: inherit; font-size: 1rem; }
.aa-in:focus-visible, .aa-app button:focus-visible, .aa-check input:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
.aa-fila { display: grid; grid-template-columns: 1.3fr 1.5fr .9fr 40px; gap: .7rem; align-items: end; padding-bottom: 1rem; margin-bottom: 1rem; border-bottom: 1px solid var(--border); }
.aa-cant { display: grid; grid-template-columns: 1fr 72px; gap: .35rem; }
.aa-chips { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: .4rem; }
.aa-chips button { border: 1px solid var(--border); background: var(--surface, #fff); color: var(--text-main); border-radius: 999px; padding: .45rem .8rem; font: inherit; font-size: .82rem; cursor: pointer; }
.aa-chips button:hover { border-color: var(--brand); color: var(--brand); }
.aa-x { height: 48px; border: none; background: transparent; color: var(--text-muted); cursor: pointer; font-size: 1rem; }
.aa-add { border: none; background: transparent; color: var(--brand); font: inherit; font-weight: 700; font-size: .92rem; cursor: pointer; padding: .4rem 0; }
.aa-nota { font-size: .83rem; color: var(--text-muted); line-height: 1.5; margin: .4rem 0 0; }
.aa-uds { margin-top: 1rem; border-radius: 16px; background: var(--brand-soft, #eef4fb); padding: 1.1rem 1.2rem; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .8rem 1.5rem; }
.aa-uds .n { font-size: 2.3rem; font-weight: 900; line-height: 1.1; font-variant-numeric: tabular-nums; }
.aa-uds .n small { font-size: 1rem; font-weight: 700; }
.aa-uds .s { font-size: .83rem; color: var(--text-muted); }
.aa-uds .o { font-size: .92rem; line-height: 1.6; font-variant-numeric: tabular-nums; }
.aa-check { display: flex; gap: .7rem; align-items: flex-start; padding: .55rem 0; font-size: .93rem; line-height: 1.45; cursor: pointer; }
.aa-check input { width: 20px; height: 20px; margin: .05rem 0 0; flex: none; accent-color: var(--brand); }
.aa-msg { border-radius: 14px; padding: .9rem 1.1rem; font-size: .92rem; line-height: 1.5; background: var(--surface-2, #f0f3f7); margin-bottom: 1.1rem; }
.aa-msg b.t { display: block; margin-bottom: .15rem; }
.aa-msg.alto { background: #fdecec; color: #7f1d1d; }
.aa-msg.medio { background: #fff4e0; color: #7a3e06; }
.aa-opts { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.1rem; }
.aa-seg { display: flex; background: var(--border); border-radius: 14px; padding: 3px; gap: 3px; }
.aa-seg button { flex: 1; min-width: 0; min-height: 42px; border: none; background: transparent; border-radius: 11px; padding: .35rem .4rem; font: inherit; font-size: .86rem; font-weight: 700; color: var(--text-muted); cursor: pointer; line-height: 1.2; }
.aa-seg button.on { background: var(--surface, #fff); color: var(--brand); box-shadow: 0 1px 3px rgba(0,0,0,.12); }
.aa-seg small { display: block; font-weight: 500; font-size: .72rem; }
.aa-t { width: 100%; border-collapse: collapse; font-size: .92rem; font-variant-numeric: tabular-nums; margin-top: .9rem; }
.aa-t th { font-size: .76rem; color: var(--text-muted); text-align: right; padding: 0 .4rem .5rem; font-weight: 700; }
.aa-t th:first-child, .aa-t td:first-child { text-align: left; padding-left: 0; }
.aa-t td { padding: .55rem .4rem; border-top: 1px solid var(--border); text-align: right; white-space: nowrap; }
.aa-t td:first-child b { display: block; }
.aa-t td:first-child span { font-size: .8rem; color: var(--text-muted); }
.aa-t td:last-child, .aa-t th:last-child { padding-right: 0; }
.aa-t td:last-child { font-weight: 800; color: var(--brand); }
.aa-ul { margin: 1rem 0 0; padding-left: 1.1rem; font-size: .88rem; line-height: 1.5; }
.aa-ul li { margin-bottom: .4rem; }
.aa-btn { width: 100%; min-height: 48px; margin-top: 1rem; border: none; border-radius: 12px; background: var(--btn-bg, #256095); color: var(--btn-text, #fff); font: inherit; font-weight: 800; cursor: pointer; }
.aa-btn.sec { background: var(--surface-2, #f0f3f7); color: var(--text-main); margin-top: 0; }
.aa-dosis { font-size: 1.15rem; margin: 0; line-height: 1.4; }
.aa-info > div { padding: 1rem 0; border-top: 1px solid var(--border); }
.aa-info > div:first-child { border-top: none; }
.aa-info h4 { margin: 0; font-size: 1rem; display: flex; justify-content: space-between; gap: 1rem; }
.aa-info h4 span { color: var(--brand); white-space: nowrap; font-variant-numeric: tabular-nums; }
.aa-info p { margin: .35rem 0 0; font-size: .91rem; line-height: 1.5; }
.aa-info p.m { color: var(--text-muted); font-size: .86rem; }
.aa-ref { font-size: .82rem; color: var(--text-muted); line-height: 1.5; padding: 0 .2rem; }
.aa-ref p { margin: 0 0 .6rem; }
.aa-ref a { color: var(--brand); }
:root[data-theme="dark"] .aa-msg.alto { background: #451a1d; color: #fecaca; }
:root[data-theme="dark"] .aa-msg.medio { background: #43300f; color: #fde3b3; }
@media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) .aa-msg.alto { background: #451a1d; color: #fecaca; }
    :root:not([data-theme="light"]) .aa-msg.medio { background: #43300f; color: #fde3b3; }
}
@media (max-width: 600px) {
    .aa-card { padding: 1.1rem; }
    .aa-fila { grid-template-columns: 1fr 96px 32px; }
    .aa-fila .c-cant { grid-column: 1 / -1; grid-row: 2; }
    .aa-opts { grid-template-columns: 1fr; }
    .aa-t { font-size: .84rem; }
    .aa-t .u { display: none; }
    .aa-t th { font-size: .68rem; padding-left: .1rem; padding-right: .1rem; }
    .aa-t td:first-child span { font-size: .75rem; }
    .aa-t td { padding-left: .1rem; padding-right: .1rem; }
}`;

    const seg = (grupo, ops, sel, etiqueta) => `<div class="aa-seg" role="group" aria-label="${etiqueta}">${ops.map(([v, h]) =>
        `<button type="button" data-set="${grupo}" data-v="${v}" class="${String(v) === String(sel) ? 'on' : ''}" aria-pressed="${String(v) === String(sel)}">${h}</button>`).join('')}</div>`;

    function htmlFilas() {
        const t = T();
        return st.filas.map((f, i) => `
        <div class="aa-fila">
            <div><label class="aa-l" for="aa-tipo-${i}">${t.tipo}</label><select class="aa-in" id="aa-tipo-${i}" data-f="${i}" data-k="tipo">${Object.keys(BEBIDAS).map(b => `<option value="${b}" ${b === f.tipo ? 'selected' : ''}>${t.bebidas[b]}</option>`).join('')}</select></div>
            <div class="c-cant"><label class="aa-l" for="aa-cant-${i}">${t.cantidad}</label><div class="aa-cant">
                <input class="aa-in" id="aa-cant-${i}" data-f="${i}" data-k="cant" type="number" inputmode="decimal" min="0" step="any" placeholder="0" value="${f.cant}">
                <select class="aa-in" data-f="${i}" data-k="u" aria-label="ml / L"><option value="ml" ${f.u === 'ml' ? 'selected' : ''}>ml</option><option value="l" ${f.u === 'l' ? 'selected' : ''}>L</option></select></div></div>
            <div><label class="aa-l" for="aa-abv-${i}">${t.grad}</label><input class="aa-in" id="aa-abv-${i}" data-f="${i}" data-k="abv" type="number" inputmode="decimal" min="0" max="100" step="any" value="${f.abv}"></div>
            ${st.filas.length > 1 ? `<button type="button" class="aa-x" data-quitar="${i}" aria-label="${t.quitar}"><i class="fas fa-xmark"></i></button>` : '<span></span>'}
            <div class="aa-chips">${BEBIDAS[f.tipo].medidas.map((m, j) => `<button type="button" data-suma="${m}" data-i="${i}">+ ${t.medidas[f.tipo][j]}${m === 1000 ? '' : ` (${m} ml)`}</button>`).join('')}</div>
        </div>`).join('');
    }

    function htmlUnidades(r) {
        const t = T();
        if (!r.u) return `<span class="s">${t.vacio}</span>`;
        return `<div><div class="n">${fmt(r.u)} <small>${t.uk}</small></div><div class="s">${t.ukSub}</div></div>
            <div class="o"><b>${fmt(r.g, 0)}</b> ${t.g}<br><b>${fmt(r.g / 10)}</b> ${t.ube}</div>`;
    }

    function htmlPauta(r) {
        const t = T(), c = st.checks;
        if (!r.u) return `<p class="aa-nota">${t.vacio}</p>`;
        const [tit, txt] = t.nivel[r.nivel];
        let h = `<div class="aa-msg ${r.nivel === 'alto' ? 'alto' : r.nivel === 'bajo' ? '' : 'medio'}"><b class="t">${tit}</b>${txt}${r.nivel === 'alto' ? r.motivos.map(m => t.motivos[m]).join('; ') + '.' : ''}</div>`;
        if (c.hepgrave) return h + `<p class="aa-nota" style="font-size:.92rem">${t.hepTxt}</p>`;
        if (r.nivel === 'bajo' && !st.forzar) return h + `<button type="button" class="aa-btn sec" data-forzar="1">${t.verPauta}</button>`;

        h += `<div class="aa-opts">
            <div><span class="aa-l">${t.farmaco}</span>${seg('farmaco', Object.keys(FARMACOS).map(f => [f, `${t.farmacos[f]}<small>${t.marcas[f]}</small>`]), st.farmaco, t.farmaco)}</div>
            <div><span class="aa-l">${t.regimen}</span>${seg('regimen', Object.entries(t.regimenes), st.regimen, t.regimen)}</div>
            ${st.regimen === 'fija' ? `<div><span class="aa-l">${t.duracion}</span>${seg('dias', [5, 7, 10].map(d => [d, `${d} ${t.dias}`]), r.dias, t.duracion)}</div>
            <div><label class="aa-l" for="aa-inicio">${t.inicio}</label><input class="aa-in" type="date" id="aa-inicio" value="${st.inicio}"></div>` : ''}
        </div>`;

        if (st.regimen === 'fija') {
            const dias = pauta(r), max = Math.max(...dias[0].tomas), notas = [];
            if (r.u > CDX_MAX) notas.push(t.tope);
            if (c.mitad) notas.push(t.mitadTxt);
            notas.push(t.rescate(mg(max)), t.sobresed);
            if (st.farmaco === 'diazepam' && dias[0].total > 40) notas.push(t.ftDzp);
            if (st.farmaco === 'clorazepato') notas.push(t.ftClz);
            if (r.nivel !== 'alto') notas.push(t.lunes);
            const celda = x => x ? `${fmt(x)}<span class="u"> mg</span>` : '—';
            h += `<p class="aa-nota" style="margin:0">${t.calc(fmt(r.cdx, 0), fmt(r.cdx * 4, 0))}</p>
            <table class="aa-t"><thead><tr><th>mg</th>${t.tomas.map(x => `<th>${x}</th>`).join('')}<th>${t.total}</th></tr></thead><tbody>
            ${dias.map((d, i) => `<tr><td><b>${t.dia} ${i + 1}</b><span>${fmtFecha(fecha(i))}</span></td>${d.tomas.map(x => `<td>${celda(x)}</td>`).join('')}<td>${celda(d.total)}</td></tr>`).join('')}
            </tbody></table>
            <p class="aa-nota">${t.totalCiclo}: ${mg(dias.reduce((a, d) => a + d.total, 0))}. ${t.redondeo[st.farmaco]}</p>
            <button type="button" class="aa-btn" data-copiar="1">${t.copiar}</button>
            <ul class="aa-ul">${notas.map(n => `<li>${n}</li>`).join('')}</ul>`;
        } else {
            const x = st.regimen === 'carga' ? [t.carga.t, [...t.carga.li, ...(st.farmaco === 'clorazepato' ? [t.carga.noClz] : [])]] : [t.sintomas[st.farmaco], t.sintomas.li];
            h += `<p class="aa-dosis">${x[0]}</p><ul class="aa-ul">${(c.mitad ? [`<b>${t.mitadAviso}</b>`] : []).concat(x[1]).map(n => `<li>${n}</li>`).join('')}</ul>`;
        }
        return h + `<ul class="aa-ul" style="border-top:1px solid var(--border);padding-top:1rem">${t.seg.map(n => `<li>${n}</li>`).join('')}</ul>`;
    }

    function htmlInfo() {
        const t = T();
        if (st.tab === 'tiam') return `<div class="aa-info">${t.tiam.map(([a, b, c]) => `<div><h4>${a}</h4><p class="m">${b}</p><p>${c}</p></div>`).join('')}</div><ul class="aa-ul">${t.tiamNotas.map(n => `<li>${n}</li>`).join('')}</ul>`;
        if (st.tab === 'som') return `<div class="aa-info">${t.som.map(([a, b]) => `<div><h4>${a}</h4><p>${b}</p></div>`).join('')}</div>`;
        return `<div class="aa-info">${t.sint.map(([a, b, c, d, e]) => `<div><h4>${a}<span>${b}</span></h4><p class="m">${c}</p><p>${d}</p><p>${e}</p></div>`).join('')}</div><p class="aa-nota">${t.riesgoDT}</p>`;
    }

    const enlace = (u, x) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${x}</a>`;
    const ft = (n, x) => enlace(`https://cima.aemps.es/cima/dochtml/ft/${n}/FichaTecnica.html`, x);
    const htmlFuentes = () => {
        const es = lang === 'es';
        return `<p>Taylor DM, Barnes TRE, Young AH. <i>The Maudsley Prescribing Guidelines in Psychiatry</i>. 15th ed. Wiley-Blackwell; 2025. ${es ? 'Capítulo 4, «Alcohol dependence»' : 'Chapter 4, “Alcohol dependence”'} (pp. 479-489).</p>
        <p>Department of Health and Social Care. <i>Clinical guidelines for alcohol treatment</i> (UK). ${es ? 'Capítulos' : 'Chapters'} ${enlace('https://www.gov.uk/guidance/clinical-guidelines-for-alcohol-treatment/10-pharmacological-interventions', '10')} ${es ? 'y' : 'and'} ${enlace('https://www.gov.uk/guidance/clinical-guidelines-for-alcohol-treatment/16-alcohol-care-in-acute-hospitals', '16')}.</p>
        <p>${es ? 'Equivalencias' : 'Equivalences'}: Ashton CH. <i>Benzodiazepines: How They Work and How to Withdraw</i>, 2002 (25 mg ${es ? 'de clordiazepóxido ≈ 10 mg de diazepam ≈ 15 mg de clorazepato' : 'chlordiazepoxide ≈ 10 mg diazepam ≈ 15 mg clorazepate'}); ${enlace('https://www.rcpsych.ac.uk/improving-care/guidance-on-psychiatric-medication/switching-from-chlordiazepoxide-for-the-management-of-alcohol-withdrawal-syndrome', 'Royal College of Psychiatrists, 2026')} (${es ? 'clordiazepóxido y diazepam' : 'chlordiazepoxide and diazepam'}).</p>
        <p>Socidrogalcohol. ${enlace('https://pnsd.sanidad.gob.es/ca/profesionales/publicaciones/catalogo/bibliotecaDigital/publicaciones/pdf/3_Sociguialcohol2007.pdf', '<i>Guía clínica de alcoholismo</i>')}. 2007.</p>
        <p>AEMPS, ${es ? 'fichas técnicas' : 'Spanish SmPCs'}: ${ft(48985, 'Tranxilium 5, 10, 15 mg')}, ${ft(55689, 'Tranxilium 50 mg')}, ${ft(51378, 'Tranxilium 20 mg i.v./i.m.')}, ${ft(85969, 'Diazepam Normon')}, ${ft(34041, 'Benerva 300 mg')}, ${ft(17464, 'Benerva 100 mg/ml')}, ${ft(75665, 'Metoclopramida Accord')}, ${ft(85780, 'paracetamol (Antidol 1 g)')}. ${es ? 'Consultadas en diciembre de 2026.' : 'Accessed December 2026.'}</p>`;
    };

    function pintarCalculo() {
        const r = calcular();
        $('aa-uds').innerHTML = htmlUnidades(r);
        $('aa-pauta').innerHTML = htmlPauta(r);
    }
    const pintarFilas = () => { $('aa-filas').innerHTML = htmlFilas(); };
    function pintarInfo() {
        const t = T();
        $('aa-tabs').innerHTML = seg('tab', Object.entries(t.tabs), st.tab, t.titulo);
        $('aa-info').innerHTML = htmlInfo();
    }

    function montar() {
        const t = T();
        $('modalData').innerHTML = `
    <div class="aa-app" id="aa-app">
        <h2 class="aa-titulo">${t.titulo}</h2>
        <section class="aa-card">
            <div class="aa-head"><h3>${t.s1}</h3><div class="aa-lang">${['es', 'en'].map(l => `<button type="button" data-lang="${l}" class="${l === lang ? 'on' : ''}">${l.toUpperCase()}</button>`).join('')}</div></div>
            <div id="aa-filas"></div>
            <button type="button" class="aa-add" data-anadir="1"><i class="fas fa-plus"></i> ${t.anadir}</button>
            <p class="aa-nota">${t.notaGrad}</p>
            <div class="aa-uds" id="aa-uds" aria-live="polite"></div>
        </section>
        <section class="aa-card">
            <h3 class="solo" style="margin-bottom:.5rem">${t.s2}</h3>
            ${Object.keys(st.checks).map(k => `<label class="aa-check"><input type="checkbox" data-check="${k}" ${st.checks[k] ? 'checked' : ''}><span>${t.checks[k]}</span></label>`).join('')}
        </section>
        <section class="aa-card"><h3 class="solo">${t.s3}</h3><div id="aa-pauta"></div></section>
        <section class="aa-card"><div id="aa-tabs"></div><div id="aa-info" style="margin-top:.6rem"></div></section>
        <div class="aa-ref"><p>${t.aviso}</p><p><b>${t.fuentes}</b></p>${htmlFuentes()}</div>
    </div>`;
        pintarFilas(); pintarCalculo(); pintarInfo();
        const app = $('aa-app');
        app.addEventListener('input', alEscribir);
        app.addEventListener('click', alPulsar);
    }

    function alEscribir(e) {
        const el = e.target, d = el.dataset;
        if (d.k) {
            const f = st.filas[+d.f];
            f[d.k] = el.value;
            if (d.k === 'tipo') { f.abv = BEBIDAS[f.tipo].abv; pintarFilas(); $(`aa-tipo-${d.f}`).focus(); }
        } else if (d.check) {
            st.checks[d.check] = el.checked;
        } else if (el.id === 'aa-inicio') {
            if (!el.value) return;
            st.inicio = el.value;
        } else return;
        pintarCalculo();
    }

    function alPulsar(e) {
        const b = e.target.closest('button');
        if (!b) return;
        const d = b.dataset;
        if (d.lang) {
            if (d.lang === lang) return;
            lang = d.lang;
            try { localStorage.setItem(LS_KEY, lang); } catch (err) { /* sin almacenamiento */ }
            aplicarIdiomaPagina(); montar();
        } else if (d.suma) {
            const f = st.filas[+d.i];
            f.cant = Math.round((num(f.cant) + (f.u === 'l' ? d.suma / 1000 : +d.suma)) * 1000) / 1000;
            $(`aa-cant-${d.i}`).value = f.cant;
            pintarCalculo();
        } else if (d.anadir) {
            const tipo = ['vino', 'licor', 'cerveza'].find(x => !st.filas.some(f => f.tipo === x)) || 'cerveza';
            st.filas.push({ tipo, cant: '', u: 'ml', abv: BEBIDAS[tipo].abv });
            pintarFilas(); $(`aa-cant-${st.filas.length - 1}`).focus();
        } else if (d.quitar) {
            st.filas.splice(+d.quitar, 1); pintarFilas(); pintarCalculo();
        } else if (d.set === 'tab') {
            st.tab = d.v; pintarInfo(); enfocar(d);
        } else if (d.set) {
            st[d.set] = d.set === 'dias' ? +d.v : d.v; pintarCalculo(); enfocar(d);
        } else if (d.forzar) {
            st.forzar = true; pintarCalculo();
        } else if (d.copiar) copiar(b);
    }
    // Al repintar se pierde el foco del teclado: se devuelve al botón pulsado
    const enfocar = d => document.querySelector(`#aa-app [data-set="${d.set}"][data-v="${d.v}"]`)?.focus({ preventScroll: true });

    function textoPauta() {
        const t = T(), r = calcular(), dias = pauta(r);
        return [`${t.copia.tit} · ${t.farmacos[st.farmaco]}, ${r.dias} ${t.dias}`,
            `${t.copia.cons}: ${fmt(r.u)} ${t.uk} (${t.ukSub}); ${fmt(r.g, 0)} ${t.g}; ${fmt(r.g / 10)} ${t.ube}`,
            ...(st.checks.mitad ? [t.mitadTxt] : []), '',
            ...dias.map((d, i) => `${t.dia} ${i + 1} (${fmtFecha(fecha(i))}): ${d.tomas.map((x, j) => x ? `${t.tomas[j].toLowerCase()} ${mg(x)}` : '').filter(Boolean).join(' · ')} · ${t.total.toLowerCase()} ${mg(d.total)}`), '',
            `${t.copia.resc}: ${mg(Math.max(...dias[0].tomas))}.`, t.sobresed.replace(/<[^>]+>/g, ''), t.copia.tiam].join('\n');
    }
    async function copiar(b) {
        try { await navigator.clipboard.writeText(textoPauta()); b.textContent = T().copiado; } catch (e) { b.textContent = T().noCopia; }
        setTimeout(() => { if (b.isConnected) b.textContent = T().copiar; }, 2000);
    }

    function aplicarIdiomaPagina() {
        const p = PAGE[lang];
        if (!$('ui-main-title')) return;   // en la ventana de la portada no se toca el resto de la página
        Object.keys(p).forEach(id => { const el = $(id); if (el) el.textContent = p[id]; });
        document.documentElement.lang = lang;
    }

    window.iniciarAbstinencia = function () {
        if (!$('modalData')) return;
        if (!$('aa-estilos')) {
            const s = document.createElement('style'); s.id = 'aa-estilos'; s.textContent = ESTILOS;
            document.head.appendChild(s);
        }
        st = estadoInicial();
        aplicarIdiomaPagina();
        montar();
    };
})();
