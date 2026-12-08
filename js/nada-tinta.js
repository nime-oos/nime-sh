// Dibujos de "No digas nada": una película muda dibujada en tinta y aguada, entintada a mano escena por escena.
// Cada color se escribe G(tono, color): el tono (0 = papel, 1 = tinta negra) se usa en las escenas en blanco y negro,
// donde se pinta con la paleta de la escena (sepia, azul de noche, ámbar o rosa); el color se usa cuando la película
// se llena de color al final. A('#hex') es un acento pintado a mano: se ve en color en todas las escenas.
// Las sombras van en rayado de grabado (líneas finas paralelas) y todo lleva contorno de pluma.
// Cada pieza devuelve { bb: [x, y, ancho, alto], svg } en sus propias coordenadas.
(function () {
  // ---------------------------------------------------------------- tonos y paletas
  function G(v, hexColor) { return '¤' + (+v).toFixed(2) + '|' + (hexColor || '').replace('#', '') + '¤'; }
  function A(hexColor) { return '¤a|' + hexColor.replace('#', '') + '¤'; }
  var PALETAS = {
    sepia: { papel: [238, 222, 190], tinta: [40, 25, 14] },
    noche: { papel: [196, 213, 222], tinta: [11, 21, 37] },
    ambar: { papel: [244, 214, 156], tinta: [46, 22, 8] },
    rosa: { papel: [242, 214, 212], tinta: [48, 16, 30] },
    plata: { papel: [228, 226, 220], tinta: [16, 16, 20] },
    color: { color: true, papel: [244, 236, 220], tinta: [24, 18, 14] },
    // la sombra en la pared: todo (hasta los acentos) se pinta de un solo color
    sombra: { plano: [58, 30, 16], papel: [58, 30, 16], tinta: [58, 30, 16] }
  };
  function hx(c) { return '#' + c.map(function (v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join(''); }
  function tono(v, pal) {
    var k = Math.pow(Math.max(0, Math.min(1, v)), .92);
    return hx(pal.papel.map(function (p, i) { return p + (pal.tinta[i] - p) * k; }));
  }
  // cambia los tonos G(...) y acentos A(...) del dibujo por los colores de la paleta de la escena
  function revelar(svgTxt, nombre) {
    var pal = PALETAS[nombre || 'sepia'] || PALETAS.sepia;
    return svgTxt.replace(/¤([^|¤]+)\|([0-9a-fA-F]*)¤/g, function (m, v, c) {
      if (pal.plano) return hx(pal.plano);
      if (v === 'a') return '#' + c;
      if (pal.color && c) return '#' + c;
      return tono(+v, pal);
    });
  }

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
  var R = 180 / Math.PI;
  function svg(bb, contenido) { return { bb: bb, svg: contenido }; }
  var nRec = 0;
  function recorte(d, contenido, evenodd) { var id = 'n' + (++nRec); return '<clipPath id="' + id + '"><path d="' + d + '"' + (evenodd ? ' clip-rule="evenodd"' : '') + '/></clipPath><g clip-path="url(#' + id + ')">' + contenido + '</g>'; }
  function corazonD(cx, cy, w) {
    var h = w * .9, x = cx, y = cy - h * .32;
    return 'M' + f(x) + ' ' + f(y + h * .78) + 'C' + f(x - w * .62) + ' ' + f(y + h * .3) + ' ' + f(x - w * .56) + ' ' + f(y - h * .38) + ' ' + f(x - w * .22) + ' ' + f(y - h * .36) +
      'C' + f(x - w * .06) + ' ' + f(y - h * .35) + ' ' + f(x) + ' ' + f(y - h * .2) + ' ' + f(x) + ' ' + f(y - h * .12) +
      'C' + f(x) + ' ' + f(y - h * .2) + ' ' + f(x + w * .06) + ' ' + f(y - h * .35) + ' ' + f(x + w * .22) + ' ' + f(y - h * .36) +
      'C' + f(x + w * .56) + ' ' + f(y - h * .38) + ' ' + f(x + w * .62) + ' ' + f(y + h * .3) + ' ' + f(x) + ' ' + f(y + h * .78) + 'Z';
  }

  // ---------------------------------------------------------------- pluma, aguada y rayado
  // el grosor de la pluma se mide en unidades del escenario: si la pieza se dibuja a escala k, se divide entre k
  var escala = 1, TINTA = G(.95, '#24170f');
  function escalar(k) { escala = k || 1; }
  function pluma(w) { return f((w || 2.6) / Math.sqrt(escala)); }
  function trazo(d, tok, w, extra) { return '<path d="' + d + '" fill="none" stroke="' + (tok || TINTA) + '" stroke-width="' + pluma(w) + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '/>'; }
  // una forma con su aguada (relleno) y su contorno de pluma
  function tinta(d, tok, op) {
    op = op || {};
    var s = '<path d="' + d + '" fill="' + tok + '"' + (op.op != null ? ' opacity="' + op.op + '"' : '') + '/>';
    if (op.linea !== false) s += '<path d="' + d + '" fill="none" stroke="' + (op.lt || TINTA) + '" stroke-width="' + pluma(op.w) + '" stroke-linejoin="round"/>';
    return s;
  }
  // rayado de grabado dentro de la forma d: líneas paralelas en la caja [x, y, w, h] con ángulo (grados) y separación
  function rayas(d, caja, op) {
    op = op || {};
    var ang = (op.ang == null ? 40 : op.ang) / R, paso = (op.paso || 6), w = op.w || 1.2;
    var cx = caja[0] + caja[2] / 2, cy = caja[1] + caja[3] / 2, L = Math.hypot(caja[2], caja[3]) / 2 + 4;
    var dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, t = '';
    for (var o = -L; o <= L; o += paso) {
      var px = cx + nx * o, py = cy + ny * o;
      t += 'M' + f(px - dx * L) + ' ' + f(py - dy * L) + 'L' + f(px + dx * L) + ' ' + f(py + dy * L);
    }
    var lin = '<path d="' + t + '" stroke="' + (op.tok || TINTA) + '" stroke-width="' + pluma(w) + '" fill="none"' + (op.op != null ? ' opacity="' + op.op + '"' : '') + '/>';
    return d ? recorte(d, lin) : lin;
  }
  // mancha de luz: la parte iluminada de una forma se aclara con aguada clara
  function luz(d, tok, op) { return '<path d="' + d + '" fill="' + tok + '" opacity="' + (op == null ? .55 : op) + '"/>'; }

  // ---------------------------------------------------------------- los personajes (pies en 0,0; ~540 de alto)
  var EL = {
    quien: 'el', hombro: 48, cadera: 21, cuello: -378, largos: [88, 80],
    piel: G(.2, '#b98563'), pielO: G(.4, '#8e5c40'), pielC: G(.08, '#d4a581'), linea: G(.95, '#22140d'),
    pelo: G(.9, '#1d1511'), peloC: G(.66, '#4a372c'),
    abrigo: G(.6, '#5a4636'), abrigoO: G(.8, '#3a2c22'), abrigoC: G(.45, '#75604c'),
    camisa: G(.05, '#f3eee4'), camisaO: G(.22, '#cfc5b3'), tirantes: G(.82, '#6b2730'),
    pantalon: G(.58, '#3d4659'), pantalonO: G(.76, '#29303f'), zapato: G(.93, '#1d1410'), mono: G(.9, '#1d1410')
  };
  var ELLA = {
    quien: 'ella', hombro: 44, cadera: 18, cuello: -376, largos: [86, 78],
    piel: G(.1, '#efc5a4'), pielO: G(.27, '#d29a7a'), pielC: G(.03, '#f8dcc4'), linea: G(.95, '#2a1610'),
    pelo: G(.92, '#1b1213'), peloC: G(.68, '#46333a'),
    vestido: G(.42, '#33507f'), vestidoO: G(.62, '#22385d'), lunar: G(.04, '#f3ead6'),
    cardigan: G(.12, '#efe0c0'), cardiganO: G(.3, '#cdb88f'), cuellito: G(.02, '#fbf7ee'),
    medias: G(.78, '#29283a'), zapato: G(.92, '#3d1b1d'), lentes: G(.9, '#2b1f1f'), flor: A('#c8323c'), florO: A('#8e1f2a')
  };

  function cabeza(E) {
    var el = E.quien === 'el', s = '';
    var cw = el ? 15 : 12;
    var cuello = poli([[-cw, 12], [-cw - 1, -40], [cw + 1, -40], [cw, 12]]);
    s += tinta(cuello, E.piel, { w: 2.2 });
    s += rayas(cuello, [-cw - 2, -42, 2 * cw + 4, 30], { ang: 20, paso: 4.5, w: 1 });
    if (el) {
      [-1, 1].forEach(function (sx) {
        s += tinta(ovalo(sx * 48, -70, 10, 16), E.piel, { w: 2.2 });
        s += trazo('M' + f(sx * 46) + ' -79 Q' + f(sx * 53) + ' -71 ' + f(sx * 46) + ' -61', E.pielO, 1.8);
      });
    }
    var pts = el ? [[-46, -120], [-49, -84], [-45, -52], [-35, -30], [-18, -15], [0, -11], [18, -15], [35, -30], [45, -52], [49, -84], [46, -120], [30, -142], [0, -149], [-30, -142]]
      : [[-42, -114], [-44, -80], [-40, -52], [-30, -31], [-14, -17], [0, -14], [14, -17], [30, -31], [40, -52], [44, -80], [42, -114], [27, -136], [0, -142], [-27, -136]];
    var cara = suave(pts, true);
    s += tinta(cara, E.piel, { linea: false });
    // la sombra del lado izquierdo de la cara (la luz viene de arriba a la derecha), en rayado fino
    s += recorte(cara, rayas(suave([[-60, -150], [-30, -150], [-38, -100], [-34, -60], [-20, -30], [0, -8], [-60, -8]], true), [-60, -150, 62, 144], { ang: 60, paso: 4.2, w: .9, op: .8 }));
    s += '<path d="' + cara + '" fill="none" stroke="' + E.linea + '" stroke-width="' + pluma(2.6) + '"/>';
    return svg([-62, -162, 124, 180], s);
  }
  function rasgos(E, v) {
    var el = E.quien === 'el', s = '', ex = el ? 18 : 17, ey = el ? -76 : -74, L = E.linea;
    var cy = ey - (el ? 16 : 18), tr = v === 'triste' ? 7 : (v === 'o' ? -4 : 0);
    [-1, 1].forEach(function (sx) {
      // cejas que se adelgazan
      var a = [sx * (ex + 11), cy + 2 + (v === 'triste' ? -2 : 0)], m = [sx * ex, cy - 5 - (v === 'triste' ? 1 : 0)], b = [sx * (ex - 9), cy + tr * .1 - (v === 'triste' ? 5 : 0)];
      s += '<path d="M' + f(a[0]) + ' ' + f(a[1]) + 'Q' + f(m[0]) + ' ' + f(m[1] - 2) + ' ' + f(b[0]) + ' ' + f(b[1]) + 'Q' + f(m[0]) + ' ' + f(m[1] + 3) + ' ' + f(a[0]) + ' ' + f(a[1]) + 'Z" fill="' + E.pelo + '" stroke="' + E.pelo + '" stroke-width="' + pluma(el ? 1.6 : 1) + '" stroke-linejoin="round"/>';
      if (v === 'cerrados' || v === 'risa') s += trazo('M' + f(sx * ex - 8) + ' ' + f(ey + 1) + ' Q' + f(sx * ex) + ' ' + f(ey - 6) + ' ' + f(sx * ex + 8) + ' ' + f(ey + 1), L, 2.6);
      else {
        // ojo: blanco de almendra, iris oscuro con su brillo, párpado de pluma
        s += '<path d="M' + f(sx * ex - 8.5) + ' ' + f(ey) + 'Q' + f(sx * ex) + ' ' + f(ey - 8.5) + ' ' + f(sx * ex + 8.5) + ' ' + f(ey) + 'Q' + f(sx * ex) + ' ' + f(ey + 6.5) + ' ' + f(sx * ex - 8.5) + ' ' + f(ey) + 'Z" fill="' + G(.02, '#fbf6ec') + '"/>';
        s += '<circle cx="' + f(sx * ex + .8) + '" cy="' + f(ey - .4) + '" r="4.6" fill="' + G(.9, el ? '#2a1a12' : '#3a2516') + '"/>';
        s += '<circle cx="' + f(sx * ex + 2.4) + '" cy="' + f(ey - 2.4) + '" r="1.5" fill="' + G(0, '#ffffff') + '"/>';
        s += trazo('M' + f(sx * ex - 9) + ' ' + f(ey + .5) + ' Q' + f(sx * ex) + ' ' + f(ey - 9.5) + ' ' + f(sx * ex + 9) + ' ' + f(ey + .5), L, 2.4);
        if (!el) s += trazo('M' + f(sx * (ex + 7)) + ' ' + f(ey - 4) + ' L' + f(sx * (ex + 11)) + ' ' + f(ey - 7), L, 1.6);
      }
    });
    // nariz con su punta y la fosa
    s += trazo('M-1 ' + f(ey + 4) + ' Q-6 ' + f(ey + 20) + ' -4 ' + f(ey + 25) + ' Q1 ' + f(ey + 29) + ' 6 ' + f(ey + 25), L, el ? 2.2 : 1.9);
    var my = el ? -32 : -33;
    if (v === 'risa') {
      s += '<path d="M-14 ' + f(my - 4) + ' Q0 ' + f(my - 2) + ' 14 ' + f(my - 4) + ' Q12 ' + f(my + 12) + ' 0 ' + f(my + 13) + ' Q-12 ' + f(my + 12) + ' -14 ' + f(my - 4) + 'Z" fill="' + G(.85, '#5a1f22') + '" stroke="' + L + '" stroke-width="' + pluma(2) + '" stroke-linejoin="round"/>';
      s += '<path d="M-12 ' + f(my - 3) + ' Q0 ' + f(my - 1) + ' 12 ' + f(my - 3) + ' L11 ' + f(my + 1) + ' Q0 ' + f(my + 3) + ' -11 ' + f(my + 1) + 'Z" fill="' + G(0, '#ffffff') + '"/>';
    } else if (v === 'o') s += '<ellipse cx="0" cy="' + f(my) + '" rx="5" ry="6.4" fill="' + G(.85, '#5a1f22') + '" stroke="' + L + '" stroke-width="' + pluma(1.8) + '"/>';
    else if (v === 'triste') s += trazo('M-10 ' + f(my + 3) + ' Q0 ' + f(my - 3) + ' 10 ' + f(my + 3), L, 2.6);
    else {
      s += trazo((el ? 'M-12 ' + f(my - 1) + ' Q0 ' + f(my + 6) + ' 12 ' + f(my - 1) : 'M-9 ' + f(my - 1) + ' Q0 ' + f(my + 5) + ' 9 ' + f(my - 1)), L, 2.6);
      if (!el) s += '<path d="M-7 ' + f(my + 1) + 'Q0 ' + f(my + 6.5) + ' 7 ' + f(my + 1) + 'Q0 ' + f(my + 4) + ' -7 ' + f(my + 1) + 'Z" fill="' + A('#b8474f') + '" opacity=".85"/>';
    }
    return svg([-44, -104, 88, 92], s);
  }
  function parpados(E) {
    var el = E.quien === 'el', ex = el ? 18 : 17, ey = el ? -76 : -74, s = '';
    [-1, 1].forEach(function (sx) {
      s += '<ellipse cx="' + f(sx * ex) + '" cy="' + f(ey - 1) + '" rx="10" ry="9" fill="' + E.piel + '"/>';
      s += trazo('M' + f(sx * ex - 8) + ' ' + f(ey + 1) + ' Q' + f(sx * ex) + ' ' + f(ey + 5) + ' ' + f(sx * ex + 8) + ' ' + f(ey + 1), E.linea, 2.4);
    });
    return svg([-44, -104, 88, 92], s);
  }
  // el sonrojo: rayitas pintadas a mano en rosa
  function chapas(E) {
    var s = '', c = A('#d8737a'), x0 = E.quien === 'el' ? 31 : 28;
    [-1, 1].forEach(function (sx) {
      s += '<ellipse cx="' + f(sx * x0) + '" cy="-48" rx="12" ry="7" fill="' + c + '" opacity=".28"/>';
      for (var i = -1; i <= 1; i++) s += trazo('M' + f(sx * x0 + i * 6 - 3) + ' -44 l5 -8', c, 1.8);
    });
    return svg([-50, -66, 100, 36], s);
  }
  function lentes(E) {
    var s = '', ex = 17, ey = -74, c = E.lentes;
    [-1, 1].forEach(function (sx) {
      s += '<circle cx="' + f(sx * ex) + '" cy="' + f(ey) + '" r="14" fill="' + G(0, '#ffffff') + '" fill-opacity=".14" stroke="' + c + '" stroke-width="' + pluma(2.3) + '"/>';
      s += trazo('M' + f(sx * ex - 7) + ' ' + f(ey - 7) + ' Q' + f(sx * ex - 2) + ' ' + f(ey - 11) + ' ' + f(sx * ex + 3) + ' ' + f(ey - 10), G(0, '#ffffff'), 1.7);
      s += trazo('M' + f(sx * (ex + 14)) + ' ' + f(ey - 2) + ' L' + f(sx * 43) + ' ' + f(ey - 5), c, 2.1);
    });
    s += trazo('M-3 ' + f(ey - 2) + ' Q0 ' + f(ey - 6) + ' 3 ' + f(ey - 2), c, 2.1);
    return svg([-48, -96, 96, 44], s);
  }
  function peloAtras(E) {
    if (E.quien === 'el') return svg([-60, -170, 120, 120], tinta(suave([[-46, -96], [-52, -128], [-30, -156], [0, -162], [30, -156], [52, -128], [46, -96]], true), E.pelo, { linea: false }));
    var pts = [[-46, -122], [-54, -80], [-58, -30], [-60, 30], [-58, 80], [-44, 106], [-22, 98], [0, 104], [22, 98], [44, 106], [58, 80], [60, 30], [58, -30], [54, -80], [46, -122], [28, -150], [0, -158], [-28, -150]];
    var s = tinta(suave(pts, true), E.pelo);
    s += trazo('M-40 -20 Q-48 40 -36 92 M38 -10 Q47 40 40 90 M-24 0 Q-30 50 -20 96 M22 4 Q30 50 22 96', E.peloC, 1.6, ' opacity=".9"');
    return svg([-66, -166, 132, 280], s);
  }
  function peloFrente(E) {
    var s = '';
    if (E.quien === 'el') {
      // rizado: una gorra de pelo y rizos encima, cada rizo con su vuelta de pluma
      var cap = [[-50, -88], [-54, -118], [-44, -146], [-20, -162], [10, -165], [36, -155], [52, -134], [54, -104], [49, -88], [43, -104], [32, -117], [12, -121], [-8, -116], [-26, -118], [-40, -106], [-45, -88]];
      s += tinta(suave(cap, true), E.pelo, { w: 2 });
      sembrar(7);
      var rizos = [[-50, -104], [-48, -124], [-38, -144], [-22, -158], [-2, -164], [18, -162], [36, -152], [48, -134], [52, -112], [-30, -120], [-12, -122], [8, -124], [26, -120], [40, -110]];
      rizos.forEach(function (p) { s += '<circle cx="' + f(p[0] + rnd(-2, 2)) + '" cy="' + f(p[1] + rnd(-2, 2)) + '" r="' + f(rnd(8.5, 12)) + '" fill="' + E.pelo + '" stroke="' + E.linea + '" stroke-width="' + pluma(1.4) + '"/>'; });
      rizos.forEach(function (p) { s += trazo('M' + f(p[0] - 5) + ' ' + f(p[1] + 1) + ' q3 -8 9 -2', E.peloC, 1.7); });
      s += tinta(rect(-50, -98, 6, 24), E.pelo, { linea: false }) + tinta(rect(44, -98, 6, 24), E.pelo, { linea: false });
      return svg([-66, -180, 132, 112], s);
    }
    // fleco de cortina, raya en medio, dos mechones por delante de los hombros y una flor roja
    var copa = [[-46, -116], [-40, -144], [-18, -158], [0, -160], [18, -158], [40, -144], [46, -116], [30, -132], [0, -140], [-30, -132]];
    s += tinta(suave(copa, true), E.pelo, { w: 2 });
    var izq = [[0, -146], [-16, -146], [-34, -132], [-46, -106], [-50, -74], [-48, -44], [-43, -26], [-40, -56], [-36, -88], [-24, -116], [-6, -128]];
    s += tinta(suave(izq, true), E.pelo, { w: 2 }) + tinta(suave(espejo(izq), true), E.pelo, { w: 2 });
    var mech = [[-46, -60], [-54, -10], [-56, 40], [-52, 92], [-44, 110], [-38, 70], [-38, 10], [-40, -40]];
    s += tinta(suave(mech, true), E.pelo, { w: 2 }) + tinta(suave(espejo(mech), true), E.pelo, { w: 2 });
    s += trazo('M-20 -136 Q-36 -110 -42 -66 M22 -136 Q36 -110 42 -66 M-8 -140 Q-20 -120 -28 -96 M8 -140 Q20 -120 28 -96', E.peloC, 1.4);
    s += flor(40, -132, 13, E);
    return svg([-64, -168, 128, 286], s);
  }
  function flor(x, y, r, E) {
    var s = '';
    for (var i = 0; i < 5; i++) {
      var a = i * 72 / R - Math.PI / 2, px = x + Math.cos(a) * r * .55, py = y + Math.sin(a) * r * .55;
      s += '<circle cx="' + f(px) + '" cy="' + f(py) + '" r="' + f(r * .52) + '" fill="' + (E ? E.flor : A('#c8323c')) + '" stroke="' + TINTA + '" stroke-width="' + pluma(1.2) + '"/>';
    }
    s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r * .3) + '" fill="' + G(.9, '#5a1a1a') + '"/>';
    return s;
  }

  function torso(E, ropa) {
    var s = '';
    if (E.quien === 'el') {
      if (ropa === 'abrigo') {
        // el abrigo largo y pesado: solapas, botones, bolsas, y le llega a las rodillas
        var ab = [[-28, -386], [-54, -376], [-70, -352], [-72, -300], [-70, -240], [-74, -170], [-78, -104], [-40, -98], [0, -100], [40, -98], [78, -104], [74, -170], [70, -240], [72, -300], [70, -352], [54, -376], [28, -386]];
        var d = suave(ab, true);
        s += tinta(d, E.abrigo, { w: 2.8 });
        s += rayas(d, [-80, -390, 44, 300], { ang: 70, paso: 5.5, w: 1.1, op: .8 });
        // camisa y moño en la V del cuello
        s += tinta(poli([[-20, -384], [0, -340], [20, -384]]), E.camisa, { w: 2 });
        s += tinta(poli([[-12, -372], [0, -366], [12, -372], [12, -358], [0, -364], [-12, -358]]), E.mono, { w: 1.6 });
        // solapas
        s += tinta(poli([[-28, -386], [-6, -330], [-18, -326], [-40, -362]]), E.abrigoO, { w: 2.2 });
        s += tinta(poli([[28, -386], [6, -330], [18, -326], [40, -362]]), E.abrigoO, { w: 2.2 });
        s += trazo('M0 -330 V-104', E.linea, 2.2);
        [-300, -250, -200].forEach(function (y) { s += tinta(ovalo(10, y, 5, 5), E.abrigoO, { w: 1.4 }); });
        s += trazo('M-56 -214 h34 M22 -214 h34', E.linea, 2.4);
        s += trazo('M-44 -230 Q-40 -260 -46 -290', E.abrigoC, 1.6);
        return svg([-86, -398, 172, 310], s);
      }
      // camisa blanca con tirantes y el pantalón
      s += tinta(poli([[-54, -204], [54, -204], [56, -168], [-56, -168]]), E.pantalon, { w: 2.4 });
      var c = [[-24, -383], [-46, -372], [-58, -350], [-56, -300], [-52, -246], [-50, -196], [50, -196], [52, -246], [56, -300], [58, -350], [46, -372], [24, -383]];
      var dc = suave(c, true);
      s += tinta(dc, E.camisa, { w: 2.6 });
      s += rayas(dc, [-60, -390, 40, 200], { ang: 70, paso: 5.5, w: 1, op: .6 });
      s += trazo('M-30 -300 Q-20 -290 -34 -270 M28 -330 Q36 -310 26 -290', E.camisaO, 1.6);
      s += trazo('M0 -370 V-200', E.camisaO, 1.6);
      [-340, -300, -260, -222].forEach(function (y) { s += '<circle cx="0" cy="' + y + '" r="2.4" fill="' + E.linea + '"/>'; });
      s += tinta(poli([[-32, -381], [-24, -381], [-30, -200], [-38, -200]]), E.tirantes, { w: 1.6 });
      s += tinta(poli([[32, -381], [24, -381], [30, -200], [38, -200]]), E.tirantes, { w: 1.6 });
      s += tinta(poli([[-12, -380], [0, -374], [12, -380], [12, -366], [0, -372], [-12, -366]]), E.mono, { w: 1.6 });
      s += trazo('M-20 -382 L-6 -372 M20 -382 L6 -372', E.linea, 2);
      return svg([-72, -394, 144, 236], s);
    }
    // ella: vestido de lunares con falda acampanada, cuellito blanco y el cárdigan abierto
    var falda = [[-42, -250], [42, -250], [76, -128], [40, -120], [0, -124], [-40, -120], [-76, -128]];
    var df = suave(falda, true);
    s += tinta(df, E.vestido, { w: 2.6 });
    var lun = '';
    sembrar(21);
    for (var y = -244; y < -126; y += 16) for (var x = -76; x < 76; x += 17) lun += '<circle cx="' + f(x + ((y / 16) % 2 ? 8 : 0) + rnd(-1.5, 1.5)) + '" cy="' + f(y + rnd(-1.5, 1.5)) + '" r="2.8" fill="' + E.lunar + '"/>';
    s += recorte(df, lun);
    s += rayas(df, [-80, -250, 50, 130], { ang: 70, paso: 5, w: 1, op: .75 });
    s += trazo('M-30 -236 Q-40 -180 -54 -128 M0 -236 V-126 M30 -236 Q40 -180 54 -128', E.vestidoO, 1.6);
    var cuerpo = [[-22, -380], [-42, -372], [-56, -352], [-54, -300], [-46, -252], [46, -252], [54, -300], [56, -352], [42, -372], [22, -380]];
    var dcu = suave(cuerpo, true);
    s += tinta(dcu, E.vestido, { w: 2.6 });
    s += recorte(dcu, lun.replace(/cy="-/g, 'cy="-1'));
    var card = [[-24, -380], [-44, -372], [-58, -352], [-58, -300], [-56, -230], [-50, -204], [-26, -204], [-22, -240], [-18, -300], [-14, -356]];
    s += tinta(suave(card, true), E.cardigan, { w: 2.4 }) + tinta(suave(espejo(card), true), E.cardigan, { w: 2.4 });
    s += rayas(suave(card, true), [-60, -380, 30, 180], { ang: 70, paso: 5, w: .9, op: .7 });
    [-1, 1].forEach(function (sx) { [-330, -296, -262].forEach(function (y) { s += '<circle cx="' + f(sx * 20) + '" cy="' + y + '" r="2.8" fill="' + E.cardiganO + '" stroke="' + E.linea + '" stroke-width="' + pluma(1) + '"/>'; }); });
    s += tinta(suave([[0, -372], [-8, -360], [-24, -358], [-30, -370], [-20, -380]], true), E.cuellito, { w: 1.8 }) + tinta(suave([[0, -372], [8, -360], [24, -358], [30, -370], [20, -380]], true), E.cuellito, { w: 1.8 });
    return svg([-84, -392, 168, 276], s);
  }
  function brazo(E, ropa) {
    var L = E.largos[0], s = '';
    var w = E.quien === 'el' ? 18 : 14, c, o;
    if (E.quien === 'el') { c = ropa === 'abrigo' ? E.abrigo : E.camisa; o = ropa === 'abrigo' ? E.abrigoO : E.camisaO; if (ropa === 'abrigo') w = 20; }
    else { c = E.cardigan; o = E.cardiganO; }
    var d = suave([[-w, -6], [-w * .4, -14], [w * .4, -14], [w, -6], [w - 2, L + 6], [-w + 2, L + 6]], true);
    s += tinta(d, c, { w: 2.4 });
    s += rayas(d, [-w - 2, -16, w * .75, L + 24], { ang: 75, paso: 5.5, w: 1, op: .6 });
    s += trazo('M' + f(w * .3) + ' 10 Q' + f(w * .5) + ' ' + f(L * .5) + ' ' + f(w * .2) + ' ' + f(L), o, 1.5);
    return svg([-w - 8, -22, 2 * w + 16, L + 36], s);
  }
  function antebrazo(E, ropa) {
    var L = E.largos[1], s = '';
    var w = E.quien === 'el' ? 16 : 13, c, o;
    if (E.quien === 'el') { c = ropa === 'abrigo' ? E.abrigo : E.camisa; o = ropa === 'abrigo' ? E.abrigoO : E.camisaO; if (ropa === 'abrigo') w = 18; }
    else { c = E.cardigan; o = E.cardiganO; }
    var d = suave([[-w, -6], [w, -6], [w - 1, L - 2], [-w + 1, L - 2]], true);
    s += tinta(d, c, { w: 2.4 });
    s += rayas(d, [-w - 2, -8, w * .75, L + 8], { ang: 75, paso: 5.5, w: 1, op: .6 });
    if (E.quien === 'el' && ropa !== 'abrigo') s += tinta(poli([[-w + 1, L - 16], [w - 1, L - 16], [w - 1, L - 2], [-w + 1, L - 2]]), o, { w: 1.8 });
    else s += trazo('M' + f(-w + 1) + ' ' + f(L - 12) + ' H' + f(w - 1), E.linea, 1.8);
    return svg([-w - 8, -14, 2 * w + 16, L + 24], s);
  }
  // la mano: palma, cuatro dedos que se juntan con sus rayitas y el pulgar hacia afuera
  function mano(E, sx) {
    var k = E.quien === 'el' ? 1.08 : 1, s = '';
    function K(p) { return [p[0] * k, p[1] * k]; }
    var palma = [[-10, -2], [10, -2], [12, 12], [12, 26], [8, 36], [0, 39], [-7, 37], [-11, 28], [-12, 12]].map(K);
    s += tinta(suave(palma, true), E.piel, { w: 2 });
    var pul = [[sx * 8, 4], [sx * 16, 10], [sx * 20, 20], [sx * 17, 25], [sx * 11, 20], [sx * 8, 14]].map(K);
    s += tinta(suave(pul, true), E.piel, { w: 1.8 });
    s += trazo('M' + f(-5 * k) + ' ' + f(22 * k) + ' V' + f(36 * k) + ' M' + f(0) + ' ' + f(24 * k) + ' V' + f(38 * k) + ' M' + f(5 * k) + ' ' + f(23 * k) + ' V' + f(35 * k), E.linea, 1.3);
    return svg([-26, -8, 52, 54], s);
  }
  function muslo(E) {
    var el = E.quien === 'el', w0 = el ? 19 : 14, w1 = el ? 15 : 11;
    var d = poli([[-w0, -4], [w0, -4], [w1, 106], [-w1, 106]]);
    return svg([-w0 - 6, -10, 2 * w0 + 12, 124], tinta(d, el ? E.pantalon : E.medias, { w: 2.2 }) + rayas(d, [-w0, -4, w0, 110], { ang: 80, paso: 5, w: 1, op: .7 }));
  }
  function espinilla(E) {
    var el = E.quien === 'el', w0 = el ? 15 : 11, w1 = el ? 13 : 8, d = poli([[-w0, -3], [w0, -3], [w1, 94], [-w1, 94]]);
    var s = tinta(d, el ? E.pantalon : E.medias, { w: 2.2 }) + rayas(d, [-w0, -3, w0, 98], { ang: 80, paso: 5, w: 1, op: .7 });
    if (el) s += trazo('M' + f(-w1) + ' 84 H' + f(w1), E.linea, 1.6);
    return svg([-w0 - 6, -8, 2 * w0 + 12, 110], s);
  }
  function pie(E, sx) {
    var s = '';
    if (E.quien === 'el') {
      var p = [[-13, -6], [12, -6], [16, 4], [34, 9], [38, 17], [-15, 17]].map(function (q) { return [q[0] * sx, q[1]]; });
      s += tinta(suave(p, true), E.zapato, { w: 2 });
      s += trazo('M' + f(-2 * sx) + ' -2 L' + f(12 * sx) + ' 4', G(.4, '#8a7a6a'), 1.4);
      s += trazo('M' + f(20 * sx) + ' 8 q' + f(6 * sx) + ' -2 ' + f(10 * sx) + ' 2', G(.3, '#9a8c7c'), 1.2);
    } else {
      var b = [[-11, -8], [10, -8], [11, 2], [28, 8], [31, 17], [-12, 17]].map(function (q) { return [q[0] * sx, q[1]]; });
      s += tinta(suave(b, true), E.zapato, { w: 2 });
      s += trazo('M' + f(-10 * sx) + ' 0 Q' + f(4 * sx) + ' -4 ' + f(14 * sx) + ' 4', G(.2, '#c9a9a0'), 1.6);
    }
    return svg([-46, -20, 92, 44], s);
  }
  // sentado de frente: las rodillas vienen hacia uno y las espinillas cuelgan
  function piernasSentado(E) {
    var el = E.quien === 'el', s = '', a0 = el ? 4 : 3, a1 = el ? 42 : 34, tela = el ? E.pantalon : E.medias;
    [-1, 1].forEach(function (sx) {
      var cx = sx * (a0 + a1) / 2, w = (a1 - a0) / 2;
      s += tinta(suave([[cx - w, -170], [cx + w, -170], [cx + w - 2, -78], [cx - w + 2, -78]], true), tela, { w: 2.2 });
      s += tinta(ovalo(cx, -196, w + 3, 30), tela, { w: 2.2 });
      if (!el) s += tinta(ovalo(cx, -206, w + 4, 22), E.vestido, { w: 2 });
      s += '<g transform="translate(' + f(cx) + ' -76)">' + pie(E, sx).svg + '</g>';
    });
    if (!el) s += tinta(suave([[-58, -236], [58, -236], [60, -200], [0, -194], [-60, -200]], true), E.vestido, { w: 2.2 });
    return svg([-84, -244, 168, 190], s);
  }

  window.NadaTinta = {
    G: G, A: A, PALETAS: PALETAS, revelar: revelar, tono: tono, sembrar: sembrar, rnd: rnd, f: f, poli: poli, linea: linea, suave: suave,
    rect: rect, ovalo: ovalo, espejo: espejo, svg: svg, recorte: recorte, corazonD: corazonD, escalar: escalar, pluma: pluma,
    trazo: trazo, tinta: tinta, rayas: rayas, luz: luz, flor: flor, TINTA: TINTA,
    EL: EL, ELLA: ELLA, cabeza: cabeza, rasgos: rasgos, parpados: parpados, chapas: chapas, lentes: lentes,
    peloAtras: peloAtras, peloFrente: peloFrente, torso: torso, brazo: brazo, antebrazo: antebrazo, mano: mano,
    muslo: muslo, espinilla: espinilla, pie: pie, piernasSentado: piernasSentado
  };
})();
