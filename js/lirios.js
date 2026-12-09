// Video vertical "Que los cumpla feliz" (El Cuarteto de Nos): solo el coro, ~30 s, 1080x1920 (lirios.html).
// Una lámina botánica antigua pintada en acuarela donde los lirios son el coro que le canta a la cumpleañera y una
// abeja con moño los dirige con su batuta. En "Otra vez" la abeja voltea la hoja y en la segunda lámina los lirios
// rosas crecen de un pastel; todos firman la lámina en "porque todos te queremos". En "¡Las velitas!" el pistilo de
// cada lirio se prende como una vela, la abeja las apaga con el aire de sus alas y, mientras sube el humo, se escribe
// "¡Feliz cumpleaños!". La canción es rápida (152 negras por minuto) y todo va a su golpe: la cámara salta cada dos
// tiempos a un encuadre al azar, los lirios cabecean, las notas salen disparadas y las palabras entran de un brinco.
// Todo se pinta en un canvas y cada cuadro depende solo del tiempo de la canción (el azar es una fórmula).
// Para revisar: lirios.html?t=140 empieza en ese segundo; en la consola, __cuadro(147.5) pinta ese cuadro.
// El mp4: herramientas/video-navidad.mjs --pagina lirios.html --salida que-los-cumpla-feliz.mp4
(function () {
  'use strict';
  var lienzo = document.getElementById('lienzo');
  var audio = document.getElementById('musica');
  if (!lienzo || !audio) return;
  var W = 1080, H = 1920;
  // En el teléfono se pinta a 720x1280 (la tarjeta de video de un celular no alcanza a mover 1080x1920 con tantas
  // aguadas); en la computadora y para el mp4, a tamaño completo. Todo se dibuja en unidades de 1080x1920.
  var K = matchMedia('(pointer: coarse)').matches && !/[?&]completo/.test(location.search) ? 2 / 3 : 1;
  lienzo.width = Math.round(W * K); lienzo.height = Math.round(H * K);
  var g0 = lienzo.getContext('2d'), g = g0;

  // ---------------------------------------------------------------- tiempo (medido del audio)
  // 151.8 negras por minuto; cada verso del coro dura 8 negras y empieza en un tiempo fuerte.
  var NEGRA = 0.39521, PULSO0 = 118.048;
  function B(n) { return PULSO0 + n * NEGRA; }
  var T_INI = 120.95, T_FIN = 151.2, SUBIDA = 0.05, BAJADA = 1.5;
  var T_TODO = B(8), V1 = B(12), V2 = B(20), V3 = B(28), V4 = B(36), T_OTRA = B(41.5);
  var V5 = B(44), V6 = B(52), V7 = B(60), V8 = B(68), T_VELAS = 147.2, T_DESEO = 147.95, T_FELIZ = 149.3;
  var GIRO0 = B(42.4), GIRO1 = B(44) + 0.1;

  // sílabas (en negras desde que empieza el verso); "fuertes" son las que sueltan notas
  var QUE = { txt: [['Que', 0], ['los', .5], ['cumpla', 2], ['feliz', 5.1]], clave: { feliz: 1 }, sil: [0, .5, 2, 3.9, 5.1, 6], fuertes: [2, 6] };
  var PORQUE = { txt: [['Porque', 0], ['todos', 1.1], ['te', 3], ['queremos', 4]], clave: { todos: 1, queremos: 1 }, sil: [0, .5, 1.1, 2, 3, 4, 4.6, 5.3], fuertes: [1.1, 4] };
  function verso(t, v, lam) { return { t: t, txt: v.txt, clave: v.clave, sil: v.sil, fuertes: v.fuertes, lam: lam }; }
  var LETRA = [
    { t: T_TODO, txt: [['Todo', 0], ['el', .75], ['mundo', 1.4], ['le', 2.5], ['cantaba:', 3]], clave: { mundo: 1 }, sil: [0, .5, .75, 1.4, 2, 2.5, 3, 3.5, 3.9], fuertes: [1.4, 3], lam: 1 },
    verso(V1, QUE, 1), verso(V2, QUE, 1), verso(V3, PORQUE, 1), verso(V4, QUE, 1),
    { t: T_OTRA, txt: [['Otra', 0], ['vez:', 1.1]], clave: { 'vez:': 1 }, sil: [0, .5, 1.1], fuertes: [], lam: 1, y: 1648, tam: 72 },
    verso(V5, QUE, 2), verso(V6, QUE, 2), verso(V7, PORQUE, 2), verso(V8, QUE, 2),
    { t: T_VELAS, txt: [['¡Las', 0], ['velitas!', .4]], clave: { 'velitas!': 1 }, sil: [0, .4, .8, 1.2], fuertes: [], lam: 2 }
  ];
  LETRA.forEach(function (l, i) { l.fin = i + 1 < LETRA.length ? LETRA[i + 1].t : T_FELIZ; });
  LETRA[4].fin = V5;   // "Otra vez:" va en un renglón aparte, debajo del último "feliz" de la lámina I
  var SILABAS = [];
  LETRA.forEach(function (l) { l.sil.forEach(function (s) { SILABAS.push(l.t + s * NEGRA); }); });

  // ---------------------------------------------------------------- utilidades
  function lim(x, a, b) { return x < a ? a : x > b ? b : x; }
  function prog(t, a, d) { return lim((t - a) / d, 0, 1); }
  function suave(k) { return k * k * (3 - 2 * k); }
  function fase(t, a, d) { return suave(prog(t, a, d)); }
  function mez(a, b, k) { return a + (b - a) * k; }
  function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function rebote(k) { if (k <= 0) return 0; if (k >= 1) return 1; var c = 1.5, m = k - 1; return 1 + (c + 1) * m * m * m + c * m * m; }
  // claves [[t, a, b, …], …] con paso suave entre una y otra
  function curva(cl, t) {
    if (t <= cl[0][0]) return cl[0].slice(1);
    for (var i = 1; i < cl.length; i++) {
      if (t < cl[i][0]) {
        var a = cl[i - 1], b = cl[i], k = suave((t - a[0]) / (b[0] - a[0])), r = [];
        for (var j = 1; j < a.length; j++) r.push(mez(a[j], b[j], k));
        return r;
      }
    }
    return cl[cl.length - 1].slice(1);
  }
  function n3(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function x3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function p3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function m3(a, b, k) { return [mez(a[0], b[0], k), mez(a[1], b[1], k), mez(a[2], b[2], k)]; }
  function nuevoLienzo(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------------------------------------------------------------- el ritmo
  // Todo lo que se mueve va al golpe de la batería. "golpe" es un empujón que nace en cada tiempo y se apaga rápido;
  // "furia" es cuánta energía hay: media en "Todo el mundo le cantaba", toda en el coro, nada mientras se voltea la
  // hoja y se calma al final para que se lea "¡Feliz cumpleaños!".
  function negra(t) { return (t - PULSO0) / NEGRA; }
  function golpe(t, apaga) { var b = negra(t), d = (b - Math.floor(b)) * NEGRA; return Math.min(1, d / .025) * Math.exp(-d * apaga); }
  function enCompas(t) { return ((Math.floor(negra(t)) % 4) + 4) % 4 === 0; }
  function furia(t) {
    var calma = fase(t, GIRO0 - .3, .25) * (1 - fase(t, GIRO1 - .05, .3));
    return mez(.55, 1, fase(t, V1 - .25, .25)) * (1 - calma) * (1 - fase(t, T_FELIZ + .2, .9));
  }
  // el baile de una cabeza: en cada tiempo salta a un lado (los pares y los nones al revés) con fuerza al azar, y
  // de vez en cuando se sacude entera
  function baile(id, t) {
    var b = negra(t), n = Math.floor(b), d = (b - n) * NEGRA, lado = ((n + id) % 2 + 2) % 2 ? 1 : -1;
    function meta(j, l) { return l * (.08 + rnd(j * 7.3 + id * 1.9) * .14); }
    var a = mez(meta(n - 1, -lado), meta(n, lado), rebote(Math.min(1, d / .16)));
    if (rnd(n * 3.7 + id * 5.3) < .14) a += Math.sin(d * 55) * .07 * Math.exp(-d * 7);
    return a;
  }

  // colores [r, g, b, a]
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + lim(a == null ? c[3] : c[3] * a, 0, 1).toFixed(3) + ')'; }
  function mezC(c1, c2, k) { return [Math.round(mez(c1[0], c2[0], k)), Math.round(mez(c1[1], c2[1], k)), Math.round(mez(c1[2], c2[2], k)), mez(c1[3], c2[3], k)]; }
  var PAPEL = [243, 233, 212, 1], PAPEL_S = rgba(PAPEL), TINTA = [59, 43, 29, .85], BERMELLON = [184, 52, 40, 1];
  var VERDE = [122, 160, 84, .82], VERDE_OSC = [52, 92, 58, .5], ORO = [234, 172, 46, .9], CAFE = [58, 42, 30, .93];
  var ROJO = [198, 46, 56, .9], CREMA = [250, 236, 214, .9], PORC = [236, 238, 240, .6], PORC_S = [150, 165, 196, .38];

  // ---------------------------------------------------------------- pinceles
  // curva suave por los puntos medios (cerrada o abierta)
  function trazo(p, cerrar) {
    var n = p.length, i, a, b;
    g.beginPath();
    if (cerrar) {
      g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
      for (i = 0; i < n; i++) { a = p[i]; b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
      g.closePath();
    } else {
      g.moveTo(p[0][0], p[0][1]);
      for (i = 1; i < n - 1; i++) { a = p[i]; b = p[i + 1]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
      g.lineTo(p[n - 1][0], p[n - 1][1]);
    }
  }
  function poli(p) { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); }
  // "fondo": el papel limpio debajo de cada cosa (así lo de atrás no se trasluce); "lava": aguada de acuarela encima
  function fondo() { g.globalCompositeOperation = 'source-over'; g.fillStyle = PAPEL_S; g.fill(); }
  var GRANULOS = null;
  function lava(c, a) {
    g.globalCompositeOperation = 'multiply'; g.fillStyle = rgba(c, a); g.fill();
    var al = a == null ? c[3] : c[3] * a;
    if (GRANULOS && al > .25) { g.globalAlpha = Math.min(1, al * .9); g.fillStyle = GRANULOS; g.fill(); g.globalAlpha = 1; }
  }
  // granulado: motas finas y aguas un poco más cargadas, en un mosaico que se repite
  function hacerGranulos() {
    var n = 256, c = nuevoLienzo(n, n), x = c.getContext('2d'), im = x.createImageData(n, n), s = 99, i, v;
    for (i = 0; i < n * n; i++) {
      s = (s * 16807) % 2147483647;
      var r = s / 2147483647, px = i % n, py = (i / n) | 0;
      var ola = .5 + .5 * Math.sin(px * .07 + Math.sin(py * .05) * 2) * Math.sin(py * .06 + Math.sin(px * .04) * 2);
      v = 255 - Math.pow(r, 3) * 70 - ola * 16;
      im.data[i * 4] = v; im.data[i * 4 + 1] = v; im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return g0.createPattern(c, 'repeat');
  }
  function borde(c, w, a) { g.globalCompositeOperation = 'multiply'; g.strokeStyle = rgba(c, a); g.lineWidth = w; g.stroke(); }
  function tinta(w, a) { borde(TINTA, w, a); }
  function desplazar(p, d) {
    return p.map(function (q, i) {
      var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return [q[0] - dy / l * d, q[1] + dx / l * d];
    });
  }

  // ---------------------------------------------------------------- el papel (se pinta una vez)
  // La textura se aplica al final de cada cuadro con "multiply": el grano, las fibras y las manchas del tiempo quedan
  // encima de todo, como si la acuarela y la tinta estuvieran de verdad en el papel. Lleva impreso el marco.
  var sobre = null;
  function hacerTextura() {
    var c = nuevoLienzo(W, H), x = c.getContext('2d'), i, v;
    var ch = nuevoLienzo(27, 48), xc = ch.getContext('2d'), im = xc.createImageData(27, 48);
    for (i = 0; i < 27 * 48; i++) { v = 255 - rnd(i * 3.7 + 1) * 10; im.data[i * 4] = v; im.data[i * 4 + 1] = v - 1; im.data[i * 4 + 2] = v - 5; im.data[i * 4 + 3] = 255; }
    xc.putImageData(im, 0, 0);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(ch, 0, 0, W, H);
    // grano del papel de acuarela: ruido a media resolución, ampliado (granitos de 2-3 px)
    var gw = 540, gh = 960, gr = nuevoLienzo(gw, gh), xg = gr.getContext('2d'), ig = xg.createImageData(gw, gh), s = 7;
    for (i = 0; i < gw * gh; i++) {
      s = (s * 16807) % 2147483647;
      v = 255 - Math.pow(s / 2147483647, 2.4) * 38;
      ig.data[i * 4] = v; ig.data[i * 4 + 1] = v; ig.data[i * 4 + 2] = v - 2; ig.data[i * 4 + 3] = 255;
    }
    xg.putImageData(ig, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.drawImage(gr, 0, 0, W, H);
    // fibras
    for (i = 0; i < 900; i++) {
      var fx = rnd(i * 1.3) * W, fy = rnd(i * 2.9 + 4) * H, an = rnd(i * 5.1) * 6.28, ln = 6 + rnd(i * 7.7) * 16;
      x.strokeStyle = 'rgba(120,100,70,' + (.05 + rnd(i * 9.1) * .06).toFixed(3) + ')'; x.lineWidth = .8;
      x.beginPath(); x.moveTo(fx, fy); x.quadraticCurveTo(fx + Math.cos(an + .6) * ln * .5, fy + Math.sin(an + .6) * ln * .5, fx + Math.cos(an) * ln, fy + Math.sin(an) * ln); x.stroke();
    }
    // manchitas del tiempo cerca de las orillas
    for (i = 0; i < 30; i++) {
      var mx, my;
      if (rnd(i * 1.9) < .45) { my = rnd(i * 2.2) < .5 ? 80 + rnd(i * 7.1) * 110 : H - 80 - rnd(i * 7.1) * 110; mx = 80 + rnd(i * 5.3) * (W - 160); }
      else { mx = rnd(i * 3.3 + 2) < .5 ? 74 + rnd(i * 8.8) * 120 : W - 74 - rnd(i * 8.8) * 120; my = 90 + rnd(i * 6.6) * (H - 180); }
      var rr = 2 + rnd(i * 2.7) * 7;
      x.fillStyle = 'rgba(176,124,64,' + (.06 + rnd(i * 3.9) * .1).toFixed(3) + ')';
      for (var k = 0; k < 5; k++) { x.beginPath(); x.arc(mx + (rnd(i * 10 + k) - .5) * rr * 2, my + (rnd(i * 20 + k) - .5) * rr * 2, rr * (.4 + rnd(i * 30 + k) * .6), 0, 6.283); x.fill(); }
    }
    // orillas un poco tostadas
    [[0, 0, 70, 0], [W, 0, W - 70, 0], [0, 0, 0, 70], [0, H, 0, H - 70]].forEach(function (o) {
      var lg = x.createLinearGradient(o[0], o[1], o[2], o[3]);
      lg.addColorStop(0, 'rgba(170,125,70,.16)'); lg.addColorStop(1, 'rgba(170,125,70,0)');
      x.fillStyle = lg; x.fillRect(0, 0, W, H);
    });
    return c;
  }
  function hacerSobre(textura) {
    var c = nuevoLienzo(W, H), x = c.getContext('2d'), tin = 'rgba(59,43,29,.88)';
    x.drawImage(textura, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.strokeStyle = tin; x.fillStyle = tin;
    x.lineWidth = 2.6; x.strokeRect(48, 48, W - 96, H - 96);
    x.lineWidth = 1; x.strokeRect(62, 62, W - 124, H - 124);
    [[55, 55], [W - 55, 55], [55, H - 55], [W - 55, H - 55]].forEach(function (p) {
      x.beginPath(); x.moveTo(p[0], p[1] - 9); x.lineTo(p[0] + 9, p[1]); x.lineTo(p[0], p[1] + 9); x.lineTo(p[0] - 9, p[1]); x.closePath(); x.fill();
    });
    return c;
  }
  function filete(x, cx, y, r, tin) {
    x.lineWidth = 1.2; x.strokeStyle = tin;
    x.beginPath(); x.moveTo(cx - r, y); x.lineTo(cx - 14, y); x.moveTo(cx + 14, y); x.lineTo(cx + r, y); x.stroke();
    x.beginPath(); x.moveTo(cx, y - 7); x.lineTo(cx + 8, y); x.lineTo(cx, y + 7); x.lineTo(cx - 8, y); x.closePath(); x.fill();
    x.beginPath(); x.arc(cx - r - 6, y, 2.2, 0, 6.283); x.arc(cx + r + 6, y, 2.2, 0, 6.283); x.fill();
  }

  // ---------------------------------------------------------------- el lirio
  // Cada lirio es un modelo 3D chiquito: seis tépalos (tres de afuera más angostos) que salen del centro, se abren
  // y se enroscan hacia atrás en la punta; estambres con antera en T y un pistilo con su estigma. Se proyecta de
  // frente y se pinta con aguadas y contorno a tinta. "e" va de 0 (botón cerrado) a 1 (flor abierta).
  var PAL = {
    blanco: { dentro: [255, 255, 255, 0], raya: [206, 222, 134, .6], sombra: [150, 140, 200, .34], orilla: [160, 150, 190, .24],
      fuera: [216, 228, 182, .5], nervio: [150, 178, 96, .6], manchas: null, boton: [200, 222, 160, .7], punta: null,
      antera: [200, 112, 36, 1], fil: [196, 210, 150, .95], estigma: [150, 172, 88, 1] },
    rosa: { dentro: [244, 178, 200, .55], raya: [214, 46, 106, .82], sombra: [130, 50, 120, .26], orilla: [205, 90, 135, .32],
      fuera: [236, 188, 204, .6], nervio: [170, 24, 84, .5], manchas: [120, 12, 52, .85], boton: [188, 212, 148, .75], punta: [226, 120, 160, .55],
      antera: [122, 46, 20, 1], fil: [214, 226, 186, .95], estigma: [140, 160, 80, 1] }
  };
  var LUZ = n3([-0.45, -0.75, 0.6]);
  function lirio(F, X, Y, e, eje, canto) {
    var pal = PAL[F.pal], sem = F.id * 13.7 + (F.pal === 'rosa' ? 500 : 0);
    e = lim(e, 0, 1.06);
    var ab = Math.min(1, e);
    var a = n3(eje), u = n3([1 - a[0] * a[0], -a[0] * a[1], -a[0] * a[2]]), v = x3(a, u);
    var largo = F.L * (.74 + .26 * ab), N = 10, teps = [], i, k;
    function radial(th) { var co = Math.cos(th), si = Math.sin(th); return [u[0] * co + v[0] * si, u[1] * co + v[1] * si, u[2] * co + v[2] * si]; }
    for (i = 0; i < 6; i++) {
      var ext = i % 2 === 0, th = F.rot + i * Math.PI / 3, r = radial(th), tg = radial(th + Math.PI / 2);
      var lt = largo * (ext ? 1 : .95), wmax = largo * (ext ? .3 : .4) * (.62 + .38 * ab);
      var p = [0, 0, 0], iz = [], de = [], ce = [], wl = [], zs = 0, nm = null;
      for (k = 0; k <= N; k++) {
        var s = k / N;
        var fb = .28 - .56 * s;
        var fa = .55 + (ext ? 1.0 : .86) * Math.pow(s, 1.8) + canto * .16 * s + (rnd(sem + i) - .5) * .14 * s;
        var ph = fb + (fa - fb) * e, cp = Math.cos(ph), sp = Math.sin(ph);
        var d = [a[0] * cp + r[0] * sp, a[1] * cp + r[1] * sp, a[2] * cp + r[2] * sp];
        if (k) p = [p[0] + d[0] * lt / N, p[1] + d[1] * lt / N, p[2] + d[2] * lt / N];
        var w = wmax * Math.pow(Math.sin(Math.PI * s), .85) * (1 - .25 * s) + wmax * .1 * (1 - s);
        var ni = x3(d, tg), cup = w * .26 * ab, hw = w / 2;
        iz.push([p[0] + tg[0] * hw + ni[0] * cup, p[1] + tg[1] * hw + ni[1] * cup, p[2] + tg[2] * hw + ni[2] * cup]);
        de.push([p[0] - tg[0] * hw + ni[0] * cup, p[1] - tg[1] * hw + ni[1] * cup, p[2] - tg[2] * hw + ni[2] * cup]);
        ce.push(p); wl.push(w);
        zs += p[2];
        if (k === 4) nm = ni;
      }
      teps.push({ i: i, iz: iz, de: de, ce: ce, wl: wl, z: zs / (N + 1), n: nm, tg: tg });
    }
    teps.sort(function (p, q) { return p.z - q.z; });
    g.beginPath(); g.ellipse(X - a[0] * largo * .04, Y - a[1] * largo * .04 + 2, largo * .055, largo * .075, Math.atan2(a[1], a[0]) + Math.PI / 2, 0, 6.283);
    fondo(); lava(VERDE); tinta(1.2, .7);

    function tepalo(T) {
      var dentro = T.n[2] > 0, pts = [], k2;
      for (k2 = 0; k2 <= N; k2++) pts.push([X + T.iz[k2][0], Y + T.iz[k2][1]]);
      for (k2 = N; k2 >= 0; k2--) pts.push([X + T.de[k2][0], Y + T.de[k2][1]]);
      var fn = dentro ? T.n : [-T.n[0], -T.n[1], -T.n[2]];
      var luz = lim(p3(fn, LUZ) * .6 + .5, 0, 1);
      trazo(pts, true);
      fondo();
      lava(dentro ? mezC(pal.boton, pal.dentro, lim(ab * 1.6 - .3, 0, 1)) : mezC(pal.boton, pal.fuera, ab));
      if (pal.punta && ab < .7) {
        // botón rosa: se le asoma el color en la punta
        var pp = [];
        for (k2 = 5; k2 <= N; k2++) pp.push([X + T.iz[k2][0], Y + T.iz[k2][1]]);
        for (k2 = N; k2 >= 5; k2--) pp.push([X + T.de[k2][0], Y + T.de[k2][1]]);
        trazo(pp, true); lava(pal.punta, 1 - ab / .7);
        trazo(pts, true);
      }
      lava(pal.sombra, (1 - luz) * (dentro ? 1 : .8));
      borde(pal.orilla, 2.4);
      if (dentro && ab > .2) {
        var rp = [], km = Math.round(N * .82), q, w;
        for (k2 = 0; k2 <= km; k2++) { q = T.ce[k2]; w = T.wl[k2] * .24 * (1 - k2 / km * .6); rp.push([X + q[0] + T.tg[0] * w, Y + q[1] + T.tg[1] * w]); }
        for (k2 = km; k2 >= 0; k2--) { q = T.ce[k2]; w = T.wl[k2] * .24 * (1 - k2 / km * .6); rp.push([X + q[0] - T.tg[0] * w, Y + q[1] - T.tg[1] * w]); }
        trazo(rp, true); lava(pal.raya, lim((ab - .2) * 1.6, 0, 1));
      }
      if (dentro && pal.manchas && ab > .5) {
        g.globalCompositeOperation = 'multiply'; g.fillStyle = rgba(pal.manchas, lim((ab - .5) * 2.2, 0, 1));
        for (var m = 0; m < 11; m++) {
          var ss = .1 + rnd(sem * 7 + T.i * 31 + m) * .5, kk = Math.round(ss * N), lat = (rnd(sem * 11 + T.i * 17 + m * 3) - .5) * .72;
          var q3 = T.ce[kk], ww = T.wl[kk] * lat;
          g.beginPath(); g.arc(X + q3[0] + T.tg[0] * ww, Y + q3[1] + T.tg[1] * ww, F.L * (.008 + rnd(m * 5 + sem) * .011), 0, 6.283); g.fill();
        }
      }
      var nv = [];
      for (k2 = 1; k2 < N; k2++) nv.push([X + T.ce[k2][0], Y + T.ce[k2][1]]);
      trazo(nv, false); borde(pal.nervio, 1.3, dentro ? .8 : .55);
      trazo(pts, true); tinta(1.5, .8);
    }

    var punta = null;
    function organos() {
      var ao = lim((e - .3) / .7, 0, 1), j, kk, pts, p, d, ph, r;
      // garganta verde
      g.beginPath(); g.arc(X + a[0] * 4, Y + a[1] * 4, largo * .06, 0, 6.283); lava(pal.raya, .7);
      // estambres: filamento curvo y antera atravesada
      for (j = 0; j < 6; j++) {
        r = radial(F.rot + j * Math.PI / 3 + Math.PI / 6 + (rnd(sem + j * 9) - .5) * .3);
        var lf = largo * (.62 + rnd(sem + j) * .12) * ao;
        pts = []; p = [0, 0, 0];
        for (kk = 0; kk <= 6; kk++) {
          ph = (.14 + .34 * kk / 6) * ao + canto * .06 * Math.sin(j * 2 + kk);
          d = [a[0] * Math.cos(ph) + r[0] * Math.sin(ph), a[1] * Math.cos(ph) + r[1] * Math.sin(ph), a[2] * Math.cos(ph) + r[2] * Math.sin(ph)];
          if (kk) p = [p[0] + d[0] * lf / 6, p[1] + d[1] * lf / 6, p[2] + d[2] * lf / 6];
          pts.push([X + p[0], Y + p[1]]);
        }
        g.lineCap = 'round';
        trazo(pts, false); borde(pal.fil, F.L / 70 + .8, 1); borde(TINTA, .7, .45);
        var q = pts[6], q0 = pts[5], ang = Math.atan2(q[1] - q0[1], q[0] - q0[0]) + Math.PI / 2 + (rnd(sem + j * 4) - .5) * .5;
        g.beginPath(); g.ellipse(q[0], q[1], largo * .068 * ao + .1, largo * .022 * ao + .1, ang, 0, 6.283);
        fondo(); lava(pal.antera); tinta(1, .7);
      }
      // pistilo (aquí se prende la velita)
      pts = []; p = [0, 0, 0];
      var lp = largo * .84 * ao;
      for (kk = 0; kk <= 6; kk++) {
        ph = .06 * kk / 6;
        r = radial(F.rot);
        d = [a[0] * Math.cos(ph) + r[0] * Math.sin(ph), a[1] * Math.cos(ph) + r[1] * Math.sin(ph), a[2] * Math.cos(ph) + r[2] * Math.sin(ph)];
        if (kk) p = [p[0] + d[0] * lp / 6, p[1] + d[1] * lp / 6, p[2] + d[2] * lp / 6];
        pts.push([X + p[0], Y + p[1]]);
      }
      trazo(pts, false); borde(TINTA, F.L / 40 + 2.4, .5); borde([196, 214, 150, 1], F.L / 40 + 1, 1);
      var tp = pts[6];
      g.beginPath(); g.arc(tp[0], tp[1], largo * .034 * ao + .1, 0, 6.283); fondo(); lava(pal.estigma); tinta(1, .7);
      punta = tp;
    }

    var zEst = largo * .35 * a[2], hecho = false;
    for (i = 0; i < teps.length; i++) {
      if (!hecho && e > .3 && teps[i].z > zEst) { organos(); hecho = true; }
      tepalo(teps[i]);
    }
    if (!hecho && e > .3) organos();
    return punta;
  }

  // ---------------------------------------------------------------- tallos, hojas, moño
  function tallo(x0, y0, cx, cy, x1, y1, gr) {
    var pts = [], i, s;
    for (i = 0; i <= 18; i++) { s = i / 18; pts.push([(1 - s) * (1 - s) * x0 + 2 * (1 - s) * s * cx + s * s * x1, (1 - s) * (1 - s) * y0 + 2 * (1 - s) * s * cy + s * s * y1]); }
    var iz = desplazar(pts, -gr / 2), de = desplazar(pts, gr / 2);
    poli(iz.concat(de.slice().reverse()));
    fondo(); lava(VERDE);
    trazo(desplazar(pts, gr * .22), false); borde(VERDE_OSC, gr * .45, .8);
    g.lineCap = 'round';
    trazo(iz, false); tinta(1.3, .7);
    trazo(de, false); tinta(1.3, .7);
  }
  function hoja(x, y, ang, largo, ancho, dobla) {
    var ce = [], iz = [], de = [], co = Math.cos(ang), si = Math.sin(ang), i;
    for (i = 0; i <= 12; i++) {
      var s = i / 12, lx = s * largo, ly = dobla * largo * s * s;
      var dx = 1, dy = 2 * dobla * s, l = Math.hypot(dx, dy), w = ancho * Math.pow(Math.sin(Math.PI * Math.min(s, 1)), .9) * (1 - .2 * s) / 2;
      var px = x + co * lx - si * ly, py = y + si * lx + co * ly, nx = -dy / l, ny = dx / l;
      var wx = co * nx - si * ny, wy = si * nx + co * ny;
      ce.push([px, py]); iz.push([px + wx * w, py + wy * w]); de.push([px - wx * w, py - wy * w]);
    }
    var pts = iz.concat(de.slice().reverse());
    trazo(pts, true); fondo(); lava(VERDE);
    trazo(iz.concat(ce.slice().reverse()), true); lava(VERDE_OSC, .7);
    trazo(ce.slice(0, 11), false); borde([232, 240, 200, .9], 1.2, 1);
    trazo(pts, true); tinta(1.3, .75);
  }
  function mono(x, y) {
    // colas
    g.beginPath(); g.moveTo(x - 6, y + 4); g.bezierCurveTo(x - 26, y + 50, x - 40, y + 84, x - 66, y + 122); g.lineTo(x - 44, y + 112); g.lineTo(x - 36, y + 134);
    g.bezierCurveTo(x - 18, y + 92, x - 6, y + 52, x + 4, y + 8); g.closePath();
    fondo(); lava(ROJO); lava([90, 10, 30, .25]); tinta(1.4, .8);
    g.beginPath(); g.moveTo(x + 4, y + 4); g.bezierCurveTo(x + 22, y + 46, x + 34, y + 80, x + 58, y + 116); g.lineTo(x + 34, y + 110); g.lineTo(x + 28, y + 130);
    g.bezierCurveTo(x + 14, y + 90, x + 2, y + 50, x - 6, y + 8); g.closePath();
    fondo(); lava(ROJO); tinta(1.4, .8);
    // cinta que amarra
    g.beginPath(); g.moveTo(x - 46, y - 10); g.quadraticCurveTo(x, y + 6, x + 46, y - 10); g.lineTo(x + 46, y + 10); g.quadraticCurveTo(x, y + 24, x - 46, y + 10); g.closePath();
    fondo(); lava(ROJO); tinta(1.3, .75);
    // lazos
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 30, y - 50, x - 92, y - 46, x - 86, y - 6); g.bezierCurveTo(x - 80, y + 26, x - 30, y + 18, x, y + 2); g.closePath();
    fondo(); lava(ROJO); tinta(1.5, .8);
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 30, y - 52, x + 94, y - 44, x + 86, y - 4); g.bezierCurveTo(x + 78, y + 26, x + 30, y + 18, x, y + 2); g.closePath();
    fondo(); lava(ROJO); lava([90, 10, 30, .22]); tinta(1.5, .8);
    // pliegues
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 16, y - 6); g.quadraticCurveTo(x - 50, y - 30, x - 74, y - 16); borde([110, 14, 34, .5], 2.2, 1);
    g.beginPath(); g.moveTo(x + 16, y - 6); g.quadraticCurveTo(x + 50, y - 30, x + 74, y - 14); borde([110, 14, 34, .5], 2.2, 1);
    // nudo
    g.beginPath(); g.ellipse(x, y + 2, 13, 15, 0, 0, 6.283); fondo(); lava(ROJO); lava([90, 10, 30, .3]); tinta(1.4, .8);
  }

  // ---------------------------------------------------------------- notas y corazón de notas
  function nota(x, y, tam, tipo, rot, a) {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = rgba(TINTA, a); g.strokeStyle = rgba(TINTA, a); g.lineWidth = tam * .09; g.lineCap = 'round';
    g.beginPath(); g.ellipse(0, 0, tam * .32, tam * .23, -.4, 0, 6.283); g.fill();
    g.beginPath(); g.moveTo(tam * .29, -tam * .06); g.lineTo(tam * .29, -tam * 1.1); g.stroke();
    if (tipo === 1) {
      g.beginPath(); g.moveTo(tam * .29, -tam * 1.1); g.bezierCurveTo(tam * .55, -tam * .9, tam * .8, -tam * .7, tam * .52, -tam * .36); g.stroke();
    } else if (tipo === 2) {
      g.beginPath(); g.ellipse(tam * .85, -tam * .16, tam * .32, tam * .23, -.4, 0, 6.283); g.fill();
      g.beginPath(); g.moveTo(tam * 1.14, -tam * .22); g.lineTo(tam * 1.14, -tam * 1.24); g.stroke();
      g.lineWidth = tam * .2; g.beginPath(); g.moveTo(tam * .29, -tam * 1.06); g.lineTo(tam * 1.14, -tam * 1.2); g.stroke();
    }
    g.restore();
  }
  function corazonXY(th) { var s = Math.sin(th); return [16 * s * s * s, -(13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th))]; }

  // ---------------------------------------------------------------- la abeja directora
  function ala(ox, oy, an, lg, an2, alfa, linea) {
    var cx = ox + Math.cos(an) * lg * .5, cy = oy + Math.sin(an) * lg * .5;
    g.beginPath(); g.ellipse(cx, cy, lg * .5, an2 * .5, an, 0, 6.283);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(196,214,232,' + alfa + ')'; g.fill();
    if (linea) {
      tinta(1.2, .55);
      g.beginPath(); g.moveTo(ox, oy); g.quadraticCurveTo(cx + Math.cos(an + 1.57) * 3, cy + Math.sin(an + 1.57) * 3, ox + Math.cos(an) * lg * .85, oy + Math.sin(an) * lg * .85);
      g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an + .5) * lg * .3, cy + Math.sin(an + .5) * lg * .3);
      tinta(.8, .4);
    }
  }
  function pelusa(cx, cy, rx, ry, n, sem, col) {
    g.globalCompositeOperation = 'multiply'; g.strokeStyle = rgba(col || TINTA, .6); g.lineWidth = 1.1;
    g.beginPath();
    for (var i = 0; i < n; i++) {
      var an = i / n * 6.283 + rnd(sem + i) * .1, l = 3 + rnd(sem + i * 3) * 4;
      var x = cx + Math.cos(an) * rx, y = cy + Math.sin(an) * ry;
      g.moveTo(x, y); g.lineTo(x + Math.cos(an + (rnd(i + sem) - .5) * .6) * l, y + Math.sin(an + (rnd(i * 2 + sem) - .5) * .6) * l);
    }
    g.stroke();
  }
  // batuta: desplazamiento de la punta según el compás de 4 (abajo, izquierda, derecha, arriba)
  var FIGURA = [[0, 34], [-32, 14], [34, 12], [4, -30]];
  function batuta(t, dirige) {
    var b = (t - PULSO0) / NEGRA, n = Math.floor(b), k = b - n;
    var p0 = FIGURA[((n % 4) + 4) % 4], p1 = FIGURA[(((n + 1) % 4) + 4) % 4], q = 1 - Math.pow(1 - Math.min(1, k * 1.6), 3);
    var off = [mez(p0[0], p1[0], q), mez(p0[1], p1[1], q)];
    return [off[0] * dirige * 1.3, off[1] * dirige * 1.3];
  }
  function abeja(x, y, esc, t, mira, dirige, aleteo, ang) {
    g.save(); g.translate(x, y); g.rotate(ang || 0); g.scale(esc * mira, esc);
    var sem = 77, k, off = batuta(t, dirige);
    // alas (borrosas: tres posiciones a la vez)
    var amp = .3 + .25 * (aleteo || 0);
    for (k = 0; k < 3; k++) { var an = -1.3 + (k - 1) * amp + Math.sin(t * 29 + k * 2) * .05; ala(8, -18, an, 58, 22, k === 1 ? .38 : .2, k === 1); }
    for (k = 0; k < 3; k++) { var an2 = -.82 + (k - 1) * amp * .8 + Math.sin(t * 31 + k) * .05; ala(14, -14, an2, 40, 17, k === 1 ? .3 : .16, k === 1); }
    // patas de atrás
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(10, 18); g.lineTo(18, 34); g.lineTo(13, 48); g.moveTo(1, 22); g.lineTo(4, 38); g.lineTo(-2, 50);
    g.moveTo(-8, 20); g.lineTo(-16, 33); g.lineTo(-22, 43); tinta(2, .85);
    // abdomen con franjas
    g.save(); g.translate(34, 14); g.rotate(.42);
    g.beginPath(); g.ellipse(0, 0, 40, 30, 0, 0, 6.283);
    fondo(); lava(ORO);
    g.save(); g.clip();
    g.globalCompositeOperation = 'multiply'; g.fillStyle = rgba(CAFE);
    g.fillRect(-15, -40, 12, 80); g.fillRect(11, -40, 12, 80); g.fillRect(33, -40, 20, 80);
    g.fillStyle = 'rgba(150,80,30,.28)'; g.beginPath(); g.ellipse(4, 16, 42, 20, 0, 0, 6.283); g.fill();
    g.restore();
    pelusa(0, 0, 40, 30, 40, sem);
    g.beginPath(); g.ellipse(0, 0, 40, 30, 0, 0, 6.283); tinta(1.6, .8);
    g.beginPath(); g.moveTo(38, -4); g.lineTo(51, 0); g.lineTo(38, 5); g.closePath(); fondo(); lava(CAFE); tinta(1, .8);
    g.restore();
    // tórax peludo con collar amarillo
    g.beginPath(); g.arc(0, 0, 25, 0, 6.283); fondo(); lava(CAFE);
    g.beginPath(); g.ellipse(-4, -12, 21, 12, -.2, 0, 6.283); lava(ORO);
    pelusa(0, 0, 25, 25, 34, sem + 5);
    g.beginPath(); g.arc(0, 0, 25, 0, 6.283); tinta(1.5, .8);
    // moño rojo
    g.beginPath(); g.moveTo(-11, 11); g.lineTo(-24, 3); g.lineTo(-25, 19); g.closePath(); g.moveTo(-11, 11); g.lineTo(2, 3); g.lineTo(3, 19); g.closePath();
    fondo(); lava(ROJO); tinta(1.2, .85);
    g.beginPath(); g.arc(-11, 11, 3.8, 0, 6.283); fondo(); lava(ROJO); lava([90, 10, 30, .3]); tinta(1, .85);
    // cabeza
    g.beginPath(); g.arc(-28, -13, 19, 0, 6.283); fondo(); lava(CAFE); pelusa(-28, -13, 19, 19, 24, sem + 9);
    g.beginPath(); g.arc(-28, -13, 19, 0, 6.283); tinta(1.4, .8);
    // ojos grandes con brillo, mejilla y sonrisa
    g.beginPath(); g.ellipse(-36, -15, 7.5, 10.5, .2, 0, 6.283); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#1d1712'; g.fill();
    g.beginPath(); g.ellipse(-20, -17, 5, 9, .1, 0, 6.283); g.fill();
    g.fillStyle = '#fffaf0';
    g.beginPath(); g.arc(-38.5, -19, 2.7, 0, 6.283); g.arc(-34, -10, 1.2, 0, 6.283); g.arc(-21.5, -21, 1.8, 0, 6.283); g.fill();
    g.beginPath(); g.arc(-31, -2, 4.2, 0, 6.283); g.fillStyle = 'rgba(240,120,130,.55)'; g.fill();
    g.beginPath(); g.arc(-27, -6, 5, .35, 2.6); g.strokeStyle = '#f2d9a8'; g.lineWidth = 1.8; g.stroke();
    // antenas
    g.beginPath(); g.moveTo(-34, -29); g.lineTo(-41, -46); g.lineTo(-53, -51); g.moveTo(-24, -31); g.lineTo(-25, -50); g.lineTo(-35, -58); tinta(2, .85);
    g.beginPath(); g.arc(-54, -51, 3.4, 0, 6.283); g.arc(-36, -58, 3.2, 0, 6.283); g.globalCompositeOperation = 'multiply'; g.fillStyle = rgba(CAFE); g.fill();
    // brazo con la batuta
    var hx = -46 + off[0] * .3, hy = 6 + off[1] * .3;
    var tx = -74 + off[0], ty = -44 + off[1], dl = Math.hypot(tx - hx, ty - hy) || 1, dx = (tx - hx) / dl, dy = (ty - hy) / dl;
    g.beginPath(); g.moveTo(-14, 12); g.quadraticCurveTo(-32 + off[0] * .1, 26, hx, hy); tinta(2.1, .85);
    g.beginPath(); g.moveTo(hx - dx * 6, hy - dy * 6); g.lineTo(hx + dx * 64, hy + dy * 64);
    g.globalCompositeOperation = 'multiply'; g.strokeStyle = rgba(TINTA, .8); g.lineWidth = 4.2; g.stroke();
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#f6efdf'; g.lineWidth = 2.2; g.stroke();
    g.beginPath(); g.moveTo(hx - dx * 6, hy - dy * 6); g.lineTo(hx + dx * 8, hy + dy * 8); g.strokeStyle = rgba(CAFE); g.lineWidth = 4.6; g.stroke();
    g.beginPath(); g.arc(hx, hy, 3.4, 0, 6.283); fondo(); lava(CAFE);
    g.restore();
  }

  // ---------------------------------------------------------------- el pastel (lámina II)
  var CX = 540;
  function piso(yT, yB, rx, ry, sem) {
    var i;
    g.beginPath(); g.moveTo(CX - rx, yT); g.lineTo(CX - rx, yB); g.ellipse(CX, yB, rx, ry, 0, Math.PI, 0, true); g.lineTo(CX + rx, yT); g.closePath();
    fondo(); lava(CREMA);
    g.save(); g.clip();
    var lg = g.createLinearGradient(CX - rx, 0, CX + rx, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(176,120,120,.38)');
    g.globalCompositeOperation = 'multiply'; g.fillStyle = lg; g.fillRect(CX - rx, yT - ry, rx * 2, yB - yT + ry * 2);
    g.restore();
    g.beginPath(); g.moveTo(CX - rx, yT); g.lineTo(CX - rx, yB); g.ellipse(CX, yB, rx, ry, 0, Math.PI, 0, true); g.lineTo(CX + rx, yT); tinta(1.6, .8);
    // guirnaldas de betún en el costado (el costado es un cilindro: se aprietan en las orillas)
    var yG = yT + ry + (yB - yT) * .32;
    for (i = 0; i < 6; i++) {
      var f0 = -1.25 + i * .5, f1 = f0 + .5, x0 = CX + rx * Math.sin(f0), x1 = CX + rx * Math.sin(f1);
      var y0 = yG + ry * Math.cos(f0) * .8, y1 = yG + ry * Math.cos(f1) * .8, caida = 22 + 10 * Math.cos((f0 + f1) / 2);
      for (var b = 0; b <= 9; b++) {
        var s = b / 9, bx = mez(x0, x1, s), by = mez(y0, y1, s) + Math.sin(Math.PI * s) * caida, rb = 4.6 * (.6 + .4 * Math.cos((f0 + f1) / 2));
        g.beginPath(); g.arc(bx, by, rb, 0, 6.283); fondo(); lava([246, 170, 196, .75]); tinta(.8, .5);
      }
      g.beginPath(); g.arc(x1, y1 - 4, 7, 0, 6.283); fondo(); lava([214, 46, 106, .7]); tinta(1, .6);
    }
    // perlitas en la base
    for (i = 0; i <= 26; i++) {
      var an = Math.PI - i / 26 * Math.PI, px = CX + rx * Math.cos(an), py = yB + ry * Math.sin(an) - 6, rp = 6.5 * (.55 + .45 * Math.sin(an));
      g.beginPath(); g.arc(px, py, rp, 0, 6.283); fondo(); lava([250, 244, 232, .8]); lava(PORC_S, .5); tinta(.8, .55);
    }
    // tapa con glaseado rosa que escurre por enfrente
    g.beginPath(); g.ellipse(CX, yT, rx, ry, 0, 0, 6.283); fondo(); lava(CREMA);
    var gl = [];
    for (i = 0; i <= 48; i++) {
      var a2 = Math.PI - i / 48 * Math.PI, ex = CX + rx * Math.cos(a2), ey = yT + ry * Math.sin(a2);
      var gota = Math.pow(Math.max(0, Math.sin(i * 1.37 + sem)), 6) * (26 + 30 * rnd(sem + i)) * Math.sin(a2) + 5;
      gl.push([ex, ey + gota]);
    }
    for (i = 0; i <= 24; i++) { var a3 = -i / 24 * Math.PI; gl.push([CX + rx * .97 * Math.cos(a3), yT + ry * .9 * Math.sin(a3)]); }
    trazo(gl, true); fondo(); lava([240, 150, 182, .85]); tinta(1.4, .8);
    // brillo del glaseado
    g.beginPath(); g.ellipse(CX - rx * .42, yT + ry * .2, rx * .18, ry * .16, -.1, 0, 6.283);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(255,248,250,.55)'; g.fill();
  }
  function tarta() {
    g.beginPath(); g.ellipse(CX, 1392, 310, 26, 0, 0, 6.283); lava([120, 105, 150, .22]);
    // pie del platón
    g.beginPath(); g.moveTo(CX - 34, 1318); g.bezierCurveTo(CX - 32, 1352, CX - 56, 1366, CX - 120, 1380); g.ellipse(CX, 1380, 120, 18, 0, Math.PI, 0, true);
    g.bezierCurveTo(CX + 56, 1366, CX + 32, 1352, CX + 34, 1318); g.closePath();
    fondo(); lava(PORC); lava(PORC_S, .7); tinta(1.4, .8);
    // platón
    g.beginPath(); g.ellipse(CX, 1314, 372, 46, 0, 0, 6.283); fondo(); lava(PORC); lava(PORC_S, .45); tinta(1.4, .8);
    g.beginPath(); g.ellipse(CX, 1308, 356, 36, 0, 0, 6.283); tinta(.9, .5);
    piso(1082, 1300, 305, 42, 1.3);
    piso(888, 1082, 205, 30, 4.1);
  }

  // ---------------------------------------------------------------- velas (el pistilo prendido) y humo
  function llama(x, y, tam, t, sem, viento, vive) {
    if (vive <= 0) return;
    var fl = (1 + .07 * Math.sin(t * 21 + sem) + .05 * Math.sin(t * 34 + sem * 2.3)) * (1 + .22 * golpe(t, 11) * furia(t));
    var h = tam * 2.6 * fl * vive, w = tam * .62 * (.6 + .4 * vive);
    // la luz de la vela pintada como aguada cálida sobre el papel
    var rg = g.createRadialGradient(x, y - h * .4, 0, x, y - h * .4, tam * 8);
    rg.addColorStop(0, 'rgba(255,200,100,' + (.55 * vive).toFixed(3) + ')'); rg.addColorStop(1, 'rgba(255,206,110,0)');
    g.globalCompositeOperation = 'multiply'; g.fillStyle = rg; g.beginPath(); g.arc(x, y - h * .4, tam * 8, 0, 6.283); g.fill();
    g.save(); g.translate(x, y); g.rotate(viento);
    g.beginPath(); g.moveTo(0, -h); g.bezierCurveTo(w * .9, -h * .55, w * 1.15, -h * .08, 0, 0); g.bezierCurveTo(-w * 1.15, -h * .08, -w * .9, -h * .55, 0, -h);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(255,251,236,1)'; g.fill();
    g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(255,184,64,.62)'; g.fill();
    g.lineWidth = tam * .2; g.strokeStyle = 'rgba(232,110,36,.55)'; g.stroke();
    g.beginPath(); g.ellipse(0, -h * .38, w * .38, h * .26, 0, 0, 6.283); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(255,253,242,.92)'; g.fill();
    g.beginPath(); g.ellipse(0, -h * .08, w * .4, h * .09, 0, 0, 6.283); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(110,130,205,.5)'; g.fill();
    g.restore();
  }
  function humo(x, y, t0, t, sem) {
    var d = t - t0;
    if (d <= 0) return;
    var alto = Math.min(1, d / 1.3) * 330, al = .55 * (1 - prog(d, 1.4, 1.6));
    if (al <= 0) return;
    var pts = [];
    for (var i = 0; i <= 24; i++) {
      var s = i / 24, amp = 3 + s * 30;
      pts.push([x + Math.sin(s * 7.5 - d * 2.6 + sem) * amp + s * s * 36 * Math.sin(sem * 3), y - s * alto]);
    }
    g.lineCap = 'round';
    trazo(pts, false);
    g.globalCompositeOperation = 'multiply';
    g.strokeStyle = 'rgba(128,126,142,' + (al * .7).toFixed(3) + ')'; g.lineWidth = 9; g.stroke();
    g.strokeStyle = 'rgba(80,78,96,' + al.toFixed(3) + ')'; g.lineWidth = 2; g.stroke();
  }

  // ---------------------------------------------------------------- lámina I: el coro de lirios blancos
  var P = NEGRA;
  function F(id, pal, x, y, L, a, b, rot, abre) { return { id: id, pal: pal, x: x, y: y, L: L, a: a, b: b, rot: rot, abre: abre }; }
  var ONDA = V3 + 1.1 * P;   // "todos": se abre el coro entero
  function enOnda(i) { var t0 = ONDA - .05 + i * .1; return [[t0, 0], [t0 + .3, .5], [t0 + .8, 1]]; }
  var LIRIOS1 = [
    F(0, 'blanco', 540, 790, 228, [0, -.22, 1], [.05, -1, .25], .3, [[V1 - .05, 0], [V1 + .3, .1], [V1 + 2 * P, .32], [V1 + 3.9 * P, .62], [V1 + 5.1 * P, .86], [V1 + 6 * P, 1]]),
    F(1, 'blanco', 292, 955, 172, [-.55, -.1, 1], [-.45, -1, .2], .1, [[V2 + 2 * P - .05, 0], [V2 + 2 * P + .35, .45], [V2 + 3.9 * P, .8], [V2 + 4.6 * P, 1]]),
    F(2, 'blanco', 790, 935, 172, [.55, -.15, 1], [.45, -1, .2], .5, [[V2 + 5.1 * P - .05, 0], [V2 + 5.6 * P, .5], [V2 + 6.6 * P, 1]]),
    F(3, 'blanco', 232, 690, 138, [-.6, -.35, 1], [-.35, -1, .15], .2, enOnda(1)),
    F(4, 'blanco', 420, 560, 132, [-.25, -.55, 1], [-.15, -1, .1], .7, enOnda(3)),
    F(5, 'blanco', 664, 545, 132, [.25, -.55, 1], [.15, -1, .1], .4, enOnda(4)),
    F(6, 'blanco', 848, 680, 138, [.6, -.35, 1], [.35, -1, .15], .9, enOnda(6)),
    F(7, 'blanco', 168, 905, 104, [-.85, -.05, 1], [-.6, -1, .1], .15, enOnda(0)),
    F(8, 'blanco', 912, 885, 104, [.85, -.05, 1], [.6, -1, .1], .6, enOnda(7)),
    F(9, 'blanco', 390, 1160, 124, [-.45, .25, 1], [-.5, -1, .3], .35, enOnda(2)),
    F(10, 'blanco', 698, 1150, 124, [.45, .25, 1], [.5, -1, .3], .8, enOnda(5)),
    F(11, 'blanco', 330, 440, 88, [-.3, -.6, 1], [-.2, -1, .05], .5, [[V4 + 2 * P, 0], [V4 + 2.6 * P, .5], [V4 + 3.9 * P, 1]]),
    F(12, 'blanco', 750, 450, 88, [.3, -.6, 1], [.2, -1, .05], .2, [[V4 + 3.9 * P, 0], [V4 + 4.5 * P, .5], [V4 + 5.6 * P, 1]])
  ];
  var ORDEN1 = [11, 12, 4, 5, 3, 6, 7, 8, 9, 10, 1, 2, 0];
  var NUDO = [540, 1300];
  var HOJAS1 = [[470, 1220, -2.3, 122, 26, .35], [610, 1210, -.8, 126, 26, -.35], [430, 1088, -2.6, 108, 22, .45], [650, 1078, -.5, 108, 22, -.45],
    [505, 990, -2.0, 92, 19, .3], [582, 970, -1.1, 92, 19, -.3], [352, 1258, -2.95, 100, 22, .3], [732, 1252, -.2, 100, 22, -.3]];
  var CAM1 = [[T_INI, 1, 540, 960], [V1, 1.02, 540, 840], [V1 + 6.5 * P, 1.08, 540, 770], [V2 + P, 1.08, 540, 780], [V3, 1.04, 540, 800],
    [V3 + 1.5 * P, 1, 540, 960], [V4, 1, 540, 960], [V4 + 4.5 * P, 1.03, 540, 835], [GIRO0 - .02, 1, 540, 960]];

  // ---------------------------------------------------------------- lámina II: el pastel de lirios rosas
  var LIRIOS2 = [
    F(0, 'rosa', 540, 640, 172, [0, -.3, 1], [0, -1, .12], .25, [[V5 + 2 * P - .05, 0], [V5 + 2.4 * P, .3], [V5 + 3.9 * P, .62], [V5 + 5.1 * P, .86], [V5 + 6 * P, 1]]),
    F(1, 'rosa', 398, 735, 146, [-.45, -.2, 1], [-.15, -1, .1], .6, [[V5 + 5.1 * P, 0], [V5 + 5.6 * P, .5], [V5 + 6.6 * P, 1]]),
    F(2, 'rosa', 682, 728, 146, [.45, -.2, 1], [.15, -1, .1], .1, [[V5 + 5.5 * P, 0], [V5 + 6 * P, .5], [V5 + 7 * P, 1]]),
    F(3, 'rosa', 312, 840, 118, [-.7, -.1, 1], [-.25, -1, .1], .4, [[V6 + 2 * P, 0], [V6 + 2.5 * P, .45], [V6 + 3.9 * P, 1]]),
    F(4, 'rosa', 770, 836, 118, [.7, -.1, 1], [.25, -1, .1], .75, [[V6 + 3.9 * P, 0], [V6 + 4.4 * P, .45], [V6 + 5.1 * P, 1]]),
    F(5, 'rosa', 446, 520, 126, [-.3, -.55, 1], [-.1, -1, .05], .15, [[V6 + 5.1 * P, 0], [V6 + 5.6 * P, .5], [V6 + 6.4 * P, 1]]),
    F(6, 'rosa', 636, 514, 126, [.3, -.55, 1], [.1, -1, .05], .55, [[V6 + 5.6 * P, 0], [V6 + 6.1 * P, .5], [V6 + 7 * P, 1]])
  ];
  var ORDEN2 = [5, 6, 0, 1, 2, 3, 4];
  // las velitas se prenden del centro hacia afuera; la abeja las apaga al pasar de derecha a izquierda
  var PRENDE = [0, 1, 2, 5, 6, 3, 4];
  var CAM2 = [[GIRO1, 1, 540, 960], [V6, 1.05, 540, 790], [V7 - .3, 1.07, 540, 770], [V7 + .6, 1, 540, 960], [V8, 1, 540, 960],
    [T_VELAS, 1.14, 540, 690], [148.5, 1.16, 540, 680], [149.15, 1.16, 540, 680], [150.5, 1, 540, 960]];
  // todo el mundo firma la lámina (una firma por sílaba de "porque todos te queremos")
  var FIRMAS = [
    ['¡te queremos mucho!', 'Caveat', 600, 54, 300, 405, -.05, [35, 50, 112, .95], 380],
    ['feliz día ♡', 'Homemade Apple', 400, 34, 800, 418, .06, [59, 43, 29, .95], 330],
    ['¡felicidades!', 'Reenie Beanie', 400, 56, 190, 655, -.22, [40, 100, 62, .95], 200],
    ['un abrazo', 'La Belle Aurore', 400, 42, 190, 795, .1, [112, 50, 124, .95], 190],
    ['♡ ♡ ♡', 'Caveat', 600, 50, 900, 620, .08, [184, 52, 40, .95], 160],
    ['¡que viva!', 'Nothing You Could Do', 400, 38, 895, 760, .16, [35, 50, 112, .95], 170],
    ['te quiero', 'Caveat', 600, 52, 190, 950, -.12, [184, 52, 40, .95], 190]
  ];

  // ---------------------------------------------------------------- estado de cada lirio en el tiempo
  function apertura(F, t) { return curva(F.abre, t)[0]; }
  function pulso(t) {
    var s = 0;
    for (var i = 0; i < SILABAS.length; i++) { var d = t - SILABAS[i]; if (d >= 0 && d < .6) s += Math.exp(-d / .16); }
    return Math.min(1.2, s);
  }

  // notas: en cada tiempo salen disparadas de dos lirios abiertos al azar (cuatro en el primero del compás)
  var NOTAS = [];
  function prepararNotas() {
    var n0 = Math.ceil(negra(T_TODO + .4)), n1 = Math.floor(negra(T_VELAS + .5));
    for (var n = n0; n <= n1; n++) {
      var ts = B(n), lam = ts < GIRO0 - .3 ? 1 : ts > GIRO1 + .2 ? 2 : 0;
      if (!lam || (lam === 1 && ts > T_CORAZON - .3 && ts < T_CORAZON + .9)) continue;   // ahí las notas hacen el corazón
      var lista = (lam === 1 ? LIRIOS1 : LIRIOS2).filter(function (F2) { return apertura(F2, ts) >= .95; });
      var cuantas = Math.min(lista.length, n % 4 === 0 ? 4 : 2);
      for (var j = 0; j < cuantas; j++) {
        NOTAS.push({ lam: lam, F: lista[Math.floor(rnd(n * 9.7 + j * 3.3) * lista.length)], t0: ts + j * .03, sem: n * 1.7 + j * 5.1 });
      }
    }
  }
  function pintarNotas(lam, t) {
    for (var i = 0; i < NOTAS.length; i++) {
      var n = NOTAS[i], d = t - n.t0;
      if (n.lam !== lam || d < 0 || d > 1.4) continue;
      var a = fase(d, 0, .05) * (1 - fase(d, .8, .6));
      var an = -Math.PI / 2 + (rnd(n.sem) - .5) * 2.6, v = 500 + rnd(n.sem * 1.3) * 450, k = (1 - Math.exp(-d * 5)) / 5;
      var x = n.F.x + Math.cos(an) * v * k + Math.sin(d * 9 + n.sem) * 10;
      var y = n.F.y - n.F.L * .2 + Math.sin(an) * v * k - d * 70;
      var tam = (24 + rnd(n.sem * 2) * 14) * rebote(prog(d, 0, .18));
      if (tam > .5) nota(x, y, tam, Math.floor(rnd(n.sem * 3) * 3), (rnd(n.sem * 4) - .5) * 1.2 + Math.sin(d * 8 + n.sem) * .3, a);
    }
  }
  var T_CORAZON = V3 + 4 * P - .25;
  function pintarCorazon(t) {
    if (t < T_CORAZON || t > V4 + 3 * P) return;
    var abiertos = LIRIOS1.filter(function (f) { return apertura(f, T_CORAZON) > .9; });
    var n = 14, latido = 1 + .14 * Math.exp(-(((t - PULSO0) / NEGRA) % 1) * 5), sube = fase(t, V4 + .2, 1.5), j;
    var ox = 540, oy = 468 - sube * 120, esc = 10 * latido;
    // la línea punteada del corazón se dibuja en cuanto llegan las notas
    var kl = fase(t, T_CORAZON + .55, .6), al = 1 - sube;
    if (kl > 0 && al > 0) {
      g.save(); g.setLineDash([2, 9]); g.lineCap = 'round';
      g.beginPath();
      for (j = 0; j <= 90 * kl; j++) { var c0 = corazonXY(Math.PI + j / 90 * 6.283), px = ox + c0[0] * esc, py = oy + c0[1] * esc; if (j) g.lineTo(px, py); else g.moveTo(px, py); }
      borde(BERMELLON, 3.2, .85 * al);
      g.restore();
    }
    for (j = 0; j < n; j++) {
      var Fo = abiertos[j % abiertos.length], t0 = T_CORAZON + j * .02;
      var k = fase(t, t0, .7), c = corazonXY(Math.PI + j / n * 6.283);
      var hx = ox + c[0] * esc, hy = oy + c[1] * esc;
      var x = mez(Fo.x, hx, k) + Math.sin(k * 3.1 + j) * 40 * (1 - k) * k, y = mez(Fo.y - 20, hy, k);
      nota(x + 6, y + 10, 22, j % 2, Math.sin(j * 1.7 + t * 2) * .15, fase(t, t0, .15) * al);
    }
  }

  // ---------------------------------------------------------------- la abeja en cada momento
  var ABEJA1 = [[T_INI, 1190, 240], [121.5, 1040, 310], [122.3, 880, 380], [134.48, 880, 380], [134.9, 1000, 60]];
  var ABEJA2 = [[GIRO1, -160, 360], [136.9, 880, 1010], [148.55, 880, 1010], [148.8, 890, 700], [149.15, 160, 590], [149.55, -220, 470]];
  function vuelo(cl, t) {
    var p = curva(cl, t), p2 = curva(cl, t + .03), quieto = Math.hypot(p2[0] - p[0], p2[1] - p[1]) < .4;
    return { x: p[0] + Math.sin(t * 2.3) * 3, y: p[1] + Math.sin(t * 4.2) * 7, mira: quieto || p2[0] <= p[0] ? 1 : -1, quieto: quieto };
  }
  function pintarAbeja(lam, t) {
    var v, dirige, f = furia(t), brinco = -18 * golpe(t, 9) * f, ladeo = baile(40, t) * .9 * f;
    if (lam === 1) {
      if (t > GIRO0) return;
      v = vuelo(ABEJA1, t);
      dirige = v.quieto && t > 122.3 ? 1 : 0;
      abeja(v.x, v.y + brinco, 1.1, t, v.mira, dirige, v.quieto ? 0 : 1, ladeo);
    } else {
      if (t < GIRO1 || t > 149.6) return;
      v = vuelo(ABEJA2, t);
      dirige = v.quieto && t < 148.5 ? 1 : 0;
      abeja(v.x, v.y + brinco, 1.2, t, v.mira, dirige, t > 148.55 ? 2 : v.quieto ? 0 : 1, ladeo);
      // en la pasada se ven las rayas del viento detrás de ella
      var k = prog(t, 148.6, .6) * (1 - prog(t, 149.25, .3));
      if (k > 0) {
        g.lineCap = 'round';
        for (var i = 0; i < 3; i++) {
          g.beginPath(); g.moveTo(v.x + 70, v.y - 30 + i * 26); g.quadraticCurveTo(v.x + 150, v.y - 46 + i * 30, v.x + 240 - i * 30, v.y - 20 + i * 34);
          borde(TINTA, 2, .55 * k);
        }
      }
    }
  }

  // ---------------------------------------------------------------- la letra, escrita a mano al pie de la lámina
  var FUENTE = '"IM Fell English"';
  function bandaLetra() {
    var lg = g.createLinearGradient(0, 1400, 0, 1700);
    lg.addColorStop(0, 'rgba(243,233,212,0)'); lg.addColorStop(.25, 'rgba(243,233,212,.94)'); lg.addColorStop(.8, 'rgba(243,233,212,.94)'); lg.addColorStop(1, 'rgba(243,233,212,0)');
    g.globalCompositeOperation = 'source-over'; g.fillStyle = lg; g.fillRect(70, 1400, W - 140, 300);
  }
  function escribir(txt, x, y, k, color, alfa) {
    if (k <= 0) return;
    var w = g.measureText(txt).width;
    g.save();
    g.beginPath(); g.rect(x - 30, y - 160, (w + 60) * k, 260); g.clip();
    g.globalCompositeOperation = 'multiply'; g.fillStyle = rgba(color, alfa); g.fillText(txt, x, y);
    g.restore();
  }
  function pintarLetra(t, lam) {
    var fu = furia(t), brinco = -7 * golpe(t, 12) * fu;
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    for (var i = 0; i < LETRA.length; i++) {
      var l = LETRA[i];
      if (l.lam !== lam) continue;
      var vis = fase(t, l.t - .14, .1) * (1 - fase(t, l.fin - .2, .13));
      if (vis <= 0) continue;
      var base = l.tam || 92, anchos = [], total = 0, esp;
      g.font = 'italic ' + base + 'px ' + FUENTE; esp = g.measureText(' ').width;
      l.txt.forEach(function (w) {
        g.font = 'italic ' + (l.clave[w[0]] ? base * 1.2 : base) + 'px ' + FUENTE;
        var a = g.measureText(w[0]).width; anchos.push(a); total += a;
      });
      total += esp * (l.txt.length - 1);
      var esc = Math.min(1, 900 / total), x = W / 2 - total * esc / 2, y = l.y || 1556;
      for (var j = 0; j < l.txt.length; j++) {
        var w = l.txt[j], clave = !!l.clave[w[0]], ts = l.t + w[1] * NEGRA;
        g.font = 'italic ' + Math.round((clave ? base * 1.2 : base) * esc) + 'px ' + FUENTE;
        var k = prog(t, ts - .05, .1 + w[0].length * .035);
        var pop = t > ts - .05 ? Math.exp(-(t - ts + .05) / .11) * fu : 0, ro = (rnd(i * 13.1 + j * 2.7) - .5) * .09 * fu;
        g.save(); g.translate(x, y + brinco - 18 * pop); g.rotate(ro); g.scale(1 + .22 * pop, 1 + .22 * pop);
        escribir(w[0], 0, 0, k, clave ? BERMELLON : TINTA, vis);
        g.restore();
        x += (anchos[j] + esp) * esc;
      }
    }
    if (lam === 2) {
      // "pide un deseo…" y al final "¡Feliz cumpleaños!"
      var vd = fase(t, T_DESEO, .1) * (1 - fase(t, T_FELIZ - .1, .25));
      if (vd > 0) {
        g.font = '600 62px Caveat'; g.textAlign = 'left';
        var wd = g.measureText('pide un deseo…').width;
        escribir('pide un deseo…', W / 2 - wd / 2, 1636, prog(t, T_DESEO, .5), TINTA, vd);
      }
      if (t > T_FELIZ) {
        g.font = '118px "Pinyon Script"';
        var txt = '¡Feliz cumpleaños!', wf = g.measureText(txt).width, ef = Math.min(1, 920 / wf);
        g.font = Math.round(118 * ef) + 'px "Pinyon Script"';
        wf = g.measureText(txt).width;
        var kf = prog(t, T_FELIZ, .85);
        escribir(txt, W / 2 - wf / 2, 1566, kf, BERMELLON, 1);
        // floritura debajo
        var kr = prog(t, T_FELIZ + .6, .5);
        if (kr > 0) {
          g.beginPath();
          for (var q = 0; q <= 40 * kr; q++) { var s = q / 40, fx = W / 2 - 230 + s * 460, fy = 1612 + Math.sin(s * 6.283 * 1.5) * 8 * Math.sin(Math.PI * s); if (q) g.lineTo(fx, fy); else g.moveTo(fx, fy); }
          g.lineCap = 'round'; borde(BERMELLON, 2.4, .8);
        }
      }
    }
  }
  function pintarFirmas(t) {
    for (var i = 0; i < FIRMAS.length; i++) {
      var f = FIRMAS[i], ts = V7 + PORQUE.sil[i] * NEGRA, k = prog(t, ts - .04, .34);
      if (k <= 0) continue;
      var fu = furia(t), salta = mez(.55, 1, rebote(prog(t, ts - .04, .24))) * (1 + .1 * golpe(t, 10) * fu);
      g.save(); g.translate(f[4], f[5]); g.rotate(f[6] + baile(i + 20, t) * .45 * fu);
      g.font = f[2] + ' ' + f[3] + 'px "' + f[1] + '"';
      var w = g.measureText(f[0]).width, e = Math.min(1, f[8] / w) * salta;
      g.scale(e, e);
      g.textBaseline = 'middle'; g.textAlign = 'left';
      escribir(f[0], -w / 2, 0, k, f[7], 1);
      g.restore();
    }
  }

  // ---------------------------------------------------------------- escenas
  // La cámara salta cada dos tiempos a un encuadre nuevo al azar (acercamiento, corrimiento y ladeo) con un rebote
  // corto, y en cada tiempo da un empujón (más fuerte en el primero del compás). Con el ladeo se acerca lo justo para
  // que nunca se vea fuera del papel. "cl" son los encuadres pensados para cada momento; el azar va encima, sin sacar
  // de cuadro lo que hay en CAJA (de lado a lado: los lirios de las orillas, la abeja y las firmas).
  var CAJA = { 1: [80, 1000], 2: [90, 985] };
  function encuadre(m) {
    var s = m * 7.31 + 3;
    return [1.03 + rnd(s) * .15, (rnd(s + 1) - .5) * 100, (rnd(s + 2) - .5) * 130, (rnd(s + 3) - .5) * .075];
  }
  function camara(cl, t, lam) {
    var c = curva(cl, t), f = furia(t), b = negra(t), n = Math.floor(b), d = (b - n) * NEGRA;
    var m = Math.floor(b / 2), e0 = encuadre(m - 1), e1 = encuadre(m), k = rebote(Math.min(1, (b - m * 2) * NEGRA / .2));
    var e = [mez(e0[0], e1[0], k), mez(e0[1], e1[1], k), mez(e0[2], e1[2], k), mez(e0[3], e1[3], k)];
    var gb = Math.min(1, d / .025) * Math.exp(-d * 9), fuerte = ((n % 4) + 4) % 4 === 0;
    var th = f * (e[3] + (n % 2 ? 1 : -1) * .014 * gb);
    var co = Math.cos(Math.abs(th)), si = Math.sin(Math.abs(th)), caja = CAJA[lam], ancho = W / 2 - 600 * si;
    // el acercamiento al azar no pasa de donde cabe la caja; el empujón del golpe sí puede cortar un instante
    var z = c[0] + f * (e[0] - 1) * lim((1.22 - c[0]) / .22, 0, 1);
    z = Math.max(c[0], Math.min(z, 2 * ancho / (caja[1] - caja[0]))) + f * (fuerte ? .055 : .028) * gb;
    z = Math.max(z, co + H / W * si, W / H * si + co);
    var cx = c[1] + f * (e[1] + (rnd(n * 3.1) - .5) * 26 * gb), cy = c[2] + f * (e[2] + (rnd(n * 5.7) - .5) * 26 * gb);
    var hw = ancho / z, ex = (W / 2 * co + H / 2 * si) / z, ey = (W / 2 * si + H / 2 * co) / z;
    cx = caja[1] - caja[0] <= 2 * hw ? lim(cx, caja[1] - hw, caja[0] + hw) : (caja[0] + caja[1]) / 2;
    cx = lim(cx, ex, W - ex); cy = lim(cy, ey, H - ey);
    g.setTransform(K, 0, 0, K, 0, 0); g.translate(W / 2, H / 2); g.rotate(th); g.scale(z, z); g.translate(-cx, -cy);
  }
  // cuánto han volteado a ver los botones (0 a 1) y si uno se está asomando
  function volteo(t, lam) { return lam === 1 ? fase(t, T_TODO + 2.5 * P, .6) : fase(t, V5 - .4, .5); }
  function asomado(Fx, t, lam) { var d = t - T_TODO - LETRA[0].sil[Fx.id % 9] * NEGRA; return lam === 1 && d > 0 && d < .5; }
  function ejeDe(Fx, t, e, lam) {
    // antes de abrir: botón hacia arriba; en "le cantaba" los botones voltean a ver; al abrir miran de frente
    var atento = volteo(t, lam) * (lam === 1 ? .35 : .2);
    var eje = m3(Fx.b, Fx.a, Math.max(atento, suave(lim(e * 1.25, 0, 1))));
    if (asomado(Fx, t, lam)) {
      // "Todo el mundo": cada botón se asoma una vez, como si contaran quién está
      var d = t - T_TODO - LETRA[0].sil[Fx.id % 9] * NEGRA;
      eje = [eje[0] + Math.sin(d / .5 * Math.PI) * .18, eje[1], eje[2]];
    }
    return eje;
  }
  // Para que corra fluido en el teléfono lo que no cambia se pinta una sola vez: los tallos, las hojas, el moño y el
  // pastel van en una capa guardada por lámina, y cada lirio ya abierto se guarda como imagen. El lirio abierto baila
  // girando desde su base (así no se despega del tallo), se infla en cada golpe y "canta" en cada sílaba.
  var RES = 1.35;   // las capas guardadas van un poco más grandes para que aguanten el acercamiento de la cámara
  var CAPAS = {}, SPRITES = {};
  function guardado(w, h, s, pintar) {
    var c = nuevoLienzo(Math.ceil(w * s), Math.ceil(h * s)), antes = g;
    g = c.getContext('2d');
    var r = pintar(s);
    g = antes;
    return { c: c, r: r };
  }
  function capaFija(lam) {
    if (!CAPAS[lam]) CAPAS[lam] = guardado(W, H, K * RES, function (s) { g.setTransform(s, 0, 0, s, 0, 0); if (lam === 1) fijo1(); else fijo2(); }).c;
    return CAPAS[lam];
  }
  function sprite(Fx, lam) {
    var clave = lam + '-' + Fx.id;
    if (!SPRITES[clave]) {
      var r = Fx.L * 1.16;
      SPRITES[clave] = guardado(2 * r, 2 * r, K * RES, function (s) {
        g.setTransform(s, 0, 0, s, (r - Fx.x) * s, (r - Fx.y) * s);
        var pt = lirio(Fx, Fx.x, Fx.y, 1, Fx.a, 0);
        return { r: r, punta: [pt[0] - Fx.x, pt[1] - Fx.y] };
      });
    }
    return SPRITES[clave];
  }
  // el botón cerrado, mirando hacia arriba (volteado = 0) o ya volteado a ver (1): mientras está quieto no cambia
  function boton(Fx, lam, volteado) {
    var clave = lam + '-b' + volteado + '-' + Fx.id;
    if (!SPRITES[clave]) {
      var r = Fx.L * .9;
      SPRITES[clave] = guardado(2 * r, 2 * r, K * RES, function (s) {
        g.setTransform(s, 0, 0, s, (r - Fx.x) * s, (r - Fx.y) * s);
        lirio(Fx, Fx.x, Fx.y, 0, volteado ? m3(Fx.b, Fx.a, lam === 1 ? .35 : .2) : Fx.b, 0);
        return { r: r };
      });
    }
    return SPRITES[clave];
  }
  function pintarLirios(lista, orden, t, lam, puntas) {
    var c = pulso(t), rv = lam === 2 ? fase(t, V7 + 4 * P, .35) * (1 - fase(t, V7 + 6.5 * P, .6)) : 0;
    var f = furia(t), gb = golpe(t, 10) * f * (enCompas(t) ? 1.6 : 1);
    for (var i = 0; i < orden.length; i++) {
      var Fx = lista[orden[i]], e = apertura(Fx, t);
      var vo = volteo(t, lam);
      if (e <= 0 && (vo === 0 || vo === 1) && !asomado(Fx, t, lam)) {
        var bt = boton(Fx, lam, vo), rb = bt.r.r;
        g.save(); g.translate(Fx.x, Fx.y); g.rotate(f * baile(Fx.id, t));
        g.globalCompositeOperation = 'source-over'; g.drawImage(bt.c, -rb, -rb, 2 * rb, 2 * rb);
        g.restore();
        if (puntas) puntas[Fx.id] = null;
        continue;
      }
      if (e < 1) {
        var ej = ejeDe(Fx, t, e, lam);
        var p = lirio(Fx, Fx.x, Fx.y, e, [ej[0] + f * baile(Fx.id, t) * 1.3, ej[1], ej[2]], 0);
        if (puntas) puntas[Fx.id] = p;
        continue;
      }
      var sp = sprite(Fx, lam), r = sp.r.r;
      // baila al golpe; en "queremos" (lámina II) se inclinan hacia el centro como un coro que hace reverencia
      var giro = f * baile(Fx.id, t) * (1 - rv) - Math.sign(Fx.x - 540) * .2 * rv;
      var esc = 1 + .035 * c + .065 * gb;
      g.save(); g.translate(Fx.x, Fx.y); g.rotate(giro); g.scale(esc, esc);
      g.globalCompositeOperation = 'source-over'; g.drawImage(sp.c, -r, -r, 2 * r, 2 * r);
      g.restore();
      if (puntas) {
        var px = sp.r.punta[0] * esc, py = sp.r.punta[1] * esc, co = Math.cos(giro), si = Math.sin(giro);
        puntas[Fx.id] = [Fx.x + px * co - py * si, Fx.y + px * si + py * co];
      }
    }
  }
  // rayitas de tinta que saltan alrededor de algunos lirios en cada golpe (en el primero del compás, también el grande)
  function chispas(lista, t) {
    var f = furia(t), b = negra(t), n = Math.floor(b), d = (b - n) * NEGRA;
    if (f <= 0 || d > .24) return;
    var k = d / .24, abiertos = lista.filter(function (F2) { return apertura(F2, t) >= 1; });
    if (!abiertos.length) return;
    var cuales = [abiertos[Math.floor(rnd(n * 2.9) * abiertos.length)], abiertos[Math.floor(rnd(n * 4.3 + 1) * abiertos.length)]];
    if (((n % 4) + 4) % 4 === 0) cuales.push(lista[0]);
    g.lineCap = 'round'; g.beginPath();
    cuales.forEach(function (F2, j) {
      if (apertura(F2, t) < 1) return;
      var r0 = F2.L * (.92 + .3 * k), r1 = r0 + 34 * (1 - .7 * k), giro = rnd(n * 1.7 + j) * 6.283;
      for (var i = 0; i < 6; i++) {
        var an = giro + i * 6.283 / 6 + (rnd(n + i * 3 + j) - .5) * .3;
        g.moveTo(F2.x + Math.cos(an) * r0, F2.y + Math.sin(an) * r0); g.lineTo(F2.x + Math.cos(an) * r1, F2.y + Math.sin(an) * r1);
      }
    });
    borde(TINTA, 4.6, .8 * (1 - k * k) * f);
  }
  function fijo1() {
    var i, Fx, hojasDelTallo = [];
    // tallos: de cada flor al nudo del moño, y del nudo para abajo (cortados)
    for (i = 0; i < LIRIOS1.length; i++) {
      var x0 = NUDO[0] + (i - 6) * 6, xb = NUDO[0] + (i - 6) * 9;
      tallo(xb, 1410, (x0 + xb) / 2, 1355, x0, NUDO[1], 7);
    }
    for (i = 0; i < LIRIOS1.length; i++) {
      Fx = LIRIOS1[ORDEN1[i]];
      var xn = NUDO[0] + (Fx.id - 6) * 6;
      var cx = Fx.x + (xn - Fx.x) * .15, cy = Fx.y + (NUDO[1] - Fx.y) * .62;
      tallo(xn, NUDO[1], cx, cy, Fx.x, Fx.y + 2, Fx.L > 150 ? 8 : 6.5);
      hojasDelTallo.push([xn, NUDO[1], cx, cy, Fx.x, Fx.y + 2, Fx.id]);
    }
    HOJAS1.forEach(function (h) { hoja(h[0], h[1], h[2], h[3], h[4], h[5]); });
    // hojitas angostas a lo largo de cada tallo (los lirios tienen muchas)
    hojasDelTallo.forEach(function (q) {
      [.42, .62, .8].forEach(function (s, j) {
        if (q[6] > 10 && j === 2) return;
        var x = (1 - s) * (1 - s) * q[0] + 2 * (1 - s) * s * q[2] + s * s * q[4], y = (1 - s) * (1 - s) * q[1] + 2 * (1 - s) * s * q[3] + s * s * q[5];
        var tx = 2 * (1 - s) * (q[2] - q[0]) + 2 * s * (q[4] - q[2]), ty = 2 * (1 - s) * (q[3] - q[1]) + 2 * s * (q[5] - q[3]);
        var lado = (j + q[6]) % 2 ? 1 : -1, an = Math.atan2(ty, tx) + lado * .55;
        hoja(x, y, an, 58 - j * 8, 12, lado * .25);
      });
    });
    mono(NUDO[0], NUDO[1]);
  }
  function fijo2() {
    tarta();
    for (var i = 0; i < ORDEN2.length; i++) {
      var Fx = LIRIOS2[ORDEN2[i]], bx = 540 + (Fx.x - 540) * .42;
      tallo(bx, 900, bx + (Fx.x - bx) * .2, (900 + Fx.y) / 2, Fx.x, Fx.y + 2, 6.5);
    }
    [[452, 902, -2.6, 70, 15, .3], [628, 900, -.55, 70, 15, -.3], [380, 896, -2.95, 62, 14, .25], [700, 894, -.2, 62, 14, -.25]].forEach(function (h) { hoja(h[0], h[1], h[2], h[3], h[4], h[5]); });
  }
  function escena1(t) {
    g.globalCompositeOperation = 'source-over';
    g.drawImage(capaFija(1), 0, 0, W, H);
    pintarLirios(LIRIOS1, ORDEN1, t, 1, null);
    chispas(LIRIOS1, t);
    pintarNotas(1, t);
    pintarCorazon(t);
    pintarAbeja(1, t);
  }
  var PUNTAS = {};
  function escena2(t) {
    var i, Fx;
    g.globalCompositeOperation = 'source-over';
    g.drawImage(capaFija(2), 0, 0, W, H);
    pintarLirios(LIRIOS2, ORDEN2, t, 2, PUNTAS);
    // velitas: se prenden en "¡Las velitas!" y se apagan cuando pasa la abeja
    for (i = 0; i < PRENDE.length; i++) {
      Fx = LIRIOS2[PRENDE[i]];
      var pt = PUNTAS[Fx.id];
      if (!pt) continue;
      var tOn = T_VELAS + i * .09, tOff = 148.8 + Math.max(0, (890 - Fx.x)) / 2100;
      var vive = rebote(prog(t, tOn, .3)) * (1 - fase(t, tOff, .12));
      var viento = -Math.max(0, 1 - Math.abs(t - tOff) / .25) * .9;
      if (t > tOn) {
        g.beginPath(); g.moveTo(pt[0], pt[1]); g.lineTo(pt[0], pt[1] - 7); g.lineCap = 'round'; borde(TINTA, 2.4, .9);
      }
      llama(pt[0], pt[1] - 6, 15, t, Fx.id * 2.7, viento, vive);
      humo(pt[0], pt[1] - 8, tOff + .05, t, Fx.id * 1.9);
    }
    chispas(LIRIOS2, t);
    pintarNotas(2, t);
    pintarFirmas(t);
    pintarAbeja(2, t);
  }
  // una lámina completa: papel, escena (con su cámara), letra y pie (fijos en la pantalla) y la textura encima.
  // Sin título arriba, el dibujo sube SUBE px en el papel para quedar centrado.
  var SUBE = 110;
  function pie() {
    var tin = 'rgba(59,43,29,.88)';
    g.globalCompositeOperation = 'multiply'; g.fillStyle = tin;
    filete(g, W / 2, 1680, 190, tin);
    g.font = '28px "IM Fell English SC"'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText('con cariño', W / 2, H - 96);
    g.globalCompositeOperation = 'source-over';
  }
  function pintarLamina(lam, t, ctx) {
    g = ctx;
    g.setTransform(K, 0, 0, K, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = PAPEL_S; g.fillRect(0, 0, W, H);
    var cl = lam === 1 ? CAM1 : CAM2;
    camara(cl, t, lam);
    g.translate(0, -SUBE);
    if (lam === 1) escena1(t); else escena2(t);
    g.setTransform(K, 0, 0, K, 0, 0);
    bandaLetra();
    pintarLetra(t, lam);
    pie();
    camara(cl, t, lam);
    g.globalCompositeOperation = 'multiply';
    g.drawImage(sobre, 0, 0);
    g.setTransform(K, 0, 0, K, 0, 0);
    g.globalCompositeOperation = 'source-over';
  }

  // ---------------------------------------------------------------- "Otra vez": la abeja voltea la hoja
  var hojaVieja = null;
  function cortar(pol, M, d, signo) {
    var out = [], n = pol.length;
    function lado(p) { return ((p[0] - M[0]) * d[0] + (p[1] - M[1]) * d[1]) * signo; }
    for (var i = 0; i < n; i++) {
      var a = pol[i], b = pol[(i + 1) % n], la = lado(a), lb = lado(b);
      if (la >= 0) out.push(a);
      if ((la >= 0) !== (lb >= 0)) { var k = la / (la - lb); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    }
    return out;
  }
  function esquina(k) { return [W - 2240 * k, 600 * Math.sin(Math.PI * k) + 40 * k]; }
  function pintarGiro(t) {
    var k = suave(prog(t, GIRO0, GIRO1 - GIRO0));
    pintarLamina(2, t, g0);
    if (!hojaVieja) hojaVieja = nuevoLienzo(lienzo.width, lienzo.height);
    pintarLamina(1, t, hojaVieja.getContext('2d'));
    g = g0; g.setTransform(K, 0, 0, K, 0, 0); g.globalCompositeOperation = 'source-over';
    var C = [W, 0], Cp = esquina(k), dx = Cp[0] - C[0], dy = Cp[1] - C[1], dl = Math.hypot(dx, dy);
    if (dl < 1) { g.drawImage(hojaVieja, 0, 0, W, H); return; }
    var d = [dx / dl, dy / dl], M = [(C[0] + Cp[0]) / 2, (C[1] + Cp[1]) / 2], hoja = [[0, 0], [W, 0], [W, H], [0, H]];
    var queda = cortar(hoja, M, d, 1), alza = cortar(hoja, M, d, -1);
    // sombra del doblez sobre la lámina nueva
    if (alza.length > 2) {
      g.save(); poli(alza); g.clip();
      var sg = g.createLinearGradient(M[0], M[1], M[0] - d[0] * 90, M[1] - d[1] * 90);
      sg.addColorStop(0, 'rgba(40,26,12,.3)'); sg.addColorStop(1, 'rgba(40,26,12,0)');
      g.fillStyle = sg; g.fillRect(0, 0, W, H);
      g.restore();
    }
    if (queda.length > 2) { g.save(); poli(queda); g.clip(); g.drawImage(hojaVieja, 0, 0, W, H); g.restore(); }
    if (alza.length > 2) {
      var sol = alza.map(function (p) { var s = (p[0] - M[0]) * d[0] + (p[1] - M[1]) * d[1]; return [p[0] - 2 * s * d[0], p[1] - 2 * s * d[1]]; });
      g.save(); g.translate(10, 14); poli(sol); g.fillStyle = 'rgba(40,26,12,.16)'; g.fill(); g.restore();
      g.save(); poli(sol); g.clip();
      g.fillStyle = '#ecdfc4'; g.fillRect(0, 0, W, H);
      // se trasluce la pintura del otro lado
      var R00 = 1 - 2 * d[0] * d[0], R01 = -2 * d[0] * d[1], R11 = 1 - 2 * d[1] * d[1], md = 2 * (M[0] * d[0] + M[1] * d[1]);
      g.globalAlpha = .12; g.setTransform(K * R00, K * R01, K * R01, K * R11, K * md * d[0], K * md * d[1]); g.drawImage(hojaVieja, 0, 0, W, H);
      g.setTransform(K, 0, 0, K, 0, 0); g.globalAlpha = 1;
      var fg = g.createLinearGradient(M[0], M[1], M[0] + d[0] * 380, M[1] + d[1] * 380);
      fg.addColorStop(0, 'rgba(90,64,30,.28)'); fg.addColorStop(.35, 'rgba(90,64,30,0)'); fg.addColorStop(1, 'rgba(90,64,30,.1)');
      g.globalCompositeOperation = 'multiply'; g.fillStyle = fg; g.fillRect(0, 0, W, H);
      g.restore();
      g.globalCompositeOperation = 'source-over';
      poli(sol); g.strokeStyle = 'rgba(59,43,29,.4)'; g.lineWidth = 1.4; g.stroke();
    }
    // la abeja jala la esquina
    abeja(Cp[0] - 14, Cp[1] + 36, 1.2, t, 1, 0, 1.5);
  }

  function pintarCuadro(t) {
    if (t < GIRO0) pintarLamina(1, t, g0);
    else if (t >= GIRO1) pintarLamina(2, t, g0);
    else pintarGiro(t);
    g = g0;
  }

  // ---------------------------------------------------------------- reproducir y pausar
  var portada = document.getElementById('portada'), btnVer = document.getElementById('cp-ver');
  var aviso = document.getElementById('cp-aviso'), icoPausa = document.getElementById('cp-pausa');
  var q = new URLSearchParams(location.search), T_ARRANQUE = q.has('t') ? +q.get('t') : T_INI;
  var estado = 'cargando';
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
    audio.volume = lim((t - T_ARRANQUE) / SUBIDA, 0, 1) * (1 - prog(t, T_FIN - BAJADA, BAJADA));
    pintarCuadro(t);
    requestAnimationFrame(bucle);
  }
  function arrancar() {
    portada.hidden = true; icoPausa.hidden = true; aviso.textContent = '';
    audio.currentTime = T_ARRANQUE;
    estado = 'tocando';
    audio.play().then(function () { requestAnimationFrame(bucle); }, function (err) {
      estado = 'portada'; portada.hidden = false; aviso.textContent = 'No se pudo reproducir el audio: ' + err.message;
    });
  }
  function ver() {
    if (estado === 'cargando') return;
    if (document.documentElement.requestFullscreen && matchMedia('(pointer: coarse)').matches) document.documentElement.requestFullscreen().catch(function () {});
    arrancar();
  }
  function terminar() {
    estado = 'portada';
    audio.pause();
    pintarCuadro(T_FIN - .01);
    btnVer.textContent = '↺ Ver otra vez';
    portada.hidden = false;
  }
  function pausar() {
    if (estado === 'tocando') { audio.pause(); estado = 'pausa'; icoPausa.hidden = false; }
    else if (estado === 'pausa') { estado = 'tocando'; icoPausa.hidden = true; audio.play().then(function () { requestAnimationFrame(bucle); }); }
  }
  btnVer.addEventListener('click', ver);
  lienzo.addEventListener('click', pausar);
  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space') { e.preventDefault(); if (estado === 'portada') ver(); else pausar(); }
    else if ((e.code === 'ArrowRight' || e.code === 'ArrowLeft') && estado !== 'portada') audio.currentTime += e.code === 'ArrowRight' ? 5 : -5;
  });
  // para revisar cuadros sueltos sin audio (desde la consola): __cuadro(147.5)
  window.__cuadro = window.seek = function (t) { portada.hidden = true; pintarCuadro(t); };
  // herramientas/video-navidad.mjs lee de aquí qué pedazo de la canción va en el mp4
  window.__tramo = { ini: T_INI, fin: T_FIN, audio: audio.getAttribute('src'), subida: SUBIDA, bajada: BAJADA };

  // ---------------------------------------------------------------- carga: fuentes, papel y audio
  var FUENTES = ['italic 92px "IM Fell English"', '28px "IM Fell English SC"', '118px "Pinyon Script"',
    '600 54px Caveat', '34px "Homemade Apple"', '56px "Reenie Beanie"', '42px "La Belle Aurore"', '38px "Nothing You Could Do"'];
  var cargaFuentes = document.fonts && document.fonts.load
    ? Promise.all(FUENTES.map(function (f) { return document.fonts.load(f, '¡Feliz cumpleaños! ♡ áéíóú'); })).catch(function () {})
    : Promise.resolve();
  var cargaAudio = location.protocol === 'file:' ? Promise.resolve() : fetch(audio.getAttribute('src'))
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
    .then(function (b) { audio.src = URL.createObjectURL(b); }, function () {});
  Promise.all([cargaFuentes, cargaAudio]).then(function () {
    GRANULOS = hacerGranulos();
    var textura = hacerTextura();
    sobre = hacerSobre(textura);
    prepararNotas();
    // se arman de una vez las capas fijas y los lirios abiertos (si no, la primera pasada da tirones)
    capaFija(1); capaFija(2);
    LIRIOS1.forEach(function (f) { sprite(f, 1); boton(f, 1, 0); boton(f, 1, 1); });
    LIRIOS2.forEach(function (f) { sprite(f, 2); boton(f, 2, 1); });
    // y se pinta una vez cada momento con todo abierto, para que la tarjeta de video ya tenga todo a la mano
    [133.6, 135.1, 146.2, 148.2].forEach(pintarCuadro);
    estado = 'portada';
    pintarCuadro(V1 + 6.2 * NEGRA);
    btnVer.textContent = '▶ Ver el video'; btnVer.disabled = false;
    window.__listo = true;
  }).catch(function (err) {
    btnVer.textContent = 'Error al cargar'; aviso.textContent = err.message;
  });
})();
