#!/usr/bin/env node
/**
 * Escribe en el HTML las tablas de equivalencia de /benzodiacepinas (Data_BZ) y /equivalencias (Data_APS),
 * para que los buscadores las lean sin ejecutar JavaScript.
 *
 * Uso (desde la raíz del repositorio):   node scripts/generar-tablas.js
 * Ejecútalo cuando cambien esas pestañas del Google Sheets o el diseño de las tablas. Si no se ejecuta, los
 * visitantes ven igualmente los datos actuales, porque cada herramienta repinta su tabla al cargar la hoja.
 *
 * El HTML de cada tabla lo generan window.tablaBZ (benzodiacepinas.js) y window.tablaAPS (calculadora.js).
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.resolve(__dirname, '..');
const TABLAS = [
    { hoja: 'Data_BZ', script: 'benzodiacepinas.js', funcion: 'tablaBZ', pagina: 'benzodiacepinas.html' },
    { hoja: 'Data_APS', script: 'calculadora.js', funcion: 'tablaAPS', pagina: 'equivalencias.html' }
];

(async () => {
    for (const t of TABLAS) {
        const r = await fetch(`https://psqaldia.com/?sheet=${t.hoja}`);
        const { values } = await r.json();
        if (!r.ok || !Array.isArray(values) || !values.length) throw new Error(`No se pudo leer ${t.hoja}`);

        const ctx = { window: {}, document: undefined, console };
        vm.createContext(ctx);
        vm.runInContext(fs.readFileSync(path.join(RAIZ, t.script), 'utf8'), ctx);
        const html = ctx.window[t.funcion](values);
        if (!html) throw new Error(`${t.funcion} no ha devuelto nada`);

        const ruta = path.join(RAIZ, t.pagina), antes = fs.readFileSync(ruta, 'utf8');
        if (!/<!-- TABLA -->[\s\S]*<!-- \/TABLA -->/.test(antes)) throw new Error(`Faltan las marcas TABLA en ${t.pagina}`);
        fs.writeFileSync(ruta, antes.replace(/<!-- TABLA -->[\s\S]*<!-- \/TABLA -->/, () => `<!-- TABLA -->${html}<!-- /TABLA -->`));
        console.log(`${t.pagina}: tabla actualizada (${(html.match(/<tr>/g) || []).length} filas)`);
    }
})().catch(e => { console.error(e.message); process.exit(1); });
