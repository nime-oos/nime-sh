// Copia en PIXEL ART del video de "Last Christmas" (Wham!): los mismos 40 s del doble coro y la misma historia del libro
// pop-up (js/navidad.js), pero contada como un cuento de pixeles donde el protagonista es el corazón, que va de mano en mano:
//  · Portada: en el cielo de una colina nevada cae una letra de LAST con cada golpe del redoble y en el quinto, CHRISTMAS.
//  · Primer coro (frío): el muñeco de nieve le da su corazón a la muñeca de nieve (primer plano de los dos). Al día
//    siguiente (el cielo pasa de noche a día y el letrero de 24 a 25 DIC) ella se lo regala al reno, que se lo pone de
//    nariz, y al muñeco le queda un hueco en el pecho (primer plano con una lágrima). "Este año" llega 2026, la luna llora,
//    él se empieza a derretir y abre un paraguas; en "lágrimas" las gotas rebotan en cámara lenta y se vuelven nieve. Con esa
//    nieve arma un corazón nuevo, lo mete en una caja y el reno se lo lleva en trineo cruzando la luna "a alguien especial".
//  · Redoble: la caja cae del cielo (aurora, nubes, montañas, bosque), un tramo por golpe, y entra por una chimenea.
//  · Segundo coro (cálido): sale por la chimenea de la cabaña de él y ella; él le da el corazón (primer plano de ella con el
//    corazón reflejado en los lentes); al amanecer ella le regala el suyo; en el teleférico ella dibuja un corazón en el
//    vidrio empañado; en la plaza los dos corazones suben y se vuelven la estrella del árbol, y una chispa baja a llenar el
//    hueco del muñeco de nieve. "¡Feliz diciembre!" y se cierra un iris en forma de corazón.
// La letra en español va en un cuadro de diálogo de pixeles (borde de bastón de caramelo) y se escribe palabra por palabra
// cuando se canta; la palabra clave salta encima en letras grandes. La fuente de pixeles está dibujada aquí mismo.
// Todo se pinta en un búfer de 216x384 con colores por índice (paleta fija + 13 colores que cambian con la hora del día),
// tramado ordenado y luces que suben un tono, y se amplía x5 sin suavizado (1080x1920). Cada cuadro depende solo del tiempo.
// Lo usan navidad-pixel.html (video vertical y mp4) y el menú de index.html (js/escena-navidad.js), que pide un búfer más
// ancho o más alto para llenar la pantalla: el cuento queda al centro y el fondo se extiende a los lados.
(function () {
  'use strict';
  if (!window.LETRA_NAVIDAD_LRC) return;
  var PI2 = Math.PI * 2;
  var F0 = 0.396, NEGRA = 0.56127;
  function C(compas, tiempo) { return F0 + (compas * 4 + (tiempo === undefined ? 1 : tiempo) - 1) * NEGRA; }
  var T_INI = C(7), T_FIN = T_INI + 40;
  var FW = 216, FH = 384;

  // ---------------------------------------------------------------- utilidades
  function lim(x, a, b) { return x < a ? a : x > b ? b : x; }
  function prog(t, a, d) { return d <= 0 ? (t >= a ? 1 : 0) : lim((t - a) / d, 0, 1); }
  function eOut(k) { return 1 - Math.pow(1 - k, 3); }
  function eIn(k) { return k * k * k; }
  function eInOut(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function eBack(k) { var c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }
  function suave(k) { k = lim(k, 0, 1); return k * k * (3 - 2 * k); }
  function mezcla(a, b, k) { return a + (b - a) * k; }
  function azar(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function mod(a, n) { return ((a % n) + n) % n; }
  function rd(x) { return Math.floor(x + .5); }
  function nNegra(t) { return (t - F0) / NEGRA; }
  function golpe(t) { var n = nNegra(t); return Math.exp(-(n - Math.floor(n)) * 5); }
  function impulso(t, t0, k) { return t < t0 ? 0 : Math.exp(-(t - t0) * k); }
  function brinco(t, t0, d, alto) { var u = prog(t, t0, d); return u > 0 && u < 1 ? Math.sin(u * Math.PI) * alto : 0; }
  function parpadea(t, s) { return ((t + s * 1.7) % 3.1) < .11; }
  function bez(p, u) { // curva de Bézier cúbica (p = [x0,y0, x1,y1, x2,y2, x3,y3])
    var a = (1 - u) * (1 - u) * (1 - u), b = 3 * (1 - u) * (1 - u) * u, c = 3 * (1 - u) * u * u, d = u * u * u;
    return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]];
  }

  // ---------------------------------------------------------------- la letra (en español, con tiempo por palabra)
  function parsear(lrc) {
    var lineas = [];
    lrc.split('\n').forEach(function (r) {
      var m = r.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/);
      if (!m) return;
      var t = +m[1] * 60 + +m[2], txt = m[3].trim(), filas = [[]];
      txt.split(/\s+/).filter(Boolean).forEach(function (tok) {
        if (tok === '/') { filas.push([]); return; }
        var mm = tok.match(/^<(\d+):(\d+(?:\.\d+)?)>(.*)$/);
        var w = mm ? { t: +mm[1] * 60 + +mm[2], texto: mm[3] } : { t: t, texto: tok };
        w.limpia = w.texto.toLowerCase().replace(/[^a-záéíóúüñ]/g, '');
        filas[filas.length - 1].push(w);
      });
      lineas.push({ t: t, filas: filas, vacia: !txt });
    });
    lineas.forEach(function (l, i) {
      l.fin = lineas[i + 1] ? lineas[i + 1].t : l.t + 5;
      l.palabras = [].concat.apply([], l.filas);
    });
    return lineas.filter(function (l) { return !l.vacia; });
  }
  var L = parsear(window.LETRA_NAVIDAD_LRC);
  if (L.length < 8) return;
  function tw(i, txt) { return L[i].palabras.filter(function (w) { return w.limpia === txt; })[0].t; }
  var T = {
    navidad1: tw(0, 'navidad'), te1: tw(0, 'te'), di1: tw(0, 'di'), corazon1: tw(0, 'corazón'),
    siguiente1: tw(1, 'siguiente'), lo1: tw(1, 'lo'), regalaste1: tw(1, 'regalaste'),
    anio1: tw(2, 'año'), para1: tw(2, 'para'), salvarme1: tw(2, 'salvarme'), lagrimas1: tw(2, 'lágrimas'),
    dare1: tw(3, 'daré'), a1: tw(3, 'a'), alguien1: tw(3, 'alguien'), especial1: tw(3, 'especial'),
    navidad2: tw(4, 'navidad'), pasada2: tw(4, 'pasada'), te2: tw(4, 'te'), di2: tw(4, 'di'), corazon2: tw(4, 'corazón'),
    siguiente2: tw(5, 'siguiente'), lo2: tw(5, 'lo'), regalaste2: tw(5, 'regalaste'),
    anio2: tw(6, 'año'), para2: tw(6, 'para'), lagrimas2: tw(6, 'lágrimas'),
    alguien2: tw(7, 'alguien'), especial2: tw(7, 'especial')
  };
  // el redoble que entra a cada coro: cinco golpes (compases 7 y 15)
  var GOLPES1 = [1.5, 2.25, 3, 3.75, 4.5].map(function (b) { return C(7, b); });
  var GOLPES2 = [1.5, 2.25, 3, 3.75, 4.5].map(function (b) { return C(15, b); });

  // cámara lenta: el tiempo "visual" de la nieve y las gotas se frena en las dos "lágrimas"
  var LENTOS = [
    { a: T.lagrimas1 - .1, b: T.lagrimas1 + .53, v: .2, ri: .25, ro: .45 },
    { a: T.lagrimas2 - .08, b: T.lagrimas2 + .61, v: .2, ri: .25, ro: .35 }
  ];
  function velocidad(t) {
    var v = 1;
    LENTOS.forEach(function (l) {
      var e = t < l.a ? suave((t - l.a + l.ri) / l.ri) : t <= l.b ? 1 : 1 - suave((t - l.b) / l.ro);
      v = Math.min(v, 1 - (1 - l.v) * e);
    });
    return v;
  }
  var TAU0 = T_INI - 3, DT = .002, TABLA_TAU = [];
  (function () { var acc = TAU0; for (var t = TAU0; t <= T_FIN + 3; t += DT) { TABLA_TAU.push(acc); acc += velocidad(t + DT / 2) * DT; } })();
  function tau(t) {
    var x = (t - TAU0) / DT, i = Math.floor(x), n = TABLA_TAU.length;
    if (i < 0) return t;
    if (i >= n - 1) return TABLA_TAU[n - 1] + (t - TAU0 - (n - 1) * DT);
    return TABLA_TAU[i] + (TABLA_TAU[i + 1] - TABLA_TAU[i]) * (x - i);
  }

  // ---------------------------------------------------------------- paleta (colores por índice)
  function hexRGB(h) { var v = parseInt(h, 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
  var COLORES = [
    ['n0', '070914'], ['n1', '0e1333'], ['n2', '18214f'], ['n3', '253373'], ['n4', '35509b'], ['n5', '4c74bf'], ['n6', '78a2dc'], ['n7', 'a9c8ee'], ['n8', 'd8e8fb'], ['bl', 'ffffff'],
    ['p1', '2a1640'], ['p2', '4a2560'], ['p3', '7a3a7e'], ['p4', 'b25a8e'], ['p5', 'e58aa0'], ['p6', 'ffc0b0'],
    ['r0', '2a0a10'], ['r1', '5c1420'], ['r2', '9c1c2a'], ['r3', 'd62f34'], ['r4', 'f2603a'], ['r5', 'ff9a3c'], ['o6', 'ffc85a'], ['o7', 'ffe89a'], ['o8', 'fff8d8'],
    ['k1', 'a8306a'], ['k2', 'e0568a'], ['k3', 'ff8fb4'], ['k4', 'ffc4d8'],
    ['g0', '0a1f1a'], ['g1', '12352a'], ['g2', '1d5236'], ['g3', '2e7a40'], ['g4', '55a84a'], ['g5', '9fd46a'],
    ['b0', '1e100c'], ['b1', '3a2016'], ['b2', '5e3620'], ['b3', '8a5430'], ['b4', 'b87c46'], ['b5', 'dcaa6c'],
    ['s1', '8a4a34'], ['s2', 'c27a56'], ['s3', 'e8a87e'], ['s4', 'ffd2b0'],
    ['y0', '16161e'], ['y1', '2e2e3a'], ['y2', '505266'], ['y3', '8a8ca0'], ['y4', 'c4c6d4']
  ];
  // los que cambian con la hora: cielo (c0 arriba … c5 horizonte), nieve (e0 sombra … e3 luz) y montañas (m0 lejos, m1 cerca, m2 nieve)
  var VARIABLES = ['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'e0', 'e1', 'e2', 'e3', 'm0', 'm1', 'm2'];
  var P = {}, RGB = [[0, 0, 0]];
  COLORES.forEach(function (c, i) { P[c[0]] = i + 1; RGB[i + 1] = hexRGB(c[1]); });
  var NFIJOS = COLORES.length + 1;
  VARIABLES.forEach(function (n, i) { P[n] = NFIJOS + i; RGB[NFIJOS + i] = [0, 0, 0]; });
  var NCOL = NFIJOS + VARIABLES.length;
  var PAL = {
    noche:    { c: ['0a0c28', '121a44', '1c2964', '2a3c84', '41549e', '6466ae'], e: ['34508c', '5f80c0', '9ab6e4', 'd2e2f8'], m: ['24346e', '1a2554', '8fb0e0'] },
    amanecer: { c: ['26286a', '4e3a8a', '9a4e8e', 'dc6e8a', 'f6a07a', 'ffd28c'], e: ['7a74aa', 'a79ac8', 'd8c4e0', 'fde8ee'], m: ['5a4a8a', '463a74', 'f0c8d8'] },
    dia:      { c: ['3a7cd6', '5294e2', '70abea', '96c3f0', 'bad8f4', 'dcecfa'], e: ['8eaed6', 'b6cfeb', 'dde9f8', 'ffffff'], m: ['6f8fc4', '557ab4', 'f4f8fe'] },
    nublado:  { c: ['55678c', '66789a', '7a8ba9', '8e9eb8', 'a3b2c8', 'b9c5d7'], e: ['7f90b0', 'a3b2cc', 'c9d3e3', 'eef2f8'], m: ['67789a', '58688a', 'd6dde9'] },
    lluvia:   { c: ['070918', '0d1129', '141b3a', '1d274b', '28345c', '36436c'], e: ['2c3e6a', '485e90', '7690bc', 'aabcda'], m: ['1a2448', '121a38', '6a7ca6'] },
    calma:    { c: ['0a0c28', '111940', '1a275c', '28397a', '3c4e94', '5a62a6'], e: ['34508c', '5f80c0', '9ab6e4', 'd2e2f8'], m: ['22326a', '18224e', '8fb0e0'] },
    ocaso:    { c: ['1c1646', '362266', '62307e', 'a2468a', 'e26e8a', 'ffa486'], e: ['6a5a9a', '9a86c0', 'cbb6e0', 'f4e4f4'], m: ['3e2c6a', '2e2056', 'd8b8e4'] },
    plaza:    { c: ['08091f', '0f1638', '182452', '22346c', '30447e', '42528a'], e: ['34508c', '5f80c0', '9ab6e4', 'd2e2f8'], m: ['1e2c60', '16204a', '8fb0e0'] }
  };
  Object.keys(PAL).forEach(function (k) { ['c', 'e', 'm'].forEach(function (g) { PAL[k][g] = PAL[k][g].map(hexRGB); }); });
  function mezclaRGB(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  // mapas de luz: a qué color de la paleta pasa cada color si le da luz, sombra, luz cálida, luz roja o si es su contorno
  var CLARO = new Uint8Array(NCOL), OSCURO = new Uint8Array(NCOL), CALIDO = new Uint8Array(NCOL), ROJIZO = new Uint8Array(NCOL), BORDE = new Uint8Array(NCOL), NIEBLA = new Uint8Array(NCOL);
  function cercano(r, g, b) {
    var mejor = 1, dm = 1e12;
    for (var i = 1; i < NFIJOS; i++) {
      var c = RGB[i], dr = c[0] - r, dg = c[1] - g, db = c[2] - b, d = dr * dr * 3 + dg * dg * 4 + db * db * 2;
      if (d < dm) { dm = d; mejor = i; }
    }
    return mejor;
  }
  function recalcularMapas() {
    for (var i = 1; i < NCOL; i++) {
      var c = RGB[i];
      OSCURO[i] = cercano(c[0] * .58, c[1] * .6, c[2] * .7 + 10);
      CLARO[i] = cercano(c[0] + (255 - c[0]) * .34 + 8, c[1] + (255 - c[1]) * .34 + 4, c[2] + (255 - c[2]) * .34);
      CALIDO[i] = cercano(mezcla(c[0], 255, .5), mezcla(c[1], 175, .42), mezcla(c[2], 90, .42));
      ROJIZO[i] = cercano(mezcla(c[0], 255, .5), mezcla(c[1], 70, .4), mezcla(c[2], 95, .4));
      BORDE[i] = cercano(c[0] * .28, c[1] * .28, c[2] * .36 + 8);
      NIEBLA[i] = cercano(mezcla(c[0], 230, .55), mezcla(c[1], 236, .55), mezcla(c[2], 248, .55));
    }
  }
  function ponerPaleta(a, b, k) {
    k = b ? lim(k, 0, 1) : 0; b = b || a;
    for (var i = 0; i < 6; i++) RGB[P['c' + i]] = mezclaRGB(a.c[i], b.c[i], k);
    for (i = 0; i < 4; i++) RGB[P['e' + i]] = mezclaRGB(a.e[i], b.e[i], k);
    for (i = 0; i < 3; i++) RGB[P['m' + i]] = mezclaRGB(a.m[i], b.m[i], k);
    recalcularMapas();
  }
  var LUT = new Uint32Array(NCOL), FUNDIDO = 1;
  function armarLUT() {
    for (var i = 0; i < NCOL; i++) {
      var c = RGB[i];
      LUT[i] = ((255 << 24) | ((c[2] * FUNDIDO) << 16) | ((c[1] * FUNDIDO) << 8) | (c[0] * FUNDIDO)) >>> 0;
    }
  }
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return (v + .5) / 16; });
  function bay(x, y) { return BAYER[(y & 3) * 4 + (x & 3)]; }

  // ---------------------------------------------------------------- búfer y primitivas de pixel (coordenadas del cuento)
  function Buf(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h); }
  var B = null, TX = 0, TY = 0, ALFA = 1, CLIP = null;
  function X0() { return -TX; }
  function X1() { return B.w - TX; }
  function Y0() { return -TY; }
  function Y1() { return B.h - TY; }
  function bayF(px, py) { return BAYER[((py + TY) & 3) * 4 + ((px + TX) & 3)]; }
  function pset(x, y, c) {
    x += TX; y += TY;
    if (x < 0 || y < 0 || x >= B.w || y >= B.h) return;
    if (CLIP && (x < CLIP[0] || y < CLIP[1] || x >= CLIP[2] || y >= CLIP[3])) return;
    if (ALFA < 1 && BAYER[(y & 3) * 4 + (x & 3)] >= ALFA) return;
    B.d[y * B.w + x] = c;
  }
  function pget(x, y) { x += TX; y += TY; return x < 0 || y < 0 || x >= B.w || y >= B.h ? 0 : B.d[y * B.w + x]; }
  function recorte(x, y, w, h) { CLIP = [rd(x) + TX, rd(y) + TY, rd(x + w) + TX, rd(y + h) + TY]; }
  function rect(x, y, w, h, c) {
    x = rd(x); y = rd(y); w = rd(w); h = rd(h);
    var i0 = Math.max(0, X0() - x), i1 = Math.min(w, X1() - x), j0 = Math.max(0, Y0() - y), j1 = Math.min(h, Y1() - y);
    for (var j = j0; j < j1; j++) for (var i = i0; i < i1; i++) pset(x + i, y + j, c);
  }
  // recorre los pixeles de una caja y pinta lo que devuelva fn(xCentro, yCentro, px, py)
  function campo(x0, y0, x1, y1, fn) {
    var a = Math.max(Math.floor(x0), X0()), b = Math.min(Math.ceil(x1), X1()), c0 = Math.max(Math.floor(y0), Y0()), c1 = Math.min(Math.ceil(y1), Y1());
    for (var py = c0; py < c1; py++) for (var px = a; px < b; px++) { var c = fn(px + .5, py + .5, px, py); if (c) pset(px, py, c); }
  }
  // como campo, pero fn recibe el color que ya estaba (para luces, sombras y neblina)
  function tenir(x0, y0, x1, y1, fn) {
    var a = Math.max(Math.floor(x0), X0()), b = Math.min(Math.ceil(x1), X1()), c0 = Math.max(Math.floor(y0), Y0()), c1 = Math.min(Math.ceil(y1), Y1());
    for (var py = c0; py < c1; py++) for (var px = a; px < b; px++) {
      var v = fn(px + .5, py + .5, px, py, B.d[(py + TY) * B.w + px + TX]);
      if (v) pset(px, py, v);
    }
  }
  function disco(cx, cy, r, c) {
    cx = rd(cx); cy = rd(cy); var rr = (r + .35) * (r + .35);
    campo(cx - r - 1, cy - r - 1, cx + r + 2, cy + r + 2, function (x, y, px, py) { var dx = px - cx, dy = py - cy; return dx * dx + dy * dy <= rr ? c : 0; });
  }
  function elipse(cx, cy, rx, ry, c) {
    cx = rd(cx); cy = rd(cy); var ax = rx + .35, ay = ry + .35;
    campo(cx - rx - 1, cy - ry - 1, cx + rx + 2, cy + ry + 2, function (x, y, px, py) { var dx = (px - cx) / ax, dy = (py - cy) / ay; return dx * dx + dy * dy <= 1 ? c : 0; });
  }
  // esfera (o elipsoide) con luz de arriba a la izquierda, sombreada con la rampa de colores y tramado
  function esfera(cx, cy, rx, rampa, ry, luz) {
    cx = rd(cx); cy = rd(cy); ry = ry || rx;
    var ax = rx + .35, ay = ry + .35, n = rampa.length, lx = luz ? luz[0] : -.5, ly = luz ? luz[1] : -.62, lz = luz ? luz[2] : .6;
    campo(cx - rx - 1, cy - ry - 1, cx + rx + 2, cy + ry + 2, function (x, y, px, py) {
      var dx = (px - cx) / ax, dy = (py - cy) / ay, d2 = dx * dx + dy * dy;
      if (d2 > 1) return 0;
      var l = dx * lx + dy * ly + Math.sqrt(1 - d2) * lz;
      var v = lim((l + .2) / 1.15, 0, .999) * n + (bayF(px, py) - .5) * .8;
      return rampa[lim(Math.floor(v), 0, n - 1)];
    });
  }
  function poligono(pts, c) {
    var n = pts.length / 2, y0 = 1e9, y1 = -1e9, i, j, xs = [];
    for (i = 0; i < n; i++) { y0 = Math.min(y0, pts[i * 2 + 1]); y1 = Math.max(y1, pts[i * 2 + 1]); }
    var a = Math.max(Math.floor(y0), Y0()), b = Math.min(Math.ceil(y1), Y1());
    for (var py = a; py < b; py++) {
      var yc = py + .5; xs.length = 0;
      for (i = 0, j = n - 1; i < n; j = i++) {
        var yi = pts[i * 2 + 1], yj = pts[j * 2 + 1];
        if ((yi <= yc) !== (yj <= yc)) { var xi = pts[i * 2], xj = pts[j * 2]; xs.push(xi + (yc - yi) * (xj - xi) / (yj - yi)); }
      }
      xs.sort(function (p, q) { return p - q; });
      for (var k = 0; k + 1 < xs.length; k += 2) {
        var xa = Math.max(Math.ceil(xs[k] - .5), X0()), xb = Math.min(Math.floor(xs[k + 1] - .5), X1() - 1);
        for (var px = xa; px <= xb; px++) pset(px, py, c);
      }
    }
  }
  function linea(x0, y0, x1, y1, c) {
    x0 = rd(x0); y0 = rd(y0); x1 = rd(x1); y1 = rd(y1);
    var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy;
    for (var g = 0; g < 4000; g++) {
      pset(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function trazo(x0, y0, x1, y1, g, c) {
    if (g <= 1) return linea(x0, y0, x1, y1, c);
    var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (var i = 0; i <= n; i++) {
      var x = rd(mezcla(x0, x1, i / n)), y = rd(mezcla(y0, y1, i / n));
      if (g === 2) rect(x, y, 2, 2, c); else disco(x, y, (g - 1) / 2, c);
    }
  }
  function mapa(filas, x, y, pal, flip) {
    x = rd(x); y = rd(y);
    for (var r = 0; r < filas.length; r++) {
      var f = filas[r], w = f.length;
      for (var k = 0; k < w; k++) { var c = pal[f.charAt(flip ? w - 1 - k : k)]; if (c) pset(x + k, y + r, c); }
    }
  }
  // dibuja en un búfer aparte y lo pega con contorno: borde=true usa el tono más oscuro del color vecino
  var TMP = new Buf(260, 260);
  function figura(x, y, w, h, dibujar, borde, filtro) {
    x = rd(x); y = rd(y);
    var sB = B, sTX = TX, sTY = TY, sA = ALFA, sC = CLIP, W2 = w + 2, H2 = h + 2, tw = TMP.w, d = TMP.d, i, j;
    for (j = 0; j < H2; j++) d.fill(0, j * tw, j * tw + W2);
    B = TMP; TX = 1; TY = 1; ALFA = 1; CLIP = [0, 0, W2, H2];
    dibujar();
    B = sB; TX = sTX; TY = sTY; ALFA = sA; CLIP = sC;
    for (j = 0; j < H2; j++) for (i = 0; i < W2; i++) {
      var v = d[j * tw + i], px = x - 1 + i, py = y - 1 + j;
      if (v) { pset(px, py, filtro ? filtro(px, py, v) : v); continue; }
      if (!borde) continue;
      var n = (i > 0 && d[j * tw + i - 1]) || (i < W2 - 1 && d[j * tw + i + 1]) || (j > 0 && d[(j - 1) * tw + i]) || (j < H2 - 1 && d[(j + 1) * tw + i]);
      if (n) { var cb = borde === true ? BORDE[n] : borde; pset(px, py, filtro ? filtro(px, py, cb) : cb); }
    }
  }
  // luz: los pixeles cercanos suben uno o dos tonos en el mapa (tramado, sin degradados)
  function brillo(cx, cy, r, fuerza, mapaC) {
    cx = rd(cx); cy = rd(cy); mapaC = mapaC || CALIDO;
    if (fuerza <= 0 || r <= 0) return;
    tenir(cx - r, cy - r, cx + r + 1, cy + r + 1, function (x, y, px, py, c) {
      var d = Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy)) / r;
      if (d >= 1) return 0;
      var k = (1 - d) * (1 - d) * fuerza * 2.2, b = bayF(px, py);
      if (k > 1 + b) return mapaC[mapaC[c]];
      return k > b ? mapaC[c] : 0;
    });
  }
  function sombra(cx, cy, rx, ry, fuerza) {
    cx = rd(cx); cy = rd(cy);
    tenir(cx - rx, cy - ry, cx + rx + 1, cy + ry + 1, function (x, y, px, py, c) {
      var dx = (px - cx) / rx, dy = (py - cy) / ry, d = dx * dx + dy * dy;
      return d < 1 && bayF(px, py) < fuerza * (1.3 - d) ? OSCURO[c] : 0;
    });
  }

  // ---------------------------------------------------------------- fuente de pixeles (con acentos, ñ, ¡ y ¿)
  // cada letra: [fila donde empieza, filas…]; mayúsculas en las filas 2–9, minúsculas 4–9, colitas hasta la 11
  var GLIFOS = {
    'A': [2, '.XXX.', 'X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
    'B': [2, 'XXXX.', 'X...X', 'X...X', 'XXXX.', 'X...X', 'X...X', 'X...X', 'XXXX.'],
    'C': [2, '.XXX.', 'X...X', 'X....', 'X....', 'X....', 'X....', 'X...X', '.XXX.'],
    'D': [2, 'XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
    'E': [2, 'XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'X....', 'XXXXX'],
    'F': [2, 'XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'X....', 'X....'],
    'G': [2, '.XXX.', 'X...X', 'X....', 'X....', 'X.XXX', 'X...X', 'X...X', '.XXXX'],
    'H': [2, 'X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X', 'X...X'],
    'I': [2, 'XXX', '.X.', '.X.', '.X.', '.X.', '.X.', '.X.', 'XXX'],
    'J': [2, '..XXX', '...X.', '...X.', '...X.', '...X.', 'X..X.', 'X..X.', '.XX..'],
    'K': [2, 'X...X', 'X..X.', 'X.X..', 'XX...', 'XX...', 'X.X..', 'X..X.', 'X...X'],
    'L': [2, 'X....', 'X....', 'X....', 'X....', 'X....', 'X....', 'X....', 'XXXXX'],
    'M': [2, 'X...X', 'XX.XX', 'X.X.X', 'X.X.X', 'X...X', 'X...X', 'X...X', 'X...X'],
    'N': [2, 'X...X', 'XX..X', 'XX..X', 'X.X.X', 'X.X.X', 'X..XX', 'X..XX', 'X...X'],
    'O': [2, '.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
    'P': [2, 'XXXX.', 'X...X', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'],
    'Q': [2, '.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X.X.X', 'X..X.', '.XX.X'],
    'R': [2, 'XXXX.', 'X...X', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'],
    'S': [2, '.XXX.', 'X...X', 'X....', '.XXX.', '....X', '....X', 'X...X', '.XXX.'],
    'T': [2, 'XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..'],
    'U': [2, 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
    'V': [2, 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.X.X.', '.X.X.', '..X..'],
    'W': [2, 'X...X', 'X...X', 'X...X', 'X.X.X', 'X.X.X', 'X.X.X', 'XX.XX', 'X...X'],
    'X': [2, 'X...X', 'X...X', '.X.X.', '..X..', '..X..', '.X.X.', 'X...X', 'X...X'],
    'Y': [2, 'X...X', 'X...X', '.X.X.', '..X..', '..X..', '..X..', '..X..', '..X..'],
    'Z': [2, 'XXXXX', '....X', '...X.', '..X..', '.X...', 'X....', 'X....', 'XXXXX'],
    'Á': [-1, '...X.', '..X..', '.....', '.XXX.', 'X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
    'É': [-1, '...X.', '..X..', '.....', 'XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'X....', 'XXXXX'],
    'Í': [-1, '..X', '.X.', '...', 'XXX', '.X.', '.X.', '.X.', '.X.', '.X.', '.X.', 'XXX'],
    'Ó': [-1, '...X.', '..X..', '.....', '.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
    'Ú': [-1, '...X.', '..X..', '.....', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
    'Ñ': [-1, '.XX.X', 'X..X.', '.....', 'X...X', 'XX..X', 'XX..X', 'X.X.X', 'X.X.X', 'X..XX', 'X..XX', 'X...X'],
    'a': [4, '.XXX.', '....X', '.XXXX', 'X...X', 'X...X', '.XXXX'],
    'b': [2, 'X....', 'X....', 'XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
    'c': [4, '.XXX.', 'X...X', 'X....', 'X....', 'X...X', '.XXX.'],
    'd': [2, '....X', '....X', '.XXXX', 'X...X', 'X...X', 'X...X', 'X...X', '.XXXX'],
    'e': [4, '.XXX.', 'X...X', 'XXXXX', 'X....', 'X...X', '.XXX.'],
    'f': [2, '..XX', '.X..', 'XXX.', '.X..', '.X..', '.X..', '.X..', '.X..'],
    'g': [4, '.XXXX', 'X...X', 'X...X', 'X...X', 'X...X', '.XXXX', '....X', '.XXX.'],
    'h': [2, 'X....', 'X....', 'XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X'],
    'i': [2, 'X', '.', 'X', 'X', 'X', 'X', 'X', 'X'],
    'j': [2, '..X', '...', '..X', '..X', '..X', '..X', '..X', '..X', '..X', 'XX.'],
    'k': [2, 'X....', 'X....', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X'],
    'l': [2, 'X.', 'X.', 'X.', 'X.', 'X.', 'X.', 'X.', '.X'],
    'm': [4, 'XXX.XX.', 'X..X..X', 'X..X..X', 'X..X..X', 'X..X..X', 'X..X..X'],
    'n': [4, 'XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X'],
    'o': [4, '.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
    'p': [4, 'XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....'],
    'q': [4, '.XXXX', 'X...X', 'X...X', 'X...X', 'X...X', '.XXXX', '....X', '....X'],
    'r': [4, 'X.XX', 'XX..', 'X...', 'X...', 'X...', 'X...'],
    's': [4, '.XXXX', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
    't': [2, '.X..', '.X..', 'XXXX', '.X..', '.X..', '.X..', '.X..', '..XX'],
    'u': [4, 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXXX'],
    'v': [4, 'X...X', 'X...X', 'X...X', '.X.X.', '.X.X.', '..X..'],
    'w': [4, 'X..X..X', 'X..X..X', 'X..X..X', 'X..X..X', 'X..X..X', '.XX.XX.'],
    'x': [4, 'X...X', '.X.X.', '..X..', '..X..', '.X.X.', 'X...X'],
    'y': [4, 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXXX', '....X', '.XXX.'],
    'z': [4, 'XXXXX', '...X.', '..X..', '.X...', 'X....', 'XXXXX'],
    'á': [1, '...X.', '..X..', '.....', '.XXX.', '....X', '.XXXX', 'X...X', 'X...X', '.XXXX'],
    'é': [1, '...X.', '..X..', '.....', '.XXX.', 'X...X', 'XXXXX', 'X....', 'X...X', '.XXX.'],
    'í': [1, '.X', 'X.', '..', 'X.', 'X.', 'X.', 'X.', 'X.', 'X.'],
    'ó': [1, '...X.', '..X..', '.....', '.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
    'ú': [1, '...X.', '..X..', '.....', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXXX'],
    'ñ': [1, '.XX.X', 'X..X.', '.....', 'XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X'],
    '0': [2, '.XXX.', 'X...X', 'X..XX', 'X.X.X', 'X.X.X', 'XX..X', 'X...X', '.XXX.'],
    '1': [2, '..X..', '.XX..', 'X.X..', '..X..', '..X..', '..X..', '..X..', 'XXXXX'],
    '2': [2, '.XXX.', 'X...X', '....X', '...X.', '..X..', '.X...', 'X....', 'XXXXX'],
    '3': [2, '.XXX.', 'X...X', '....X', '..XX.', '....X', '....X', 'X...X', '.XXX.'],
    '4': [2, '...X.', '..XX.', '.X.X.', 'X..X.', 'XXXXX', '...X.', '...X.', '...X.'],
    '5': [2, 'XXXXX', 'X....', 'XXXX.', '....X', '....X', '....X', 'X...X', '.XXX.'],
    '6': [2, '.XXX.', 'X....', 'X....', 'XXXX.', 'X...X', 'X...X', 'X...X', '.XXX.'],
    '7': [2, 'XXXXX', '....X', '...X.', '...X.', '..X..', '..X..', '.X...', '.X...'],
    '8': [2, '.XXX.', 'X...X', 'X...X', '.XXX.', 'X...X', 'X...X', 'X...X', '.XXX.'],
    '9': [2, '.XXX.', 'X...X', 'X...X', 'X...X', '.XXXX', '....X', '....X', '.XXX.'],
    '.': [9, 'X'],
    ',': [8, '.X', '.X', 'X.'],
    ':': [5, 'X', '.', '.', '.', 'X'],
    '!': [2, 'X', 'X', 'X', 'X', 'X', 'X', '.', 'X'],
    '¡': [2, 'X', '.', 'X', 'X', 'X', 'X', 'X', 'X'],
    '?': [2, '.XXX.', 'X...X', '....X', '...X.', '..X..', '..X..', '.....', '..X..'],
    '¿': [2, '..X..', '.....', '..X..', '..X..', '.X...', 'X....', 'X...X', '.XXX.'],
    '-': [6, 'XXXX'],
    '·': [6, 'X'],
    '♥': [3, '.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...']
  };
  var FUENTE = { ' ': { r0: 0, filas: [], w: 3 } };
  Object.keys(GLIFOS).forEach(function (ch) { var g = GLIFOS[ch]; FUENTE[ch] = { r0: g[0], filas: g.slice(1), w: g[1].length }; });
  function glifo(ch) { return FUENTE[ch] || FUENTE['?']; }
  function anchoTexto(s, e) {
    e = e || 1; var w = 0, a = Array.from(s);
    for (var i = 0; i < a.length; i++) w += (glifo(a[i]).w + 1) * e;
    return Math.max(0, w - e);
  }
  // escribe s con la celda de arriba a la izquierda en (x, y). color puede ser función(fila, letra).
  // onda(i) da el desplazamiento vertical de la letra i (o null para no dibujarla todavía)
  function texto(s, x, y, color, e, onda) {
    e = e || 1; x = rd(x); y = rd(y);
    var a = Array.from(s), cx = x;
    for (var i = 0; i < a.length; i++) {
      var g = glifo(a[i]), dy = onda ? onda(i) : 0;
      if (dy !== null) {
        for (var r = 0; r < g.filas.length; r++) {
          var f = g.filas[r], fila = g.r0 + r;
          for (var k = 0; k < f.length; k++) if (f.charAt(k) === 'X') {
            var c = typeof color === 'function' ? color(fila, i) : color;
            if (e === 1) pset(cx + k, y + fila + dy, c); else rect(cx + k * e, y + fila * e + dy, e, e, c);
          }
        }
      }
      cx += (g.w + 1) * e;
    }
    return cx - x - e;
  }

  // ---------------------------------------------------------------- piezas chiquitas
  var CORAZONES = [
    ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'],
    ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
    ['.XXX.XXX.', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....']
  ];
  var CORAZON3 = ['X.X', 'XXX', '.X.'];
  var COPOS = [['X...X', '.X.X.', '..X..', '.X.X.', 'X...X'], ['..X..', '..X..', 'XXXXX', '..X..', '..X..']];
  var ACEBO = ['.GG..GG.', 'GgGGGGgG', '.GGrrGG.', '...rR...'];
  var ROJO = function () { return [P.r1, P.r2, P.r3, P.r4, P.k4]; };
  var ORO = function () { return [P.b2, P.r5, P.o6, P.o7, P.o8]; };
  var ROSA = function () { return [P.k1, P.k2, P.k3, P.k4, P.bl]; };
  function corazonito(cx, cy, n, c, luz) {
    var m = CORAZONES[n], w = m[0].length, h = m.length, x = rd(cx) - (w >> 1), y = rd(cy) - (h >> 1);
    mapa(m, x, y, { X: c });
    if (luz && n > 0) pset(x + 1, y + 1, luz);
  }
  // corazón grande con contorno y sombreado (ecuación del corazón, s = medio ancho)
  function corazon(cx, cy, s, rampa) {
    rampa = rampa || ROJO();
    if (s < 4) return corazonito(cx, cy, s < 2.2 ? 0 : s < 3.2 ? 1 : 2, rampa[2], rampa[4]);
    cx = rd(cx); cy = rd(cy);
    var k = s / (s + 1.3), n = rampa.length - 1;
    campo(cx - s * 1.25 - 2, cy - s * 1.35 - 2, cx + s * 1.25 + 3, cy + s * 1.3 + 3, function (x, y, px, py) {
      var u = (px - cx) / s, v = -(py - cy) / s + .12;
      var f = Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v;
      if (f > 0) {
        var u2 = u * k, v2 = (v - .12) * k + .12;
        return Math.pow(u2 * u2 + v2 * v2 - 1, 3) - u2 * u2 * v2 * v2 * v2 <= 0 ? rampa[0] : 0;
      }
      var l = -u * .55 + v * .5 + .3 + (bayF(px, py) - .5) * .3;
      return rampa[lim(l > 1.02 ? n : l > .55 ? n - 1 : l > -.05 ? n - 2 : n - 3, 1, n)];
    });
  }
  function dentroCorazon(u, v) { v += .12; return Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v <= 0; }
  function chispa(x, y, n, c, c2) {
    x = rd(x); y = rd(y);
    pset(x, y, c);
    if (n >= 1) { pset(x - 1, y, c2); pset(x + 1, y, c2); pset(x, y - 1, c2); pset(x, y + 1, c2); }
    if (n >= 2) { pset(x - 2, y, c2); pset(x + 2, y, c2); pset(x, y - 2, c2); pset(x, y + 2, c2); }
  }
  function copo(x, y, f) { mapa(COPOS[f & 1], x - 2, y - 2, { X: P.bl }); }
  function gota(x, y, s) {
    x = rd(x); y = rd(y);
    disco(x, y, s, P.n6); poligono([x - s, y, x + .5, y - s * 2.6, x + s + 1, y], P.n6);
    pset(x - Math.max(1, s - 1), y - 1, P.bl);
  }
  // corazoncitos que suben desde (x, y) desde t0
  function corazonesSuben(t, t0, x, y, n, sem, rampaC) {
    for (var i = 0; i < n; i++) {
      var a = t - t0 - i * .22;
      if (a < 0 || a > 2) continue;
      var px = x + (azar(sem + i) - .5) * 30 + Math.sin(a * 3 + i) * 3, py = y - a * 18 - azar(sem + i * 2) * 6;
      var sA = ALFA; ALFA = sA * (1 - prog(a, 1.4, .6));
      corazonito(px, py, azar(sem + i * 3) > .6 ? 1 : 0, rampaC || P.k3);
      ALFA = sA;
    }
  }
  // fuego artificial que estalla en t0
  function fuegoArtificio(t, t0, x, y, rampa, n, radio, sem) {
    var a = t - t0;
    if (a < -.3 || a > 1.6) return;
    var sA = ALFA;
    if (a < 0) { var k = prog(a, -.3, .3); linea(x, y + 60 * (1 - k), x, y + 60 * (1 - k) + 4, rampa[1]); return; }
    var kk = eOut(lim(a / .6, 0, 1)), cae = a * a * 10;
    ALFA = sA * (1 - prog(a, .9, .7));
    for (var i = 0; i < n; i++) {
      var ang = i / n * PI2 + azar(sem + i) * .25, rr = radio * kk * (.7 + azar(sem + i * 2) * .3);
      var ci = Math.min(rampa.length - 1, Math.floor(a / 1.5 * rampa.length));
      pset(rd(x + Math.cos(ang) * rr), rd(y + Math.sin(ang) * rr + cae), rampa[ci]);
      if (a < .9) pset(rd(x + Math.cos(ang) * rr * .8), rd(y + Math.sin(ang) * rr * .8 + cae * .8), rampa[Math.min(rampa.length - 1, ci + 1)]);
    }
    if (a < .1) disco(x, y, 2, P.bl);
    ALFA = sA;
  }
  function rampasFuego() { return [[P.bl, P.o7, P.o6, P.r5, P.r3], [P.bl, P.k4, P.k3, P.k2, P.k1], [P.bl, P.g5, P.g4, P.g3, P.n5], [P.bl, P.n8, P.n6, P.n5, P.p3]]; }

  // ---------------------------------------------------------------- paisaje
  function cielo(yA, yB) {
    var cs = [P.c0, P.c1, P.c2, P.c3, P.c4, P.c5], x0 = X0(), x1 = X1(), y1 = Y1();
    for (var y = Y0(); y < y1; y++) {
      var p = lim((y - yA) / (yB - yA), 0, .9999) * 5, i = Math.floor(p), f = lim((p - i - .5) * 2.6 + .5, 0, 1);
      var ca = cs[i], cb = cs[Math.min(5, i + 1)];
      for (var x = x0; x < x1; x++) pset(x, y, bayF(x, y) < f ? cb : ca);
    }
  }
  function estrellas(t, yA, yB, sem, alfa) {
    if (alfa <= 0) return;
    var x0 = X0(), sx = X1() - x0, n = Math.floor(sx * (yB - yA) / 240), sA = ALFA;
    ALFA = Math.min(1, alfa);
    for (var i = 0; i < n; i++) {
      var x = x0 + Math.floor(azar(i * 7.13 + sem) * sx), y = rd(yA + azar(i * 3.37 + sem) * (yB - yA)), b = Math.sin(t * (.5 + azar(i * 1.1) * 1.4) + i * 2.1);
      if (azar(i * 1.91 + sem) > .9) {
        pset(x, y, P.bl);
        if (b > -.2) { pset(x - 1, y, P.n6); pset(x + 1, y, P.n6); pset(x, y - 1, P.n6); pset(x, y + 1, P.n6); }
      } else pset(x, y, b > .35 ? P.n8 : b > -.4 ? P.n6 : P.n4);
    }
    ALFA = sA;
  }
  function luna(cx, cy, r, o) {
    o = o || {};
    brillo(cx, cy, r * 2.5, o.halo === undefined ? .75 : o.halo, CLARO);
    esfera(cx, cy, r, [P.y3, P.y4, P.o7, P.o8, P.bl], r, [-.55, -.5, .66]);
    [[-.38, .3, .17], [.34, -.38, .12], [.42, .36, .1], [-.12, -.5, .08], [.05, .55, .07]].forEach(function (q) {
      var x = rd(cx + q[0] * r), y = rd(cy + q[1] * r), rr = Math.max(1, rd(q[2] * r));
      disco(x, y, rr, P.y4); if (rr > 1) disco(x - 1, y - 1, rr - 1, P.o7);
    });
    if (!o.cara) return;
    var ey = rd(cy - r * .08), sep = rd(r * .32), my = rd(cy + r * .34), t = o.t || 0;
    [cx - sep, cx + sep].forEach(function (ex) {
      for (var i = -3; i <= 3; i++) pset(rd(ex) + i, ey + (o.cara === 'sonrie' ? (Math.abs(i) === 3 ? 1 : 0) : (Math.abs(i) === 3 ? -1 : 0)), P.y2);
      if (o.cara === 'llora') {
        // dos chorritos de lágrimas que bajan por la luna y gotean
        for (var k = 0; k < 4; k++) {
          var yy = ey + 2 + mod(t * 26 + k * 6, r * 1.15);
          pset(rd(ex) + (k & 1), rd(yy), P.n6); pset(rd(ex) + (k & 1), rd(yy) + 1, P.n7);
        }
      }
    });
    if (o.cara === 'sonrie') { for (var i = -4; i <= 4; i++) pset(rd(cx) + i, my + (Math.abs(i) >= 3 ? -1 : 0) + (Math.abs(i) === 4 ? -1 : 0), P.y2); }
    else { for (i = -4; i <= 4; i++) pset(rd(cx) + i, my + (Math.abs(i) >= 3 ? 1 : 0), P.y2); }
    if (o.cara === 'sonrie') { pset(rd(cx - sep - 4), ey + 4, P.k3); pset(rd(cx - sep - 3), ey + 4, P.k3); pset(rd(cx + sep + 3), ey + 4, P.k3); pset(rd(cx + sep + 4), ey + 4, P.k3); }
  }
  function sol(cx, cy, t) {
    brillo(cx, cy, 60, .85, CALIDO);
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * PI2 + t * .25, l = i & 1 ? 9 : 15;
      linea(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15, cx + Math.cos(a) * (15 + l), cy + Math.sin(a) * (15 + l), P.o7);
    }
    esfera(cx, cy, 12, [P.r5, P.o6, P.o7, P.o8], 12, [-.4, -.5, .75]);
  }
  function alturaMonte(x, s) {
    return .45 + Math.sin(x * .031 + s) * .2 + Math.sin(x * .071 + s * 2.7) * .14 + Math.abs(Math.sin(x * .017 + s * 1.3)) * .3 - .12 + Math.sin(x * .19 + s * 4.1) * .03;
  }
  function montes(yBase, amp, s, cFill, cNieve, cSombra, prof) {
    var x0 = X0(), x1 = X1(), y1 = Y1();
    for (var x = x0; x < x1; x++) {
      var h = alturaMonte(x, s), top = rd(yBase - h * amp), pend = alturaMonte(x + 1, s) - alturaMonte(x - 1, s);
      var p = prof ? Math.max(0, (h - .5) * prof) + (azar(x * .73 + s) * 2.5 | 0) : 0;
      for (var y = Math.max(top, Y0()); y < y1; y++) pset(x, y, y - top < p ? (pend >= 0 ? cNieve : cSombra) : cFill);
    }
  }
  function pino(x, yb, h, cs, nieve) {
    x = rd(x); yb = rd(yb); h = rd(h);
    rect(x - 1, yb - 2, 2, 3, P.b1);
    var pisos = h > 22 ? 3 : 2, th = h / (pisos * .66 + .34);
    for (var i = 0; i < pisos; i++) {
      var base = yb - 2 - rd(i * th * .66), alto = rd(th), ancho = h * .6 * (1 - i * .2);
      for (var j = 0; j < alto; j++) {
        var y = base - alto + 1 + j, hw = Math.max(0, rd(ancho / 2 * (j + 1) / alto));
        for (var k = -hw; k <= hw; k++) {
          if (j === alto - 1 && (k & 1) && Math.abs(k) > 1) continue;
          var c = k < -hw / 3 ? cs[2] : k > hw / 3 ? cs[0] : cs[1];
          if (nieve && ((k === -hw && j > 0) || (j < alto * .3 && k <= 0) || (j === alto - 2 && k < 0 && (k & 1)))) c = nieve;
          pset(x + k, y, c);
        }
      }
    }
  }
  function pinosFila(yb, sem, n, hmax, cs, nieve) {
    cs = cs || [P.g0, P.g1, P.g2];
    var x0 = X0(), sx = X1() - x0, cuantos = Math.ceil(n * sx / FW);
    for (var i = 0; i < cuantos; i++) {
      var x = x0 + (i + azar(sem + i) * .8) * sx / cuantos, h = hmax * (.55 + azar(sem + i * 2) * .45);
      pino(x, yb + azar(sem + i * 3) * 6, h, cs, nieve === undefined ? P.e1 : nieve);
    }
  }
  function suelo(yBase, s, ondas) {
    var x0 = X0(), x1 = X1(), y1 = Y1();
    for (var x = x0; x < x1; x++) {
      var top = rd(yBase + Math.sin(x * .045 + s) * (ondas || 2) + Math.sin(x * .11 + s * 3));
      for (var y = Math.max(top, Y0()); y < y1; y++) {
        var d = y - top, b = bayF(x, y);
        pset(x, y, d < 1 ? P.e3 : d < 5 ? (b < .6 ? P.e3 : P.e2) : d < 46 ? P.e2 : d < 80 ? (b < (d - 46) / 34 ? P.e1 : P.e2) : P.e1);
      }
    }
  }
  function brillosNieve(t, ya, yb, sem) {
    var x0 = X0(), sx = X1() - x0, n = Math.floor(sx * (yb - ya) / 300);
    for (var i = 0; i < n; i++) {
      if (Math.sin(t * 3 + i * 1.7) < .55) continue;
      pset(x0 + Math.floor(azar(i * 4.1 + sem) * sx), rd(ya + azar(i * 2.3 + sem) * (yb - ya)), P.bl);
    }
  }
  // nieve que cae (en pantalla; tt es el tiempo visual)
  function nevada(tt, dens, viento, sinGrandes) {
    var x0 = X0(), y0 = Y0(), sx = X1() - x0, sy = Y1() - y0, n = Math.floor(sx * sy * dens / 1000);
    for (var i = 0; i < n; i++) {
      var capa = azar(i * 5.31), v = 4 + capa * 12;
      var x = x0 + Math.floor(mod(azar(i * 1.73) * sx + Math.sin(tt * (.3 + capa * .5) + i) * (1.5 + capa * 3) + tt * (viento || 0) * v, sx));
      var y = y0 + Math.floor(mod(azar(i * 2.91) * sy + tt * v, sy));
      if (capa > .86 && !sinGrandes) rect(x, y, 2, 2, P.bl); else pset(x, y, capa > .45 ? P.bl : P.n7);
    }
  }
  function nube(x, y, w, c1, c2) {
    var h = w * .3;
    for (var p = 0; p < 2; p++) for (var i = 0; i < 5; i++) {
      var bx = x + w * (.12 + i * .19), br = rd(h * (.5 + azar(i * 3.3 + rd(w)) * .5));
      disco(rd(bx), rd(y - br * .55) + (p ? 0 : 2), br, p ? c1 : c2);
    }
    rect(x + 3, y - 2, w - 6, 3, c2);
  }
  function casita(x, yb, w, h, pared, encendida, sem) {
    x = rd(x); yb = rd(yb);
    rect(x, yb - h, w, h, pared);
    rect(x, yb - h, 1, h, OSCURO[pared]);
    poligono([x - 2, yb - h + 1, x + w / 2, yb - h - w * .45, x + w + 2, yb - h + 1], P.e2);
    poligono([x + w / 2, yb - h - w * .45, x + w + 2, yb - h + 1, x + w / 2, yb - h + 1], P.e1);
    if (encendida) {
      for (var i = 0; i < Math.floor(w / 6); i++) {
        var wx = x + 2 + i * 6;
        rect(wx, yb - h + 3, 3, 3, azar(sem + i) > .25 ? P.o6 : P.b1);
      }
    }
  }
  function letrero(x, y, txt, flip) {
    x = rd(x); y = rd(y);
    rect(x - 1, y + 10, 3, 32, P.b2); rect(x - 1, y + 10, 1, 32, P.b3);
    var h = 13, ah = Math.max(1, rd(h * Math.abs(Math.cos(flip * Math.PI)))), w = anchoTexto(txt) + 10, x0 = x - (w >> 1), y0 = y + ((h - ah) >> 1);
    rect(x0 - 1, y0 - 1, w + 2, ah + 2, P.b0);
    rect(x0, y0, w, ah, P.b3);
    rect(x0, y0, w, 1, P.b4);
    if (ah > 10) texto(txt, x - (anchoTexto(txt) >> 1), y + 1, P.o8);
    rect(x0, y0 - 2, w, 2, P.e3); pset(x0 - 1, y0 - 1, P.e3); pset(x0 + w, y0 - 1, P.e2);
  }

  // ---------------------------------------------------------------- personajes de nieve
  // muñeco (o muñeca, con chica:true). Devuelve dónde quedan las manos, la cabeza y el pecho.
  function rama(x0, y0, ang, lado, len) {
    var ex = x0 + Math.cos(ang) * len * lado, ey = y0 - Math.sin(ang) * len;
    linea(x0, y0, ex, ey, P.b2);
    var mx = mezcla(x0, ex, .55), my = mezcla(y0, ey, .55);
    linea(mx, my, mx + Math.cos(ang + .8) * 3 * lado, my - Math.sin(ang + .8) * 3, P.b2);
    linea(ex, ey, ex + Math.cos(ang + .6) * 2 * lado, ey - Math.sin(ang + .6) * 2, P.b1);
    linea(ex, ey, ex + Math.cos(ang - .6) * 2 * lado, ey - Math.sin(ang - .6) * 2, P.b1);
    return [rd(ex), rd(ey)];
  }
  function muneco(o) {
    var x = rd(o.x), y = rd(o.y), d = o.dir || 1, chica = !!o.chica;
    var es = o.s || 1, r1 = rd((chica ? 12 : 14) * es), r2 = rd((chica ? 9 : 10) * es), r3 = rd((chica ? 7 : 8) * es), der = o.derrite || 0, bob = o.bob || 0;
    var rampa = [P.e0, P.e1, P.e2, P.e3, P.bl], ol = BORDE[P.e1];
    var rx1 = rd(r1 * (1 + der * .5)), ry1 = rd(r1 * (1 - der * .35));
    var c1y = y - ry1, c2y = c1y - ry1 - r2 + 4 + bob, c3y = c2y - r2 - r3 + 3 + bob;
    sombra(x + 3, y, rx1 + 5, 3, .9);
    if (der > 0) elipse(x, y - 1, rd(rx1 * 1.3), rd(1 + der * 4), P.e2);
    elipse(x, c1y, rx1 + 1, ry1 + 1, ol); esfera(x, c1y, rx1, rampa, ry1);
    disco(x, c2y, r2 + 1, ol); esfera(x, c2y, r2, rampa);
    if (der > .05) { // gotitas que escurren
      for (var g = 0; g < 4; g++) { var gx = x + rd((azar(g * 3.1) - .5) * rx1 * 1.6), gy = c1y - 4 + rd(mod((o.t || 0) * 9 + g * 5, ry1 + 4)); pset(gx, gy, P.n6); pset(gx, gy + 1, P.e0); }
    }
    var px = x + d, py = c2y - 1;
    if (o.hueco) {
      mapa(CORAZONES[1], px - 3, py - 3, { X: P.n1 });
      pset(px - 2, py - 2, P.n0); pset(px, py, P.n2); pset(px + 1, py - 1, P.n2);
    } else if (o.pecho) {
      brillo(px, py, 10 + golpe(o.t || 0) * 3, .7, ROJIZO);
      mapa(CORAZONES[1], px - 3, py - 3, { X: o.pecho }); pset(px - 2, py - 2, P.k4);
    } else if (!chica) {
      pset(px, c2y - 3, P.y0); pset(px, c2y + 2, P.y0); pset(px, c1y - 5, P.y0);
    } else {
      pset(px, c2y - 2, P.k2); pset(px, c2y + 2, P.k2);
    }
    disco(x, c3y, r3 + 1, ol); esfera(x, c3y, r3, rampa);
    // bufanda
    var bc = chica ? [P.k2, P.k4, P.k1] : [P.r3, P.bl, P.r2];
    rect(x - r2 + 2, c3y + r3 - 2, 2 * r2 - 3, 3, bc[0]);
    for (var i = x - r2 + 3; i < x + r2 - 1; i += 3) pset(i, c3y + r3 - 1, bc[1]);
    rect(x - r2 + 2, c3y + r3 + 1, 2 * r2 - 3, 1, bc[2]);
    var tx = x - d * (r2 - 4);
    rect(tx - 1, c3y + r3 + 1, 3, 8, bc[0]); pset(tx, c3y + r3 + 3, bc[1]); pset(tx, c3y + r3 + 6, bc[1]); rect(tx - 1, c3y + r3 + 9, 3, 1, bc[2]);
    // brazos de rama
    var mI = rama(x - r2 + 1, c2y - 3, o.aI === undefined ? -.55 : o.aI, -1, rd(13 * es));
    var mD = rama(x + r2 - 1, c2y - 3, o.aD === undefined ? -.55 : o.aD, 1, rd(13 * es));
    // cara
    var fx = x + d, mx = o.mira || 0, ey = c3y - 2 + (o.miraY || 0), ojoI = fx - 3 + mx, ojoD = fx + 2 + mx, cara = o.cara || 'feliz';
    if (cara === 'enamorado') { mapa(CORAZON3, ojoI - 1, ey - 1, { X: P.r3 }); mapa(CORAZON3, ojoD - 1, ey - 1, { X: P.r3 }); }
    else if (o.parpadea || cara === 'cerrados') { rect(ojoI, ey + 1, 2, 1, P.y0); rect(ojoD, ey + 1, 2, 1, P.y0); }
    else { rect(ojoI, ey, 2, 2, P.y0); rect(ojoD, ey, 2, 2, P.y0); pset(ojoI, ey, P.y3); pset(ojoD, ey, P.y3); }
    if (cara === 'triste') { linea(ojoI - 1, ey - 2, ojoI + 1, ey - 3, P.b1); linea(ojoD, ey - 3, ojoD + 2, ey - 2, P.b1); }
    if (chica) { pset(d > 0 ? ojoI - 1 : ojoD + 2, ey - 1, P.y0); pset(d > 0 ? ojoD + 2 : ojoI - 1, ey - 1, P.y0); }
    for (var k = 0; k < 5; k++) pset(fx + d * k, c3y, P.r5);
    for (k = 0; k < 3; k++) pset(fx + d * k, c3y + 1, P.r4);
    var my = c3y + 3;
    if (cara === 'triste') { pset(fx - 3, my + 1, P.y0); pset(fx - 1, my, P.y0); pset(fx + 1, my, P.y0); pset(fx + 3, my + 1, P.y0); }
    else if (cara === 'sorpresa') rect(fx, my, 2, 2, P.y0);
    else { pset(fx - 3, my, P.y0); pset(fx - 1, my + 1, P.y0); pset(fx + 1, my + 1, P.y0); pset(fx + 3, my, P.y0); }
    if (o.rubor > 0) { var sA = ALFA; ALFA = sA * Math.min(1, o.rubor * 1.4); rect(ojoI - 2, ey + 3, 2, 1, P.k3); rect(ojoD + 2, ey + 3, 2, 1, P.k3); ALFA = sA; }
    if (o.lagrima > 0 && o.lagrima < 1) { var ly = ey + 2 + rd(o.lagrima * 7); pset(ojoI, ly, P.n7); pset(ojoI, ly + 1, P.n6); }
    // sombrero o orejeras
    if (!chica) {
      var hy = c3y - r3 + 1 - rd(o.saltoSombrero || 0);
      rect(x - 7, hy - 1, 15, 2, P.y0);
      rect(x - 5, hy - 11, 11, 10, P.y1); rect(x - 4, hy - 10, 2, 8, P.y2); rect(x - 5, hy - 12, 11, 1, P.y0);
      rect(x - 5, hy - 4, 11, 2, P.r3);
      pset(x + 3, hy - 5, P.g3); pset(x + 4, hy - 5, P.g4); pset(x + 3, hy - 4, P.r4);
    } else {
      for (var a = 0; a <= 18; a++) { var an = Math.PI + a / 18 * Math.PI; pset(rd(x + Math.cos(an) * (r3 + 1)), rd(c3y - 1 + Math.sin(an) * (r3 + 1)), P.k1); }
      esfera(x - r3, c3y - 1, 3, [P.k1, P.k2, P.k3, P.k4]); esfera(x + r3, c3y - 1, 3, [P.k1, P.k2, P.k3, P.k4]);
    }
    return { mI: mI, mD: mD, cabeza: [x, c3y], pecho: [px, py] };
  }
  // cabeza enorme de muñeco (o muñeca) para los primeros planos
  function caraGrande(o) {
    var x = rd(o.x), y = rd(o.y), r = o.r, d = o.dir || 1, chica = !!o.chica, cara = o.cara || 'feliz';
    var rampa = [P.e0, P.e1, P.e2, P.e3, P.bl];
    if (chica) for (var a = 0; a <= 40; a++) { var an = Math.PI * 1.05 + a / 40 * Math.PI * .9; disco(rd(x + Math.cos(an) * (r + 2)), rd(y - r * .1 + Math.sin(an) * (r + 2)), 2, P.k1); }
    disco(x, y, r + 2, BORDE[P.e1]); esfera(x, y, r, rampa);
    var fx = x + d * r * .12, ey = rd(y - r * .14 + (o.miraY || 0) * 2), sep = r * .3, er = Math.max(2, rd(r * .085)), mx = (o.mira || 0) * 2;
    var exs = [rd(fx - sep + mx), rd(fx + sep * .85 + mx)];
    if (cara === 'triste') {
      trazo(exs[0] - er * 1.8, ey - er * 2.2, exs[0] + er * .6, ey - er * 3.4, 2, P.b2);
      trazo(exs[1] - er * .6, ey - er * 3.4, exs[1] + er * 1.8, ey - er * 2.2, 2, P.b2);
    }
    exs.forEach(function (ex, i) {
      if (cara === 'enamorado') corazon(ex, ey, er * 1.6, ROJO());
      else if (cara === 'cerrados') { for (var k = -er; k <= er; k++) pset(ex + k, ey + (Math.abs(k) === er ? 1 : 0), P.y0); }
      else {
        esfera(ex, ey, er, [P.y0, P.y0, P.y1, P.y2]);
        rect(ex - rd(er * .55), ey - rd(er * .55), Math.max(1, rd(er * .5)), Math.max(1, rd(er * .5)), P.bl);
        pset(ex + rd(er * .4), ey + rd(er * .3), P.y3);
      }
      if (chica && cara !== 'enamorado') { var s = i === 0 ? -1 : 1; linea(ex + s * er, ey - er + 1, ex + s * (er + 3), ey - er - 2, P.y0); linea(ex + s * (er - 1), ey - er, ex + s * (er + 1), ey - er - 3, P.y0); }
    });
    var nx0 = rd(fx + d * r * .02), ny = rd(y + r * .06), largo = r * .55;
    poligono([nx0, ny - r * .1, nx0 + d * largo, ny + r * .05, nx0, ny + r * .11], P.r5);
    poligono([nx0, ny + r * .03, nx0 + d * largo, ny + r * .05, nx0, ny + r * .11], P.r4);
    for (var k = 1; k < 4; k++) { var lx = nx0 + d * largo * k / 4.6; linea(lx, ny - r * .07 + k * .6, lx + d * 1, ny - r * .02 + k * .6, P.r2); }
    var sonr = cara === 'triste' ? -1 : 1, my = y + r * .44, mw = r * .3;
    for (k = 0; k < 5; k++) {
      var u = (k - 2) / 2, mxx = fx + u * mw, yy = my + (sonr > 0 ? (1 - u * u) * r * .08 : -(1 - u * u) * r * .08 + r * .06);
      esfera(rd(mxx), rd(yy), Math.max(1, rd(r * .045)), [P.y0, P.y1]);
    }
    if (o.rubor > 0) { var sA = ALFA; ALFA = Math.min(1, o.rubor) * .7; elipse(exs[0] - er, ey + er * 3, rd(r * .12), rd(r * .05), P.k3); elipse(exs[1] + er, ey + er * 3, rd(r * .12), rd(r * .05), P.k3); ALFA = sA; }
    if (o.lagrima > 0) gota(exs[0] + rd(er * .2), rd(ey + er + 3 + o.lagrima * r * .55), Math.max(2, rd(r * .05)));
    if (chica) { esfera(rd(x - d * r * .9), rd(y - r * .08), rd(r * .27), [P.k1, P.k2, P.k3, P.k4]); esfera(rd(x + d * r * .98), rd(y - r * .05), rd(r * .2), [P.k1, P.k2, P.k3, P.k4]); }
    else if (o.sombrero !== false) {
      var hy = rd(y - r * .86);
      rect(x - r * .95, hy - r * .1, r * 1.9, r * .12, P.y0);
      rect(x - r * .68, hy - r * .9, r * 1.36, r * .82, P.y1);
      rect(x - r * .58, hy - r * .85, r * .18, r * .72, P.y2);
      rect(x - r * .68, hy - r * .3, r * 1.36, r * .14, P.r3);
    }
    return { ojos: exs, ey: ey };
  }

  // ---------------------------------------------------------------- reno y trineo
  function reno(o) {
    var d = o.dir || 1, x = rd(o.x), y = rd(o.y - (o.salto || 0)), ox = 32, oy = 52, sil = o.silueta;
    function X(lx) { return ox + d * lx; }
    figura(x - ox, y - oy, 64, 54, function () {
      var cuerpo = P.b3, claro = P.b4, panza = P.b5, osc = P.b2, ph = o.paso || 0;
      linea(X(16), oy - 35, X(18), oy - 42, P.b2); linea(X(17), oy - 39, X(20), oy - 40, P.b2); linea(X(18), oy - 42, X(17), oy - 45, P.b2);
      [[-8, 0, osc], [-5, Math.PI, P.b1], [5, Math.PI, P.b1], [8, 0, osc]].forEach(function (q) {
        var sw = rd(Math.sin(ph + q[1]) * 2.5);
        trazo(X(q[0]), oy - 13, X(q[0] + sw), oy - 2, 2, q[2]);
        rect(X(q[0] + sw) - (d < 0 ? 1 : 0), oy - 2, 2, 2, P.b0);
      });
      elipse(X(0), oy - 17, 11, 6, cuerpo);
      for (var i = -8; i <= 7; i++) pset(X(i), oy - 22, claro);
      elipse(X(1), oy - 13, 7, 2, panza);
      elipse(X(-11), oy - 20, 2, 2, panza);
      poligono([X(6), oy - 21, X(10), oy - 22, X(15), oy - 30, X(11), oy - 32], cuerpo);
      elipse(X(14), oy - 32, 4, 3, cuerpo); elipse(X(18), oy - 31, 3, 2, claro);
      poligono([X(10), oy - 34, X(13), oy - 35, X(10), oy - 38], osc);
      linea(X(13), oy - 35, X(11), oy - 43, P.b1); linea(X(11), oy - 39, X(8), oy - 41, P.b1); linea(X(12), oy - 41, X(14), oy - 45, P.b1); linea(X(11), oy - 43, X(9), oy - 46, P.b1);
      pset(X(15), oy - 33, P.y0);
      if (o.contento) { pset(X(14), oy - 34, P.y0); pset(X(16), oy - 34, P.y0); pset(X(15), oy - 33, cuerpo); }
      linea(X(8), oy - 24, X(11), oy - 24, P.r3); pset(X(10), oy - 23, P.o6);
      if (o.nariz !== 'corazon') rect(X(21) - (d < 0 ? 1 : 0), oy - 32, 2, 2, P.y0);
    }, true, sil ? function (px, py, c) { return sil(px, py, c); } : null);
    var nx = x + d * 22, ny = y - 31;
    if (o.nariz === 'corazon') {
      brillo(nx, ny, 12 + rd(golpe(o.t || 0) * 4), .85, ROJIZO);
      corazonito(nx, ny, 0, P.r3, P.k4);
    }
    return { nariz: [nx, ny], collar: [x + d * 9, y - 24] };
  }
  function caja(x, y, w, h, tapa, color) {
    x = rd(x); y = rd(y); color = color || P.r3;
    figura(x - 2, y - 10, w + 4, h + 12, function () {
      var ox = 2, oy = 10;
      rect(ox, oy, w, h, color); rect(ox + w - 3, oy, 3, h, OSCURO[color]);
      rect(ox + (w >> 1) - 1, oy, 2, h, P.o6); rect(ox, oy + (h >> 1) - 1, w, 2, P.o6);
      var ty = oy - 3 - rd((tapa || 0) * 6);
      rect(ox - 1, ty, w + 2, 3, color); rect(ox - 1, ty, w + 2, 1, CLARO[color]); rect(ox + (w >> 1) - 1, ty, 2, 3, P.o6);
      pset(ox + (w >> 1) - 3, ty - 1, P.o6); pset(ox + (w >> 1) - 2, ty - 2, P.o6); pset(ox + (w >> 1) + 1, ty - 2, P.o6); pset(ox + (w >> 1) + 2, ty - 1, P.o6);
    }, true);
  }
  function trineo(x, y, d, conCaja, sil) {
    x = rd(x); y = rd(y);
    function X(lx) { return 22 + d * lx; }
    figura(x - 22, y - 26, 44, 28, function () {
      var oy = 26;
      linea(X(-16), oy - 1, X(14), oy - 1, P.o6); pset(X(15), oy - 2, P.o6); pset(X(16), oy - 3, P.o6); pset(X(16), oy - 4, P.o6); pset(X(15), oy - 5, P.o6);
      linea(X(-10), oy - 2, X(-10), oy - 4, P.o6); linea(X(8), oy - 2, X(8), oy - 4, P.o6);
      if (conCaja) { rect(X(-6) - (d < 0 ? 9 : 0), oy - 19, 10, 8, P.r3); rect(X(-6) - (d < 0 ? 9 : 0) + 4, oy - 19, 2, 8, P.o6); rect(X(-6) - (d < 0 ? 9 : 0) - 1, oy - 21, 12, 2, P.r4); }
      poligono([X(-17), oy - 5, X(12), oy - 5, X(15), oy - 11, X(9), oy - 12, X(-10), oy - 12, X(-13), oy - 20, X(-18), oy - 20], P.r3);
      for (var i = -17; i <= 12; i++) pset(X(i), oy - 6, P.r2);
      linea(X(-10), oy - 12, X(9), oy - 12, P.o6); linea(X(-18), oy - 20, X(-13), oy - 20, P.o6);
      pset(X(-14), oy - 15, P.o6); pset(X(-13), oy - 14, P.o6); pset(X(-12), oy - 15, P.o6);
    }, true, sil || null);
  }
  // el reno jala el trineo: (x, y) es el trineo, (vx, vy) hacia dónde va
  function trineoConReno(t, x, y, vx, vy, conCaja, sil) {
    var n = Math.sqrt(vx * vx + vy * vy) || 1, ux = vx / n, uy = vy / n, d = ux >= 0 ? 1 : -1;
    var rx = x + ux * 34, ry = y + uy * 34 + 2;
    var col = reno({ x: rx, y: ry, dir: d, paso: t * 14, nariz: 'corazon', t: t, silueta: sil, contento: true });
    linea(col.collar[0], col.collar[1], x + d * 12, y - 10, P.b1);
    trineo(x, y, d, conCaja, sil);
  }

  // ---------------------------------------------------------------- él y ella (los de "Take on me"), con cuerpo completo
  // Mirando a la derecha, pies en (0, 0) y 80 px de alto (la cabeza es poco menos de la quinta parte): cabeza con quijada,
  // barbilla, nariz y oreja; cuello; hombros y suéter; brazos con hombro, codo, puño y mano (el codo sale solo con
  // cinemática inversa de dos huesos: se le dice dónde va la mano); cadera, piernas y zapatos. Se pegan con contorno.
  var CABEZA = [-6, -70, -6.3, -73.5, -5, -76.5, -2.5, -78, 1, -78.4, 4.5, -77.3, 6.8, -75, 7.6, -72, 7.7, -70, 8, -68.6, 9.4, -66.6,
    8.2, -65.8, 8.2, -64.8, 7.8, -63.8, 7.2, -62.8, 6, -61.8, 3.6, -61.4, 1.2, -62.4, -1.6, -64.2, -3.6, -66, -5.2, -67.6];
  var PELO_EL = [-7.2, -66.5, -7.4, -72, -6.5, -76, -4, -79, 0, -80.2, 4, -79.6, 7, -77.6, 8.6, -74.5, 9, -72, 7.6, -73.2, 6.6, -72.4,
    5, -73.6, 3.5, -72.6, 1.5, -74.2, -.5, -73, -1.8, -71, -2.6, -70.4, -4.6, -70.6, -5.6, -68, -5.8, -66.5];
  var PELO_ELLA_ATRAS = [-7.5, -76, -4, -79.6, 1, -80.6, 5, -79.6, 7.8, -76.5, 8.8, -72, 9.2, -64, 8.4, -57, 6.4, -52, 3.6, -50,
    1.4, -47.6, -1.4, -49.2, -3.6, -46.4, -6.2, -48.2, -8.4, -46.8, -9.4, -55, -9.2, -66];
  var PELO_ELLA = [-6.5, -70, -7, -74.5, -5, -78.5, -1.5, -80.6, 2.5, -80.8, 6, -79.2, 8.2, -76, 8.6, -73, 7.4, -72.4, 6.4, -74,
    4.6, -75.2, 3.6, -74.4, 2.2, -75.4, .2, -74, -1.4, -71.5, -2.4, -69, -3, -66, -4.2, -62.4, -5.6, -63.6, -6.2, -67];
  var OREJA = [-4.8, -69.8, -2.8, -70.2, -2.2, -68, -2.8, -65.8, -4.6, -66.2];
  var CUELLO_EL = [-2.6, -63.4, 2.6, -62.4, 2.8, -58.4, -3, -58.4], CUELLO_ELLA = [-2, -63, 2, -62.2, 2.2, -57.8, -2.4, -57.8];
  var TORSO_EL = [-3, -58.6, 3, -58.6, 6.8, -57.2, 8.4, -54.5, 8.6, -47, 8.2, -40, -8.2, -40, -8.6, -47, -8.6, -54.5, -7, -57.2];
  var TORSO_ELLA = [-2.5, -58, 2.5, -58, 6, -56.6, 7.2, -53.5, 6.6, -48, 6.2, -44, -6.2, -44, -6.6, -48, -7.2, -53.5, -6, -56.6];
  var SOMBRA_EL = [-8.6, -54.5, -7, -57.2, -4.5, -57.8, -4.6, -40, -8.2, -40, -8.6, -47];
  var SOMBRA_ELLA = [-7.2, -53.5, -6, -56.6, -4, -57.4, -4, -44, -6.2, -44, -6.6, -48];
  function brazoIK(sx, sy, hx, hy, l1, l2) {
    var dx = hx - sx, dy = hy - sy, d = Math.sqrt(dx * dx + dy * dy) || .01, maxd = l1 + l2 - .05;
    if (d > maxd) { hx = sx + dx / d * maxd; hy = sy + dy / d * maxd; dx = hx - sx; dy = hy - sy; d = maxd; }
    var a = Math.acos(lim((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), ang = Math.atan2(dy, dx) + a;
    return [sx + Math.cos(ang) * l1, sy + Math.sin(ang) * l1, hx, hy];
  }
  function persona(o) {
    var d = o.dir || 1, x = rd(o.x), y = rd(o.y - (o.salto || 0)), ella = o.quien === 'ella', ox = 24, oy = 86;
    var swe = ella ? [P.r2, P.r3, P.r4] : [P.g2, P.g3, P.g4];
    var mA = o.mA || [-6.5, -36], mF = o.mF || [6.5, -36], manos = {};
    function pl(pts, c) { var q = []; for (var i = 0; i < pts.length; i += 2) q.push(ox + d * pts[i], oy + pts[i + 1]); poligono(q, c); }
    function px(lx, ly, c) { lx = rd(lx); pset(d > 0 ? ox + lx : ox - lx - 1, oy + rd(ly), c); }
    function dl(lx, ly, r, c) { lx = rd(lx); disco(d > 0 ? ox + lx : ox - lx - 1, oy + rd(ly), r, c); }
    function miembro(x0, y0, x1, y1, w0, w1, c) {
      var dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l, ny = dx / l;
      pl([x0 + nx * w0 / 2, y0 + ny * w0 / 2, x1 + nx * w1 / 2, y1 + ny * w1 / 2, x1 - nx * w1 / 2, y1 - ny * w1 / 2, x0 - nx * w0 / 2, y0 - ny * w0 / 2], c);
    }
    function brazo(hombro, mano, c, cPuno, cMano) {
      var l1 = ella ? 10 : 11, l2 = ella ? 9 : 10, gr = ella ? [3.8, 3.2, 2.8] : [4.4, 3.8, 3.2];
      var b = brazoIK(hombro[0], hombro[1], mano[0], mano[1], l1, l2);
      miembro(hombro[0], hombro[1], b[0], b[1], gr[0], gr[1], c);
      dl(b[0], b[1], 1, c);
      miembro(b[0], b[1], b[2], b[3], gr[1], gr[2], c);
      var ux = b[2] - b[0], uy = b[3] - b[1], ul = Math.sqrt(ux * ux + uy * uy) || 1;
      ux /= ul; uy /= ul;
      miembro(b[2] - ux * 1.8, b[3] - uy * 1.8, b[2], b[3], gr[2] + .3, gr[2] + .3, cPuno);
      var hx = b[2] + ux * 1.6, hy = b[3] + uy * 1.6;
      px(hx, hy, cMano); px(hx + 1, hy, cMano); px(hx, hy + 1, cMano); px(hx + 1, hy + 1, cMano); px(hx + .5 + ux * 1.6, hy + .5 + uy * 1.6, cMano);
      return [hx, hy];
    }
    figura(x - ox, y - oy, 48, 92, function () {
      var hA = ella ? [-5, -55] : [-5.6, -55.6], hF = ella ? [4.2, -55] : [4.8, -55.6];
      if (ella) { pl(PELO_ELLA_ATRAS, P.y0); px(-7, -60, P.y1); px(-7, -59, P.y1); px(-6, -54, P.y1); px(-8, -52, P.y1); px(7, -60, P.y1); }
      manos.a = brazo(hA, mA, swe[0], OSCURO[swe[0]], P.s2);
      if (ella) {
        pl([-5, -31, -1.4, -31, -1.7, -7, -4.5, -7], P.y1);
        pl([1.2, -31, 4.8, -31, 4.5, -7, 1.6, -7], P.y1); pl([3.6, -30, 4.5, -30, 4.2, -9, 3.5, -9], P.y2);
        pl([-5.2, -8, -1.2, -8, -1, 0, -5.8, 0], P.b1); pl([1, -8, 5, -8, 7.6, -2.2, 7.6, 0, .8, 0], P.b1);
        pl([-5.8, -1, -1, -1, -1, 0, -5.8, 0], P.b0); pl([.8, -1, 7.6, -1, 7.6, 0, .8, 0], P.b0); px(2, -7, P.b3); px(-4, -7, P.b2);
        pl([-6.5, -45, 6.5, -45, 9, -31, -9, -31], P.n2);
        for (var k = -4; k <= 4; k += 4) pl([k - .4, -43, k + .4, -43, k * 1.35 + .5, -32, k * 1.35 - .5, -32], P.n1);
        pl([-9, -32.6, 9, -32.6, 9, -31, -9, -31], P.n3);
      } else {
        pl([-7.5, -36, -1, -36, -1.2, -4.5, -5.6, -4.5], P.n2);
        pl([.2, -36, 7.5, -36, 6.4, -4.5, 1.6, -4.5], P.n3); pl([5, -35, 6.6, -35, 5.9, -6, 4.9, -6], P.n4);
        px(3, -20, P.n2); px(4, -20, P.n2);
        pl([-8, -41, 8, -41, 7.6, -34.6, -7.6, -34.6], P.n3); pl([-8, -41, -4, -41, -4, -34.6, -7.6, -34.6], P.n2);
        pl([-8.2, -42, 8.2, -42, 8.2, -40.4, -8.2, -40.4], P.b1); px(3, -42, P.o6); px(3, -41, P.o6);
        pl([-6.4, -5, -.6, -5, -.4, 0, -6.8, 0], P.b1); pl([1, -5, 6.6, -5, 9.6, -2, 9.6, 0, .8, 0], P.b1);
        pl([-6.8, -1, -.4, -1, -.4, 0, -6.8, 0], P.b0); pl([.8, -1, 9.6, -1, 9.6, 0, .8, 0], P.b0); px(4, -4, P.b3); px(-4, -4, P.b2);
      }
      pl(ella ? CUELLO_ELLA : CUELLO_EL, P.s3);
      pl(ella ? [-2, -63, 2, -62.2, 2, -60.6, -2, -61] : [-2.6, -63.4, 2.6, -62.4, 2.6, -60.8, -2.6, -61.2], P.s2);
      pl(ella ? TORSO_ELLA : TORSO_EL, swe[1]);
      pl(ella ? SOMBRA_ELLA : SOMBRA_EL, swe[0]);
      if (ella) {
        pl([-3, -58.6, 3, -58.6, 2.8, -56.8, -2.8, -56.8], P.bl);
        [[-4, -52], [1, -54], [4, -50], [-2, -48], [3, -46], [-5, -46], [0, -50]].forEach(function (q) { px(q[0], q[1], P.bl); });
        pl([-6.2, -45.4, 6.2, -45.4, 6.2, -44, -6.2, -44], swe[0]);
      } else {
        pl([-3.4, -59, 3.4, -59, 3.2, -57.2, -3.2, -57.2], swe[0]);
        for (k = -7; k <= 7; k++) px(k, -50 + (k & 1), P.bl);
        [-6, -2, 2, 6].forEach(function (k) { px(k, -46, P.r3); });
        pl([-8.3, -42, 8.3, -42, 8.2, -40, -8.2, -40], swe[0]);
      }
      pl(CABEZA, P.s3);
      px(5, -67, P.s4); px(6, -67, P.s4);
      if (!ella) { pl(OREJA, P.s3); px(-4, -68, P.s2); px(-4, -67, P.s2); px(-3, -69, P.s4); }
      px(8, -66, P.s2);
      var ojos = o.ojos || 'abiertos';
      [[3, 1], [7, 0]].forEach(function (q) {
        var ex = q[0];
        if (ojos === 'felices') { px(ex - 1, -68, P.y0); px(ex, -69, P.y0); if (q[1]) px(ex + 1, -68, P.y0); }
        else if (ojos === 'cerrados') { px(ex - 1, -68, P.y0); px(ex, -68, P.y0); }
        else { px(ex, -69, P.y0); px(ex, -68, P.y0); if (q[1]) px(ex - 1, -69, P.y1); }
      });
      if (ella) { px(2, -72, P.y0); px(3, -73, P.y0); px(4, -72, P.y0); px(6, -73, P.y0); px(7, -73, P.y0); }
      else { px(2, -71, P.b1); px(3, -72, P.b1); px(4, -72, P.b1); px(6, -72, P.b1); px(7, -72, P.b1); }
      var boca = o.boca || 'sonrisa', labio = ella ? P.k1 : P.r1;
      if (boca === 'abierta') { px(5, -64, P.r1); px(6, -64, P.bl); px(7, -64, P.r1); px(5, -63, labio); px(6, -63, P.k3); px(7, -63, labio); }
      else if (boca === 'o') { px(6, -64, P.r1); px(6, -63, P.r1); px(7, -64, P.r1); px(7, -63, P.r1); }
      else { px(5, -64, P.s1); px(6, -63, labio); px(7, -64, P.s1); }
      if (o.rubor > .4) { px(0, -65, P.k3); px(1, -65, P.k3); px(7, -66, P.k3); }
      pl(ella ? PELO_ELLA : PELO_EL, ella ? P.y0 : P.b2);
      if (ella) { px(-3, -78, P.y1); px(-2, -79, P.y1); px(-1, -79, P.y1); px(-4, -76, P.y1); px(5, -78, P.y1); px(6, -77, P.y1); px(-3, -68, P.y1); px(-4, -65, P.y1); }
      else {
        pl([-7.2, -66.5, -7.4, -71, -5.6, -70, -5.8, -66.5], P.b1);
        px(-2, -78, P.b3); px(-1, -79, P.b3); px(0, -79, P.b3); px(1, -79, P.b3); px(2, -78, P.b3); px(3, -77, P.b3); px(5, -76, P.b3); px(-4, -76, P.b3); px(6, -75, P.b3);
      }
      if (ella) {
        for (k = 2; k <= 4; k++) { px(k, -71, P.y2); px(k, -66, P.y2); }
        for (k = -70; k <= -67; k++) { px(1, k, P.y2); px(5, k, P.y2); px(8, k, P.y2); }
        px(7, -71, P.y2); px(7, -66, P.y2); px(6, -70, P.y2);
        px(2, -70, P.n8);
      }
      manos.f = brazo(hF, mF, swe[1], swe[0], P.s3);
    }, true);
    var pecho = [x + d * 2, y - 50];
    if (o.corazonPecho) { brillo(pecho[0], pecho[1], 11 + rd(golpe(o.t || 0) * 2), .6, ROJIZO); corazonito(pecho[0], pecho[1], 0, o.corazonPecho, P.k4); }
    return { pecho: pecho, mF: [x + d * manos.f[0], y + manos.f[1]], mA: [x + d * manos.a[0], y + manos.a[1]], cabeza: [x + d * 2, y - 70] };
  }

  // ---------------------------------------------------------------- toma 1: la colina (portada, "La Navidad pasada" y "al día siguiente")
  function titulo(t) {
    var ancho = anchoTexto('LAST', 4), x = rd(108 - ancho / 2), cx = x;
    ['L', 'A', 'S', 'T'].forEach(function (ch, i) {
      var t0 = GOLPES1[i], w = anchoTexto(ch, 4);
      if (t >= t0 - .02) {
        var k = prog(t, t0 - .02, .22), dy = rd(-(1 - eBack(k)) * 40);
        letraGrande(ch, cx, 22 + dy, 4, [P.n8, P.bl, P.n6], P.r2, 3, true);
        polvo(t, t0 + .18, cx + w / 2, 22 + 40, i);
      }
      cx += w + 4;
    });
    var t5 = GOLPES1[4], s = 'CHRISTMAS', a2 = anchoTexto(s, 3), x2 = rd(108 - a2 / 2);
    Array.from(s).forEach(function (ch, i) {
      var t0 = t5 - .02 + i * .018, w = anchoTexto(ch, 3);
      if (t >= t0) {
        var k = prog(t, t0, .22), dy = rd(-(1 - eBack(k)) * 34);
        letraGrande(ch, x2, 70 + dy, 3, [P.r4, P.r3, P.r2], P.r1, 3, false);
      }
      x2 += w + 3;
    });
    if (t > t5 + .1) {
      var sub = 'un cuento en píxeles', ns = Math.floor((t - t5 - .1) / .015);
      texto(sub, 108 - anchoTexto(sub) / 2, 112, P.n7, 1, function (i) { return i < ns ? 0 : null; });
      chispa(108 - anchoTexto(sub) / 2 - 8, 117, Math.floor(t * 4) % 3, P.bl, P.o7);
      chispa(108 + anchoTexto(sub) / 2 + 7, 117, (Math.floor(t * 4) + 1) % 3, P.bl, P.o7);
    }
  }
  function letraGrande(ch, x, y, e, cols, sombraC, prof, nieve) {
    var w = anchoTexto(ch, e), h = 12 * e;
    figura(x - 2, y - 2, w + 4, h + prof + 4, function () {
      for (var p = prof; p >= 1; p--) texto(ch, 2, 2 + p, sombraC, e);
      texto(ch, 2, 2, function (fila) { return fila <= 3 ? cols[1] : fila >= 8 ? cols[2] : cols[0]; }, e);
      if (nieve) for (var i = 0; i < w; i++) { var c = TMP.d[(2 + 2 * e + 1) * TMP.w + 3 + i]; if (c) { pset(2 + i, 2 + 2 * e - 1, P.bl); if (azar(i * 1.3) > .5) pset(2 + i, 2 + 2 * e - 2, P.bl); } }
    }, P.n0);
  }
  function polvo(t, t0, x, y, sem) {
    var a = t - t0;
    if (a < 0 || a > .45) return;
    for (var i = 0; i < 8; i++) {
      var s = i < 4 ? -1 : 1, px = x + s * (6 + a * 40 * (.5 + azar(sem * 9 + i))), py = y - a * 30 * azar(sem * 5 + i) + a * a * 60;
      pset(rd(px), rd(py), a < .3 ? P.bl : P.n7);
    }
  }
  function pueblo(t, noche) {
    var x0 = X0(), sx = X1() - x0, n = Math.ceil(sx / 15);
    for (var i = 0; i < n; i++) {
      var x = x0 + i * 15 + rd(azar(i * 2.2) * 4), lado = (x < 70 || x > 190);
      if (!lado) continue;
      casita(x, 203 + rd(azar(i * 1.7) * 3), 9 + rd(azar(i * 3.1) * 4), 6 + rd(azar(i * 4.3) * 4), [P.n3, P.p2, P.b2, P.n4][i % 4], noche > .45, i * 5);
    }
  }
  function pinosFrente(yb) {
    pino(X0() + 6, yb, 70, [P.g0, P.g1, P.g2], P.e2);
    pino(X1() - 8, yb + 6, 64, [P.g0, P.g1, P.g2], P.e2);
  }
  function nubesRapidas(t, dia) {
    var x0 = X0(), sx = X1() - x0 + 140, sA = ALFA;
    if (dia < .08 || dia > .92) return;
    for (var i = 0; i < 4; i++) nube(x0 - 70 + mod(i * 97 + t * 85, sx), 46 + i * 27, 40 + i * 6, P.e3, P.e2);
    ALFA = sA;
  }
  var MUN = { x: 84, y: 230 }, MUNA = { x: 148, y: 230 }, ESC = 1.25;
  function colina(t) {
    var dia = prog(t, L[1].t + .5, 1.3);
    if (dia < .5) ponerPaleta(PAL.noche, PAL.amanecer, suave(dia * 2)); else ponerPaleta(PAL.amanecer, PAL.dia, suave(dia * 2 - 1));
    var pan = rd(150 * (1 - eInOut(prog(t, 18.3, 1.15)))), base = TY;
    cielo(Y0(), 205);
    TY = base + rd(pan * .25);
    estrellas(t, -130, 192, 3, 1 - dia * 2.2);
    if (dia > 0 && dia < 1) nubesRapidas(t, dia);
    TY = base + rd(pan * .5);
    if (dia < .75) { ALFA = 1 - prog(dia, .38, .35); luna(152, rd(62 + eIn(dia) * 170), 21, {}); ALFA = 1; }
    if (dia > .25) sol(44, rd(mezcla(225, 66, eOut(prog(dia, .25, .75)))), t);
    if (pan > 0) { TY = base + rd(pan * 1.3 - 195); titulo(t); }
    TY = base + rd(pan * .6);
    montes(184, 54, 1.7, P.m0, P.m2, P.e1, 46);
    TY = base + rd(pan * .8);
    montes(208, 16, 4.2, P.m1, P.e1, P.e0, 0);
    pueblo(t, 1 - dia);
    pinosFila(203, 4.4, 9, 20);
    TY = base + pan;
    suelo(222, .5, 2);
    brillosNieve(t, 228, 300, 1);
    var flip = prog(t, T.siguiente1 - .12, .24);
    letrero(30, 188, flip < .5 ? '24 DIC' : '25 DIC', flip);
    escenaColina(t);
    TY = base + rd(pan * 1.15);
    pinosFrente(388);
    TY = base;
    nevada(tau(t), .45, .25);
  }
  function escenaColina(t) {
    var lat = Math.floor(nNegra(t)) & 1, L1 = L[1].t;
    // --- muñeco
    var aD = -.55, cara = 'feliz', mira = 1, hueco = 0, sombreroS = 0, miraY = 0;
    if (t < L1) {
      var k1 = prog(t, T.te1 - .1, .3), k2 = prog(t, T.di1, .45);
      aD = k2 > 0 ? mezcla(2.8, PI2 + .35, eOut(k2)) : mezcla(-.55, 2.8, eOut(k1));
    } else {
      if (t > T.lo1 - .1 && t < T.regalaste1 + .1) cara = 'sorpresa';
      if (t >= T.regalaste1 + .1) { cara = 'triste'; miraY = 1; }
      if (t >= T.regalaste1 + .15) hueco = 1;
      sombreroS = brinco(t, T.regalaste1 + .1, .45, 5);
    }
    var m = muneco({ x: MUN.x, y: MUN.y, s: ESC, dir: 1, cara: cara, aD: aD, mira: mira, miraY: miraY, hueco: hueco, bob: 0,
      parpadea: parpadea(t, 0), saltoSombrero: sombreroS, rubor: t < L1 ? prog(t, T.di1, .4) * .6 : 0, t: t });
    if (hueco && t < T.regalaste1 + .35) { var sA = ALFA; ALFA = 1 - prog(t, T.regalaste1 + .15, .2); disco(m.pecho[0], m.pecho[1], 6, P.bl); ALFA = sA; }
    // --- muñeca (se va con el reno después de regalarle el corazón)
    var sale = 0, dirA = t < T.lo1 - .25 ? -1 : 1, aI = -.55, aDa = -.55;
    if (t < L1) aI = mezcla(-.55, .25, eOut(prog(t, T.di1 + .18, .3)));
    else if (t < T.lo1) { aI = 2.6; aDa = 2.6; }
    else if (t < T.regalaste1 + .5) { aI = -.55; aDa = mezcla(2.6, .3, eOut(prog(t, T.lo1, .25))); }
    var ax = MUNA.x + rd(eIn(sale) * 120);
    var mm = muneco({ x: ax, y: MUNA.y, s: ESC, chica: true, dir: dirA, aI: aI, aD: aDa, bob: 0,
      rubor: t < L1 ? prog(t, T.di1 + .2, .3) : .5, parpadea: parpadea(t, 1.3), cara: t > T.regalaste1 && t < T.regalaste1 + .7 ? 'cerrados' : 'feliz', t: t });
    // --- reno
    var renoX = null, renoDir = -1, paso = 0;
    if (t > T.siguiente1 + .1) {
      var entra = prog(t, T.siguiente1 + .15, 1.0);
      renoX = mezcla(256, 198, eOut(entra)); paso = entra < 1 ? t * 9 : 0;
    }
    var tieneNariz = t >= T.regalaste1 + .5;
    var rn = renoX !== null ? reno({ x: renoX, y: 230, dir: renoDir, paso: paso, nariz: tieneNariz ? 'corazon' : 'negra', salto: brinco(t, T.regalaste1 + .5, .4, 4), t: t, contento: tieneNariz }) : null;
    if (tieneNariz && rn) corazonesSuben(t, T.regalaste1 + .55, rn.nariz[0], rn.nariz[1] - 4, 4, 31, P.k3);
    // --- el corazón
    var hc = null, hs = 4;
    if (t < L1) {
      if (t >= T.te1 - .05) {
        var pecho = m.pecho, mano = m.mD, k3 = eOut(prog(t, T.di1, .45));
        hc = [mezcla(pecho[0], mano[0] + 3, k3), mezcla(pecho[1] - 1, mano[1] - 4, k3)];
        hs = 3 + prog(t, T.te1 - .05, .4) * 1.5;
      }
    } else if (t < T.regalaste1) {
      hc = t < T.lo1 ? [mm.pecho[0], mm.pecho[1] - 2] : [mezcla(mm.pecho[0], mm.mD[0] + 3, eOut(prog(t, T.lo1, .25))), mezcla(mm.pecho[1] - 2, mm.mD[1] - 4, eOut(prog(t, T.lo1, .25)))];
      hs = 4;
    } else if (!tieneNariz && rn) {
      var u = eInOut(prog(t, T.regalaste1, .5)), desde = [mm.mD[0] + 3, mm.mD[1] - 4];
      hc = [mezcla(desde[0], rn.nariz[0], u), mezcla(desde[1], rn.nariz[1], u) - Math.sin(u * Math.PI) * 14]; hs = 4 - u * 2;
    }
    if (hc) {
      brillo(hc[0], hc[1], 16 + rd(golpe(t) * 5), .85, ROJIZO);
      corazon(hc[0], hc[1], hs + golpe(t) * .6, ROJO());
    }
  }

  // ---------------------------------------------------------------- toma 2: primer plano de los dos muñecos ("corazón")
  function bokeh(t, n, sem, c, rmax) {
    var x0 = X0(), sx = X1() - x0, y0 = Y0(), sy = Y1() - y0, sA = ALFA;
    for (var i = 0; i < n; i++) {
      ALFA = .25 + azar(sem + i * 1.1) * .25;
      disco(x0 + mod(azar(sem + i) * sx + t * 3 * (azar(i) - .5), sx), y0 + mod(azar(sem + i * 2) * sy - t * 4, sy), 2 + rd(azar(sem + i * 3) * rmax), c);
    }
    ALFA = sA;
  }
  function primerPlano1(t) {
    ponerPaleta(PAL.noche);
    cielo(Y0(), Y1());
    estrellas(t, Y0(), Y1(), 9, 1);
    bokeh(t, 14, 3, P.n6, 5);
    var a = t - T.corazon1 + .1;
    brillo(114, 140, 100, .95, ROJIZO);
    caraGrande({ x: 24, y: 168, r: 60, dir: 1, cara: 'enamorado', rubor: .6, mira: 1 });
    caraGrande({ x: 198, y: 182, r: 50, dir: -1, chica: true, cara: a > .28 ? 'enamorado' : 'feliz', rubor: lim(a * 3, .3, 1), mira: -1 });
    var s = 13 + golpe(t) * 2.5 + eBack(prog(a, 0, .3)) * 3;
    for (var i = 0; i < 10; i++) {
      var an = i / 10 * PI2 + t * 1.6, rr = 30 + Math.sin(t * 3 + i) * 4;
      chispa(114 + Math.cos(an) * rr, 140 + Math.sin(an) * rr * .8, (Math.floor(t * 8) + i) % 3, P.bl, P.k3);
    }
    corazon(114, 140, s, ROJO());
    corazonesSuben(t, T.corazon1 + .1, 114, 120, 7, 17, P.k3);
  }

  // ---------------------------------------------------------------- toma 3: primer plano triste (hueco en el pecho y una lágrima)
  function triste1(t) {
    ponerPaleta(PAL.nublado);
    cielo(Y0(), 300);
    montes(268, 40, 2.2, P.m0, P.m2, P.e1, 26);
    pinosFila(292, 9.1, 7, 26, [P.g1, P.g2, P.g3], P.e2);
    suelo(300, 1, 2);
    esfera(108, 392, 82, [P.e0, P.e1, P.e2, P.e3, P.bl]);
    corazon(112, 340, 15, [P.n0, P.n1, P.n1, P.n2, P.n2]);
    linea(104, 330, 100, 322, P.n1); linea(100, 322, 103, 316, P.n1); linea(120, 348, 126, 354, P.n1);
    rect(48, 300, 120, 7, P.r3); for (var i = 50; i < 166; i += 5) rect(i, 302, 2, 3, P.bl);
    caraGrande({ x: 108, y: 200, r: 66, dir: 1, cara: 'triste', mira: 1, miraY: 1, lagrima: prog(t, T.regalaste1 + 1.25, 1.0) });
    nevada(tau(t) * .6, .35, .2);
  }

  // ---------------------------------------------------------------- toma 4: "Este año" (la luna llora) y "se lo daré a alguien especial"
  var LUNA4 = { x: 160, y: 64, r: 30 }, MUN4 = { x: 90, y: 230 }, CAJA4 = { x: 112, y: 214 };
  var VUELO_A = [-60, 20, 20, 40, 70, 222, 116, 222], VUELO_B = [116, 222, 170, 215, 80, 60, 300, -40];
  function colinaLluvia(t) {
    var calma = prog(t, T.lagrimas1 + .15, .9);
    ponerPaleta(PAL.lluvia, PAL.calma, suave(calma));
    cielo(Y0(), 210);
    estrellas(t, -130, 172, 5, calma);
    var R = rampasFuego();
    fuegoArtificio(t, T.anio1, 40, 150, R[0], 14, 15, 1);
    fuegoArtificio(t, T.anio1 + .3, 190, 138, R[1], 14, 13, 2);
    fuegoArtificio(t, T.anio1 + .62, 70, 120, R[2], 12, 12, 3);
    luna(LUNA4.x, LUNA4.y, LUNA4.r, { cara: t < T.lagrimas1 + .3 ? 'llora' : 'sonrie', t: t });
    montes(186, 46, 2.9, P.m0, P.m2, P.e1, 40);
    montes(208, 16, 6.1, P.m1, P.e1, P.e0, 0);
    pinosFila(202, 7.3, 9, 20);
    suelo(222, 2.2, 2);
    brillosNieve(t, 228, 300, 4);
    var k26 = prog(t, L[2].t - .05, .3);
    if (k26 > 0) letrero(30, 188 - rd((1 - eBack(k26)) * 50), '2026', 0);
    // el muñeco: se derrite con la lluvia de lágrimas, abre el paraguas, arma un corazón nuevo y se despide
    var der = .36 * suave(prog(t, 28.7, 1.6));
    var tieneP = t >= T.para1 - .05 && t < L[3].t - .1, abre = eOut(prog(t, T.salvarme1, .28)) * (1 - prog(t, L[3].t - .35, .2));
    var aD = -.55, aI = -.55, cara = 'triste', miraY = -1, mira = 1;
    if (tieneP) aD = mezcla(-.55, 1.35, eOut(prog(t, T.para1 - .05, .25)));
    var junta = prog(t, L[3].t - .05, .3);
    if (t >= L[3].t - .05) { aD = mezcla(-.55, 1.0, eOut(junta)); aI = mezcla(-.55, 1.0, eOut(junta)); }
    if (t >= T.dare1 + .3) { aI = mezcla(1.0, -.55, eOut(prog(t, T.dare1 + .3, .3))); aD = mezcla(1.0, .3, eOut(prog(t, T.dare1 + .3, .3))); }
    if (t > T.lagrimas1 + .25) { cara = 'feliz'; miraY = -1; }
    if (t > T.dare1 - .05 && t < T.dare1 + .45) cara = 'cerrados';
    if (t > T.alguien1 + .55) { aD = .9 + Math.sin(t * 7) * .35; miraY = -1; mira = 1; }
    var m = muneco({ x: MUN4.x, y: MUN4.y, s: ESC, dir: 1, cara: cara, aD: aD, aI: aI, hueco: 1, derrite: der, miraY: miraY, mira: mira, parpadea: parpadea(t, .6),
      lagrima: t < T.lagrimas1 ? prog(t, 28.0, 1.0) : 0, rubor: t > T.dare1 ? .5 : 0, t: t });
    // paraguas
    var can = null;
    if (tieneP) {
      var hx = m.mD[0], hy = m.mD[1], cx = hx, cy = m.cabeza[1] - 33;
      can = { x: cx, y: cy, r: 26, k: abre };
      paraguas(cx, cy, 26, abre, hx, hy);
    } else if (t >= L[3].t - .1) paraguas(62, 198, 26, 0, 62, 228);
    lluviaLagrimas(t, can);
    // corazón nuevo hecho de nieve
    var centro = [MUN4.x + 1, m.cabeza[1] - 42];
    if (t >= L[3].t - .05 && t < T.dare1 + .05) remolino(t, centro, prog(t, L[3].t - .05, T.dare1 - L[3].t + .05));
    var hc = null, hs = 5;
    if (t >= T.dare1) {
      var baja = eInOut(prog(t, T.a1, .26));
      hc = [mezcla(centro[0], CAJA4.x + 6, baja), mezcla(centro[1], CAJA4.y - 4, baja) - Math.sin(baja * Math.PI) * 10];
      hs = mezcla(5 + eBack(prog(t, T.dare1, .3)) * 1.5, 3, baja);
      if (t < T.dare1 + .25) { var sA = ALFA; ALFA = 1 - prog(t, T.dare1, .25); disco(centro[0], centro[1], rd(4 + prog(t, T.dare1, .25) * 14), P.bl); ALFA = sA; }
    }
    // la caja y el trineo
    var conCaja = t > T.a1 - .1, recogida = t >= 33.2;
    if (conCaja && !recogida) {
      var pop = eBack(prog(t, T.a1 - .1, .2));
      caja(CAJA4.x, CAJA4.y + rd((1 - pop) * 8), 12, 10, t < T.alguien1 ? 1 : 1 - prog(t, T.alguien1, .1));
    }
    if (hc && t < T.alguien1 + .05) { brillo(hc[0], hc[1], 16 + rd(golpe(t) * 4), .9, ROJIZO); corazon(hc[0], hc[1], hs, ROJO()); }
    if (t >= 32.62 && t < 34.4) {
      var enA = t < 33.2, u = enA ? prog(t, 32.62, .58) : prog(t, 33.2, 1.16), cur = enA ? VUELO_A : VUELO_B;
      if (enA) u = eOut(u); else u = eIn(u) * .35 + u * .65;
      var p = bez(cur, u), p2 = bez(cur, Math.min(1, u + .02)), vx = p2[0] - p[0], vy = p2[1] - p[1];
      if (Math.abs(vx) + Math.abs(vy) < .01) { vx = 1; vy = 0; }
      for (var s = 1; s <= 12 && !enA; s++) {
        var q = bez(cur, Math.max(0, u - s * .022));
        chispa(q[0] + (azar(s + Math.floor(t * 10)) - .5) * 4, q[1] - 8 + (azar(s * 3) - .5) * 4, (s + Math.floor(t * 12)) % 3, P.bl, s < 6 ? P.o7 : P.o6);
      }
      var sil = function (px, py, c) { var dx = px - LUNA4.x, dy = py - LUNA4.y; return dx * dx + dy * dy <= (LUNA4.r + 1) * (LUNA4.r + 1) ? P.n0 : c; };
      trineoConReno(t, p[0], p[1], vx, vy, recogida, sil);
    }
    if (t > T.lagrimas1 + .1) nevada(tau(t), .35 * calma, .2);
  }
  function paraguas(cx, cy, r, abierto, mx, my) {
    linea(mx, my, cx, cy, P.y1); linea(mx, my + 1, mx - 2, my + 3, P.y1); pset(mx - 3, my + 2, P.y1);
    if (abierto < .12) {
      poligono([cx - 2, cy + 4, cx + .5, cy - 18, cx + 3, cy + 4], P.r3);
      linea(cx, cy - 18, cx, cy + 3, P.r2);
      return;
    }
    var rr = Math.max(3, r * abierto), alto = rr * .78;
    campo(cx - rr - 1, cy - alto - 2, cx + rr + 2, cy + 4, function (x, y, px, py) {
      var dx = px - cx, dy = py - cy;
      if (dy > 0) { var fest = Math.abs(Math.sin((dx / rr) * Math.PI * 2.5)); return dy <= 2 && dy < 1 + fest * 2.2 && Math.abs(dx) <= rr ? (Math.floor((Math.atan2(dy - 6, dx) + 4) * 3) & 1 ? P.r2 : P.r3) : 0; }
      var e = (dx * dx) / (rr * rr) + (dy * dy) / (alto * alto);
      if (e > 1) return 0;
      var panel = Math.floor((Math.atan2(-dy + 2, dx) / Math.PI) * 5);
      if (e > .82 && dy > -3) return P.r1;
      return panel & 1 ? (dx < -rr * .3 && dy < -alto * .4 ? P.r4 : P.r3) : P.r2;
    });
    pset(cx, cy - rd(alto) - 1, P.o6); pset(cx, cy - rd(alto) - 2, P.o6);
  }
  function lluviaLagrimas(t, can) {
    var k = prog(t, 28.3, .5);
    if (k <= 0) return;
    var nieve = prog(t, T.lagrimas1 + .05, .55), tt = tau(t), x0 = X0(), sx = X1() - x0, y0 = Y0(), sy = Y1() - y0, n = Math.floor(sx * sy / 480);
    var sA = ALFA;
    for (var i = 0; i < n; i++) {
      if (azar(i * 3.7) > k) continue;
      var v = 150 + azar(i) * 60, x = x0 + Math.floor(mod(azar(i * 1.3) * sx + tt * 18, sx)), y = y0 + Math.floor(mod(azar(i * 2.1) * sy + tt * v, sy));
      if (can && can.k > .5 && Math.abs(x - can.x) < can.r - 1) {
        var surf = can.y - Math.sqrt(Math.max(0, can.r * can.r - (x - can.x) * (x - can.x))) * .78;
        if (y > surf) {
          var dt = (y - surf) / v;
          if (dt < .55 && nieve < 1) {
            var bx = x + (azar(i * 5) - .5) * 60 * dt, by = surf - 80 * dt + 200 * dt * dt;
            ALFA = sA * (1 - nieve);
            if (dt < .04) { pset(x - 1, rd(surf) - 1, P.n8); pset(x + 1, rd(surf) - 1, P.n8); }
            else copo(rd(bx), rd(by), Math.floor(tt * 6 + i));
          }
          continue;
        }
      }
      ALFA = sA * (1 - nieve);
      if (ALFA > 0) { linea(x, y, x - 1, y - 4, P.n6); pset(x, y, P.n8); }
    }
    ALFA = sA;
  }
  function remolino(t, centro, k) {
    for (var i = 0; i < 26; i++) {
      var a0 = azar(i * 2.7) * PI2, r0 = 40 + azar(i * 1.9) * 60, kk = eIn(lim(k * 1.15 - azar(i * 4.4) * .15, 0, 1));
      var an = a0 + kk * 5, rr = r0 * (1 - kk);
      var x = centro[0] + Math.cos(an) * rr, y = centro[1] + Math.sin(an) * rr * .7;
      if (i % 3 === 0) copo(rd(x), rd(y), Math.floor(t * 8 + i)); else chispa(x, y, (Math.floor(t * 10) + i) % 2, P.bl, P.n7);
    }
    brillo(centro[0], centro[1], 10 + k * 16, .8 * k, CLARO);
  }

  // ---------------------------------------------------------------- toma 5: la caja cae del cielo (un tramo por golpe del redoble)
  function camaraCaida(t) {
    var Pc = [-1000, -790, -570, -350, -160, 0], cam = Pc[0];
    for (var i = 0; i < 5; i++) if (t >= GOLPES2[i]) cam = mezcla(Pc[i], Pc[i + 1], eOut(prog(t, GOLPES2[i], i < 4 ? .36 : .24)));
    return cam;
  }
  function caida(t) {
    var cam = camaraCaida(t), k = prog(cam, -1000, 1000);
    ponerPaleta(PAL.noche, PAL.plaza, k);
    var base = TY;
    cielo(Y0(), Y1());
    TY = base - rd(cam);
    estrellas(t, -1200, -560, 21, 1);
    aurora(t, -1010);
    var ts = t - GOLPES2[0];
    trineoConReno(t, 120 + ts * 90, -930 - ts * 70, 1, -.6, false, null);
    var sA = ALFA;
    for (var i = 0; i < 9; i++) { var cxn = X0() - 60 + mod(i * 61 + t * 10, X1() - X0() + 120); nube(cxn, -600 + (i % 3) * 22, 50 + (i % 4) * 9, P.e3, P.e2); }
    montes(-290, 74, 3.7, P.m0, P.m2, P.e1, 60);
    montes(-150, 30, 8.2, P.m1, P.e1, P.e0, 10);
    for (i = 0; i < 4; i++) pinosFila(-100 + i * 26, 30 + i * 7, 10, 30, [P.g0, P.g1, P.g2], P.e1);
    cabanaTecho(t);
    TY = base;
    ALFA = sA;
    // la caja (con el corazón brillando adentro) siempre cerca del centro, girando un poco
    var bx = 108 + Math.sin(t * 6) * 6, by = 150, entra = prog(t, GOLPES2[4] + .06, .22);
    var chim = [140, 196 - cam];
    bx = mezcla(bx, chim[0], eIn(entra)); by = mezcla(by, chim[1] - 6, eIn(entra));
    var surge = 0;
    GOLPES2.forEach(function (g) { surge = Math.max(surge, 1 - prog(t, g, .32)); });
    if (surge > 0 && entra === 0) for (i = 0; i < 18; i++) { var lx = 70 + azar(i * 3.3) * 76, ly = by - 20 - azar(i * 5.1) * 70 + mod(t * 300 + i * 30, 40); ALFA = surge * .8; linea(lx, ly, lx, ly + 6 + azar(i) * 8, P.n7); }
    ALFA = sA;
    if (entra < 1) {
      brillo(bx, by, 26, .7, ROJIZO);
      caja(bx - 8, by - 6, 16, 13, 0, P.r3);
    }
    if (t > GOLPES2[4] + .24) humoPuf(t, GOLPES2[4] + .26, chim[0], chim[1] - 4);
  }
  function aurora(t, y0) {
    var x0 = X0(), x1 = X1(), sA = ALFA;
    for (var x = x0; x < x1; x++) {
      var c1 = y0 + 40 + Math.sin(x * .028 + t * .9) * 18 + Math.sin(x * .07 + t * .4) * 8;
      for (var j = 0; j < 46; j++) {
        var y = rd(c1 - j), a = (1 - j / 46) * (.55 + Math.sin(x * .05 + t) * .25);
        if (bayF(x, y) < a) pset(x, y, j < 8 ? P.g5 : j < 22 ? P.g4 : j < 36 ? P.g3 : P.k1);
      }
    }
    ALFA = sA;
  }
  function cabanaTecho(t) {
    var x0 = X0(), x1 = X1();
    rect(x0, 300, x1 - x0, 140, P.b2);
    for (var y = 302; y < 440; y += 7) rect(x0, y, x1 - x0, 1, P.b1);
    rect(60, 320, 30, 26, P.b0); rect(62, 322, 26, 22, P.o6); rect(74, 322, 2, 22, P.b1); rect(62, 332, 26, 2, P.b1);
    brillo(75, 333, 34, .7, CALIDO);
    poligono([x0 - 10, 304, 108, 200, x1 + 10, 304], P.b1);
    poligono([x0 - 10, 300, 108, 196, x1 + 10, 300, x1 + 10, 296, 108, 192, x0 - 10, 296], P.e3);
    rect(132, 186, 16, 40, P.r2); for (var j = 188; j < 226; j += 4) rect(132, j, 16, 1, P.r1);
    rect(130, 182, 20, 5, P.y2); rect(130, 180, 20, 2, P.e3);
    humo(t, 140, 176, 3);
  }
  function humo(t, x, y, n) {
    var sA = ALFA;
    for (var i = 0; i < n * 3; i++) {
      var a = mod(t * .7 + i / (n * 3), 1);
      ALFA = sA * (1 - a) * .8;
      disco(rd(x + Math.sin(a * 6 + i) * 4 + a * 14), rd(y - a * 40), rd(2 + a * 5), a < .4 ? P.y4 : P.y3);
    }
    ALFA = sA;
  }
  function humoPuf(t, t0, x, y) {
    var a = t - t0, sA = ALFA;
    if (a < 0 || a > .8) return;
    ALFA = sA * (1 - a / .8);
    for (var i = 0; i < 7; i++) disco(rd(x + (azar(i) - .5) * 26 * (a + .3)), rd(y - a * 26 - azar(i * 2) * 8), rd(3 + a * 8), i & 1 ? P.y2 : P.y3);
    ALFA = sA;
  }

  // ---------------------------------------------------------------- toma 6: la cabaña ("te di mi corazón", segundo coro)
  function paredTablones(yTop, yBot) {
    var x0 = X0(), x1 = X1();
    for (var y = yTop; y < yBot; y++) {
      var fila = Math.floor((y - 2) / 8), dentro = mod(y - 2, 8);
      for (var x = x0; x < x1; x++) {
        var junta = mod(x + fila * 23, 52) === 0;
        pset(x, y, dentro === 0 || junta ? P.b1 : dentro === 1 ? P.b3 : (fila & 1 ? P.b2 : (bayF(x, y) < .5 ? P.b2 : P.b3)));
      }
    }
  }
  function ventanaNoche(t, x, y, w, h) {
    rect(x - 3, y - 3, w + 6, h + 6, P.b1); rect(x - 2, y - 2, w + 4, h + 4, P.b4);
    var sC = CLIP; recorte(x, y, w, h);
    var sTY = TY;
    cielo(y - 10, y + h + 10);
    estrellas(t, y, y + h, 31, 1);
    luna(x + w - 12, y + 12, 6, { halo: .5 });
    montes(y + h - 8, 18, 5.1, P.m0, P.m2, P.e1, 10);
    pinosFila(y + h + 2, 12.2, 5, 16);
    nevada(t, .7, .2);
    CLIP = sC; TY = sTY;
    rect(x + (w >> 1) - 1, y, 2, h, P.b1); rect(x, y + (h >> 1) - 1, w, 2, P.b1);
    for (var i = 0; i < 9; i++) { pset(x + i, y + h - 1 - (i >> 1), P.e3); pset(x + w - 1 - i, y + h - 1 - (i >> 1), P.e3); }
    rect(x - 5, y + h + 3, w + 10, 4, P.b3); rect(x - 5, y + h + 3, w + 10, 1, P.b4);
  }
  function guirnalda(t, y0) {
    var x0 = X0(), x1 = X1(), cols = [P.r3, P.o6, P.g4, P.n5, P.k3], nb = Math.floor(nNegra(t));
    for (var x = x0; x < x1; x++) {
      var y = rd(y0 + Math.abs(Math.sin(x * .055)) * 7);
      pset(x, y, P.g2); pset(x, y + 1, P.g3); pset(x, y + 2, P.g2); if (x & 1) pset(x, y - 1, P.g3);
    }
    for (x = x0 - mod(x0, 12); x < x1; x += 12) {
      var yy = rd(y0 + Math.abs(Math.sin(x * .055)) * 7) + 3, c = cols[mod(x / 12 + nb, cols.length)];
      brillo(x, yy + 1, 7, .5, c === P.r3 ? ROJIZO : CALIDO);
      rect(x, yy, 2, 3, c); pset(x, yy, CLARO[c]);
    }
  }
  function llamas(t, x, y, w, h) {
    var tq = Math.floor(t * 12);
    for (var i = 0; i < w; i++) {
      var alto = h * (.45 + .35 * Math.sin(i * .5 + tq * 1.7) * .5 + .3 * azar(i * 1.3 + tq * .37)) * (1 - Math.pow((i - w / 2) / (w / 2), 2) * .6);
      for (var j = 0; j < alto; j++) {
        var f = j / alto;
        pset(x + i, y - j, f < .25 ? P.o8 : f < .45 ? P.o7 : f < .65 ? P.o6 : f < .85 ? P.r5 : P.r4);
      }
    }
  }
  function chimenea(t) {
    rect(138, 112, 80, 120, P.y2);
    for (var y = 112; y < 232; y += 8) {
      rect(138, y, 80, 1, P.y1);
      for (var x = 138 + ((y / 8) & 1 ? 0 : 7); x < 218; x += 14) { rect(x, y, 1, 8, P.y1); rect(x + 1, y + 1, 4, 1, P.y3); }
    }
    rect(134, 106, 88, 7, P.b2); rect(134, 106, 88, 1, P.b4); rect(134, 112, 88, 1, P.b0);
    rect(152, 150, 52, 82, P.r0);
    for (var i = 0; i < 5; i++) { pset(152 + i, 150 + 4 - i, P.y2); pset(203 - i, 150 + 4 - i, P.y2); }
    rect(156, 220, 44, 5, P.b2); rect(160, 216, 36, 4, P.b3);
    llamas(t, 158, 218, 40, 40);
    brillo(178, 205, 120, .62, CALIDO);
    [[160, P.r3], [190, P.g3]].forEach(function (s) {
      rect(s[0], 114, 8, 12, s[1]); rect(s[0] - 4, 122, 8, 6, s[1]); rect(s[0], 114, 8, 3, P.bl); pset(s[0] + 3, 119, P.bl); pset(s[0] + 5, 122, P.bl);
    });
  }
  function arbolNavidad(t, x, top, base, encendidoDesde) {
    var alto = base - top, pisos = 5, nb = Math.floor(nNegra(t)), cols = [P.r3, P.o6, P.n6, P.k3, P.g5];
    rect(x - 2, base - 6, 5, 7, P.b1);
    for (var i = 0; i < pisos; i++) {
      var y0 = top + rd(i * alto * .18), h = rd(alto * .3), ancho = alto * (.25 + i * .12);
      for (var j = 0; j < h; j++) {
        var y = y0 + j, hw = rd(ancho / 2 * (j + 1) / h);
        for (var k = -hw; k <= hw; k++) {
          if (j === h - 1 && (k & 1)) continue;
          pset(x + k, y, k < -hw / 3 ? P.g3 : k > hw / 3 ? P.g1 : P.g2);
        }
      }
      linea(x - ancho * .45, y0 + h * .55, x + ancho * .45, y0 + h * .85, P.o6);
      var pisoDesdeAbajo = pisos - 1 - i;
      for (k = 0; k < 3 + i; k++) {
        var bx = x + rd((azar(i * 10 + k) - .5) * ancho * .8), by = y0 + rd(h * (.35 + azar(i * 7 + k) * .55));
        var enc = encendidoDesde === undefined || t >= encendidoDesde + pisoDesdeAbajo * NEGRA / 2;
        var c = enc ? cols[mod(k + i + nb, cols.length)] : P.y2;
        if (enc) brillo(bx, by, 5, .5, CALIDO);
        rect(bx, by, 2, 2, c); if (enc) pset(bx, by, CLARO[c]);
      }
    }
  }
  function piso(y0) {
    var x0 = X0(), x1 = X1();
    for (var y = y0; y < Y1(); y++) {
      var fila = Math.floor((y - y0) / 6), dentro = (y - y0) % 6;
      for (var x = x0; x < x1; x++) pset(x, y, dentro === 0 || mod(x + fila * 31, 47) === 0 ? P.b1 : (fila & 1 ? P.b2 : P.b3));
    }
    tenir(x0, y0, x1, y0 + 8, function (x, y, px, py, c) { return bayF(px, py) < (1 - (py - y0) / 8) * .8 ? OSCURO[c] : 0; });
  }
  function regalos(x, y) {
    caja(x, y, 10, 8, 0, P.n5); caja(x + 13, y + 2, 8, 6, 0, P.g3); caja(x + 5, y - 7, 7, 6, 0, P.k2);
  }
  var EL = { x: 86, y: 240 }, ELLA = { x: 132, y: 240 };
  function cabana(t) {
    ponerPaleta(PAL.noche);
    paredTablones(Y0(), 232);
    ventanaNoche(t, 84, 46, 52, 54);
    guirnalda(t, 24);
    chimenea(t);
    arbolNavidad(t, 32, 104, 232);
    regalos(14, 222);
    piso(232);
    elipse(108, 248, 72, 11, P.r1); elipse(108, 248, 68, 9, P.r2);
    for (var i = 0; i < 24; i++) { var an = i / 24 * PI2; pset(rd(108 + Math.cos(an) * 62), rd(248 + Math.sin(an) * 7), P.o6); }
    // la caja sale por la chimenea, él la recoge, la abre y le da el corazón
    var vuelo = prog(t, L[4].t - .05, .5), aterriza = brinco(t, L[4].t + .45, .18, 4);
    var bx, by, enManos = t >= T.navidad2;
    if (!enManos) { var u = eOut(vuelo); bx = mezcla(172, 106, u); by = mezcla(206, 236, u) - Math.sin(u * Math.PI) * 30 - aterriza; }
    var lat = Math.floor(nNegra(t)) & 1;
    var sorpresa = t > L[4].t + .1 && t < T.navidad2 + .1;
    var abre = prog(t, T.te2, .3), da = eOut(prog(t, T.di2, .5));
    var mFel = enManos ? [mezcla(9, 12, prog(t, T.navidad2, .4)), mezcla(-38, -44, prog(t, T.navidad2, .4))] : [6.5, -36];
    var el = persona({ x: EL.x, y: EL.y, dir: 1, quien: 'el', mF: mFel, mA: enManos ? [8, -42] : [-6.5, -36], boca: sorpresa ? 'o' : 'sonrisa', ojos: parpadea(t, .2) ? 'cerrados' : 'abiertos', salto: 0, rubor: t > T.corazon2 ? 1 : 0, t: t });
    var ellaRubor = prog(t, T.corazon2, .2), ellaManos = t > T.di2 + .1;
    var ella = persona({ x: ELLA.x, y: ELLA.y, dir: -1, quien: 'ella', mF: ellaManos ? (t > T.corazon2 + .05 ? [6, -64] : [12, -45]) : [6.5, -36], mA: t > T.corazon2 + .05 ? [0, -64] : [-6.5, -36],
      boca: t > T.corazon2 ? 'abierta' : 'sonrisa', ojos: t > T.corazon2 + .25 ? 'felices' : (parpadea(t, 2.2) ? 'cerrados' : 'abiertos'), rubor: ellaRubor, salto: t > T.corazon2 + .1 ? brinco(t, T.corazon2 + .1, .45, 2) : 0, t: t });
    if (enManos) { bx = el.mF[0] - 2; by = el.mF[1] + 2; }
    if (t < T.corazon2 + .4) caja(bx - 6, by - 6, 12, 10, abre, P.r3);
    if (abre > 0 && t < T.corazon2 + .4) {
      var sA = ALFA; ALFA = sA * (1 - prog(t, T.corazon2, .35));
      for (i = 0; i < 7; i++) { var a = -Math.PI / 2 + (i - 3) * .22; linea(bx, by - 8, bx + Math.cos(a) * 30, by - 8 + Math.sin(a) * 30, i & 1 ? P.o7 : P.o8); }
      ALFA = sA;
    }
    if (abre > 0) {
      var sube = eOut(prog(t, T.te2, .28)), hx = mezcla(bx, bx, sube), hy = mezcla(by - 6, by - 22, sube);
      hx = mezcla(hx, 117, da); hy = mezcla(hy, 190, da);
      var s = 3.5 + sube * 1.5 + eBack(prog(t, T.corazon2, .3)) * 2.5 + golpe(t) * .6;
      brillo(hx, hy, 18 + s * 2, .9, ROJIZO);
      corazon(hx, hy, s, ROJO());
      if (t > T.corazon2) corazonesSuben(t, T.corazon2, 117, 182, 6, 51, P.k3);
    }
    humoPuf(t, L[4].t - .05, 176, 196);
  }

  // ---------------------------------------------------------------- primeros planos de él y de ella
  // Cara de frente con anatomía: cráneo, sienes, pómulos y una quijada que se angosta hasta la barbilla; orejas; cuello con
  // la sombra de la quijada; ojos de almendra (blanco, iris, pupila, brillos, párpados y pestañas); cejas que se adelgazan;
  // nariz con puente, punta y fosas; labios; luz de arriba a la izquierda (el lado derecho de la cara queda en sombra).
  // Ella: pelo largo casi negro con fleco de cortina y lentes redondos. Él: pelo castaño corto peinado de lado.
  function caraPersona(o) {
    var cx = rd(o.x), cy = rd(o.y), ella = o.quien === 'ella', t = o.t, Rr = 44, yT = cy - 64, h = 120, yC = yT + h;
    var k;
    var swe = ella ? [P.r2, P.r3, P.r4] : [P.g2, P.g3, P.g4], pelo = ella ? P.y0 : P.b2, peloL = ella ? P.y1 : P.b3, peloO = ella ? P.n0 : P.b1;
    function ancho(py, extra) {
      var v = (py + .5 - yT) / h, R = Rr + (extra || 0);
      if (v < -.12 || v > 1) return -1;
      if (v < .44) { var q = (.44 - v) / (.44 + (extra || 0) / h); return q > 1 ? -1 : R * Math.sqrt(1 - q * q); }
      if (v < .6) return R;
      var k = (v - .6) / .4, w = R * (1 - .56 * Math.pow(k, 1.45));
      if (v > .93) w *= .45 + .55 * Math.sqrt(Math.max(0, 1 - Math.pow((v - .93) / .07, 2)));
      return w;
    }
    function dentro(px, py) { var w = ancho(py); return w >= 0 && Math.abs(px + .5 - cx) <= w; }
    var ey = rd(yT + h * .5), ny = rd(yT + h * .7), my = rd(yT + h * .8), ojos = [cx - 19, cx + 19];
    // pelo de atrás (ella): cae detrás de los hombros
    if (ella) {
      elipse(cx, yT + 46, Rr + 19, 60, P.y0); poligono([cx - Rr - 19, yT + 46, cx + Rr + 19, yT + 46, cx + Rr + 26, cy + 210, cx - Rr - 26, cy + 210], P.y0);
      for (var i = 0; i < 9; i++) { var hx = cx - 62 + i * 15.5; linea(hx, cy - 20 + (i & 1) * 12, hx + (i < 4 ? -5 : 5), cy + 200, P.y1); }
    }
    // cuello (con la sombra que hace la quijada) y hombros con el suéter
    rect(cx - 15, yC - 26, 30, 110, P.s3); rect(cx + 5, yC - 26, 10, 110, P.s2);
    tenir(cx - 15, yC - 26, cx + 15, yC + 14, function (x, y, px, py, c) { var k = 1 - (py - yC + 26) / 40; return bayF(px, py) < k * 1.4 ? (k > .75 ? P.s1 : P.s2) : 0; });
    var hy = yC + 34;
    elipse(cx, hy + 66, 104, 72, swe[1]); elipse(cx + 46, hy + 66, 56, 70, swe[0]);
    elipse(cx, hy - 1, 22, 9, swe[0]); elipse(cx, hy - 3, 16, 5, P.s2);
    if (ella) { elipse(cx, hy - 1, 24, 10, P.bl); elipse(cx, hy - 3, 18, 6, P.s2); for (i = 0; i < 12; i++) chispa(cx - 82 + i * 15, hy + 28 + (i & 1) * 14, 1, P.bl, P.bl); }
    else {
      for (var xx = cx - 100; xx < cx + 100; xx++) { pset(xx, hy + 26 + (mod(xx, 6) < 3 ? 0 : 1), P.bl); pset(xx, hy + 40 + (mod(xx, 6) < 3 ? 1 : 0), P.bl); }
      for (xx = cx - 84; xx < cx + 90; xx += 14) corazonito(xx, hy + 33, 0, P.r3);
    }
    // orejas (detrás del contorno de la cara)
    if (!ella) [-1, 1].forEach(function (s) {
      var ex = cx + s * (Rr + 1), eyo = ey + 8;
      elipse(ex, eyo, 7, 13, P.s1); elipse(ex - s, eyo, 6, 12, s > 0 ? P.s2 : P.s3);
      elipse(ex + s, eyo + 1, 2, 7, P.s1); elipse(ex, eyo + 1, 2, 6, P.s2);
    });
    // la cara
    campo(cx - Rr - 2, yT - 1, cx + Rr + 3, yC + 2, function (x, y, px, py) {
      if (!dentro(px, py)) return 0;
      if (!dentro(px - 1, py) || !dentro(px + 1, py) || !dentro(px, py + 1)) return P.s1;
      var u = (px + .5 - cx) / Math.max(1, ancho(py));
      return u > .6 + (bayF(px, py) - .5) * .14 ? P.s2 : P.s3;
    });
    var sA = ALFA; ALFA = o.rubor === undefined ? .75 : Math.min(1, o.rubor) * .75;
    elipse(cx - 28, ny + 3, 9, 4, P.k3); elipse(cx + 28, ny + 3, 9, 4, P.k3);
    ALFA = sA;
    // cejas: gruesas adentro, delgadas afuera, con arco
    ojos.forEach(function (ex, i) {
      var s = i ? 1 : -1, alza = o.feliz ? -2 : 0;
      for (var k = 0; k <= 17; k++) {
        var bx = ex - s * 8 + s * k, by = ey - 13 - Math.round(3 * Math.sin(Math.PI * k / 17)) + alza, g = Math.max(1, Math.round((ella ? 2.4 : 3.4) - k * (ella ? .08 : .13)));
        rect(bx, by, 1, g, ella ? P.y0 : P.b1);
      }
    });
    // ojos
    ojos.forEach(function (ex, i) {
      var s = i ? 1 : -1;
      if (o.feliz) {
        for (var k = -8; k <= 8; k++) rect(ex + k, ey + 1 - Math.round(Math.sqrt(Math.max(0, 64 - k * k)) * .5), 1, 2, P.y0);
        if (ella) { linea(ex + s * 8, ey + 1, ex + s * 11, ey - 2, P.y0); linea(ex + s * 6, ey - 2, ex + s * 8, ey - 5, P.y0); }
        return;
      }
      var gx = ex + (o.mira || 0) * 2;
      campo(ex - 10, ey - 6, ex + 11, ey + 6, function (x, y, px, py) {
        var dx = (px - ex) / 9.5, dy = (py - ey) / 5, dd = dy < 0 ? dy * 1.05 : dy * 1.35;
        if (dx * dx + dd * dd > 1) return 0;
        var r = Math.sqrt((px - gx) * (px - gx) + (py - ey) * (py - ey));
        return r < 2.2 ? P.y0 : r < 4.3 ? (ella ? P.b1 : P.b2) : r < 5.3 ? P.b0 : P.bl;
      });
      for (k = -10; k <= 10; k++) rect(ex + k, ey - 1 - Math.round(4.8 * Math.sqrt(Math.max(0, 1 - k * k / 100))), 1, 2, P.y0);
      for (k = -7; k <= 7; k++) pset(ex + k, ey + 1 + Math.round(3.4 * Math.sqrt(1 - k * k / 49)), P.s2);
      rect(gx - 3, ey - 3, 2, 2, P.bl); pset(gx + 2, ey + 1, P.bl);
      if (o.reflejo) corazonito(gx + 1, ey + 1, 0, P.r3);
      if (ella) { linea(ex + s * 10, ey - 3, ex + s * 13, ey - 6, P.y0); linea(ex + s * 8, ey - 5, ex + s * 10, ey - 8, P.y0); }
    });
    // nariz
    linea(cx + 4, ey + 3, cx + 6, ny - 4, P.s2); linea(cx + 5, ey + 3, cx + 7, ny - 4, P.s2);
    rect(cx - 2, ny - 5, 3, 2, P.s4);
    rect(cx - 7, ny - 1, 2, 2, P.s2); rect(cx + 6, ny - 1, 2, 2, P.s2);
    rect(cx - 5, ny, 3, 1, P.s1); rect(cx + 3, ny, 3, 1, P.s1);
    linea(cx - 4, ny + 2, cx + 6, ny + 2, P.s2);
    // boca
    var abre = o.boca === undefined ? 5 : o.boca, labio = ella ? P.k2 : P.s2;
    if (abre < 1.5) {
      for (k = -11; k <= 11; k++) pset(cx + k, my + 1 - Math.round(3 * k * k / 121), P.r1);
      pset(cx - 12, my - 3, P.s2); pset(cx + 12, my - 3, P.s2);
      linea(cx - 6, my + 3, cx + 6, my + 3, labio);
    } else {
      campo(cx - 13, my - 4, cx + 14, my + abre + 4, function (x, y, px, py) {
        var k = (px - cx) / 12, sup = my + 1 - 3 * k * k, inf = my + 1 + abre * (1 - k * k);
        if (Math.abs(k) > 1 || py < Math.floor(sup) || py > inf) return 0;
        if (py < sup + 1) return P.r1;
        if (py < sup + 2.6) return P.bl;
        if (py > inf - 2) return P.k3;
        return P.r0;
      });
      for (k = -8; k <= 8; k++) pset(cx + k, my + 2 + Math.round(abre * (1 - k * k / 144)), labio);
    }
    if (o.lagrima > 0) gota(ojos[1] + 14, rd(ey + 8 + o.lagrima * 18), 2);
    // pelo de adelante
    if (ella) {
      var parte = cx + 4;
      campo(cx - Rr - 6, yT - 14, cx + Rr + 7, ey + 2, function (x, y, px, py) {
        var w = ancho(py, 5);
        if (w < 0 || Math.abs(px + .5 - cx) > w) return 0;
        var dx = Math.abs(px + .5 - parte) / 42, linea0 = yT + 8 + 44 * Math.pow(Math.min(1, dx), .7);
        if (py > linea0) return 0;
        var brillo0 = Math.abs(Math.sqrt((px - cx) * (px - cx) * .6 + (py - yT - 30) * (py - yT - 30)) - 40);
        return brillo0 < 1.6 && py < yT + 14 && bayF(px, py) < .6 ? P.y1 : (py > linea0 - 1.5 ? P.n0 : P.y0);
      });
      [-1, 1].forEach(function (s) {
        poligono([cx + s * (Rr - 6), yT + 34, cx + s * (Rr + 7), yT + 26, cx + s * (Rr + 11), ey + 30, cx + s * (Rr + 14), cy + 120,
          cx + s * (Rr - 2), cy + 120, cx + s * (Rr - 4), ey + 40, cx + s * (Rr - 2), ey + 4], P.y0);
        linea(cx + s * (Rr + 2), yT + 34, cx + s * (Rr + 6), cy + 110, P.y1);
      });
      // lentes redondos
      ojos.forEach(function (ex) {
        campo(ex - 17, ey - 17, ex + 18, ey + 18, function (x, y, px, py) { var r = Math.sqrt((px - ex) * (px - ex) + (py - ey) * (py - ey)); return r >= 13.6 && r < 15.6 ? P.y1 : 0; });
        tenir(ex - 13, ey - 13, ex + 14, ey + 14, function (x, y, px, py, c) { var r = (px - ex + 5) * (px - ex + 5) + (py - ey + 6) * (py - ey + 6); return r < 30 && bayF(px, py) < .45 ? CLARO[c] : 0; });
        if (o.reflejo) corazon(ex + 7, ey + 7, 3 + golpe(t), ROJO());
      });
      rect(cx - 4, ey - 4, 9, 2, P.y1);
    } else {
      campo(cx - Rr - 6, yT - 16, cx + Rr + 7, ey + 2, function (x, y, px, py) {
        var w = ancho(py, 6);
        if (w < 0 || Math.abs(px + .5 - cx) > w) return 0;
        var dx = px + .5 - cx, lado = Math.abs(dx) > Rr * .84;
        var linea0 = lado ? yT + 54 : yT + 24 + dx * .2 + Math.abs(Math.sin(dx * .13)) * 7;
        if (py > linea0) return 0;
        if (py > linea0 - 2) return P.b1;
        var arco = Math.sqrt((dx + 14) * (dx + 14) + (py - yT - 46) * (py - yT - 46));
        if (arco > 48 && arco < 51.5 && dx < 24 && bayF(px, py) < .75) return P.b3;
        if (arco > 41 && arco < 42.5 && dx < 6 && dx > -30) return P.b3;
        return dx > Rr * .5 && bayF(px, py) < .55 ? P.b1 : P.b2;
      });
    }
  }
  function ellaCerca(t) {
    ponerPaleta(PAL.noche);
    var x0 = X0(), x1 = X1();
    paredTablones(Y0(), Y1());
    tenir(x0, Y0(), x1, Y1(), function (x, y, px, py, c) { return bayF(px, py) < .55 ? OSCURO[c] : 0; });
    bokeh(t, 16, 5, P.o6, 8); bokeh(t, 8, 9, P.r4, 6);
    var a = t - (T.corazon2 + .18);
    brillo(108, 330, 150, .9, ROJIZO);
    caraPersona({ x: 108, y: 178, quien: 'ella', t: t, feliz: a > .35, reflejo: true, boca: 3 + prog(a, 0, .2) * 3, lagrima: a > .3 ? prog(a, .3, .4) : 0 });
    corazonesSuben(t, T.corazon2 + .2, 108, 300, 10, 71, P.k3);
  }
  // él, al amanecer, con el corazón de ella brillándole en el pecho
  var T_EL = T.regalaste2 + .75, T_MUN = T.especial2 + 1.32;
  function elCerca(t) {
    var k = prog(t, T.siguiente2 - .35, 1.0);
    ponerPaleta(PAL.amanecer, PAL.dia, suave(k) * .75);
    cielo(Y0(), 300);
    brillo(190, 60, 120, .9, CALIDO);
    bokeh(t, 12, 13, P.o7, 7); bokeh(t, 8, 17, P.k4, 5);
    var a = t - T_EL;
    brillo(108, 360, 120, .9, ROJIZO);
    caraPersona({ x: 108, y: 172, quien: 'el', t: t, feliz: a > .25, rubor: lim(a * 3, .4, 1), boca: 4 + prog(a, .1, .2) * 3, lagrima: a > .45 ? prog(a, .45, .5) : 0 });
    corazon(108, 352, 9 + golpe(t) * 1.5, ROSA());
    corazonesSuben(t, T_EL + .1, 108, 330, 10, 81, P.k3);
  }
  // el muñeco de nieve con su corazón nuevo
  function munecoCerca(t) {
    ponerPaleta(PAL.plaza);
    cielo(Y0(), Y1());
    estrellas(t, Y0(), Y1(), 19, 1);
    var R = rampasFuego(), a = t - T_MUN;
    fuegoArtificio(t, T_MUN - .2, 40, 60, R[1], 16, 22, 3); fuegoArtificio(t, T_MUN + .25, 180, 40, R[0], 16, 20, 5); fuegoArtificio(t, T_MUN + .6, 60, 110, R[2], 16, 18, 9);
    bokeh(t, 14, 23, P.o6, 6);
    esfera(108, 380, 82, [P.e0, P.e1, P.e2, P.e3, P.bl]);
    brillo(110, 330, 70, .95, ROJIZO);
    corazon(110, 330, 14 + golpe(t) * 2, ROJO());
    rect(48, 286, 120, 7, P.r3); for (var i = 50; i < 166; i += 5) rect(i, 288, 2, 3, P.bl);
    caraGrande({ x: 108, y: 186, r: 66, dir: -1, cara: a < .35 ? 'cerrados' : 'feliz', rubor: 1, mira: -1, lagrima: a > .2 ? prog(a, .2, .6) : 0 });
    corazonesSuben(t, T_MUN + .05, 108, 120, 10, 121, P.k3);
  }

  // ---------------------------------------------------------------- toma 8: el porche al amanecer ("lo regalaste": ahora ella le da el suyo)
  function porche(t) {
    var k = prog(t, T.siguiente2 - .35, 1.0);
    ponerPaleta(PAL.amanecer, PAL.dia, suave(k) * .75);
    cielo(Y0(), 222);
    estrellas(t, -130, 150, 8, 1 - k * 1.6);
    var sy = rd(mezcla(226, 112, eBack(prog(t, T.siguiente2 - .25, .6))));
    sol(172, sy, t);
    montes(198, 56, 3.3, P.m0, P.m2, P.e1, 40);
    montes(216, 20, 7.7, P.m1, P.e1, P.e0, 0);
    pinosFila(214, 3.9, 6, 22, [P.g1, P.g2, P.g3], P.e2);
    suelo(232, 3, 1);
    brillosNieve(t, 236, 300, 8);
    // fachada de troncos
    var x0 = X0(), xc = 98;
    rect(x0, 96, xc - x0, 136, P.b3);
    for (var y = 96; y < 232; y += 7) { rect(x0, y, xc - x0, 1, P.b1); rect(x0, y + 1, xc - x0, 1, P.b4); disco(xc, y + 3, 3, P.b4); pset(xc, y + 3, P.b2); }
    rect(18, 118, 36, 36, P.b0); rect(20, 120, 32, 32, P.o6); rect(35, 120, 2, 32, P.b1); rect(20, 135, 32, 2, P.b1);
    rect(20, 120, 4, 32, P.r2); rect(48, 120, 4, 32, P.r2);
    brillo(36, 136, 34, .7, CALIDO);
    rect(58, 132, 32, 94, P.b1); rect(60, 134, 28, 92, P.b2); rect(63, 138, 10, 34, P.b1); rect(75, 138, 10, 34, P.b1); rect(63, 178, 10, 40, P.b1); rect(75, 178, 10, 40, P.b1); pset(85, 186, P.o6);
    for (var i = 0; i < 28; i++) { var an = i / 28 * PI2; pset(rd(74 + Math.cos(an) * 7), rd(152 + Math.sin(an) * 7), i & 1 ? P.g3 : P.g4); pset(rd(74 + Math.cos(an) * 6), rd(152 + Math.sin(an) * 6), P.g2); }
    rect(72, 144, 4, 3, P.r3);
    rect(x0, 226, 124 - x0, 6, P.b3); rect(x0, 226, 124 - x0, 1, P.b4); for (var xx = x0 - mod(x0, 9); xx < 124; xx += 9) rect(xx, 227, 1, 5, P.b2);
    rect(118, 120, 3, 106, P.b2);
    poligono([x0 - 10, 70, 60, 70, 130, 96, 130, 102, x0 - 10, 102], P.b1);
    poligono([x0 - 10, 64, 60, 64, 134, 92, 134, 98, 60, 70, x0 - 10, 70], P.e3);
    for (i = x0; i < 132; i += 3) { var lc = 2 + rd(azar(i * .7) * 4); linea(i, 99, i, 99 + lc, P.n7); pset(i, 99, P.bl); }
    rect(20, 36, 12, 32, P.r2); rect(18, 34, 16, 4, P.y2); rect(18, 32, 16, 2, P.e3);
    humo(t, 26, 28, 3);
    rect(92, 128, 6, 8, P.y1); rect(93, 129, 4, 6, P.o7); brillo(95, 132, 16, .7, CALIDO);
    // el reno se asoma con su nariz de corazón
    var asoma = eOut(prog(t, 42.3, .6));
    if (asoma > 0) reno({ x: mezcla(250, 196, asoma), y: 236, dir: -1, nariz: 'corazon', t: t, contento: t > T.regalaste2 });
    // ellos dos
    var lat = Math.floor(nNegra(t)) & 1, abrazo = eInOut(prog(t, T.regalaste2 + .45, .6));
    var ellaX = mezcla(100, 82, abrazo), saca = prog(t, T.lo2 - .05, .3), da = eInOut(prog(t, T.regalaste2, .55));
    var el = persona({ x: 66, y: 226, dir: 1, quien: 'el', mF: abrazo > .5 ? [12, -52] : (da > 0 ? [10, -46] : [6.5, -36]), boca: t > T.regalaste2 + .3 ? 'abierta' : 'sonrisa',
      ojos: abrazo > .8 ? 'felices' : (parpadea(t, 1.1) ? 'cerrados' : 'abiertos'), rubor: t > T.regalaste2 ? 1 : .3, salto: 0,
      corazonPecho: t > T.regalaste2 + .55 ? P.k3 : 0, t: t });
    var ella = persona({ x: ellaX, y: 226, dir: t < 41.0 ? 1 : -1, quien: 'ella', mF: abrazo > .5 ? [12, -52] : (saca > 0 && da < 1 ? [5, -50] : [6.5, -36]),
      boca: 'sonrisa', ojos: abrazo > .8 ? 'felices' : (parpadea(t, 2.7) ? 'cerrados' : 'abiertos'), rubor: .8, salto: 0,
      corazonPecho: P.r3, t: t });
    if (saca > 0 && t < T.regalaste2 + .55) {
      var p0 = [ella.pecho[0] - 3, ella.pecho[1] - 2], p1 = el.pecho, u = da;
      var hx = mezcla(p0[0], p1[0], u), hy = mezcla(p0[1], p1[1], u) - Math.sin(u * Math.PI) * 12;
      brillo(hx, hy, 16, .8, ROJIZO); corazon(hx, hy, 3.5 + eBack(saca) * .8, ROSA());
    }
    if (t > T.regalaste2 + .55) corazonesSuben(t, T.regalaste2 + .55, 80, 170, 6, 91, P.k3);
    nevada(tau(t), .18, .3);
  }

  // ---------------------------------------------------------------- toma 9: el teleférico (dibuja un corazón en el vidrio empañado)
  var VID = { x: 58, y: 100, w: 100, h: 72 }, CORAZON_VIDRIO = { x: 138, y: 136, s: 10 };
  function teleferico(t) {
    ponerPaleta(PAL.ocaso);
    var sube = (t - L[6].t) * 12, base = TY;
    cielo(Y0(), 300);
    estrellas(t, -130, 120, 11, .7);
    brillo(30, 290, 90, .7, CALIDO);
    TY = base + rd(sube * .2); montes(176, 74, 5.5, P.m0, P.m2, P.e1, 54);
    TY = base + rd(sube * .5); montes(262, 64, 8.1, P.m1, P.e1, P.e0, 30); pinosFila(276, 14.4, 10, 24, [P.g0, P.g1, P.g2], P.e1);
    TY = base + rd(sube * .8);
    for (var i = 0; i < Math.floor((X1() - X0()) * .6); i++) { var lx = X0() + rd(azar(i * 2.7) * (X1() - X0())), ly = 318 + rd(azar(i * 1.9) * 80); pset(lx, ly, Math.sin(t * 3 + i) > 0 ? P.o7 : P.o6); }
    TY = base;
    function yCable(x, off) { return 66 + off - (x - 108) * .42; }
    linea(X0(), yCable(X0(), 0), X1(), yCable(X1(), 0), P.y1);
    linea(X0(), yCable(X0(), -4), X1(), yCable(X1(), -4), P.y0);
    disco(108, 66, 4, P.y1); disco(108, 66, 2, P.y3); rect(107, 66, 3, 26, P.y1);
    // la cabina
    rect(46, 86, 124, 7, P.r2); rect(46, 86, 124, 1, P.r4); rect(46, 93, 124, 1, P.o6);
    rect(50, 94, 116, 114, P.r3); rect(150, 94, 16, 114, P.r2); pset(50, 207, 0); pset(165, 207, 0);
    rect(50, 178, 116, 1, P.o6);
    var s26 = '2026', w26 = anchoTexto(s26, 2);
    texto(s26, 108 - w26 / 2 + 1, 180, P.r1, 2); texto(s26, 108 - w26 / 2, 179, P.o7, 2);
    rect(VID.x - 2, VID.y - 2, VID.w + 4, VID.h + 4, P.r1);
    // adentro: ellos dos
    var sC = CLIP; recorte(VID.x, VID.y, VID.w, VID.h);
    rect(VID.x, VID.y, VID.w, VID.h, P.p1);
    rect(VID.x + 8, VID.y + 6, VID.w - 16, 30, P.c3);
    brillo(108, 150, 60, .5, CALIDO);
    var dibuja = prog(t, T.lagrimas2 - .35, .7), manoV = puntoCorazonVidrio(dibuja);
    persona({ x: 86, y: 216, dir: 1, quien: 'el', mF: [10, -46], ojos: dibuja > .95 ? 'felices' : (parpadea(t, .5) ? 'cerrados' : 'abiertos'), rubor: .8, boca: dibuja > .95 ? 'abierta' : 'sonrisa', corazonPecho: P.k3, t: t });
    persona({ x: 118, y: 216, dir: -1, quien: 'ella', mA: dibuja > 0 && dibuja < 1 ? [118 - manoV[0], manoV[1] - 216] : [-6.5, -40], mF: [8, -42], ojos: dibuja > .95 ? 'felices' : 'abiertos', rubor: .9, corazonPecho: P.r3, t: t });
    // vidrio empañado: se empaña poco a poco y ella dibuja un corazón con el dedo
    var vaho = prog(t, 46.3, 1.5) * .74, limpio = prog(t, T.lagrimas2 + .3, .35);
    tenir(VID.x, VID.y, VID.x + VID.w, VID.y + VID.h, function (x, y, px, py, c) {
      if (vaho <= 0 || bayF(px, py) >= vaho) return 0;
      var u = (px - CORAZON_VIDRIO.x) / CORAZON_VIDRIO.s, v = -(py - CORAZON_VIDRIO.y) / CORAZON_VIDRIO.s;
      if (limpio > 0 && dentroCorazon(u, v) && bayF(px, py) < limpio) return 0;
      if (dibuja > 0 && cercaTrazoCorazon(px, py, dibuja)) return 0;
      return NIEBLA[c];
    });
    if (dibuja > 0 && dibuja < 1) { disco(rd(manoV[0]), rd(manoV[1]) + 2, 1, P.s3); pset(rd(manoV[0]), rd(manoV[1]), P.s3); pset(rd(manoV[0]), rd(manoV[1]) + 1, P.s3); }
    CLIP = sC;
    rect(VID.x + (VID.w >> 1) - 1, VID.y, 2, VID.h, P.r1);
    for (i = 0; i < 6; i++) pset(VID.x + 3 + i, VID.y + 3, P.bl);
    if (dibuja > .98) for (i = 0; i < 6; i++) { var an = i / 6 * PI2 + t * 2; chispa(CORAZON_VIDRIO.x + Math.cos(an) * 20, CORAZON_VIDRIO.y + Math.sin(an) * 16, (Math.floor(t * 9) + i) % 3, P.bl, P.k4); }
    nevada(tau(t), .3, .45);
  }
  function puntoCorazonVidrio(u) {
    var a = Math.PI + u * PI2, s = CORAZON_VIDRIO.s / 17;
    return [CORAZON_VIDRIO.x + 16 * Math.pow(Math.sin(a), 3) * s, CORAZON_VIDRIO.y - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s - 1];
  }
  var TRAZO = [];
  function cercaTrazoCorazon(px, py, hasta) {
    var n = Math.floor(hasta * 80);
    if (TRAZO.length !== 81) { TRAZO.length = 0; for (var i = 0; i <= 80; i++) TRAZO.push(puntoCorazonVidrio(i / 80)); }
    for (var j = 0; j <= n; j++) { var q = TRAZO[j], dx = q[0] - px - .5, dy = q[1] - py - .5; if (dx * dx + dy * dy < 2.3) return true; }
    return false;
  }

  // ---------------------------------------------------------------- toma 10: la plaza (el árbol, la estrella-corazón y el muñeco feliz)
  function casasPlaza(t) {
    var x0 = X0(), x1 = X1(), x = x0 - mod(x0, 37) - 37, i = 0;
    while (x < x1) {
      var n = Math.floor(x / 37), w = 30 + rd(azar(n * 1.3) * 8), h = 46 + rd(azar(n * 2.1) * 30), yb = 222, pared = [P.r2, P.g2, P.n3, P.b3, P.p3, P.y2][mod(n, 6)];
      rect(x, yb - h, w, h, pared); rect(x + w - 3, yb - h, 3, h, OSCURO[pared]);
      poligono([x - 3, yb - h + 1, x + w / 2, yb - h - 14, x + w + 3, yb - h + 1], P.e2);
      poligono([x + w / 2, yb - h - 14, x + w + 3, yb - h + 1, x + w / 2, yb - h + 1], P.e1);
      for (var fy = yb - h + 8; fy < yb - 14; fy += 14) for (var fx = x + 5; fx < x + w - 6; fx += 10) {
        var on = azar(n * 7 + fx + fy) > .2;
        rect(fx, fy, 5, 6, on ? P.o6 : P.n1); if (on) { pset(fx, fy, P.o7); brillo(fx + 2, fy + 3, 8, .45, CALIDO); }
        rect(fx - 1, fy + 6, 7, 1, P.e3);
      }
      rect(x + w / 2 - 3, yb - 12, 7, 12, P.b1);
      if (azar(n * 5.5) > .5) { rect(x + w - 10, yb - h - 10, 5, 10, P.r1); humo(t + n, x + w - 8, yb - h - 12, 2); }
      x += w + 7; i++;
    }
  }
  function farol(x, t) {
    rect(x, 168, 2, 58, P.y1); rect(x - 2, 162, 6, 7, P.y0); rect(x - 1, 163, 4, 5, P.o7);
    brillo(x + 1, 166, 26, .75, CALIDO);
  }
  var ARBOL = { x: 108, top: 58, base: 226 }, MUN10 = { x: 174, y: 232 }, IRIS = [174, 195];
  function plaza(t) {
    ponerPaleta(PAL.plaza);
    cielo(Y0(), 200);
    estrellas(t, -130, 140, 13, 1);
    var R = rampasFuego(), te = T.especial2;
    [[.1, 40, 70, 0], [.7, 180, 56, 1], [1.4, 64, 40, 2], [2.1, 160, 84, 3], [2.8, 40, 100, 1], [3.4, 176, 36, 0]].forEach(function (f, i) {
      fuegoArtificio(t, te + f[0], f[1], f[2], R[f[3]], 16, 16 + (i % 3) * 3, i * 7);
    });
    casasPlaza(t);
    farol(20, t); farol(194, t);
    suelo(222, 4, 1);
    brillosNieve(t, 228, 300, 12);
    arbolNavidad(t, ARBOL.x, ARBOL.top, ARBOL.base, L[7].t);
    // la estrella: primero apagada; en "especial" los dos corazones se vuelven una estrella-corazón dorada
    var sx = ARBOL.x, sy = ARBOL.top - 6;
    if (t < te) { mapa(['..X..', '.XXX.', 'XXXXX', '.X.X.'], sx - 2, sy - 2, { X: P.y2 }); }
    else {
      var k = prog(t, te, .3);
      brillo(sx, sy, 50 + golpe(t) * 10, .95, CALIDO);
      for (var i = 0; i < 12; i++) { var an = i / 12 * PI2 + t * .6, l = (i & 1 ? 10 : 18) * eOut(k); linea(sx + Math.cos(an) * 9, sy + Math.sin(an) * 9, sx + Math.cos(an) * (9 + l), sy + Math.sin(an) * (9 + l), i & 1 ? P.o6 : P.o7); }
      corazon(sx, sy, 5.5 + eBack(k) * 1.5 + golpe(t) * .5, ORO());
      if (t < te + .2) { var sA = ALFA; ALFA = 1 - prog(t, te, .2); disco(sx, sy, rd(6 + k * 30), P.bl); ALFA = sA; }
    }
    // ellos dos, de la mano
    var lat = Math.floor(nNegra(t)) & 1, suben = t >= T.alguien2;
    var el = persona({ x: 44, y: 230, dir: 1, quien: 'el', mF: [11, -37], ojos: t > te ? 'felices' : 'abiertos', boca: t > te ? 'abierta' : 'sonrisa', rubor: .8, salto: 0, corazonPecho: suben ? 0 : P.k3, t: t });
    var ella = persona({ x: 64, y: 230, dir: 1, quien: 'ella', mA: [-9, -37], mF: t > te ? [8, -63] : [6.5, -36], ojos: t > te ? 'felices' : 'abiertos', boca: 'sonrisa', rubor: .8, salto: 0, corazonPecho: suben ? 0 : P.r3, t: t });
    if (suben && t < te) {
      var u = eInOut(prog(t, T.alguien2, te - T.alguien2));
      [[el.pecho, P.k3, ROSA(), 1], [ella.pecho, P.r3, ROJO(), -1]].forEach(function (q) {
        var hx = mezcla(q[0][0], sx, u) + Math.sin(u * Math.PI * 3) * 12 * q[3] * (1 - u), hy = mezcla(q[0][1], sy, u);
        brillo(hx, hy, 14, .8, ROJIZO); corazon(hx, hy, 3.5, q[2]);
      });
    }
    // el muñeco de nieve: una chispa de la estrella baja y le llena el hueco del pecho
    var llega = prog(t, te + .6, .65), lleno = t >= te + 1.25;
    var m = muneco({ x: MUN10.x, y: MUN10.y, s: ESC, dir: -1, cara: lleno ? (t < te + 1.7 ? 'cerrados' : 'feliz') : 'triste', hueco: lleno ? 0 : 1, pecho: lleno ? P.r3 : 0, miraY: lleno ? 0 : -1, mira: -1,
      rubor: lleno ? 1 : 0, aI: lleno ? .9 + Math.sin(t * 6) * .3 : -.55, saltoSombrero: brinco(t, te + 1.25, .35, 6), bob: 0, parpadea: parpadea(t, .9), t: t });
    IRIS = m.pecho;
    if (llega > 0 && !lleno) {
      var p = bez([sx, sy, sx + 60, sy - 30, MUN10.x + 30, 120, m.pecho[0], m.pecho[1]], eInOut(llega));
      brillo(p[0], p[1], 12, .8, CALIDO);
      corazonito(p[0], p[1], 0, P.o7, P.bl);
      for (i = 1; i < 8; i++) { var q2 = bez([sx, sy, sx + 60, sy - 30, MUN10.x + 30, 120, m.pecho[0], m.pecho[1]], Math.max(0, eInOut(llega) - i * .03)); pset(rd(q2[0]), rd(q2[1]), i < 4 ? P.o7 : P.o6); }
    }
    if (lleno) { if (t < te + 1.5) { var sB = ALFA; ALFA = 1 - prog(t, te + 1.25, .25); disco(m.pecho[0], m.pecho[1], 8, P.bl); ALFA = sB; } corazonesSuben(t, te + 1.3, m.cabeza[0], m.cabeza[1] - 8, 8, 111, P.k3); }
    nevada(tau(t), .4, .2);
  }

  // ---------------------------------------------------------------- tomas en orden (y cómo se pasa de una a otra)
  var TOMAS = [
    { desde: -1, f: colina },
    { desde: T.corazon1 - .1, f: primerPlano1 },
    { desde: L[1].t + .45, f: colina },
    { desde: T.regalaste1 + 1, f: triste1 },
    { desde: L[2].t, f: colinaLluvia, tr: { d: .32, tipo: 'diamante' } },
    { desde: GOLPES2[0], f: caida },
    { desde: L[4].t, f: cabana },
    { desde: T.corazon2 + .18, f: ellaCerca },
    { desde: L[5].t + .75, f: porche, tr: { d: .3, tipo: 'disolver' } },
    { desde: T_EL, f: elCerca },
    { desde: L[6].t, f: teleferico, tr: { d: .32, tipo: 'diamante' } },
    { desde: L[7].t, f: plaza, tr: { d: .3, tipo: 'disolver' } },
    { desde: T_MUN, f: munecoCerca },
    { desde: T_MUN + 1.35, f: plaza }
  ];

  // ---------------------------------------------------------------- el cuadro de diálogo (la letra)
  var CAJA = { x: 10, y: 270, w: 196, h: 37 };
  var CLAVES = {};
  function prepararClaves() {
    CLAVES = { 'corazón': [P.r3, P.k3, P.r1], 'regalaste': [P.g4, P.g5, P.g2], 'lágrimas': [P.n6, P.n8, P.n3], 'especial': [P.o6, P.o8, P.r5] };
  }
  function marco(x, y, w, h, coro) {
    rect(x, y, w, h, P.n0);
    for (var j = 1; j < h - 1; j++) for (var i = 1; i < w - 1; i++) {
      if (i > 2 && i < w - 3 && j > 2 && j < h - 3) continue;
      pset(x + i, y + j, ((x + i + y + j) >> 1) & 1 ? P.r3 : P.bl);
    }
    if (h <= 6) return;
    rect(x + 3, y + 3, w - 6, h - 6, P.n0);
    var f = coro ? P.p1 : P.n1, f2 = coro ? P.p2 : P.n2;
    rect(x + 4, y + 4, w - 8, h - 8, f);
    for (j = 4; j < Math.min(8, h - 4); j++) for (i = 4; i < w - 4; i++) if (bayF(x + i, y + j) < (8 - j) / 5) pset(x + i, y + j, f2);
    if (h > 14) { mapa(ACEBO, x - 2, y - 3, { G: P.g3, g: P.g5, r: P.r3, R: P.r4 }); mapa(ACEBO, x + w - 7, y + h - 3, { G: P.g3, g: P.g5, r: P.r3, R: P.r4 }); }
  }
  // el corazón de la pestaña cuenta cómo está el corazón del que canta
  function pestana(t, coro) {
    var x = CAJA.x + 8, y = CAJA.y - 10;
    rect(x, y, 17, 12, P.n0); rect(x + 1, y + 1, 15, 11, coro ? P.p1 : P.n1); rect(x + 2, y + 2, 13, 1, P.o6);
    var cx = x + 8, cy = y + 7, lat = golpe(t) > .55, m = CORAZONES[1];
    if (!coro && t >= T.regalaste1 && t < T.dare1) {
      var sep = rd(eOut(prog(t, T.regalaste1, .25)) * 1.5), c = t < T.regalaste1 + .25 ? P.r3 : P.y2;
      mapa(m.map(function (f) { return f.slice(0, 4) + '...'; }), cx - 3 - sep, cy - 3, { X: c });
      mapa(m.map(function (f) { return '...' + f.slice(3); }), cx - 3 + sep, cy - 3, { X: c });
      pset(cx, cy - 2, P.n0); pset(cx - 1, cy - 1, P.n0); pset(cx, cy, P.n0);
      return;
    }
    var col = coro && t >= T.especial2 ? (lat ? P.o7 : P.o6) : (lat ? P.r4 : P.r3);
    if (!coro && t >= T.dare1 && t < T.dare1 + .2) col = P.bl;
    mapa(m, cx - 3, cy - 3, { X: col }); pset(cx - 2, cy - 2, P.k4);
  }
  function cajaDialogo(t) {
    var coro = t >= L[4].t - .5 ? 1 : 0, ini = coro ? L[4].t : L[0].t, fin = coro ? 999 : L[3].fin;
    var k = prog(t, ini - .14, .14) * (1 - prog(t, fin, .12));
    if (k <= 0) return;
    var h = Math.max(2, rd(CAJA.h * k / 2) * 2 - (CAJA.h & 1 ? 1 : 0)), y = CAJA.y + rd((CAJA.h - h) / 2);
    marco(CAJA.x, y, CAJA.w, h, coro);
    if (k < 1) return;
    pestana(t, coro);
    if (coro && t >= L[7].fin) { despedida(t); return; }
    var li = -1;
    for (var i = 0; i < L.length; i++) if (t >= L[i].t - .02 && t < L[i].fin) li = i;
    if (li < 0) return;
    var l = L[li], ys = l.filas.length === 1 ? [CAJA.y + 12] : [CAJA.y + 5, CAJA.y + 18];
    l.filas.forEach(function (fila, r) {
      var txt = fila.map(function (w) { return w.texto; }).join(' '), x = rd(108 - anchoTexto(txt) / 2);
      fila.forEach(function (w) {
        if (t >= w.t) {
          var est = CLAVES[w.limpia], nl = Math.floor((t - w.t) / .028) + 1;
          texto(w.texto, x, ys[r], est ? est[0] : P.bl, 1, function (j) { return j < nl ? (est ? rd(Math.sin(t * 3.5 + j * .8)) : 0) : null; });
        }
        x += anchoTexto(w.texto) + 5;
      });
    });
    var ult = l.palabras[l.palabras.length - 1];
    if (t > ult.t + .35 && (Math.floor(t * 3) & 1)) mapa(['XXXXX', '.XXX.', '..X..'], CAJA.x + CAJA.w - 13, CAJA.y + CAJA.h - 9, { X: P.o6 });
    l.palabras.forEach(function (w) { if (CLAVES[w.limpia] && t >= w.t) palabraGrande(w, t, l.fin); });
  }
  function palabraGrande(w, t, fin) {
    var est = CLAVES[w.limpia], s = w.texto.toUpperCase().replace(/[^A-ZÁÉÍÓÚÑ]/g, ''), e = 2, ancho = anchoTexto(s, e), x = rd(108 - ancho / 2), y = CAJA.y - 30;
    var sA = ALFA; ALFA = 1 - prog(t, fin - .22, .2);
    if (ALFA > 0) {
      figura(x - 2, y - 16, ancho + 6, 44, function () {
        var onda = function (i) { var a = t - w.t - i * .035; if (a < 0) return null; return rd(-(1 - eBack(lim(a / .3, 0, 1))) * 10 + Math.sin(t * 3 + i * .7) * prog(a, .3, .4)); };
        texto(s, 3, 18, P.n0, e, onda);
        texto(s, 2, 16, function (fila) { return fila <= 3 ? est[1] : fila >= 8 ? est[2] : est[0]; }, e, onda);
      }, P.n0);
    }
    ALFA = sA;
  }
  function despedida(t) {
    var s = '¡Feliz diciembre!', e = 2, ancho = anchoTexto(s, e), x = rd(108 - ancho / 2), a = t - L[7].fin;
    var n = Math.floor(a / .025) + 1;
    figura(x - 2, CAJA.y + 1, ancho + 5, 32, function () {
      texto(s, 2, 2, function (fila) { return fila <= 3 ? P.o8 : fila >= 8 ? P.r5 : P.o6; }, e, function (i) { return i < n ? rd(Math.sin(t * 3 + i * .6)) : null; });
    }, P.n0);
    if (a > .7) { var f = '1 · 12 · 2026'; texto(f, 108 - anchoTexto(f) / 2, CAJA.y + CAJA.h + 2, P.n7); }
    for (var i = 0; i < 4; i++) chispa(CAJA.x + 14 + i * 56 + (i > 1 ? 10 : 0), CAJA.y + 4 + (i & 1) * 26, (Math.floor(t * 8) + i) % 3, P.bl, P.o7);
  }

  // ---------------------------------------------------------------- armar el cuadro completo
  var tam = { W: 0, H: 0 }, buf1, buf2, bufUI, img, out1, out2, lienzoBajo, ctxBajo, OX = 0, OY = 0;
  function asegurar(W, H) {
    if (tam.W === W && tam.H === H) return;
    tam.W = W; tam.H = H;
    buf1 = new Buf(W, H); buf2 = new Buf(W, H); bufUI = new Buf(W, H);
    lienzoBajo = document.createElement('canvas'); lienzoBajo.width = W; lienzoBajo.height = H;
    ctxBajo = lienzoBajo.getContext('2d');
    img = ctxBajo.createImageData(W, H);
    out1 = new Uint32Array(img.data.buffer);
    out2 = new Uint32Array(W * H);
  }
  function sacudida(t) {
    var k = 0;
    GOLPES1.forEach(function (g) { k = Math.max(k, impulso(t, g + .16, 18)); });
    if (k < .45) return [0, 0];
    return [0, azar(Math.floor(t * 30)) > .5 ? 1 : 0];
  }
  function renderToma(toma, t, buf, out, sx, sy) {
    B = buf; buf.d.fill(0); ALFA = 1; CLIP = null;
    TX = OX + sx; TY = OY + sy;
    toma.f(t);
    ALFA = 1; CLIP = null;
    armarLUT();
    var d = buf.d;
    for (var i = 0, n = d.length; i < n; i++) out[i] = LUT[d[i]];
  }
  function mascara(tipo, k, x, y) {
    if (tipo === 'disolver') return bay(x, y) < k;
    var c = 20, lx = mod(x, c) - c / 2 + .5, ly = mod(y, c) - c / 2 + .5, kk = k * 1.6 - (y / tam.H) * .6;
    return Math.abs(lx) + Math.abs(ly) < kk * c;
  }
  function cuadro(t, W, H) {
    W = Math.max(FW, W | 0); H = Math.max(FH, H | 0);
    asegurar(W, H);
    OX = Math.floor((W - FW) / 2); OY = Math.floor((H - FH) / 2);
    var fi = prog(t, T_INI, .3), fo = 1 - prog(t, T_FIN - .2, .18);
    FUNDIDO = Math.floor(Math.min(fi, fo) * 4 + .001) / 4;
    var sh = sacudida(t), i = 0, j;
    while (i < TOMAS.length - 1 && TOMAS[i + 1].desde <= t) i++;
    var tr = null;
    for (j = 1; j < TOMAS.length; j++) {
      var q = TOMAS[j].tr;
      if (q && t >= TOMAS[j].desde - q.d / 2 && t < TOMAS[j].desde + q.d / 2) { tr = { a: j - 1, b: j, k: (t - TOMAS[j].desde + q.d / 2) / q.d, tipo: q.tipo }; break; }
    }
    if (tr) {
      renderToma(TOMAS[tr.a], t, buf1, out1, sh[0], sh[1]);
      renderToma(TOMAS[tr.b], t, buf2, out2, sh[0], sh[1]);
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (mascara(tr.tipo, tr.k, x, y)) out1[y * W + x] = out2[y * W + x];
    } else renderToma(TOMAS[i], t, buf1, out1, sh[0], sh[1]);
    // la letra encima (sin sacudida)
    B = bufUI; bufUI.d.fill(0); ALFA = 1; CLIP = null; TX = OX; TY = OY;
    ponerPaleta(PAL.noche);
    cajaDialogo(t);
    armarLUT();
    var du = bufUI.d;
    for (var p = 0, n = du.length; p < n; p++) if (du[p]) out1[p] = LUT[du[p]];
    // iris en forma de corazón que se cierra sobre el corazón del muñeco
    var ki = prog(t, T_FIN - .95, .8);
    if (ki > 0) {
      var cx = OX + IRIS[0], cy = OY + IRIS[1] + 3, s = mezcla(Math.max(W, H) * .9, 0, eInOut(ki));
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (s < 1 || !dentroCorazon((x - cx) / s, -(y - cy) / s)) out1[y * W + x] = 0xff000000;
    }
    ctxBajo.putImageData(img, 0, 0);
    return lienzoBajo;
  }

  ponerPaleta(PAL.noche);
  prepararClaves();
  window.PixelNavidad = { T_INI: T_INI, T_FIN: T_FIN, FW: FW, FH: FH, C: C, cuadro: cuadro };
})();
