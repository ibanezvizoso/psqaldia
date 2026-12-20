/**
 * tema.js · PSQ AL DÍA
 * Aplica el tema elegido en Ajustes (automático, claro u oscuro) ANTES de que se pinte la
 * página, para que no haya destellos. Se carga en el <head> de cada página, justo después
 * de /css/psq.css:
 *     <script src="/js/tema.js"></script>
 * Si una página no lo carga, simplemente sigue el modo del móvil (no se rompe nada).
 */
(function () {
    var CLAVE = 'psq_tema';                 // 'auto' | 'claro' | 'oscuro'
    var raiz = document.documentElement;
    var sistemaOscuro = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function leer() {
        try { return localStorage.getItem(CLAVE) || 'auto'; } catch (e) { return 'auto'; }
    }

    function esOscuro(tema) {
        if (raiz.classList.contains('psq-light-only')) return false;
        if (tema === 'oscuro') return true;
        if (tema === 'claro') return false;
        return !!(sistemaOscuro && sistemaOscuro.matches);
    }

    function aplicar(tema) {
        if (tema === 'oscuro') raiz.setAttribute('data-theme', 'dark');
        else if (tema === 'claro') raiz.setAttribute('data-theme', 'light');
        else raiz.removeAttribute('data-theme');

        // Color de la barra del sistema (Android) acorde al tema
        var color = esOscuro(tema) ? '#0b1220' : '#f5f7fa';
        var metas = document.querySelectorAll('meta[name="theme-color"]');
        if (metas.length) {
            for (var i = 0; i < metas.length; i++) { metas[i].setAttribute('content', color); metas[i].removeAttribute('media'); }
        } else if (document.head) {
            var m = document.createElement('meta'); m.name = 'theme-color'; m.content = color; document.head.appendChild(m);
        }
    }

    window.psqTema = {
        actual: leer,
        esOscuro: function () { return esOscuro(leer()); },
        cambiar: function (tema) {
            try { localStorage.setItem(CLAVE, tema); } catch (e) { /* modo privado: solo para esta visita */ }
            aplicar(tema);
            document.dispatchEvent(new CustomEvent('psq:tema', { detail: { tema: tema, oscuro: esOscuro(tema) } }));
        }
    };

    aplicar(leer());

    // Navidad: del 15 de diciembre al 6 de enero (hora local) el logo lleva un gorro discreto.
    // Se apaga solo el 7 de enero; el estilo está en /css/psq.css (.psq-gorro).
    var hoy = new Date(), mes = hoy.getMonth(), dia = hoy.getDate();
    if ((mes === 11 && dia >= 15) || (mes === 0 && dia <= 6)) {
        raiz.classList.add('psq-navidad');
        document.addEventListener('DOMContentLoaded', function () {
            var logos = document.querySelectorAll('.psq-brand img, .logo-img-modern');
            for (var i = 0; i < logos.length; i++) {
                var img = logos[i];
                if (img.parentNode.classList.contains('psq-gorro')) continue;
                var envoltorio = document.createElement('span');
                envoltorio.className = 'psq-gorro';
                img.parentNode.insertBefore(envoltorio, img);
                envoltorio.appendChild(img);
            }
        });
    }

    // Botón de tema en la barra superior (.psq-topbar): alterna claro / oscuro.
    // «Automático» se recupera en la portada, Menú → Ajustes.
    document.addEventListener('DOMContentLoaded', function () {
        var bar = document.querySelector('.psq-topbar');
        if (!bar || raiz.classList.contains('psq-light-only') || bar.querySelector('.psq-tema-btn')) return;
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'psq-tema-btn';
        function pintar() {
            var oscuro = esOscuro(leer());
            var txt = oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
            b.innerHTML = '<i class="fas fa-' + (oscuro ? 'sun' : 'moon') + '" aria-hidden="true"></i>';
            b.title = txt; b.setAttribute('aria-label', txt);
        }
        b.onclick = function () { window.psqTema.cambiar(esOscuro(leer()) ? 'claro' : 'oscuro'); };
        document.addEventListener('psq:tema', pintar);
        pintar();
        var antes = bar.querySelector('.psq-qr-btn') || bar.querySelector('.psq-nav-link');
        if (antes) bar.insertBefore(b, antes); else bar.appendChild(b);
    });

    // Las etiquetas meta del final del <head> aún no existen al cargar este script: se ajustan al terminar
    document.addEventListener('DOMContentLoaded', function () { aplicar(leer()); });

    // En modo automático, seguir los cambios del móvil sin recargar
    if (sistemaOscuro && sistemaOscuro.addEventListener) {
        sistemaOscuro.addEventListener('change', function () {
            if (leer() === 'auto') {
                aplicar('auto');
                document.dispatchEvent(new CustomEvent('psq:tema', { detail: { tema: 'auto', oscuro: esOscuro('auto') } }));
            }
        });
    }
})();
