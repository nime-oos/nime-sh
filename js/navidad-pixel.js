// Página del video vertical "Last Christmas" en pixel art (navidad-pixel.html): reproduce, pausa y graba.
// Cada cuadro lo pinta js/pixel-navidad.js en un búfer de 216x384 y aquí se amplía x5 (1080x1920) sin suavizado.
// Para revisar: navidad-pixel.html?t=30 empieza en ese segundo; en la consola, __cuadro(30.4) pinta ese cuadro.
// herramientas/video-navidad.mjs --pagina navidad-pixel.html saca el mp4 cuadro por cuadro.
(function () {
  var lienzo = document.getElementById('lienzo');
  var audio = document.getElementById('musica');
  var PN = window.PixelNavidad;
  if (!lienzo || !audio || !PN) return;
  var ctx = lienzo.getContext('2d');
  var T_INI = PN.T_INI, T_FIN = PN.T_FIN;
  function lim(x, a, b) { return x < a ? a : x > b ? b : x; }
  function prog(t, a, d) { return lim((t - a) / d, 0, 1); }

  function pintarCuadro(t) {
    var c = PN.cuadro(t, PN.FW, PN.FH);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(c, 0, 0, lienzo.width, lienzo.height);
  }

  // ---------------------------------------------------------------- reproducir, pausar y grabar
  var portada = document.getElementById('portada'), btnVer = document.getElementById('cp-ver');
  var btnGrabar = document.getElementById('cp-grabar'), lnkDescargar = document.getElementById('cp-descargar');
  var aviso = document.getElementById('cp-aviso'), icoPausa = document.getElementById('cp-pausa');
  var q = new URLSearchParams(location.search), T_ARRANQUE = q.has('t') ? +q.get('t') : T_INI;
  var estado = 'cargando', grabador = null, trozos = [], urlVideo = null;
  var audioCtx = null, fuente = null, volumen = null, destino = null;
  var ultimoAudio = -1, ultimoReloj = 0;
  function tiempoActual() {
    var a = audio.currentTime, p = performance.now();
    if (a !== ultimoAudio) { ultimoAudio = a; ultimoReloj = p; return a; }
    return audio.paused ? a : a + (p - ultimoReloj) / 1000;
  }
  function bucle() {
    if (estado !== 'tocando') return;
    var t = tiempoActual();
    if (t >= T_FIN) { terminar(); return; }
    var vol = lim((t - T_ARRANQUE) / .04, 0, 1) * (1 - prog(t, T_FIN - 1.4, 1.4));
    if (volumen) volumen.gain.value = vol; else audio.volume = vol;
    pintarCuadro(t);
    requestAnimationFrame(bucle);
  }
  function arrancar() {
    portada.hidden = true; icoPausa.hidden = true;
    audio.currentTime = T_ARRANQUE;
    estado = 'tocando';
    return audio.play().then(function () { requestAnimationFrame(bucle); }, function (err) {
      estado = 'portada'; portada.hidden = false; aviso.textContent = 'No se pudo reproducir el audio: ' + err.message;
    });
  }
  function ver() {
    if (estado === 'cargando') return;
    if (document.documentElement.requestFullscreen && matchMedia('(pointer: coarse)').matches) document.documentElement.requestFullscreen().catch(function () {});
    arrancar();
  }
  function grabar() {
    if (estado === 'cargando') return;
    if (location.protocol === 'file:') {
      aviso.textContent = 'Para grabar con música hay que abrir la página desde un servidor (GitHub Pages, o "python3 -m http.server" en la carpeta del proyecto). La mejor calidad sale con herramientas/video-navidad.mjs.';
      return;
    }
    if (!window.MediaRecorder || !lienzo.captureStream) { aviso.textContent = 'Este navegador no puede grabar. Usa Chrome en la computadora.'; return; }
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      fuente = audioCtx.createMediaElementSource(audio); volumen = audioCtx.createGain(); destino = audioCtx.createMediaStreamDestination();
      fuente.connect(volumen); volumen.connect(destino); volumen.connect(audioCtx.destination);
    }
    audioCtx.resume();
    var tipo = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus',
      'video/mp4;codecs=avc1,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']
      .filter(function (m) { return MediaRecorder.isTypeSupported(m); })[0];
    var flujo = new MediaStream(lienzo.captureStream(30).getVideoTracks().concat(destino.stream.getAudioTracks()));
    grabador = new MediaRecorder(flujo, { mimeType: tipo, videoBitsPerSecond: 14000000, audioBitsPerSecond: 192000 });
    trozos = [];
    grabador.ondataavailable = function (e) { if (e.data.size) trozos.push(e.data); };
    grabador.onstop = function () {
      var mime = grabador.mimeType || tipo || 'video/webm', ext = /mp4/.test(mime) ? 'mp4' : 'webm';
      if (urlVideo) URL.revokeObjectURL(urlVideo);
      urlVideo = URL.createObjectURL(new Blob(trozos, { type: mime }));
      lnkDescargar.href = urlVideo; lnkDescargar.download = 'last-christmas-pixel.' + ext; lnkDescargar.hidden = false;
      lnkDescargar.click();
      aviso.textContent = 'Listo: el video se descargó (1080×1920, ' + mime.replace('video/', '') + ').';
      document.body.classList.remove('cp-grabando'); grabador = null;
    };
    document.body.classList.add('cp-grabando');
    pintarCuadro(T_ARRANQUE);
    grabador.start(1000);
    setTimeout(arrancar, 150);
  }
  function terminar() {
    estado = 'portada';
    audio.pause();
    pintarCuadro(T_FIN - .01);
    btnVer.textContent = '↺ Ver otra vez';
    portada.hidden = false;
    if (grabador && grabador.state === 'recording') setTimeout(function () { grabador.stop(); }, 250);
  }
  function pausar() {
    if (grabador) return;
    if (estado === 'tocando') { audio.pause(); estado = 'pausa'; icoPausa.hidden = false; }
    else if (estado === 'pausa') { estado = 'tocando'; icoPausa.hidden = true; audio.play().then(function () { requestAnimationFrame(bucle); }); }
  }
  btnVer.addEventListener('click', ver);
  btnGrabar.addEventListener('click', grabar);
  lienzo.addEventListener('click', pausar);
  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space') { e.preventDefault(); if (estado === 'portada') ver(); else pausar(); }
    else if ((e.code === 'ArrowRight' || e.code === 'ArrowLeft') && !grabador && estado !== 'portada') audio.currentTime += e.code === 'ArrowRight' ? 5 : -5;
  });
  // para revisar cuadros sueltos sin audio (desde la consola): __cuadro(30.4)
  window.__cuadro = window.seek = function (t) { portada.hidden = true; pintarCuadro(t); };
  // herramientas/video-navidad.mjs lee de aquí qué pedazo de la canción va en el mp4
  window.__tramo = { ini: T_INI, fin: T_FIN, audio: audio.getAttribute('src'), subida: .04, bajada: 1.4 };

  // ---------------------------------------------------------------- carga (solo el audio: la fuente de pixeles va dibujada en el código)
  var cargaAudio = location.protocol === 'file:' ? Promise.resolve() : fetch(audio.getAttribute('src'))
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
    .then(function (b) { audio.src = URL.createObjectURL(b); }, function () {});
  cargaAudio.then(function () {
    estado = 'portada';
    pintarCuadro(PN.C(8) - .25);
    btnVer.textContent = '▶ Ver el video'; btnVer.disabled = false; btnGrabar.disabled = false;
    window.__listo = true;
  }, function (err) {
    btnVer.textContent = 'Error al cargar'; aviso.textContent = err.message;
  });
})();
