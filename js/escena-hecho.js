// Escena "Hecho para ti" (LATIN MAFIA × Omar Apollo): "El gigante", impreso en risografía (tres tintas).
// Él es un gigante en una ciudad chiquita: "te quedé muy grande". Al principio la imagen se imprime por pasadas
// (amarillo, rosa, azul) con un rodillo de tinta; la cámara sube de la ventana de ella a la luna... y la luna es la
// linterna que el gigante trae colgando. Él la busca levantando techos; su ojo llena la ventana de ella y su yema deja
// en el vidrio una huella que se vuelve corazón; ella viaja en su palma y le da un beso que pinta el cielo de rosa;
// él cuelga la linterna en el cielo y le presta su bufanda (que a ella le queda de cobija); en el puente le tiende el
// brazo como puente; en un sube y baja él se encoge a su tamaño, el suéter gigante se queda vacío y se vuelve un globo
// que se los lleva sobre la ciudad. Al final la imagen se vuelve una hoja impresa: "1/1".
// Pensada primero para celular (vertical): el escenario mide 900x1600; en pantallas anchas se ve completo sobre la
// hoja de papel con sus marcas de corte. Cada dibujo es una imagen SVG que se pinta una vez; lo que se mueve son capas
// (transform/opacity). Los personajes son muñecos articulados (cinemática inversa para las manos) a cualquier escala.
(function () {
  var escena = document.getElementById('escena-hecho');
  var audio = document.getElementById('bg-music');
  var D = window.HechoRiso;
  if (!escena || !audio || !D) return;
  var T = D.T, f = D.f, forma = D.forma, suave = D.suave, poli = D.poli, rect = D.rect, ovalo = D.ovalo, trazo = D.trazo;
  var B0 = 35.19, BEAT = 60 / 96; // 96 golpes por minuto, medido del audio
  var NS = 'http://www.w3.org/2000/svg';

  var construida = false, activa = false, corriendo = false, u = 1;
  var escenario, impresion, planos = [], subs, rodillos = {}, grano, final = {};

  // ---------------------------------------------------------------- utilidades
  function el(tag, clase, html, padre) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (html) e.innerHTML = html;
    (padre || escena).appendChild(e);
    return e;
  }
  function urlSvg(vb, contenido, placas) {
    return URL.createObjectURL(new Blob(['<svg xmlns="' + NS + '" viewBox="' + vb.join(' ') + '" preserveAspectRatio="none">' + D.revelar(contenido, placas) + '</svg>'], { type: 'image/svg+xml' }));
  }
  function ubicar(d, bb) { d.style.cssText += ';--x:' + f(bb[0]) + ';--y:' + f(bb[1]) + ';--w:' + f(bb[2]) + ';--h:' + f(bb[3]); return d; }
  // una capa: imagen SVG (en coordenadas bb) que se acomoda en el padre a escala k
  function capa(clase, bb, contenido, padre, k, placas) {
    k = k || 1;
    var d = ubicar(el('div', 'hp-capa ' + (clase || ''), '', padre), [bb[0] * k, bb[1] * k, bb[2] * k, bb[3] * k]);
    var im = document.createElement('img');
    im.alt = '';
    im.decoding = 'async';
    im.draggable = false;
    im.src = urlSvg(bb, contenido, placas);
    d.appendChild(im);
    return d;
  }
  function pieza(padre, clase, p, k) { return capa(clase, p.bb, p.svg, padre, k); }
  function lugar(e, x, y) { e.style.left = 'calc(' + f(x) + ' * var(--u))'; e.style.top = 'calc(' + f(y) + ' * var(--u))'; return e; }
  function grupo(padre, clase, x, y) { return lugar(el('div', 'hp-g ' + (clase || ''), '', padre), x || 0, y || 0); }
  function entre(t, a, b) { return t >= a && t < b; }
  function lim(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function suav(x) { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }
  function mezcla(a, b, k) { return a + (b - a) * k; }
  function rampa(t, a, b) { return suav((t - a) / (b - a)); }
  function mostrar(e, on) { var v = on ? '1' : '0'; if (e._o !== v) { e.style.opacity = v; e._o = v; } }
  function opac(e, v) { v = (+v).toFixed(3); if (e._o !== v) { e.style.opacity = v; e._o = v; } }
  function ponerEn(e, p, rot, esc) {
    var v = 'translate(' + f(p[0] * u) + 'px,' + f(p[1] * u) + 'px)' + (rot ? ' rotate(' + rot.toFixed(2) + 'deg)' : '') + (esc != null && esc !== 1 ? ' scale(' + esc.toFixed(4) + ')' : '');
    if (e._t !== v) { e.style.transform = v; e._t = v; }
  }
  function clase(e, c, on) { on = !!on; if (!e._c) e._c = {}; if (e._c[c] !== on) { e.classList.toggle(c, on); e._c[c] = on; } }
  // interpola llaves [[t, a, b, ...], ...] con suavizado en cada tramo
  function interpola(K, t) {
    if (t <= K[0][0]) return K[0].slice(1);
    for (var i = 0; i < K.length - 1; i++) {
      if (t < K[i + 1][0]) {
        var k = suav((t - K[i][0]) / (K[i + 1][0] - K[i][0]));
        return K[i].slice(1).map(function (v, n) { return mezcla(v, K[i + 1][n + 1], k); });
      }
    }
    return K[K.length - 1].slice(1);
  }
  var R = 180 / Math.PI;

  // ---------------------------------------------------------------- planos (tomas) y cortinillas de rodillo
  // Cada plano tiene sus capas con paralaje (f) y su cámara. Entra con el rodillo: se destapa de arriba hacia abajo.
  function crearPlano(id, cortina, tinta) {
    var raiz = el('div', 'hp-plano hp-plano-' + id, '', impresion);
    var dentro = el('div', 'hp-plano-in', '', raiz);
    var pl = { id: id, cortina: cortina, tinta: tinta, raiz: raiz, dentro: dentro, capas: [], cam: [[0, 450, 800, 1]], visible: null };
    pl.capa = function (fac) { var e = el('div', 'hp-cam', '', dentro); pl.capas.push({ e: e, f: fac }); return e; };
    planos.push(pl);
    return pl;
  }
  function crearCortina(padre, clase) { var r = el('div', 'hp-cortina ' + (clase || ''), '', padre); return { raiz: r, dentro: el('div', 'hp-cortina-in', '', r) }; }
  function ponerCortina(c, k) {
    var a = k >= 1 ? 'none' : 'translateY(' + f((k - 1) * 1600 * u) + 'px)', b = k >= 1 ? 'none' : 'translateY(' + f((1 - k) * 1600 * u) + 'px)';
    if (c.raiz._t !== a) { c.raiz.style.transform = a; c.raiz._t = a; }
    if (c.dentro._t !== b) { c.dentro.style.transform = b; c.dentro._t = b; }
  }
  function camara(pl, t) { return typeof pl.cam === 'function' ? pl.cam(t) : interpola(pl.cam, t); }
  function ponerCamara(pl, c, dx, dy) {
    pl.capas.forEach(function (L) {
      var ex = c[0] * L.f + 450 * (1 - L.f) + dx * (1 - L.f) * 2, ey = c[1] * L.f + 800 * (1 - L.f) + dy * (1 - L.f) * 2;
      var v = 'translate(' + f(450 * u) + 'px,' + f(800 * u) + 'px) scale(' + c[2].toFixed(4) + ') translate(' + f(-ex * u) + 'px,' + f(-ey * u) + 'px)';
      if (L.e._t !== v) { L.e.style.transform = v; L.e._t = v; }
    });
  }
  // dónde cae en pantalla (coordenadas del escenario) un punto de una capa con paralaje f
  function enPantalla(c, fac, x, y) {
    var ex = c[0] * fac + 450 * (1 - fac), ey = c[1] * fac + 800 * (1 - fac);
    return [(x - ex) * c[2] + 450, (y - ey) * c[2] + 800];
  }
  function suaveCortina(k) { return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

  // ---------------------------------------------------------------- los muñecos articulados (a cualquier escala K)
  function armarPersona(quien, K, padre, op) {
    op = op || {};
    var E = quien === 'el' ? D.EL : D.ELLA, p = { quien: quien, E: E, K: K, j: {}, ang: {}, props: {}, paso: 0, amp: 0, mira: 0 };
    D.escalar(K);
    var raiz = el('div', 'hp-p hp-' + quien, '', padre), cuerpo = el('div', 'hp-cuerpo', '', raiz);
    raiz.style.setProperty('--pd', (-Math.random() * 5).toFixed(2) + 's');
    p.raiz = raiz; p.cuerpo = cuerpo;
    function junta(pad, x, y, nombre) { var j = lugar(el('div', 'hp-j' + (nombre ? ' j-' + nombre : ''), '', pad), x * K, y * K); if (nombre) p.j[nombre] = j; return j; }
    function pz(pad, c, pi) { return capa(c, pi.bb, pi.svg, pad, K); }
    var cAtras = junta(cuerpo, 0, E.cuello, 'cuelloAtras');
    pz(cAtras, 'pelo-atras', D.peloAtras(E));
    if (!op.sinPiernas) {
      ['A', 'B'].forEach(function (lado, i) {
        var sx = i ? 1 : -1;
        var cad = junta(cuerpo, sx * E.cadera, -212, 'cad' + lado);
        pz(cad, 'muslo', D.muslo(E));
        var rod = junta(cad, 0, 102, 'rod' + lado);
        pz(rod, 'espinilla', D.espinilla(E));
        var tob = junta(rod, 0, 92, 'tob' + lado);
        pz(tob, 'pie', D.pie(E, sx));
      });
      pz(cuerpo, 'piernas-sentado', D.piernasSentado(E));
    }
    if (quien === 'el') {
      pz(cuerpo, 'torso ropa-sueter', D.torso(E, 'sueter'));
      pz(cuerpo, 'torso ropa-camiseta', D.torso(E, 'camiseta'));
    } else pz(cuerpo, 'torso', D.torso(E));
    var cu = junta(cuerpo, 0, E.cuello, 'cuello');
    pz(cu, 'cara', D.cabeza(E));
    var ras = el('div', 'hp-rasgos', '', cu);
    p.rasgos = ras;
    ['normal', 'cerrados', 'risa', 'triste', 'o'].forEach(function (v) { pz(ras, 'r r-' + v, D.rasgos(E, v)); });
    pz(ras, 'parpados', D.parpados(E));
    pz(ras, 'chapas', D.chapas(E));
    if (quien === 'ella') pz(ras, 'lentes', D.lentes(E));
    pz(cu, 'pelo-frente', D.peloFrente(E));
    if (quien === 'el') pz(cuerpo, 'bufanda', D.bufandaCuello(E));
    ['A', 'B'].forEach(function (lado, i) {
      var sx = i ? 1 : -1;
      var hom = junta(cuerpo, sx * E.hombro, -352, 'hom' + lado);
      if (quien === 'el') { pz(hom, 'brazo ropa-sueter', D.brazo(E, 'sueter')); pz(hom, 'brazo ropa-camiseta', D.brazo(E, 'camiseta')); }
      else pz(hom, 'brazo', D.brazo(E, 'cardigan'));
      var codo = junta(hom, 0, E.largos[0], 'codo' + lado);
      if (quien === 'el') { pz(codo, 'antebrazo ropa-sueter', D.antebrazo(E, 'sueter')); pz(codo, 'antebrazo ropa-camiseta', D.antebrazo(E, 'camiseta')); }
      else pz(codo, 'antebrazo', D.antebrazo(E, 'cardigan'));
      var mun = junta(codo, 0, E.largos[1], 'mun' + lado);
      pz(mun, 'mano', D.mano(E, -sx));
      var pr = el('div', 'hp-props', '', mun);
      lugar(pr, 0, 16 * K);
      p['props' + lado] = pr;
    });
    D.escalar(1);
    ['homA', 'codoA', 'homB', 'codoB', 'cadA', 'rodA', 'cadB', 'rodB', 'tobA', 'tobB', 'cuello', 'cuerpo', 'propsA', 'propsB'].forEach(function (k) { p.ang[k] = 0; });
    p.mundo = { x: 0, y: 0, rot: 0, esc: 1 };
    return p;
  }
  function ik(sx, sy, tx, ty, L1, L2, signo) {
    var dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy);
    d = lim(d, Math.abs(L1 - L2) + 1, L1 + L2 - .5);
    var a = Math.atan2(dy, dx), c = lim((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
    var a1 = a + signo * Math.acos(c), ex = sx + Math.cos(a1) * L1, ey = sy + Math.sin(a1) * L1;
    var a2 = Math.atan2(ty - ey, tx - ex);
    return [a1 * R - 90, (a2 - a1) * R];
  }
  // pose: { A, B: destino de cada mano (coordenadas del muñeco: pies en 0,0), sA, sB, cara, mira, cuello, cuerpo, clases }
  function pose(extra) {
    var po = { A: [-50, -190], B: [50, -190], sA: 1, sB: -1, cara: 'normal', mira: 0, cuello: 0, cuerpo: 0, clases: '' };
    for (var k in extra) po[k] = extra[k];
    return po;
  }
  function aplicarPersona(p, po, pos, dt, salto) {
    var E = p.E, L = E.largos;
    var a = ik(-E.hombro, -352, po.A[0], po.A[1], L[0], L[1], po.sA);
    var b = ik(E.hombro, -352, po.B[0], po.B[1], L[0], L[1], po.sB);
    var obj = { homA: a[0], codoA: a[1], homB: b[0], codoB: b[1], cuello: po.cuello, cuerpo: po.cuerpo };
    // caminar: las piernas se balancean según lo que avanza
    var vx = p.ultX == null ? 0 : (pos.x - p.ultX) / Math.max(dt, .001) / (p.K * (pos.esc || 1));
    p.ultX = pos.x;
    var camina = Math.abs(vx) > 22 && !salto && !po.quieto;
    if (camina) p.paso += Math.abs(vx) * dt / 34;
    p.amp = mezcla(p.amp, camina ? 1 : 0, salto ? 1 : 1 - Math.exp(-dt * 8));
    var sw = Math.sin(p.paso) * 16 * p.amp;
    obj.cadA = sw; obj.cadB = -sw;
    obj.rodA = Math.max(0, Math.sin(p.paso)) * -22 * p.amp; obj.rodB = Math.max(0, -Math.sin(p.paso)) * 22 * p.amp;
    obj.tobA = -obj.cadA - obj.rodA; obj.tobB = -obj.cadB - obj.rodB;
    var k = salto ? 1 : 1 - Math.exp(-dt * (po.rapido ? 9 : 5.5));
    for (var n in obj) {
      var cur = p.ang[n], dest = obj[n];
      if (n.indexOf('hom') === 0 || n.indexOf('codo') === 0) { while (dest - cur > 180) dest -= 360; while (dest - cur < -180) dest += 360; }
      p.ang[n] = (n.indexOf('cad') === 0 || n.indexOf('rod') === 0 || n.indexOf('tob') === 0) ? dest : cur + (dest - cur) * k;
    }
    p.ang.propsA = -(p.ang.homA + p.ang.codoA) - p.ang.cuerpo;
    p.ang.propsB = -(p.ang.homB + p.ang.codoB) - p.ang.cuerpo;
    ['homA', 'codoA', 'homB', 'codoB', 'cadA', 'rodA', 'cadB', 'rodB', 'tobA', 'tobB', 'cuello'].forEach(function (n) {
      var js = n === 'cuello' ? [p.j.cuello, p.j.cuelloAtras] : [p.j[n]];
      var v = 'rotate(' + p.ang[n].toFixed(2) + 'deg)';
      js.forEach(function (e) { if (e && e._t !== v) { e.style.transform = v; e._t = v; } });
    });
    ['propsA', 'propsB'].forEach(function (n) { var v = 'rotate(' + p.ang[n].toFixed(2) + 'deg)'; if (p[n]._t !== v) { p[n].style.transform = v; p[n]._t = v; } });
    var rot = (pos.rot || 0) + p.ang.cuerpo, esc = pos.esc || 1;
    var tr = 'translate(' + f(pos.x * u) + 'px,' + f(pos.y * u) + 'px) rotate(' + rot.toFixed(2) + 'deg)' + (esc !== 1 ? ' scale(' + esc.toFixed(4) + ')' : '');
    if (p.raiz._t !== tr) { p.raiz.style.transform = tr; p.raiz._t = tr; }
    p.mira = mezcla(p.mira, po.mira, salto ? 1 : 1 - Math.exp(-dt * 4));
    var mr = 'translateX(' + f(p.mira * 4.5 * p.K * u) + 'px)';
    if (p.rasgos._t !== mr) { p.rasgos.style.transform = mr; p.rasgos._t = mr; }
    var c = 'hp-p hp-' + p.quien + ' cara-' + po.cara + (po.clases ? ' ' + po.clases : '') + (camina ? ' camina' : '');
    if (p.raiz._c !== c) { p.raiz.className = c; p.raiz._c = c; }
    p.mundo = { x: pos.x, y: pos.y, rot: rot, esc: esc };
    return p;
  }
  // de coordenadas del muñeco (pies en 0,0, sin escala) al mundo de su capa, y al revés
  function aMundo(p, x, y) {
    var m = p.mundo, a = m.rot / R, s = p.K * m.esc;
    x *= s; y *= s;
    return [m.x + x * Math.cos(a) - y * Math.sin(a), m.y + x * Math.sin(a) + y * Math.cos(a)];
  }
  function aLocal(p, X, Y, pos) {
    var m = pos || p.mundo, a = -(m.rot || 0) / R, s = p.K * (m.esc || 1), dx = X - m.x, dy = Y - m.y;
    return [(dx * Math.cos(a) - dy * Math.sin(a)) / s, (dx * Math.sin(a) + dy * Math.cos(a)) / s];
  }
  function manoMundo(p, lado) {
    var E = p.E, L = E.largos, sx = lado === 'A' ? -1 : 1, c = p.ang.cuerpo;
    var a1 = (p.ang['hom' + lado] + 90) / R, a2 = (p.ang['hom' + lado] + p.ang['codo' + lado] + 90) / R;
    var x = sx * E.hombro + Math.cos(a1) * L[0] + Math.cos(a2) * (L[1] + 16), y = -352 + Math.sin(a1) * L[0] + Math.sin(a2) * (L[1] + 16);
    return aMundo(p, x, y);
  }
  // un punto de la cara (coordenadas de la cabeza: cuello en 0,0) en el mundo, siguiendo la inclinación del cuello
  function caraMundo(p, x, y) {
    var a = p.ang.cuello / R;
    return aMundo(p, x * Math.cos(a) - y * Math.sin(a), p.E.cuello + x * Math.sin(a) + y * Math.cos(a));
  }

  // ---------------------------------------------------------------- dibujos que se repiten
  function edificioElla(x, top, w, base, op) {
    op = op || {};
    var s = '', fach = T(.08, .66, .32), orilla = T(.35, .9, .5), luz = T(0, .2, .95), apag = T(1, .72, .2);
    s += forma(rect(x, top, w, base - top), fach);
    s += forma(rect(x - 10, top - 18, w + 20, 22), orilla);
    var t = '';
    for (var yy = top + 30; yy < base; yy += 26) t += 'M' + f(x + 4) + ' ' + f(yy) + 'H' + f(x + w - 4);
    s += '<path d="' + t + '" stroke="' + T(.15, .78, .38) + '" stroke-width="2.2" opacity=".6"/>';
    var filas = Math.floor((base - top - 40) / 120);
    for (var j = 0; j < filas; j++) {
      for (var i = 0; i < 2; i++) {
        var vx = x + w * (i ? .62 : .14), vy = top + 50 + j * 120, vw = w * .24, vh = 74;
        if (op.ventana && j === op.ventana[1] && i === op.ventana[0]) continue;
        s += forma(rect(vx - 5, vy - 5, vw + 10, vh + 10), orilla, { reg: false });
        s += '<path d="' + rect(vx, vy, vw, vh) + '" fill="' + ((i + j) % 3 === 1 ? luz : apag) + '"/>';
        s += trazo('M' + f(vx + vw / 2) + ' ' + f(vy) + 'V' + f(vy + vh), orilla, 3);
      }
    }
    return s;
  }
  function ventanaElla(vx, vy, vw, vh, k) {
    // la ventana de ella prendida, con ella leyendo adentro (de medio cuerpo, chiquita)
    var s = '', orilla = T(.35, .9, .5);
    s += forma(rect(vx - 8, vy - 8, vw + 16, vh + 16), orilla);
    s += '<path d="' + rect(vx, vy, vw, vh) + '" fill="' + T(0, .2, .85) + '"/>';
    var fig = '';
    D.escalar(k);
    fig += D.peloAtras(D.ELLA).svg.replace(/^/, '<g transform="translate(0 -376)">') + '</g>';
    fig += D.torso(D.ELLA).svg;
    fig += '<g transform="translate(0 -376)">' + D.cabeza(D.ELLA).svg + D.rasgos(D.ELLA, 'cerrados').svg + D.lentes(D.ELLA).svg + D.peloFrente(D.ELLA).svg + '</g>';
    fig += forma(poli([[-60, -300], [0, -290], [60, -300], [56, -236], [0, -228], [-56, -236]]), T(.2, .9, .2));
    D.escalar(1);
    s += D.recorte(rect(vx, vy, vw, vh), '<g transform="translate(' + f(vx + vw * .5) + ' ' + f(vy + vh + 230 * k) + ') scale(' + k + ')">' + fig + '</g>');
    s += forma(poli([[vx, vy], [vx + vw * .26, vy], [vx + vw * .12, vy + vh * .5], [vx + vw * .18, vy + vh], [vx, vy + vh]]), T(0, .6, .1), { reg: false });
    s += forma(poli([[vx + vw, vy], [vx + vw * .74, vy], [vx + vw * .88, vy + vh * .5], [vx + vw * .82, vy + vh], [vx + vw, vy + vh]]), T(0, .6, .1), { reg: false });
    s += forma(rect(vx - 14, vy + vh, vw + 28, 12), orilla);
    return s;
  }
  function nubes(lista, tok, tokS) { return lista.map(function (n, i) { return D.nube(n[0], n[1], n[2], n[3], tok, tokS, 30 + i); }).join(''); }
  var NUBE = T(.52, .42, 0), NUBE_S = T(.72, .55, 0), CIELO = T(1, .5, 0), CIELO_C = T(.78, .32, 0);

  // ======================================================================= PLANO 1: la ciudad y la luna (0 – 33.9)
  var P1 = {};
  function planoCiudad() {
    var pl = crearPlano('ciudad', null, null);
    var cCielo = pl.capa(.25), cLejos = pl.capa(.5), cGig = pl.capa(.7), cMedio = pl.capa(.9), cCiudad = pl.capa(1), cFrente = pl.capa(1.15), cTit = pl.capa(.55);
    var lamina = []; // lo que se ve en el primer cuadro, para imprimirlo por pasadas
    function cp(c, bb, s, padre) { lamina.push(s); return capa(c, bb, s, padre); }
    cp('', [-300, -1300, 1500, 3100], D.cielo([-300, -1300, 1500, 3100], CIELO, [.8, CIELO_C], 11, 230), cCielo);
    cp('', [-200, 1100, 1300, 600], D.fila({ x0: -200, x1: 1100, base: 1430, h: [110, 290], w: [50, 130], tonos: [T(.95, .66, .1)], techos: [T(1, .78, .2)], prob: .22, vw: 8, vh: 11, px: 17, py: 22, semilla: 4, gap: [0, 3] }).svg, cLejos);
    // el gigante detrás del banco de nubes; la linterna (la luna) le cuelga de la mano
    P1.el = armarPersona('el', 4, cGig, { sinPiernas: true });
    var banco = nubes([[-150, -1190, 520, 150], [280, -1215, 560, 170], [760, -1180, 560, 140], [1100, -1200, 400, 150]], NUBE, null);
    banco += '<path d="' + rect(-400, -1130, 1700, 1180) + '" fill="' + NUBE + '"/>';
    banco += D.semitono(-400, -1100, 1700, 420, T(.62, .3, 0), 16, 3.6, .3);
    // capas de nubes adentro del banco: al subir la cámara se ven pasar
    [[-880, 0], [-600, 180], [-330, 60], [-60, 240]].forEach(function (r, n) {
      var fila = [];
      for (var x = -380 + r[1]; x < 1400; x += 430) fila.push([x, r[0], 380 + (n % 2) * 60, 110]);
      banco += nubes(fila, T(.4, .32, 0), NUBE_S);
    });
    banco += nubes([[-120, 60, 520, 130], [330, 80, 480, 120], [820, 50, 560, 140], [1180, 70, 360, 120]], NUBE, NUBE_S);
    cp('', [-420, -1420, 1760, 1640], banco, cGig);
    P1.pivote = [690, -1350];
    P1.luna = grupo(cGig, 'hp-pendulo', P1.pivote[0], P1.pivote[1]);
    var largo = 1680, r = 96;
    var lun = '<path d="M0 0 V' + f(largo - r * 1.3) + '" stroke="' + T(0, .2, .75) + '" stroke-width="4"/>' + '<g transform="translate(0 ' + largo + ')">' + D.brillo(330).svg + D.linterna(r).svg + '</g>';
    capa('', [-340, -10, 680, largo + 350], lun, P1.luna);
    lamina.push('<g transform="translate(' + P1.pivote[0] + ' ' + P1.pivote[1] + ')">' + lun + '</g>');
    cp('', [-300, -1000, 1500, 1400], nubes([[120, -760, 300, 90], [760, -560, 360, 100], [300, -260, 260, 80], [820, 90, 280, 80], [-40, 210, 300, 90]], NUBE, NUBE_S), cMedio);
    // la ciudad
    var c = '';
    c += D.fila({ x0: -140, x1: 1060, base: 1430, h: [200, 380], w: [90, 170], tonos: [T(.72, .55, 0), T(.86, .42, 0), T(.62, .7, .05)], techos: [T(.92, .72, .05)], prob: .32, semilla: 21 }).svg;
    [[-30, 1440, 60], [260, 1446, 50], [600, 1440, 64], [880, 1444, 54]].forEach(function (a) { c += D.arbol(a[0], a[1], a[2], T(.75, .05, .78)); });
    c += D.fila({ x0: 380, x1: 1060, base: 1540, h: [150, 300], w: [100, 180], tonos: [T(.5, .82, .12), T(.78, .62, .1)], techos: [T(1, .8, .25)], prob: .45, semilla: 22 }).svg;
    c += edificioElla(110, 1040, 300, 1700, { ventana: [0, 0] });
    c += ventanaElla(150, 1092, 112, 120, .2);
    c += D.gato(1.1).svg.replace(/^/, '<g transform="translate(360 1022)">') + '</g>';
    c += D.fila({ x0: -160, x1: 1080, base: 1700, h: [110, 230], w: [110, 200], tonos: [T(.9, .82, .2), T(1, .6, .15)], techos: [T(1, .9, .35)], prob: .5, semilla: 23, gap: [0, 6] }).svg;
    c += D.farol(470, 1700, 220) + D.farol(780, 1700, 200);
    cp('', [-200, 640, 1300, 1100], c, cCiudad);
    capa('', [-300, -1900, 1500, 1400], nubes([[80, -1600, 380, 110], [720, -1300, 420, 120], [200, -900, 300, 90], [880, -700, 260, 80]], NUBE, NUBE_S), cFrente);
    // el título impreso en el cielo (dos placas que se acomodan)
    P1.titulo = lugar(el('div', 'hp-titulo', '<h1><span class="pr">Hecho<br>para ti</span><span class="pa">Hecho<br>para ti</span></h1><p><span class="pr">LATIN MAFIA × Omar Apollo</span><span class="pa">LATIN MAFIA × Omar Apollo</span></p>', cTit), 450, 640);
    // la hoja en blanco y las tres pasadas (amarillo, rosa, azul) del primer cuadro
    P1.hoja = el('div', 'hp-hoja', '', pl.dentro);
    P1.pasadas = ['y', 'yr', 'yra'].map(function (pls) {
      var c2 = crearCortina(pl.dentro, 'hp-pasada');
      capa('hp-placa', [0, 0, 900, 1600], lamina.join(''), c2.dentro, 1, pls);
      return c2;
    });
    pl.cam = [[0, 450, 800, 1], [12.0, 450, 800, 1], [31.0, 450, -2200, .96], [999, 450, -2200, .96]];
    pl.cuadro = function (t, dt, salto, c) {
      // pasadas de impresión
      var PAS = [[1.0, 3.4], [3.9, 6.3], [6.8, 9.2]], rod = null;
      P1.pasadas.forEach(function (ps, i) {
        var k = suaveCortina(lim((t - PAS[i][0]) / (PAS[i][1] - PAS[i][0]), 0, 1));
        ponerCortina(ps, k);
        if (k > 0 && k < 1) rod = [['amarillo', 'rosa', 'azul'][i], k];
        mostrar(ps.raiz, t < 9.6);
      });
      mostrar(P1.hoja, t < 9.6);
      clase(P1.titulo, 'on', t >= 9.3 && t < 14.6);
      // el gigante: sostiene el hilo de la luna y busca con la mirada
      var el1 = P1.el, raiz = { x: 330, y: 300, rot: 0, esc: 1 };
      var h = aLocal(el1, P1.pivote[0], P1.pivote[1] + 6, raiz);
      var bus = rampa(t, 29, 31.5);
      aplicarPersona(el1, pose({ A: [-40, -150], B: h, sB: 1, cara: t > 31.5 ? (Math.sin(t * 1.3) > .6 ? 'o' : 'normal') : 'normal', mira: mezcla(-.4, Math.sin(t * 1.1) * .9, bus), cuello: mezcla(6, Math.sin(t * .8) * 7, bus) }), raiz, dt, salto);
      var sw = rampa(t, 12, 16) * Math.sin((t - 12) * .8) * 1.8;
      ponerEn(P1.luna, [0, 0], sw);
      return rod;
    };
    return pl;
  }

  // ======================================================================= PLANO 2: busca entre los techos (33 – 53.1)
  var P2 = {};
  function planoBusca() {
    var pl = crearPlano('busca', [33.0, 33.9], 'azul');
    var cCielo = pl.capa(.3), cLejos = pl.capa(.55), cAtras = pl.capa(.85), cGig = pl.capa(.92), cFrente = pl.capa(1), cVenda = pl.capa(.96), cPrimer = pl.capa(1.12);
    capa('', [-300, -400, 1500, 2200], D.cielo([-300, -400, 1500, 2200], CIELO, [.7, CIELO_C], 12, 150), cCielo);
    capa('', [-200, 900, 1300, 500], D.fila({ x0: -200, x1: 1100, base: 1250, h: [90, 230], w: [50, 120], tonos: [T(.95, .66, .1)], techos: [T(1, .78, .2)], prob: .2, vw: 8, vh: 11, px: 16, py: 22, semilla: 31, gap: [0, 3] }).svg, cLejos);
    capa('', [-200, 820, 1300, 600], D.fila({ x0: -160, x1: 1060, base: 1320, h: [180, 330], w: [90, 160], tonos: [T(.72, .55, 0), T(.86, .42, 0)], techos: [T(.92, .72, .05)], prob: .3, semilla: 32 }).svg, cAtras);
    // la casa de al lado: su techo se levanta (bisagra a la derecha) y adentro hay un gato
    var casa = '';
    casa += forma(rect(640, 1060, 230, 380), T(.55, .8, .1));
    casa += '<path d="' + rect(660, 1066, 190, 60) + '" fill="' + T(0, .25, .9) + '"/>' + D.gato(1.3).svg.replace(/^/, '<g transform="translate(740 1126)">') + '</g>';
    casa += forma(rect(640, 1120, 230, 14), T(1, .8, .25));
    [[668, 1170], [760, 1170], [668, 1270], [760, 1270]].forEach(function (v, i) { casa += '<path d="' + rect(v[0], v[1], 54, 70) + '" fill="' + (i === 1 ? T(0, .22, 1) : T(1, .72, .2)) + '"/>'; });
    capa('', [600, 1000, 300, 460], casa, cGig);
    P2.techo = grupo(cGig, 'hp-techo', 880, 1064);
    capa('', [-260, -110, 280, 120], forma(poli([[-250, 0], [-115, -92], [12, 0]]), T(.85, .9, .25)) + D.trazo('M-230 -6 L-118 -84 L-6 -6', T(1, 1, .4), 3), P2.techo);
    P2.el = armarPersona('el', 2.1, cGig, { sinPiernas: true });
    // la linterna en la mano, y luego puesta en un techo
    P2.linMano = grupo(P2.el.propsA, 'hp-linterna-mano', 0, 0);
    D.escalar(2.1);
    var lin = D.brillo(150).svg + '<g transform="translate(0 64)">' + D.linterna(40).svg + '</g>';
    D.escalar(1);
    capa('', [-160, -160, 320, 330], lin, P2.linMano, 2.1);
    P2.linTecho = grupo(cGig, 'hp-linterna-techo', 236, 1150);
    capa('', [-160, -160, 320, 330], lin, P2.linTecho, 2.1);
    capa('', [-200, 1000, 1300, 700], D.fila({ x0: -150, x1: 1070, base: 1640, h: [260, 420], w: [120, 210], tonos: [T(.5, .82, .12), T(.8, .62, .1), T(.25, .9, .3)], techos: [T(1, .8, .25)], prob: .48, semilla: 33, gap: [0, 6] }).svg + D.farol(560, 1640, 230), cFrente);
    P2.avion = grupo(cFrente, 'hp-avion', 170, 1330);
    capa('', [-60, -20, 120, 50], D.avion(90).svg, P2.avion);
    // la nube que le tapa los ojos (ciego como Stevie Wonder)
    P2.venda = grupo(cVenda, 'hp-venda', 0, 0);
    capa('', [-340, -80, 680, 160], D.nube(0, 0, 640, 120, T(.4, .3, 0), T(.6, .45, 0), 77), P2.venda);
    capa('', [-200, 1280, 1300, 400], forma(rect(-120, 1440, 220, 260), T(1, .85, .4)) + forma(rect(-140, 1420, 260, 28), T(1, .9, .5)) + forma(rect(830, 1400, 40, 300), T(1, .85, .4)) + trazo('M780 1400 L920 1400 M800 1380 L900 1380', T(1, .85, .4), 6), cPrimer);
    pl.cam = [[33, 450, 830, 1], [52, 450, 770, 1.04], [999, 450, 770, 1.04]];
    pl.cuadro = function (t, dt, salto) {
      var p = P2.el, baja = rampa(t, 43.2, 45.6) * 70;
      var raiz = { x: 440, y: 1700 + baja, rot: 0, esc: 1 };
      // el techo se abre: la orilla izquierda sube girando en la bisagra
      var ab = rampa(t, 38.3, 39.5) * (1 - rampa(t, 40.5, 41.6)), ang = 52 * ab;
      ponerEn(P2.techo, [0, 0], ang);
      var a = ang / R, orilla = [880 + Math.cos(a) * -250 - Math.sin(a) * -4, 1064 + Math.sin(a) * -250 + Math.cos(a) * -4];
      var po = { cara: 'normal', mira: 0, cuello: 0, cuerpo: 0, clases: '' };
      // la linterna busca de un lado a otro
      var bx = Math.sin(t * .9) * 60, by = Math.cos(t * 1.3) * 22;
      po.A = [-150 + bx, -360 + by]; po.sA = -1;
      po.B = [70, -200]; po.sB = -1;
      po.mira = lim((bx - 20) / 60, -1, 1); po.cuello = Math.sin(t * .9) * 5;
      if (entre(t, 37.6, 41.8)) {
        var kB = rampa(t, 37.6, 38.3) * (1 - rampa(t, 41.0, 41.8));
        var o = aLocal(p, orilla[0], orilla[1], raiz);
        po.B = [mezcla(70, o[0], kB), mezcla(-200, o[1], kB)]; po.sB = 1;
        po.mira = mezcla(po.mira, 1, kB); po.cuello = mezcla(po.cuello, -9, kB);
        if (entre(t, 39.0, 40.6)) po.cara = 'o';
      }
      if (t >= 41.9) {
        var kA = rampa(t, 41.9, 43.0), pt = aLocal(p, 236, 1150 - 34, raiz);
        po.A = [mezcla(po.A[0], pt[0], kA), mezcla(po.A[1], pt[1], kA)];
        if (t >= 43.0) { po.A = [-60, -230]; po.sA = 1; po.B = [40, -230]; }
        po.mira = mezcla(po.mira, -.3, kA); po.cuello = mezcla(po.cuello, 10, rampa(t, 43, 45)); po.cara = t >= 43.4 ? 'triste' : 'normal';
      }
      var vendaK = rampa(t, 47.3, 48.6) * (1 - rampa(t, 50.3, 51.5));
      if (t >= 47.3) { po.cara = vendaK > .5 ? 'risa' : po.cara; po.cuello = 10 * (1 - rampa(t, 47.3, 48.6)) + Math.sin(t * 2.4) * 5 * vendaK; po.mira = 0; }
      if (t >= 50.2) { po.cara = 'o'; po.cuello = mezcla(po.cuello, 0, rampa(t, 50.2, 51)); po.mira = 0; }
      aplicarPersona(p, pose(po), raiz, dt, salto);
      mostrar(P2.linMano, t < 43.0);
      mostrar(P2.linTecho, t >= 43.0);
      // la venda de nube
      var ojos = caraMundo(p, 0, -76);
      ponerEn(P2.venda, [mezcla(-700, ojos[0], rampa(t, 47.3, 48.6)) + rampa(t, 50.3, 51.5) * 1100, ojos[1] + 2]);
      // el avioncito sale de una ventana y se le para en la nariz
      var nariz = caraMundo(p, 2, -52), kv = rampa(t, 50.0, 51.7);
      var ini = [170, 1330], bx2 = mezcla(ini[0], nariz[0], kv), by2 = mezcla(ini[1], nariz[1], kv) - Math.sin(kv * Math.PI) * 260;
      mostrar(P2.avion, t >= 49.9);
      ponerEn(P2.avion, [bx2 - 170, by2 - 1330], kv < 1 ? -20 + kv * 30 + Math.sin(t * 6) * 4 : 6);
    };
    return pl;
  }

  // ======================================================================= PLANO 3: el ojo en la ventana (52.2 – 68.1)
  var P3 = {};
  var VEN = [310, 240, 490, 820]; // x, y, ancho, alto de la ventana
  function planoVentana() {
    var pl = crearPlano('ventana', [52.2, 53.1], 'rosa');
    var cFuera = pl.capa(.35), cOjo = pl.capa(.6), cYema = pl.capa(.64), cVidrio = pl.capa(1), cCuarto = pl.capa(1), cElla = pl.capa(1), cDibujo = pl.capa(1);
    capa('', [0, -200, 1100, 1700], D.cielo([0, -200, 1100, 1700], CIELO, [.66, CIELO_C], 41, 110) + D.fila({ x0: 0, x1: 1100, base: 1300, h: [120, 260], w: [60, 130], tonos: [T(.9, .62, .1)], techos: [T(1, .78, .2)], prob: .3, vw: 9, vh: 12, px: 18, py: 24, semilla: 42 }).svg, cFuera);
    // el ojo (piel con hueco, blanco, iris, párpado)
    P3.ojo = grupo(cOjo, 'hp-ojo', 560, 600);
    pieza(P3.ojo, '', D.ojoBlanco(), .82);
    P3.iris = grupo(P3.ojo, 'hp-iris', 0, 0);
    pieza(P3.iris, '', D.ojoIris(), .82);
    P3.parpado = grupo(P3.ojo, 'hp-parpado-ojo', 0, 0);
    pieza(P3.parpado, '', D.ojoParpado(), .82);
    pieza(P3.ojo, '', D.ojoPiel(), .82);
    P3.yema = grupo(cYema, 'hp-yema', 450, 900);
    pieza(P3.yema, '', D.yema(), .8);
    // la huella empañada en el vidrio (espirales que se vuelven corazones) y el corazoncito que ella dibuja
    P3.huella = grupo(cVidrio, 'hp-huella', 450, 900);
    P3.huellaA = pieza(P3.huella, '', D.huellaVidrio(false), .5);
    P3.huellaB = pieza(P3.huella, '', D.huellaVidrio(true), .5);
    var pts = [];
    for (var i = 0; i <= 60; i++) { var a = i / 60 * Math.PI * 2; pts.push([16 * Math.pow(Math.sin(a), 3), -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]); }
    P3.trazoPts = pts.map(function (q) { return [575 + q[0] * 3.4, 1000 + q[1] * 3.4]; });
    var sv = document.createElementNS(NS, 'svg');
    sv.setAttribute('class', 'hp-dibujo-dedo');
    sv.setAttribute('viewBox', '495 920 160 160');
    sv.style.cssText = 'left:calc(495 * var(--u));top:calc(920 * var(--u));width:calc(160 * var(--u));height:calc(160 * var(--u))';
    P3.trazo = document.createElementNS(NS, 'path');
    P3.trazo.setAttribute('d', 'M' + P3.trazoPts.map(function (q) { return f(q[0]) + ' ' + f(q[1]); }).join('L'));
    P3.trazo.setAttribute('fill', 'none');
    P3.trazo.setAttribute('stroke', D.hex(0, .7, .05));
    P3.trazo.setAttribute('stroke-width', '7');
    P3.trazo.setAttribute('stroke-linecap', 'round');
    sv.appendChild(P3.trazo);
    cDibujo.appendChild(sv);
    P3.largo = 0;
    for (i = 1; i < P3.trazoPts.length; i++) P3.largo += Math.hypot(P3.trazoPts[i][0] - P3.trazoPts[i - 1][0], P3.trazoPts[i][1] - P3.trazoPts[i - 1][1]);
    P3.trazo.style.strokeDasharray = f(P3.largo) + ' ' + f(P3.largo);
    // el cuarto: pared con la ventana, marco, cortinas, repisa, foquitos
    var x0 = VEN[0], y0 = VEN[1], w = VEN[2], h = VEN[3], cu = '';
    cu += '<path d="' + rect(-200, -200, 1300, 2000) + rect(x0, y0, w, h) + '" fill="' + T(0, .3, .12) + '" fill-rule="evenodd"/>';
    var tap = '';
    D.sembrar(5);
    for (var yy = -160; yy < 1800; yy += 70) for (var xx = -180 + (yy / 70 % 2) * 35; xx < 1100; xx += 70) if (!(xx > x0 - 10 && xx < x0 + w + 10 && yy > y0 - 10 && yy < y0 + h + 10)) tap += D.chispa(xx, yy, 9, T(0, .55, .3));
    cu += tap;
    cu += '<path d="' + rect(x0 - 26, y0 - 26, w + 52, h + 52) + rect(x0, y0, w, h) + '" fill="' + T(1, .55, .15) + '" fill-rule="evenodd"/>';
    cu += forma(rect(x0 + w / 2 - 9, y0, 18, h), T(1, .55, .15)) + forma(rect(x0, y0 + h * .42 - 9, w, 18), T(1, .55, .15));
    cu += forma(rect(x0 - 50, y0 + h + 20, w + 100, 34), T(1, .65, .2));
    // cortinas
    cu += forma(suave([[x0 - 70, y0 - 50], [x0 + 40, y0 - 50], [x0 + 20, y0 + 300], [x0 + 50, y0 + 700], [x0 - 10, y0 + h + 20], [x0 - 80, y0 + h + 20]], true), T(0, .1, .42));
    cu += forma(suave([[x0 + w + 70, y0 - 50], [x0 + w - 40, y0 - 50], [x0 + w - 20, y0 + 300], [x0 + w - 50, y0 + 700], [x0 + w + 10, y0 + h + 20], [x0 + w + 80, y0 + h + 20]], true), T(0, .1, .42));
    cu += trazo('M' + (x0 - 100) + ' ' + (y0 - 56) + 'H' + (x0 + w + 100), T(1, .8, .4), 10);
    // foquitos
    var fq = 'M-100 90 Q120 170 300 110';
    cu += trazo(fq, T(1, .8, .4), 3);
    [[-40, 116], [40, 136], [120, 146], [200, 136], [270, 118]].forEach(function (b) { cu += D.semitonoRedondo(b[0], b[1] + 18, 30, T(0, .1, .7), 6, 2.2) + forma(ovalo(b[0], b[1] + 14, 9, 13), T(0, .15, 1)); });
    // repisa con libros y una planta
    cu += forma(rect(-40, 520, 300, 18), T(.3, .65, .85));
    var bx = -20;
    [[T(.2, 1, .3), 70], [T(1, .4, .1), 86], [T(0, .2, .95), 64], [T(.6, .2, .7), 80], [T(1, .85, .3), 74]].forEach(function (b, n) { cu += forma(rect(bx, 520 - b[1], 26, b[1]), b[0], { reg: n % 2 === 0 }); bx += 30; });
    cu += forma(poli([[180, 520], [250, 520], [242, 470], [188, 470]]), T(.2, .9, .6));
    cu += forma(suave([[214, 474], [170, 420], [190, 400], [214, 450], [226, 380], [250, 396], [232, 460], [270, 430], [272, 452], [230, 478]], true), T(.75, .05, .78));
    capa('', [-200, -200, 1300, 2000], cu, cCuarto);
    P3.ella = armarPersona('ella', 1.7, cElla);
    pl.cam = [[52.2, 450, 800, 1], [55.2, 450, 790, 1], [56.6, 400, 960, 1.12], [58.8, 400, 960, 1.12], [59.6, 450, 820, 1], [64.4, 450, 840, 1], [67.4, 470, 820, 1.04]];
    pl.cuadro = function (t, dt, salto) {
      // el ojo llega, mira, parpadea y se va
      var llega = rampa(t, 53.2, 54.8), va = rampa(t, 58.8, 59.7);
      ponerEn(P3.ojo, [mezcla(980, 0, llega) + va * -60, va * -900]);
      var mx = entre(t, 55, 58.8) ? Math.sin((t - 55) * 1.1) * 40 - 30 : -50;
      ponerEn(P3.iris, [mx, 18]);
      var parp = entre(t, 56.3, 56.6) || entre(t, 57.9, 58.15);
      ponerEn(P3.parpado, [0, parp ? 96 : -140]);
      // la yema se pega al vidrio y se va
      var yk = rampa(t, 59.5, 60.4) * (1 - rampa(t, 62.2, 63.0));
      ponerEn(P3.yema, [mezcla(500, 0, yk), mezcla(700, 0, yk)], 0, mezcla(1.15, 1, yk));
      mostrar(P3.yema, t >= 59.4 && t < 63.1);
      opac(P3.huella, rampa(t, 62.3, 63.0));
      opac(P3.huellaB, rampa(t, 63.2, 64.2));
      opac(P3.huellaA, 1 - rampa(t, 63.4, 64.4));
      // ella dibuja un corazoncito con el dedo en el vaho
      var kd = lim((t - 64.3) / 1.4, 0, 1);
      var dash = f(P3.largo * (1 - kd));
      if (P3.trazo._d !== dash) { P3.trazo.style.strokeDashoffset = dash; P3.trazo._d = dash; }
      var p = P3.ella, raiz = { x: 262, y: 1760, rot: 0, esc: 1 };
      var po = { cara: 'normal', mira: .8, cuello: -3, A: [-26, -268], B: [22, -268], sA: 1, sB: -1 };
      if (entre(t, 53.6, 55.4)) { po.cara = 'o'; po.A = [-14, -404]; po.B = [14, -404]; po.sA = -1; po.sB = 1; }
      if (entre(t, 55.4, 59.4)) { po.cara = t > 56.6 ? 'risa' : 'normal'; po.mira = .9; po.cuello = -6; }
      if (t >= 59.4) {
        var g = aLocal(p, 444, 914, raiz), kk = rampa(t, 59.4, 60.2) * (1 - rampa(t, 62.6, 63.4));
        po.B = [mezcla(22, g[0], kk), mezcla(-268, g[1], kk)]; po.sB = 1; po.mira = 1; po.cara = t > 60.6 ? 'normal' : 'o';
      }
      if (t >= 63.6) {
        var n = Math.min(P3.trazoPts.length - 1, Math.floor(kd * (P3.trazoPts.length - 1))), q = P3.trazoPts[n];
        var g2 = aLocal(p, q[0] - 6, q[1] + 18, raiz), kk2 = rampa(t, 63.6, 64.3) * (1 - rampa(t, 65.9, 66.6));
        po.B = [mezcla(22, g2[0], kk2), mezcla(-268, g2[1], kk2)]; po.sB = 1; po.cara = t > 65.8 ? 'risa' : 'normal'; po.rapido = true;
      }
      po.clases = t > 64.6 ? 'sonrojo' : '';
      aplicarPersona(p, pose(po), raiz, dt, salto);
    };
    return pl;
  }

  // ======================================================================= PLANO 4: en su palma (67.2 – 93)
  var P4 = {};
  function planoPalma() {
    var pl = crearPlano('palma', [67.2, 68.1], 'amarillo');
    var cCielo = pl.capa(.15), cLejos = pl.capa(.45), cAtras = pl.capa(.85), cMundo = pl.capa(1), cFrente = pl.capa(1.2);
    var bb = [-400, -3300, 1700, 5000];
    capa('', bb, D.cielo(bb, CIELO, [.86, CIELO_C], 51, 320), cCielo);
    // el cielo rosa del beso: las estrellas se vuelven corazoncitos
    D.sembrar(52);
    var rosa = '<path d="' + rect(bb[0], bb[1], bb[2], bb[3]) + '" fill="' + T(.14, .9, .04) + '"/>';
    for (var i = 0; i < 150; i++) { var x = bb[0] + D.rnd() * bb[2], y = bb[1] + D.rnd() * bb[3] * .9; rosa += '<path d="' + D.corazonD(x, y, D.rnd(10, 22)) + '" fill="' + (i % 3 ? T(0, .3, .7) : T(0, 0, .2)) + '"/>'; }
    P4.cieloRosa = capa('hp-cielo-rosa', bb, rosa, cCielo);
    capa('', [-300, 900, 1500, 900], D.fila({ x0: -300, x1: 1200, base: 1700, h: [200, 460], w: [70, 150], tonos: [T(.85, .5, .05), T(.7, .66, .08)], techos: [T(1, .78, .2)], prob: .5, vw: 12, vh: 16, px: 24, py: 30, semilla: 53 }).svg, cLejos);
    capa('', [-300, -1600, 1500, 1800], nubes([[60, -1300, 360, 100], [120, -620, 380, 100], [-40, 100, 300, 90]], NUBE, NUBE_S), cAtras);
    // la cara del gigante (sin brazos: la mano es otro dibujo)
    P4.el = armarPersona('el', 5, cMundo, { sinPiernas: true });
    // él está parado entre las nubes: un banco a la altura de la cintura tapa donde termina el dibujo
    capa('', [200, -40, 900, 300], nubes([[250, 40, 330, 120], [470, 70, 380, 130], [720, 30, 330, 120], [380, 120, 420, 110]], NUBE, NUBE_S), cMundo);
    P4.anillos = [0, 1, 2].map(function () { var g = grupo(cMundo, 'hp-anillo', 0, 0); capa('', [-120, -120, 240, 240], '<circle r="100" fill="none" stroke="' + T(0, .9, .05) + '" stroke-width="10" stroke-dasharray="4 10"/>', g); return g; });
    capa('', [0, 1000, 600, 800], edificioElla(110, 1150, 260, 1800, {}) + forma(rect(80, 1240, 330, 16), T(.35, .9, .5)) + trazo('M96 1240 V1180 M140 1240 V1180 M184 1240 V1180 M228 1240 V1180 M272 1240 V1180 M316 1240 V1180 M360 1240 V1180 M396 1240 V1180 M90 1180 H404', T(1, .8, .4), 5), cMundo);
    P4.palma = grupo(cMundo, 'hp-palma', 0, 0);
    pieza(P4.palma, '', D.palma(), .75);
    P4.ella = armarPersona('ella', .55, cMundo);
    // la nube de lluvia que le llega encima (y que él sopla)
    P4.lluvia = grupo(cMundo, 'hp-lluvia', 0, 0);
    capa('', [-300, -120, 600, 180], D.nube(0, 0, 560, 150, T(.85, .6, .05), T(1, .75, .1), 61), P4.lluvia);
    var gotas = '';
    D.sembrar(62);
    for (i = 0; i < 60; i++) { var gx = D.rnd(10, 550), gy = D.rnd(0, 574); gotas += trazo('M' + f(gx) + ' ' + f(gy) + ' l-6 26', T(.7, .25, 0), 3.4); }
    P4.gotas = lugar(el('div', 'hp-gotas', '', P4.lluvia), -280, 40);
    var tira = el('div', 'hp-gotas-tira', '', P4.gotas);
    capa('', [0, 0, 560, 600], gotas, tira);
    capa('hp-gotas-2', [0, 0, 560, 600], gotas, tira);
    // el soplido: rayitas de viento que salen de su boca
    P4.viento = grupo(cMundo, 'hp-viento', 0, 0);
    capa('', [-420, -200, 440, 260], trazo('M-10 -4 Q-140 -40 -300 -20 Q-360 -12 -390 -60', T(0, .1, .45), 9) + trazo('M-20 20 Q-150 10 -260 40', T(0, .1, .45), 7) + trazo('M-16 -30 Q-120 -110 -240 -120 Q-300 -124 -330 -160', T(0, .1, .45), 7), P4.viento);
    capa('', [-300, -2400, 1500, 1500], nubes([[100, -2100, 300, 90], [40, -1640, 340, 100], [-60, -1000, 280, 90]], NUBE, NUBE_S), cFrente);
    pl.cam = [[67.2, 450, 800, 1], [69.9, 450, 800, 1], [74.8, 450, -1050, 1], [82.4, 450, -1050, 1], [84.2, 430, -1160, 1.06], [91.6, 440, -1130, 1.04], [999, 440, -1130, 1.04]];
    var KE = .55;
    pl.cuadro = function (t, dt, salto) {
      var el4 = P4.el, raizEl = { x: 610, y: 950, rot: 0, esc: 1 };
      // primero la cara (para saber dónde quedan la oreja y la mejilla)
      var pe = { A: [-40, -150], B: [40, -150], cara: 'normal', mira: -.7, cuello: 0, clases: 'sin-brazos' };
      if (entre(t, 77.4, 79.4)) { pe.cara = 'triste'; pe.mira = -1; }
      if (entre(t, 79.4, 80.7)) { pe.cara = 'o'; pe.mira = -1; pe.cuello = 4; }
      if (entre(t, 80.7, 82.4)) pe.cara = 'risa';
      if (entre(t, 83.4, 86.2)) { pe.mira = -1; pe.cuello = 6; pe.cara = 'o'; }
      if (t >= 86.3) { pe.cara = 'cerrados'; pe.cuello = 9 * rampa(t, 86.3, 87.4); pe.mira = -.6; pe.clases += ' sonrojo'; }
      aplicarPersona(el4, pose(pe), raizEl, dt, salto);
      var oreja = caraMundo(el4, -48, -70), mej = caraMundo(el4, -30, -46), boca = caraMundo(el4, -4, -24);
      // la palma: en el balcón, sube con la cámara, va a la oreja y a la mejilla. (0, 0) de la palma: donde ella se para
      var pk = interpola([[69.6, 540, 1240], [74.8, 330, -700], [82.3, 330, -700], [84.0, oreja[0] - 70, oreja[1] + 250], [85.6, oreja[0] - 70, oreja[1] + 250], [86.6, mej[0] - 46, mej[1] + 236], [999, mej[0] - 46, mej[1] + 236]], t);
      var vaiven = rampa(t, 74.8, 76) * (1 - rampa(t, 82.3, 83));
      var bob = Math.sin(t * 1.4) * 6 * vaiven;
      // junto a la cara la mano se inclina hacia afuera, para que el pulgar quede en la mejilla y no le tape el ojo
      ponerEn(P4.palma, [pk[0], pk[1] + bob], Math.sin(t * .9) * 1.2 * vaiven - 26 * rampa(t, 82.6, 84.0));
      var piso = pk[1] + bob;
      // ella: camina del balcón a la palma, se sienta en la orilla, se moja, se ríe, se para, susurra y besa
      var ex = t < 70.0 ? mezcla(250, pk[0] - 10, rampa(t, 68.4, 70.0)) : pk[0] + interpola([[70, -10], [82.6, 0], [84.0, 24], [999, 24]], t)[0];
      var ey = piso;
      var po = { cara: 'normal', mira: .5, cuello: 0, A: [-30, -250], B: [30, -250], sA: 1, sB: -1, quieto: t >= 70.2 };
      if (t < 70.2) { po.A = [-60, -200]; po.B = [60, -200]; }
      if (entre(t, 72.4, 77.5)) { po.mira = .8; po.A = [-44, -170]; po.B = [44, -170]; }
      if (entre(t, 77.5, 79.9)) { po.A = [-34, -440]; po.B = [34, -440]; po.sA = -1; po.sB = 1; po.cara = 'o'; po.mira = .3; }
      if (entre(t, 80.4, 82.4)) { po.cara = 'risa'; po.mira = 0; }
      if (entre(t, 83.0, 86.0)) { po.A = [-10, -420]; po.B = [36, -392]; po.sA = -1; po.sB = 1; po.mira = 1; po.cuello = 6; po.cara = 'normal'; }
      if (t >= 86.0) { po.cuerpo = 9 * rampa(t, 86.2, 86.9) * (1 - rampa(t, 88.6, 89.4)); po.cara = 'cerrados'; po.mira = 1; po.A = [-50, -230]; po.B = [30, -330]; po.sB = 1; po.clases = 'sonrojo'; }
      aplicarPersona(P4.ella, pose(po), { x: ex, y: ey, rot: 0, esc: 1 }, dt, salto);
      // anillos del sonrojo y el cielo que se vuelve rosa
      P4.anillos.forEach(function (g, i) {
        var k = (t - 86.5 - i * .5) / 2.2;
        mostrar(g, k > 0 && k < 1);
        if (k > 0 && k < 1) { ponerEn(g, mej, 0, mezcla(.3, 6, suav(k))); opac(g, 1 - k); }
      });
      opac(P4.cieloRosa, rampa(t, 87.0, 89.6));
      // la nube llega, llueve sobre ella, él la sopla y se va volando
      var llega = rampa(t, 76.6, 77.4), sopla = rampa(t, 79.7, 81.2);
      opac(P4.lluvia, llega * (1 - rampa(t, 80.5, 81.3)));
      ponerEn(P4.lluvia, [pk[0] - 60 - (1 - llega) * 520 - sopla * 640, piso - 430 - sopla * 120], -sopla * 8);
      opac(P4.gotas, rampa(t, 77.3, 77.6) * (1 - rampa(t, 79.7, 80.1)));
      opac(P4.viento, rampa(t, 79.5, 79.8) * (1 - rampa(t, 80.5, 80.9)));
      ponerEn(P4.viento, [boca[0] - rampa(t, 79.5, 80.9) * 60, boca[1]]);
    };
    return pl;
  }

  // ======================================================================= PLANO 5: la bufanda (92.1 – 115.3)
  var P5 = {};
  function planoBufanda() {
    var pl = crearPlano('bufanda', [92.1, 93.0], 'rosa');
    var cCielo = pl.capa(.2), cLejos = pl.capa(.5), cGig = pl.capa(.85), cCiudad = pl.capa(1);
    var bb = [-300, -500, 1500, 2400];
    capa('', bb, D.cielo(bb, CIELO, [.7, CIELO_C], 71, 170), cCielo);
    var rosa = '<path d="' + rect(bb[0], bb[1], bb[2], bb[3]) + '" fill="' + T(.14, .9, .04) + '"/>';
    D.sembrar(72);
    for (var i = 0; i < 80; i++) rosa += '<path d="' + D.corazonD(bb[0] + D.rnd() * bb[2], bb[1] + D.rnd() * bb[3] * .7, D.rnd(10, 22)) + '" fill="' + T(0, .3, .7) + '"/>';
    P5.cieloRosa = capa('', bb, rosa, cCielo);
    capa('', [-200, 900, 1300, 500], D.fila({ x0: -200, x1: 1100, base: 1300, h: [80, 210], w: [50, 120], tonos: [T(.95, .66, .1)], techos: [T(1, .78, .2)], prob: .25, vw: 8, vh: 11, px: 16, py: 22, semilla: 73, gap: [0, 3] }).svg, cLejos);
    // la colina donde se sienta
    capa('', [200, 1000, 1000, 800], forma(suave([[220, 1700], [300, 1250], [520, 1130], [760, 1110], [980, 1180], [1180, 1400], [1180, 1700]], true), T(.92, .25, .72)) + D.semitono(240, 1200, 940, 300, T(1, .5, .8), 14, .4, 4), cGig);
    P5.luna = grupo(cGig, 'hp-luna5', 0, 0);
    D.escalar(1.3);
    capa('', [-200, -200, 400, 420], D.brillo(190).svg + '<g transform="translate(0 50)">' + D.linterna(42).svg + '</g>', P5.luna, 1.3);
    D.escalar(1);
    P5.el = armarPersona('el', 1.3, cGig);
    P5.ella = armarPersona('ella', .27, cGig);
    // la bufanda de cobija: tapa a ella y cuelga por la rodilla de él
    P5.manta = grupo(cGig, 'hp-manta', 0, 0);
    var mt = '', A = T(0, .9, 0), B = T(0, 0, .95);
    var cuerpo = suave([[-40, -66], [-18, -86], [18, -86], [40, -66], [48, 0], [60, 120], [70, 260], [40, 268], [22, 130], [-6, 10], [-44, 0]], true);
    mt += forma(cuerpo, A);
    mt += D.recorte(cuerpo, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (k) { return '<path d="' + rect(-80, -90 + k * 40, 180, 20) + '" fill="' + B + '"/>'; }).join(''));
    for (var j = 0; j < 5; j++) mt += trazo('M' + f(42 + j * 7) + ' 266 l' + f(2 - j) + ' 18', A, 3);
    capa('', [-70, -100, 160, 400], mt, P5.manta);
    // la ola de ventanas que se prenden en la ciudad
    var ciudad = D.fila({ x0: -160, x1: 700, base: 1680, h: [220, 470], w: [110, 190], tonos: [T(.5, .82, .12), T(.8, .62, .1), T(.25, .9, .3)], techos: [T(1, .8, .25)], prob: .3, semilla: 74, gap: [0, 6] });
    capa('', [-200, 1000, 1000, 700], ciudad.svg + D.farol(640, 1690, 220), cCiudad);
    P5.olas = [];
    for (var g = 0; g < 5; g++) {
      var vs = '';
      D.sembrar(75 + g);
      ciudad.casas.forEach(function (c) {
        var cols = Math.max(1, Math.floor((c.w - 12) / 30)), filas = Math.max(1, Math.floor((1680 - c.top - 26) / 40)), ox = c.x + (c.w - (cols - 1) * 30 - 16) / 2;
        for (var jj = 0; jj < filas; jj++) for (var ii = 0; ii < cols; ii++) { var xx = ox + ii * 30; if (Math.floor((xx + 160) / 172) === g && D.rnd() < .7) vs += '<path d="' + rect(xx, c.top + 18 + jj * 40, 16, 22) + '" fill="' + T(0, .22, 1) + '"/>'; }
      });
      P5.olas.push(capa('', [-200, 1000, 1000, 700], vs, cCiudad));
    }
    pl.cam = [[92.1, 450, 800, 1], [99.4, 470, 800, 1], [100.6, 520, 980, 1.12], [104.6, 520, 980, 1.12], [107.6, 450, 830, .98], [115, 450, 810, .96]];
    pl.cuadro = function (t, dt, salto) {
      opac(P5.cieloRosa, 1 - rampa(t, 93.4, 97.0));
      var p = P5.el, raiz = { x: 620, y: 1130 + 212 * 1.3, rot: 0, esc: 1 };
      // la linterna: la levanta, la suelta y sube a ser la luna
      var po = { cara: 'normal', mira: -.5, cuello: 4, A: [-36, -218], B: [36, -218], sA: 1, sB: -1, clases: 'sentado' };
      var alza = rampa(t, 93.4, 95.2);
      if (t < 95.4) { po.B = [mezcla(60, 70, alza), mezcla(-260, -540, alza)]; po.sB = 1; po.mira = mezcla(-.3, .6, alza); po.cuello = -6 * alza; po.cara = alza > .5 ? 'o' : 'normal'; }
      var manoB = manoMundo(p, 'B');
      var sube = rampa(t, 95.2, 98.6), luna = [mezcla(manoB[0], 690, sube), mezcla(manoB[1] + 30, 250, sube)];
      if (t < 95.2) luna = [manoB[0], manoB[1] + 30];
      else if (P5.lunaSuelta == null || salto) P5.lunaSuelta = manoB;
      if (t >= 95.2 && P5.lunaSuelta) luna = [mezcla(P5.lunaSuelta[0], 690, sube), mezcla(P5.lunaSuelta[1] + 30, 250, sube)];
      ponerEn(P5.luna, luna, 0, mezcla(1, 1.4, sube));
      // la bufanda: se la quita y la pone encima de ella
      var quita = entre(t, 99.5, 100.4);
      if (quita) { po.A = [-30, -380]; po.B = [30, -380]; po.sA = -1; po.sB = 1; po.cara = 'normal'; }
      if (entre(t, 100.4, 101.4)) { po.A = [-120, -250]; po.B = [-60, -250]; po.mira = -1; }
      if (t >= 101.4) { po.mira = -.8; po.cara = entre(t, 101.8, 106) ? 'risa' : 'cerrados'; po.cuello = 8; }
      if (t >= 107.7) { po.cuello = 12 * rampa(t, 107.7, 109); po.cara = 'cerrados'; }
      po.clases += t >= 100.3 ? ' sin-bufanda' : '';
      aplicarPersona(p, pose(po), raiz, dt, salto);
      // ella en la rodilla
      var rod = aMundo(p, -23, -224);
      var pe = { cara: 'normal', mira: .8, cuello: -6, A: [-60, -200], B: [60, -200], clases: 'sentado', quieto: true };
      if (t >= 93.4 && t < 98.8) { pe.mira = .6; pe.cuello = -14; pe.cara = 'o'; }
      if (t >= 101.84) { pe.cara = 'risa'; pe.mira = .7; }
      if (t >= 107.7) { pe.cara = 'cerrados'; pe.cuello = 10; pe.mira = .6; }
      var agacha = rampa(t, 100.5, 100.9) * (1 - rampa(t, 101.6, 102.1));
      aplicarPersona(P5.ella, pose(pe), { x: rod[0], y: rod[1] + 212 * .27 - 16 * .27 + agacha * 26, rot: 0, esc: 1 }, dt, salto);
      var mk = rampa(t, 100.3, 101.2);
      mostrar(P5.manta, mk > 0);
      ponerEn(P5.manta, [rod[0], rod[1] + 40], 0, 1);
      if (P5.manta._sy !== mk.toFixed(3)) { P5.manta.style.setProperty('--sy', mk.toFixed(3)); P5.manta._sy = mk.toFixed(3); }
      // la ola de ventanas
      P5.olas.forEach(function (o, g) { opac(o, rampa(t, 107.8 + g * .5, 108.4 + g * .5)); });
    };
    return pl;
  }

  // ======================================================================= PLANO 6: el brazo de puente (114.4 – 129.7)
  var P6 = {};
  function planoPuente() {
    var pl = crearPlano('puente', [114.4, 115.3], 'azul');
    var cCielo = pl.capa(.25), cLejos = pl.capa(.55), cGig = pl.capa(.9), cMundo = pl.capa(1), cFrente = pl.capa(1.08);
    capa('', [-300, -400, 1500, 2200], D.cielo([-300, -400, 1500, 2200], CIELO, [.72, CIELO_C], 81, 170) + D.brillo(150).svg.replace(/^/, '<g transform="translate(700 240)">') + '</g>' + D.linterna(52).svg.replace(/^/, '<g transform="translate(700 240)">') + '</g>', cCielo);
    capa('', [-200, 900, 1300, 500], D.fila({ x0: -200, x1: 1100, base: 1320, h: [90, 220], w: [50, 120], tonos: [T(.95, .66, .1)], techos: [T(1, .78, .2)], prob: .22, vw: 8, vh: 11, px: 16, py: 22, semilla: 82, gap: [0, 3] }).svg, cLejos);
    P6.el = armarPersona('el', 2.0, cGig, { sinPiernas: true });
    capa('', [-200, 1000, 1300, 700], D.fila({ x0: 380, x1: 1100, base: 1660, h: [260, 400], w: [110, 200], tonos: [T(.5, .82, .12), T(.8, .62, .1)], techos: [T(1, .8, .25)], prob: .45, semilla: 83, gap: [0, 6] }).svg, cMundo);
    capa('', [0, 1100, 500, 700], edificioElla(60, 1190, 290, 1800, {}) + forma(rect(40, 1176, 330, 20), T(.35, .9, .5)) + forma(rect(240, 1120, 40, 60), T(.2, .95, .55)), cMundo);
    P6.ella = armarPersona('ella', .32, cMundo);
    capa('', [-200, 1300, 1300, 400], D.fila({ x0: -200, x1: 1100, base: 1720, h: [120, 230], w: [120, 220], tonos: [T(.9, .82, .2), T(1, .6, .15)], techos: [T(1, .9, .35)], prob: .5, semilla: 84, gap: [0, 6] }).svg, cFrente);
    pl.cam = [[114.4, 450, 800, 1], [119.4, 450, 800, 1], [123.8, 520, 760, 1.06], [128.6, 540, 740, 1.08]];
    pl.cuadro = function (t, dt, salto) {
      var p = P6.el, raiz = { x: 700, y: 1820, rot: 0, esc: 1 };
      var techo = [282, 1176];
      var est = rampa(t, 116.0, 118.4);
      var tgt = aLocal(p, techo[0] + 14, techo[1] - 36, raiz);
      var po = { cara: 'normal', mira: -.6, cuello: -4 * est, cuerpo: -9 * est, A: [mezcla(-60, tgt[0], est), mezcla(-200, tgt[1], est)], sA: -1, B: [50, -210], sB: -1 };
      if (t >= 124.3) { po.mira = -1; po.cuello = -14 * rampa(t, 124.3, 125.2); po.cara = t < 126.4 ? 'triste' : 'cerrados'; }
      if (t >= 127.4) po.cara = 'risa';
      aplicarPersona(p, pose(po), raiz, dt, salto);
      // el camino de ella: del techo a la mano, por el antebrazo y el brazo hasta el hombro
      var mano = manoMundo(p, 'A'), codo = aMundo(p, -p.E.hombro + Math.cos((p.ang.homA + 90) / R) * p.E.largos[0], -352 + Math.sin((p.ang.homA + 90) / R) * p.E.largos[0]), hombro = aMundo(p, -p.E.hombro, -352);
      var camino = [[150, techo[1]], [mano[0] - 10, mano[1] - 14], [codo[0], codo[1] - 24], [hombro[0] + 10, hombro[1] - 44]];
      var k = lim((t - 119.7) / 4.4, 0, 1), pos;
      if (t < 119.7) pos = [mezcla(150, 230, rampa(t, 115.6, 116.6)), techo[1]];
      else {
        var tot = 0, segs = [];
        for (var i = 0; i < camino.length - 1; i++) { var d = Math.hypot(camino[i + 1][0] - camino[i][0], camino[i + 1][1] - camino[i][1]); segs.push(d); tot += d; }
        var pre = [230, techo[1]], dist = k * tot, acc = 0;
        pos = camino[camino.length - 1];
        for (i = 0; i < segs.length; i++) { if (dist <= acc + segs[i]) { var q = (dist - acc) / segs[i]; pos = [mezcla(camino[i][0], camino[i + 1][0], q), mezcla(camino[i][1], camino[i + 1][1], q)]; break; } acc += segs[i]; }
        if (k < .06) pos = [mezcla(pre[0], pos[0], k / .06), pos[1]];
      }
      var pe = { cara: 'normal', mira: .8, cuello: 0, A: [-50, -200], B: [50, -200], sA: 1, sB: -1 };
      if (t < 116.2) pe.cara = 'o';
      if (entre(t, 119.7, 124.1)) { pe.A = [-110, -300]; pe.B = [110, -300]; pe.mira = .9; }
      if (t >= 124.2) {
        var mej = caraMundo(p, -30, -50), g = aLocal(P6.ella, mej[0], mej[1], { x: pos[0], y: pos[1], rot: 0, esc: 1 });
        var kk = rampa(t, 125.9, 126.6) * (1 - rampa(t, 128.0, 128.6));
        pe.B = [mezcla(50, g[0], kk), mezcla(-200, g[1], kk)]; pe.sB = 1; pe.mira = 1; pe.cara = t > 127 ? 'risa' : 'normal';
      }
      aplicarPersona(P6.ella, pose(pe), { x: pos[0], y: pos[1], rot: 0, esc: 1 }, dt, salto);
    };
    return pl;
  }

  // ======================================================================= PLANO 7: sube y baja, y el globo (128.8 – fin)
  // Todo lo del vuelo está en coordenadas del grupo "vuelo" (el centro del tablón: 450, 1150 del mundo).
  var P7 = {}, PISO7 = 112, KG = 1.8, KC = .54;
  function vuelo7(t) { return -2420 * rampa(t, 153.5, 172.5); }
  function ponerManga(e, rot, sy) { var v = 'rotate(' + rot.toFixed(2) + 'deg) scaleY(' + sy.toFixed(3) + ')'; if (e._t !== v) { e.style.transform = v; e._t = v; } }
  function planoGlobo() {
    var pl = crearPlano('globo', [128.8, 129.7], 'rosa');
    var cCielo = pl.capa(.08), cLejos = pl.capa(.15), cAtras = pl.capa(.6), cMundo = pl.capa(1), cFrente = pl.capa(1.2);
    var bb = [-400, -700, 1700, 2700];
    capa('', bb, D.cielo(bb, CIELO, [.63, CIELO_C], 91, 240), cCielo);
    // la ciudad de lejos (se ve desde arriba al final) con la torre cuyas ventanas se prenden en forma de corazón
    var lej = '', torre = [282, 780, 336, 240];
    lej += D.fila({ x0: -300, x1: 1200, base: 1010, h: [60, 170], w: [40, 100], tonos: [T(.95, .62, .08)], techos: [T(1, .78, .2)], prob: .14, vw: 7, vh: 9, px: 14, py: 18, semilla: 92, gap: [0, 3] }).svg;
    lej += forma(rect(torre[0], torre[1], torre[2], torre[3]), T(.85, .6, .1)) + forma(rect(torre[0] - 8, torre[1] - 14, torre[2] + 16, 18), T(1, .78, .2));
    var celdas = [], cor = '';
    for (var j = 0; j < 11; j++) for (var i = 0; i < 13; i++) {
      var cx = 299 + i * 24, cy = 796 + j * 20, nx = (i - 6) / 4.9, ny = 1.22 - j * .228;
      var dentro = Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny < 0;
      lej += '<path d="' + rect(cx, cy, 14, 12) + '" fill="' + (dentro || ((i * 7 + j * 3) % 6) ? T(1, .8, .3) : T(0, .22, 1)) + '"/>';
      if (dentro) cor += '<path d="' + rect(cx - 2, cy - 2, 18, 16) + '" fill="' + T(0, 1, 0) + '"/>';
    }
    lej += forma(rect(-300, 1010, 1500, 900), T(.95, .66, .1), { reg: false });
    [[1170, [60, 150], 94, [50, 110]], [1350, [70, 170], 95, [60, 130]], [1560, [80, 190], 96, [70, 150]], [1820, [90, 210], 97, [80, 170]]].forEach(function (r, n) {
      lej += D.fila({ x0: -300, x1: 1200, base: r[0], h: r[1], w: r[3], tonos: [n % 2 ? T(.9, .7, .12) : T(.8, .55, .05)], techos: [T(1, .8, .25)], prob: .16, vw: 8 + n, vh: 10 + n, px: 16 + n * 2, py: 20 + n * 2, semilla: r[2], gap: [0, 3] }).svg;
    });
    capa('', [-300, 740, 1500, 1170], lej, cLejos);
    [[250, 760], [640, 790], [230, 980], [672, 1000], [450, 730]].forEach(function (c) { cor += D.chispa(c[0], c[1], 13, T(0, .9, 0)); });
    P7.corazon = capa('', [200, 700, 500, 330], cor, cLejos);
    capa('', [-300, -1500, 1500, 2900], nubes([[120, -1300, 320, 90], [760, -1000, 360, 100], [260, -560, 300, 90], [840, -260, 260, 80]], NUBE, NUBE_S) + D.fila({ x0: -260, x1: 1160, base: 1340, h: [150, 320], w: [80, 160], tonos: [T(.72, .55, 0), T(.86, .42, 0)], techos: [T(.92, .72, .05)], prob: .35, semilla: 93 }).svg, cAtras);
    // la azotea de ella: piso, pretil, tinaco, foquitos y la chimenea donde se apoya el sube y baja
    var az = '';
    az += forma(rect(-200, 1260, 1300, 500), T(.08, .66, .32));
    var mos = '';
    [14, 32, 56, 88, 130, 184, 252, 336, 440].forEach(function (d) { mos += 'M-200 ' + f(1262 + d) + 'H1100'; });
    for (var xt = -210; xt <= 1110; xt += 60) mos += 'M' + f(xt) + ' 1262L' + f(450 + (xt - 450) * 2.38) + ' 1760';
    az += '<path d="' + mos + '" stroke="' + T(.22, .78, .42) + '" stroke-width="3" fill="none"/>';
    [[120, 1430, 1], [800, 1390, -1]].forEach(function (m) {
      var x = m[0], y = m[1];
      az += forma(suave([[x - 44, y - 150], [x - 70, y - 240], [x - 30, y - 200], [x - 10, y - 300], [x + 14, y - 210], [x + 60, y - 270], [x + 46, y - 160]], true), T(.75, .05, .78));
      az += forma(poli([[x - 50, y - 120], [x + 50, y - 120], [x + 38, y], [x - 38, y]]), T(.2, .9, .6)) + forma(rect(x - 56, y - 132, 112, 18), T(.3, 1, .7));
    });
    az += forma(rect(-200, 1250, 1300, 26), T(.35, .9, .5));
    az += forma(rect(760, 1120, 120, 130), T(1, .7, .2)) + forma(rect(750, 1100, 140, 26), T(1, .85, .3));
    az += trazo('M-40 1040 Q160 1110 400 1060 Q600 1020 790 1100', T(1, .8, .4), 3);
    [[20, 1068], [110, 1088], [200, 1092], [290, 1080], [480, 1050], [570, 1052], [660, 1068], [740, 1088]].forEach(function (b) { az += D.semitonoRedondo(b[0], b[1] + 16, 26, T(0, .1, .7), 6, 2) + forma(ovalo(b[0], b[1] + 12, 7, 10), T(0, .15, 1)); });
    var chi = D.chimenea();
    az += '<g transform="translate(450 1160)">' + chi.svg + '</g>';
    capa('', [-200, 1000, 1300, 760], az, cMundo);
    // el montón del suéter que se le cae al encogerse
    P7.monton = grupo(cMundo, 'hp-monton', 0, 0);
    pieza(P7.monton, '', D.sueterMonton(), .8);
    // el vuelo: globo (el suéter inflado), mangas de cuerda, tablón y los dos
    P7.vuelo = grupo(cMundo, 'hp-vuelo', 450, 1150);
    P7.globo = grupo(P7.vuelo, 'hp-globo', 0, 0);
    pieza(P7.globo, '', D.sueterGlobo(), .95);
    var lunaG = grupo(P7.globo, 'hp-luna-globo', 0, 285);
    D.escalar(1.2);
    var lunaSvg = D.brillo(170).svg + '<g transform="translate(0 46)">' + D.linterna(40).svg + '</g>';
    D.escalar(1);
    capa('', [-200, -200, 400, 420], lunaSvg, lunaG, 1.2);
    P7.mangaA = grupo(P7.vuelo, 'hp-manga', -150, -560);
    pieza(P7.mangaA, '', D.manga(580), 1);
    P7.mangaB = grupo(P7.vuelo, 'hp-manga', 150, -560);
    pieza(P7.mangaB, '', D.manga(580), 1);
    P7.tablon = grupo(P7.vuelo, 'hp-tablon', 0, 0);
    pieza(P7.tablon, '', D.tablon(700), 1);
    P7.ella = armarPersona('ella', .55, P7.vuelo);
    P7.el = armarPersona('el', KG, P7.vuelo);
    // el suéter gigante puesto (le queda de casita) y la luna que baja a meterse
    P7.colgado = grupo(cMundo, 'hp-colgado', 0, 0);
    pieza(P7.colgado, '', D.sueterColgado(), .55);
    P7.colgadoLuz = grupo(P7.colgado, 'hp-colgado-luz', 0, 150);
    capa('', [-130, -130, 260, 260], D.semitonoRedondo(0, 0, 130, T(0, .05, .75), 10, 4.6), P7.colgadoLuz);
    P7.luna = grupo(cMundo, 'hp-luna7', 0, 0);
    capa('', [-200, -200, 400, 420], lunaSvg, P7.luna, 1.2);
    capa('', [-300, -2600, 1500, 2300], nubes([[100, -2300, 340, 100], [780, -1900, 380, 110], [200, -1300, 300, 90], [880, -800, 300, 90], [-40, -500, 280, 80]], NUBE, NUBE_S), cFrente);
    var CAM7 = [[128.8, 520, 860, 1], [132.6, 520, 860, 1], [135.3, 450, 960, 1], [139.4, 450, 960, 1], [140.4, 450, 1030, 1.2], [143.2, 450, 1030, 1.2], [144.6, 450, 760, .92], [146.4, 450, 760, .92], [148.4, 450, 700, .95], [153.5, 450, 700, .95]];
    pl.cam = function (t) {
      if (t < 153.5) return interpola(CAM7, t);
      var k = rampa(t, 166.5, 171.2);
      return [450, vuelo7(t) + mezcla(700, 1279, k), mezcla(.95, .62, k)];
    };
    pl.cuadro = function (t, dt, salto) {
      // el vuelo sube; ya en el aire se mece colgado del globo
      var vy = vuelo7(t), mec = rampa(t, 154, 157) * Math.sin((t - 154) * 1.1) * 2.4;
      var vt = 'translate(0px,' + f(vy * u) + 'px)' + (mec ? ' translate(0px,' + f(-760 * u) + 'px) rotate(' + mec.toFixed(2) + 'deg) translate(0px,' + f(760 * u) + 'px)' : '');
      if (P7.vuelo._t !== vt) { P7.vuelo.style.transform = vt; P7.vuelo._t = vt; }
      // el sube y baja: cargado de su lado; ella brinca para bajarlo; se equilibra cuando él se encoge; luego juegan
      var enc = rampa(t, 132.9, 135.1), ang;
      if (t < 132.9) ang = 13 - Math.abs(Math.sin((t - 129.9) * 2.4)) * 2.4 * rampa(t, 129.9, 130.5);
      else ang = mezcla(13, 0, enc);
      if (entre(t, 135.4, 139.3)) ang = Math.sin((t - 135.4) * 1.8) * 9 * rampa(t, 135.4, 136) * (1 - rampa(t, 138.6, 139.3));
      if (t >= 139.3) ang = 0;
      ponerEn(P7.tablon, [0, 0], ang);
      var a = ang / R;
      function enTablon(x, dy) { return [x * Math.cos(a) - dy * Math.sin(a), x * Math.sin(a) + dy * Math.cos(a)]; }

      // ella
      var pe = { cara: 'normal', mira: 1, cuello: 0, A: [-30, -236], B: [30, -236], clases: 'sentado', quieto: true };
      var qa = enTablon(-260, -12 + 200 * .55), pa = { x: qa[0], y: qa[1], rot: ang, esc: 1 };
      if (t < 132.9) { pe.cara = t > 130.6 ? 'risa' : 'o'; pa.y -= Math.abs(Math.sin((t - 129.9) * 2.4)) * 14 * rampa(t, 129.9, 130.5); }
      if (entre(t, 132.9, 135.3)) { pe.cara = 'o'; pe.mira = 1; }
      if (entre(t, 135.3, 139.3)) pe.cara = 'risa';
      if (t >= 139.3) {
        var b2 = rampa(t, 139.3, 139.8);
        pa = { x: mezcla(-260, -150, rampa(t, 139.5, 140.4)), y: mezcla(-12 + 110, PISO7, b2) - Math.sin(b2 * Math.PI) * 30, rot: 0, esc: 1 };
        pe.clases = b2 < .5 ? 'sentado' : ''; pe.quieto = false;
        pe.cara = 'risa'; pe.A = [-50, -200]; pe.B = [50, -200];
        if (entre(t, 141.8, 143.6)) { pe.A = [-40, -420]; pe.B = [60, -440]; pe.sA = -1; pe.sB = 1; }
        if (entre(t, 143.6, 146.2)) { pe.cuello = -10; pe.mira = .5; pe.cara = 'o'; pe.B = [70, -400]; pe.sB = 1; }
      }
      if (t >= 147.9) {
        var b3 = rampa(t, 147.9, 148.9);
        pa = { x: mezcla(-150, -70, b3), y: mezcla(PISO7, -12 + 110, b3) - Math.sin(b3 * Math.PI) * 40, rot: 0, esc: 1 };
        pe.clases = b3 > .6 ? 'sentado' : ''; pe.quieto = b3 > .6;
        pe.A = [-40, -236]; pe.B = [40, -236]; pe.sA = 1; pe.sB = -1; pe.mira = 1; pe.cara = 'risa'; pe.cuello = 0;
        if (t >= 151.4) { pe.A = [-60, -420]; pe.B = [60, -420]; pe.sA = -1; pe.sB = 1; pe.mira = 0; }
        if (t >= 155.2) { pe.A = [-40, -236]; pe.B = [70, -300]; pe.sA = 1; pe.sB = 1; pe.cara = 'cerrados'; pe.mira = .8; pe.cuello = 10; pe.cuerpo = 5; pe.clases += ' sonrojo'; }
        if (entre(t, 159.9, 163)) { pe.cara = 'risa'; pe.mira = 0; pe.cuello = -6; pe.cuerpo = 0; }
        if (t >= 167.8) { pe.cara = 'risa'; pe.mira = -.3; pe.cuello = 4; pe.A = [-110, -150]; pe.sA = 1; }
      }
      aplicarPersona(P7.ella, pose(pe), pa, dt, salto);

      // él: gigante en la punta; se encoge (se le cae el suéter); juegan; se pone el suéter gigante; la luna se mete; se infla
      var p = P7.el, esc = mezcla(1, KC / KG, enc), cls = 'sin-bufanda' + (t >= 133.5 ? ' camiseta' : '');
      var r0 = enTablon(250, -12 + 200 * KG * esc), ps = { x: r0[0], y: r0[1], rot: ang, esc: esc };
      var po = { cara: 'normal', mira: -.8, cuello: 0, A: [-40, -236], B: [40, -236], sA: 1, sB: -1, clases: 'sentado ' + cls, quieto: true };
      if (t < 132.9) { po.cara = t > 130.6 ? 'risa' : 'normal'; po.mira = -1; po.cuello = -6; }
      if (entre(t, 132.9, 135.3)) { po.cara = 'o'; po.mira = 0; po.A = [-90, -260]; po.B = [90, -260]; }
      if (entre(t, 135.3, 139.3)) { po.cara = 'risa'; po.mira = -1; }
      if (t >= 139.3) {
        var b = rampa(t, 139.3, 139.8), x = mezcla(250, 170, rampa(t, 139.5, 139.95));
        if (t >= 140.4) x = mezcla(170, 110, rampa(t, 140.4, 141.4)) + Math.sin((t - 141.4) * 2.4) * 14 * rampa(t, 141.4, 141.8) * (1 - rampa(t, 143.0, 143.5));
        ps = { x: x, y: mezcla(-12 + 200 * KC, PISO7, b) - Math.sin(b * Math.PI) * 30, rot: 0, esc: KC / KG };
        po.clases = (b < .5 ? 'sentado ' : '') + cls; po.quieto = false;
        po.cara = 'risa'; po.mira = -.6;
        if (entre(t, 139.5, 140.1)) { po.A = [-40, -470]; po.B = [40, -470]; po.sA = -1; po.sB = 1; }
        if (entre(t, 139.9, 141.8)) po.cara = 'o';
        if (entre(t, 143.6, 146.0)) { po.cara = 'o'; po.cuello = -10; po.mira = .5; }
        if (entre(t, 146.0, 147.0)) { po.A = [-30, -470]; po.B = [30, -470]; po.sA = -1; po.sB = 1; po.cuello = -8; po.mira = 0; po.cara = 'o'; }
      }
      if (t >= 147.9) {
        var b4 = rampa(t, 147.9, 148.9);
        ps = { x: mezcla(110, 70, b4), y: mezcla(PISO7, -12 + 200 * KC, b4) - Math.sin(b4 * Math.PI) * 40, rot: 0, esc: KC / KG };
        po.clases = (b4 > .6 ? 'sentado ' : '') + cls; po.quieto = b4 > .6;
        po.A = [-40, -236]; po.B = [40, -236]; po.sA = 1; po.sB = -1; po.mira = -1; po.cara = 'risa'; po.cuello = 0;
        if (t >= 151.4) { po.A = [-60, -420]; po.B = [60, -420]; po.sA = -1; po.sB = 1; po.mira = 0; }
        if (t >= 155.2) {
          var hom = aMundo(P7.ella, -40, -340), g = aLocal(p, hom[0], hom[1], ps), kk = rampa(t, 155.2, 156.2);
          po.A = [mezcla(-60, g[0], kk), mezcla(-420, g[1], kk)]; po.sA = 1; po.B = [40, -236]; po.sB = -1; po.cara = 'cerrados'; po.mira = -.8; po.cuello = -4;
        }
        if (entre(t, 159.9, 163)) { po.cara = 'risa'; po.mira = 0; }
        if (t >= 167.8) { po.cara = 'risa'; po.mira = .3; po.cuello = -4; po.B = [110, -150]; }
      }
      aplicarPersona(p, pose(po), ps, dt, salto);

      // el montón del suéter
      var mk = rampa(t, 133.4, 133.9);
      opac(P7.monton, mk * (1 - rampa(t, 139.9, 140.1)));
      ponerEn(P7.monton, [620, 1258 - (1 - mk) * 90]);
      // el suéter puesto: le cae encima, le queda enorme; con la luna adentro brilla y se infla
      var cuello = aMundo(p, 0, p.E.cuello), cg = rampa(t, 139.9, 140.3), lift = rampa(t, 146.0, 146.7);
      var ver = t >= 139.9 && t < 146.8;
      opac(P7.colgado, ver ? Math.min(1, cg * 3) * (1 - rampa(t, 146.35, 146.75)) : 0);
      if (ver) ponerEn(P7.colgado, [cuello[0] + 450, cuello[1] + 1152 - (1 - cg) * 110 - lift * 90], 0, 1 + lift * .3);
      opac(P7.colgadoLuz, rampa(t, 145.6, 146.1));
      var lb = rampa(t, 143.6, 145.9), dest = [cuello[0] + 450, cuello[1] + 1150 + 100];
      opac(P7.luna, 1 - rampa(t, 145.6, 146.0));
      ponerEn(P7.luna, [mezcla(700, dest[0], lb), mezcla(260, dest[1], lb) - Math.sin(lb * Math.PI) * 80], 0, mezcla(1, .45, lb));
      // el globo
      var gk = rampa(t, 146.3, 148.3);
      opac(P7.globo, rampa(t, 146.3, 146.7));
      ponerEn(P7.globo, [mezcla(cuello[0], 0, gk), mezcla(cuello[1] + 60, -760, gk)], 0, mezcla(.45, 1, gk));
      // las mangas bajan a amarrar el tablón
      var mg = rampa(t, 148.0, 148.7);
      mostrar(P7.mangaA, mg > 0); mostrar(P7.mangaB, mg > 0);
      ponerManga(P7.mangaA, 17, Math.max(.01, mg)); ponerManga(P7.mangaB, -17, Math.max(.01, mg));
      // el corazón de ventanas allá abajo
      opac(P7.corazon, rampa(t, 167.9, 169.4));
    };
    return pl;
  }

  // ---------------------------------------------------------------- construir
  function rodillo(nombre, tok) { var d = el('div', 'hp-rodillo hp-rodillo-' + nombre, '', impresion); capa('', D.rodillo(tok).bb, D.rodillo(tok).svg, d); rodillos[nombre] = d; return d; }
  function construir() {
    escena.innerHTML = '';
    escenario = el('div', 'hp-escenario');
    final.hoja = el('div', 'hp-hoja-final', '<i class="m1"></i><i class="m2"></i><i class="m3"></i><i class="m4"></i>', escenario);
    impresion = el('div', 'hp-impresion', '', escenario);
    planoCiudad(); planoBusca(); planoVentana(); planoPalma(); planoBufanda(); planoPuente(); planoGlobo();
    rodillo('amarillo', T(0, 0, 1)); rodillo('rosa', T(0, 1, 0)); rodillo('azul', T(1, .15, 0)); rodillo('tres', T(.4, .9, .5));
    // pie de imprenta del final: sello 1/1 y la firma
    final.pie = el('div', 'hp-pie-final', '<div class="hp-sello"><b>1/1</b><span>edición única</span></div><svg class="hp-firma" viewBox="0 0 420 90"><path d="M10 60 C30 20 44 18 40 50 C38 70 60 30 70 34 C80 38 66 66 84 56 C100 46 102 30 112 36 C122 42 104 64 124 58 C140 52 150 24 160 30 C168 36 156 62 172 60 C186 58 190 40 200 42 C212 44 200 66 220 60 C236 54 246 30 256 34 C266 40 252 64 268 60 C284 56 296 40 306 44 M318 50 C330 30 350 30 344 52 C340 66 330 70 336 58 C346 40 372 36 380 48 C388 60 372 70 392 62 C402 58 408 52 412 48"/></svg><p class="hp-fin-txt">fin</p>', escenario);
    subs = el('div', 'hp-subs', '', escenario);
    el('div', 'hp-marcas', '<i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><div class="hp-barras"><i></i><i></i><i></i><i></i><i></i><i></i></div><p>hecho para ti · risografía a 3 tintas · 1/1</p>', escena);
    grano = el('div', 'hp-grano');
    hacerGrano();
    construida = true;
    // (no se precalienta todo de golpe: en un teléfono pintar los siete planos a la vez se acaba la memoria de la
    // tarjeta gráfica y la pantalla parpadea. Cada plano ya se muestra 1.6 s antes de su cortina para que esté listo.)
  }
  // el grano de la risografía: puntitos sin tinta y motitas de tinta (una sola textura chiquita que se repite)
  function hacerGrano() {
    var c = document.createElement('canvas'), n = 220;
    c.width = c.height = n;
    var g = c.getContext('2d');
    D.sembrar(99);
    for (var i = 0; i < 1500; i++) { g.fillStyle = 'rgba(243,236,220,' + D.rnd(.25, .7).toFixed(2) + ')'; g.fillRect(D.rnd(0, n), D.rnd(0, n), D.rnd(.6, 1.6), D.rnd(.6, 1.6)); }
    for (i = 0; i < 260; i++) { g.fillStyle = 'rgba(40,30,90,' + D.rnd(.08, .2).toFixed(2) + ')'; g.fillRect(D.rnd(0, n), D.rnd(0, n), D.rnd(.6, 1.4), D.rnd(.6, 1.4)); }
    grano.style.backgroundImage = 'url(' + c.toDataURL() + ')';
  }

  // ---------------------------------------------------------------- cada cuadro
  // La película está escrita en "tiempo de historia" (cada momento amarrado a su línea de la letra). Este mapa lleva el
  // segundo de la canción a ese tiempo: la intro (13.9 s antes de que entre la voz) se imprime y sube más rápido; del
  // primer verso al último "mi amor" es 1 a 1 (+18.5); el vuelo final se alarga hasta que termina la canción y la hoja
  // impresa llega con la salida del video.
  var MAPA = [[0, 0], [7.4, 9.6], [8.6, 12], [13.9, 32.4], [149.37, 167.87], [161.0, 172.6], [400, 411.6]];
  function historia(t) {
    for (var i = 0; i < MAPA.length - 1; i++) {
      var a = MAPA[i], b = MAPA[i + 1];
      if (t < b[0] || i === MAPA.length - 2) { var m = (b[1] - a[1]) / (b[0] - a[0]); return [a[1] + (Math.max(t, 0) - a[0]) * m, m]; }
    }
  }
  var antesT = null, ultimoTs = 0;
  function cuadro(tc, dtc, salto) {
    var hm = historia(tc), t = hm[0], dt = dtc * hm[1];
    var dx = deriva.x * rampa(t, 11, 14), dy = deriva.y * rampa(t, 11, 14), rod = null;
    planos.forEach(function (pl, i) {
      var sig = planos[i + 1];
      var desde = pl.cortina ? pl.cortina[0] - 1.6 : -1, hasta = sig ? sig.cortina[1] + .05 : 1e9;
      var vis = t >= desde && t < hasta;
      if (pl.visible !== vis) { pl.raiz.style.display = vis ? '' : 'none'; pl.visible = vis; }
      if (!vis) return;
      var k = pl.cortina ? suaveCortina(lim((t - pl.cortina[0]) / (pl.cortina[1] - pl.cortina[0]), 0, 1)) : 1;
      ponerCortina(pl, k);
      if (k > 0 && k < 1) rod = [pl.tinta, k];
      var c = camara(pl, t);
      ponerCamara(pl, c, dx, dy);
      var r = pl.cuadro(t, dt, salto, c);
      if (r) rod = r;
    });
    // la última pasada del final: el rodillo de tres tintas
    var kf = (t - 172.6) / 1.1;
    if (kf > 0 && kf < 1) rod = ['tres', suaveCortina(kf)];
    for (var n in rodillos) {
      var on = rod && rod[0] === n;
      mostrar(rodillos[n], on);
      if (on) ponerEn(rodillos[n], [450, rod[1] * 1600 + 30]);
    }
    // el final: la imagen se vuelve una hoja impresa
    var fk = rampa(t, 173.4, 175.2);
    var fv = fk > 0 ? 'translateY(' + f(-80 * fk * u) + 'px) scale(' + mezcla(1, .7, fk).toFixed(4) + ')' : 'none';
    if (impresion._t !== fv) { impresion.style.transform = fv; impresion._t = fv; }
    clase(escena, 'hp-e-hoja', t >= 173.3);
    clase(escena, 'hp-e-sello', t >= 175.7);
    clase(escena, 'hp-e-firma', t >= 176.2);
    subtitulos(tc);
  }

  // ---------------------------------------------------------------- subtítulos: impresos con dos placas que se acomodan
  var lineas = [], secciones = window.SECCIONES_HECHO || [], lineaActual = -2, etqViva = null;
  (window.LETRA_HECHO_LRC || '').split(/\r?\n/).forEach(function (l) {
    var m = l.match(/^\s*\[(\d+):(\d+(?:\.\d+)?)\](.*)$/);
    if (m) lineas.push({ t: +m[1] * 60 + +m[2], texto: m[3].trim() });
  });
  var CLAVES = /^(grande|hecho|ti|amor|corazón|odies|besas|lejos|siento|pesado|ciego|buscando|cariño|duda|wonder)$/;
  function seccion(t) { var s = 'verso'; secciones.forEach(function (x) { if (x.desde <= t) s = x.tipo; }); return s; }
  function subtitulos(t) {
    var idx = -1;
    for (var i = 0; i < lineas.length; i++) { if (lineas[i].t <= t) idx = i; else break; }
    if (idx === lineaActual) return;
    lineaActual = idx;
    if (etqViva) { var vieja = etqViva; vieja.classList.add('sale'); setTimeout(function () { vieja.remove(); }, 800); etqViva = null; }
    var L = idx >= 0 ? lineas[idx] : null;
    if (!L || !L.texto) return;
    var sig = lineas[idx + 1] ? lineas[idx + 1].t : L.t + 4, dur = sig - L.t;
    var partes = L.texto.split(/(\([^)]*\))/), palabras = [];
    partes.forEach(function (pt) { if (!pt.trim()) return; var eco = /^\(/.test(pt); pt.replace(/[()]/g, '').trim().split(/\s+/).forEach(function (w) { palabras.push({ w: w, eco: eco }); }); });
    var ventana = Math.min(dur * .6, palabras.length * .32 + .2), porPal = ventana / palabras.length;
    var sec = seccion(L.t), etq = el('div', 'hp-sub hp-sub-' + sec, '', subs);
    etq.style.setProperty('--rot', ((idx % 2 ? 1 : -1) * (.6 + (idx % 3) * .5)).toFixed(1) + 'deg');
    etq.style.setProperty('--d0', (-(t - L.t)).toFixed(3) + 's');
    var caja = el('div', 'hp-sub-txt', '', etq), ahora = t - L.t;
    palabras.forEach(function (p, i) {
      var limpio = p.w.toLowerCase().replace(/[^a-záéíóúñü]/g, '');
      var span = el('span', 'pal' + (p.eco ? ' eco' : '') + (CLAVES.test(limpio) ? ' clave' : ''), '', caja);
      span.style.setProperty('--d', (i * porPal + .15 - ahora).toFixed(3) + 's');
      el('span', 'pr', '', span).textContent = p.w;
      el('span', 'pa', '', span).textContent = p.w;
      caja.appendChild(document.createTextNode(' '));
    });
    etqViva = etq;
  }

  // ---------------------------------------------------------------- tiempo, medidas, dedo
  function ahora() { return window.__hpT != null ? window.__hpT : audio.currentTime; }
  function medir() {
    var vw = innerWidth, vh = innerHeight;
    u = Math.min(Math.max(vw / 900, vh / 1600), vh / 1300);
    escena.style.setProperty('--u', u.toFixed(5) + 'px');
    escena.classList.toggle('hp-ancho', 900 * u < vw - 4);
    planos.forEach(function (pl) {
      pl.capas.forEach(function (L) { L.e._t = null; });
      pl.raiz._t = null; pl.dentro._t = null;
    });
    lineaActual = -2;
    antesT = null;
    if (construida) todos(function (e) { e._t = null; });
  }
  function todos(fn) { Array.prototype.forEach.call(escena.querySelectorAll('.hp-p, .hp-j, .hp-props, .hp-rasgos, .hp-g, .hp-cortina, .hp-cortina-in, .hp-rodillo'), fn); if (impresion) impresion._t = null; }
  window.addEventListener('resize', function () { if (construida) medir(); });
  var deriva = { x: 0, y: 0 }, objetivoDeriva = { x: 0, y: 0 };
  function apuntar(x, y) { objetivoDeriva.x = (x / innerWidth - .5) * 50; objetivoDeriva.y = (y / innerHeight - .5) * 34; }
  window.addEventListener('pointermove', function (ev) { apuntar(ev.clientX, ev.clientY); }, { passive: true });
  window.addEventListener('touchmove', function (ev) { var t = ev.touches[0]; if (t) apuntar(t.clientX, t.clientY); }, { passive: true });
  // al tocar la pantalla se estampa un corazoncito con las dos placas
  var sellos = 0;
  window.addEventListener('pointerdown', function (ev) {
    if (!activa || !document.body.classList.contains('abierto') || sellos > 5) return;
    if (ev.target.closest && ev.target.closest('.bolsillo, .boton-pausa, .costurero, .cierre, button, a')) return;
    var s = el('div', 'hp-estampa', '<i class="r"></i><i class="a"></i>');
    s.style.left = ev.clientX + 'px'; s.style.top = ev.clientY + 'px';
    s.style.setProperty('--g', (Math.random() * 30 - 15).toFixed(1) + 'deg');
    sellos++;
    setTimeout(function () { s.remove(); sellos--; }, 1900);
  });

  function bucle(ts) {
    if (!activa) { corriendo = false; return; }
    requestAnimationFrame(bucle);
    var dt = Math.min(.1, (ts - (ultimoTs || ts)) / 1000);
    ultimoTs = ts;
    var t = ahora(), salto = antesT == null || Math.abs(t - antesT) > .5;
    antesT = t;
    var kd = 1 - Math.exp(-dt * 2);
    deriva.x += (objetivoDeriva.x - deriva.x) * kd; deriva.y += (objetivoDeriva.y - deriva.y) * kd;
    cuadro(t, dt || .016, salto);
  }

  window.Escenas = window.Escenas || {};
  window.Escenas.hecho = {
    el: escena,
    // arma la escena sin mostrarla (para hacerlo mientras el cierre sigue cerrado)
    preparar: function () { if (!construida) construir(); },
    activar: function () {
      if (!construida) construir();
      escena.classList.add('visible');
      if (activa) return;
      activa = true;
      medir();
      ultimoTs = 0;
      if (!corriendo) { corriendo = true; requestAnimationFrame(bucle); }
    },
    desactivar: function () {
      activa = false;
      escena.classList.remove('visible');
    },
    // para las pruebas: dibuja un cuadro en el segundo t
    cuadro: function (t) { window.__hpT = t; antesT = null; cuadro(t, .016, true); }
  };
})();
