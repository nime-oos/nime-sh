// Video vertical (9:16) de "Last Christmas" (Wham!) para iniciar el 1 de diciembre: 40 s del doble coro contados
// como un LIBRO POP-UP DE NAVIDAD hecho de papel. Cada frase es una página que se voltea; los recortes se levantan
// del papel (con su sombra), hay una rueda que gira, una pestaña que se jala y la letra va impresa en la hoja de abajo.
//  · Primer coro, el cuento triste: un muñeco de nieve le da su corazón a la muñeca de nieve; al día siguiente ella
//    se lo regala a un reno (que se lo pone de nariz); la luna llora y él abre un paraguas; recorta un corazón nuevo
//    "para alguien especial" y el reno se lo lleva en trineo cruzando la luna.
//  · En el redoble las hojas se hojean (una por golpe).
//  · Segundo coro, el cuento feliz: él y ella en una cabaña (él le da el corazón), en el porche al amanecer (ella le
//    regala el suyo), en un teleférico (dibujan un corazón en el vidrio empañado) y en la plaza, donde el corazón
//    queda de estrella en el árbol, con fuegos artificiales de papel y "¡Feliz diciembre!".
// Todo se pinta en un canvas de 1080x1920 y cada cuadro depende solo del tiempo de la canción (el azar es una fórmula
// y nada guarda estado entre cuadros), así que se puede adelantar, repetir y sacar cuadro por cuadro.
// Ritmo medido del audio: 106.9 negras por minuto, el compás 0 empieza en 0.396 s; el coro empieza en el compás 8.
(function () {
  var lienzo = document.getElementById('lienzo');
  var audio = document.getElementById('musica');
  if (!lienzo || !audio || !window.LETRA_NAVIDAD_LRC) return;
  var real = lienzo.getContext('2d'), ctx = real;
  var W = 1080, H = 1920, PI2 = Math.PI * 2;
  var F0 = 0.396, NEGRA = 0.56127;
  // tiempo (en segundos de la canción) del tiempo "tiempo" (1 a 4.75) del compás "compas"
  function C(compas, tiempo) { return F0 + (compas * 4 + (tiempo === undefined ? 1 : tiempo) - 1) * NEGRA; }
  var T_INI = C(7), T_FIN = T_INI + 40;
  var SERIF = '"Playfair Display", Georgia, serif', REDONDA = 'Fredoka, "Arial Rounded MT Bold", sans-serif', MANO = 'Caveat, cursive';

  var COL = {
    pagina: '#f3e9d4', tinta: '#3b2416', kraft: '#c9a27a',
    rojo: '#c8202f', rojoOsc: '#8f1522', verde: '#2f6e48', verdeOsc: '#1f4b33', verdeClaro: '#4f8f5f',
    oro: '#d9a441', oroClaro: '#f0cd7a', noche: '#1f2c50', nieve: '#fbfaf4',
    hielo: '#bcd7ea', azul: '#3f74b0', cafe: '#7d4e2b', cafeOsc: '#4e301b', carbon: '#2b2727', zanahoria: '#ee7b2b',
    rosa: '#f09bb0', piel: '#f0c6a6', pielSombra: '#dba786', pelo: '#1f1517', peloEl: '#5a3a24'
  };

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
  function nNegra(t) { return (t - F0) / NEGRA; }
  function golpe(t) { var n = nNegra(t); return Math.exp(-(n - Math.floor(n)) * 5); }
  function impulso(t, t0, k) { return t < t0 ? 0 : Math.exp(-(t - t0) * k); }
  // el papel se levanta con un pequeño rebote (como un pop-up de verdad)
  function sube(t, t0, d) { var u = prog(t, t0, d || .5); return u <= 0 ? 0 : u >= 1 ? 1 : eBack(u); }
  function lienzoNuevo(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function conCtx(otro, fn) { var antes = ctx; ctx = otro; try { fn(); } finally { ctx = antes; } }
  function parpadeo(t, s) { return ((t * .8 + s * 1.7) % 3.4) < .12; }

  // ---------------------------------------------------------------- cámara lenta (tiempo "visual" para nieve y gotas)
  var LENTOS = [
    { a: 30.32, b: 30.95, v: .2, ri: .25, ro: .45 },   // las gotas rebotan en el paraguas ("lágrimas")
    { a: 48.36, b: 49.05, v: .2, ri: .25, ro: .35 }    // la nieve flota cuando dibujan el corazón ("lágrimas")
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

  // ---------------------------------------------------------------- la letra (en español, con tiempo por palabra)
  function parsear(lrc) {
    var L = [];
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
      L.push({ t: t, filas: filas, vacia: !txt });
    });
    L.forEach(function (l, i) {
      l.fin = L[i + 1] ? L[i + 1].t : l.t + 5;
      l.palabras = [].concat.apply([], l.filas);
    });
    return L.filter(function (l) { return !l.vacia; });
  }
  var L = parsear(window.LETRA_NAVIDAD_LRC);
  function tw(i, txt) { return L[i].palabras.filter(function (w) { return w.limpia === txt; })[0].t; }
  var T = {
    navidad1: tw(0, 'navidad'), te1: tw(0, 'te'), di1: tw(0, 'di'), corazon1: tw(0, 'corazón'),
    siguiente1: tw(1, 'siguiente'), lo1: tw(1, 'lo'), regalaste1: tw(1, 'regalaste'),
    anio1: tw(2, 'año'), para1: tw(2, 'para'), salvarme1: tw(2, 'salvarme'), lagrimas1: tw(2, 'lágrimas'),
    dare1: tw(3, 'daré'), a1: tw(3, 'a'), alguien1: tw(3, 'alguien'), especial1: tw(3, 'especial'),
    te2: tw(4, 'te'), di2: tw(4, 'di'), mi2: tw(4, 'mi'), corazon2: tw(4, 'corazón'),
    siguiente2: tw(5, 'siguiente'), lo2: tw(5, 'lo'), regalaste2: tw(5, 'regalaste'),
    anio2: tw(6, 'año'), para2: tw(6, 'para'), lagrimas2: tw(6, 'lágrimas'),
    alguien2: tw(7, 'alguien'), especial2: tw(7, 'especial')
  };
  // el redoble que entra a cada coro: cinco golpes (en el compás 7 y en el 15)
  var GOLPES1 = [1.5, 2.25, 3, 3.75, 4.5].map(function (b) { return C(7, b); });
  var GOLPES2 = [1.5, 2.25, 3, 3.75, 4.5].map(function (b) { return C(15, b); });

  // ---------------------------------------------------------------- papel: textura, recortes y sombras
  var TEX_PAPEL, MESA, VINETA, GRANO = [], COPOS = [], SILUETA;
  function prepararTexturas() {
    TEX_PAPEL = lienzoNuevo(256, 256);
    var g = TEX_PAPEL.getContext('2d'), im = g.createImageData(256, 256), p, v, i;
    for (p = 0; p < im.data.length; p += 4) { v = 228 + azar(p * .31 + 5) * 27; im.data[p] = im.data[p + 1] = im.data[p + 2] = v; im.data[p + 3] = 255; }
    g.putImageData(im, 0, 0);
    // fibras del papel
    for (i = 0; i < 260; i++) {
      var x = azar(i * 3.1) * 256, y = azar(i * 4.7) * 256, a = azar(i * 5.9) * PI2, l = 6 + azar(i * 6.3) * 22;
      g.strokeStyle = azar(i * 7.7) > .5 ? 'rgba(255,255,255,.6)' : 'rgba(120,100,80,.2)'; g.lineWidth = .8 + azar(i) * .8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    // la mesa de madera donde está el libro
    MESA = lienzoNuevo(W, H);
    g = MESA.getContext('2d');
    g.fillStyle = '#5a3720'; g.fillRect(0, 0, W, H);
    for (i = 0; i < 70; i++) {
      var yy = azar(i * 2.3) * H;
      g.strokeStyle = azar(i * 4.4) > .5 ? 'rgba(30,15,6,.35)' : 'rgba(140,90,50,.25)'; g.lineWidth = 2 + azar(i * 3.3) * 10;
      g.beginPath();
      for (var xx = -20; xx <= W + 20; xx += 30) g.lineTo(xx, yy + Math.sin(xx * .004 + i) * 18 + Math.sin(xx * .02 + i * 3) * 3);
      g.stroke();
    }
    var rg = g.createRadialGradient(380, 300, 100, 540, 900, 1400);
    rg.addColorStop(0, 'rgba(255,200,140,.35)'); rg.addColorStop(1, 'rgba(0,0,0,.45)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    VINETA = lienzoNuevo(W, H);
    g = VINETA.getContext('2d'); rg = g.createRadialGradient(540, 900, 560, 540, 960, 1300);
    rg.addColorStop(0, 'rgba(20,8,0,0)'); rg.addColorStop(1, 'rgba(20,8,0,.45)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    for (var k = 0; k < 4; k++) {
      var c = lienzoNuevo(270, 480), gc = c.getContext('2d'), d = gc.createImageData(270, 480);
      for (p = 0; p < d.data.length; p += 4) { v = azar(p * .37 + k * 1013.7) * 255; d.data[p] = d.data[p + 1] = d.data[p + 2] = v; d.data[p + 3] = 255; }
      gc.putImageData(d, 0, 0); GRANO.push(c);
    }
    // copos de nieve de papel recortado (cuatro diseños)
    for (k = 0; k < 4; k++) {
      c = lienzoNuevo(140, 140); gc = c.getContext('2d');
      gc.translate(70, 70); gc.strokeStyle = COL.nieve; gc.lineCap = 'round';
      gc.shadowColor = 'rgba(40,40,70,.35)'; gc.shadowBlur = 5; gc.shadowOffsetX = 2; gc.shadowOffsetY = 3;
      for (var b = 0; b < 6; b++) {
        gc.save(); gc.rotate(b * Math.PI / 3);
        gc.lineWidth = 9; gc.beginPath(); gc.moveTo(0, 0); gc.lineTo(0, -54); gc.stroke();
        gc.lineWidth = 6;
        [[.38, 16 + k * 3], [.66, 12 + k * 2], [.86, 7]].forEach(function (r) {
          gc.beginPath(); gc.moveTo(0, -54 * r[0]); gc.lineTo(r[1], -54 * r[0] - r[1]); gc.moveTo(0, -54 * r[0]); gc.lineTo(-r[1], -54 * r[0] - r[1]); gc.stroke();
        });
        gc.restore();
      }
      gc.fillStyle = COL.nieve; gc.beginPath(); gc.arc(0, 0, 12 + k * 2, 0, PI2); gc.fill();
      COPOS.push(c);
    }
    // silueta del reno con el trineo (para cuando cruza la luna)
    SILUETA = lienzoNuevo(600, 340);
    g = SILUETA.getContext('2d');
    conCtx(g, function () {
      ctx.translate(230, 310); ctx.scale(.55, .55);
      reno({ t: 0, nariz: 0, silueta: true });
      ctx.translate(170, -40); trineo(true);
    });
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#26315a'; g.fillRect(0, 0, 600, 340);
  }
  // rellena el camino con color de papel, con sombra hacia abajo a la derecha (la lámpara está arriba a la izquierda)
  // y, si se pide, un borde. La textura de fibras se le pone a todo el cuadro al final.
  function papel(camino, color, op) {
    op = op || {};
    ctx.save();
    camino();
    if (op.sombra !== false) {
      ctx.shadowColor = 'rgba(45,25,10,' + (op.sa === undefined ? .3 : op.sa) + ')';
      ctx.shadowBlur = op.sb === undefined ? 10 : op.sb; ctx.shadowOffsetX = op.sx === undefined ? 5 : op.sx; ctx.shadowOffsetY = op.sy === undefined ? 8 : op.sy;
    }
    ctx.fillStyle = color; ctx.fill();
    ctx.restore();
    if (op.borde) { ctx.save(); camino(); ctx.strokeStyle = op.borde; ctx.lineWidth = op.bw || 3; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore(); }
  }
  // círculo o elipse "cortado a tijera" (la orilla no es perfecta)
  function cCirculo(x, y, rx, ry, s) {
    ctx.beginPath();
    for (var i = 0; i < 44; i++) { var a = i / 44 * PI2, j = 1 + (azar((s || 0) + i) - .5) * .028; ctx.lineTo(x + Math.cos(a) * rx * j, y + Math.sin(a) * ry * j); }
    ctx.closePath();
  }
  function cPoligono(pts, s) {
    ctx.beginPath();
    pts.forEach(function (p, i) { var j = s === undefined ? 0 : (azar(s + i) - .5) * 4; ctx.lineTo(p[0] + j, p[1] - j); });
    ctx.closePath();
  }
  function cRect(x, y, w, h, r) {
    r = Math.min(r || 0, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  var CORAZON = [];
  for (var uc = 0; uc < PI2; uc += PI2 / 64) CORAZON.push([16 * Math.pow(Math.sin(uc), 3) / 32, -(13 * Math.cos(uc) - 5 * Math.cos(2 * uc) - 2 * Math.cos(3 * uc) - Math.cos(4 * uc)) / 32]);
  function cCorazon(x, y, s, sx) {
    ctx.beginPath();
    CORAZON.forEach(function (p, i) { var px = x + p[0] * s * (sx === undefined ? 1 : sx), py = y + p[1] * s; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
    ctx.closePath();
  }
  function cEstrella(x, y, r, rot) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) { var a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath();
  }
  // corazón de papel doblado por la mitad: k = 0 cerrado (de canto), 1 abierto
  function corazonPapel(x, y, s, k, color) {
    if (s <= 0) return;
    var kk = Math.max(.04, k);
    papel(function () { cCorazon(x, y, s, kk); }, color || COL.rojo, { borde: 'rgba(255,240,230,.75)', bw: 4 });
    ctx.save(); ctx.globalAlpha *= .16 + .25 * (1 - k); ctx.fillStyle = '#3a0008';
    ctx.beginPath(); CORAZON.forEach(function (p) { if (p[0] > 0) return; ctx.lineTo(x + p[0] * s * kk, y + p[1] * s); }); ctx.lineTo(x, y + s * .55); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(80,0,10,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - s * .33); ctx.lineTo(x, y + s * .5); ctx.stroke(); ctx.restore();
  }
  function corazoncitos(t, t0, n, x, y, s0, color, semilla) {
    var a0 = t - t0;
    if (a0 < 0 || a0 > 3) return;
    for (var i = 0; i < n; i++) {
      var a = a0 - azar(semilla + i) * .6;
      if (a < 0 || a > 2.2) continue;
      var px = x + (azar(semilla + i * 3) - .5) * 360 + Math.sin(a * 3 + i) * 20, py = y - a * (180 + azar(semilla + i * 5) * 140);
      ctx.save(); ctx.globalAlpha *= Math.min(1, a * 4) * (1 - prog(a, 1.5, .7));
      corazonPapel(px, py, s0 * (.6 + azar(semilla + i * 7) * .6), 1, color || COL.rojo);
      ctx.restore();
    }
  }
  // pieza que se levanta del libro: base en (x, y), escala s y altura k (0 = acostada, 1 = de pie)
  function pieza(x, y, s, k, fn, sombraAncho) {
    if (k <= .002) return;
    if (sombraAncho !== 0) {
      ctx.save(); ctx.globalAlpha *= .2 * Math.min(1, k); ctx.fillStyle = '#3a2412';
      ctx.beginPath(); ctx.ellipse(x + 10 * s, y + 3, (sombraAncho || 130) * s, 14 * s, 0, 0, PI2); ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s * Math.min(1.08, k));
    fn();
    ctx.restore();
  }

  // ---------------------------------------------------------------- el libro
  // la hoja de atrás (de pie) va de y=170 al doblez (y=1180); la de abajo (acostada) del doblez a y=1800
  var LB = { x0: 40, x1: 1040, top: 170, fold: 1180, bot: 1800 };
  function hojaDeAbajo() {
    ctx.save();
    // el canto de las hojas (grosor del libro) y la pasta roja
    ctx.fillStyle = '#cbbd9f'; ctx.fillRect(0, LB.bot, W, 34);
    ctx.strokeStyle = 'rgba(120,100,70,.35)'; ctx.lineWidth = 1.5;
    for (var i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(0, LB.bot + i * 4); ctx.lineTo(W, LB.bot + i * 4); ctx.stroke(); }
    ctx.fillStyle = '#7a1420'; ctx.fillRect(0, LB.bot + 34, W, 14);
    ctx.restore();
    papel(function () { ctx.beginPath(); ctx.moveTo(LB.x0, LB.fold); ctx.lineTo(LB.x1, LB.fold); ctx.lineTo(W, LB.bot); ctx.lineTo(0, LB.bot); ctx.closePath(); }, COL.pagina, { sa: .45, sb: 30, sy: 16 });
    // marco impreso y ramitas de acebo en las esquinas
    ctx.save(); ctx.strokeStyle = 'rgba(143,21,34,.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(95, 1235); ctx.lineTo(985, 1235); ctx.lineTo(1020, 1740); ctx.lineTo(60, 1740); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = 'rgba(47,110,72,.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(108, 1247); ctx.lineTo(972, 1247); ctx.lineTo(1004, 1728); ctx.lineTo(76, 1728); ctx.closePath(); ctx.stroke();
    ctx.restore();
    [[118, 1262, 1], [962, 1262, -1], [86, 1712, 1], [994, 1712, -1]].forEach(function (a, i) { acebo(a[0], a[1], a[2], i); });
    // sombra del lomo
    var g = ctx.createLinearGradient(0, LB.fold, 0, LB.fold + 90);
    g.addColorStop(0, 'rgba(60,35,15,.35)'); g.addColorStop(1, 'rgba(60,35,15,0)');
    ctx.fillStyle = g; ctx.fillRect(0, LB.fold, W, 90);
  }
  function acebo(x, y, lado, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(lado * .8, .8);
    [[-.5, 1], [.6, -1]].forEach(function (h, i) {
      ctx.save(); ctx.rotate(h[0]); ctx.fillStyle = i ? '#2f6e48' : '#3d7f55';
      ctx.beginPath(); ctx.moveTo(0, 0);
      for (var k = 0; k <= 4; k++) ctx.lineTo(10 + k * 12, (k % 2 ? -14 : -6) * h[1]);
      ctx.lineTo(62, 0);
      for (k = 4; k >= 0; k--) ctx.lineTo(10 + k * 12, (k % 2 ? 14 : 6) * h[1] * .6);
      ctx.closePath(); ctx.fill(); ctx.restore();
    });
    ctx.fillStyle = '#c8202f'; [[-2, -8], [8, -2], [0, 6]].forEach(function (b) { ctx.beginPath(); ctx.arc(b[0], b[1], 7, 0, PI2); ctx.fill(); });
    ctx.restore();
  }
  function numeroPagina(n) {
    if (!n) return;
    ctx.save(); ctx.font = 'italic 400 30px ' + SERIF; ctx.fillStyle = 'rgba(59,36,22,.6)'; ctx.textAlign = 'center';
    ctx.fillText('— ' + n + ' —', 540, 1710); ctx.restore();
  }
  function enHojaDeAtras(fn) {
    ctx.save(); ctx.beginPath(); ctx.rect(LB.x0, LB.top, LB.x1 - LB.x0, LB.fold - LB.top); ctx.clip(); fn(); ctx.restore();
  }
  function cantoDeArriba() {
    ctx.save(); ctx.fillStyle = '#d8cbb0'; ctx.fillRect(LB.x0 - 6, LB.top - 12, LB.x1 - LB.x0 + 12, 12);
    ctx.strokeStyle = 'rgba(120,100,70,.35)'; ctx.lineWidth = 1.2;
    for (var i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(LB.x0 - 6, LB.top - 12 + i * 3); ctx.lineTo(LB.x1 + 6, LB.top - 12 + i * 3); ctx.stroke(); }
    ctx.restore();
  }
  function fondoLiso(color) { papel(function () { ctx.beginPath(); ctx.rect(LB.x0, LB.top, LB.x1 - LB.x0, LB.fold - LB.top); }, color, { sombra: false }); }

  // ---------------------------------------------------------------- escenografía de papel
  function cielo(color, semilla, nEstrellas, t) {
    fondoLiso(color);
    for (var i = 0; i < nEstrellas; i++) {
      var x = LB.x0 + 30 + azar(semilla + i) * 940, y = LB.top + 30 + azar(semilla + i * 3) * 560, r = 7 + azar(semilla + i * 5) * 12;
      var b = .78 + .22 * Math.sin(t * 2.5 + i * 1.7);
      papel(function () { cEstrella(x, y, r * b, azar(semilla + i * 7)); }, COL.oroClaro, { sb: 3, sx: 2, sy: 3 });
    }
  }
  function cordillera(yBase, picos, color, nieve, semilla, alto) {
    var pts = [[LB.x0 - 20, LB.fold + 10], [LB.x0 - 20, yBase]], n = picos * 2, i;
    for (i = 0; i <= n; i++) {
      var x = LB.x0 - 20 + i * (1040 / n), h = i % 2 === 1 ? alto * (.6 + .4 * azar(semilla + i)) : alto * (.1 + .15 * azar(semilla + i));
      pts.push([x, yBase - h]);
    }
    pts.push([LB.x1 + 20, yBase], [LB.x1 + 20, LB.fold + 10]);
    papel(function () { cPoligono(pts, semilla); }, color, { sa: .22, sb: 14, sy: -2, sx: 0 });
    if (!nieve) return;
    for (i = 1; i <= n; i += 2) {
      var p = pts[i + 2], a = pts[i + 1], b = pts[i + 3], k = .3;
      papel(function () {
        ctx.beginPath(); ctx.moveTo(p[0], p[1]);
        ctx.lineTo(mezcla(p[0], b[0], k), mezcla(p[1], b[1], k));
        ctx.lineTo(mezcla(p[0], b[0], k * .6), mezcla(p[1], b[1], k * .6) + 16);
        ctx.lineTo(p[0], p[1] + (mezcla(p[1], b[1], k) - p[1]) * .6);
        ctx.lineTo(mezcla(p[0], a[0], k * .6), mezcla(p[1], a[1], k * .6) + 18);
        ctx.lineTo(mezcla(p[0], a[0], k), mezcla(p[1], a[1], k));
        ctx.closePath();
      }, nieve, { sombra: false });
    }
  }
  function lomas(yBase, color, semilla, amp) {
    papel(function () {
      ctx.beginPath(); ctx.moveTo(LB.x0 - 20, LB.fold + 10);
      for (var x = LB.x0 - 20; x <= LB.x1 + 20; x += 20) ctx.lineTo(x, yBase - amp * (.5 + .5 * Math.sin(x * .006 + semilla)) - amp * .3 * Math.sin(x * .017 + semilla * 2));
      ctx.lineTo(LB.x1 + 20, LB.fold + 10); ctx.closePath();
    }, color, { sa: .2, sb: 16, sx: 0, sy: -4 });
  }
  function nube(x, y, s, color) {
    papel(function () { ctx.beginPath(); [[0, 0, 70], [70, -25, 85], [150, 0, 65], [75, 25, 70]].forEach(function (b) { ctx.moveTo(x + b[0] * s + b[2] * s, y + b[1] * s); ctx.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, PI2); }); }, color, { sb: 10, sx: 0, sy: 8 });
  }
  function luna(x, y, r, cara) {
    papel(function () { cCirculo(x, y, r, r, 70); }, '#f6edcf', { sa: .25, sb: 20 });
    [[-.35, -.2, .18], [.3, .25, .13], [.1, -.45, .1], [-.2, .4, .09]].forEach(function (c) {
      ctx.save(); ctx.fillStyle = 'rgba(200,185,140,.35)'; cCirculo(x + c[0] * r, y + c[1] * r, c[2] * r, c[2] * r, 9); ctx.fill(); ctx.restore();
    });
    if (!cara) return;
    ctx.save(); ctx.strokeStyle = '#7a6a48'; ctx.lineWidth = r * .05; ctx.lineCap = 'round';
    [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.arc(x + s * r * .33, y - r * .08, r * .14, Math.PI * .15, Math.PI * .85); ctx.stroke(); });
    ctx.beginPath(); ctx.arc(x, y + r * .42, r * .2, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.restore();
  }
  function pino(x, y, h, color, s) {
    var w = h * .55;
    ctx.save(); ctx.translate(x, y);
    papel(function () { ctx.beginPath(); ctx.rect(-h * .05, -h * .14, h * .1, h * .14); }, COL.cafeOsc, { sb: 4 });
    for (var i = 0; i < 3; i++) {
      var yb = -h * (.12 + i * .27), ww = w * (1 - i * .26), hh = h * .42;
      papel(function () { cPoligono([[-ww / 2, yb], [ww / 2, yb], [0, yb - hh]], s + i * 9); }, i % 2 ? (color || COL.verde) : COL.verdeOsc, { sa: .28 });
      papel(function () {
        ctx.beginPath(); ctx.moveTo(-ww * .22, yb - hh * .56);
        for (var k = 0; k <= 6; k++) ctx.lineTo(mezcla(-ww * .22, ww * .22, k / 6), yb - hh * .56 + (k % 2 ? 10 : 0));
        ctx.lineTo(0, yb - hh); ctx.closePath();
      }, COL.nieve, { sombra: false });
    }
    ctx.restore();
  }
  function copos(t, n, alfa, semilla, lento) {
    if (alfa <= 0) return;
    var tt = lento ? tau(t) : t;
    ctx.save(); ctx.globalAlpha = alfa;
    for (var i = 0; i < n; i++) {
      var z = azar(semilla + i), r = 16 + z * 34, v = 60 + z * 120;
      var y = (azar(semilla + i * 3) * (H + 200) + v * tt) % (H + 200) - 100;
      var x = (azar(semilla + i * 5) * (W + 100) + Math.sin(tt * (.5 + z * .4) + i) * (20 + z * 30)) % (W + 100) - 50;
      ctx.save(); ctx.translate(x, y); ctx.rotate(tt * (.4 + z) * (i % 2 ? 1 : -1)); ctx.scale(Math.cos(tt * (1 + z) + i), 1);
      ctx.drawImage(COPOS[i % 4], -r, -r, r * 2, r * 2);
      ctx.restore();
    }
    ctx.restore();
  }
  // estallido de tiritas de papel (para los "¡pum!")
  function estallidoPapel(t, t0, x, y, n, radio, colores, semilla) {
    var a = t - t0;
    if (a < 0 || a > 1.1) return;
    var e = eOut(prog(a, 0, .45)), vida = 1 - prog(a, .55, .55);
    for (var i = 0; i < n; i++) {
      var ang = i / n * PI2 + azar(semilla + i) * .3, d = radio * (.5 + .5 * azar(semilla + i * 2)) * e;
      ctx.save(); ctx.globalAlpha *= vida; ctx.translate(x + Math.cos(ang) * d, y + Math.sin(ang) * d); ctx.rotate(ang + Math.PI / 2);
      papel(function () { cPoligono([[-5, -18], [5, -18], [0, 18]]); }, colores[i % colores.length], { sb: 3, sx: 2, sy: 3 });
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- personajes de papel
  // ojos, boca y mejillas de los muñecos de nieve (cara: feliz, triste, sorpresa, enamorado)
  function caraNieve(o, r) {
    var t = o.t, exp = o.cara || 'feliz', chica = o.chica;
    ctx.save(); ctx.fillStyle = COL.carbon; ctx.strokeStyle = COL.carbon; ctx.lineCap = 'round';
    [-1, 1].forEach(function (s) {
      var ex = s * r * .32, ey = -r * .14;
      if (exp === 'enamorado' || parpadeo(t, chica ? 2 : 1)) {
        ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(ex, ey + (exp === 'enamorado' ? 4 : 0), r * .11, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      } else {
        var er = exp === 'sorpresa' ? r * .13 : r * .1;
        cCirculo(ex, ey, er, er * 1.1, 30 + s); ctx.fill();
        ctx.save(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - er * .3, ey - er * .35, er * .3, 0, PI2); ctx.fill(); ctx.restore();
      }
      if (chica && exp !== 'enamorado') {
        ctx.lineWidth = 3;
        for (var k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(ex + s * (r * .06 + k * 5), ey - r * .11); ctx.lineTo(ex + s * (r * .1 + k * 9), ey - r * .2 - k * 2); ctx.stroke(); }
      }
      if (exp === 'triste') { ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ex - s * r * .14, ey - r * .37); ctx.lineTo(ex + s * r * .13, ey - r * .25); ctx.stroke(); }
    });
    // boca de carboncitos
    if (exp === 'sorpresa') { ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, r * .45, r * .1, r * .14, 0, 0, PI2); ctx.stroke(); }
    else for (var i = -2; i <= 2; i++) {
      var a = i * .28, triste = exp === 'triste';
      cCirculo(Math.sin(a) * r * .42, r * (triste ? .62 : .26) + (triste ? -1 : 1) * Math.cos(a) * r * .2, 5.5, 5.5, 40 + i); ctx.fill();
    }
    if (o.rubor) { ctx.globalAlpha = o.rubor * .55; ctx.fillStyle = '#ff7f9e'; [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.ellipse(s * r * .55, r * .2, r * .16, r * .1, 0, 0, PI2); ctx.fill(); }); }
    ctx.restore();
    // nariz de zanahoria (apunta hacia donde mira)
    var dir = o.mira === undefined ? 1 : o.mira;
    papel(function () { cPoligono([[0, -r * .04], [0, r * .14], [dir * r * (chica ? .5 : .72), r * .06]]); }, COL.zanahoria, { sb: 4, sx: 2, sy: 3 });
  }
  // muñeco de nieve (o muñeca, con chica: true). Base en (0,0). aI/aD: ángulo de cada brazo (0 = abajo, PI/2 =
  // horizontal hacia afuera, más = hacia arriba). Devuelve dónde quedan las manos (para que sostengan cosas).
  function munecoNieve(o) {
    var chica = o.chica, der = o.derrite || 0, t = o.t;
    var r1 = chica ? 128 : 150, r2 = chica ? 96 : 112, r3 = chica ? 74 : 82, sq = 1 - .3 * der;
    var y1 = -r1 * sq, y2 = 2 * y1 - r2 * .78, y3 = y2 - r2 * .78 - r3 * .82;
    if (der > 0) papel(function () { cCirculo(0, -4, r1 * (1.15 + .6 * der), 14 + 16 * der, 3); }, COL.hielo, { sombra: false });
    var manos = {};
    [[-1, o.aI === undefined ? .6 : o.aI], [1, o.aD === undefined ? .6 : o.aD]].forEach(function (b) {
      var sx = b[0] * r2 * .78, sy = y2 - r2 * .15, len = chica ? 120 : 145;
      var ang = b[0] < 0 ? Math.PI / 2 + b[1] : Math.PI / 2 - b[1];
      var hx = sx + Math.cos(ang) * len, hy = sy + Math.sin(ang) * len;
      ctx.save(); ctx.strokeStyle = COL.cafeOsc; ctx.lineCap = 'round'; ctx.lineWidth = 9;
      ctx.shadowColor = 'rgba(45,25,10,.3)'; ctx.shadowBlur = 6; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 5;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.lineWidth = 6;
      var mx = mezcla(sx, hx, .7), my = mezcla(sy, hy, .7), g = b[0] < 0 ? .7 : -.7;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(ang + g) * 34, my + Math.sin(ang + g) * 34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(ang - g * .8) * 26, hy + Math.sin(ang - g * .8) * 26); ctx.stroke();
      ctx.restore();
      manos[b[0] < 0 ? 'i' : 'd'] = [hx, hy];
    });
    papel(function () { cCirculo(0, y1, r1 * (1 + .22 * der), r1 * sq, 11 + (chica ? 50 : 0)); }, COL.nieve, { sa: .22 });
    papel(function () { cCirculo(0, y2, r2, r2 * .95, 12 + (chica ? 50 : 0)); }, COL.nieve, { sa: .22 });
    ctx.save(); ctx.fillStyle = 'rgba(160,180,210,.25)'; cCirculo(r1 * .25, y1 + r1 * .2, r1 * .7, r1 * .55 * sq, 5); ctx.fill(); ctx.restore();
    if (!chica) { ctx.save(); ctx.fillStyle = COL.carbon; [-.42, 0, .42].forEach(function (k, i) { cCirculo(0, y2 + k * r2 * .72, 9, 9, 20 + i); ctx.fill(); }); ctx.restore(); }
    if (o.pecho > 0) corazonPapel(-r2 * .38, y2 - r2 * .18, 44 * o.pecho, 1, COL.rojo);
    // bufanda con su punta que se mece
    var bc = o.bufanda || (chica ? COL.rosa : COL.rojo), yb = y2 - r2 * .86;
    papel(function () {
      var sw = Math.sin(t * 2.2) * 8;
      ctx.beginPath(); ctx.moveTo(r2 * .55, yb - 6); ctx.lineTo(r2 * .62 + sw, yb + 120); ctx.lineTo(r2 * .3 + sw, yb + 124); ctx.lineTo(r2 * .3, yb); ctx.closePath();
    }, bc, { sb: 6 });
    papel(function () { cRect(-r2 * .78, yb - 22, r2 * 1.56, 44, 20); }, bc, { sb: 6 });
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 5;
    for (var f = -2; f <= 2; f++) { ctx.beginPath(); ctx.moveTo(f * 28 - 8, yb - 18); ctx.lineTo(f * 28 + 8, yb + 18); ctx.stroke(); }
    ctx.restore();
    // cabeza
    ctx.save(); ctx.translate(0, y3); ctx.rotate(o.ladeo || 0);
    papel(function () { cCirculo(0, 0, r3, r3 * .97, 13 + (chica ? 50 : 0)); }, COL.nieve, { sa: .22 });
    caraNieve(o, r3);
    if (chica) {
      // orejeras y moño
      ctx.save(); ctx.strokeStyle = '#b8476a'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, -r3 * .05, r3 * 1.0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.restore();
      [-1, 1].forEach(function (s) { papel(function () { cCirculo(s * r3 * .95, -r3 * .05, 30, 34, 60 + s); }, COL.rosa, { sb: 6 }); });
      papel(function () { cPoligono([[r3 * .2, -r3 * .9], [r3 * .75, -r3 * 1.15], [r3 * .7, -r3 * .62]]); }, COL.rojo, { sb: 5 });
      papel(function () { cPoligono([[r3 * .2, -r3 * .9], [-r3 * .3, -r3 * 1.15], [-r3 * .2, -r3 * .62]]); }, COL.rojo, { sb: 5 });
      papel(function () { cCirculo(r3 * .2, -r3 * .88, 14, 14, 61); }, COL.rojoOsc, { sb: 3 });
    } else {
      // sombrero de copa (brinca con la sorpresa)
      var sal = o.sombrero || 0;
      ctx.save(); ctx.translate(0, -r3 * .7 - sal * 70); ctx.rotate(-.12 - sal * .3);
      papel(function () { cRect(-r3 * .95, -10, r3 * 1.9, 20, 8); }, COL.carbon, { sb: 6 });
      papel(function () { cRect(-r3 * .6, -r3 * 1.05, r3 * 1.2, r3 * 1.0, 6); }, COL.carbon, { sb: 6 });
      papel(function () { ctx.beginPath(); ctx.rect(-r3 * .6, -r3 * .32, r3 * 1.2, 20); }, COL.rojo, { sombra: false });
      ctx.restore();
    }
    ctx.restore();
    return manos;
  }
  // reno de papel de lado (mira a la izquierda). nariz: 0 = negra, 1 = el corazón rojo
  function reno(o) {
    var t = o.t, cafe = '#9a6438', cafeO = '#6e4426', sombra = !o.silueta;
    var pata = function (x, fase) {
      var dx = Math.sin(t * 7 + fase) * (o.camina || 0) * 14;
      papel(function () { cRect(x - 13 + dx * .3, -150, 26, 150, 10); }, cafeO, { sb: 5, sombra: sombra });
      papel(function () { cRect(x - 15 + dx * .3, -24, 30, 24, 6); }, '#3a2414', { sb: 3, sombra: sombra });
    };
    pata(70, 0); pata(-60, 2);
    papel(function () { cCirculo(130, -232, 22, 26, 80); }, '#f4ecdc', { sb: 4, sombra: sombra });
    papel(function () { cCirculo(0, -205, 150, 78, 81); }, cafe, { sa: .25, sombra: sombra });
    papel(function () { cCirculo(-10, -178, 100, 38, 82); }, '#c89766', { sombra: false });
    pata(105, 3); pata(-95, 1);
    // cuello y cabeza
    papel(function () { cPoligono([[-120, -250], [-70, -230], [-150, -360], [-195, -350]]); }, cafe, { sb: 6, sombra: sombra });
    ctx.save(); ctx.translate(-185, -375); ctx.rotate(o.cabeza || 0);
    // cornamenta
    ctx.save(); ctx.strokeStyle = COL.kraft; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (sombra) { ctx.shadowColor = 'rgba(45,25,10,.3)'; ctx.shadowBlur = 5; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 4; }
    [[18, 0], [-8, .25]].forEach(function (c) {
      ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(c[0], -30); ctx.quadraticCurveTo(c[0] + 30, -100, c[0] + 75, -130 + c[1] * 40); ctx.stroke();
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(c[0] + 22, -78); ctx.lineTo(c[0] - 6, -112); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(c[0] + 45, -112); ctx.lineTo(c[0] + 32, -150); ctx.stroke();
    });
    ctx.restore();
    papel(function () { cPoligono([[22, -22], [64, -50], [40, -6]], 83); }, cafeO, { sb: 4, sombra: sombra });
    papel(function () { ctx.save(); ctx.rotate(-.25); cCirculo(0, 0, 62, 42, 84); ctx.restore(); }, cafe, { sa: .25, sombra: sombra });
    papel(function () { cCirculo(-52, 18, 36, 26, 85); }, '#c89766', { sb: 4, sombra: sombra });
    if (sombra) {
      ctx.save(); ctx.fillStyle = COL.carbon; ctx.strokeStyle = COL.carbon;
      if (parpadeo(t, 4)) { ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-14, -12, 8, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(-14, -12, 8, 0, PI2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-17, -15, 3, 0, PI2); ctx.fill(); }
      ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-50, 30, 14, Math.PI * .1, Math.PI * .8); ctx.stroke();
      ctx.restore();
    }
    // la nariz: de bolita negra al corazón
    var n = o.nariz || 0;
    if (n < 1) papel(function () { cCirculo(-86, 10, 13 * (1 - n), 12 * (1 - n), 86); }, COL.carbon, { sb: 3, sombra: sombra });
    if (n > 0) corazonPapel(-92, 10, 52 * eBack(lim(n, 0, 1)), 1, COL.rojo);
    ctx.restore();
  }
  function trineo(silueta) {
    papel(function () {
      ctx.beginPath(); ctx.moveTo(-10, -40); ctx.lineTo(170, -40); ctx.quadraticCurveTo(200, -40, 200, -90); ctx.lineTo(200, -150);
      ctx.quadraticCurveTo(140, -130, 120, -90); ctx.lineTo(20, -90); ctx.closePath();
    }, COL.rojo, { sombra: !silueta, sb: 6 });
    ctx.save(); ctx.strokeStyle = COL.oro; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-30, -6); ctx.lineTo(190, -6); ctx.quadraticCurveTo(225, -6, 225, -36); ctx.stroke();
    ctx.lineWidth = 6; [30, 140].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, -40); ctx.lineTo(x, -6); ctx.stroke(); });
    ctx.restore();
  }
  // caja de regalo (base al centro abajo). tapa: 0 cerrada, 1 abierta (a un lado)
  function caja(x, y, w, h, color, cinta, tapa) {
    papel(function () { ctx.beginPath(); ctx.rect(x - w / 2, y - h, w, h); }, color, { sb: 10 });
    papel(function () { ctx.beginPath(); ctx.rect(x - w * .08, y - h, w * .16, h); }, cinta, { sombra: false });
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x + w * .3, y - h, w * .2, h); ctx.restore();
    var tp = tapa || 0, b = w * .22;
    ctx.save(); ctx.translate(x - w * .6 * tp, y - h - 4 - tp * h * .5); ctx.rotate(-tp * .6);
    papel(function () { ctx.beginPath(); ctx.rect(-w / 2 - 6, -h * .26, w + 12, h * .26); }, color, { sb: 8 });
    papel(function () { ctx.beginPath(); ctx.rect(-w * .08, -h * .26, w * .16, h * .26); }, cinta, { sombra: false });
    [-1, 1].forEach(function (s) { papel(function () { ctx.save(); ctx.translate(s * b * .62, -h * .26 - b * .32); ctx.rotate(s * .5); cCirculo(0, 0, b * .62, b * .36, 90 + s); ctx.restore(); }, cinta, { sb: 5 }); });
    papel(function () { cCirculo(0, -h * .26 - b * .22, b * .26, b * .22, 92); }, cinta, { sb: 4 });
    ctx.restore();
  }
  // él y ella (muñecos de papel de frente). aI/aD: ángulo de cada brazo (0 = abajo, + hacia afuera, - hacia adentro).
  // Devuelve las manos.
  function persona(o) {
    var ella = o.ella, t = o.t, manos = {};
    var hombroY = ella ? -430 : -452, hombroX = ella ? 64 : 76, largo = ella ? 160 : 172, cabY = ella ? -495 : -520, cr = ella ? 58 : 62;
    var sueter = ella ? COL.rojo : COL.verde, manga = ella ? '#b51c2a' : '#286140';
    // pelo de atrás (ella: largo, casi negro)
    if (ella) papel(function () { ctx.beginPath(); ctx.moveTo(-cr * 1.1, cabY); ctx.quadraticCurveTo(-cr * 1.35, cabY + 120, -cr * 1.05, cabY + 175); ctx.lineTo(cr * 1.05, cabY + 175); ctx.quadraticCurveTo(cr * 1.35, cabY + 120, cr * 1.1, cabY); ctx.arc(0, cabY, cr * 1.1, 0, Math.PI, true); ctx.closePath(); }, COL.pelo, { sb: 8 });
    // piernas y botas
    if (ella) {
      [-1, 1].forEach(function (s) { papel(function () { cRect(s * 22 - 16, -175, 32, 120, 8); }, '#2b2433', { sb: 5 }); });
      [-1, 1].forEach(function (s) { papel(function () { cRect(s * 22 - 21, -82, 42, 82, 10); }, '#4a2c20', { sb: 5 }); });
      papel(function () { cPoligono([[-62, -262], [62, -262], [86, -160], [-86, -160]]); }, '#2c2f4d', { sb: 6 });
    } else {
      [-1, 1].forEach(function (s) { papel(function () { cRect(s * 27 - 24, -240, 48, 214, 10); }, '#3d5d8f', { sb: 6 }); });
      [-1, 1].forEach(function (s) { papel(function () { cRect(s * 27 - 27, -40, 56, 40, 10); }, COL.cafeOsc, { sb: 5 }); });
    }
    // brazos (detrás del suéter)
    [[-1, o.aI || 0], [1, o.aD || 0]].forEach(function (b) {
      var lado = b[0], a = b[1], sx = lado * hombroX, sy = hombroY + 14;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(-lado * a);
      papel(function () { cRect(-19, -10, 38, largo, 18); }, manga, { sb: 6 });
      papel(function () { cCirculo(0, largo + 4, 17, 18, 100 + lado); }, COL.piel, { sb: 4 });
      ctx.restore();
      manos[lado < 0 ? 'i' : 'd'] = [sx + lado * Math.sin(a) * (largo + 4), sy + Math.cos(a) * (largo + 4)];
    });
    // suéter con su franja navideña
    papel(function () { ctx.beginPath(); ctx.moveTo(-hombroX - 6, hombroY); ctx.quadraticCurveTo(0, hombroY - 26, hombroX + 6, hombroY); ctx.lineTo(hombroX - 6, ella ? -250 : -232); ctx.lineTo(-hombroX + 6, ella ? -250 : -232); ctx.closePath(); }, sueter, { sb: 8 });
    var fy = ella ? -352 : -365;
    papel(function () { ctx.beginPath(); ctx.rect(-hombroX + 2, fy - 16, hombroX * 2 - 4, 32); }, '#f6eedd', { sombra: false });
    ctx.save(); ctx.fillStyle = ella ? COL.rojo : COL.verde;
    for (var k = -3; k <= 3; k++) {
      if (ella) { cEstrella(k * 20, fy, 9, 0); ctx.fill(); }
      else { ctx.beginPath(); ctx.moveTo(k * 20 - 9, fy + 9); ctx.lineTo(k * 20, fy - 9); ctx.lineTo(k * 20 + 9, fy + 9); ctx.closePath(); ctx.fill(); }
    }
    ctx.restore();
    // cuello y cabeza
    papel(function () { cRect(-15, hombroY - 40, 30, 42, 6); }, COL.pielSombra, { sombra: false });
    ctx.save(); ctx.translate(0, cabY); ctx.rotate(o.ladeo || 0);
    if (!ella) [-1, 1].forEach(function (s) { papel(function () { cCirculo(s * cr * .98, 6, 13, 16, 110 + s); }, COL.piel, { sb: 3 }); });
    papel(function () { cCirculo(0, 0, cr, cr * 1.04, ella ? 120 : 121); }, COL.piel, { sb: 6 });
    // cara
    ctx.save(); ctx.fillStyle = COL.tinta; ctx.strokeStyle = COL.tinta; ctx.lineCap = 'round';
    var feliz = o.cara === 'enamorado';
    [-1, 1].forEach(function (s) {
      var ex = s * cr * .36, ey = 2;
      if (feliz || parpadeo(t, ella ? 5 : 6)) { ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ex, ey + 3, 7, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      else { ctx.beginPath(); ctx.ellipse(ex, ey, 5.5, 7, 0, 0, PI2); ctx.fill(); }
      ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(ex - 9, ey - 17 - (ella ? 2 : 0)); ctx.lineTo(ex + 9, ey - 19 - (ella ? 2 : 0)); ctx.stroke();
    });
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 18, 12, Math.PI * .15, Math.PI * .85); ctx.stroke();
    ctx.globalAlpha = .45 + .4 * (o.rubor || 0); ctx.fillStyle = '#ff8a8a';
    [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.ellipse(s * cr * .58, 18, 11, 7, 0, 0, PI2); ctx.fill(); });
    ctx.restore();
    if (ella) {
      // lentes redondos de alambre
      ctx.save(); ctx.strokeStyle = '#3a2a22'; ctx.lineWidth = 3.2;
      [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.arc(s * cr * .36, 2, 16, 0, PI2); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(-cr * .36 + 16, 0); ctx.quadraticCurveTo(0, -5, cr * .36 - 16, 0); ctx.stroke();
      ctx.restore();
      // fleco de cortina (abierto al centro)
      [-1, 1].forEach(function (s) {
        papel(function () { ctx.beginPath(); ctx.moveTo(0, -cr * 1.05); ctx.quadraticCurveTo(s * cr * .25, -cr * .45, s * cr * .62, -cr * .28); ctx.quadraticCurveTo(s * cr * 1.05, -cr * .1, s * cr * 1.12, cr * .5); ctx.quadraticCurveTo(s * cr * 1.25, -cr * .9, 0, -cr * 1.12); ctx.closePath(); }, COL.pelo, { sb: 5 });
      });
    } else {
      // pelo castaño de lado
      papel(function () { ctx.beginPath(); ctx.moveTo(-cr * 1.02, cr * .05); ctx.quadraticCurveTo(-cr * 1.15, -cr * 1.2, cr * .2, -cr * 1.15); ctx.quadraticCurveTo(cr * 1.2, -cr * 1.05, cr * 1.02, cr * .02); ctx.quadraticCurveTo(cr * .8, -cr * .55, cr * .1, -cr * .6); ctx.quadraticCurveTo(-cr * .6, -cr * .45, -cr * .85, -cr * .1); ctx.closePath(); }, COL.peloEl, { sb: 5 });
    }
    ctx.restore();
    return manos;
  }
  function paraguas(cx, cy, R, k) {
    if (k <= 0) return;
    var kk = mezcla(.12, 1, Math.min(1.05, k));
    ctx.save(); ctx.strokeStyle = COL.cafeOsc; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy - R * .62); ctx.lineTo(cx, cy + R * .95); ctx.arc(cx - 20, cy + R * .95, 20, 0, Math.PI); ctx.stroke(); ctx.restore();
    papel(function () {
      ctx.beginPath(); ctx.moveTo(cx - R * kk, cy);
      ctx.quadraticCurveTo(cx - R * kk, cy - R * .78, cx, cy - R * .8);
      ctx.quadraticCurveTo(cx + R * kk, cy - R * .78, cx + R * kk, cy);
      for (var i = 4; i >= 0; i--) { var x0 = cx - R * kk + (i + 1) * R * kk * .4, x1 = cx - R * kk + i * R * kk * .4; ctx.quadraticCurveTo((x0 + x1) / 2, cy - R * .14, x1, cy); }
      ctx.closePath();
    }, COL.rojo, { sb: 12, borde: 'rgba(255,235,225,.6)', bw: 3 });
    ctx.save(); ctx.fillStyle = 'rgba(255,248,240,.9)';
    [[-.55, -.3], [-.15, -.55], [.3, -.4], [.6, -.18], [-.25, -.18], [.1, -.15]].forEach(function (p) { ctx.beginPath(); ctx.arc(cx + p[0] * R * kk, cy + p[1] * R, 11 * kk + 2, 0, PI2); ctx.fill(); });
    ctx.restore();
  }
  function tijeras(x, y, ang, ab) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    [-1, 1].forEach(function (s) {
      ctx.save(); ctx.rotate(s * ab);
      papel(function () { cPoligono([[0, -6], [95, 0], [0, 6]]); }, '#c9ced6', { sb: 5 });
      papel(function () { ctx.beginPath(); ctx.ellipse(-34, s * 10, 22, 13, 0, 0, PI2); ctx.ellipse(-34, s * 10, 11, 5, 0, 0, PI2, true); }, COL.rojo, { sb: 5 });
      ctx.restore();
    });
    ctx.fillStyle = '#7d828c'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, PI2); ctx.fill();
    ctx.restore();
  }
  function letrero(x, y, txt, ancho, flip) {
    papel(function () { cRect(x - 9, y - 260, 18, 260, 4); }, COL.cafe, { sb: 6 });
    ctx.save(); ctx.translate(x, y - 250); ctx.scale(1, Math.max(.02, Math.abs(Math.cos(flip || 0))));
    papel(function () { cRect(-ancho / 2, -70, ancho, 110, 10); }, '#e9d5ad', { sb: 8, borde: COL.cafe, bw: 5 });
    ctx.font = '700 64px ' + REDONDA; ctx.fillStyle = COL.rojoOsc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, 0, -14);
    ctx.restore();
  }
  // letra de papel recortado: con orilla de otro color y sombra
  function letraPapel(c, x, y, px, color, bordeCol, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.font = '700 ' + px + 'px ' + REDONDA; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round'; ctx.strokeStyle = bordeCol; ctx.lineWidth = px * .1;
    ctx.shadowColor = 'rgba(45,20,5,.4)'; ctx.shadowBlur = 10; ctx.shadowOffsetX = 6; ctx.shadowOffsetY = 9;
    ctx.strokeText(c, 0, 0);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = color; ctx.fillText(c, 0, 0);
    ctx.restore();
  }

  // ---------------------------------------------------------------- las páginas
  // 0 · portada: el título se levanta con el redoble (una letra por golpe; "CHRISTMAS" en el quinto)
  function pagTitulo(t, k) {
    enHojaDeAtras(function () {
      fondoLiso('#a5182b');
      for (var i = 0; i < 46; i++) {
        var x = LB.x0 + 20 + azar(i * 3.3) * 960, y = LB.top + 20 + azar(i * 4.4) * 960;
        papel(function () { cEstrella(x, y, 8 + azar(i * 5.5) * 10, azar(i)); }, COL.oroClaro, { sb: 2, sx: 1, sy: 2 });
      }
      var b = 1 + .08 * golpe(t);
      papel(function () { cEstrella(540, 340, 82 * b, 0); }, COL.oro, { sb: 14, borde: '#fff1c8', bw: 4 });
    });
    pieza(150, LB.fold + 18, 1, k * sube(t, GOLPES1[0] - .05, .4), function () { pino(0, 0, 440, COL.verde, 3); });
    pieza(940, LB.fold + 22, 1, k * sube(t, GOLPES1[1] - .05, .4), function () { pino(0, 0, 380, COL.verdeClaro, 4); });
    ctx.save(); ctx.font = '700 250px ' + REDONDA;
    var letras = 'LAST'.split(''), anchos = letras.map(function (c) { return ctx.measureText(c).width; }), total = anchos.reduce(function (a, b) { return a + b; }, 0) + 30;
    var x = 540 - total / 2;
    letras.forEach(function (c, i) {
      var kk = k * sube(t, GOLPES1[i] - .03, .38), xc = x + anchos[i] / 2;
      pieza(xc, 770, 1, kk, function () { letraPapel(c, 0, 0, 250, i % 2 ? COL.nieve : COL.oroClaro, COL.rojoOsc, (i - 1.5) * .05); }, 0);
      x += anchos[i] + 10;
    });
    ctx.font = '700 132px ' + REDONDA;
    var p2 = 'CHRISTMAS'.split(''), a2 = p2.map(function (c) { return ctx.measureText(c).width; }), t2 = a2.reduce(function (a, b) { return a + b; }, 0);
    x = 540 - t2 / 2;
    p2.forEach(function (c, i) {
      var kk = k * sube(t, GOLPES1[4] - .06 + i * .018, .3), xc = x + a2[i] / 2;
      pieza(xc, 950, 1, kk, function () { letraPapel(c, 0, 0, 132, COL.verde, COL.nieve, Math.sin(i * 1.7) * .06); }, 0);
      x += a2[i];
    });
    ctx.restore();
  }
  function pisoTitulo() {
    ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = COL.tinta;
    ctx.font = 'italic 400 52px ' + SERIF; ctx.fillText('un cuento de papel', 540, 1345);
    ctx.fillText('para empezar diciembre', 540, 1415);
    ctx.font = '700 30px ' + REDONDA; ctx.fillStyle = COL.rojoOsc; ctx.letterSpacing = '8px';
    ctx.fillText('1 · 12 · 2026', 544, 1515);
    ctx.restore();
  }

  // 1 · "La Navidad pasada te di mi corazón": el muñeco le da su corazón a la muñeca de nieve
  function pag1(t, k) {
    enHojaDeAtras(function () {
      cielo(COL.noche, 11, 26, t);
      luna(820, 380, 92, false);
      cordillera(900, 4, '#93a8c8', COL.nieve, 16, 300);
      lomas(1080, '#e7ecf3', 20, 70);
    });
    var t0 = PAGINAS[1].t, manos;
    pieza(130, LB.fold + 24, 1, k * sube(t, t0 + .1, .45), function () { pino(0, 0, 440, COL.verde, 21); });
    pieza(965, LB.fold + 20, 1, k * sube(t, t0 + .18, .45), function () { pino(0, 0, 380, COL.verdeClaro, 22); });
    pieza(238, LB.fold + 52, 1, k * sube(t, t0 + .26, .45), function () { pino(0, 0, 240, COL.verde, 23); });
    // el muñeco: el corazón sale de su pecho en "te" y lo ofrece en "di"
    var ofrece = eInOut(prog(t, T.te1 - .05, T.di1 - T.te1 + .25));
    pieza(335, LB.fold + 74, .92, k * sube(t, t0 + .2, .5), function () {
      manos = munecoNieve({ t: t, aI: .55, aD: mezcla(.5, 1.75, ofrece), pecho: 1 - prog(t, T.te1 - .05, .2), cara: t > T.corazon1 ? 'enamorado' : 'feliz', ladeo: .06, mira: 1, rubor: prog(t, T.corazon1, .4) });
    });
    pieza(745, LB.fold + 80, .84, k * sube(t, t0 + .3, .5), function () {
      munecoNieve({ t: t, chica: true, aI: mezcla(.5, 1.4, prog(t, T.corazon1, .5)), aD: .5, cara: t > T.corazon1 + .15 ? 'enamorado' : 'feliz', ladeo: -.08, mira: -1, rubor: .4 + .6 * prog(t, T.navidad1, .6) });
    });
    // el corazón: de la mano del muñeco a en medio de los dos, y se abre grande en "corazón"
    if (t >= T.te1 - .05 && manos) {
      var hx = 335 + manos.d[0] * .92, hy = LB.fold + 74 + manos.d[1] * .92;
      var va = eInOut(prog(t, T.corazon1 - .1, .45)), x = mezcla(hx + 10, 540, va), y = mezcla(hy - 30, 760, va);
      var s = mezcla(46, 150, eBack(prog(t, T.corazon1 - .05, .5))) * (1 + .06 * golpe(t) * va);
      corazonPapel(x, y, s, mezcla(.25, 1, prog(t, T.corazon1 - .05, .35)), COL.rojo);
      corazoncitos(t, T.corazon1 + .1, 9, 540, 700, 34, COL.rojo, 300);
    }
    copos(t, 22, .9, 500, true);
  }

  // 2 · "pero al día siguiente lo regalaste": la rueda gira de noche a día y ella le regala el corazón al reno
  function rueda(t) {
    var giro = Math.PI * eInOut(prog(t, T.siguiente1 - .12, .75));
    enHojaDeAtras(function () {
      ctx.save(); ctx.translate(540, LB.fold + 260); ctx.rotate(giro);
      papel(function () { ctx.beginPath(); ctx.arc(0, 0, 1450, Math.PI, PI2); ctx.closePath(); }, COL.noche, { sombra: false });
      papel(function () { ctx.beginPath(); ctx.arc(0, 0, 1450, 0, Math.PI); ctx.closePath(); }, '#8fc5e6', { sombra: false });
      for (var i = 0; i < 26; i++) {
        var a = Math.PI + .15 + azar(i * 3.1) * (Math.PI - .3), r = 500 + azar(i * 4.3) * 600;
        papel(function () { cEstrella(Math.cos(a) * r, Math.sin(a) * r, 8 + azar(i * 5.7) * 10, azar(i)); }, COL.oroClaro, { sb: 3, sx: 2, sy: 3 });
      }
      ctx.save(); ctx.translate(320, -760); luna(0, 0, 86, false); ctx.restore();
      // el sol (al otro lado de la rueda: queda donde estaba la luna cuando gira media vuelta)
      ctx.save(); ctx.translate(-320, 760);
      for (i = 0; i < 12; i++) { var aa = i / 12 * PI2; papel(function () { cPoligono([[Math.cos(aa - .12) * 100, Math.sin(aa - .12) * 100], [Math.cos(aa) * 150, Math.sin(aa) * 150], [Math.cos(aa + .12) * 100, Math.sin(aa + .12) * 100]]); }, COL.oro, { sb: 5 }); }
      papel(function () { cCirculo(0, 0, 96, 96, 140); }, '#f6c544', { sb: 8 });
      ctx.restore();
      [[-500, 600], [-120, 820], [-640, 300]].forEach(function (n) { nube(n[0], n[1], 1, COL.nieve); });
      ctx.restore();
      cordillera(930, 3, '#a2b5d0', COL.nieve, 61, 260);
      lomas(1090, '#eef1f6', 63, 60);
      // la pestaña de papel que "jala" la rueda
      var jala = eInOut(prog(t, T.siguiente1 - .12, .75));
      papel(function () { cRect(LB.x1 - 70, 520 + jala * 160, 90, 64, 10); }, '#e9d5ad', { sb: 6, borde: COL.cafe, bw: 3 });
      ctx.save(); ctx.fillStyle = COL.rojoOsc; ctx.beginPath(); ctx.moveTo(LB.x1 - 44, 538 + jala * 160); ctx.lineTo(LB.x1 - 12, 538 + jala * 160); ctx.lineTo(LB.x1 - 28, 570 + jala * 160); ctx.closePath(); ctx.fill(); ctx.restore();
    });
  }
  function pag2(t, k) {
    rueda(t);
    var t0 = PAGINAS[2].t, flip = Math.PI * eInOut(prog(t, T.siguiente1 - .15, .4)), manos;
    pieza(158, LB.fold + 30, .9, k * sube(t, t0 + .1, .45), function () { letrero(0, 0, flip < Math.PI / 2 ? '24 DIC' : '25 DIC', 210, flip); }, 60);
    var sorpresa = prog(t, T.regalaste1 + .3, .25);
    pieza(345, LB.fold + 72, .8, k * sube(t, t0 + .18, .5), function () {
      munecoNieve({ t: t, aI: mezcla(.55, 2.3, sorpresa), aD: mezcla(.55, 2.3, sorpresa), cara: sorpresa > 0 ? 'sorpresa' : 'feliz', sombrero: eOut(sorpresa) * (1 - prog(t, T.regalaste1 + 1.1, .4)), mira: 1, ladeo: .05 });
    });
    // la muñeca le da el corazón al reno en "lo regalaste"
    var da = eInOut(prog(t, T.lo1 - .1, .35));
    pieza(590, LB.fold + 74, .7, k * sube(t, t0 + .26, .5), function () {
      manos = munecoNieve({ t: t, chica: true, aI: .55, aD: mezcla(.6, 1.7, da), cara: 'feliz', mira: 1, ladeo: .06 });
    });
    // el reno entra caminando por la derecha
    var entra = eOut(prog(t, t0 + .3, .9)), rx = mezcla(1180, 890, entra), nariz = prog(t, T.regalaste1 + .3, .25);
    pieza(rx, LB.fold + 66, .74, k, function () { reno({ t: t, camina: 1 - prog(t, t0 + 1.2, .2), nariz: nariz, cabeza: Math.sin(t * 3) * .03 }); }, 170);
    // el corazón vuela de la mano de ella a la nariz del reno
    if (manos && nariz < 1) {
      var hx = 590 + manos.d[0] * .7, hy = LB.fold + 74 + manos.d[1] * .7;
      var nx = rx + (-185 - 92) * .74, ny = LB.fold + 66 + (-375 + 10) * .74, v = eInOut(prog(t, T.regalaste1, .32));
      corazonPapel(mezcla(hx + 6, nx, v), mezcla(hy - 26, ny, v) - Math.sin(v * Math.PI) * 120, mezcla(42, 36, v), 1, COL.rojo);
    }
    if (nariz > 0) estallidoPapel(t, T.regalaste1 + .3, rx - 205, LB.fold + 66 - 270, 10, 90, [COL.oroClaro, COL.rojo, COL.nieve], 220);
    copos(t, 14, 1 - prog(t, T.siguiente1, .6), 520, true);
  }

  // 3 · "Este año, para salvarme de las lágrimas": la luna llora y el muñeco abre un paraguas
  var CANOPIA = { x: 590, y: 640, r: 250 };
  function gotaPapel(x, y, r, a) {
    ctx.save(); ctx.globalAlpha *= a;
    papel(function () { ctx.beginPath(); ctx.moveTo(x, y - r * 2.2); ctx.quadraticCurveTo(x + r * 1.1, y - r * .4, x + r, y + r * .2); ctx.arc(x, y + r * .2, r, 0, Math.PI); ctx.quadraticCurveTo(x - r * 1.1, y - r * .4, x, y - r * 2.2); ctx.closePath(); }, '#5d9bd6', { sb: 4, sx: 2, sy: 3, borde: 'rgba(230,245,255,.7)', bw: 2 });
    ctx.restore();
  }
  function pag3(t, k) {
    var llora = prog(t, T.para1 - .1, .3);
    enHojaDeAtras(function () {
      cielo('#18223f', 31, 18, t);
      nube(230, 330, .9, '#8790a8'); nube(780, 300, 1.1, '#8790a8');
      luna(560, 390, 140, true);
      if (llora > 0) [-1, 1].forEach(function (s) { gotaPapel(560 + s * 46, 410 + 34 * ((t * 1.2 + (s > 0 ? .5 : 0)) % 1), 13, llora); });
      cordillera(980, 3, '#7f92b5', COL.nieve, 33, 220);
      lomas(1100, '#e3e9f2', 35, 50);
    });
    var t0 = PAGINAS[3].t, manos;
    pieza(140, LB.fold + 40, 1, k * sube(t, t0 + .12, .45), function () { pino(0, 0, 300, COL.verde, 36); });
    // el letrero "2026" se levanta en "año"
    pieza(890, LB.fold + 40, .9, k * sube(t, T.anio1 - .05, .45), function () { letrero(0, 0, '2026', 240, Math.sin((t - T.anio1) * 9) * .25 * impulso(t, T.anio1, 3)); }, 60);
    var abre = sube(t, T.lagrimas1 - .06, .3), derrite = .3 * prog(t, T.salvarme1, T.lagrimas1 - T.salvarme1) * (1 - .5 * prog(t, T.lagrimas1 + .3, .8));
    pieza(CANOPIA.x - 190, LB.fold + 76, 1, k * sube(t, t0 + .2, .5), function () {
      manos = munecoNieve({ t: t, aI: .5, aD: mezcla(.6, 2.3, prog(t, T.lagrimas1 - .2, .2)), cara: t > T.lagrimas1 + .35 ? 'feliz' : 'triste', derrite: derrite, mira: 1 });
    });
    if (abre > 0) paraguas(CANOPIA.x, CANOPIA.y, CANOPIA.r, abre);
    lluviaDeLagrimas(t);
  }
  // gotas que caen de la luna; las que pegan en el paraguas rebotan y se vuelven copos (en cámara lenta)
  function lluviaDeLagrimas(t) {
    if (t < T.para1) return;
    var tt = tau(t), tAbre = tau(T.lagrimas1);
    for (var i = 0; i < 46; i++) {
      var t0 = tau(T.para1 + azar(i * 2.1) * 1.9), x = 120 + azar(i * 3.7) * 840, v = 520 + azar(i * 5.3) * 260, y0 = 380 + azar(i * 6.1) * 120;
      var s = tt - t0;
      if (s < 0) continue;
      var y = y0 + v * s, sobre = Math.abs(x - CANOPIA.x) < CANOPIA.r * .95, yC = CANOPIA.y - CANOPIA.r * .75 * (1 - Math.pow((x - CANOPIA.x) / CANOPIA.r, 2));
      var tChoque = t0 + (yC - y0) / v;
      if (sobre && tChoque >= tAbre - .02 && y >= yC) {
        var b = tt - tChoque, dir = x < CANOPIA.x ? -1 : 1, bx = x + dir * (140 + azar(i) * 160) * b, by = yC - (300 + azar(i * 9) * 200) * b + 500 * b * b;
        if (b > 2.6) continue;
        ctx.save(); ctx.globalAlpha = 1 - prog(b, 1.8, .8); ctx.translate(bx, by); ctx.rotate(b * 3 * dir);
        var c = prog(b, 0, .25), r = mezcla(12, 30, c);
        if (c < 1) gotaPapel(0, 0, 12 * (1 - c), 1);
        ctx.globalAlpha *= c; ctx.drawImage(COPOS[i % 4], -r, -r, r * 2, r * 2);
        ctx.restore();
        continue;
      }
      if (y > LB.fold + 120) continue;
      gotaPapel(x, y, 12 + azar(i * 7) * 5, 1);
    }
  }

  // 4 · "se lo daré a alguien especial": recorta un corazón nuevo, lo mete en una caja y el reno se lo lleva
  var CORTE = { x: 430, y: 760, s: 150 }, CAJA4 = { x: 585, y: LB.fold + 74 }, TRINEO = { x: 800, y: LB.fold + 64, s: .64 };
  function pag4(t, k) {
    enHojaDeAtras(function () {
      cielo(COL.noche, 41, 24, t);
      luna(720, 400, 175, false);
      // el trineo cruza la luna
      var c = prog(t, T.especial1 - .02, .42);
      if (c > 0 && c < 1) { ctx.save(); ctx.translate(mezcla(980, 420, c), mezcla(520, 300, c) - Math.sin(c * Math.PI) * 40); ctx.scale(.75, .75); ctx.drawImage(SILUETA, -300, -170); ctx.restore(); }
      cordillera(960, 4, '#93a8c8', COL.nieve, 43, 230);
      lomas(1095, '#e7ecf3', 45, 55);
    });
    var t0 = PAGINAS[4].t;
    // el muñeco con las tijeras
    var corte = prog(t, t0 + .3, T.dare1 - t0 - .3), suelta = prog(t, T.dare1, .3);
    pieza(200, LB.fold + 72, .78, k * sube(t, t0 + .15, .5), function () {
      munecoNieve({ t: t, aI: .5, aD: mezcla(1.3, .7, suelta) + Math.sin(t * 9) * .08 * (1 - suelta), cara: t > T.especial1 ? 'enamorado' : 'feliz', mira: 1, ladeo: .05, rubor: prog(t, T.alguien1, .4) });
    });
    // la hoja roja y el corazón que se recorta (las tijeras siguen la línea punteada)
    var vuela = eInOut(prog(t, T.a1 - .05, .32)), dentro = t > T.a1 + .27;
    if (!dentro && k > .5) {
      if (suelta < 1) {
        ctx.save(); ctx.globalAlpha *= 1 - suelta; ctx.translate(CORTE.x, CORTE.y + suelta * 120); ctx.rotate(suelta * .5);
        papel(function () { ctx.beginPath(); ctx.rect(-CORTE.s * .62, -CORTE.s * .55, CORTE.s * 1.24, CORTE.s * 1.15); cCorazon(0, 0, CORTE.s * 1.04); }, '#d8333f', { sb: 8 });
        ctx.restore();
      }
      var cx = mezcla(CORTE.x, CAJA4.x, vuela), cy = mezcla(CORTE.y, CAJA4.y - 120, vuela) - Math.sin(vuela * Math.PI) * 140;
      corazonPapel(cx, cy, CORTE.s * mezcla(1, .45, vuela), 1, COL.rojo);
      if (corte < 1) {
        ctx.save(); ctx.setLineDash([10, 12]); ctx.strokeStyle = 'rgba(255,240,230,.85)'; ctx.lineWidth = 3; cCorazon(CORTE.x, CORTE.y, CORTE.s * 1.04); ctx.stroke(); ctx.restore();
        var p = CORAZON[Math.floor(corte * (CORAZON.length - 1))];
        tijeras(CORTE.x + p[0] * CORTE.s * 1.04, CORTE.y + p[1] * CORTE.s * 1.04, corte * PI2 + 1.2, .25 + .2 * Math.abs(Math.sin(t * 22)));
      }
    }
    // el reno con el trineo; despega en "especial"
    var despega = eIn(prog(t, T.especial1 - .15, .3)), dx = despega * 420, dy = -despega * 640;
    pieza(TRINEO.x + dx, TRINEO.y + dy, TRINEO.s, k * sube(t, t0 + .35, .5), function () {
      reno({ t: t, nariz: 1, cabeza: Math.sin(t * 2.5) * .04 });
      ctx.translate(170, -40); trineo(false);
    }, 170);
    // la caja: se abre, entra el corazón, se cierra; la etiqueta dice "Para: alguien especial"; luego brinca al trineo
    var salta = eInOut(prog(t, T.alguien1 + .55, .4)), sx = TRINEO.x + (170 + 100) * TRINEO.s, sy = TRINEO.y - 60 * TRINEO.s;
    var bx = mezcla(CAJA4.x, sx, salta) + dx, by = mezcla(CAJA4.y, sy, salta) - Math.sin(salta * Math.PI) * 150 + dy;
    var aparece = k * sube(t, t0 + .4, .45);
    if (aparece > 0) {
      ctx.save(); ctx.translate(bx, by); ctx.scale(mezcla(1, .6, salta), mezcla(1, .6, salta) * Math.min(1.08, aparece));
      caja(0, 0, 150, 120, COL.verde, COL.oro, 1 - prog(t, T.a1 + .25, .2));
      ctx.restore();
      if (salta < .05) etiqueta(bx + 70, by - 120, t, T.alguien1);
    }
    copos(t, 20, .9, 540, true);
  }
  function etiqueta(x, y, t, t0) {
    var a = prog(t, t0 - .05, .3);
    if (a <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(.12 + .08 * Math.sin((t - t0) * 3) * Math.exp(-(t - t0)) + (1 - eBack(a)) * .6);
    ctx.strokeStyle = COL.oro; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, 40); ctx.stroke();
    ctx.translate(30, 40);
    papel(function () { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(28, -38); ctx.lineTo(250, -38); ctx.lineTo(250, 92); ctx.lineTo(28, 92); ctx.lineTo(0, 64); ctx.closePath(); }, '#f5ead2', { sb: 10 });
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.arc(22, 26, 7, 0, PI2); ctx.fill();
    var esc = prog(t, t0, 1.0);
    ctx.save(); ctx.beginPath(); ctx.rect(40, -40, 215 * esc, 140); ctx.clip();
    ctx.fillStyle = COL.rojoOsc; ctx.font = '700 40px ' + MANO; ctx.textAlign = 'left';
    ctx.fillText('Para:', 48, 2); ctx.font = '700 46px ' + MANO; ctx.fillText('alguien', 70, 42); ctx.fillText('especial', 64, 82);
    ctx.restore();
    ctx.restore();
  }

  // hojas que pasan rápido en el redoble (papeles de regalo)
  function pagPatron(n) {
    return function () {
      enHojaDeAtras(function () {
        fondoLiso(['#c8202f', '#2f6e48', '#1f2c50', '#d9a441'][n % 4]);
        ctx.save(); ctx.globalAlpha = .9;
        var i, x, y;
        if (n === 0) { ctx.strokeStyle = '#f6eedd'; ctx.lineWidth = 40; for (i = -20; i < 30; i++) { ctx.beginPath(); ctx.moveTo(i * 110, LB.top); ctx.lineTo(i * 110 + 1000, LB.fold); ctx.stroke(); } }
        if (n === 1) { ctx.fillStyle = COL.oroClaro; for (y = LB.top + 40; y < LB.fold; y += 90) for (x = LB.x0 + 40 + ((y - LB.top) / 90 % 2) * 45; x < LB.x1; x += 90) { ctx.beginPath(); ctx.arc(x, y, 14, 0, PI2); ctx.fill(); } }
        if (n === 2) { ctx.fillStyle = COL.oroClaro; for (i = 0; i < 40; i++) { cEstrella(LB.x0 + azar(i * 3) * 1000, LB.top + azar(i * 5) * 1000, 18, azar(i)); ctx.fill(); } }
        if (n === 3) { ctx.strokeStyle = 'rgba(200,32,47,.8)'; ctx.lineWidth = 22; for (i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(LB.x0 + i * 90, LB.top); ctx.lineTo(LB.x0 + i * 90, LB.fold); ctx.stroke(); ctx.beginPath(); ctx.moveTo(LB.x0, LB.top + i * 90); ctx.lineTo(LB.x1, LB.top + i * 90); ctx.stroke(); } }
        ctx.restore();
      });
    };
  }

  // 5 · "La Navidad pasada te di mi corazón" (segundo coro): la cabaña; él le da la caja y adentro está el corazón
  function chimenea(t) {
    papel(function () { cRect(-200, -330, 400, 330, 10); }, '#b9a891', { sb: 12 });
    ctx.save(); ctx.strokeStyle = 'rgba(90,70,50,.35)'; ctx.lineWidth = 3;
    for (var f = 0; f < 6; f++) for (var c = 0; c < 5; c++) ctx.strokeRect(-200 + c * 80 + (f % 2) * 40, -330 + f * 55, 80, 55);
    ctx.restore();
    papel(function () { ctx.beginPath(); ctx.moveTo(-120, 0); ctx.lineTo(-120, -170); ctx.arc(0, -170, 120, Math.PI, 0); ctx.lineTo(120, 0); ctx.closePath(); }, '#2a1a12', { sombra: false });
    // llamas de papel (tres capas que se mecen)
    [['#c8302a', 1, 105], ['#ee7b2b', .78, 85], ['#f6c544', .55, 60]].forEach(function (l, j) {
      papel(function () {
        ctx.beginPath(); ctx.moveTo(-l[2], -6);
        for (var i = 0; i <= 6; i++) ctx.lineTo(-l[2] + i * l[2] / 3, -6 - (i % 2 ? 150 : 70) * l[1] * (1 + .18 * Math.sin(t * 9 + i * 1.7 + j)));
        ctx.lineTo(l[2], -6); ctx.closePath();
      }, l[0], { sb: 6, sx: 0, sy: 0, sa: .2 });
    });
    papel(function () { cRect(-150, -24, 300, 24, 6); }, COL.cafeOsc, { sb: 6 });
    papel(function () { cRect(-240, -360, 480, 36, 8); }, COL.cafe, { sb: 10 });
    [-150, 0, 150].forEach(function (x, i) {
      papel(function () { ctx.beginPath(); ctx.moveTo(x - 30, -324); ctx.lineTo(x + 30, -324); ctx.lineTo(x + 30, -230); ctx.quadraticCurveTo(x + 30, -200, x + 60, -200); ctx.quadraticCurveTo(x + 75, -170, x + 40, -168); ctx.lineTo(x - 5, -168); ctx.quadraticCurveTo(x - 30, -170, x - 30, -200); ctx.closePath(); }, [COL.rojo, COL.verde, COL.rojo][i], { sb: 6 });
      papel(function () { cRect(x - 34, -330, 68, 28, 6); }, COL.nieve, { sb: 4 });
    });
  }
  function arbolito(h, t) {
    pino(0, 0, h, COL.verde, 51);
    [[-.22, -.25], [.2, -.3], [-.12, -.5], [.15, -.55], [0, -.72], [-.3, -.18], [.3, -.15], [.05, -.38]].forEach(function (p, i) {
      papel(function () { cCirculo(p[0] * h, p[1] * h, 15, 15, 150 + i); }, i % 2 ? COL.rojo : COL.oro, { sb: 4, sx: 2, sy: 3 });
      ctx.save(); ctx.globalAlpha = .35 + .35 * Math.sin(t * 5 + i * 2); ctx.fillStyle = '#fff1c4'; ctx.beginPath(); ctx.arc(p[0] * h - 4, p[1] * h - 5, 5, 0, PI2); ctx.fill(); ctx.restore();
    });
    papel(function () { cEstrella(0, -h * .9, 34, 0); }, COL.oro, { sb: 6, borde: '#fff1c8', bw: 2 });
  }
  function guirnalda(x0, x1, y, caida, t, semilla) {
    ctx.save(); ctx.strokeStyle = '#2b3a2b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + caida * 2, x1, y); ctx.stroke(); ctx.restore();
    var cols = [COL.rojo, '#f6c544', '#4f9a62', '#5d9bd6', '#f09bb0'];
    for (var i = 1; i < 12; i++) {
      var u = i / 12, x = mezcla(x0, x1, u), yy = y + caida * 4 * u * (1 - u);
      ctx.save(); ctx.globalAlpha *= (Math.floor(nNegra(t)) + i) % 2 === 0 ? 1 : .55;
      papel(function () { ctx.beginPath(); ctx.ellipse(x, yy + 18, 11, 17, 0, 0, PI2); }, cols[(i + semilla) % 5], { sb: 6, sx: 2, sy: 4 });
      ctx.restore();
    }
  }
  function ventana(x, y, w, h, fn) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); fn(); ctx.restore();
    ctx.save(); ctx.strokeStyle = '#5a3720'; ctx.lineWidth = 18; ctx.strokeRect(x, y, w, h);
    ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke(); ctx.restore();
    papel(function () { cRect(x - 24, y + h, w + 48, 26, 6); }, COL.cafe, { sb: 8 });
  }
  function paredDeMadera() {
    fondoLiso('#a8714a');
    ctx.save();
    for (var y = LB.top; y < LB.fold; y += 92) {
      ctx.fillStyle = 'rgba(60,30,12,.35)'; ctx.fillRect(LB.x0, y, 1000, 4);
      ctx.fillStyle = 'rgba(255,220,180,.12)'; ctx.fillRect(LB.x0, y + 4, 1000, 3);
      for (var j = 0; j < 3; j++) { ctx.fillStyle = 'rgba(60,30,12,.4)'; ctx.beginPath(); ctx.arc(LB.x0 + 60 + azar(y + j) * 880, y + 46, 3, 0, PI2); ctx.fill(); }
    }
    ctx.restore();
  }
  function lomasMini(x, y, w, color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y + 100);
    for (var i = 0; i <= 20; i++) ctx.lineTo(x + i * w / 20, y - 20 * Math.sin(i * .5) - 10);
    ctx.lineTo(x + w, y + 100); ctx.closePath(); ctx.fill();
  }
  function pag5(t, k) {
    enHojaDeAtras(function () {
      paredDeMadera();
      ventana(640, 290, 300, 300, function () {
        ctx.fillStyle = COL.noche; ctx.fillRect(640, 290, 300, 300);
        lomasMini(640, 540, 300, '#eef1f6');
        // el muñeco de nieve se asoma por la ventana y saluda
        ctx.save(); ctx.translate(800, 640); ctx.scale(.42, .42); munecoNieve({ t: t, aI: .5, aD: 1.9 + Math.sin(t * 6) * .25, cara: 'feliz', mira: -1 }); ctx.restore();
        copos(t, 10, 1, 560, false);
      });
      guirnalda(LB.x0 + 10, LB.x1 - 10, 210, 28, t, 0);
    });
    var t0 = PAGINAS[PAG5].t;
    pieza(260, LB.fold + 26, .95, k * sube(t, t0 + .1, .45), function () { chimenea(t); }, 220);
    pieza(905, LB.fold + 30, 1, k * sube(t, t0 + .2, .45), function () { arbolito(520, t); }, 140);
    // él le da la caja; ella la abre en "mi" y en "corazón" sale el corazón
    var da = eInOut(prog(t, T.te2 - .08, .4)), recibe = prog(t, T.di2 - .05, .3), abre = prog(t, T.mi2 - .05, .2);
    pieza(440, LB.fold + 86, 1, k * sube(t, t0 + .25, .5), function () {
      persona({ t: t, aI: mezcla(-.25, -.5, da), aD: mezcla(-.45, -.8, da), ladeo: .05, cara: t > T.corazon2 ? 'enamorado' : 'feliz', rubor: prog(t, T.corazon2, .5) });
    }, 100);
    pieza(660, LB.fold + 90, .95, k * sube(t, t0 + .32, .5), function () {
      persona({ t: t, ella: true, aI: mezcla(.15, -.75, recibe), aD: mezcla(.15, -.4, recibe), ladeo: -.06, cara: t > T.corazon2 + .1 ? 'enamorado' : 'feliz', rubor: prog(t, T.corazon2, .5) });
    }, 100);
    if (k > .4) {
      var cajaX = mezcla(470, 550, da), cajaY = LB.fold - 150;
      caja(cajaX, cajaY, 130, 105, COL.rojo, COL.oro, abre);
      var sale = prog(t, T.corazon2 - .05, .45);
      if (sale > 0) {
        corazonPapel(cajaX, cajaY - 120 - eBack(sale) * 120, 40 + 90 * eBack(sale), mezcla(.2, 1, sale), COL.rojo);
        corazoncitos(t, T.corazon2 + .1, 8, 540, 760, 30, COL.rojo, 600);
      }
    }
  }

  // 6 · "pero al día siguiente lo regalaste" (segundo coro): amanecer en el porche; ella le regala su corazón
  function cabanaFachada(t) {
    papel(function () { ctx.beginPath(); ctx.rect(170, 640, 740, 480); }, '#8a5631', { sb: 14 });
    ctx.save();
    for (var y = 640; y < 1120; y += 48) { ctx.fillStyle = 'rgba(50,25,10,.35)'; ctx.fillRect(170, y, 740, 5); ctx.fillStyle = '#6e4224'; ctx.beginPath(); ctx.arc(170, y + 24, 22, 0, PI2); ctx.arc(910, y + 24, 22, 0, PI2); ctx.fill(); }
    ctx.restore();
    papel(function () { cRect(720, 420, 70, 150, 4); }, '#7d6a5c', { sb: 8 });
    papel(function () { cPoligono([[120, 660], [540, 400], [960, 660]], 170); }, '#5c3a22', { sb: 14 });
    papel(function () { ctx.beginPath(); ctx.moveTo(110, 668); ctx.lineTo(540, 392); ctx.lineTo(970, 668); for (var x = 970; x >= 110; x -= 40) ctx.lineTo(x, 668 + ((x / 40) % 2 ? 26 : 8)); ctx.closePath(); }, COL.nieve, { sb: 8 });
    papel(function () { cRect(470, 840, 140, 280, 8); }, COL.rojo, { sb: 8 });
    papel(function () { ctx.beginPath(); ctx.arc(540, 900, 38, 0, PI2); ctx.arc(540, 900, 20, 0, PI2, true); }, COL.verde, { sb: 6 });
    papel(function () { cCirculo(540, 870, 10, 10, 171); }, COL.rojo, { sb: 3 });
    [[250, 780], [700, 780]].forEach(function (v) { papel(function () { cRect(v[0], v[1], 130, 120, 6); }, '#f6d27a', { sb: 6, borde: '#5a3720', bw: 10 }); });
    // humo de la chimenea
    for (var i = 0; i < 3; i++) {
      var s = (t * .25 + i / 3) % 1;
      ctx.save(); ctx.globalAlpha *= .8 * (1 - s); papel(function () { cCirculo(755 + s * 60, 400 - s * 230, 30 + s * 40, 26 + s * 30, 190 + i); }, '#ede4d8', { sb: 6 }); ctx.restore();
    }
  }
  function pag6(t, k) {
    var sol = eInOut(prog(t, T.siguiente2 - .15, .8));
    enHojaDeAtras(function () {
      [['#f7d6b5', LB.top], ['#f4b9a3', 420], ['#ee9f9a', 640]].forEach(function (b, j) {
        papel(function () { ctx.beginPath(); ctx.moveTo(LB.x0, b[1]); for (var x = LB.x0; x <= LB.x1; x += 40) ctx.lineTo(x, b[1] + Math.sin(x * .01 + j) * 14); ctx.lineTo(LB.x1, LB.fold); ctx.lineTo(LB.x0, LB.fold); ctx.closePath(); }, b[0], { sombra: j > 0, sa: .12 });
      });
      papel(function () { cCirculo(870, mezcla(980, 330, sol), 90, 90, 180); }, '#f8c548', { sb: 14 });
      cordillera(900, 3, '#c9cfe3', COL.nieve, 71, 200);
      cabanaFachada(t);
      lomas(1110, '#f4f1ec', 73, 40);
    });
    var t0 = PAGINAS[PAG5 + 1].t, da = eInOut(prog(t, T.lo2 - .1, .3)), abre = prog(t, T.regalaste2 + .12, .2);
    pieza(390, LB.fold + 86, .98, k * sube(t, t0 + .15, .5), function () {
      persona({ t: t, aI: -.2, aD: mezcla(-.2, -.7, prog(t, T.regalaste2 - .05, .2)), ladeo: .07, cara: t > T.regalaste2 + .3 ? 'enamorado' : 'feliz', rubor: prog(t, T.regalaste2 + .3, .5) });
    }, 100);
    pieza(675, LB.fold + 90, .94, k * sube(t, t0 + .22, .5), function () {
      persona({ t: t, ella: true, aI: mezcla(.6, -.7, da), aD: mezcla(.6, -.35, da), ladeo: -.08, cara: 'feliz', rubor: .5 + .5 * da });
    }, 100);
    pieza(1000, LB.fold + 60, .58, k * sube(t, t0 + .4, .5), function () { reno({ t: t, nariz: 1, cabeza: -.1 + Math.sin(t * 2) * .05 }); }, 160);
    if (da > 0 && k > .4) {
      var cx = mezcla(690, 545, da), cy = LB.fold - 110;
      ctx.save(); ctx.globalAlpha *= Math.min(1, da * 3);
      caja(cx, cy, 110, 90, COL.verde, COL.rojo, abre);
      ctx.restore();
      if (abre > 0) {
        var s = eBack(prog(t, T.regalaste2 + .15, .45));
        corazonPapel(cx, cy - 100 - s * 130, 30 + s * 80, prog(t, T.regalaste2 + .15, .35), '#e8475a');
        corazoncitos(t, T.regalaste2 + .25, 8, 545, 720, 28, '#e8475a', 640);
      }
    }
  }

  // 7 · "Este año, para salvarme de las lágrimas": el teleférico; en el vidrio empañado dibujan un corazón
  var CABLE = [[60, 1010], [1030, 360]];
  function pag7(t, k) {
    enHojaDeAtras(function () {
      fondoLiso('#c3b6dc');
      papel(function () { ctx.beginPath(); ctx.moveTo(LB.x0, 560); for (var x = LB.x0; x <= LB.x1; x += 40) ctx.lineTo(x, 560 + Math.sin(x * .008) * 20); ctx.lineTo(LB.x1, LB.fold); ctx.lineTo(LB.x0, LB.fold); ctx.closePath(); }, '#e9c7cf', { sombra: false });
      cordillera(820, 3, '#8fa3c4', COL.nieve, 81, 380);
      cordillera(960, 4, '#b4c3db', COL.nieve, 83, 260);
      for (var i = 0; i < 12; i++) pino(LB.x0 + 40 + i * 88, 1120 + (i % 2) * 20, 170 + azar(i) * 60, COL.verdeOsc, 84 + i);
      lomas(1130, '#f1f3f7', 85, 30);
      ctx.save(); ctx.strokeStyle = '#2f2a33'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(CABLE[0][0], CABLE[0][1]); ctx.lineTo(CABLE[1][0], CABLE[1][1]); ctx.stroke(); ctx.restore();
    });
    var t0 = PAGINAS[PAG5 + 2].t;
    pieza(160, LB.fold + 30, 1, k * sube(t, t0 + .1, .45), function () {
      papel(function () { cPoligono([[-40, 0], [40, 0], [14, -560], [-14, -560]]); }, '#6b6f7a', { sb: 10 });
      papel(function () { cRect(-70, -600, 140, 40, 6); }, '#4b4f59', { sb: 8 });
    }, 80);
    // la cabina sube por el cable
    var u = mezcla(.2, .62, eInOut(prog(t, t0 + .2, L[6].fin - t0 - .2)));
    var cx = mezcla(CABLE[0][0], CABLE[1][0], u), cy = mezcla(CABLE[0][1], CABLE[1][1], u), mece = Math.sin(t * 1.8) * .04;
    var aparece = k * sube(t, t0 + .3, .45);
    if (aparece > 0) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(mece); ctx.scale(1.3, 1.3 * Math.min(1.08, aparece));
      ctx.strokeStyle = '#2f2a33'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 120); ctx.stroke();
      papel(function () { cCirculo(0, 0, 16, 16, 200); }, '#4b4f59', { sb: 4 });
      papel(function () { cRect(-140, 110, 280, 230, 28); }, COL.rojo, { sb: 14 });
      papel(function () { cRect(-112, 140, 224, 120, 16); }, '#dff0fb', { sombra: false });
      // ellos dos asomados por la ventana
      ctx.save(); cRect(-112, 140, 224, 120, 16); ctx.clip();
      ctx.save(); ctx.translate(-50, 420); ctx.scale(.42, .42); persona({ t: t, ladeo: .12, cara: 'feliz', rubor: .6 }); ctx.restore();
      ctx.save(); ctx.translate(52, 410); ctx.scale(.4, .4); persona({ t: t, ella: true, ladeo: -.12, cara: t > T.lagrimas2 + .4 ? 'enamorado' : 'feliz', rubor: .7 }); ctx.restore();
      // el vidrio se empaña y en "lágrimas" se dibuja un corazón con el dedo
      var empana = prog(t, T.para2 - .1, .8);
      if (empana > 0) {
        ctx.fillStyle = 'rgba(244,248,251,' + .66 * empana + ')'; ctx.fillRect(-112, 140, 224, 120);
        var dibuja = prog(t, T.lagrimas2 - .05, .7);
        if (dibuja > 0) {
          ctx.strokeStyle = 'rgba(190,40,60,.85)'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.setLineDash([380 * eInOut(dibuja), 400]);
          cCorazon(0, 200, 90); ctx.stroke(); ctx.setLineDash([]);
        }
      }
      ctx.restore();
      papel(function () { ctx.beginPath(); ctx.rect(-140, 280, 280, 14); }, COL.oro, { sombra: false });
      // "2026" pintado en la cabina (aparece en "año")
      var ano = sube(t, T.anio2 - .05, .4);
      if (ano > 0) { ctx.save(); ctx.translate(0, 326); ctx.scale(1, Math.min(1.08, ano)); ctx.font = '700 40px ' + REDONDA; ctx.textAlign = 'center'; ctx.fillStyle = COL.nieve; ctx.fillText('2026', 0, 0); ctx.restore(); }
      ctx.restore();
    }
    corazoncitos(t, T.lagrimas2 + .5, 6, cx, cy + 120, 24, COL.rojo, 700);
    copos(t, 26, .95, 580, true);
  }

  // 8 · "se lo daré a alguien especial": la plaza; el corazón queda de estrella en el árbol y hay fuegos de papel
  var ARBOL = { x: 540, base: LB.fold + 40 };
  function casitas() {
    for (var i = 0; i < 9; i++) {
      var x = LB.x0 + i * 115 - 10, w = 110 + azar(i) * 30, h = 150 + azar(i * 3) * 120, y = 1110;
      papel(function () { ctx.beginPath(); ctx.rect(x, y - h, w, h); }, ['#7a3b46', '#3f5a7a', '#8a6a3a', '#5a7a5a', '#7a4a6a'][i % 5], { sb: 8, sx: 0, sy: -2 });
      papel(function () { cPoligono([[x - 10, y - h + 6], [x + w / 2, y - h - 60], [x + w + 10, y - h + 6]]); }, COL.nieve, { sb: 6 });
      for (var j = 0; j < 2; j++) papel(function () { cRect(x + 20 + j * (w - 60), y - h + 40, 22, 30, 3); }, '#f6d27a', { sombra: false });
    }
  }
  function fuegoPapel(t, t0, x, y, color) {
    var a = t - t0;
    if (a < 0 || a > 1.6) return;
    var e = eOut(prog(a, 0, .5));
    ctx.save(); ctx.globalAlpha *= 1 - prog(a, .9, .7);
    for (var i = 0; i < 14; i++) {
      var ang = i / 14 * PI2, d = 130 * e;
      ctx.save(); ctx.translate(x + Math.cos(ang) * d, y + Math.sin(ang) * d + 60 * a * a); ctx.rotate(ang + Math.PI / 2);
      papel(function () { cPoligono([[-7, -26], [7, -26], [0, 26]]); }, i % 2 ? color : COL.oroClaro, { sb: 4, sx: 2, sy: 3 });
      ctx.restore();
    }
    papel(function () { cEstrella(x, y + 60 * a * a, 26 * e, a); }, COL.nieve, { sb: 4 });
    ctx.restore();
  }
  function pag8(t, k) {
    enHojaDeAtras(function () {
      cielo('#16203f', 81, 40, t);
      [[C(22, 3), 820, 330, '#5d9bd6'], [C(23, 1) + .02, 250, 330, COL.rojo], [C(23, 3), 830, 290, '#4f9a62'], [C(24, 1), 330, 420, '#5d9bd6'], [C(24, 2), 770, 400, COL.rojo]].forEach(function (f) { fuegoPapel(t, f[0], f[1], f[2], f[3]); });
      casitas();
      guirnalda(LB.x0 + 10, 520, 230, 30, t, 1); guirnalda(560, LB.x1 - 10, 230, 30, t, 3);
    });
    var t0 = PAGINAS[PAG5 + 3].t, luz = prog(t, T.especial2 + .28, .4);
    // el árbol se arma por pisos (uno por corchea)
    pieza(ARBOL.x, ARBOL.base, 1, k * sube(t, t0 + .1, .4), function () { papel(function () { ctx.beginPath(); ctx.rect(-36, -110, 72, 110); }, COL.cafeOsc, { sb: 8 }); }, 180);
    [0, 1, 2, 3].forEach(function (i) {
      var yb = -100 - i * 170, ancho = 660 - i * 140, alto = 300;
      pieza(ARBOL.x, ARBOL.base + yb, 1, k * sube(t, L[7].t + i * NEGRA / 2 - .05, .35), function () {
        papel(function () { cPoligono([[-ancho / 2, 0], [ancho / 2, 0], [0, -alto]], 210 + i); }, i % 2 ? COL.verde : COL.verdeOsc, { sb: 10 });
        papel(function () { ctx.beginPath(); ctx.moveTo(-ancho * .33, -alto * .34); for (var j = 0; j <= 8; j++) ctx.lineTo(mezcla(-ancho * .33, ancho * .33, j / 8), -alto * .34 + (j % 2 ? 12 : -2)); ctx.lineTo(0, -alto); ctx.closePath(); }, COL.nieve, { sombra: false });
        for (var j = 0; j < 4 + i; j++) {
          var ox = (azar(i * 10 + j) - .5) * ancho * .7, oy = -alto * (.1 + azar(i * 20 + j) * .45);
          if (Math.abs(ox) > ancho * .5 * (1 + oy / alto) - 20) continue;
          papel(function () { cCirculo(ox, oy, 15, 15, 220 + i * 9 + j); }, j % 2 ? COL.rojo : COL.oro, { sb: 4, sx: 2, sy: 3 });
          if (luz > 0) { ctx.save(); ctx.globalAlpha *= luz * (.5 + .5 * Math.sin(t * 6 + j + i)); ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(ox - 4, oy - 5, 6, 0, PI2); ctx.fill(); ctx.restore(); }
        }
      }, 0);
    });
    // los muñecos de nieve juntos a los lados
    pieza(140, LB.fold + 66, .5, k * sube(t, t0 + .3, .5), function () { munecoNieve({ t: t, aI: .5, aD: 1.2, cara: 'enamorado', rubor: .8, mira: 1 }); });
    pieza(950, LB.fold + 68, .46, k * sube(t, t0 + .36, .5), function () { munecoNieve({ t: t, chica: true, aI: 1.2, aD: .5, cara: 'enamorado', rubor: .8, mira: -1 }); });
    // ellos dos de la mano frente al árbol
    var sx = .66, xE = 430, xA = 650, gap = (xA - 64 * sx * .96) - (xE + 76 * sx), ang = Math.asin(lim(gap / 2 / (176 * sx), 0, .99));
    var enamorados = t > T.especial2 + .3 ? 'enamorado' : 'feliz';
    pieza(xE, LB.fold + 92, sx, k * sube(t, t0 + .2, .5), function () { persona({ t: t, aI: .1, aD: ang, ladeo: .08, cara: enamorados, rubor: .7 }); }, 90);
    pieza(xA, LB.fold + 92, sx * .96, k * sube(t, t0 + .26, .5), function () { persona({ t: t, ella: true, aI: ang, aD: .1, ladeo: -.08, cara: enamorados, rubor: .8 }); }, 90);
    // el corazón sale de sus manos en "alguien" y sube a la punta del árbol en "especial"
    var aparece = sube(t, T.alguien2 - .05, .4), vuela = eInOut(prog(t, T.especial2 - .1, .45));
    if (aparece > 0) {
      var x = 540, y = mezcla(LB.fold - 40, ARBOL.base - 100 - 3 * 170 - 300 - 30, vuela) - Math.sin(vuela * Math.PI) * 60;
      var s = mezcla(50 * aparece, 78, vuela) * (1 + .1 * golpe(t) * vuela);
      if (vuela >= 1) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * .3);
        for (var i = 0; i < 10; i++) { ctx.rotate(PI2 / 10); papel(function () { cPoligono([[-10, -70], [10, -70], [0, -150 - (i % 2) * 50]]); }, COL.oroClaro, { sb: 4 }); }
        ctx.restore();
      }
      corazonPapel(x, y, s, 1, COL.rojo);
      estallidoPapel(t, T.especial2 + .28, x, y, 16, 220, [COL.oroClaro, COL.rojo, COL.nieve, '#4f9a62'], 820);
    }
    copos(t, 24, .9, 600, false);
  }
  function pisoFinal(t) {
    var a = prog(t, C(24) + .05, .6);
    if (a <= 0) return;
    ctx.save(); ctx.textAlign = 'center';
    ctx.font = 'italic 900 112px ' + SERIF;
    var m = ctx.measureText('¡Feliz diciembre!').width;
    ctx.save(); ctx.beginPath(); ctx.rect(540 - m / 2 - 20, 1300, (m + 40) * eOut(a), 200); ctx.clip();
    ctx.fillStyle = COL.rojo; ctx.shadowColor = 'rgba(60,20,5,.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 4;
    ctx.fillText('¡Feliz diciembre!', 540, 1430);
    ctx.restore();
    ctx.globalAlpha = prog(t, C(24, 2), .5);
    ctx.font = '700 30px ' + REDONDA; ctx.fillStyle = COL.verdeOsc; ctx.letterSpacing = '10px';
    ctx.fillText('FIN', 545, 1530);
    ctx.restore();
  }

  // ---------------------------------------------------------------- las páginas en orden (y cuándo se voltea cada una)
  var PAG5 = 9;
  var PAGINAS = [
    { t: -1, dibujar: pagTitulo, piso: pisoTitulo },
    { t: C(8) - .05, dibujar: pag1, n: 1 },
    { t: L[1].t - .3, dibujar: pag2, n: 2 },
    { t: L[2].t - .3, dibujar: pag3, n: 3 },
    { t: L[3].t - .3, dibujar: pag4, n: 4 },
    { t: GOLPES2[0] - .06, dibujar: pagPatron(0), dur: .28 },
    { t: GOLPES2[1] - .06, dibujar: pagPatron(1), dur: .28 },
    { t: GOLPES2[2] - .06, dibujar: pagPatron(2), dur: .28 },
    { t: GOLPES2[3] - .06, dibujar: pagPatron(3), dur: .28 },
    { t: GOLPES2[4] - .02, dibujar: pag5, dur: .3, n: 9 },
    { t: L[5].t - .3, dibujar: pag6, n: 10 },
    { t: L[6].t - .3, dibujar: pag7, n: 11 },
    { t: L[7].t - .3, dibujar: pag8, piso: pisoFinal, n: 12 }
  ];
  var PAGINA_DE_LINEA = [1, 2, 3, 4, PAG5, PAG5 + 1, PAG5 + 2, PAG5 + 3];
  var capa, cctx;
  function paginaActual(t) { var i = 0; while (i < PAGINAS.length - 1 && PAGINAS[i + 1].t <= t) i++; return i; }
  function libro(t) {
    var i = paginaActual(t), pg = PAGINAS[i], dur = pg.dur || .45, p = i > 0 ? prog(t, pg.t, dur) : 1, ant = PAGINAS[i - 1];
    ctx.drawImage(MESA, 0, 0);
    hojaDeAbajo();
    cantoDeArriba();
    // la página nueva ya está de pie detrás; sus recortes se levantan mientras la otra cae
    pg.dibujar(t, i > 0 ? prog(t, pg.t, dur * .8) : 1);
    if (pg.piso) pg.piso(t);
    numeroPagina(pg.n);
    if (p < 1 && ant && ant.piso) ant.piso(t);
    letra(t);
    if (p >= 1 || i === 0) return;
    // la página anterior cae hacia nosotros girando en el doblez
    var th = eInOut(p) * Math.PI;
    if (th < Math.PI / 2) {
      var c = Math.cos(th), alto = LB.fold - LB.top + 14;
      cctx.setTransform(1, 0, 0, 1, 0, 0); cctx.clearRect(0, 0, W, H);
      conCtx(cctx, function () { ant.dibujar(t, Math.max(0, 1 - p * 3)); cantoDeArriba(); });
      ctx.drawImage(capa, 0, LB.top - 14, W, alto, 0, LB.fold - alto * c, W, alto * c);
      ctx.fillStyle = 'rgba(30,15,5,' + (.45 * (1 - c)) + ')'; ctx.fillRect(LB.x0, LB.fold - alto * c, LB.x1 - LB.x0, alto * c);
    } else {
      // el revés de la hoja se acuesta sobre la de abajo
      var c2 = -Math.cos(th), yb = LB.fold + (LB.bot - LB.fold) * c2, xa = mezcla(LB.x0, 0, c2), xb = mezcla(LB.x1, W, c2);
      var quad = function () { ctx.beginPath(); ctx.moveTo(LB.x0, LB.fold); ctx.lineTo(LB.x1, LB.fold); ctx.lineTo(xb, yb); ctx.lineTo(xa, yb); ctx.closePath(); };
      papel(quad, COL.pagina, { sa: .35, sb: 24, sy: 12 });
      ctx.save(); quad(); ctx.fillStyle = 'rgba(30,15,5,' + (.35 * (1 - c2)) + ')'; ctx.fill(); ctx.restore();
    }
  }

  // ---------------------------------------------------------------- la letra impresa en la hoja de abajo
  // palabra a palabra en tinta (Playfair itálica) y la palabra clave sola, en letras de papel que se levantan
  var ESTILO = [
    { clave: /^corazón$/, color: COL.rojo },
    { clave: /^regalaste$/, color: COL.verde },
    { clave: /^lágrimas$/, color: COL.azul },
    { clave: /^especial$/, color: COL.oro },
    { clave: /^corazón$/, color: COL.rojo },
    { clave: /^regalaste$/, color: COL.verde },
    { clave: /^lágrimas$/, color: COL.azul },
    { clave: /^especial$/, color: COL.oro }
  ];
  var F_TEXTO = 'italic 700 62px ' + SERIF, Y_TEXTO = 1338, PASO = 76, ANCHO = 860;
  function maquetar(l, est) {
    var y = Y_TEXTO;
    ctx.font = F_TEXTO;
    var esp = ctx.measureText(' ').width;
    l.filas.forEach(function (fila) {
      var normal = fila.filter(function (w) { return !(est.clave && est.clave.test(w.limpia)); });
      var clave = fila.filter(function (w) { return est.clave && est.clave.test(w.limpia); });
      if (normal.length) {
        ctx.font = F_TEXTO;
        var ancho = normal.reduce(function (a, w) { w.ancho = ctx.measureText(w.texto).width; return a + w.ancho; }, 0) + esp * (normal.length - 1), x = 540 - ancho / 2;
        normal.forEach(function (w) { w.x = x; w.y = y; x += w.ancho + esp; });
        y += PASO;
      }
      clave.forEach(function (w) {
        w.clave = true;
        var txt = w.texto.toUpperCase(), px = 142;
        ctx.font = '700 ' + px + 'px ' + REDONDA;
        var m = ctx.measureText(txt).width;
        if (m > ANCHO) px *= ANCHO / m;
        w.px = px; ctx.font = '700 ' + px + 'px ' + REDONDA;
        w.letras = txt.split('').map(function (c) { return { c: c, w: ctx.measureText(c).width }; });
        var total = w.letras.reduce(function (a, c) { return a + c.w; }, 0), xx = 540 - total / 2;
        w.letras.forEach(function (c) { c.x = xx + c.w / 2; xx += c.w; });
        w.y = y + px * .58; y += px * .9;
      });
    });
    l.lista = true;
  }
  function letra(t) {
    for (var i = 0; i < L.length; i++) {
      var l = L[i], est = ESTILO[i] || {};
      if (t < l.t - .1 || t > l.fin + .05) continue;
      if (!l.lista) maquetar(l, est);
      var sal = 1 - prog(t, l.fin - .22, .2), pg = PAGINAS[PAGINA_DE_LINEA[i]], aterriza = pg.t + (pg.dur || .45) * .85;
      l.palabras.forEach(function (w) {
        var tw0 = Math.max(w.t, aterriza), a = prog(t, tw0 - .04, .22);
        if (a <= 0) return;
        ctx.save(); ctx.globalAlpha = sal;
        if (w.clave) {
          w.letras.forEach(function (c, j) {
            var k = sube(t, tw0 - .04 + j * .045, .42);
            if (k <= 0) return;
            ctx.save(); ctx.translate(c.x, w.y); ctx.scale(1, Math.min(1.1, k)); ctx.translate(-c.x, -w.y);
            letraPapel(c.c, c.x, w.y, w.px, est.color, COL.nieve, Math.sin(j * 2.3 + i) * .05);
            ctx.restore();
          });
        } else {
          ctx.globalAlpha *= Math.min(1, a * 1.6);
          ctx.font = F_TEXTO; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = COL.tinta;
          ctx.fillText(w.texto, w.x, w.y + (1 - eOut(a)) * 10);
        }
        ctx.restore();
      });
    }
  }

  // ---------------------------------------------------------------- un cuadro completo
  var escena, ectx, PATRON_ESCENA;
  var CLAVES = [T.corazon1, T.regalaste1, T.lagrimas1, T.especial1, T.corazon2, T.regalaste2, T.lagrimas2, T.especial2];
  function pintarCuadro(t) {
    ctx = ectx;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    libro(t);
    // las fibras del papel sobre todo (todo es papel)
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = .7; ctx.fillStyle = PATRON_ESCENA; ctx.fillRect(0, 0, W, H); ctx.restore();
    ctx = real;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // cámara: un pulso suave con el ritmo y un leve vaivén (como si alguien tuviera el libro en la mesa)
    var empuje = 0;
    CLAVES.forEach(function (tc) { var a = t - tc; if (a > -.1 && a < 1.6) empuje = Math.max(empuje, a < .25 ? eOut(prog(a, -.1, .35)) : 1 - eInOut(prog(a, .25, 1.35))); });
    var z = 1.03 + .004 * golpe(t) + .03 * empuje, dx = Math.sin(t * .6) * 6, dy = Math.cos(t * .45) * 5 + 40 * empuje;
    ctx.save(); ctx.translate(W / 2 + dx, H / 2 + dy); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
    ctx.drawImage(escena, 0, 0); ctx.restore();
    ctx.drawImage(VINETA, 0, 0);
    var f = Math.floor(t * 12);
    ctx.save(); ctx.globalAlpha = .045; ctx.globalCompositeOperation = 'overlay';
    ctx.drawImage(GRANO[f % 4], -azar(f) * 60, -azar(f + 1) * 60, W + 80, H + 80); ctx.restore();
    var entra = 1 - prog(t, T_INI, .25);
    if (entra > 0) { ctx.fillStyle = 'rgba(0,0,0,' + entra + ')'; ctx.fillRect(0, 0, W, H); }
    var negro = prog(t, T_FIN - .6, .58);
    if (negro > 0) { ctx.fillStyle = 'rgba(0,0,0,' + negro + ')'; ctx.fillRect(0, 0, W, H); }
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
      lnkDescargar.href = urlVideo; lnkDescargar.download = 'last-christmas.' + ext; lnkDescargar.hidden = false;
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

  // ---------------------------------------------------------------- carga
  var fuentes = document.fonts ? ['italic 700 56px "Playfair Display"', 'italic 900 112px "Playfair Display"', 'italic 400 52px "Playfair Display"', '700 132px Fredoka', '700 46px Caveat']
    .map(function (f) { return document.fonts.load(f, 'La Navidad pasada CORAZÓN ÁÉÍÓÚÑ ¡! 0123456789'); }) : [];
  var cargaAudio = location.protocol === 'file:' ? Promise.resolve() : fetch(audio.getAttribute('src'))
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
    .then(function (b) { audio.src = URL.createObjectURL(b); }, function () {});
  Promise.all(fuentes.concat([cargaAudio])).then(function () {
    prepararTexturas();
    capa = lienzoNuevo(W, H); cctx = capa.getContext('2d');
    escena = lienzoNuevo(W, H); ectx = escena.getContext('2d');
    PATRON_ESCENA = ectx.createPattern(TEX_PAPEL, 'repeat');
    estado = 'portada';
    pintarCuadro(C(8, 3.4));
    btnVer.textContent = '▶ Ver el video'; btnVer.disabled = false; btnGrabar.disabled = false;
    window.__listo = true;
  }, function (err) {
    btnVer.textContent = 'Error al cargar'; aviso.textContent = err.message;
  });
})();
