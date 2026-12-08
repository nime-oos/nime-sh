// Escenografía y utilería de "No digas nada" (la película muda de parches.html), en el mismo estilo de js/nada-tinta.js:
// aguada en tonos G(tono, color) que cada escena pinta con su paleta, contorno de pluma y sombras en rayado de grabado.
// El escenario mide 900 de ancho; cada pieza devuelve { bb: [x, y, ancho, alto], svg } en coordenadas del mundo.
(function () {
  var NT = window.NadaTinta;
  if (!NT) return;
  var G = NT.G, A = NT.A, f = NT.f, poli = NT.poli, linea = NT.linea, suave = NT.suave, rect = NT.rect, ovalo = NT.ovalo,
    svg = NT.svg, recorte = NT.recorte, tinta = NT.tinta, rayas = NT.rayas, trazo = NT.trazo,
    sembrar = NT.sembrar, rnd = NT.rnd, TINTA = NT.TINTA, corazonD = NT.corazonD, pluma = NT.pluma;
  var R = 180 / Math.PI;
  function relleno(d, tok, op) { return '<path d="' + d + '" fill="' + tok + '"' + (op != null ? ' opacity="' + op + '"' : '') + '/>'; }
  // rayado que no se sale de la caja (rayas() cubre un círculo alrededor de la caja)
  function rayasCaja(d, caja, op) { return recorte(rect(caja[0], caja[1], caja[2], caja[3]), rayas(d, caja, op)); }
  function pts(a) { return a.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join('L'); }
  function puntos(d, tok, w, sep, extra) { return '<path d="' + d + '" fill="none" stroke="' + tok + '" stroke-width="' + pluma(w) + '" stroke-linecap="round" stroke-dasharray="0.1 ' + sep + '"' + (extra || '') + '/>'; }

  var C = {
    telon: G(.62, '#8f1c26'), telonO: G(.82, '#560e16'), telonC: G(.42, '#bf3a44'),
    oro: G(.3, '#c9a24c'), oroO: G(.52, '#8a6527'), oroC: G(.12, '#ecd28c'),
    madera: G(.45, '#86552f'), maderaO: G(.64, '#5a361b'), maderaC: G(.3, '#a8723f'),
    fondo: G(.84, '#1b2744'), fondoC: G(.72, '#2c3d63'),
    muro: G(.86, '#3b1b20'), muroC: G(.74, '#5a2c30'),
    luz: G(0, '#fff3d2'), negro: G(1, '#0d0907'), papel: G(.04, '#f4ead2'), hierro: G(.9, '#221e1d'), cuerda: G(.55, '#9a8460'),
    cielo: G(.93, '#131a2f'), estrella: G(0, '#fff6dc'),
    estuco: G(.36, '#b69c7c'), estucoO: G(.55, '#8a7157'), estucoC: G(.22, '#cfb999'),
    ladrillo: G(.56, '#8e4934'), ladrilloO: G(.74, '#5c2c1f'), mortero: G(.3, '#b5a38a'),
    ventana: G(.06, '#f7da92'), ventanaO: G(.86, '#1c2236'), marco: G(.66, '#4d3a2c'),
    piedra: G(.6, '#5f5b5c'), piedraC: G(.42, '#85807d'), banqueta: G(.4, '#9a9087'), banquetaO: G(.56, '#776d65'),
    toldoA: G(.1, '#efe4cc'), toldoB: G(.6, '#2f6150'),
    tapiz: G(.3, '#cf9a70'), tapizO: G(.46, '#a8694a'), tapizC: G(.18, '#e3bb8e'),
    zoclo: G(.58, '#6b3f2a'), piso: G(.5, '#7b4b2c'), pisoO: G(.66, '#53311b'),
    alfombra: G(.62, '#7c2a30'), alfombraC: G(.34, '#cf9f58'),
    cortina: G(.52, '#3f5f4a'), cortinaO: G(.7, '#26402f'),
    sillon: G(.58, '#58693c'), sillonO: G(.74, '#3a4826'),
    pantalla: G(.22, '#e9b968'), pantallaO: G(.42, '#b98339'),
    rojo: A('#c0303a'), rojoO: A('#80202a'), rosa: A('#e58a99')
  };

  // ======================================================================= TEATRO
  function borla(x, y, k) {
    k = k || 1;
    var s = trazo('M' + f(x) + ' ' + f(y) + 'V' + f(y + 10 * k), C.oroO, 2);
    s += tinta(ovalo(x, y + 16 * k, 8 * k, 8 * k), C.oro, { w: 1.6 });
    s += tinta('M' + f(x - 6 * k) + ' ' + f(y + 22 * k) + 'L' + f(x + 6 * k) + ' ' + f(y + 22 * k) + 'L' + f(x + 16 * k) + ' ' + f(y + 62 * k) + 'L' + f(x - 16 * k) + ' ' + f(y + 62 * k) + 'Z', C.oro, { w: 1.6 });
    var fl = '';
    for (var i = -14; i <= 14; i += 3.5) fl += 'M' + f(x + i * k) + ' ' + f(y + 62 * k) + 'l' + f(i * .1 * k) + ' ' + f(11 * k);
    s += trazo(fl, C.oroO, 1.4) + trazo('M' + f(x - 12 * k) + ' ' + f(y + 44 * k) + 'H' + f(x + 12 * k), C.oroO, 1.4);
    return s;
  }
  // un telón recogido a un lado (sx = -1 izquierda, 1 derecha), con sus pliegues, la cuerda y la borla
  function telonLado(sx) {
    var OX = 40, TY = 200, BY = 1090, TIE = 770, IN0 = 350, INT = 150, INB = 236, n = 7, s = '';
    function inner(y) {
      if (y <= TIE) { var k = (y - TY) / (TIE - TY); k = k * k * (3 - 2 * k); return IN0 + (INT - IN0) * k; }
      return INT + (INB - INT) * Math.sqrt((y - TIE) / (BY - TIE));
    }
    function X(x) { return sx < 0 ? x : 900 - x; }
    function borde(k, y) { return X(OX + (inner(y) - OX) * k); }
    var ys = [];
    for (var y = TY; y < BY; y += 22) ys.push(y);
    ys.push(BY);
    for (var i = 0; i < n; i++) {
      var a = i / n, b = (i + 1) / n, m = a + (b - a) * .46;
      var L = ys.map(function (y) { return [borde(a, y), y]; }), Rt = ys.map(function (y) { return [borde(b, y), y]; }), M = ys.map(function (y) { return [borde(m, y), y]; });
      var ul = L[L.length - 1], ur = Rt[Rt.length - 1];
      var d = 'M' + pts(L) + 'Q' + f((ul[0] + ur[0]) / 2) + ' ' + f(BY + 22) + ' ' + f(ur[0]) + ' ' + f(BY) + 'L' + pts(Rt.slice().reverse()) + 'Z';
      var ds = 'M' + pts(L) + 'L' + pts(M.slice().reverse()) + 'Z';
      var xs = L.concat(Rt).map(function (p) { return p[0]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
      s += relleno(d, C.telon);
      s += relleno(ds, C.telonO, .5);
      s += rayas(d, [x0, TY, x1 - x0, BY - TY + 30], { ang: 86, paso: 4.6, w: .9, op: .35, tok: C.telonO });
      s += rayas(ds, [x0, TY, x1 - x0, BY - TY + 30], { ang: 86, paso: 4.6, w: 1.1, op: .6, tok: C.telonO });
      s += trazo(linea(ys.map(function (y) { return [borde(a + (b - a) * .76, y), y]; }).slice(1, -1)), C.telonC, 3.4, ' opacity=".75"');
      s += trazo(d, TINTA, 1.8);
    }
    var tx0 = X(OX - 30), tx1 = X(INT + 16), cx = (tx0 + tx1) / 2;
    s += tinta('M' + f(tx0) + ' ' + f(TIE - 14) + 'Q' + f(cx) + ' ' + f(TIE + 16) + ' ' + f(tx1) + ' ' + f(TIE - 8) + 'L' + f(tx1) + ' ' + f(TIE + 10) + 'Q' + f(cx) + ' ' + f(TIE + 36) + ' ' + f(tx0) + ' ' + f(TIE + 6) + 'Z', C.oro, { w: 2 });
    s += trazo('M' + f(tx0) + ' ' + f(TIE - 4) + 'Q' + f(cx) + ' ' + f(TIE + 26) + ' ' + f(tx1) + ' ' + f(TIE + 1), C.oroO, 1.4, ' stroke-dasharray="6 5"');
    s += borla(X(INT + 8), TIE + 14, 1.1);
    var bx = sx < 0 ? OX - 40 : 900 - IN0 - 10;
    return svg([bx, TY - 10, IN0 + 60, BY - TY + 60], s);
  }
  // la bambalina: la tira de arriba con sus festones, flecos y colas con borla
  function bambalina() {
    var s = '', x0 = 40, x1 = 860, top = 196, n = 4, w = (x1 - x0) / n;
    var banda = rect(x0 - 30, top - 52, x1 - x0 + 60, 74);
    s += tinta(banda, C.telonO, { w: 2.4 }) + rayasCaja(null, [x0 - 30, top - 52, x1 - x0 + 60, 74], { ang: 88, paso: 5, w: 1, op: .45, tok: C.negro });
    s += trazo('M' + f(x0 - 30) + ' ' + f(top + 16) + 'H' + f(x1 + 30), C.oro, 5) + puntos('M' + f(x0 - 30) + ' ' + f(top + 16) + 'H' + f(x1 + 30), C.oroO, 3, 9);
    for (var i = 0; i < n; i++) {
      var a = x0 + i * w - 10, b = a + w + 20, m = (a + b) / 2, fondo = top + 168, cy = 2 * fondo - top;
      var d = 'M' + f(a) + ' ' + f(top) + 'L' + f(b) + ' ' + f(top) + 'Q' + f(m) + ' ' + f(cy) + ' ' + f(a) + ' ' + f(top) + 'Z';
      s += relleno(d, C.telon);
      s += recorte(d, rayas(null, [a, top, b - a, fondo - top + 8], { ang: 4, paso: 5, w: 1, op: .4, tok: C.telonO }) + relleno('M' + f(a) + ' ' + f(top) + 'L' + f(m) + ' ' + f(top) + 'L' + f(m) + ' ' + f(fondo + 10) + 'Z', C.telonO, .35));
      for (var j = 1; j <= 3; j++) {
        var cj = top + (cy - top) * j / 4.4;
        s += trazo('M' + f(a + 16 * j) + ' ' + f(top + 4) + 'Q' + f(m) + ' ' + f(cj) + ' ' + f(b - 16 * j) + ' ' + f(top + 4), C.telonO, 2.4);
        s += trazo('M' + f(a + 16 * j + 8) + ' ' + f(top + 8) + 'Q' + f(m) + ' ' + f(cj + 8) + ' ' + f(b - 16 * j - 8) + ' ' + f(top + 8), C.telonC, 1.8, ' opacity=".7"');
      }
      s += trazo(d, TINTA, 2);
      var fr = '';
      for (var q = .03; q < 1; q += .03) { var v = 1 - q, px = v * v * b + 2 * v * q * m + q * q * a, py = v * v * top + 2 * v * q * cy + q * q * top; fr += 'M' + f(px) + ' ' + f(py) + 'l0 15'; }
      s += trazo(fr, C.oro, 2.4) + trazo(fr.replace(/l0 15/g, 'l0 15'), C.oroO, .8);
    }
    for (i = 0; i <= n; i++) {
      var x = x0 + i * w;
      var jd = 'M' + f(x - 22) + ' ' + f(top) + 'L' + f(x + 22) + ' ' + f(top) + 'L' + f(x + 15) + ' ' + f(top + 214) + 'L' + f(x) + ' ' + f(top + 240) + 'L' + f(x - 15) + ' ' + f(top + 214) + 'Z';
      s += tinta(jd, C.telonO, { w: 2 }) + trazo('M' + f(x - 7) + ' ' + f(top + 10) + 'L' + f(x - 4) + ' ' + f(top + 222) + 'M' + f(x + 8) + ' ' + f(top + 10) + 'L' + f(x + 6) + ' ' + f(top + 210), C.telon, 2.4);
      s += borla(x, top + 240, .95);
    }
    return svg([x0 - 40, top - 60, x1 - x0 + 80, 380], s);
  }
  // el marco del escenario (proscenio): muro, moldura dorada, pilastras y un abanico art déco arriba
  function arco(o) {
    return 'M' + f(70 - o) + ' 1300V300C' + f(70 - o) + ' ' + f(214 - o * .9) + ' ' + f(236 - o * .6) + ' ' + f(176 - o) + ' 450 ' + f(176 - o) +
      'C' + f(664 + o * .6) + ' ' + f(176 - o) + ' ' + f(830 + o) + ' ' + f(214 - o * .9) + ' ' + f(830 + o) + ' 300V1300';
  }
  function proscenio() {
    var s = '', ext = rect(-300, -400, 1500, 2100), hueco = arco(0) + 'Z';
    s += '<path d="' + ext + hueco + '" fill="' + C.muro + '" fill-rule="evenodd"/>';
    s += recorte(ext + hueco, rayas(null, [-300, -400, 1500, 2100], { ang: 32, paso: 7, w: 1, op: .4, tok: C.negro }), true);
    s += '<path d="' + arco(38) + 'Z' + hueco + '" fill="' + C.oro + '" fill-rule="evenodd"/>';
    s += recorte(arco(38) + 'Z' + hueco, rayas(null, [-300, -400, 1500, 2100], { ang: -50, paso: 6, w: 1, op: .35, tok: C.oroO }), true);
    s += trazo(arco(0), TINTA, 2.4) + trazo(arco(8), C.oroO, 1.6) + trazo(arco(30), C.oroO, 1.6) + trazo(arco(38), TINTA, 2.2);
    s += puntos(arco(19), C.oroO, 6, 12);
    // pilastras a los lados con estrías
    [-1, 1].forEach(function (sx) {
      var x = sx < 0 ? -60 : 878, w = 82;
      s += tinta(rect(x, 330, w, 980), C.muroC, { w: 2 });
      var e = '';
      for (var i = 1; i < 5; i++) e += 'M' + f(x + i * w / 5) + ' 360V1290';
      s += trazo(e, C.negro, 2.2, ' opacity=".6"') + tinta(rect(x - 8, 320, w + 16, 26), C.oro, { w: 1.8 });
    });
    // friso con dentículos
    var den = '';
    for (var x = -300; x < 1200; x += 22) den += rect(x, 70, 12, 16);
    s += tinta(rect(-300, 60, 1500, 40), C.muroC, { w: 2 }) + relleno(den, C.oroO, .9) + trazo('M-300 100H1200', C.oro, 3);
    // abanico en la clave del arco
    var ab = 'M370 140A80 80 0 0 1 530 140Z';
    s += tinta(ab, C.oro, { w: 2.2 });
    var rr = '';
    for (var k = 1; k < 12; k++) { var a = Math.PI + k * Math.PI / 12; rr += 'M450 140L' + f(450 + Math.cos(a) * 76) + ' ' + f(140 + Math.sin(a) * 76); }
    s += trazo(rr, C.oroO, 1.6) + trazo('M414 140A36 36 0 0 1 486 140M392 140A58 58 0 0 1 508 140', C.oroO, 1.6);
    s += tinta(rect(360, 138, 180, 14), C.oro, { w: 1.8 });
    return svg([-300, -400, 1500, 1700], s);
  }
  // el telón de fondo: terciopelo oscuro con caída vertical
  function fondoTeatro() {
    var s = '', d = rect(40, 120, 820, 980);
    s += relleno(d, C.fondo);
    var t = '';
    for (var x = 52; x < 860; x += 64) t += 'M' + f(x) + ' 130Q' + f(x + 10) + ' 600 ' + f(x - 4) + ' 1090';
    s += trazo(t, C.fondoC, 10, ' opacity=".55"') + rayasCaja(null, [40, 120, 820, 980], { ang: 90, paso: 5.4, w: 1, op: .4, tok: C.negro });
    return svg([40, 120, 820, 980], s);
  }
  // el piso del escenario en perspectiva, la orilla y las candilejas
  function tablado() {
    var s = '', atras = 1070, frente = 1262, d = poli([[40, atras], [860, atras], [1120, frente], [-220, frente]]);
    s += tinta(d, C.madera, { w: 2 });
    var t = '', k = (frente - atras) / (atras - 520);
    for (var x = 48; x <= 860; x += 30) t += 'M' + f(x) + ' ' + atras + 'L' + f(x + (x - 450) * k) + ' ' + frente;
    s += '<path d="' + t + '" stroke="' + C.maderaO + '" stroke-width="' + pluma(1.5) + '"/>';
    sembrar(5);
    var c = '';
    for (var i = 0; i < 46; i++) {
      var yy = rnd(atras + 8, frente - 6), kk = (yy - atras) / (frente - atras), xx = rnd(60, 840), xa = 450 + (xx - 450) * (1 + kk * k * 1.9);
      c += 'M' + f(xa) + ' ' + f(yy) + 'h' + f(28 * (1 + kk * .4));
    }
    s += trazo(c, C.maderaO, 1.3);
    s += recorte(d, rayas(null, [-220, atras, 1340, 60], { ang: 0, paso: 4.4, w: 1, op: .6, tok: C.maderaO }));
    return svg([-220, atras - 6, 1340, frente - atras + 12], s);
  }
  var LAMPARAS = [110, 250, 390, 510, 650, 790];
  function candilejas() {
    var s = '', y = 1262;
    s += tinta(rect(-220, y, 1340, 46), C.maderaO, { w: 2.2 }) + rayasCaja(null, [-220, y, 1340, 46], { ang: 0, paso: 5, w: 1, op: .5, tok: C.negro });
    s += trazo('M-220 ' + (y + 5) + 'H1120', C.oro, 3.4);
    LAMPARAS.forEach(function (x) {
      s += tinta(ovalo(x, y - 4, 13, 8), C.luz, { w: 1.4 });
      s += tinta('M' + (x - 40) + ' ' + (y + 4) + 'Q' + x + ' ' + (y - 42) + ' ' + (x + 40) + ' ' + (y + 4) + 'Q' + x + ' ' + (y - 14) + ' ' + (x - 40) + ' ' + (y + 4) + 'Z', C.hierro, { w: 1.8 });
    });
    s += relleno(rect(-220, y + 46, 1340, 420), C.negro);
    s += trazo('M-220 ' + (y + 120) + 'H1120', C.oro, 5) + trazo('M-220 ' + (y + 128) + 'H1120', C.oroO, 1.4);
    var p = '';
    for (var x = -200; x < 1120; x += 130) p += 'M' + x + ' ' + (y + 120) + 'V' + (y + 300);
    s += trazo(p, C.oroO, 3.2);
    return svg([-220, y - 50, 1340, 520], s);
  }
  // la luz de las candilejas: rayos de grabado que suben del piso
  function candilejasLuz() {
    var s = '', y = 1256;
    LAMPARAS.forEach(function (x) {
      var r = '';
      for (var a = -60; a <= 60; a += 10) { var q = a / R; r += 'M' + f(x + Math.sin(q) * 22) + ' ' + f(y - Math.cos(q) * 10) + 'L' + f(x + Math.sin(q) * 104) + ' ' + f(y - Math.cos(q) * 84); }
      s += trazo(r, C.luz, 1.8, ' opacity=".32"');
      s += relleno(ovalo(x, y - 4, 26, 14), C.luz, .6);
    });
    return svg([-60, 1110, 1020, 170], s);
  }
  // la orilla de la primera fila de butacas, en sombra (primer plano)
  function butacasSilueta() {
    var s = '';
    for (var x = -230; x < 1100; x += 152) {
      var d = 'M' + f(x) + ' 1640V1500Q' + f(x) + ' 1466 ' + f(x + 30) + ' 1462H' + f(x + 104) + 'Q' + f(x + 134) + ' 1466 ' + f(x + 134) + ' 1500V1640Z';
      s += tinta(d, C.telonO, { w: 2.2 }) + trazo('M' + f(x + 10) + ' 1496Q' + f(x + 12) + ' 1472 ' + f(x + 34) + ' 1470H' + f(x + 100), C.telon, 3);
      s += recorte(d, rayas(null, [x, 1460, 134, 180], { ang: 80, paso: 5, w: 1, op: .6, tok: C.negro }));
    }
    return svg([-240, 1450, 1380, 200], s);
  }
  // una butaca de frente (origen: el piso al centro), a escala k
  function butaca(x, y, k, ocupada) {
    var s = '', w = 128 * k, h = 178 * k, ct = y - 196 * k, r = 26 * k;
    var resp = 'M' + f(x - w / 2) + ' ' + f(ct + 4 * k) + 'V' + f(ct - h + r) + 'Q' + f(x - w / 2) + ' ' + f(ct - h) + ' ' + f(x - w / 2 + r) + ' ' + f(ct - h) + 'H' + f(x + w / 2 - r) + 'Q' + f(x + w / 2) + ' ' + f(ct - h) + ' ' + f(x + w / 2) + ' ' + f(ct - h + r) + 'V' + f(ct + 4 * k) + 'Z';
    s += tinta(resp, C.telon, { w: 2 });
    s += recorte(resp, rayas(null, [x - w / 2, ct - h, w * .36, h + 6], { ang: 84, paso: 4.6, w: 1, op: .6, tok: C.telonO }));
    s += trazo('M' + f(x - w * .18) + ' ' + f(ct - h + 14 * k) + 'V' + f(ct - 10 * k) + 'M' + f(x + w * .18) + ' ' + f(ct - h + 14 * k) + 'V' + f(ct - 10 * k), C.telonO, 1.8);
    s += trazo('M' + f(x - w / 2 + 10 * k) + ' ' + f(ct - h + 10 * k) + 'H' + f(x + w / 2 - 10 * k), C.telonC, 2, ' opacity=".8"');
    if (!ocupada) s += tinta(poli([[x - w / 2 - 4 * k, ct - 4 * k], [x + w / 2 + 4 * k, ct - 4 * k], [x + w / 2, ct + 30 * k], [x - w / 2, ct + 30 * k]]), C.telonC, { w: 1.8 });
    s += tinta(rect(x - w / 2, ct + 30 * k, w, y - ct - 30 * k), C.negro, { w: 1.6 });
    [-1, 1].forEach(function (sx) {
      var ax = x + sx * (w / 2 + 9 * k);
      s += tinta(rect(ax - 7 * k, ct - 46 * k, 14 * k, y - ct + 46 * k), C.maderaO, { w: 1.6 });
      s += tinta(ovalo(ax, ct - 48 * k, 11 * k, 6 * k), C.madera, { w: 1.4 });
    });
    return s;
  }
  var FILAS = [[3620, 1.18], [3420, 1.02], [3240, .9], [3080, .79], [2940, .7], [2815, .63], [2705, .57]];
  // la sala vacía vista desde el escenario; ella se sienta en la fila 'fila' al centro
  function sala() {
    var s = '';
    s += relleno(rect(-300, 1880, 1500, 900), C.muro);
    s += rayasCaja(null, [-300, 1880, 1500, 900], { ang: 90, paso: 9, w: 1, op: .35, tok: C.negro });
    // el palco: frente curvo con moldura dorada y butaquitas arriba
    for (var x = -260; x < 1180; x += 64) s += butaca(x, 2290, .38, true);
    var palco = 'M-300 2300Q450 2380 1200 2300V2420Q450 2500 -300 2420Z';
    s += tinta(palco, C.muroC, { w: 2.4 });
    s += trazo('M-300 2312Q450 2392 1200 2312', C.oro, 6) + trazo('M-300 2408Q450 2488 1200 2408', C.oro, 4);
    s += puntos('M-300 2360Q450 2440 1200 2360', C.oro, 7, 16);
    // puertas de salida bajo el palco, con su letrero (el texto va en HTML)
    [120, 780].forEach(function (x) {
      s += tinta(rect(x - 70, 2470, 140, 260), C.negro, { w: 2 }) + trazo('M' + x + ' 2470V2730', C.muroC, 2);
      s += tinta(rect(x - 54, 2432, 108, 30), C.luz, { w: 1.8 });
    });
    // candelabros de pared
    [-40, 280, 620, 940].forEach(function (x) {
      s += trazo('M' + x + ' 2560V2530Q' + x + ' 2516 ' + (x + 14) + ' 2512', C.oroO, 3);
      s += tinta('M' + (x - 16) + ' 2534L' + (x + 16) + ' 2534L' + (x + 10) + ' 2508L' + (x - 10) + ' 2508Z', C.luz, { w: 1.6 });
      s += relleno(ovalo(x, 2524, 44, 30), C.luz, .18);
    });
    return svg([-300, 1880, 1500, 900], s);
  }
  function filasButacas(desde, hasta, filaElla) {
    var s = '';
    for (var r = hasta; r >= desde; r--) {
      var y = FILAS[r][0], k = FILAS[r][1], paso = 158 * k;
      for (var j = -6; j <= 6; j++) {
        var x = 450 + j * paso;
        if (x < -260 || x > 1160) continue;
        s += butaca(x, y, k, r === filaElla && j === 0);
      }
    }
    return s;
  }
  function platea(filaElla) {
    return {
      atras: svg([-300, 2350, 1500, 1000], filasButacas(filaElla, FILAS.length - 1, filaElla)),
      frente: svg([-300, 2900, 1500, 760], filasButacas(0, filaElla - 1, -1))
    };
  }
  // el micrófono de carbón: anillo con resortes en un pie
  function microfono() {
    var s = '', y = -318;
    s += tinta(ovalo(0, -6, 36, 10), C.hierro, { w: 2 });
    s += tinta(rect(-3.5, y + 28, 7, -y - 34), C.hierro, { w: 1.4 });
    s += '<circle cx="0" cy="' + y + '" r="30" fill="none" stroke="' + C.hierro + '" stroke-width="' + pluma(6) + '"/>';
    s += '<circle cx="0" cy="' + y + '" r="30" fill="none" stroke="' + C.oroC + '" stroke-width="' + pluma(1.4) + '" stroke-dasharray="10 30"/>';
    var res = '';
    [45, 135, 225, 315].forEach(function (g) {
      var a = g / R, x0 = Math.cos(a) * 17, y0 = Math.sin(a) * 17, x1 = Math.cos(a) * 29, y1 = Math.sin(a) * 29, nx = -Math.sin(a) * 3, ny = Math.cos(a) * 3, z = 'M' + f(x0) + ' ' + f(y + y0);
      for (var i = 1; i <= 5; i++) { var q = i / 5, sg = i % 2 ? 1 : -1; z += 'L' + f(x0 + (x1 - x0) * q + nx * sg * (i < 5 ? 1 : 0)) + ' ' + f(y + y0 + (y1 - y0) * q + ny * sg * (i < 5 ? 1 : 0)); }
      res += z;
    });
    s += trazo(res, C.oroO, 1.4);
    s += tinta(ovalo(0, y, 16, 16), C.oro, { w: 1.8 });
    s += tinta(ovalo(0, y, 10, 10), C.hierro, { w: 1 });
    s += trazo('M-6 ' + (y - 3) + 'h12M-7 ' + y + 'h14M-6 ' + (y + 3) + 'h12', C.oroC, .9);
    return svg([-42, y - 40, 84, -y + 50], s);
  }
  // el letrero que baja del telar con dos cuerdas (las letras van en HTML)
  function letrero(w, h) {
    var s = '';
    s += trazo('M' + f(-w / 2 + 40) + ' 0V-1500M' + f(w / 2 - 40) + ' 0V-1500', C.cuerda, 2.6);
    var d = rect(-w / 2, 0, w, h);
    s += tinta(d, C.madera, { w: 2.8 }) + tinta(rect(-w / 2 + 12, 12, w - 24, h - 24), C.papel, { w: 1.8 });
    s += recorte(rect(-w / 2 + 12, 12, w - 24, h - 24), rayas(null, [-w / 2, h * .55, w, h * .5], { ang: 0, paso: 5, w: .9, op: .3 }));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { s += '<circle cx="' + f(c[0] * (w / 2 - 6)) + '" cy="' + f(c[1] < 0 ? 6 : h - 6) + '" r="3" fill="' + C.hierro + '"/>'; });
    return svg([-w / 2 - 10, -1500, w + 20, h + 1510], s);
  }
  // la luna de papel acostada (de cuna), con su cara dormida y sus alambres
  function lunaCuna(Rr, alto) {
    var c = .4, r = .88 * Rr, yi = (r * r - Rr * Rr - c * c * Rr * Rr) / (2 * c * Rr), xi = Math.sqrt(Rr * Rr - yi * yi), s = '';
    var d = 'M' + f(-xi) + ' ' + f(yi) + 'A' + f(Rr) + ' ' + f(Rr) + ' 0 1 0 ' + f(xi) + ' ' + f(yi) + 'A' + f(r) + ' ' + f(r) + ' 0 1 1 ' + f(-xi) + ' ' + f(yi) + 'Z';
    alto = alto || 1800;
    s += trazo('M' + f(-xi + 6) + ' ' + f(yi) + 'V' + f(-alto) + 'M' + f(xi - 6) + ' ' + f(yi) + 'V' + f(-alto), C.cuerda, 2);
    s += tinta(d, G(.12, '#e8bf4f'), { w: 3 });
    s += recorte(d, rayas(null, [0, -Rr, Rr, 2 * Rr], { ang: 60, paso: 5.4, w: 1.1, op: .55, tok: G(.5, '#a87a24') }));
    s += trazo('M' + f(-Rr * .62) + ' ' + f(Rr * .42) + 'Q' + f(-Rr * .3) + ' ' + f(Rr * .74) + ' ' + f(Rr * .2) + ' ' + f(Rr * .78), G(.4, '#b98a2f'), 2);
    // la cara: ojo cerrado, chapita y sonrisa
    var fx = -Rr * .5, fy = Rr * .6;
    s += trazo('M' + f(fx - 22) + ' ' + f(fy - 10) + 'Q' + f(fx - 8) + ' ' + f(fy) + ' ' + f(fx + 6) + ' ' + f(fy - 12), TINTA, 2.6);
    s += trazo('M' + f(fx - 18) + ' ' + f(fy - 2) + 'l-4 6M' + f(fx - 8) + ' ' + f(fy + 1) + 'l-2 7M' + f(fx + 2) + ' ' + f(fy - 3) + 'l1 6', TINTA, 1.6);
    s += relleno(ovalo(fx + 30, fy + 18, 16, 9), C.rosa, .5);
    s += trazo('M' + f(fx + 6) + ' ' + f(fy + 34) + 'Q' + f(fx + 20) + ' ' + f(fy + 44) + ' ' + f(fx + 34) + ' ' + f(fy + 36), TINTA, 2.4);
    return svg([-Rr - 10, -alto, 2 * Rr + 20, alto + Rr + 14], s);
  }
  function estrellaD(x, y, r, giro) {
    var p = [];
    for (var i = 0; i < 10; i++) { var a = (i * 36 - 90 + (giro || 0)) / R, rr = i % 2 ? r * .45 : r; p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    return poli(p);
  }
  function estrellaPapel(r, hilo) {
    var s = trazo('M0 ' + f(-r) + 'V' + f(-hilo), C.cuerda, 1.8);
    var d = estrellaD(0, 0, r, 0);
    s += tinta(d, G(.1, '#efd06a'), { w: 2.4 }) + recorte(d, rayas(null, [0, -r, r, 2 * r], { ang: 50, paso: 5, w: 1, op: .5, tok: G(.45, '#b58a2a') }));
    return svg([-r - 6, -hilo, 2 * r + 12, hilo + r + 8], s);
  }
  // la etiqueta de equipaje (el texto "1000 kg" va en HTML)
  function etiqueta() {
    var s = trazo('M0 -40Q-14 -20 0 0', C.cuerda, 2);
    var d = 'M-14 0H14L30 16V92H-30V16Z';
    s += tinta(d, C.papel, { w: 2.2 }) + tinta(ovalo(0, 12, 5, 5), G(.2, '#d8c6a0'), { w: 1.4 });
    s += rayasCaja(d, [-30, 60, 60, 34], { ang: 0, paso: 4, w: .8, op: .35 });
    return svg([-36, -46, 72, 144], s);
  }
  // nube de polvo de caricatura
  function polvo(w) {
    var s = '', d = '';
    sembrar(17);
    for (var i = 0; i < 9; i++) { var x = (i / 8 - .5) * w, r = rnd(.12, .2) * w * (1 - Math.abs(i / 8 - .5)); d += ovalo(x, -r * .6, r, r * .8); }
    s += tinta(d, G(.12, '#e6dcc6'), { w: 2 });
    s += trazo('M' + f(-w * .6) + ' -6l-30 -14M' + f(w * .6) + ' -6l30 -14M' + f(-w * .5) + ' -30l-22 -26M' + f(w * .5) + ' -30l22 -26', TINTA, 2.4);
    return svg([-w * .75, -w * .45, w * 1.5, w * .5], s);
  }

  // ======================================================================= CALLE DE NOCHE
  function cielo(x0, x1, y0, y1, sem) {
    var s = relleno(rect(x0, y0, x1 - x0, y1 - y0), C.cielo);
    s += rayasCaja(null, [x0, y0, x1 - x0, y1 - y0], { ang: 0, paso: 6, w: 1, op: .3, tok: C.negro });
    sembrar(sem || 3);
    var e = '';
    for (var i = 0; i < (x1 - x0) / 30; i++) { var x = rnd(x0, x1), y = rnd(y0, y1), r = rnd(1.2, 3); e += ovalo(x, y, r, r); }
    s += relleno(e, C.estrella, .9);
    return s;
  }
  function ladrillos(x, y, w, h) {
    var s = relleno(rect(x, y, w, h), C.ladrillo), t = '';
    for (var yy = y + 16, fila = 0; yy < y + h; yy += 16, fila++) {
      t += 'M' + f(x) + ' ' + f(yy) + 'H' + f(x + w);
      for (var xx = x + (fila % 2 ? 22 : 0); xx < x + w; xx += 44) t += 'M' + f(xx) + ' ' + f(yy - 16) + 'V' + f(yy);
    }
    s += '<path d="' + t + '" stroke="' + C.mortero + '" stroke-width="' + pluma(2) + '" opacity=".75"/>';
    s += rayasCaja(null, [x, y, w, h], { ang: 60, paso: 7, w: 1, op: .28, tok: C.ladrilloO });
    return s;
  }
  function ventana(x, y, w, h, prendida, op) {
    op = op || {};
    var s = tinta(rect(x - 8, y - 8, w + 16, h + 16), C.marco, { w: 2 });
    s += relleno(rect(x, y, w, h), prendida ? C.ventana : C.ventanaO);
    if (prendida && op.silueta) s += relleno(ovalo(x + w * .55, y + h * .52, w * .16, h * .2) + rect(x + w * .3, y + h * .66, w * .5, h * .34), C.marco, .7);
    if (prendida) s += relleno(rect(x, y, w * .26, h), C.marco, .25);
    s += trazo('M' + f(x + w / 2) + ' ' + f(y) + 'V' + f(y + h) + 'M' + f(x) + ' ' + f(y + h * .45) + 'H' + f(x + w), C.marco, 3.2);
    s += tinta(rect(x - 14, y + h + 6, w + 28, 12), C.estucoO, { w: 1.8 });
    if (op.maceta) {
      s += tinta(rect(x - 6, y + h - 22, w + 12, 28), C.maderaO, { w: 1.8 });
      sembrar(op.maceta);
      var hj = '';
      for (var i = 0; i < 9; i++) hj += ovalo(x + rnd(0, w), y + h - 26 + rnd(-8, 4), rnd(8, 13), rnd(6, 9));
      s += tinta(hj, G(.6, '#3d6a3a'), { w: 1.4 });
      for (i = 0; i < 4; i++) s += relleno(ovalo(x + rnd(6, w - 6), y + h - 30 + rnd(-6, 4), 4, 4), C.rojo);
    }
    return s;
  }
  function cornisa(x, w, y) {
    var s = tinta(rect(x - 14, y - 30, w + 28, 30), C.estucoO, { w: 2 }), d = '';
    for (var xx = x - 8; xx < x + w + 8; xx += 20) d += rect(xx, y, 10, 12);
    return s + relleno(d, C.estucoO) + trazo('M' + f(x - 14) + ' ' + f(y - 22) + 'H' + f(x + w + 14), C.estucoC, 2);
  }
  // un edificio: estuco o ladrillo, con ventanas (algunas prendidas)
  function edificio(x, w, top, base, op) {
    op = op || {};
    sembrar(op.semilla || 1);
    var s = '';
    if (op.ladrillo) s += ladrillos(x, top, w, base - top);
    else {
      s += relleno(rect(x, top, w, base - top), C.estuco);
      var t = '';
      for (var yy = top + 40; yy < base; yy += 40) t += 'M' + f(x) + ' ' + f(yy) + 'H' + f(x + w);
      s += trazo(t, C.estucoO, 1.2, ' opacity=".6"') + rayasCaja(null, [x, top, w, base - top], { ang: 70, paso: 6.5, w: 1, op: .25, tok: C.estucoO });
    }
    s += trazo(rect(x, top, w, base - top), TINTA, 2.2);
    s += cornisa(x, w, top);
    var cols = Math.max(1, Math.round(w / 170)), paso = w / cols;
    for (var yy2 = top + 70; yy2 < (op.hasta || base - 330); yy2 += 230) {
      for (var i = 0; i < cols; i++) {
        var vx = x + paso * i + paso / 2 - 38;
        s += ventana(vx, yy2, 76, 120, rnd() < (op.luz == null ? .4 : op.luz), { silueta: rnd() < .25, maceta: rnd() < .3 ? 9 + i : 0 });
      }
    }
    return s;
  }
  function banqueta(x0, x1, y0, y1) {
    var s = tinta(rect(x0, y0, x1 - x0, y1 - y0), C.banqueta, { w: 2 }), t = '';
    for (var x = x0; x < x1; x += 120) t += 'M' + f(x) + ' ' + f(y0) + 'L' + f(x + (x - 450) * .18) + ' ' + f(y1);
    s += trazo(t + 'M' + f(x0) + ' ' + f((y0 + y1) / 2) + 'H' + f(x1), C.banquetaO, 1.6);
    s += tinta(rect(x0, y1, x1 - x0, 26), C.banquetaO, { w: 2 }) + rayasCaja(null, [x0, y1, x1 - x0, 26], { ang: 0, paso: 4.4, w: 1, op: .5 });
    return s;
  }
  function adoquines(x0, x1, y0, y1, sem) {
    sembrar(sem || 8);
    var s = relleno(rect(x0, y0, x1 - x0, y1 - y0), G(.82, '#2e2c2f')), p = '', c = '';
    for (var y = y0 + 4, fila = 0; y < y1; fila++) {
      var h = 16 + (y - y0) * .05;
      for (var x = x0 + (fila % 2 ? -10 : -30) + rnd(0, 10); x < x1; ) {
        var w = (34 + rnd(0, 18)) * (1 + (y - y0) * .002);
        p += 'M' + f(x + 3) + ' ' + f(y + 2) + 'h' + f(w - 6) + 'q3 0 3 3v' + f(h - 7) + 'q0 3 -3 3h' + f(-(w - 6)) + 'q-3 0 -3 -3v' + f(-(h - 7)) + 'q0 -3 3 -3Z';
        c += 'M' + f(x + 6) + ' ' + f(y + 4) + 'h' + f(w * .5);
        x += w;
      }
      y += h;
    }
    s += '<path d="' + p + '" fill="' + C.piedra + '" stroke="' + TINTA + '" stroke-width="' + pluma(1.2) + '"/>';
    s += trazo(c, C.piedraC, 2, ' opacity=".8"');
    return s;
  }
  function farol(x, base, h) {
    var s = '', top = base - h;
    s += tinta(poli([[x - 30, base], [x + 30, base], [x + 22, base - 40], [x - 22, base - 40]]), C.hierro, { w: 2 });
    s += tinta(poli([[x - 14, base - 40], [x + 14, base - 40], [x + 8, top + 70], [x - 8, top + 70]]), C.hierro, { w: 2 });
    s += trazo('M' + (x - 3) + ' ' + (base - 50) + 'V' + (top + 80), G(.5, '#5d5a5a'), 1.6);
    s += trazo('M' + (x - 34) + ' ' + (top + 96) + 'H' + (x + 34), C.hierro, 5);
    s += tinta(poli([[x - 16, top + 70], [x + 16, top + 70], [x + 12, top + 58], [x - 12, top + 58]]), C.hierro, { w: 1.8 });
    var vid = poli([[x - 24, top + 58], [x + 24, top + 58], [x + 34, top - 10], [x - 34, top - 10]]);
    s += tinta(vid, C.luz, { w: 2.4 }) + trazo('M' + x + ' ' + (top + 58) + 'V' + (top - 10) + 'M' + (x - 12) + ' ' + (top + 58) + 'L' + (x - 17) + ' ' + (top - 10) + 'M' + (x + 12) + ' ' + (top + 58) + 'L' + (x + 17) + ' ' + (top - 10), C.hierro, 1.8);
    s += relleno(ovalo(x, top + 28, 8, 12), A('#f6c35a'));
    s += tinta(poli([[x - 44, top - 10], [x + 44, top - 10], [x, top - 52]]), C.hierro, { w: 2 }) + tinta(ovalo(x, top - 58, 7, 7), C.hierro, { w: 1.4 });
    return s;
  }
  // los rayos de luz del farol y el charco de luz en el piso
  function farolLuz(x, base, h) {
    var s = '', top = base - h, r = '';
    for (var a = -60; a <= 60; a += 6) { var q = a / R; r += 'M' + f(x + Math.sin(q) * 40) + ' ' + f(top + 30 + Math.cos(q) * 30) + 'L' + f(x + Math.sin(q) * 430) + ' ' + f(top + 30 + Math.cos(q) * 520); }
    s += trazo(r, C.luz, 2.2, ' opacity=".3"');
    s += relleno(ovalo(x, base + 6, 300, 50), C.luz, .3) + relleno(ovalo(x, top + 24, 90, 90), C.luz, .16);
    return svg([x - 460, top - 80, 920, h + 150], s);
  }
  // banca de parque (hierro y tablas); el asiento queda a la altura de la cadera de los muñecos
  function banca(x, base, w, alto) {
    alto = alto || 196;
    var s = '', sy = base - alto;
    [-1, 1].forEach(function (sx) {
      var lx = x + sx * (w / 2 - 22);
      s += trazo('M' + f(lx - sx * 16) + ' ' + f(base) + 'Q' + f(lx + sx * 8) + ' ' + f(base - alto * .5) + ' ' + f(lx) + ' ' + f(sy), C.hierro, 7);
      s += trazo('M' + f(lx) + ' ' + f(sy) + 'V' + f(sy - 196), C.hierro, 6);
      s += trazo('M' + f(lx) + ' ' + f(sy - 6) + 'Q' + f(lx + sx * 30) + ' ' + f(sy - 30) + ' ' + f(lx + sx * 16) + ' ' + f(sy - 76) + 'q' + f(-sx * 10) + ' -14 ' + f(-sx * 22) + ' 2', C.hierro, 6);
    });
    for (var i = 0; i < 3; i++) s += tinta(rect(x - w / 2, sy - 190 + i * 46, w, 30), C.madera, { w: 1.8 });
    s += rayasCaja(null, [x - w / 2, sy - 190, w, 122], { ang: 0, paso: 5, w: .9, op: .3 });
    s += tinta(rect(x - w / 2 - 12, sy - 8, w + 24, 20), C.madera, { w: 1.8 }) + tinta(rect(x - w / 2 - 8, sy + 12, w + 16, 14), C.maderaO, { w: 1.6 });
    return s;
  }
  // el calendario de pared (los números van en HTML)
  function calendario() {
    var s = tinta(rect(-70, -10, 140, 200), C.maderaO, { w: 2.2 });
    s += tinta(rect(-60, 22, 120, 158), C.papel, { w: 1.8 }) + tinta(rect(-60, 22, 120, 34), C.rojo, { w: 1.6 });
    s += trazo('M-40 14v16M0 14v16M40 14v16', C.hierro, 3) + '<circle cx="0" cy="-22" r="4" fill="' + C.hierro + '"/>' + trazo('M0 -22L-50 -8M0 -22L50 -8', C.cuerda, 1.6);
    return svg([-80, -30, 160, 220], s);
  }
  function toldo(x, y, w, prof) {
    var s = '', n = Math.round(w / 46), pw = w / n, abajo = y + prof;
    for (var i = 0; i < n; i++) {
      var a = x + i * pw, d = 'M' + f(a) + ' ' + f(y) + 'H' + f(a + pw) + 'L' + f(a + pw + 6) + ' ' + f(abajo) + 'Q' + f(a + pw / 2 + 3) + ' ' + f(abajo + 22) + ' ' + f(a + 6) + ' ' + f(abajo) + 'Z';
      s += tinta(d, i % 2 ? C.toldoB : C.toldoA, { w: 1.6 });
    }
    s += rayasCaja(null, [x, y, w + 8, prof * .5], { ang: 0, paso: 4.4, w: 1, op: .45 });
    s += tinta(rect(x - 6, y - 12, w + 20, 14), C.hierro, { w: 1.6 });
    s += trazo('M' + f(x + 6) + ' ' + f(y) + 'L' + f(x - 30) + ' ' + f(y - 70) + 'M' + f(x + w) + ' ' + f(y) + 'L' + f(x + w + 36) + ' ' + f(y - 70), C.hierro, 2.4);
    return s;
  }
  // tienda con aparador: sombreros o pasteles
  function tienda(x, w, top, base, tipo, sem) {
    var s = '', vy = top + 120, vh = base - vy - 40;
    s += tinta(rect(x, top, w, base - top), C.marco, { w: 2.2 });
    s += tinta(rect(x + 20, vy, w * .64, vh), C.ventana, { w: 2.4 });
    sembrar(sem || 4);
    var cosas = '';
    for (var i = 0; i < 4; i++) {
      var cx = x + 20 + w * .64 * (i + .5) / 4, cy = vy + vh * .72;
      cosas += trazo('M' + f(cx) + ' ' + f(cy) + 'V' + f(vy + vh), C.marco, 2.4);
      if (tipo === 'sombreros') cosas += tinta('M' + f(cx - 34) + ' ' + f(cy) + 'Q' + f(cx) + ' ' + f(cy + 10) + ' ' + f(cx + 34) + ' ' + f(cy) + 'Q' + f(cx + 20) + ' ' + f(cy - 6) + ' ' + f(cx + 20) + ' ' + f(cy - 34) + 'Q' + f(cx) + ' ' + f(cy - 46) + ' ' + f(cx - 20) + ' ' + f(cy - 34) + 'Q' + f(cx - 20) + ' ' + f(cy - 6) + ' ' + f(cx - 34) + ' ' + f(cy) + 'Z', i % 2 ? C.marco : C.estucoO, { w: 1.8 }) + trazo('M' + f(cx - 20) + ' ' + f(cy - 12) + 'Q' + f(cx) + ' ' + f(cy - 6) + ' ' + f(cx + 20) + ' ' + f(cy - 12), C.rojo, 3);
      else cosas += tinta(rect(cx - 30, cy - 40, 60, 40), C.papel, { w: 1.8 }) + tinta('M' + f(cx - 30) + ' ' + f(cy - 40) + 'Q' + f(cx - 15) + ' ' + f(cy - 28) + ' ' + f(cx) + ' ' + f(cy - 40) + 'Q' + f(cx + 15) + ' ' + f(cy - 28) + ' ' + f(cx + 30) + ' ' + f(cy - 40) + 'V' + f(cy - 50) + 'H' + f(cx - 30) + 'Z', C.rosa, { w: 1.4 }) + relleno(ovalo(cx, cy - 56, 6, 6), C.rojo);
    }
    s += cosas + trazo('M' + f(x + 20) + ' ' + f(vy + vh * .35) + 'H' + f(x + 20 + w * .64), C.marco, 2.4);
    s += relleno(rect(x + 20, vy, w * .2, vh), C.luz, .3);
    var px = x + w * .7, pw = w * .24;
    s += tinta(rect(px, vy - 20, pw, base - vy + 20), C.maderaO, { w: 2.2 }) + tinta(rect(px + 12, vy, pw - 24, vh * .5), C.ventana, { w: 1.6 });
    s += '<circle cx="' + f(px + 14) + '" cy="' + f(vy + vh * .7) + '" r="4" fill="' + C.oro + '"/>';
    s += tinta(rect(x + 10, top + 20, w - 20, 60), C.hierro, { w: 2 }) + trazo(rect(x + 18, top + 28, w - 36, 44), C.oro, 1.6);
    return s;
  }
  // la fachada del teatro: muro de estuco, puertas con luz, marquesina con focos y carteles
  function teatroFuera() {
    var s = '';
    s += relleno(rect(-300, -200, 1150, 1400), G(.5, '#8c6e58'));
    var t = '';
    for (var y = 40; y < 1200; y += 46) { t += 'M-300 ' + y + 'H850'; for (var x = -300 + (y / 46 % 2 ? 0 : 60); x < 850; x += 120) t += 'M' + x + ' ' + (y - 46) + 'V' + y; }
    s += trazo(t, C.estucoO, 1.4, ' opacity=".7"') + rayasCaja(null, [-300, -200, 1150, 1400], { ang: 70, paso: 6.5, w: 1, op: .3, tok: C.estucoO });
    s += tinta(rect(820, -200, 40, 1400), C.estucoO, { w: 2 });
    // ventanas altas en arco y la cornisa de arriba
    [-120, 120, 360, 600].forEach(function (x) {
      var v = 'M' + (x - 50) + ' 460V250A50 50 0 0 1 ' + (x + 50) + ' 250V460Z';
      s += tinta('M' + (x - 64) + ' 474V250A64 64 0 0 1 ' + (x + 64) + ' 250V474Z', C.estucoC, { w: 2 }) + tinta(v, G(.3, '#e9c98a'), { w: 2 });
      s += trazo('M' + x + ' 190V460M' + (x - 50) + ' 330H' + (x + 50), C.marco, 3) + relleno('M' + (x - 50) + ' 460V250A50 50 0 0 1 ' + x + ' 200V460Z', C.marco, .22);
      s += tinta(rect(x - 74, 474, 148, 14), C.estucoC, { w: 1.8 });
    });
    [-240, 0, 240, 480, 720].forEach(function (x) { s += tinta(rect(x - 20, -200, 40, 720), C.estucoC, { w: 1.8 }) + trazo('M' + (x - 8) + ' -190V510M' + (x + 8) + ' -190V510', C.estucoO, 1.4); });
    s += cornisa(-300, 1150, 130) + cornisa(-300, 1150, -110);
    // puertas dobles con vidrios y luz cálida adentro
    [180, 420].forEach(function (x) {
      s += tinta(rect(x - 90, 800, 180, 380), C.maderaO, { w: 2.4 });
      [-1, 1].forEach(function (sx) {
        var px = x + (sx < 0 ? -80 : 6);
        s += tinta(rect(px, 820, 74, 200), C.ventana, { w: 1.8 }) + trazo('M' + (px + 37) + ' 820V1020M' + px + ' 920h74', C.maderaO, 3);
        s += tinta(rect(px, 1040, 74, 120), C.madera, { w: 1.6 });
      });
      s += trazo('M' + (x - 10) + ' 960v40M' + (x + 10) + ' 960v40', C.oro, 4);
      s += tinta('M' + (x - 100) + ' 800Q' + x + ' 720 ' + (x + 100) + ' 800Z', C.estucoO, { w: 2 });
    });
    // carteles enmarcados a los lados
    [-150, 650].forEach(function (x, i) {
      s += tinta(rect(x - 70, 760, 140, 220), C.oro, { w: 2.2 }) + tinta(rect(x - 58, 772, 116, 196), C.papel, { w: 1.6 });
      s += relleno(corazonD(x, 860, 64), C.rojo) + trazo(corazonD(x, 860, 64), TINTA, 1.8);
      s += trazo('M' + (x - 40) + ' 930h80M' + (x - 30) + ' 948h60', TINTA, 3);
      if (i) s += trazo('M' + (x - 4) + ' 880l-8 -10 8 -8 -6 -12', TINTA, 2);
    });
    // marquesina
    var mq = rect(-260, 520, 1060, 190);
    s += tinta(mq, C.hierro, { w: 2.6 }) + tinta(rect(-240, 548, 1020, 134), C.papel, { w: 2 });
    var focos = '';
    for (var fx = -250; fx <= 790; fx += 26) focos += ovalo(fx, 532, 5, 5) + ovalo(fx, 698, 5, 5);
    s += tinta(focos, C.luz, { w: 1.2 });
    s += tinta(poli([[-270, 710], [810, 710], [790, 740], [-250, 740]]), C.estucoO, { w: 2 }) + rayasCaja(null, [-270, 710, 1080, 30], { ang: 0, paso: 4, w: 1, op: .5 });
    s += relleno('M-250 742H790L900 1180H-360Z', C.luz, .1);
    return s;
  }
  // el fotógrafo de prensa con su cámara de fuelle, la tela negra y el flash en alto (mira hacia sx)
  function fotografo(sx, variante) {
    var s = '', X = function (x) { return x * sx; };
    s += trazo('M' + X(10) + ' -300L' + X(-50) + ' 0M' + X(10) + ' -300L' + X(70) + ' 0M' + X(10) + ' -300L' + X(14) + ' 0', C.madera, 5);
    s += tinta(rect(X(-46) - (sx < 0 ? 96 : 0), -392, 96, 84), C.hierro, { w: 2 });
    var fu = '';
    for (var i = 0; i < 5; i++) fu += rect(X(50 + i * 12) - (sx < 0 ? 12 : 0), -386 + i * 4, 12, 72 - i * 8);
    s += tinta(fu, C.marco, { w: 1.4 });
    s += tinta(ovalo(X(112), -350, 14, 22), C.hierro, { w: 1.8 }) + tinta(ovalo(X(116), -350, 7, 12), C.luz, { w: 1 });
    // piernas y zapatos
    s += tinta(poli([[X(-120), -230], [X(-86), -230], [X(-84), 0], [X(-104), 0]]), G(.62, '#3a3c48'), { w: 1.8 });
    s += tinta(poli([[X(-80), -230], [X(-50), -230], [X(-58), 0], [X(-78), 0]]), G(.62, '#3a3c48'), { w: 1.8 });
    s += tinta(ovalo(X(-96), 0, 18, 8) + ovalo(X(-66), 0, 18, 8), C.hierro, { w: 1.4 });
    // la tela negra que le tapa la cabeza y la espalda
    var tela = suave([[X(-40), -396], [X(-100), -404], [X(-150), -360], [X(-156), -290], [X(-140), -226], [X(-60), -220], [X(-40), -300]], true);
    s += tinta(tela, C.negro, { w: 2.2 }) + trazo('M' + X(-110) + ' -380Q' + X(-130) + ' -300 ' + X(-112) + ' -232M' + X(-80) + ' -390Q' + X(-90) + ' -320 ' + X(-80) + ' -228', G(.7, '#3b3b46'), 1.8);
    // el brazo con el flash de magnesio
    s += tinta(poli([[X(-140), -340], [X(-122), -350], [X(-104), -470], [X(-122), -478]]), G(.62, '#3a3c48'), { w: 1.8 });
    s += tinta(ovalo(X(-112), -482, 10, 10), G(.2, '#d9b89a'), { w: 1.4 });
    s += trazo('M' + X(-112) + ' -482V' + (variante ? -540 : -520), C.hierro, 3) + tinta(rect(X(-112) - 36, (variante ? -552 : -532), 72, 12), C.hierro, { w: 1.6 });
    return svg([-200, -580, 400, 600], s);
  }
  // el destello del flash: estrella de rayos de luz
  function destello(r) {
    var s = '', rr = '';
    for (var i = 0; i < 16; i++) { var a = i * 22.5 / R, l = i % 2 ? r * .55 : r; rr += 'M' + f(Math.cos(a) * 14) + ' ' + f(Math.sin(a) * 14) + 'L' + f(Math.cos(a) * l) + ' ' + f(Math.sin(a) * l); }
    s += relleno(estrellaD(0, 0, r * .42, 0), C.luz) + trazo(rr, C.luz, 5) + relleno(ovalo(0, 0, r * .3, r * .3), C.luz);
    return svg([-r - 6, -r - 6, 2 * r + 12, 2 * r + 12], s);
  }
  function humito(w, sem) {
    sembrar(sem || 5);
    var d = '';
    for (var i = 0; i < 6; i++) d += ovalo(rnd(-w * .3, w * .3), rnd(-w * .5, 0), rnd(w * .16, w * .26), rnd(w * .14, w * .22));
    return svg([-w * .6, -w * .8, w * 1.2, w * .9], tinta(d, G(.18, '#d9d3c6'), { w: 1.6, op: .9 }));
  }
  // el paraguas rojo abierto (de frente) con su mango
  function paraguas(w) {
    var s = '', h = w * .42, n = 8, top = -h;
    var borde = 'M' + f(-w / 2) + ' 0';
    for (var i = 0; i < n; i++) { var a = -w / 2 + i * w / n, b = a + w / n; borde += 'Q' + f((a + b) / 2) + ' ' + f(-h * .16) + ' ' + f(b) + ' 0'; }
    var d = borde + 'C' + f(w * .46) + ' ' + f(-h * .9) + ' ' + f(w * .16) + ' ' + f(top) + ' 0 ' + f(top) + 'C' + f(-w * .16) + ' ' + f(top) + ' ' + f(-w * .46) + ' ' + f(-h * .9) + ' ' + f(-w / 2) + ' 0Z';
    s += trazo('M0 ' + f(top) + 'V' + f(w * .66) + 'q0 22 -18 22t-18 -16', G(.7, '#3a2418'), 4.2);
    s += tinta(d, C.rojo, { w: 2.4 });
    s += recorte(d, rayas(null, [-w / 2, top, w * .5, h], { ang: 70, paso: 5, w: 1, op: .5, tok: C.rojoO }));
    var cost = '';
    for (i = 1; i < n; i++) { var x = -w / 2 + i * w / n; cost += 'M0 ' + f(top) + 'Q' + f(x * .7) + ' ' + f(top * .45) + ' ' + f(x) + ' ' + f(-h * .06); }
    s += trazo(cost, C.rojoO, 1.8) + trazo('M0 ' + f(top) + 'v-16', C.hierro, 3);
    return svg([-w / 2 - 8, top - 22, w + 16, w * .66 + h + 50], s);
  }
  // el corazón de papel: entero o partido por en medio
  function corazonPapel(w, roto) {
    var s = '', d = corazonD(0, 0, w);
    if (!roto) {
      s += tinta(d, C.rojo, { w: 2.6 }) + recorte(d, rayas(null, [-w * .6, -w * .6, w * .5, w * 1.2], { ang: 60, paso: 5, w: 1, op: .45, tok: C.rojoO }));
      s += trazo('M' + f(w * .18) + ' ' + f(-w * .3) + 'q' + f(w * .12) + ' 0 ' + f(w * .16) + ' ' + f(w * .12), G(0, '#ffffff'), 3, ' opacity=".8"');
      return svg([-w * .7, -w * .7, w * 1.4, w * 1.4], s);
    }
    var gr = 'M' + f(0) + ' ' + f(-w * .45) + 'L' + f(-w * .08) + ' ' + f(-w * .26) + 'L' + f(w * .07) + ' ' + f(-w * .1) + 'L' + f(-w * .06) + ' ' + f(w * .08) + 'L' + f(w * .05) + ' ' + f(w * .24) + 'L0 ' + f(w * .5);
    var izq = gr + 'L' + f(-w) + ' ' + f(w) + 'L' + f(-w) + ' ' + f(-w) + 'Z', der = gr + 'L' + f(w) + ' ' + f(w) + 'L' + f(w) + ' ' + f(-w) + 'Z';
    s += '<g transform="translate(-5 2) rotate(-4)">' + recorte(izq, tinta(d, C.rojo, { w: 2.6 }) + rayas(null, [-w * .6, -w * .6, w * .5, w * 1.2], { ang: 60, paso: 5, w: 1, op: .45, tok: C.rojoO })) + trazo(gr, TINTA, 2.4) + '</g>';
    s += '<g transform="translate(5 0) rotate(3)">' + recorte(der, tinta(d, C.rojo, { w: 2.6 })) + trazo(gr, TINTA, 2.4) + '</g>';
    return svg([-w * .7, -w * .7, w * 1.4, w * 1.4], s);
  }
  // una puntada en cruz (hilo crema sobre el corazón)
  function puntada() { return svg([-10, -10, 20, 20], trazo('M-6 -6L6 6M6 -6L-6 6', G(.03, '#f6efe0'), 3)); }
  function aguja() { return svg([-40, -14, 80, 28], trazo('M-34 0H22', G(.3, '#c9c6c0'), 3) + trazo('M22 0q12 -6 14 4t-14 2', C.rojo, 2)); }
  // la lluvia: rayitas inclinadas (una tira que se repite); y lluvia de corazoncitos
  function lluvia(w, h, sem, n) {
    sembrar(sem || 2);
    var t = '';
    for (var i = 0; i < (n || 110); i++) { var x = rnd(0, w), y = rnd(0, h), l = rnd(22, 46); t += 'M' + f(x) + ' ' + f(y) + 'l' + f(-l * .16) + ' ' + f(l); }
    return svg([0, 0, w, h], trazo(t, C.luz, 2.2, ' opacity=".75"'));
  }
  function lluviaCorazones(w, h, sem) {
    sembrar(sem || 6);
    var s = '';
    for (var i = 0; i < 34; i++) { var x = rnd(0, w), y = rnd(0, h), r = rnd(12, 22); s += '<g transform="rotate(' + f(rnd(-25, 25)) + ' ' + f(x) + ' ' + f(y) + ')">' + tinta(corazonD(x, y, r), i % 3 ? C.rosa : C.rojo, { w: 1.4 }) + '</g>'; }
    return svg([0, 0, w, h], s);
  }
  function charco(x, y, w) {
    var d = suave([[x - w / 2, y], [x - w * .3, y - 12], [x + w * .1, y - 10], [x + w / 2, y - 2], [x + w * .3, y + 12], [x - w * .2, y + 10]], true);
    return tinta(d, G(.72, '#26324a'), { w: 1.6 }) + trazo('M' + f(x - w * .2) + ' ' + f(y - 2) + 'h' + f(w * .3) + 'M' + f(x + w * .05) + ' ' + f(y + 4) + 'h' + f(w * .2), C.luz, 2, ' opacity=".7"');
  }
  // burbuja de sueño (nube con bolitas)
  function burbuja(w, h) {
    var d = '';
    sembrar(12);
    for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2; d += ovalo(Math.cos(a) * w * .42, Math.sin(a) * h * .4, w * .2, h * .24); }
    d += ovalo(0, 0, w * .44, h * .42);
    var s = tinta(d, G(.04, '#f2eee4'), { w: 2.2 }) + relleno(ovalo(0, 0, w * .5, h * .48), G(.04, '#f2eee4'));
    s += tinta(ovalo(-w * .12, h * .72, 14, 11), G(.04, '#f2eee4'), { w: 1.8 }) + tinta(ovalo(-w * .2, h * .9, 8, 6), G(.04, '#f2eee4'), { w: 1.6 });
    return svg([-w * .7, -h * .7, w * 1.4, h * 1.7], s);
  }

  // ======================================================================= EL CUARTO
  function cuarto() {
    var s = '';
    // tapiz con rayas finas y florecitas
    s += relleno(rect(-300, -300, 1500, 1460), C.tapiz);
    var t = '', fl = '';
    for (var x = -300; x < 1200; x += 96) t += 'M' + x + ' -300V1160M' + (x + 8) + ' -300V1160';
    s += trazo(t, C.tapizO, 1.6, ' opacity=".7"');
    for (var y = -260, fila = 0; y < 1100; y += 110, fila++) for (x = -300 + (fila % 2 ? 48 : 0) + 4; x < 1200; x += 96) fl += ovalo(x, y - 7, 4, 6) + ovalo(x, y + 7, 4, 6) + ovalo(x - 7, y, 6, 4) + ovalo(x + 7, y, 6, 4);
    s += relleno(fl, C.tapizO, .8);
    s += rayasCaja(null, [-300, -300, 1500, 1460], { ang: 75, paso: 8, w: 1, op: .2, tok: C.tapizO });
    // moldura alta y zoclo con paneles
    s += tinta(rect(-300, 300, 1500, 16), C.zoclo, { w: 1.8 });
    s += tinta(rect(-300, 930, 1500, 230), C.zoclo, { w: 2.2 }) + tinta(rect(-300, 922, 1500, 16), G(.4, '#8e5b3a'), { w: 1.8 });
    for (x = -280; x < 1200; x += 180) s += trazo(rect(x, 960, 150, 160), G(.72, '#4b2a1a'), 2) + trazo(rect(x + 6, 966, 138, 148), G(.42, '#8e5b3a'), 1.2);
    // el piso con tablones en perspectiva y la alfombra
    s += relleno(rect(-300, 1160, 1500, 700), C.piso);
    var p = '';
    for (x = -900; x < 1800; x += 70) p += 'M' + f(450 + (x - 450) * .34) + ' 1160L' + f(x) + ' 1860';
    for (y = 1190; y < 1860; y += 34 + (y - 1160) * .1) p += 'M-300 ' + f(y) + 'H1200';
    s += trazo(p, C.pisoO, 1.3, ' opacity=".8"');
    s += tinta(ovalo(450, 1360, 420, 130), C.alfombra, { w: 2.2 }) + trazo(ovalo(450, 1360, 386, 112), C.alfombraC, 5) + trazo(ovalo(450, 1360, 340, 92), C.alfombraC, 2) + trazo(ovalo(450, 1360, 300, 76), C.rojoO, 2);
    s += recorte(ovalo(450, 1360, 420, 130), rayas(null, [30, 1230, 840, 260], { ang: 10, paso: 5, w: 1, op: .3, tok: C.negro }));
    s += relleno(rect(-300, 1160, 1500, 20), C.negro, .4);
    // cuadros: retrato ovalado, paisajito y el reloj
    s += tinta(ovalo(500, 520, 56, 70), C.oro, { w: 2.2 }) + tinta(ovalo(500, 520, 44, 58), C.papel, { w: 1.6 });
    s += relleno(ovalo(500, 506, 16, 18) + 'M472 578Q500 540 528 578Z', C.marco, .8);
    s += tinta(rect(588, 470, 110, 84), C.maderaO, { w: 2 }) + tinta(rect(598, 480, 90, 64), G(.3, '#9bb3b8'), { w: 1.4 }) + trazo('M598 530L630 504L654 524L670 512L688 530', TINTA, 1.8);
    s += trazo('M500 450V420M643 470V440', C.cuerda, 1.6);
    s += tinta(ovalo(380, 400, 40, 40), C.madera, { w: 2.2 }) + tinta(ovalo(380, 400, 30, 30), C.papel, { w: 1.4 }) + trazo('M380 400V378M380 400L394 410', TINTA, 2.2);
    return svg([-300, -300, 1500, 2160], s);
  }
  // la ventana del cuarto (marco y cortinas); lo de afuera va aparte para los relámpagos
  function ventanaCuarto() {
    var s = '', x = 80, y = 380, w = 250, h = 460;
    s += tinta(rect(x - 16, y - 16, w + 32, h + 32), C.marco, { w: 2.4 });
    s += '<path d="' + rect(x - 16, y - 16, w + 32, h + 32) + rect(x, y, w, h) + '" fill="' + C.marco + '" fill-rule="evenodd"/>';
    s += trazo('M' + (x + w / 2) + ' ' + y + 'V' + (y + h) + 'M' + x + ' ' + (y + h / 3) + 'H' + (x + w) + 'M' + x + ' ' + (y + 2 * h / 3) + 'H' + (x + w), C.marco, 6);
    s += tinta(rect(x - 30, y + h + 12, w + 60, 18), C.madera, { w: 2 });
    s += trazo('M' + (x - 60) + ' ' + (y - 40) + 'H' + (x + w + 60), C.oroO, 5);
    [-1, 1].forEach(function (sx) {
      var ex = sx < 0 ? x - 56 : x + w + 56, ix = sx < 0 ? x + 40 : x + w - 40;
      var d = 'M' + ex + ' ' + (y - 40) + 'L' + ix + ' ' + (y - 40) + 'Q' + (ix - sx * 10) + ' ' + (y + 180) + ' ' + (ex + sx * 40) + ' ' + (y + 290) + 'Q' + (ex + sx * 30) + ' ' + (y + 380) + ' ' + (ex + sx * 52) + ' ' + (y + 530) + 'L' + ex + ' ' + (y + 530) + 'Z';
      s += tinta(d, C.cortina, { w: 2 }) + recorte(d, rayas(null, [Math.min(ex, ix) - 10, y - 40, 120, 580], { ang: 84, paso: 5, w: 1, op: .5, tok: C.cortinaO }));
      s += trazo('M' + (ex + sx * 20) + ' ' + (y - 30) + 'Q' + (ex + sx * 30) + ' ' + (y + 200) + ' ' + (ex + sx * 22) + ' ' + (y + 510), C.cortinaO, 2);
      s += tinta(ovalo(ex + sx * 36, y + 290, 18, 10), C.oro, { w: 1.6 });
    });
    return svg([x - 80, y - 60, w + 160, h + 140], s);
  }
  function afuera(sem) {
    var x = 80, y = 380, w = 250, h = 460, s = cielo(x - 10, x + w + 10, y - 10, y + h + 10, sem || 31);
    s += relleno(ovalo(x + 180, y + 90, 30, 30), C.estrella, .9);
    sembrar(32);
    var techos = 'M' + (x - 10) + ' ' + (y + h + 10);
    for (var xx = x - 10; xx < x + w + 10; xx += 46) { var hh = rnd(180, 330); techos += 'L' + xx + ' ' + (y + h - hh) + 'L' + (xx + 46) + ' ' + (y + h - hh); }
    techos += 'L' + (x + w + 10) + ' ' + (y + h + 10) + 'Z';
    s += relleno(techos, G(.95, '#0d1220'));
    sembrar(33);
    var lu = '';
    for (var i = 0; i < 14; i++) lu += rect(rnd(x, x + w - 10), rnd(y + h - 260, y + h - 40), 6, 9);
    s += relleno(lu, C.ventana, .8);
    return svg([x - 10, y - 10, w + 20, h + 20], recorte(rect(x, y, w, h), s));
  }
  function relampago() { return svg([80, 380, 250, 460], relleno(rect(80, 380, 250, 460), G(0, '#ffffff'), .85) + trazo('M240 380L200 520L236 530L176 700', G(1, '#0d1220'), 4)); }
  function lamparaPie(x, base) {
    var s = '', top = base - 560;
    s += tinta(ovalo(x, base - 6, 46, 12), C.hierro, { w: 2 }) + tinta(rect(x - 5, top + 80, 10, 480), C.oroO, { w: 1.6 });
    var d = poli([[x - 54, top + 84], [x + 54, top + 84], [x + 34, top], [x - 34, top]]);
    s += tinta(d, C.pantalla, { w: 2.2 }) + recorte(d, rayas(null, [x - 60, top, 50, 90], { ang: 80, paso: 5, w: 1, op: .5, tok: C.pantallaO }));
    var fr = '';
    for (var xx = x - 52; xx <= x + 52; xx += 6) fr += 'M' + xx + ' ' + (top + 84) + 'v12';
    s += trazo(fr, C.pantallaO, 1.6);
    return s;
  }
  function lamparaLuz(x, base) {
    var top = base - 560, r = '';
    for (var a = -50; a <= 50; a += 5) { var q = a / R; r += 'M' + f(x + Math.sin(q) * 50) + ' ' + f(top + 96) + 'L' + f(x + Math.sin(q) * 520) + ' ' + f(top + 96 + Math.cos(q) * 600); }
    var s = trazo(r, C.luz, 2.4, ' opacity=".26"') + relleno(ovalo(x, top + 40, 120, 90), C.luz, .2) + relleno(ovalo(x, base, 260, 46), C.luz, .26);
    return svg([x - 560, top - 60, 1120, 720], s);
  }
  function sillon(x, base) {
    var s = '', w = 230;
    s += tinta(suave([[x - w / 2, base - 120], [x - w / 2 + 10, base - 330], [x, base - 350], [x + w / 2 - 10, base - 330], [x + w / 2, base - 120]], true), C.sillon, { w: 2.2 });
    s += tinta(rect(x - w / 2 - 20, base - 160, w + 40, 110), C.sillon, { w: 2.2 }) + tinta(rect(x - w / 2 + 20, base - 170, w - 40, 40), C.sillonO, { w: 1.8 });
    [-1, 1].forEach(function (sx) { s += tinta(suave([[x + sx * (w / 2 + 24), base - 50], [x + sx * (w / 2 + 30), base - 200], [x + sx * (w / 2 - 4), base - 220], [x + sx * (w / 2 - 10), base - 50]], true), C.sillonO, { w: 2 }); });
    s += trazo('M' + (x - w / 2) + ' ' + (base - 50) + 'v50M' + (x + w / 2) + ' ' + (base - 50) + 'v50', C.maderaO, 6);
    s += rayasCaja(null, [x - w / 2 - 30, base - 360, w * .45, 320], { ang: 80, paso: 5, w: 1, op: .4, tok: C.sillonO });
    return s;
  }
  function mesaGramofono(x, base) {
    var s = '';
    s += tinta(rect(x - 90, base - 180, 180, 20), C.madera, { w: 2 }) + trazo('M' + (x - 76) + ' ' + (base - 160) + 'V' + base + 'M' + (x + 76) + ' ' + (base - 160) + 'V' + base, C.maderaO, 7);
    s += tinta(rect(x - 60, base - 250, 120, 70), C.maderaO, { w: 2 }) + tinta(ovalo(x - 10, base - 254, 52, 8), C.hierro, { w: 1.6 });
    s += trazo('M' + (x + 40) + ' ' + (base - 250) + 'Q' + (x + 50) + ' ' + (base - 300) + ' ' + (x + 20) + ' ' + (base - 330), C.oroO, 5);
    var bo = 'M' + (x + 20) + ' ' + (base - 330) + 'Q' + (x) + ' ' + (base - 350) + ' ' + (x - 60) + ' ' + (base - 450) + 'Q' + (x + 40) + ' ' + (base - 470) + ' ' + (x + 90) + ' ' + (base - 410) + 'Q' + (x + 40) + ' ' + (base - 360) + ' ' + (x + 26) + ' ' + (base - 326) + 'Z';
    s += tinta(bo, C.oro, { w: 2.2 }) + recorte(bo, rayas(null, [x - 70, base - 480, 90, 160], { ang: 30, paso: 5, w: 1, op: .5, tok: C.oroO }));
    return s;
  }
  function muebles() {
    var s = mesaGramofono(200, 1180) + sillon(720, 1200) + lamparaPie(860, 1200);
    return svg([60, 600, 900, 620], s);
  }
  // la sombra de un niño con su globo de corazón (se pinta con la paleta 'sombra')
  function ninoSombra() {
    var s = '';
    s += trazo('M40 -250Q70 -420 30 -560', TINTA, 2);
    s += relleno(corazonD(30, -600, 90), TINTA);
    s += relleno(ovalo(0, -250, 44, 48), TINTA);
    s += relleno(suave([[-40, -206], [40, -206], [52, -120], [40, -110], [-40, -110], [-52, -120]], true), TINTA);
    s += relleno(poli([[-34, -114], [-6, -114], [-10, 0], [-30, 0]]) + poli([[6, -114], [34, -114], [30, 0], [10, 0]]), TINTA);
    s += relleno(ovalo(-22, 0, 18, 7) + ovalo(22, 0, 18, 7), TINTA);
    s += trazo('M-40 -196Q-66 -160 -60 -120M40 -196L40 -250', TINTA, 14);
    s += relleno(ovalo(0, -296, 30, 14), TINTA);
    return svg([-80, -670, 180, 690], s);
  }
  function bombilla(prendida) {
    var s = '', d = 'M-26 0C-46 -18 -40 -64 0 -64C40 -64 46 -18 26 0Z';
    if (prendida) {
      var r = '';
      for (var i = 0; i < 12; i++) { var a = i * 30 / R; r += 'M' + f(Math.cos(a) * 56) + ' ' + f(-30 + Math.sin(a) * 56) + 'L' + f(Math.cos(a) * 84) + ' ' + f(-30 + Math.sin(a) * 84); }
      s += trazo(r, C.luz, 4) + relleno(ovalo(0, -32, 60, 60), C.luz, .4);
    }
    s += tinta(d, prendida ? G(0, '#fff7d6') : G(.12, '#e8e2d2'), { w: 2.4 });
    s += trazo('M-10 -4L-6 -30L0 -22L6 -30L10 -4', prendida ? A('#f2a53a') : TINTA, 1.8);
    s += tinta(rect(-20, 0, 40, 22), G(.5, '#8e8a84'), { w: 1.8 }) + trazo('M-20 7h40M-20 14h40', TINTA, 1.4);
    return svg([-90, -120, 180, 150], s);
  }
  function cerillo() {
    var s = trazo('M0 0V-64', G(.3, '#d8b880'), 5) + tinta(ovalo(0, -66, 5, 7), C.rojoO, { w: 1.2 });
    return svg([-10, -80, 20, 86], s);
  }
  function llama(r) {
    var d = 'M0 0C' + f(-r * .7) + ' ' + f(-r * .2) + ' ' + f(-r * .5) + ' ' + f(-r * 1.2) + ' 0 ' + f(-r * 2.1) + 'C' + f(r * .5) + ' ' + f(-r * 1.2) + ' ' + f(r * .7) + ' ' + f(-r * .2) + ' 0 0Z';
    var s = relleno(ovalo(0, -r * .9, r * 2.4, r * 2.4), A('#ffd98a'), .22) + tinta(d, A('#f4a53c'), { w: 1.4 });
    s += relleno('M0 ' + f(-r * .2) + 'C' + f(-r * .34) + ' ' + f(-r * .4) + ' ' + f(-r * .2) + ' ' + f(-r * .9) + ' 0 ' + f(-r * 1.3) + 'C' + f(r * .2) + ' ' + f(-r * .9) + ' ' + f(r * .34) + ' ' + f(-r * .4) + ' 0 ' + f(-r * .2) + 'Z', A('#fff1b8'));
    return svg([-r * 2.5, -r * 3.4, r * 5, r * 3.6], s);
  }
  function vela() {
    var s = tinta(ovalo(0, 0, 46, 12), C.oro, { w: 2 }) + tinta('M-40 0Q-44 -20 -20 -20H20Q44 -20 40 0', C.oro, { w: 2 });
    s += trazo('M40 -10q30 -4 30 16t-24 10', C.oroO, 4);
    var c = 'M-16 -20V-150Q-10 -144 -4 -150Q4 -140 16 -150V-20Z';
    s += tinta(c, G(.06, '#f3ead6'), { w: 2 }) + rayasCaja(c, [-16, -150, 12, 130], { ang: 90, paso: 4, w: .9, op: .4 });
    s += trazo('M0 -150V-164', TINTA, 2.4);
    return svg([-80, -170, 160, 190], s);
  }
  // el fuerte de cobijas por dentro (dy: dónde va en el mundo); las lucecitas van aparte para irlas apagando
  var COLORES_COBIJA = [G(.32, '#d9a05b'), G(.55, '#b5524a'), G(.45, '#5a7f9a'), G(.2, '#e6cf9a'), G(.6, '#4f6b3f'), G(.4, '#c77a8a')];
  function retazos(d, caja, sem) {
    sembrar(sem);
    var s = '', w = 74, h = 74;
    for (var y = caja[1]; y < caja[1] + caja[3]; y += h) for (var x = caja[0]; x < caja[0] + caja[2]; x += w) {
      s += relleno(rect(x, y, w, h), COLORES_COBIJA[Math.floor(rnd(0, COLORES_COBIJA.length))]);
      s += trazo('M' + f(x + 4) + ' ' + f(y + 4) + 'h' + f(w - 8) + 'v' + f(h - 8) + 'h' + f(-(w - 8)) + 'Z', G(.04, '#f5ecd8'), 1.4, ' stroke-dasharray="5 4" opacity=".8"');
      if (rnd() < .3) s += relleno(corazonD(x + w / 2, y + h / 2, 26), G(.04, '#f5ecd8'), .7);
    }
    return recorte(d, s + rayas(null, caja, { ang: 70, paso: 7, w: 1, op: .25 }));
  }
  // parte: 'atras' (la cobija del fondo), 'piso' (colchón, cojines, taza y libro) o las dos
  function fuerteFondo(dy, parte) {
    var s = '', piso = '';
    s += relleno(rect(-300, dy - 200, 1500, 1400), G(.78, '#3a2a30'));
    // la cobija de atrás, con un hueco que da a la ventana
    var atras = 'M-300 ' + (dy + 80) + 'Q450 ' + (dy + 260) + ' 1200 ' + (dy + 80) + 'V' + (dy + 1160) + 'H-300Z';
    var tej = '';
    for (var yy = dy + 60; yy < dy + 1180; yy += 26) tej += 'M-300 ' + yy + 'H1200';
    s += relleno(atras, G(.42, '#a5584e')) + recorte(atras, trazo(tej, G(.56, '#87423b'), 9) + trazo(tej.replace(/M-300 (\d+)/g, function (m, n) { return 'M-300 ' + (+n + 13); }), G(.3, '#c9856a'), 2, ' stroke-dasharray="3 7"'));
    s += relleno(atras, G(1, '#1a0e0a'), .42) + recorte(atras, rayas(null, [-300, dy + 60, 1500, 1120], { ang: 60, paso: 7, w: 1, op: .35 })) + trazo(atras, TINTA, 2.4);
    var t = '';
    for (var x = -200; x < 1200; x += 130) t += 'M' + x + ' ' + (dy + 160 + Math.abs(x - 450) * -.1) + 'Q' + (x + 16) + ' ' + (dy + 600) + ' ' + (x - 6) + ' ' + (dy + 1150);
    s += trazo(t, C.negro, 6, ' opacity=".35"');
    // cojines y colchón
    piso += tinta('M-300 ' + (dy + 1120) + 'Q450 ' + (dy + 1080) + ' 1200 ' + (dy + 1120) + 'V' + (dy + 1800) + 'H-300Z', G(.12, '#eadfc6'), { w: 2.2 });
    piso += retazos('M-300 ' + (dy + 1200) + 'Q450 ' + (dy + 1160) + ' 1200 ' + (dy + 1200) + 'V' + (dy + 1800) + 'H-300Z', [-300, dy + 1150, 1500, 650], 43);
    [[120, dy + 1110, 110], [790, dy + 1120, 120], [640, dy + 1090, 90]].forEach(function (c, i) {
      var d = suave([[c[0] - c[2], c[1]], [c[0] - c[2] * .8, c[1] - c[2] * .7], [c[0], c[1] - c[2] * .8], [c[0] + c[2] * .8, c[1] - c[2] * .7], [c[0] + c[2], c[1]], [c[0], c[1] + c[2] * .2]], true);
      piso += tinta(d, COLORES_COBIJA[(i * 2 + 1) % 6], { w: 2 }) + recorte(d, rayas(null, [c[0] - c[2], c[1] - c[2], c[2], 2 * c[2]], { ang: 70, paso: 5, w: 1, op: .4 }));
    });
    // taza y libro
    piso += tinta(rect(170, dy + 1150, 44, 50), G(.08, '#f1ead8'), { w: 1.8 }) + trazo('M214 ' + (dy + 1162) + 'q18 0 18 14t-18 14', TINTA, 2.6);
    piso += tinta(poli([[600, dy + 1190], [720, dy + 1180], [724, dy + 1200], [604, dy + 1212]]), C.rojo, { w: 1.8 });
    if (parte === 'atras') return svg([-300, dy - 200, 1500, 1400], s);
    if (parte === 'piso') return svg([-300, dy + 1060, 1500, 760], piso);
    return svg([-300, dy - 200, 1500, 2000], s + piso);
  }
  // el borde de la cobija en primer plano (tapa las piernas de los que están sentados)
  function fuertePrimer(dy) {
    var d = 'M-300 ' + (dy + 1330) + 'Q0 ' + (dy + 1290) + ' 200 ' + (dy + 1320) + 'Q450 ' + (dy + 1356) + ' 700 ' + (dy + 1318) + 'Q900 ' + (dy + 1290) + ' 1200 ' + (dy + 1326) + 'V' + (dy + 1900) + 'H-300Z';
    return svg([-300, dy + 1280, 1500, 620], retazos(d, [-300, dy + 1280, 1500, 620], 53) + recorte(d, rayas(null, [-300, dy + 1280, 1500, 120], { ang: 10, paso: 5, w: 1, op: .4 })) + trazo(d, TINTA, 2.6));
  }
  // el techo de cobija que cuelga entre las sillas
  function fuerteTecho(dy) {
    var d = 'M-300 ' + (dy - 200) + 'H1200V' + (dy + 160) + 'Q1040 ' + (dy + 300) + ' 860 ' + (dy + 200) + 'Q650 ' + (dy + 380) + ' 450 ' + (dy + 280) + 'Q250 ' + (dy + 380) + ' 40 ' + (dy + 200) + 'Q-140 ' + (dy + 300) + ' -300 ' + (dy + 160) + 'Z';
    var s = retazos(d, [-300, dy - 200, 1500, 600], 45) + trazo(d, TINTA, 2.6);
    s += trazo('M40 ' + (dy + 200) + 'V' + (dy + 1150) + 'M860 ' + (dy + 200) + 'V' + (dy + 1150), C.maderaO, 0);
    return svg([-300, dy - 200, 1500, 600], s);
  }
  // los lados del fuerte: cobijas que caen sobre el respaldo de dos sillas
  function fuerteLados(dy) {
    var s = '';
    [-1, 1].forEach(function (sx, i) {
      var X = function (x) { return sx < 0 ? x : 900 - x; };
      var d = suave([[X(-300), dy + 100], [X(60), dy + 160], [X(130), dy + 420], [X(110), dy + 800], [X(150), dy + 1200], [X(-300), dy + 1220]], true);
      s += retazos(d, [-300, dy + 80, 1500, 1160], 47 + i) + relleno(d, G(1, '#1a0e0a'), .22) + trazo(d, TINTA, 2.4);
      s += trazo('M' + X(40) + ' ' + (dy + 200) + 'Q' + X(80) + ' ' + (dy + 600) + ' ' + X(60) + ' ' + (dy + 1180), C.negro, 5, ' opacity=".4"');
    });
    return svg([-300, dy + 80, 1500, 1160], s);
  }
  // la tira de lucecitas: devuelve las posiciones de cada foco (para prenderlos/apagarlos uno por uno)
  function tiraLuces(dy) {
    var pos = [], d = 'M-40 ' + (dy + 300);
    for (var i = 0; i <= 14; i++) { var x = -40 + i * 70, y = dy + 300 + Math.sin(i / 14 * Math.PI) * 120 - (i % 2) * 6; pos.push([x, y + 16]); d += 'L' + x + ' ' + y; }
    var s = trazo(d, G(.8, '#2c3a2a'), 2.2);
    pos.forEach(function (p) { s += trazo('M' + p[0] + ' ' + (p[1] - 16) + 'v8', G(.8, '#2c3a2a'), 3); });
    return { cable: svg([-60, dy + 260, 1100, 200], s), focos: pos };
  }
  function foco(prendido, tono) {
    var s = '';
    if (prendido) s += relleno(ovalo(0, 6, 34, 34), C.luz, .35) + relleno(ovalo(0, 6, 18, 18), C.luz, .5);
    s += tinta(ovalo(0, 6, 7, 10), prendido ? (tono || G(0, '#fff2b8')) : G(.6, '#5b5348'), { w: 1.4 });
    return svg([-36, -30, 72, 72], s);
  }
  // la cobija que ella le pone encima
  function cobija(w) {
    var d = 'M' + f(-w * .3) + ' 0Q0 -34 ' + f(w * .3) + ' 0Q' + f(w * .56) + ' 40 ' + f(w * .6) + ' 280Q' + f(w * .4) + ' 316 ' + f(w * .2) + ' 290Q0 320 ' + f(-w * .2) + ' 290Q' + f(-w * .4) + ' 316 ' + f(-w * .6) + ' 280Q' + f(-w * .56) + ' 40 ' + f(-w * .3) + ' 0Z';
    return svg([-w * .65, -50, w * 1.3, 380], retazos(d, [-w * .65, -50, w * 1.3, 380], 51) + recorte(d, rayas(null, [-w * .65, -50, w * .5, 380], { ang: 75, paso: 5, w: 1, op: .4 })) + trazo(d, TINTA, 2.4));
  }
  // la quemadura de la película: hoyo negro con orilla encendida
  function quemadura(r) {
    sembrar(61);
    var p = [], q = [];
    for (var i = 0; i < 28; i++) { var a = i / 28 * Math.PI * 2, rr = r * rnd(.78, 1.1); p.push([Math.cos(a) * rr, Math.sin(a) * rr]); q.push([Math.cos(a) * rr * 1.12, Math.sin(a) * rr * 1.12]); }
    var s = relleno(suave(q, true), A('#f2b440'), .9) + relleno(suave(p.map(function (x) { return [x[0] * 1.05, x[1] * 1.05]; }), true), A('#fff0c0')) + relleno(suave(p, true), A('#120806'));
    s += trazo(suave(q, true), A('#7a2a10'), 3);
    return svg([-r * 1.3, -r * 1.3, r * 2.6, r * 2.6], s);
  }
  // pétalos y papelitos de colores para el final
  function petalos(w, h, sem) {
    sembrar(sem || 71);
    var s = '', cols = [A('#d8323e'), A('#f2a0b0'), A('#f1c24a'), A('#f6efe2')];
    for (var i = 0; i < 40; i++) {
      var x = rnd(0, w), y = rnd(0, h), r = rnd(9, 16), c = cols[i % 4];
      s += '<g transform="rotate(' + f(rnd(0, 180)) + ' ' + f(x) + ' ' + f(y) + ')">' + (i % 2 ? tinta(ovalo(x, y, r, r * .55), c, { w: 1.2 }) : tinta(corazonD(x, y, r * 1.4), c, { w: 1.2 })) + '</g>';
    }
    return svg([0, 0, w, h], s);
  }
  // un telón cerrado (para el final): paño con pliegues verticales
  function telonPanel(w, h, sx) {
    var s = '', n = Math.round(w / 70), d = rect(0, 0, w, h);
    s += relleno(d, C.telon);
    for (var i = 0; i < n; i++) {
      var a = i * w / n, b = a + w / n;
      s += relleno('M' + f(a) + ' 0H' + f(a + (b - a) * .45) + 'V' + f(h) + 'H' + f(a) + 'Z', C.telonO, .5);
      s += trazo('M' + f(a + (b - a) * .78) + ' 10V' + f(h - 10), C.telonC, 4, ' opacity=".7"');
    }
    s += rayasCaja(null, [0, 0, w, h], { ang: 88, paso: 4.6, w: 1, op: .4, tok: C.telonO });
    var hem = 'M0 ' + f(h - 30);
    for (i = 0; i < n; i++) hem += 'Q' + f((i + .5) * w / n) + ' ' + f(h + 14) + ' ' + f((i + 1) * w / n) + ' ' + f(h - 30);
    s += trazo(hem, C.oro, 6) + trazo(rect(0, 0, w, h), TINTA, 2.4);
    return svg([0, 0, w, h + 20], s);
  }

  var D = {
    C: C, borla: borla, telonLado: telonLado, bambalina: bambalina, proscenio: proscenio, fondoTeatro: fondoTeatro, tablado: tablado,
    candilejas: candilejas, candilejasLuz: candilejasLuz, LAMPARAS: LAMPARAS, butacasSilueta: butacasSilueta, sala: sala, platea: platea, FILAS: FILAS,
    microfono: microfono, letrero: letrero, lunaCuna: lunaCuna, estrellaPapel: estrellaPapel, estrellaD: estrellaD, etiqueta: etiqueta, polvo: polvo,
    cielo: cielo, ladrillos: ladrillos, ventana: ventana, edificio: edificio, banqueta: banqueta, adoquines: adoquines, farol: farol, farolLuz: farolLuz,
    banca: banca, calendario: calendario, toldo: toldo, tienda: tienda, teatroFuera: teatroFuera, fotografo: fotografo, destello: destello, humito: humito,
    paraguas: paraguas, corazonPapel: corazonPapel, puntada: puntada, aguja: aguja, lluvia: lluvia, lluviaCorazones: lluviaCorazones, charco: charco, burbuja: burbuja,
    cuarto: cuarto, ventanaCuarto: ventanaCuarto, afuera: afuera, relampago: relampago, lamparaLuz: lamparaLuz, muebles: muebles, ninoSombra: ninoSombra,
    bombilla: bombilla, cerillo: cerillo, llama: llama, vela: vela, fuerteFondo: fuerteFondo, fuertePrimer: fuertePrimer, fuerteTecho: fuerteTecho, fuerteLados: fuerteLados,
    tiraLuces: tiraLuces, foco: foco, cobija: cobija, quemadura: quemadura, petalos: petalos, telonPanel: telonPanel, relleno: relleno, rayasCaja: rayasCaja
  };
  for (var k in D) NT[k] = D[k];
})();
