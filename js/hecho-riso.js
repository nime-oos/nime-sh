// Dibujos de "Hecho para ti" en risografía: tres tintas (azul, rosa fluorescente y amarillo) sobre papel crema.
// Cada color se escribe T(azul, rosa, amarillo) con la cobertura de cada tinta (0..1). Al hacer la imagen se calcula
// cómo se ve impreso (las tintas se multiplican sobre el papel), así que cualquier dibujo se puede "imprimir por
// pasadas": solo amarillo, luego amarillo + rosa, luego las tres. Las formas grandes llevan un filito de la placa rosa
// (o azul) corrido, como cuando el registro de la impresora no queda exacto. Las sombras van en semitono (puntitos).
// Cada pieza devuelve { bb: [x, y, ancho, alto], svg } en sus propias coordenadas.
(function () {
  var PAPEL = [243, 236, 220];
  var TINTA = { a: [47, 91, 183], r: [255, 79, 168], y: [255, 224, 0] };

  // ---------------------------------------------------------------- tintas
  function T(a, r, y) { return '§' + (+(a || 0)).toFixed(2) + ',' + (+(r || 0)).toFixed(2) + ',' + (+(y || 0)).toFixed(2) + '§'; }
  function hex(a, r, y, pl) {
    pl = pl || 'ary';
    return '#' + PAPEL.map(function (p, i) {
      var v = p;
      if (pl.indexOf('a') >= 0) v *= 1 - a * (1 - TINTA.a[i] / 255);
      if (pl.indexOf('r') >= 0) v *= 1 - r * (1 - TINTA.r[i] / 255);
      if (pl.indexOf('y') >= 0) v *= 1 - y * (1 - TINTA.y[i] / 255);
      return ('0' + Math.round(v).toString(16)).slice(-2);
    }).join('');
  }
  // cambia los colores T(...) del dibujo por el color impreso con las placas que van (por defecto las tres)
  function revelar(svg, pl) { return svg.replace(/§([\d.]+),([\d.]+),([\d.]+)§/g, function (m, a, r, y) { return hex(+a, +r, +y, pl); }); }
  function canales(tok) { var m = /§([\d.]+),([\d.]+),([\d.]+)§/.exec(tok); return m ? [+m[1], +m[2], +m[3]] : null; }

  // ---------------------------------------------------------------- utilidades
  var semilla = 1;
  function sembrar(s) { semilla = (s >>> 0) || 1; }
  function rnd(a, b) {
    semilla = (semilla + 0x6D2B79F5) >>> 0;
    var t = semilla;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    var x = ((t ^ t >>> 14) >>> 0) / 4294967296;
    return a == null ? x : a + (b - a) * x;
  }
  function f(n) { return (Math.round(n * 10) / 10).toString(); }
  function poli(pts) { return 'M' + pts.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join('L') + 'Z'; }
  function linea(pts) { return 'M' + pts.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join('L'); }
  // curva suave que pasa por los puntos (Catmull-Rom)
  function suave(pts, cerrado) {
    var n = pts.length, d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    var lim = cerrado ? n : n - 1;
    for (var i = 0; i < lim; i++) {
      var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      if (!cerrado) { if (i === 0) p0 = p1; if (i + 2 >= n) p3 = p2; }
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + f(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
    }
    return d + (cerrado ? 'Z' : '');
  }
  function rect(x, y, w, h) { return 'M' + f(x) + ' ' + f(y) + 'h' + f(w) + 'v' + f(h) + 'h' + f(-w) + 'Z'; }
  function ovalo(cx, cy, rx, ry) { return 'M' + f(cx - rx) + ' ' + f(cy) + 'a' + f(rx) + ' ' + f(ry) + ' 0 1 0 ' + f(2 * rx) + ' 0a' + f(rx) + ' ' + f(ry) + ' 0 1 0 ' + f(-2 * rx) + ' 0Z'; }
  function espejo(pts) { return pts.map(function (p) { return [-p[0], p[1]]; }); }
  function trazo(d, tok, w, extra) { return '<path d="' + d + '" fill="none" stroke="' + tok + '" stroke-width="' + f(w) + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '/>'; }
  var R = 180 / Math.PI;
  function svg(bb, contenido) { return { bb: bb, svg: contenido }; }
  // lo que va dentro queda recortado a la forma d (para que el semitono no se salga)
  var nRec = 0;
  function recorte(d, contenido, evenodd) { var id = 'k' + (++nRec); return '<clipPath id="' + id + '"><path d="' + d + '"' + (evenodd ? ' clip-rule="evenodd"' : '') + '/></clipPath><g clip-path="url(#' + id + ')">' + contenido + '</g>'; }

  // el corrimiento de registro se mide en unidades del escenario: si la pieza se dibuja a escala k, se divide entre k
  var escala = 1, REG = { r: [2.6, 1.7], a: [-1.6, -1.1] };
  function escalar(k) { escala = k || 1; }
  // una forma rellena con su filito de placa corrida
  function forma(d, tok, op) {
    op = op || {};
    var s = '', c = canales(tok), k = 1 / escala;
    if (op.reg !== false && c) {
      if (c[1] > .08) s += '<path d="' + d + '" fill="' + T(0, Math.min(1, c[1] * 1.1), 0) + '" transform="translate(' + f(REG.r[0] * k) + ' ' + f(REG.r[1] * k) + ')"/>';
      else if (c[0] > .08) s += '<path d="' + d + '" fill="' + T(c[0], 0, 0) + '" transform="translate(' + f(REG.a[0] * k) + ' ' + f(REG.a[1] * k) + ')"/>';
    }
    return s + '<path d="' + d + '" fill="' + tok + '"' + (op.op != null ? ' opacity="' + op.op + '"' : '') + '/>';
  }
  // semitono en franja: los puntos crecen de r0 a r1 hacia abajo (o hacia arriba si r0 > r1)
  function semitono(x, y, w, h, tok, paso, r0, r1) {
    var s = '<g fill="' + tok + '">', p = paso / escala;
    for (var j = 0; j * p <= h; j++) {
      var r = (r0 + (r1 - r0) * (j * p / h)) / escala;
      if (r < .35 / escala) continue;
      var off = (j % 2) * p / 2;
      for (var i = -1; i * p <= w; i++) s += '<circle cx="' + f(x + i * p + off) + '" cy="' + f(y + j * p) + '" r="' + f(r) + '"/>';
    }
    return s + '</g>';
  }
  // semitono redondo (una luz, un sonrojo): los puntos se achican hacia la orilla
  function semitonoRedondo(cx, cy, R, tok, paso, rmax, ry) {
    var s = '<g fill="' + tok + '">', p = paso / escala, sy = (ry || R) / R;
    for (var j = -Math.ceil(R / p); j <= Math.ceil(R / p); j++) {
      for (var i = -Math.ceil(R / p) - 1; i <= Math.ceil(R / p); i++) {
        var x = i * p + (j % 2 ? p / 2 : 0), y = j * p, d = Math.hypot(x, y) / R;
        if (d >= 1) continue;
        var r = rmax / escala * (1 - d * d);
        if (r < .4 / escala) continue;
        s += '<circle cx="' + f(cx + x) + '" cy="' + f(cy + y * sy) + '" r="' + f(r) + '"/>';
      }
    }
    return s + '</g>';
  }
  function chispa(x, y, r, tok) {
    var q = r * .26;
    return '<path d="M' + f(x) + ' ' + f(y - r) + 'Q' + f(x + q) + ' ' + f(y - q) + ' ' + f(x + r) + ' ' + f(y) + 'Q' + f(x + q) + ' ' + f(y + q) + ' ' + f(x) + ' ' + f(y + r) + 'Q' + f(x - q) + ' ' + f(y + q) + ' ' + f(x - r) + ' ' + f(y) + 'Q' + f(x - q) + ' ' + f(y - q) + ' ' + f(x) + ' ' + f(y - r) + 'Z" fill="' + tok + '"/>';
  }
  function corazonD(cx, cy, w) {
    var h = w * .9, x = cx, y = cy - h * .32;
    return 'M' + f(x) + ' ' + f(y + h * .78) + 'C' + f(x - w * .62) + ' ' + f(y + h * .3) + ' ' + f(x - w * .56) + ' ' + f(y - h * .38) + ' ' + f(x - w * .22) + ' ' + f(y - h * .36) +
      'C' + f(x - w * .06) + ' ' + f(y - h * .35) + ' ' + f(x) + ' ' + f(y - h * .2) + ' ' + f(x) + ' ' + f(y - h * .12) +
      'C' + f(x) + ' ' + f(y - h * .2) + ' ' + f(x + w * .06) + ' ' + f(y - h * .35) + ' ' + f(x + w * .22) + ' ' + f(y - h * .36) +
      'C' + f(x + w * .56) + ' ' + f(y - h * .38) + ' ' + f(x + w * .62) + ' ' + f(y + h * .3) + ' ' + f(x) + ' ' + f(y + h * .78) + 'Z';
  }

  // ---------------------------------------------------------------- personajes
  var EL = {
    quien: 'el', hombro: 48, cadera: 21, cuello: -378, largos: [88, 80],
    piel: T(.3, .48, .58), pielO: T(.55, .66, .7), pielC: T(.18, .36, .45),
    pelo: T(1, .9, .55), peloC: T(.75, .7, .45), ojos: T(1, .95, .65), boca: T(.55, .9, .6),
    sueter: T(0, 1, .62), sueterO: T(.28, 1, .78), sueterC: T(0, .7, .42),
    camiseta: T(0, .05, .14), camisetaO: T(.12, .16, .24),
    jeans: T(1, .3, .08), jeansO: T(1, .58, .2), zapato: T(0, .04, .1), suela: T(.8, .75, .45)
  };
  var ELLA = {
    quien: 'ella', hombro: 44, cadera: 18, cuello: -376, largos: [86, 78],
    piel: T(0, .3, .33), pielO: T(.1, .48, .44), pielC: T(0, .18, .22),
    pelo: T(1, .82, .4), peloC: T(.62, .58, .32), ojos: T(1, .9, .6), boca: T(0, .85, .35),
    cardigan: T(0, .06, .3), cardiganO: T(.12, .22, .45), vestido: T(1, .45, 0), vestidoO: T(1, .78, .25), cuellito: T(0, 0, .04),
    medias: T(1, .85, .35), bota: T(.4, .78, .8), botaO: T(.7, .9, .85), lentes: T(1, .75, .4)
  };

  function cabeza(E) {
    var el = E.quien === 'el', s = '';
    var cw = el ? 15 : 12;
    s += forma(poli([[-cw, 12], [-cw - 1, -40], [cw + 1, -40], [cw, 12]]), E.piel, { reg: false });
    s += forma(poli([[-cw - 1, -40], [cw + 1, -40], [cw, -26], [-cw, -24]]), E.pielO, { reg: false });
    if (el) {
      [-1, 1].forEach(function (sx) {
        s += forma(ovalo(sx * 48, -70, 10, 16), E.piel);
        s += trazo('M' + f(sx * 47) + ' -80 Q' + f(sx * 54) + ' -72 ' + f(sx * 47) + ' -60', E.pielO, 2.6);
      });
    }
    var pts = el ? [[-46, -120], [-49, -84], [-45, -52], [-35, -30], [-18, -15], [0, -11], [18, -15], [35, -30], [45, -52], [49, -84], [46, -120], [30, -142], [0, -149], [-30, -142]]
      : [[-42, -114], [-44, -80], [-40, -52], [-30, -31], [-14, -17], [0, -14], [14, -17], [30, -31], [40, -52], [44, -80], [42, -114], [27, -136], [0, -142], [-27, -136]];
    s += forma(suave(pts, true), E.piel);
    return svg([-62, -162, 124, 180], s);
  }
  function rasgos(E, v) {
    var el = E.quien === 'el', s = '', ex = el ? 18 : 17, ey = el ? -76 : -74;
    var cy = ey - (el ? 16 : 18), tr = v === 'triste' ? 7 : (v === 'o' ? -4 : 0);
    [-1, 1].forEach(function (sx) {
      s += trazo('M' + f(sx * (ex + 11)) + ' ' + f(cy + 2 + (v === 'triste' ? -2 : 0)) + ' Q' + f(sx * ex) + ' ' + f(cy - 5 - (v === 'triste' ? 1 : 0)) + ' ' + f(sx * (ex - 9)) + ' ' + f(cy + tr * .1 - (v === 'triste' ? 5 : 0)), E.pelo, el ? 5.4 : 3.4);
      if (v === 'cerrados' || v === 'risa') s += trazo('M' + f(sx * ex - 8) + ' ' + f(ey + 1) + ' Q' + f(sx * ex) + ' ' + f(ey - 6) + ' ' + f(sx * ex + 8) + ' ' + f(ey + 1), E.ojos, 3.4);
      else {
        s += '<ellipse cx="' + f(sx * ex) + '" cy="' + f(ey) + '" rx="' + (el ? 4.8 : 5) + '" ry="' + (el ? 6.2 : 6.6) + '" fill="' + E.ojos + '"/>';
        s += '<circle cx="' + f(sx * ex + 1.6) + '" cy="' + f(ey - 2.2) + '" r="1.7" fill="' + T(0, 0, .05) + '"/>';
        if (!el) s += trazo('M' + f(sx * (ex + 4)) + ' ' + f(ey - 5) + ' L' + f(sx * (ex + 9)) + ' ' + f(ey - 9), E.ojos, 2.2);
      }
    });
    s += trazo('M-2 ' + f(ey + 6) + ' Q-8 ' + f(ey + 22) + ' -3 ' + f(ey + 26) + ' Q2 ' + f(ey + 28) + ' 6 ' + f(ey + 25), E.pielO, el ? 3.2 : 2.6);
    var my = el ? -32 : -33;
    if (v === 'risa') {
      s += '<path d="M-14 ' + f(my - 4) + ' Q0 ' + f(my - 2) + ' 14 ' + f(my - 4) + ' Q12 ' + f(my + 12) + ' 0 ' + f(my + 13) + ' Q-12 ' + f(my + 12) + ' -14 ' + f(my - 4) + 'Z" fill="' + T(.8, 1, .6) + '"/>';
      s += '<path d="M-12 ' + f(my - 3) + ' Q0 ' + f(my - 1) + ' 12 ' + f(my - 3) + ' L11 ' + f(my + 1) + ' Q0 ' + f(my + 3) + ' -11 ' + f(my + 1) + 'Z" fill="' + T(0, .02, .05) + '"/>';
    } else if (v === 'o') s += '<ellipse cx="0" cy="' + f(my) + '" rx="5" ry="6.4" fill="' + T(.8, 1, .6) + '"/>';
    else if (v === 'triste') s += trazo('M-10 ' + f(my + 3) + ' Q0 ' + f(my - 3) + ' 10 ' + f(my + 3), E.boca, 3.2);
    else s += trazo((el ? 'M-12 ' + f(my - 1) + ' Q0 ' + f(my + 6) + ' 12 ' + f(my - 1) : 'M-9 ' + f(my - 1) + ' Q0 ' + f(my + 5) + ' 9 ' + f(my - 1)), E.boca, el ? 3.4 : 3.8);
    return svg([-44, -104, 88, 92], s);
  }
  function parpados(E) {
    var el = E.quien === 'el', ex = el ? 18 : 17, ey = el ? -76 : -74, s = '';
    [-1, 1].forEach(function (sx) {
      s += '<ellipse cx="' + f(sx * ex) + '" cy="' + f(ey) + '" rx="8" ry="8.5" fill="' + E.piel + '"/>';
      s += trazo('M' + f(sx * ex - 7) + ' ' + f(ey + 1) + ' Q' + f(sx * ex) + ' ' + f(ey + 5) + ' ' + f(sx * ex + 7) + ' ' + f(ey + 1), E.ojos, 2.6);
    });
    return svg([-44, -104, 88, 92], s);
  }
  function chapas(E) {
    var s = '';
    [-1, 1].forEach(function (sx) { s += semitonoRedondo(sx * (E.quien === 'el' ? 31 : 28), -48, 13, T(0, .9, .1), 4.4, 1.9); });
    return svg([-50, -66, 100, 36], s);
  }
  function lentes(E) {
    var s = '', ex = 17, ey = -74, c = E.lentes;
    [-1, 1].forEach(function (sx) {
      s += '<circle cx="' + f(sx * ex) + '" cy="' + f(ey) + '" r="14.5" fill="' + T(0, 0, .02) + '" fill-opacity=".18" stroke="' + c + '" stroke-width="2.6"/>';
      s += trazo('M' + f(sx * ex - 7) + ' ' + f(ey - 7) + ' Q' + f(sx * ex - 2) + ' ' + f(ey - 11) + ' ' + f(sx * ex + 3) + ' ' + f(ey - 10), T(0, 0, .02), 2);
      s += trazo('M' + f(sx * (ex + 14.5)) + ' ' + f(ey - 2) + ' L' + f(sx * 43) + ' ' + f(ey - 5), c, 2.4);
    });
    s += trazo('M-3 ' + f(ey - 2) + ' Q0 ' + f(ey - 6) + ' 3 ' + f(ey - 2), c, 2.4);
    return svg([-48, -96, 96, 44], s);
  }
  function peloAtras(E) {
    if (E.quien === 'el') return svg([-60, -170, 120, 120], forma(suave([[-46, -96], [-52, -128], [-30, -156], [0, -162], [30, -156], [52, -128], [46, -96]], true), E.pelo, { reg: false }));
    var pts = [[-46, -122], [-54, -80], [-58, -30], [-60, 30], [-58, 80], [-44, 106], [-22, 98], [0, 104], [22, 98], [44, 106], [58, 80], [60, 30], [58, -30], [54, -80], [46, -122], [28, -150], [0, -158], [-28, -150]];
    var s = forma(suave(pts, true), E.pelo);
    s += trazo('M-40 -20 Q-46 40 -36 92 M38 -10 Q46 40 40 90', E.peloC, 2.2, ' opacity=".8"');
    return svg([-66, -166, 132, 280], s);
  }
  function peloFrente(E) {
    var s = '';
    if (E.quien === 'el') {
      // rizado: una gorra de pelo y rizos encima de la orilla
      var cap = [[-50, -88], [-54, -118], [-44, -146], [-20, -162], [10, -165], [36, -155], [52, -134], [54, -104], [49, -88], [43, -104], [32, -117], [12, -121], [-8, -116], [-26, -118], [-40, -106], [-45, -88]];
      s += forma(suave(cap, true), E.pelo);
      sembrar(7);
      var rizos = [[-50, -104], [-48, -124], [-38, -144], [-22, -158], [-2, -164], [18, -162], [36, -152], [48, -134], [52, -112], [-30, -120], [-12, -122], [8, -124], [26, -120], [40, -110]];
      rizos.forEach(function (p) { s += '<circle cx="' + f(p[0] + rnd(-2, 2)) + '" cy="' + f(p[1] + rnd(-2, 2)) + '" r="' + f(rnd(8.5, 12)) + '" fill="' + E.pelo + '"/>'; });
      rizos.forEach(function (p, i) { if (i % 2) s += trazo('M' + f(p[0] - 4) + ' ' + f(p[1] + 2) + ' q4 -7 8 0', E.peloC, 1.8); });
      s += forma(rect(-50, -98, 6, 24), E.pelo, { reg: false }) + forma(rect(44, -98, 6, 24), E.pelo, { reg: false });
      return svg([-66, -180, 132, 112], s);
    }
    // fleco de cortina, raya en medio, y dos mechones que caen por delante de los hombros
    var copa = [[-46, -116], [-40, -144], [-18, -158], [0, -160], [18, -158], [40, -144], [46, -116], [30, -132], [0, -140], [-30, -132]];
    s += forma(suave(copa, true), E.pelo);
    var izq = [[0, -146], [-16, -146], [-34, -132], [-46, -106], [-50, -74], [-48, -44], [-43, -26], [-40, -56], [-36, -88], [-24, -116], [-6, -128]];
    s += forma(suave(izq, true), E.pelo) + forma(suave(espejo(izq), true), E.pelo);
    var mech = [[-46, -60], [-54, -10], [-56, 40], [-52, 92], [-44, 110], [-38, 70], [-38, 10], [-40, -40]];
    s += forma(suave(mech, true), E.pelo) + forma(suave(espejo(mech), true), E.pelo);
    s += trazo('M-20 -136 Q-36 -110 -42 -66 M22 -136 Q36 -110 42 -66', E.peloC, 1.8, ' opacity=".7"');
    return svg([-64, -168, 128, 286], s);
  }

  function torso(E, ropa) {
    var s = '';
    if (E.quien === 'el') {
      s += forma(poli([[-54, -204], [54, -204], [52, -170], [-52, -170]]), E.jeans, { reg: false });
      if (ropa === 'camiseta') {
        var c = [[-24, -383], [-46, -372], [-58, -350], [-56, -300], [-52, -246], [-50, -196], [50, -196], [52, -246], [56, -300], [58, -350], [46, -372], [24, -383]];
        s += forma(suave(c, true), E.camiseta);
        s += trazo('M-22 -381 Q0 -364 22 -381', E.camisetaO, 3);
        s += forma(corazonD(-24, -318, 20), T(0, .9, .1));
        s += recorte(suave(c, true), semitono(-60, -250, 120, 56, E.camisetaO, 7, .2, 1.6));
        return svg([-72, -394, 144, 228], s);
      }
      var p = [[-28, -384], [-52, -374], [-68, -352], [-68, -300], [-62, -250], [-60, -212], [-58, -196], [58, -196], [60, -212], [62, -250], [68, -300], [68, -352], [52, -374], [28, -384]];
      s += forma(suave(p, true), E.sueter);
      // puntos tejidos: columnas de "v"
      var t = '';
      for (var x = -52; x <= 52; x += 13) for (var y = -360; y < -214; y += 11) t += 'M' + f(x - 3.4) + ' ' + f(y) + 'l3.4 5 3.4 -5';
      s += '<path d="' + t + '" fill="none" stroke="' + E.sueterO + '" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>';
      s += forma(poli([[-60, -214], [60, -214], [59, -194], [-59, -194]]), E.sueterO, { reg: false });
      for (x = -56; x <= 56; x += 7) s += trazo('M' + f(x) + ' -212 V-197', E.sueter, 2.2);
      s += forma(corazonD(0, -300, 52), T(0, .1, .4));
      s += forma(corazonD(0, -300, 30), T(0, 1, .9), { reg: false });
      s += '<ellipse cx="0" cy="-378" rx="27" ry="9" fill="' + E.sueterO + '"/>';
      s += recorte(suave(p, true), semitono(-70, -260, 140, 50, E.sueterO, 7, .2, 1.8));
      return svg([-76, -396, 152, 228], s);
    }
    // ella: vestido azul, falda en A, cuellito blanco y el cárdigan abierto
    var falda = [[-42, -250], [42, -250], [74, -126], [40, -120], [0, -124], [-40, -120], [-74, -126]];
    s += forma(suave(falda, true), E.vestido);
    s += trazo('M-30 -236 Q-40 -180 -52 -130 M0 -236 V-126 M30 -236 Q40 -180 52 -130', E.vestidoO, 2, ' opacity=".7"');
    var cuerpo = [[-22, -380], [-42, -372], [-56, -352], [-54, -300], [-46, -252], [46, -252], [54, -300], [56, -352], [42, -372], [22, -380]];
    s += forma(suave(cuerpo, true), E.vestido);
    var card = [[-24, -380], [-44, -372], [-58, -352], [-58, -300], [-56, -230], [-50, -204], [-26, -204], [-22, -240], [-18, -300], [-14, -356]];
    s += forma(suave(card, true), E.cardigan) + forma(suave(espejo(card), true), E.cardigan);
    s += recorte(suave(card, true), semitono(-60, -250, 44, 50, E.cardiganO, 6.5, .2, 1.6)) + recorte(suave(espejo(card), true), semitono(16, -250, 44, 50, E.cardiganO, 6.5, .2, 1.6));
    [-1, 1].forEach(function (sx) { [-330, -296, -262].forEach(function (y) { s += '<circle cx="' + f(sx * 20) + '" cy="' + y + '" r="2.8" fill="' + E.cardiganO + '"/>'; }); });
    s += forma(suave([[0, -372], [-8, -360], [-24, -358], [-30, -370], [-20, -380]], true), E.cuellito) + forma(suave([[0, -372], [8, -360], [24, -358], [30, -370], [20, -380]], true), E.cuellito);
    return svg([-80, -392, 160, 276], s);
  }
  // la bufanda de él: vuelta al cuello y una punta que cuelga
  function bufandaCuello(E) {
    var s = '', A = T(0, .9, 0), B = T(0, 0, .95);
    s += forma(suave([[-36, -384], [0, -372], [36, -384], [40, -366], [0, -352], [-40, -366]], true), A);
    for (var i = 0; i < 4; i++) s += forma(poli([[-36 + i * 20, -380 + (i === 1 || i === 2 ? 6 : 0)], [-28 + i * 20, -377 + (i === 1 || i === 2 ? 6 : 0)], [-26 + i * 20, -360], [-34 + i * 20, -362]]), B, { reg: false });
    var y = -368;
    for (var k = 0; k < 6; k++) {
      s += forma(poli([[14 + k * 1.6, y], [36 + k * 1.6, y + 2], [37 + k * 1.6, y + 22], [15 + k * 1.6, y + 20]]), k % 2 ? B : A, { reg: k === 0 });
      y += 20;
    }
    for (var j = 0; j < 5; j++) s += trazo('M' + f(19 + j * 4.4) + ' ' + f(y + 2) + ' l' + f(1 - j * .5) + ' 12', A, 2.2);
    return svg([-48, -396, 100, 168], s);
  }
  function brazo(E, ropa) {
    var L = E.largos[0], s = '';
    if (ropa === 'camiseta') {
      s += forma(suave([[-10, -6], [10, -6], [9, L], [-9, L]], true), E.piel, { reg: false });
      s += forma(suave([[-17, -10], [0, -14], [17, -10], [16, L * .42], [-16, L * .42]], true), E.camiseta);
      return svg([-24, -20, 48, L + 26], s);
    }
    var w = E.quien === 'el' ? 18 : 14, c = E.quien === 'el' ? E.sueter : E.cardigan, o = E.quien === 'el' ? E.sueterO : E.cardiganO;
    s += forma(suave([[-w, -6], [-w * .4, -14], [w * .4, -14], [w, -6], [w - 2, L + 6], [-w + 2, L + 6]], true), c);
    s += trazo('M' + f(-w * .3) + ' 8 Q' + f(-w * .5) + ' ' + f(L * .5) + ' ' + f(-w * .2) + ' ' + f(L), o, 1.8, ' opacity=".6"');
    return svg([-w - 8, -22, 2 * w + 16, L + 36], s);
  }
  function antebrazo(E, ropa) {
    var L = E.largos[1], s = '';
    if (ropa === 'camiseta') return svg([-16, -12, 32, L + 20], forma(suave([[-9, -6], [9, -6], [8, L + 2], [-8, L + 2]], true), E.piel, { reg: false }));
    var w = E.quien === 'el' ? 16 : 13, c = E.quien === 'el' ? E.sueter : E.cardigan, o = E.quien === 'el' ? E.sueterO : E.cardiganO;
    s += forma(suave([[-w, -6], [w, -6], [w - 1, L - 4], [-w + 1, L - 4]], true), c);
    s += forma(poli([[-w + 1, L - 16], [w - 1, L - 16], [w - 2, L + 2], [-w + 2, L + 2]]), o, { reg: false });
    for (var x = -w + 4; x < w - 2; x += 5) s += trazo('M' + f(x) + ' ' + f(L - 14) + ' V' + f(L), c, 1.6);
    return svg([-w - 8, -14, 2 * w + 16, L + 24], s);
  }
  function mano(E, sx) {
    var k = E.quien === 'el' ? 1.08 : 1, s = '';
    var palma = [[-10, -2], [10, -2], [12, 14], [11, 28], [6, 36], [-4, 37], [-10, 30], [-12, 14]].map(function (p) { return [p[0] * k, p[1] * k]; });
    s += forma(suave(palma, true), E.piel);
    s += forma(suave([[sx * 9, 6], [sx * 18, 14], [sx * 19, 24], [sx * 13, 24], [sx * 9, 18]].map(function (p) { return [p[0] * k, p[1] * k]; }), true), E.piel, { reg: false });
    s += trazo('M' + f(-4 * k) + ' ' + f(24 * k) + ' V' + f(34 * k) + ' M' + f(2 * k) + ' ' + f(25 * k) + ' V' + f(35 * k), E.pielO, 1.6);
    return svg([-24, -8, 48, 52], s);
  }
  function muslo(E) {
    var el = E.quien === 'el', w0 = el ? 19 : 14, w1 = el ? 15 : 11;
    return svg([-w0 - 6, -10, 2 * w0 + 12, 124], forma(poli([[-w0, -4], [w0, -4], [w1, 106], [-w1, 106]]), el ? E.jeans : E.medias));
  }
  function espinilla(E) {
    var el = E.quien === 'el', w0 = el ? 15 : 11, w1 = el ? 13 : 8, s = forma(poli([[-w0, -3], [w0, -3], [w1, 94], [-w1, 94]]), el ? E.jeans : E.medias);
    if (el) s += forma(poli([[-w1 - 1, 80], [w1 + 1, 80], [w1 + 1, 94], [-w1 - 1, 94]]), E.jeansO, { reg: false });
    return svg([-w0 - 6, -8, 2 * w0 + 12, 110], s);
  }
  function pie(E, sx) {
    var s = '';
    if (E.quien === 'el') {
      var p = [[-13, -6], [12, -6], [16, 4], [34, 9], [38, 17], [-15, 17]].map(function (q) { return [q[0] * sx, q[1]]; });
      s += forma(suave(p, true), E.zapato) + forma(poli([[-15 * sx, 13], [39 * sx, 13], [39 * sx, 19], [-15 * sx, 19]]), E.suela, { reg: false });
      s += trazo('M' + f(-2 * sx) + ' -2 L' + f(12 * sx) + ' 4', E.suela, 1.6);
    } else {
      var b = [[-11, -14], [10, -14], [11, 2], [28, 8], [31, 17], [-12, 17]].map(function (q) { return [q[0] * sx, q[1]]; });
      s += forma(suave(b, true), E.bota) + forma(poli([[-12 * sx, 14], [31 * sx, 14], [31 * sx, 19], [-12 * sx, 19]]), E.botaO, { reg: false });
    }
    return svg([-46, -20, 92, 44], s);
  }
  // sentado de frente: las rodillas vienen hacia uno y las espinillas cuelgan
  function piernasSentado(E) {
    var el = E.quien === 'el', s = '', a0 = el ? 4 : 3, a1 = el ? 42 : 34, tela = el ? E.jeans : E.medias;
    [-1, 1].forEach(function (sx) {
      var cx = sx * (a0 + a1) / 2, w = (a1 - a0) / 2;
      s += forma(suave([[cx - w, -170], [cx + w, -170], [cx + w - 2, -78], [cx - w + 2, -78]], true), tela);
      s += forma(ovalo(cx, -196, w + 3, 30), tela);
      if (!el) s += forma(ovalo(cx, -206, w + 4, 22), E.vestido, { reg: false });
      s += '<g transform="translate(' + f(cx) + ' -76)">' + pie(E, sx).svg + '</g>';
    });
    if (!el) s += forma(suave([[-58, -236], [58, -236], [60, -200], [0, -194], [-60, -200]], true), E.vestido);
    return svg([-84, -244, 168, 190], s);
  }

  // ---------------------------------------------------------------- cosas
  function linterna(r) {
    var s = '', papel = T(0, .1, .62), costilla = T(0, .5, .9), tapa = T(1, .78, .45);
    s += trazo('M' + f(-r * .34) + ' ' + f(-r * 1.02) + ' Q0 ' + f(-r * 1.5) + ' ' + f(r * .34) + ' ' + f(-r * 1.02), tapa, r * .06);
    s += forma(ovalo(0, 0, r, r * .92), papel);
    s += semitonoRedondo(0, 0, r * .74, T(0, 0, .55), r * .1, r * .05, r * .68);
    [-.62, -.22, .22, .62].forEach(function (k) { s += trazo('M' + f(r * k * .7) + ' ' + f(-r * .9) + ' Q' + f(r * k * 1.36) + ' 0 ' + f(r * k * .7) + ' ' + f(r * .9), costilla, r * .035, ' opacity=".8"'); });
    s += forma(rect(-r * .42, -r * 1.04, r * .84, r * .18), tapa) + forma(rect(-r * .38, r * .88, r * .76, r * .16), tapa);
    return svg([-r * 1.1, -r * 1.56, r * 2.2, r * 2.7], s);
  }
  function brillo(r) { return svg([-r, -r, 2 * r, 2 * r], semitonoRedondo(0, 0, r, T(0, .08, .7), r * .05, r * .02)); }
  function avion(w) {
    var s = forma(poli([[-w * .5, 0], [w * .5, -w * .12], [-w * .1, w * .22]]), T(0, .02, .08));
    s += forma(poli([[-w * .5, 0], [w * .5, -w * .12], [-w * .14, w * .06]]), T(.15, .12, .18), { reg: false });
    return svg([-w * .6, -w * .2, w * 1.2, w * .5], s);
  }
  function gato(k) {
    var s = forma(suave([[-12, 0], [-14, -16], [-10, -30], [-12, -42], [-6, -36], [0, -38], [6, -36], [12, -42], [10, -30], [14, -16], [12, 0]].map(function (p) { return [p[0] * k, p[1] * k]; }), true), T(1, .9, .5));
    s += trazo('M' + f(12 * k) + ' ' + f(-4 * k) + ' q' + f(16 * k) + ' ' + f(-2 * k) + ' ' + f(12 * k) + ' ' + f(-20 * k), T(1, .9, .5), 3.2 * k);
    s += '<circle cx="' + f(-5 * k) + '" cy="' + f(-30 * k) + '" r="' + f(2 * k) + '" fill="' + T(0, .1, 1) + '"/><circle cx="' + f(5 * k) + '" cy="' + f(-30 * k) + '" r="' + f(2 * k) + '" fill="' + T(0, .1, 1) + '"/>';
    return svg([-20 * k, -46 * k, 50 * k, 50 * k], s);
  }
  // una nube de bolitas con la panza en semitono
  function nube(cx, cy, w, h, tok, tokS, sem) {
    sembrar(sem || 3);
    var bolas = [], n = Math.max(3, Math.round(w / (h * .7)));
    for (var i = 0; i < n; i++) {
      var k = (i + .5) / n, r = h * (.38 + .42 * Math.sin(Math.PI * k)) * rnd(.8, 1.1);
      bolas.push([cx - w / 2 + w * k, cy + h * .5 - r * .9, r]);
    }
    // el rectángulo va en el mismo sentido que los óvalos (si no, donde se enciman queda un hueco)
    var cuerpo = bolas.map(function (b) { return ovalo(b[0], b[1], b[2], b[2]); }).join('') + 'M' + f(cx - w / 2) + ' ' + f(cy + h * .1) + 'v' + f(h * .4) + 'h' + f(w) + 'v' + f(-h * .4) + 'Z';
    var s = '<path d="' + cuerpo + '" fill="' + T(0, Math.min(1, (canales(tok) || [0, .3])[1] * 1.15), 0) + '" transform="translate(' + f(REG.r[0] / escala) + ' ' + f(REG.r[1] / escala) + ')"/>';
    s += '<path d="' + cuerpo + '" fill="' + tok + '"/>';
    if (tokS) s += recorte(cuerpo, semitono(cx - w / 2, cy - h * .1, w, h * .62, tokS, 9, .2, 4.6));
    return s;
  }
  function cielo(bb, base, claro, sem, n) {
    sembrar(sem || 1);
    var s = '<path d="' + rect(bb[0], bb[1], bb[2], bb[3]) + '" fill="' + base + '"/>';
    if (claro) {
      var y0 = bb[1] + bb[3] * claro[0];
      s += '<path d="' + rect(bb[0], y0, bb[2], bb[1] + bb[3] - y0) + '" fill="' + claro[1] + '"/>';
      s += semitono(bb[0], y0 - 10, bb[2], bb[3] * .12, base, 12, 6.4, .2);
    }
    for (var i = 0; i < (n || 120); i++) {
      var x = bb[0] + rnd() * bb[2], y = bb[1] + rnd() * bb[3] * (claro ? claro[0] : 1);
      if (i % 9 === 0) s += chispa(x, y, rnd(7, 13), T(0, 0, .55));
      else s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(rnd(1.4, 3.2)) + '" fill="' + (i % 4 ? T(0, 0, .25) : T(0, .35, .7)) + '"/>';
    }
    return s;
  }
  // una fila de casas y edificios de noche con ventanas (las prendidas en amarillo)
  function fila(op) {
    sembrar(op.semilla || 1);
    var s = '', x = op.x0, casas = [];
    var lit = op.prendida || T(0, .22, 1), apagada = op.apagada || T(1, .72, .2);
    while (x < op.x1) {
      var w = rnd(op.w[0], op.w[1]), h = rnd(op.h[0], op.h[1]), top = op.base - h;
      var tono = op.tonos[Math.floor(rnd() * op.tonos.length)], techo = op.techos[Math.floor(rnd() * op.techos.length)];
      s += forma(rect(x, top, w, op.base - top + 40), tono);
      var tipo = rnd();
      if (tipo < .4) { var ph = rnd(.22, .42) * w; s += forma(poli([[x - 5, top + 2], [x + w / 2, top - ph], [x + w + 5, top + 2]]), techo); }
      else if (tipo < .7) s += forma(rect(x - 4, top - 10, w + 8, 12), techo);
      else {
        s += forma(rect(x - 4, top - 10, w + 8, 12), techo);
        var cx = x + rnd(.2, .7) * w;
        if (rnd() < .5) s += forma(rect(cx, top - 44, 18, 36), techo);
        else s += forma(rect(cx - 16, top - 50, 34, 30), techo) + trazo('M' + f(cx - 12) + ' ' + f(top - 20) + ' L' + f(cx - 14) + ' ' + f(top - 8) + ' M' + f(cx + 14) + ' ' + f(top - 20) + ' L' + f(cx + 16) + ' ' + f(top - 8), techo, 3);
      }
      var vw = op.vw || 16, vh = op.vh || 22, px = op.px || 30, py = op.py || 40;
      var cols = Math.max(1, Math.floor((w - 12) / px)), filas = Math.max(1, Math.floor((h - 26) / py));
      var ox = x + (w - (cols - 1) * px - vw) / 2;
      for (var j = 0; j < filas; j++) for (var i = 0; i < cols; i++) {
        var on = rnd() < (op.prob || .4);
        s += '<path d="' + rect(ox + i * px, top + 18 + j * py, vw, vh) + '" fill="' + (on ? lit : apagada) + '"/>';
      }
      casas.push({ x: x, w: w, top: top });
      x += w + rnd(op.gap ? op.gap[0] : 4, op.gap ? op.gap[1] : 14);
    }
    return { svg: s, casas: casas };
  }
  function arbol(x, y, r, tok) {
    return forma(rect(x - r * .1, y - r * .6, r * .2, r * .7), T(1, .8, .5), { reg: false }) + forma(suave([[x - r, y - r * .7], [x - r * .7, y - r * 1.6], [x, y - r * 2.1], [x + r * .7, y - r * 1.6], [x + r, y - r * .7], [x, y - r * .45]], true), tok);
  }
  function farol(x, y, h) {
    return trazo('M' + f(x) + ' ' + f(y) + ' V' + f(y - h), T(1, .85, .45), 5) + forma(poli([[x - 12, y - h], [x + 12, y - h], [x + 8, y - h - 20], [x - 8, y - h - 20]]), T(1, .85, .45)) + '<circle cx="' + f(x) + '" cy="' + f(y - h + 6) + '" r="8" fill="' + T(0, .1, .9) + '"/>';
  }

  // ---------------------------------------------------------------- acercamientos del gigante
  // el ojo que llena la ventana: piel con el hueco, el blanco, el iris (se mueve) y el párpado (parpadea)
  var EJE = { w: 270, h: 128 };
  function almendra(cx, cy, w, h) { return 'M' + f(cx - w) + ' ' + f(cy) + 'Q' + f(cx - w * .4) + ' ' + f(cy - h * 1.5) + ' ' + f(cx + w * .2) + ' ' + f(cy - h * 1.05) + 'Q' + f(cx + w * .78) + ' ' + f(cy - h * .7) + ' ' + f(cx + w) + ' ' + f(cy + h * .05) + 'Q' + f(cx + w * .4) + ' ' + f(cy + h * 1.1) + ' ' + f(cx - w * .1) + ' ' + f(cy + h * .9) + 'Q' + f(cx - w * .7) + ' ' + f(cy + h * .6) + ' ' + f(cx - w) + ' ' + f(cy) + 'Z'; }
  function ojoPiel() {
    var hueco = rect(-620, -560, 1240, 1080) + almendra(0, 0, EJE.w, EJE.h);
    var s = '<path d="' + hueco + '" fill="' + EL.piel + '" fill-rule="evenodd"/>';
    s += recorte(hueco, semitonoRedondo(-60, 270, 330, EL.pielO, 15, 4.2, 150), true);
    s += trazo('M' + f(-EJE.w * 1.06) + ' -12 Q' + f(-EJE.w * .4) + ' ' + f(-EJE.h * 2.05) + ' ' + f(EJE.w * .3) + ' ' + f(-EJE.h * 1.6) + 'Q' + f(EJE.w * .8) + ' ' + f(-EJE.h * 1.15) + ' ' + f(EJE.w * 1.08) + ' -6', EL.pielO, 9);
    s += trazo('M' + f(-EJE.w * .8) + ' ' + f(EJE.h * .95) + ' Q0 ' + f(EJE.h * 1.7) + ' ' + f(EJE.w * .7) + ' ' + f(EJE.h * 1.05), EL.pielO, 7, ' opacity=".7"');
    // la ceja
    sembrar(21);
    var ceja = '';
    for (var i = 0; i < 46; i++) { var k = i / 45, x = -330 + k * 640, y = -330 - Math.sin(k * Math.PI) * 60 + k * 30; ceja += trazo('M' + f(x) + ' ' + f(y + rnd(-10, 10) + 26) + ' L' + f(x + 30 + rnd(-6, 6)) + ' ' + f(y + rnd(-14, 4) - 20), EL.pelo, rnd(9, 13)); }
    s += ceja;
    // pestañas
    for (i = 0; i < 15; i++) {
      var t = .08 + i / 15 * .86, px = -EJE.w + 2 * EJE.w * t, py = -EJE.h * 1.18 * Math.sin(Math.PI * Math.pow(t, .85)) + 8;
      s += trazo('M' + f(px) + ' ' + f(py) + ' q' + f(-6 + t * 22) + ' ' + f(-36 - Math.sin(Math.PI * t) * 12) + ' ' + f(-14 + t * 46) + ' ' + f(-52 - Math.sin(Math.PI * t) * 12), EL.pelo, 7);
    }
    return svg([-620, -560, 1240, 1080], s);
  }
  function ojoBlanco() {
    var s = '<path d="' + almendra(0, 0, EJE.w + 6, EJE.h + 6) + '" fill="' + T(0, .04, .1) + '"/>';
    s += semitono(-EJE.w, -EJE.h * 1.2, EJE.w * 2, EJE.h * .9, T(.3, .3, .2), 11, 4.4, .2);
    return svg([-EJE.w - 20, -EJE.h * 1.7, EJE.w * 2 + 40, EJE.h * 3], s);
  }
  function ojoIris() {
    var s = '<circle r="100" fill="' + T(.42, .72, .95) + '"/>';
    for (var i = 0; i < 36; i++) { var a = i / 36 * Math.PI * 2; s += trazo('M' + f(Math.cos(a) * 46) + ' ' + f(Math.sin(a) * 46) + ' L' + f(Math.cos(a) * 92) + ' ' + f(Math.sin(a) * 92), T(.7, .9, 1), 3.4, ' opacity=".7"'); }
    s += '<circle r="100" fill="none" stroke="' + T(.85, .95, 1) + '" stroke-width="9"/><circle r="44" fill="' + T(1, .95, .7) + '"/>';
    s += '<circle cx="30" cy="-34" r="17" fill="' + T(0, 0, .04) + '"/><circle cx="-26" cy="30" r="7" fill="' + T(0, 0, .04) + '"/>';
    return svg([-110, -110, 220, 220], s);
  }
  function ojoParpado() {
    var s = '<path d="' + rect(-EJE.w - 30, -EJE.h * 3.2, (EJE.w + 30) * 2, EJE.h * 3.2) + '" fill="' + EL.piel + '"/>';
    s += trazo('M' + f(-EJE.w) + ' 0 Q0 ' + f(EJE.h * .5) + ' ' + f(EJE.w) + ' 0', EL.pelo, 9);
    return svg([-EJE.w - 30, -EJE.h * 3.2, (EJE.w + 30) * 2, EJE.h * 3.2 + 60], s);
  }
  // la yema del dedo que se pega al vidrio, con la huella
  function huellaD(cx, cy, n, sep, ax, ay) {
    var d = '';
    for (var i = 1; i <= n; i++) {
      var rx = i * sep * ax, ry = i * sep * ay, gap = .2 + (i % 3) * .1;
      var a0 = -Math.PI / 2 + gap, a1 = Math.PI * 1.5 - gap;
      d += 'M' + f(cx + Math.cos(a0) * rx) + ' ' + f(cy + Math.sin(a0) * ry) + 'A' + f(rx) + ' ' + f(ry) + ' 0 1 1 ' + f(cx + Math.cos(a1) * rx) + ' ' + f(cy + Math.sin(a1) * ry);
    }
    return d;
  }
  function yema() {
    var dedo = suave([[-250, -40], [-226, -190], [-120, -282], [30, -300], [170, -236], [262, -100], [300, 80], [360, 320], [420, 560], [-100, 560], [-196, 260], [-246, 120]], true);
    var s = forma(dedo, EL.piel);
    s += recorte(dedo, semitonoRedondo(190, 300, 260, EL.pielO, 16, 5));
    s += '<path d="' + huellaD(10, -40, 11, 19, 1.05, .9) + '" fill="none" stroke="' + EL.pielO + '" stroke-width="6" stroke-linecap="round"/>';
    s += forma(ovalo(10, -40, 120, 100), T(.1, .3, .38), { reg: false, op: .55 });
    return svg([-270, -320, 720, 900], s);
  }
  // la huella empañada que queda en el vidrio: primero espirales, después corazones uno dentro de otro
  function huellaVidrio(conCorazon) {
    var s = '', c = conCorazon ? T(0, .75, .05) : T(0, .02, .08);
    s += semitonoRedondo(0, 0, 230, T(0, .02, .06), 12, 3.6, 200);
    if (!conCorazon) s += '<path d="' + huellaD(0, 0, 10, 19, 1.05, .9) + '" fill="none" stroke="' + c + '" stroke-width="7" stroke-linecap="round" opacity=".85"/>';
    else for (var i = 1; i <= 8; i++) s += '<path d="' + corazonD(0, 10, i * 46) + '" fill="none" stroke="' + c + '" stroke-width="7" stroke-dasharray="' + (i % 3 ? '60 14' : '900') + '" opacity=".9"/>';
    return svg([-240, -240, 480, 480], s);
  }
  // La mano gigante (derecha) con la palma hacia nosotros, como cuando alguien carga a alguien chiquito: dibujada
  // con medidas de una mano de verdad (en mm: 186 de largo, palma de 106, dedo medio de 80, meñique que nace más
  // abajo, pulgar que sale del talón con su loma) y luego escalada. Todo el contorno es una sola forma.
  // (0, 0): donde ella se para, en el centro de la palma.
  function palma() {
    var S = 3.4, Y0 = 38, P = EL.piel, O = EL.pielO, C = EL.pielC, s = '';
    function q(x, y) { return [x * S, -(y - Y0) * S]; }
    function Q(pts) { return pts.map(function (p) { return q(p[0], p[1]); }); }
    // el ancho de un dedo a lo largo (0: el pliegue de la base, 1: la yema), con sus almohadillas y sus pliegues
    var PERFIL = [[0, 1], [.18, .99], [.36, .94], [.42, .94], [.55, .93], [.66, .89], [.71, .89], [.84, .9], [1, .86]];
    function ancho(u) { for (var i = 1; i < PERFIL.length; i++) if (u <= PERFIL[i][0]) { var a = PERFIL[i - 1], b = PERFIL[i]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); } return PERFIL[PERFIL.length - 1][1]; }
    // un dedo: base (x, y) en el pliegue, ángulo (+ hacia el pulgar), largo y ancho
    function dedo(x, y, ang, L, w) {
      var a = ang / R, dx = Math.sin(a), dy = Math.cos(a), nx = Math.cos(a), ny = -Math.sin(a);
      function p(u, v) { return [x + dx * u * L + nx * v, y + dy * u * L + ny * v]; }
      var us = [0, .12, .26, .38, .5, .62, .72, .82], izq = [], der = [], punta = [];
      us.forEach(function (u) { izq.push(p(u, -ancho(u) * w / 2)); });
      var r = ancho(1) * w / 2, uc = 1 - r * 1.05 / L;
      for (var k = 0; k <= 6; k++) { var b = Math.PI - Math.PI * k / 6; punta.push(p(uc + Math.sin(b) * r * 1.05 / L, Math.cos(b) * r)); }
      us.slice().reverse().forEach(function (u) { der.push(p(u, ancho(u) * w / 2)); });
      return { izq: izq, punta: punta, der: der, p: p, L: L, w: w, ang: ang };
    }
    var men = dedo(-31, 90, -13, 60, 16), anu = dedo(-12.5, 102, -5, 74, 18.5), med = dedo(6.5, 106, 1, 80, 19), ind = dedo(26, 101, 7, 72, 19.5);
    // el pulgar: desde la articulación de la base, abierto 34 grados
    var pa = 34 / R, tx = Math.sin(pa), ty = Math.cos(pa), mx = Math.cos(pa), my = -Math.sin(pa);
    function pul(u, v) { return [52 + tx * u + mx * v, 50 + ty * u + my * v]; }
    var PUL = [[0, 24], [15, 23], [30, 21.5], [42, 21], [50, 19.5]];
    function web(a, b) { return [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 1.6]; }
    var cont = [[-32.4, 3], [-35.2, 12.5], [-38.6, 25], [-40.6, 40], [-41.2, 56], [-40.4, 72]];
    function lado(d, cual, desde) { return d[cual].filter(function (p, i) { return cual === 'izq' ? i >= desde : i < d.der.length - desde; }); }
    cont = cont.concat(lado(men, 'izq', 0), men.punta, lado(men, 'der', 1), [web(men.der[men.der.length - 1], anu.izq[0])],
      lado(anu, 'izq', 1), anu.punta, lado(anu, 'der', 1), [web(anu.der[anu.der.length - 1], med.izq[0])],
      lado(med, 'izq', 1), med.punta, lado(med, 'der', 1), [web(med.der[med.der.length - 1], ind.izq[0])],
      lado(ind, 'izq', 1), ind.punta, lado(ind, 'der', 0),
      [[37.6, 92], [40.2, 84], [43.2, 78.4], [46.8, 75], [50.4, 73.8]]);
    // el pulgar: el lado de adentro sube desde la membrana, la yema, y el lado de afuera baja a la loma
    [23, 30, 37].forEach(function (u) { var k = PUL.filter(function (z) { return z[0] <= u; }).pop(); cont.push(pul(u, -k[1] / 2)); });
    var rp = 19.5 / 2;
    for (var k = 0; k <= 6; k++) { var b = Math.PI - Math.PI * k / 6; cont.push(pul(52 - rp + Math.sin(b) * rp * 1.08, Math.cos(b) * rp)); }
    [38, 28, 16, 4].forEach(function (u) { var k = PUL.filter(function (z) { return z[0] <= u; }).pop(); cont.push(pul(u, k[1] / 2)); });
    cont = cont.concat([[58.5, 38], [53.5, 27], [46.5, 16], [39.5, 6.5], [35.5, -3]]);
    // el antebrazo baja un poco hacia la derecha (hacia el cuerpo)
    var brazo = [[35.5, -3], [36, -14], [40, -40], [-24, -42], [-32.5, -14], [-32.4, 3]];
    var sil = suave(Q(cont).concat(Q(brazo).slice(1, -1)), true);
    // la manga del suéter con su puño de resorte
    var puno = Q([[-31, -14], [4, -8], [39, -14], [45, -36], [8, -31], [-28, -37]]);
    var manga = Q([[-31, -32], [8, -26], [47, -32], [96, -150], [-10, -170]]);
    s += forma(sil, O);
    s += recorte(sil, '<path d="' + sil + '" fill="' + P + '" transform="translate(' + f(2.3 * S) + ' ' + f(-1.5 * S) + ')"/>');
    // los pliegues de los dedos: la base (doble), el del medio (doble) y el de la punta
    function pliegue(d, u, k, curva) {
      var hw = ancho(u) * d.w / 2 * k, a = d.p(u, -hw), b = d.p(u, hw), c = d.p(u - curva / d.L, 0);
      var A = q(a[0], a[1]), B = q(b[0], b[1]), Cc = q(c[0], c[1]);
      return 'M' + f(A[0]) + ' ' + f(A[1]) + 'Q' + f(2 * Cc[0] - (A[0] + B[0]) / 2) + ' ' + f(2 * Cc[1] - (A[1] + B[1]) / 2) + ' ' + f(B[0]) + ' ' + f(B[1]);
    }
    var lin = '';
    [men, anu, med, ind].forEach(function (d) {
      lin += pliegue(d, .03, .72, 1.6) + pliegue(d, .375, .62, 1.1) + pliegue(d, .41, .5, 1) + pliegue(d, .69, .55, 1);
    });
    s += '<path d="' + lin + '" fill="none" stroke="' + O + '" stroke-width="' + f(1.15 * S) + '" stroke-linecap="round"/>';
    // el pliegue del pulgar y las tres líneas de la palma (corazón, cabeza y vida)
    var a1 = pul(31, -7), a2 = pul(31, 7), b1 = pul(29, 0);
    var pal = 'M' + Q([a1])[0].map(f).join(' ') + 'Q' + Q([b1])[0].map(f).join(' ') + ' ' + Q([a2])[0].map(f).join(' ');
    pal += suave(Q([[-40, 79], [-24, 83], [-6, 88], [8, 95], [14, 99]]), false);
    pal += suave(Q([[38, 80], [22, 74], [4, 69], [-14, 64], [-26, 58]]), false);
    pal += suave(Q([[39, 81], [30, 73], [22, 58], [18, 40], [17, 22], [16, 8]]), false);
    s += recorte(sil, '<path d="' + pal + '" fill="none" stroke="' + O + '" stroke-width="' + f(1.05 * S) + '" stroke-linecap="round" opacity=".85"/>');
    // la manga va encima de la muñeca
    s += forma(suave(manga, true), EL.sueter);
    var dp = suave(puno, true);
    s += forma(dp, EL.sueterO);
    var r = '';
    for (var j = 0; j < 9; j++) { var t = j / 8, A = q(-29 + t * 70, -13 + Math.sin(t * Math.PI) * 5), B = q(-26 + t * 71, -36 + Math.sin(t * Math.PI) * 5); r += 'M' + f(A[0]) + ' ' + f(A[1]) + 'L' + f(B[0]) + ' ' + f(B[1]); }
    s += recorte(dp, '<path d="' + r + '" stroke="' + EL.sueterC + '" stroke-width="' + f(1.2 * S) + '" stroke-linecap="round" opacity=".6"/>');
    return svg([-180, -540, 560, 1300], s);
  }
  // (ya no se usa: la lluvia ahora se la sopla él) se deja por compatibilidad
  function manoTecho() { return svg([0, 0, 1, 1], ''); }

  // ---------------------------------------------------------------- más cosas
  function tablon(w) { return svg([-w / 2 - 10, -16, w + 20, 40], forma(rect(-w / 2, -12, w, 22), T(.3, .65, .85)) + trazo('M' + f(-w / 2 + 20) + ' -2 H' + f(w / 2 - 20), T(.55, .8, .9), 2.4, ' stroke-dasharray="40 26"')); }
  function chimenea() {
    var s = forma(rect(-46, -10, 92, 120), T(.2, .95, .55)) + forma(rect(-56, -24, 112, 22), T(.45, 1, .7));
    for (var y = 10; y < 110; y += 22) s += trazo('M-46 ' + y + ' H46', T(.45, 1, .7), 2.4) + trazo('M' + (y % 44 ? -10 : 18) + ' ' + y + ' v22', T(.45, 1, .7), 2.4);
    return svg([-60, -30, 120, 150], s);
  }
  function sueterTela(w, h) {
    // cuerpo del suéter gigante (sin mangas), con su textura de puntos
    var s = '', E = EL;
    s += forma(suave([[-w / 2, -h / 2 + 30], [-w * .28, -h / 2], [w * .28, -h / 2], [w / 2, -h / 2 + 30], [w / 2 - 6, h / 2], [-w / 2 + 6, h / 2]], true), E.sueter);
    var t = '';
    for (var x = -w / 2 + 22; x < w / 2 - 10; x += 34) for (var y = -h / 2 + 50; y < h / 2 - 40; y += 28) t += 'M' + f(x - 9) + ' ' + f(y) + 'l9 13 9 -13';
    s += '<path d="' + t + '" fill="none" stroke="' + E.sueterO + '" stroke-width="4" stroke-linecap="round" opacity=".5"/>';
    s += forma(rect(-w / 2 + 6, h / 2 - 40, w - 12, 40), E.sueterO, { reg: false });
    for (x = -w / 2 + 16; x < w / 2 - 10; x += 16) s += trazo('M' + f(x) + ' ' + f(h / 2 - 36) + ' V' + f(h / 2 - 4), E.sueter, 5);
    s += forma(corazonD(0, -h * .1, w * .34), T(0, .1, .4)) + forma(corazonD(0, -h * .1, w * .2), T(0, 1, .9), { reg: false });
    return s;
  }
  // el montón del suéter gigante que se queda en el tablón cuando él se encoge
  function sueterMonton() {
    var E = EL, s = '';
    s += forma(suave([[-190, 0], [-170, -70], [-90, -120], [10, -104], [120, -130], [190, -60], [200, 0]], true), E.sueter);
    var t = '';
    for (var x = -160; x < 180; x += 30) for (var y = -100; y < -10; y += 24) if (Math.abs(x) + Math.abs(y + 60) < 210) t += 'M' + f(x - 8) + ' ' + f(y) + 'l8 11 8 -11';
    s += '<path d="' + t + '" fill="none" stroke="' + E.sueterO + '" stroke-width="3.6" stroke-linecap="round" opacity=".5"/>';
    s += forma(ovalo(-30, -96, 60, 18), E.sueterO);
    s += forma(suave([[150, -40], [230, -10], [260, 60], [230, 110], [200, 60], [176, 10]], true), E.sueter);
    s += forma(corazonD(60, -62, 70), T(0, .1, .4));
    return svg([-210, -150, 490, 280], s);
  }
  // el suéter gigante que él levanta con los brazos arriba: le queda enorme
  function sueterColgado() {
    var s = '', E = EL;
    s += forma(suave([[-140, 20], [-250, 80], [-300, 240], [-290, 420], [-250, 430], [-230, 260], [-160, 140]], true), E.sueter);
    s += forma(suave([[140, 20], [250, 80], [300, 240], [290, 420], [250, 430], [230, 260], [160, 140]], true), E.sueter);
    s += '<g transform="translate(0 250)">' + sueterTela(320, 470) + '</g>';
    s += forma(ovalo(0, 26, 66, 16), E.sueterO);
    return svg([-320, 0, 640, 500], s);
  }
  // el globo: el suéter inflado boca abajo; el cuello hace de boca y las mangas cuelgan como cuerdas
  function sueterGlobo() {
    var s = '', E = EL, r = 300;
    s += forma(suave([[0, -r], [r * .74, -r * .7], [r, -r * .05], [r * .82, r * .56], [r * .36, r * .9], [0, r * .94], [-r * .36, r * .9], [-r * .82, r * .56], [-r, -r * .05], [-r * .74, -r * .7]], true), E.sueter);
    for (var i = -3; i <= 3; i++) s += trazo('M' + f(i * r * .26 * .4) + ' ' + f(-r * .98) + ' Q' + f(i * r * .3) + ' 0 ' + f(i * r * .14) + ' ' + f(r * .92), E.sueterO, 5, ' opacity=".55"');
    var t = '';
    for (var x = -r * .8; x < r * .8; x += 38) for (var y = -r * .7; y < r * .7; y += 32) if (x * x + y * y < r * r * .62) t += 'M' + f(x - 9) + ' ' + f(y) + 'l9 13 9 -13';
    s += '<path d="' + t + '" fill="none" stroke="' + E.sueterO + '" stroke-width="4" stroke-linecap="round" opacity=".4"/>';
    s += forma(suave([[-r * .36, -r * .92], [0, -r * 1.02], [r * .36, -r * .92], [r * .3, -r * .8], [0, -r * .86], [-r * .3, -r * .8]], true), E.sueterO, { reg: false });
    s += forma(corazonD(0, -r * .08, r * .82), T(0, .1, .4)) + forma(corazonD(0, -r * .08, r * .5), T(0, 1, .9), { reg: false });
    s += forma(suave([[-r * .3, r * .86], [r * .3, r * .86], [r * .24, r * 1.04], [-r * .24, r * 1.04]], true), E.sueterO);
    return svg([-r - 20, -r - 40, 2 * r + 40, 2 * r + 120], s);
  }
  // una manga que cuelga como cuerda (de arriba hacia abajo, largo l)
  function manga(l) {
    var E = EL, s = forma(suave([[-30, 0], [30, 0], [20, l * .5], [16, l - 30], [-16, l - 30], [-20, l * .5]], true), E.sueter);
    s += forma(rect(-18, l - 36, 36, 36), E.sueterO, { reg: false });
    for (var y = 40; y < l - 50; y += 40) s += trazo('M-16 ' + y + ' q16 10 32 0', E.sueterO, 3, ' opacity=".5"');
    return svg([-40, -10, 80, l + 20], s);
  }
  // el rodillo de entintar (brayer): cilindro con tinta y su mango
  function rodillo(tok) {
    var s = '', metal = T(.3, .25, .2), mango = T(.15, .55, .85);
    // el yugo: dos brazos que salen de las puntas del rodillo y se juntan en el mango
    s += trazo('M-486 0 V-44 Q-470 -150 -60 -170 H60 Q470 -150 486 -44 V0', metal, 10);
    s += forma(rect(-34, -252, 68, 88), mango) + forma(rect(-42, -178, 84, 16), metal);
    // el cilindro con tinta, su brillo y las tapas
    s += forma(rect(-480, -38, 960, 76), tok);
    s += '<path d="' + rect(-470, -26, 940, 8) + '" fill="' + T(0, 0, 0) + '" opacity=".55"/>';
    s += forma(ovalo(-486, 0, 10, 40), metal) + forma(ovalo(486, 0, 10, 40), metal);
    return svg([-510, -262, 1020, 312], s);
  }
  function sello(texto) {
    var s = '<circle r="58" fill="none" stroke="' + T(0, .95, .05) + '" stroke-width="6"/><circle r="48" fill="none" stroke="' + T(0, .95, .05) + '" stroke-width="2.4" stroke-dasharray="5 4"/>';
    return svg([-66, -66, 132, 132], s);
  }

  window.HechoRiso = {
    T: T, hex: hex, revelar: revelar, sembrar: sembrar, rnd: rnd, f: f, poli: poli, linea: linea, suave: suave, rect: rect, ovalo: ovalo,
    espejo: espejo, trazo: trazo, forma: forma, semitono: semitono, semitonoRedondo: semitonoRedondo, chispa: chispa, corazonD: corazonD,
    escalar: escalar, recorte: recorte, EL: EL, ELLA: ELLA,
    cabeza: cabeza, rasgos: rasgos, parpados: parpados, chapas: chapas, lentes: lentes, peloAtras: peloAtras, peloFrente: peloFrente,
    torso: torso, bufandaCuello: bufandaCuello, brazo: brazo, antebrazo: antebrazo, mano: mano, muslo: muslo, espinilla: espinilla, pie: pie,
    piernasSentado: piernasSentado,
    linterna: linterna, brillo: brillo, avion: avion, gato: gato, nube: nube, cielo: cielo, fila: fila, arbol: arbol, farol: farol,
    ojoPiel: ojoPiel, ojoBlanco: ojoBlanco, ojoIris: ojoIris, ojoParpado: ojoParpado, yema: yema, huellaVidrio: huellaVidrio,
    palma: palma, manoTecho: manoTecho, tablon: tablon, chimenea: chimenea, sueterMonton: sueterMonton, sueterColgado: sueterColgado,
    sueterGlobo: sueterGlobo, manga: manga, rodillo: rodillo, sello: sello
  };
})();
