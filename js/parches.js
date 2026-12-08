// La segunda colección (parches.html): cada canción es un parche bordado.
// - Para entrar se jala un cierre de mezclilla (o se toca): al abrirse empieza la canción.
// - El menú es un bolsillo trasero de pantalón en la esquina; al tocarlo sale el "costurero": una tela de mezclilla
//   con los parches cosidos. Al elegir uno, el cierre se vuelve a cerrar con el parche bordado encima, cambia la
//   canción y se abre otra vez.
// - Las escenas de esta colección dibujan su propia letra, así que aquí no hay subtítulos.
(function () {
  var audio = document.getElementById('bg-music');
  if (!audio) return;
  window.Escenas = window.Escenas || {};

  // ---------------------------------------------------------------- parches (dibujos de cada canción)
  function borde(r, fondo, hilo) {
    return '<circle r="' + (r + 6) + '" fill="#0b0a1a" opacity=".35" transform="translate(2 4)"/>' +
      '<circle r="' + (r + 6) + '" fill="' + hilo + '"/><circle r="' + (r + 3) + '" fill="none" stroke="#0b0a1a" stroke-opacity=".18" stroke-width="6" stroke-dasharray="1.2 1.8"/>' +
      '<circle r="' + r + '" fill="' + fondo + '"/>';
  }
  var PARCHE = {
    hecho: '<svg viewBox="-64 -64 128 128">' + borde(52, '#1f2a5a', '#f2ead6') +
      '<g fill="#f4e6c4"><circle cx="-30" cy="-30" r="2"/><circle cx="34" cy="-22" r="1.6"/><circle cx="-38" cy="18" r="1.6"/><circle cx="26" cy="34" r="1.8"/></g>' +
      '<path d="M-26 -18 L-10 -24 Q0 -16 10 -24 L26 -18 L40 -2 L32 6 L24 -2 L24 30 L-24 30 L-24 -2 L-32 6 L-40 -2Z" fill="#a11d2d" transform="translate(1.5 3)"/>' +
      '<path d="M-26 -18 L-10 -24 Q0 -16 10 -24 L26 -18 L40 -2 L32 6 L24 -2 L24 30 L-24 30 L-24 -2 L-32 6 L-40 -2Z" fill="#d0293a"/>' +
      '<path d="M-24 22 H24" stroke="#e2485a" stroke-width="6"/><path d="M-10 -23 Q0 -12 10 -23" stroke="#e2485a" stroke-width="4" fill="none"/>' +
      '<path d="M0 14 C-12 6 -12 -6 -4 -6 C-1 -6 0 -3 0 -2 C0 -3 1 -6 4 -6 C12 -6 12 6 0 14Z" fill="#f3e7cb"/>' +
      '<path d="M30 -44 L46 -28" stroke="#d4d8e0" stroke-width="3" stroke-linecap="round"/><path d="M44 -30 C58 -10 30 6 40 26 C46 38 30 46 22 40" stroke="#d0293a" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
    // un rollo de película con el corazón en medio y la cinta que se sale
    nada: '<svg viewBox="-64 -64 128 128">' + borde(52, '#24170f', '#efe3c4') +
      '<path d="M8 18 C24 30 34 36 46 30" stroke="#0b0a1a" stroke-opacity=".3" stroke-width="15" fill="none" transform="translate(1.5 3)"/>' +
      '<path d="M8 18 C24 30 34 36 46 30" stroke="#1a110b" stroke-width="15" fill="none"/>' +
      '<path d="M8 18 C24 30 34 36 46 30" stroke="#e9dcbc" stroke-width="3" stroke-dasharray="3 4" fill="none" transform="translate(0 -4.5)"/>' +
      '<path d="M8 18 C24 30 34 36 46 30" stroke="#e9dcbc" stroke-width="3" stroke-dasharray="3 4" fill="none" transform="translate(0 4.5)"/>' +
      '<g transform="translate(-6 -6)"><circle r="33" fill="#0b0a1a" opacity=".35" transform="translate(1.5 3)"/><circle r="33" fill="#d9c49a"/>' +
      '<circle r="33" fill="none" stroke="#8a6a3a" stroke-width="3"/><circle r="27" fill="none" stroke="#8a6a3a" stroke-width="1.5" stroke-dasharray="2 3"/>' +
      '<g fill="#24170f"><circle cx="0" cy="-18" r="8"/><circle cx="17.1" cy="-5.6" r="8"/><circle cx="10.6" cy="14.6" r="8"/><circle cx="-10.6" cy="14.6" r="8"/><circle cx="-17.1" cy="-5.6" r="8"/></g>' +
      '<path d="M0 6 C-9 0 -9 -8 -3 -8 C-1 -8 0 -6 0 -5 C0 -6 1 -8 3 -8 C9 -8 9 0 0 6Z" fill="#d0293a"/></g></svg>',
    pronto: '<svg viewBox="-64 -64 128 128"><circle r="54" fill="none" stroke="#e8dcc0" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round" opacity=".7"/></svg>'
  };

  var CANCIONES = [
    { id: 'hecho', enlace: 'hecho-para-ti', titulo: 'Hecho para ti', artista: 'LATIN MAFIA × Omar Apollo',
      src: 'musica/LATIN MAFIA x Omar Apollo - Hecho para ti (Video Oficial).mp3' },
    { id: 'nada', enlace: 'no-digas-nada', titulo: 'No digas nada', artista: 'LATIN MAFIA',
      src: 'musica/LATIN MAFIA - No digas nada (LYRIC VIDEO).mp3' }
  ];
  var EXTRAS = [{ tipo: 'pronto' }, { tipo: 'pronto' }];

  // ---------------------------------------------------------------- mezclilla (textura dibujada una vez)
  (function mezclilla() {
    var c = document.createElement('canvas'), n = 96;
    c.width = c.height = n;
    var x = c.getContext('2d');
    x.fillStyle = '#2d4b77';
    x.fillRect(0, 0, n, n);
    // sarga: diagonales finas claras y oscuras
    for (var i = -n; i < n * 2; i += 4) {
      x.strokeStyle = (i / 4) % 2 ? 'rgba(255,255,255,.07)' : 'rgba(5,10,30,.16)';
      x.lineWidth = 1.6;
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i + n, n); x.stroke();
    }
    var s = 5;
    for (var k = 0; k < 260; k++) {
      s = (s * 9301 + 49297) % 233280;
      var px = s / 233280 * n;
      s = (s * 9301 + 49297) % 233280;
      var py = s / 233280 * n;
      x.fillStyle = k % 4 ? 'rgba(220,230,250,.10)' : 'rgba(5,10,30,.18)';
      x.fillRect(px, py, 2.4, .9);
    }
    document.documentElement.style.setProperty('--mezclilla', 'url(' + c.toDataURL('image/png') + ')');
  })();

  function el(tag, clase, html, padre) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (html) e.innerHTML = html;
    (padre || document.body).appendChild(e);
    return e;
  }
  function letras(txt) { return Array.from(txt).map(function (ch, i) { return ch === ' ' ? ' ' : '<span style="--j:' + i + '">' + ch + '</span>'; }).join(''); }

  // ---------------------------------------------------------------- el cierre
  var cierre = el('div', 'cierre', '');
  cierre.setAttribute('role', 'button');
  cierre.setAttribute('tabindex', '0');
  cierre.setAttribute('aria-label', 'Jala el cierre para empezar');
  var mitadA = el('div', 'cz-mitad cz-a', '', cierre), mitadB = el('div', 'cz-mitad cz-b', '', cierre);
  var portada = el('div', 'cz-portada', '', mitadA);
  var instr = el('div', 'cz-instr', '<b>jala el cierre</b><span>o toca para abrir</span>', mitadB);
  var NS = 'http://www.w3.org/2000/svg';
  var dientes = document.createElementNS(NS, 'svg');
  dientes.setAttribute('class', 'cz-dientes');
  dientes.innerHTML = '<path class="cz-cinta"/><path class="cz-d cz-d-sombra"/><path class="cz-d"/>';
  cierre.appendChild(dientes);
  var jalador = el('div', 'cz-jalador', '<svg viewBox="-30 -26 60 120"><rect x="-22" y="-20" width="44" height="34" rx="9" fill="#0b0a1a" opacity=".35" transform="translate(2 4)"/>' +
    '<rect x="-22" y="-20" width="44" height="34" rx="9" fill="#c9a24a"/><rect x="-16" y="-14" width="32" height="10" rx="4" fill="#e8c86a"/>' +
    '<path d="M-12 12 L-14 78 Q-14 92 0 92 Q14 92 14 78 L12 12Z" fill="#b08a36"/><path d="M-8 18 L-9 76 Q-9 84 0 84 Q9 84 9 76 L8 18Z" fill="#d9b25a"/>' +
    '<path d="M0 70 C-8 64 -8 56 -3 56 C-1 56 0 58 0 59 C0 58 1 56 3 56 C8 56 8 64 0 70Z" fill="#8a2a22"/></svg>', cierre);
  var cerrado = true, p = 0, arrastrando = false, abriendo = false;

  function pintarPortada(c) {
    portada.innerHTML = '<div class="cz-parche">' + PARCHE[c.id] + '</div><h1>' + letras(c.titulo) + '</h1><p>' + c.artista + '</p>';
  }
  // dibuja el cierre abierto hasta la fracción p (el jalador va de izquierda a derecha)
  function dibujarCierre() {
    var W = innerWidth, H = innerHeight, zy = Math.round(H * .6), x0 = 34, px = x0 + (W + 40 - x0) * p, g = Math.min(H * .5, Math.max(0, px - x0) * .26);
    mitadA.style.clipPath = 'polygon(0 0, ' + W + 'px 0, ' + W + 'px ' + zy + 'px, ' + px + 'px ' + zy + 'px, 0 ' + (zy - g) + 'px)';
    mitadB.style.clipPath = 'polygon(0 ' + (zy + g) + 'px, ' + px + 'px ' + zy + 'px, ' + W + 'px ' + zy + 'px, ' + W + 'px ' + H + 'px, 0 ' + H + 'px)';
    dientes.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var abierto = 'M-10 ' + (zy - g - 3) + ' L' + px + ' ' + (zy - 3) + ' M-10 ' + (zy + g + 3) + ' L' + px + ' ' + (zy + 3);
    var junto = 'M' + px + ' ' + zy + ' H' + (W + 10);
    dientes.querySelector('.cz-cinta').setAttribute('d', abierto + ' ' + junto);
    dientes.querySelectorAll('.cz-d').forEach(function (d) { d.setAttribute('d', abierto + ' ' + junto); });
    jalador.style.transform = 'translate(' + px + 'px,' + zy + 'px) rotate(' + (-90 + Math.min(18, g * .05)) + 'deg)';
  }
  window.addEventListener('resize', function () { if (!cierre.classList.contains('fuera')) dibujarCierre(); });

  function animarP(hasta, dur, listo) {
    var desde = p, t0 = performance.now();
    abriendo = true;
    (function paso(ahora) {
      var k = Math.min(1, (ahora - t0) / dur);
      k = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      p = desde + (hasta - desde) * k;
      dibujarCierre();
      if (k < 1) requestAnimationFrame(paso); else { abriendo = false; if (listo) listo(); }
    })(t0);
  }
  function abrir() {
    if (!cerrado || abriendo) return;
    cerrado = false;
    encenderEscena();
    if (!audio.dataset.empezo) arrancar();
    animarP(1, (1 - p) * 1100 + 200, function () {
      cierre.classList.add('fuera');
      setTimeout(function () { cierre.classList.add('oculto'); }, 900);
      document.body.classList.add('abierto');
    });
  }
  function arrancar() {
    audio.dataset.empezo = '1';
    var pr = audio.play();
    if (pr && pr.then) pr.then(estadoBoton, function () { pedirToque(''); });
  }
  // arrastrar el jalador (o cualquier parte de la mezclilla)
  var x0 = 0, p0 = 0, movio = false;
  cierre.addEventListener('pointerdown', function (e) {
    if (!cerrado || abriendo) return;
    prepararEscena();
    arrastrando = true; movio = false; x0 = e.clientX; p0 = p;
    cierre.setPointerCapture && cierre.setPointerCapture(e.pointerId);
  });
  cierre.addEventListener('pointermove', function (e) {
    if (!arrastrando) return;
    var dx = e.clientX - x0;
    if (Math.abs(dx) > 6) movio = true;
    p = Math.max(0, Math.min(1, p0 + dx / (innerWidth * .9)));
    dibujarCierre();
  });
  function soltar() {
    if (!arrastrando) return;
    arrastrando = false;
    if (!movio || p > .28) abrir();
    else animarP(0, 400);
  }
  cierre.addEventListener('pointerup', soltar);
  cierre.addEventListener('pointercancel', function () { arrastrando = false; animarP(0, 300); });
  cierre.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } });

  // cerrar el cierre (para cambiar de canción) y volverlo a abrir
  function cerrarYAbrir(c, alCerrar) {
    cierre.classList.remove('oculto');
    void cierre.offsetWidth;
    p = 1;
    dibujarCierre();
    cierre.classList.remove('fuera');
    cerrado = true;
    pintarPortada(c);
    setTimeout(function () {
      animarP(0, 900, function () {
        if (alCerrar) alCerrar();
        setTimeout(function () { cerrado = true; abrir(); }, 900);
      });
    }, 650);
  }

  // ---------------------------------------------------------------- el bolsillo y el costurero
  var bolsillo = el('button', 'bolsillo', '<svg viewBox="0 0 100 112" aria-hidden="true">' +
    '<path d="M6 4 H94 L90 82 L50 106 L10 82Z" fill="#0b0a1a" opacity=".35" transform="translate(2 4)"/>' +
    '<path d="M6 4 H94 L90 82 L50 106 L10 82Z" fill="#30507e"/>' +
    '<path d="M12 10 H88 L84 78 L50 99 L16 78Z" fill="none" stroke="#e8a23a" stroke-width="2.2" stroke-dasharray="5 3.5"/>' +
    '<path d="M17 15 H83 L79 74 L50 92 L21 74Z" fill="none" stroke="#e8a23a" stroke-width="2.2" stroke-dasharray="5 3.5"/>' +
    '<path d="M30 44 Q50 30 70 44 Q50 58 30 44" fill="none" stroke="#e8a23a" stroke-width="2" stroke-dasharray="4 3"/>' +
    '<rect x="6" y="4" width="88" height="10" fill="#26436c"/></svg><span class="bl-parche"></span><span class="bl-txt">canciones</span>');
  bolsillo.setAttribute('aria-label', 'Canciones');
  bolsillo.setAttribute('aria-expanded', 'false');
  var boton = el('button', 'boton-pausa', '<svg viewBox="-30 -30 60 60" aria-hidden="true"><circle r="27" fill="#0b0a1a" opacity=".35" transform="translate(1.5 3)"/>' +
    '<circle r="27" fill="#e9dcc0"/><circle r="22" fill="none" stroke="#c9b48a" stroke-width="2"/>' +
    '<g class="bp-pausa" stroke="#d0293a" stroke-width="4" stroke-linecap="round"><path d="M-7 -10 V10 M7 -10 V10"/></g>' +
    '<g class="bp-play"><path d="M-6 -11 L11 0 L-6 11Z" fill="none" stroke="#d0293a" stroke-width="4" stroke-linejoin="round"/></g></svg>');
  boton.setAttribute('aria-label', 'Pausa');
  boton.addEventListener('click', function () { if (audio.paused) tocar(); else audio.pause(); });
  function estadoBoton() { document.body.classList.toggle('en-pausa', audio.paused); boton.setAttribute('aria-label', audio.paused ? 'Seguir' : 'Pausa'); }
  audio.addEventListener('play', estadoBoton);
  audio.addEventListener('pause', estadoBoton);

  // ---------------------------------------------------------------- si la canción no suena
  // Si el navegador no deja reproducir, el archivo no carga o el audio se queda atorado en el mismo segundo, la
  // hoja se quedaría en blanco sin explicación: en vez de eso sale un parche "toca para escuchar" (un toque directo
  // siempre deja sonar) y el botón de pausa muestra que no está sonando.
  var aviso = el('button', 'aviso-sonido', '<svg viewBox="-16 -16 32 32" aria-hidden="true"><path d="M-6 -10 L10 0 L-6 10Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg><b>toca para escuchar</b><small></small>');
  aviso.type = 'button';
  function pedirToque(motivo) {
    aviso.querySelector('small').textContent = motivo;
    document.body.classList.add('sin-sonido');
    estadoBoton();
  }
  function tocar() {
    document.body.classList.remove('sin-sonido');
    var pr = audio.play();
    if (pr && pr.then) pr.then(estadoBoton, function () { pedirToque('el navegador no dejó que sonara'); });
  }
  aviso.addEventListener('click', tocar);
  audio.addEventListener('playing', function () { document.body.classList.remove('sin-sonido'); });
  audio.addEventListener('error', function () { if (audio.dataset.empezo) pedirToque('no se pudo cargar la canción'); });
  // vigía: si dice que está sonando pero el segundo no avanza, recarga el audio una vez; si sigue igual, pide un toque
  var tVisto = -1, quieto = 0, recargado = false;
  setInterval(function () {
    if (!audio.dataset.empezo || audio.paused || audio.seeking || document.hidden) { quieto = 0; tVisto = audio.currentTime; return; }
    if (audio.currentTime !== tVisto) { tVisto = audio.currentTime; quieto = 0; recargado = false; return; }
    quieto += .5;
    if (quieto < 2.5) return;
    quieto = 0;
    if (!recargado) { recargado = true; var t = audio.currentTime; audio.load(); if (t) audio.currentTime = t; tocar(); }
    else { audio.pause(); pedirToque('la canción no arrancó'); }
  }, 500);

  var costurero = el('div', 'costurero', '<div class="cs-velo"></div><div class="cs-panel" role="dialog" aria-label="Canciones">' +
    '<i class="cs-asa"></i><h2>' + letras('parches') + '</h2><p class="cs-nota">cada canción es un parche cosido a mano</p><div class="cs-parches"></div></div>');
  var lista = costurero.querySelector('.cs-parches'), botones = {};
  CANCIONES.concat(EXTRAS).forEach(function (c, i) {
    var b = el('button', 'parche' + (c.tipo === 'pronto' ? ' parche-pronto' : ''), '', lista);
    b.type = 'button';
    b.style.setProperty('--i', i);
    b.style.setProperty('--rot', [-4, 3, -2, 5][i % 4] + 'deg');
    var dibujo = PARCHE[c.tipo === 'pronto' ? 'pronto' : c.id];
    b.innerHTML = '<span class="pc-img">' + dibujo + (c.tipo === 'pronto' ? '<em>pronto ♡</em>' : '') + '<i class="pc-alfiler"></i></span>' +
      (c.titulo ? '<span class="pc-tit">' + c.titulo + '</span><span class="pc-art">' + c.artista + '</span>' : '');
    if (c.tipo === 'pronto') { b.disabled = true; b.setAttribute('aria-label', 'Próximamente'); }
    if (!c.tipo) {
      botones[c.id] = b;
      b.addEventListener('click', function () { cerrarCosturero(); elegir(c.id); });
    }
  });
  function abrirCosturero() {
    document.body.classList.add('costurero-abierto');
    bolsillo.setAttribute('aria-expanded', 'true');
  }
  function cerrarCosturero() {
    document.body.classList.remove('costurero-abierto');
    bolsillo.setAttribute('aria-expanded', 'false');
  }
  bolsillo.addEventListener('click', function () { document.body.classList.contains('costurero-abierto') ? cerrarCosturero() : abrirCosturero(); });
  costurero.querySelector('.cs-velo').addEventListener('click', cerrarCosturero);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarCosturero(); });
  // deslizar el costurero hacia abajo lo cierra
  var panel = costurero.querySelector('.cs-panel'), yIni = null;
  panel.addEventListener('touchstart', function (e) { yIni = e.touches[0].clientY; }, { passive: true });
  panel.addEventListener('touchend', function (e) { if (yIni != null && e.changedTouches[0].clientY - yIni > 70) cerrarCosturero(); yIni = null; }, { passive: true });

  // ---------------------------------------------------------------- canciones
  // La escena no se arma al cargar (en un teléfono eso tarda unos segundos y retrasa la primera pantalla) ni se
  // enciende debajo del cierre (pintarla tapada hace parpadear el cierre): se arma cuando el cierre ya se ve, o en
  // cuanto alguien lo toca, y se enciende al abrirlo.
  var actual = null, escenaEncendida = false;
  function prepararEscena() { var esc = window.Escenas[actual]; if (esc && esc.preparar) esc.preparar(); }
  function encenderEscena() { escenaEncendida = true; var esc = window.Escenas[actual]; if (esc) esc.activar(); }
  function aplicar(c) {
    CANCIONES.forEach(function (o) {
      var esc = window.Escenas[o.id];
      if (!esc) return;
      if (o.id === c.id) { if (escenaEncendida) esc.activar(); } else esc.desactivar();
      if (botones[o.id]) botones[o.id].classList.toggle('activo', o.id === c.id);
    });
    actual = c.id;
    bolsillo.querySelector('.bl-parche').innerHTML = PARCHE[c.id];
    if (audio.getAttribute('src') !== c.src) audio.src = c.src;
    try { history.replaceState(null, '', '#' + c.enlace); } catch (e) {}
  }
  function elegir(id) {
    var c = CANCIONES.filter(function (o) { return o.id === id; })[0];
    if (!c) return;
    audio.pause();
    cerrarYAbrir(c, function () {
      aplicar(c);
      // con el cierre ya cerrado se arma la escena nueva (si se armara al abrir, el cierre se trabaría)
      prepararEscena();
      audio.currentTime = 0;
      audio.dataset.empezo = '';
    });
  }
  audio.addEventListener('ended', function () {
    var i = CANCIONES.map(function (o) { return o.id; }).indexOf(actual);
    if (CANCIONES.length > 1) { elegir(CANCIONES[(i + 1) % CANCIONES.length].id); return; }
    // una sola canción por ahora: al terminar se asoma el costurero para volver a escucharla
    setTimeout(abrirCosturero, 2200);
  });

  // al cargar: la canción del enlace (#hecho-para-ti) o la primera
  var hash = decodeURIComponent((location.hash || '').slice(1));
  var inicial = CANCIONES.filter(function (o) { return o.enlace === hash || o.id === hash; })[0] || CANCIONES[0];
  pintarPortada(inicial);
  aplicar(inicial);
  dibujarCierre();
  requestAnimationFrame(function () { document.body.classList.add('listo'); });
  setTimeout(prepararEscena, 1800);
  window.Parches = { abrir: abrir, elegir: elegir, canciones: CANCIONES };
})();
