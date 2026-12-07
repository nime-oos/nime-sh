// Escena "Last Christmas" (Wham!) del menú de canciones: la copia en pixel art del video del 1 de diciembre.
// Usa el mismo motor que navidad-pixel.html (js/pixel-navidad.js) y suena el mismo pedazo de 40 s (el doble coro): el menú
// arranca el audio en 16.11 s y al llegar a 56.11 s pasa a la siguiente canción (ver "desde"/"hasta" en js/menu.js).
// La letra la dibuja la escena en su cuadro de diálogo de pixeles, así que esta canción no usa los subtítulos de #subtitulo.
// El búfer de pixeles se pide del tamaño justo para llenar la pantalla (en vertical crece hacia arriba y abajo, en horizontal
// hacia los lados; el cuento queda al centro) y el CSS lo amplía sin suavizado.
(function () {
  var escena = document.getElementById('escena-navidad');
  var audio = document.getElementById('bg-music');
  var PN = window.PixelNavidad;
  if (!escena || !audio || !PN) return;
  var lienzo = document.createElement('canvas');
  lienzo.setAttribute('aria-hidden', 'true');
  escena.appendChild(lienzo);
  var g = lienzo.getContext('2d'), activa = false, W = PN.FW, H = PN.FH;

  function medir() {
    var w = innerWidth || 1, h = innerHeight || 1;
    if (w / h > PN.FW / PN.FH) { H = PN.FH; W = Math.min(1200, Math.round(PN.FH * w / h)); }
    else { W = PN.FW; H = Math.min(1200, Math.round(PN.FW * h / w)); }
    if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; }
  }
  // el audio solo avisa su tiempo cada tanto: entre aviso y aviso se cuenta con el reloj para que la animación no brinque
  var ultimo = -1, reloj = 0;
  function tiempo() {
    var a = audio.currentTime, p = performance.now();
    if (a !== ultimo) { ultimo = a; reloj = p; return a; }
    return audio.paused ? a : a + (p - reloj) / 1000;
  }
  function bucle() {
    if (!activa) return;
    medir();
    var t = tiempo();
    // mientras el audio no llega al pedazo (o no suena) se queda la portada con el título completo
    if (t < PN.T_INI - .5) t = PN.C(8) - .25;
    t = Math.max(PN.T_INI + .32, Math.min(PN.T_FIN - .001, t));
    // la música se apaga en los últimos 1.4 s, como en el video
    if (!audio.paused) audio.volume = Math.max(0, Math.min(1, (PN.T_FIN - t) / 1.4));
    g.drawImage(PN.cuadro(t, W, H), 0, 0);
    requestAnimationFrame(bucle);
  }

  window.Escenas = window.Escenas || {};
  window.Escenas.navidad = {
    el: escena,
    activar: function () {
      if (activa) return;
      activa = true;
      requestAnimationFrame(bucle);
    },
    desactivar: function () {
      if (!activa) return;
      activa = false;
      audio.volume = 1;
    }
  };
})();
