// Escena "No digas nada" (LATIN MAFIA): una película muda dibujada en tinta, entintada a mano rollo por rollo.
// Empieza con la cuenta regresiva del proyector y el letrero del título. Rollo 1 (sepia): él habla frente a un
// micrófono de carbón en un teatro vacío; ella es la única en las butacas. Baja un letrero de "SILENCIO, POR FAVOR",
// el abrigo pesa mil kilos, baja una luna de papel y se sientan en ella; cuando ella se va, él se va borrando.
// Rollo 2 (azul de noche): afuera del teatro ella le cose el corazón, lo cubre de los fotógrafos con su paraguas rojo,
// se cuentan todo en letreritos, se abrazan; a él se le caen las letras y lo sellan "SILENCIADO"; luego caminan bajo
// la lluvia, la lluvia se detiene y bailan bajo corazones. Rollo 3 (ámbar): en un cuarto él flota de cabeza, se le
// prende un foco, el humo de un cerillo se vuelve corazón, su sombra es un niño con un globo; ella dibuja una puerta
// de gis que da a un fuerte de cobijas y ahí las lucecitas se apagan; la película se quema. En la oscuridad ella
// prende una vela, lo encuentra y lo cobija... y de la vela sale el color: el fuerte se levanta y están en el teatro,
// ahora a todo color, con la luna dorada. Beso en la mejilla, se cierra el telón: "Fin".
// Pensada primero para celular (vertical): el escenario mide 900x1600; en pantallas anchas se ve el cuadro de la
// película con su tira de perforaciones. Cada dibujo es una imagen SVG que se pinta una vez; lo que se mueve son
// capas (transform/opacity). Los personajes son muñecos articulados (cinemática inversa para las manos).
(function () {
  var escena = document.getElementById('escena-nada');
  var audio = document.getElementById('bg-music');
  var D = window.NadaTinta;
  if (!escena || !audio || !D || !D.teatroFuera) return;
  var f = D.f, PAL = D.PALETAS;
  var NS = 'http://www.w3.org/2000/svg';
  var R = 180 / Math.PI;

  var construida = false, activa = false, corriendo = false, u = 1;
  var escenario, pelicula, planos = [], subs, efx = {}, guia = {}, cartel = {};

  // ---------------------------------------------------------------- utilidades
  function el(tag, clase, html, padre) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (html) e.innerHTML = html;
    (padre || escena).appendChild(e);
    return e;
  }
  function urlSvg(vb, contenido, paleta) {
    return URL.createObjectURL(new Blob(['<svg xmlns="' + NS + '" viewBox="' + vb.join(' ') + '" preserveAspectRatio="none">' + D.revelar(contenido, paleta) + '</svg>'], { type: 'image/svg+xml' }));
  }
  function ubicar(d, bb) { d.style.cssText += ';--x:' + f(bb[0]) + ';--y:' + f(bb[1]) + ';--w:' + f(bb[2]) + ';--h:' + f(bb[3]); return d; }
  // una capa: imagen SVG (en coordenadas bb) que se acomoda en el padre a escala k, pintada con la paleta
  function capa(clase, bb, contenido, padre, k, paleta) {
    k = k || 1;
    var d = ubicar(el('div', 'nd-capa ' + (clase || ''), '', padre), [bb[0] * k, bb[1] * k, bb[2] * k, bb[3] * k]);
    var im = document.createElement('img');
    im.alt = '';
    im.decoding = 'async';
    im.draggable = false;
    im.src = urlSvg(bb, contenido, paleta);
    d.appendChild(im);
    return d;
  }
  function lugar(e, x, y) { e.style.left = 'calc(' + f(x) + ' * var(--u))'; e.style.top = 'calc(' + f(y) + ' * var(--u))'; return e; }
  function grupo(padre, clase, x, y) { return lugar(el('div', 'nd-g ' + (clase || ''), '', padre), x || 0, y || 0); }
  // texto en HTML dentro del mundo (tamaño en unidades del escenario)
  function texto(padre, clase, html, x, y, tam) { var e = lugar(el('div', 'nd-txt ' + (clase || ''), html, padre), x, y); e.style.fontSize = 'calc(' + f(tam) + ' * var(--u))'; return e; }
  function entre(t, a, b) { return t >= a && t < b; }
  function lim(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function suav(x) { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }
  function mezcla(a, b, k) { return a + (b - a) * k; }
  function rampa(t, a, b) { return suav((t - a) / (b - a)); }
  function lineal(t, a, b) { return lim((t - a) / (b - a), 0, 1); }
  // lo que no se ve tampoco se pinta (visibility), para que el teléfono no gaste en capas invisibles
  function mostrar(e, on) { var v = on ? '1' : '0'; if (e._o !== v) { e.style.opacity = v; e.style.visibility = on ? '' : 'hidden'; e._o = v; } }
  function opac(e, v) { v = (+v).toFixed(2); if (e._o !== v) { e.style.opacity = v; e.style.visibility = +v > 0 ? '' : 'hidden'; e._o = v; } }
  // redondea a 4 px de pantalla: la máscara de la oscuridad y el iris solo se vuelven a pintar si cambian de verdad
  function px4(v) { return Math.round(v * u / 4) * 4; }
  function ponerEn(e, p, rot, esc, esy) {
    var v = 'translate(' + f(p[0] * u) + 'px,' + f(p[1] * u) + 'px)' + (rot ? ' rotate(' + rot.toFixed(2) + 'deg)' : '') +
      (esy != null ? ' scale(' + (esc == null ? 1 : esc).toFixed(4) + ',' + esy.toFixed(4) + ')' : (esc != null && esc !== 1 ? ' scale(' + esc.toFixed(4) + ')' : ''));
    if (e._t !== v) { e.style.transform = v; e._t = v; }
  }
  function clase(e, c, on) { on = !!on; if (!e._c) e._c = {}; if (e._c[c] !== on) { e.classList.toggle(c, on); e._c[c] = on; } }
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
  // número pseudoaleatorio fijo para cada (n, m): el grano y las rayas salen iguales en las pruebas
  function azar(n, m) { var x = Math.sin(n * 127.1 + (m || 0) * 311.7) * 43758.5453; return x - Math.floor(x); }
  function colorDe(v, paleta) { return D.tono(v, PAL[paleta] || PAL.sepia); }
  function boca(t, a, b, base) { return entre(t, a, b) && Math.floor(t * 7.5) % 3 ? 'o' : (base || 'normal'); }

  // ---------------------------------------------------------------- planos (rollos): capas con paralaje, cámara e iris
  function crearPlano(id, ventana, paleta) {
    var raiz = el('div', 'nd-plano nd-plano-' + id, '', pelicula);
    var pl = { id: id, ventana: ventana, paleta: paleta, raiz: raiz, capas: [], cam: [[0, 450, 800, 1]], visible: null, clip: null };
    pl.capa = function (fac) { var e = el('div', 'nd-cam', '', raiz); pl.capas.push({ e: e, f: fac }); return e; };
    pl.pz = function (padre, c, p, k) { return capa(c, p.bb, p.svg, padre, k, paleta); };
    pl.dib = function (padre, c, bb, s, k) { return capa(c, bb, s, padre, k, paleta); };
    raiz.style.setProperty('--papel', colorDe(0, paleta));
    raiz.style.setProperty('--claro', colorDe(.16, paleta));
    raiz.style.setProperty('--medio', colorDe(.55, paleta));
    raiz.style.setProperty('--tinta', colorDe(.95, paleta));
    planos.push(pl);
    return pl;
  }
  function camara(pl, t) { return typeof pl.cam === 'function' ? pl.cam(t) : interpola(pl.cam, t); }
  function ponerCamara(pl, c, dx, dy) {
    pl.capas.forEach(function (L) {
      var ex = c[0] * L.f + 450 * (1 - L.f) + dx * (1 - L.f) * 2, ey = c[1] * L.f + 800 * (1 - L.f) + dy * (1 - L.f) * 2;
      var v = 'translate(' + f(450 * u) + 'px,' + f(800 * u) + 'px) scale(' + c[2].toFixed(4) + ') translate(' + f(-ex * u) + 'px,' + f(-ey * u) + 'px)';
      if (L.e._t !== v) { L.e.style.transform = v; L.e._t = v; }
    });
  }
  // dónde cae en pantalla (coordenadas del escenario) un punto del mundo con paralaje f
  function enPantalla(c, fac, x, y) {
    var ex = c[0] * fac + 450 * (1 - fac), ey = c[1] * fac + 800 * (1 - fac);
    return [(x - ex) * c[2] + 450, (y - ey) * c[2] + 800];
  }
  // el iris del cine mudo: el cuadro se recorta en un círculo (null = abierto)
  function ponerIris(pl, ir) {
    var v = ir ? 'circle(' + px4(Math.max(0, ir[2])) + 'px at ' + px4(ir[0]) + 'px ' + px4(ir[1]) + 'px)' : 'none';
    if (pl.clip !== v) { pl.raiz.style.clipPath = v; pl.raiz.style.webkitClipPath = v; pl.clip = v; }
  }
  // radio del iris: abre (de 0 a todo) o cierra (de todo a 0) entre a y b
  function irisAbre(t, a, b, p) { var k = lineal(t, a, b); return k >= 1 ? null : [p[0], p[1], 1900 * k * k]; }
  function irisCierra(t, a, b, p) { var k = 1 - lineal(t, a, b); return t < a ? null : [p[0], p[1], 1900 * k * k]; }
  // la oscuridad de la escena con un hoyo de luz (elipse en coordenadas del escenario)
  // (hoyo[4], si viene: dónde empieza la orilla en %, para una luz suave como la de una vela)
  function ponerOscuro(o, op, hoyo) {
    opac(o, op);
    var v = hoyo && op > 0 ? 'radial-gradient(' + Math.max(4, px4(hoyo[2])) + 'px ' + Math.max(4, px4(hoyo[3])) + 'px at ' + px4(hoyo[0]) + 'px ' + px4(hoyo[1]) + 'px, transparent ' + (hoyo[4] != null ? hoyo[4] : 96) + '%, #000 100%)' : 'none';
    if (o._m !== v) { o.style.webkitMaskImage = v; o.style.maskImage = v; o._m = v; }
  }
  function hoyoDe(c, x, y, rx, ry) { var p = enPantalla(c, 1, x, y); return [p[0], p[1], rx * c[2], ry * c[2]]; }

  // ---------------------------------------------------------------- los muñecos articulados (a cualquier escala K)
  function armarPersona(quien, K, padre, paleta, op) {
    op = op || {};
    var E = quien === 'el' ? D.EL : D.ELLA, p = { quien: quien, E: E, K: K, j: {}, ang: {}, paso: 0, amp: 0, mira: 0 };
    D.escalar(K);
    var raiz = el('div', 'nd-p nd-' + quien, '', padre), cuerpo = el('div', 'nd-cuerpo', '', raiz);
    raiz.style.setProperty('--pd', (-Math.random() * 5).toFixed(2) + 's');
    p.raiz = raiz; p.cuerpo = cuerpo;
    function junta(pad, x, y, nombre) { var j = lugar(el('div', 'nd-j' + (nombre ? ' j-' + nombre : ''), '', pad), x * K, y * K); if (nombre) p.j[nombre] = j; return j; }
    function pz(pad, c, pi) { return capa(c, pi.bb, pi.svg, pad, K, paleta); }
    var cAtras = junta(cuerpo, 0, E.cuello, 'cuelloAtras');
    pz(cAtras, 'pelo-atras', D.peloAtras(E));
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
    if (quien === 'el') { pz(cuerpo, 'torso ropa-abrigo', D.torso(E, 'abrigo')); pz(cuerpo, 'torso ropa-camisa', D.torso(E, 'camisa')); }
    else pz(cuerpo, 'torso', D.torso(E));
    p.pecho = junta(cuerpo, 26, -338, 'pecho');
    var cu = junta(cuerpo, 0, E.cuello, 'cuello');
    pz(cu, 'cara', D.cabeza(E));
    var ras = el('div', 'nd-rasgos', '', cu);
    p.rasgos = ras;
    ['normal', 'cerrados', 'risa', 'triste', 'o'].forEach(function (v) { pz(ras, 'r r-' + v, D.rasgos(E, v)); });
    pz(ras, 'parpados', D.parpados(E));
    pz(ras, 'chapas', D.chapas(E));
    if (quien === 'ella') pz(ras, 'lentes', D.lentes(E));
    pz(cu, 'pelo-frente', D.peloFrente(E));
    ['A', 'B'].forEach(function (lado, i) {
      var sx = i ? 1 : -1;
      var hom = junta(cuerpo, sx * E.hombro, -352, 'hom' + lado);
      if (quien === 'el') { pz(hom, 'brazo ropa-abrigo', D.brazo(E, 'abrigo')); pz(hom, 'brazo ropa-camisa', D.brazo(E, 'camisa')); }
      else pz(hom, 'brazo', D.brazo(E));
      var codo = junta(hom, 0, E.largos[0], 'codo' + lado);
      if (quien === 'el') { pz(codo, 'antebrazo ropa-abrigo', D.antebrazo(E, 'abrigo')); pz(codo, 'antebrazo ropa-camisa', D.antebrazo(E, 'camisa')); }
      else pz(codo, 'antebrazo', D.antebrazo(E));
      var mun = junta(codo, 0, E.largos[1], 'mun' + lado);
      pz(mun, 'mano', D.mano(E, -sx));
      var pr = el('div', 'nd-props', '', mun);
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
  // pose: { A, B: destino de cada muñeca (coordenadas del muñeco: pies en 0,0), sA, sB, cara, mira, cuello, cuerpo, clases }
  function pose(extra) {
    var po = { A: [-58, -190], B: [58, -190], sA: 1, sB: -1, cara: 'normal', mira: 0, cuello: 0, cuerpo: 0, clases: '' };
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
    var camina = Math.abs(vx) > 22 && !salto && !po.quieto && po.clases.indexOf('sentado') < 0;
    if (camina) p.paso += Math.abs(vx) * dt / 34;
    p.amp = mezcla(p.amp, camina ? 1 : 0, salto ? 1 : 1 - Math.exp(-dt * 8));
    var sw = Math.sin(p.paso) * 16 * p.amp;
    obj.cadA = sw; obj.cadB = -sw;
    obj.rodA = Math.max(0, Math.sin(p.paso)) * -22 * p.amp; obj.rodB = Math.max(0, -Math.sin(p.paso)) * 22 * p.amp;
    obj.tobA = -obj.cadA - obj.rodA; obj.tobB = -obj.cadB - obj.rodB;
    var k = salto ? 1 : 1 - Math.exp(-dt * (po.rapido ? 10 : 5.5));
    for (var n in obj) {
      var cur = p.ang[n], dest = obj[n];
      if (n.indexOf('hom') === 0 || n.indexOf('codo') === 0) { while (dest - cur > 180) dest -= 360; while (dest - cur < -180) dest += 360; }
      p.ang[n] = (n.indexOf('cad') === 0 || n.indexOf('rod') === 0 || n.indexOf('tob') === 0) ? dest : cur + (dest - cur) * k;
    }
    p.ang.propsA = -(p.ang.homA + p.ang.codoA) - p.ang.cuerpo;
    p.ang.propsB = -(p.ang.homB + p.ang.codoB) - p.ang.cuerpo;
    ['homA', 'codoA', 'homB', 'codoB', 'cadA', 'rodA', 'cadB', 'rodB', 'tobA', 'tobB', 'cuello'].forEach(function (n) {
      var js = n === 'cuello' ? [p.j.cuello, p.j.cuelloAtras] : [p.j[n]];
      var v = 'rotate(' + (Math.round(p.ang[n] * 4) / 4) + 'deg)';
      js.forEach(function (e) { if (e && e._t !== v) { e.style.transform = v; e._t = v; } });
    });
    ['propsA', 'propsB'].forEach(function (n) { var v = 'rotate(' + (Math.round((p.ang[n] - (pos.rot || 0)) * 4) / 4) + 'deg)'; if (p[n]._t !== v) { p[n].style.transform = v; p[n]._t = v; } });
    var rot = (pos.rot || 0) + p.ang.cuerpo, esc = pos.esc || 1, esx = pos.esx == null ? 1 : pos.esx;
    var tr = 'translate(' + f(pos.x * u) + 'px,' + f(pos.y * u) + 'px) rotate(' + rot.toFixed(2) + 'deg)' + (esc !== 1 || esx !== 1 ? ' scale(' + (esc * esx).toFixed(4) + ',' + esc.toFixed(4) + ')' : '');
    if (p.raiz._t !== tr) { p.raiz.style.transform = tr; p.raiz._t = tr; }
    p.mira = mezcla(p.mira, po.mira, salto ? 1 : 1 - Math.exp(-dt * 4));
    var mr = 'translateX(' + f(p.mira * 4.5 * p.K * u) + 'px)';
    if (p.rasgos._t !== mr) { p.rasgos.style.transform = mr; p.rasgos._t = mr; }
    var c = 'nd-p nd-' + p.quien + ' cara-' + po.cara + (po.clases ? ' ' + po.clases : '') + (camina ? ' camina' : '');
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
    var E = p.E, L = E.largos, sx = lado === 'A' ? -1 : 1;
    var a1 = (p.ang['hom' + lado] + 90) / R, a2 = (p.ang['hom' + lado] + p.ang['codo' + lado] + 90) / R;
    var x = sx * E.hombro + Math.cos(a1) * L[0] + Math.cos(a2) * (L[1] + 16), y = -352 + Math.sin(a1) * L[0] + Math.sin(a2) * (L[1] + 16);
    return aMundo(p, x, y);
  }
  // un punto de la cara (coordenadas de la cabeza: cuello en 0,0) en el mundo, siguiendo la inclinación del cuello
  function caraMundo(p, x, y) {
    var a = p.ang.cuello / R;
    return aMundo(p, x * Math.cos(a) - y * Math.sin(a), p.E.cuello + x * Math.sin(a) + y * Math.cos(a));
  }
  // los pies que corresponden a un centro de cuerpo (para girar a alguien sobre su centro y no sobre los pies)
  function piesDeCentro(cx, cy, rot, K) { var a = rot / R, h = 270 * K; return { x: cx - Math.sin(a) * h, y: cy + Math.cos(a) * h, rot: rot }; }
  // la mano hacia un punto del mundo (en coordenadas del muñeco)
  function hacia(p, pos, X, Y) { return aLocal(p, X, Y, pos); }

  // ---------------------------------------------------------------- piezas que se repiten
  // el abrigo suelto (para cuando se lo quitan): torso y mangas colgando, con los pies del muñeco en 0,0
  function abrigoSuelto(K) {
    D.escalar(K);
    var E = D.EL, s = D.torso(E, 'abrigo').svg;
    [-1, 1].forEach(function (sx) {
      s += '<g transform="translate(' + (sx * E.hombro) + ' -352) rotate(' + (-sx * 6) + ')">' + D.brazo(E, 'abrigo').svg + '<g transform="translate(0 ' + E.largos[0] + ')">' + D.antebrazo(E, 'abrigo').svg + '</g></g>';
    });
    D.escalar(1);
    return { bb: [-120, -400, 240, 330], svg: s };
  }
  // la lluvia (o los corazones, o los pétalos): una tira que baja sin fin, en pantalla
  function hacerLluvia(pl, pieza, clase) {
    var caja = el('div', 'nd-lluvia ' + (clase || ''), '', pl.raiz), tira = el('div', 'nd-lluvia-tira', '', caja);
    [-800, 0, 800].forEach(function (y) { capa('', [0, y, 900, 800], '<g transform="translate(0 ' + y + ')">' + pieza.svg + '</g>', tira, 1, pl.paleta); });
    return caja;
  }

  // ======================================================================= ROLLO 1: el teatro (8.1 – 51.3)
  var P1 = {}, PISO1 = 1160;
  function planoTeatro() {
    var pl = crearPlano('teatro', [7.4, 51.35], 'sepia');
    var cFondo = pl.capa(.95), cTramoya = pl.capa(.985), cSala = pl.capa(1), cPiso = pl.capa(1), cMarco = pl.capa(1), cFrente = pl.capa(1.07);
    pl.pz(cFondo, '', D.fondoTeatro());
    // las estrellas de papel (bajan del telar con la luna)
    P1.estrellas = [[180, 560, 34], [300, 470, 26], [620, 450, 30], [742, 590, 26], [520, 500, 22]].map(function (s) {
      var g = grupo(cTramoya, '', s[0], -900);
      pl.pz(g, '', D.estrellaPapel(s[2], 1700));
      return { e: g, x: s[0], y: s[1] };
    });
    P1.letrero = grupo(cTramoya, '', 450, -700);
    pl.pz(P1.letrero, '', D.letrero(580, 130));
    texto(P1.letrero, 'nd-letrero', 'SILENCIO,<br><small>por favor</small>', 0, 65, 44);
    // la sala vacía (contraplano, más abajo en el mundo) con ella sentada en la fila 2
    pl.pz(cSala, '', D.sala());
    ['SALIDA', 'SALIDA'].forEach(function (s, i) { texto(cSala, 'nd-salida', s, i ? 780 : 120, 2447, 18); });
    var pt = D.platea(2);
    pl.pz(cSala, '', pt.atras);
    P1.ellaSala = armarPersona('ella', .8, cSala, pl.paleta);
    pl.pz(cSala, '', pt.frente);
    // el escenario
    pl.pz(cPiso, '', D.tablado());
    P1.foco = grupo(cPiso, '', 0, 0);
    pl.dib(P1.foco, '', [0, -200, 900, 1500], D.relleno(D.ovalo(380, PISO1 + 10, 170, 40), D.C.luz, .5) + D.relleno('M300 -200L460 -200L560 ' + PISO1 + 'L200 ' + PISO1 + 'Z', D.C.luz, .1));
    P1.luna = grupo(cPiso, 'nd-luna', 450, -900);
    pl.pz(P1.luna, '', D.lunaCuna(230, 2000));
    P1.abrigo = grupo(cPiso, 'nd-abrigo', 0, 0);
    pl.pz(P1.abrigo, '', abrigoSuelto(.95), .95);
    var etq = D.etiqueta();
    P1.etqAbrigo = grupo(P1.abrigo, '', 26 * .95, -338 * .95);
    pl.pz(P1.etqAbrigo, '', etq, 1.5);
    texto(P1.etqAbrigo, 'nd-kg', '1000<br>kg', 0, 52 * 1.5, 30);
    P1.el = armarPersona('el', .95, cPiso, pl.paleta);
    P1.etq = grupo(P1.el.pecho, 'nd-etiqueta', 0, 0);
    pl.pz(P1.etq, '', etq, 1.5);
    texto(P1.etq, 'nd-kg', '1000<br>kg', 0, 52 * 1.5, 30);
    P1.ella = armarPersona('ella', .93, cPiso, pl.paleta);
    P1.mic = grupo(cPiso, '', 380, PISO1);
    pl.pz(P1.mic, '', D.microfono(), .95);
    P1.pum = grupo(cPiso, 'nd-pum', 420, PISO1 + 4);
    pl.pz(P1.pum, '', D.polvo(300));
    texto(P1.pum, 'nd-pum-txt', '¡PUM!', 0, -150, 92);
    // marco del escenario
    pl.pz(cMarco, '', D.telonLado(-1));
    pl.pz(cMarco, '', D.telonLado(1));
    pl.pz(cMarco, '', D.bambalina());
    pl.pz(cMarco, '', D.proscenio());
    pl.pz(cMarco, '', D.candilejas());
    P1.candLuz = pl.pz(cMarco, '', D.candilejasLuz());
    pl.pz(cFrente, '', D.butacasSilueta());
    P1.oscuro = el('div', 'nd-oscuro', '', pl.raiz);
    P1.oscuro.style.background = colorDe(1, 'sepia');

    pl.cam = [[8.1, 400, 900, 1.3], [12.7, 410, 890, 1.38],
      [12.72, 450, 2960, 1.0], [15.2, 450, 3000, 1.22],
      [15.22, 450, 780, 1.0], [17.48, 450, 800, 1.02],
      [17.5, 450, 840, 1.0], [20.5, 460, 860, 1.06],
      [22.6, 470, 880, 1.2], [28.0, 470, 890, 1.22],
      [28.05, 450, 780, .96], [29.98, 450, 740, .98],
      [30.0, 450, 820, 1.2], [33.48, 450, 770, 1.26],
      [33.5, 450, 860, 1.0], [46.7, 420, 900, 1.12], [49.0, 440, 900, 1.12], [51.3, 470, 900, 1.16]];
    pl.cuadro = function (t, dt, salto, c) {
      var e = P1.el, a = P1.ella, s = P1.ellaSala;
      var pe = { x: 380, y: PISO1 }, pa = { x: 560, y: PISO1 };
      var poE = { cara: 'normal', A: [-58, -190], B: [58, -190] }, poA = { cara: 'normal' };
      var verElla = t >= 17.5, sinAbrigo = t >= 25.62, micOn = t < 28.05, luna = null, oscuro = 0, hoyo = null, focoOn = 0, candOn = 0, ir = null;
      // ---- él habla frente al micrófono
      if (t < 17.5) {
        poE.cara = boca(t, 8.12, 12.5);
        poE.A = [-8, -262];
        poE.B = [70 + Math.sin(t * 2.2) * 22, -300 + Math.cos(t * 1.7) * 34];
        poE.mira = t > 11.6 ? .6 : 0;
        if (t >= 15.22) { poE.cara = t < 16.41 ? 'o' : 'triste'; poE.B = [62, -200]; poE.mira = 0; }
        oscuro = .62; focoOn = 1;
        hoyo = hoyoDe(c, 380, 880, 230, 380);
        if (t >= 16.41) { var kc = rampa(t, 16.41, 16.75); hoyo = hoyoDe(c, 380, 880, 230 * (1 - kc), 380 * (1 - kc)); oscuro = mezcla(.62, .96, kc); }
      } else if (t < 28.05) {
        candOn = 1;
        var kk = rampa(t, 18.0, 19.4);
        pe.x = mezcla(380, 410, kk); pa.x = mezcla(560, 530, rampa(t, 19.0, 20.2));
        poE.cara = t < 18.2 ? 'o' : 'normal'; poA.cara = t < 18.2 ? 'o' : 'normal';
        poE.mira = 1; poA.mira = -1;
        poE.A = kk < .5 ? [-8, -262] : [-58, -190];
        if (t >= 21.0 && t < 23.7) { poA.B = [12, -376]; poA.sB = 1; poE.cara = 'risa'; }
        if (t >= 23.76) {
          // el abrigo pesa mil kilos
          var hund = rampa(t, 23.8, 24.4) * (1 - rampa(t, 25.6, 26.2));
          poE.cara = sinAbrigo ? 'normal' : 'triste'; poE.cuello = 8 * hund; poE.A = [-70, mezcla(-190, -130, hund)]; poE.B = [70, mezcla(-190, -130, hund)];
          pe.y = PISO1 + 6 * hund;
          if (entre(t, 24.6, 25.8)) {
            var ka = rampa(t, 24.6, 25.2), hA = aMundo(e, -46, -362), hB = aMundo(e, 46, -362);
            if (t >= 25.62) { hA[1] -= 12; hB[1] -= 12; }
            var la = hacia(a, pa, hA[0], hA[1]), lb = hacia(a, pa, hB[0], hB[1]);
            poA.A = [mezcla(-58, la[0], ka), mezcla(-190, la[1], ka)]; poA.B = [mezcla(58, lb[0], ka), mezcla(-190, lb[1], ka)];
            poA.sA = -1; poA.sB = -1; poA.cara = 'o';
          }
          if (t >= 26.0) {
            poE.cara = 'risa'; poA.cara = 'risa';
            var est = rampa(t, 26.3, 26.9) * (1 - rampa(t, 27.3, 27.9));
            poE.A = [mezcla(-58, -118, est), mezcla(-190, -560, est)]; poE.B = [mezcla(58, 118, est), mezcla(-190, -560, est)];
          }
        }
      } else if (t < 30.0) {
        // baja la luna de papel
        candOn = 1 - .6 * rampa(t, 28.05, 29); oscuro = .38 * rampa(t, 28.05, 29);
        luna = [450, mezcla(-900, 700, rampa(t, 28.1, 29.9)), Math.sin(t * 1.1) * 2];
        pe.x = 330; pa.x = 600; poE.cara = 'o'; poA.cara = 'o'; poE.mira = .4; poA.mira = -.4;
        hoyo = hoyoDe(c, 450, 700, 330, 330);
      } else if (t < 33.5) {
        // sentados en la luna, que sube
        candOn = .4; oscuro = .38;
        luna = [450, mezcla(820, 690, rampa(t, 30.0, 33.4)), Math.sin(t * .9) * 2.2];
        var giro = luna[2] / R, ca = Math.cos(giro), sa = Math.sin(giro);
        var apoyo = rampa(t, 30.8, 31.6);
        [[e, pe, -72], [a, pa, 76 - 8 * apoyo]].forEach(function (q) { q[1].x = luna[0] + q[2] * ca - 305 * sa; q[1].y = luna[1] + q[2] * sa + 305 * ca; q[1].rot = luna[2]; });
        poE.clases = 'sentado sonrojo'; poE.A = [-36, -232]; poE.B = [40, -232]; poE.mira = .5;
        poA.clases = 'sentado'; poA.A = [-40, -232]; poA.B = [36, -232]; poA.cara = apoyo > .5 ? 'cerrados' : 'normal'; poA.cuello = -13 * apoyo; pa.rot = (pa.rot || 0) - 3 * apoyo;
        hoyo = hoyoDe(c, 450, luna[1] + 40, 360, 330);
      } else {
        // ella se va... y él se va borrando
        luna = [450, 930, 0];
        pe.x = 420; pe.y = 930 + 305; pe.rot = 0;
        poE.clases = 'sentado'; poE.A = [-36, -232]; poE.B = [40, -232];
        poE.cara = t < 35 ? 'normal' : 'triste'; poE.mira = t < 37.5 ? 1 : 0; poE.cuello = 8 * rampa(t, 38, 39.5);
        var va = rampa(t, 33.9, 37.4), vuelve = rampa(t, 49.0, 49.8);
        pa.x = mezcla(mezcla(560, 1010, va), 540, vuelve); poA.mira = t < 35 ? -1 : 0; poA.cara = t < 49 ? 'triste' : 'o';
        oscuro = .5 * (1 - vuelve); candOn = vuelve * .8;
        hoyo = hoyoDe(c, 420, 980, 250, 330);
        if (t >= 49.8) {
          var kt = rampa(t, 49.8, 50.3), m = manoMundo(e, 'B'), lm = hacia(a, pa, m[0], m[1]);
          poA.A = [mezcla(-58, lm[0], kt), mezcla(-190, lm[1], kt)]; poA.sA = -1; poA.cara = 'risa';
          poE.B = [56, -250]; poE.cara = t > 50.1 ? 'risa' : 'o'; poE.cuello = 0; poE.mira = 1;
        }
        var cen = enPantalla(c, 1, 420, 960);
        var rr = t < 49 ? mezcla(1900, mezcla(560, mezcla(420, mezcla(300, 210, rampa(t, 46.8, 48.5)), rampa(t, 42.4, 44.5)), rampa(t, 38, 40)), rampa(t, 34, 36.5)) : mezcla(210, 1900, rampa(t, 49.0, 49.9));
        if (rr < 1800) ir = [cen[0], cen[1], rr];
      }
      // ---- muñecos
      aplicarPersona(e, pose(poE), pe, dt, salto);
      clase(e.raiz, 'camisa', sinAbrigo);
      var borra = t < 42.42 ? 1 : (t < 49.6 ? mezcla(mezcla(1, .45, rampa(t, 42.42, 46.6)), .14, rampa(t, 46.8, 48.6)) : mezcla(.14, 1, rampa(t, 49.6, 50.3)));
      opac(e.raiz, borra);
      mostrar(a.raiz, verElla);
      if (verElla) aplicarPersona(a, pose(poA), pa, dt, salto);
      mostrar(s.raiz, entre(t, 12.72, 15.22));
      if (entre(t, 12.72, 15.22)) {
        var barb = rampa(t, 13.8, 14.4);
        aplicarPersona(s, pose({ clases: 'sentado' + (t > 14.2 ? ' sonrojo' : ''), A: [-26, -214], B: [mezcla(26, 18, barb), mezcla(-214, -352, barb)], sB: 1, cara: 'normal', mira: .2, cuello: -4 }), { x: 450, y: D.FILAS[2][0] }, dt, salto);
        oscuro = .34; hoyo = hoyoDe(c, 450, 3010, 240, 300);
      }
      // ---- utilería
      mostrar(P1.mic, micOn);
      var tagK = rampa(t, 23.76, 23.95);
      mostrar(P1.etq, t >= 23.76 && !sinAbrigo);
      ponerEn(P1.etq, [0, 0], Math.sin(t * 5) * 12 * (1 - tagK * .5), .4 + .6 * tagK);
      // el abrigo se cae: ¡PUM!
      mostrar(P1.abrigo, sinAbrigo && t < 28.05);
      if (sinAbrigo && t < 28.05) {
        var K = .95, cae = lineal(t, 25.75, 26.0), sy = 1, ty = -12 * rampa(t, 25.62, 25.75), sx = 1;
        if (t >= 25.75) { ty = 98 * K * cae * cae; }
        if (t >= 26.0) { var ap = rampa(t, 26.0, 26.12); sy = mezcla(1, .32, ap); sx = mezcla(1, 1.22, ap); ty = 98 * K * sy; }
        ponerEn(P1.abrigo, [410, PISO1 + ty], 0, sx, sy);
      }
      var pum = t >= 26.0 && t < 27.6;
      if (pum) ponerEn(P1.pum, [0, 0], 0, mezcla(1.35, 1, rampa(t, 26.0, 26.18)) * (1 + rampa(t, 26.9, 27.6) * .15));
      opac(P1.pum, pum ? 1 - rampa(t, 27.0, 27.6) : 0);
      // el letrero de silencio
      var ly = -700;
      if (entre(t, 15.22, 18.8)) {
        ly = mezcla(-700, 440, rampa(t, 15.25, 15.85));
        if (t > 15.85) ly += Math.sin((t - 15.85) * 13) * 26 * Math.exp(-(t - 15.85) * 4);
        ly -= 1100 * rampa(t, 17.6, 18.7);
      }
      ponerEn(P1.letrero, [0, ly + 700], Math.sin(t * 1.6) * 1.5);
      // la luna y las estrellas
      mostrar(P1.luna, !!luna);
      if (luna) ponerEn(P1.luna, [0, luna[1] + 900], luna[2]);
      P1.estrellas.forEach(function (st, i) {
        var y = -900, rot = Math.sin(t * 1.3 + i) * 4;
        if (t >= 28.1) y = mezcla(-900, st.y, rampa(t, 28.2 + i * .25, 29.6 + i * .25));
        var cae = 38.4 + i * .9;
        if (t >= 33.5 && t >= cae) { var kf = lineal(t, cae, cae + .6); y = mezcla(st.y, PISO1 - 20, kf * kf); rot = 160 * kf + i * 20; if (kf >= 1) y += Math.abs(Math.sin((t - cae - .6) * 12)) * 16 * Math.exp(-(t - cae - .6) * 5); }
        if (t >= 49) y = mezcla(y, -900, rampa(t, 49, 50));
        ponerEn(st.e, [0, y + 900], rot);
      });
      opac(P1.foco, focoOn);
      opac(P1.candLuz, candOn);
      ponerOscuro(P1.oscuro, oscuro, hoyo);
      // iris: abre sobre él; al final cierra sobre los dos
      if (t < 9.0) ir = irisAbre(t, 8.1, 9.0, enPantalla(c, 1, 380, 800));
      if (t >= 50.4) ir = irisCierra(t, 50.4, 51.25, enPantalla(c, 1, 480, 900));
      return ir;
    };
    return pl;
  }

  // ======================================================================= ROLLO 2: la calle de noche (51.3 – 121)
  var P2 = {}, BANQ = 1250;
  // el centro de los dos mientras caminan bajo la lluvia
  function medio2(t) { return 2300 + (lim(t, 85.4, 93.46) - 85.5) * 126; }
  function planoCalle() {
    var pl = crearPlano('calle', [51.2, 121.25], 'noche');
    var cCielo = pl.capa(.35), cCalle = pl.capa(1), cLuz = pl.capa(1), cGente = pl.capa(1);
    pl.dib(cCielo, '', [-1200, -700, 6200, 2400], D.cielo(-1200, 5000, -700, 1700, 3));
    // la fachada del teatro, la cuadra de ladrillo con la banca y el calendario, las tiendas y la placita
    pl.dib(cCalle, '', [-300, -200, 1160, 2000], D.teatroFuera() + D.banqueta(-300, 860, 1180, 1290) + D.adoquines(-300, 860, 1316, 1800, 8));
    texto(cCalle, 'nd-marquesina', 'NO DIGAS NADA<small>hoy · función única</small>', 330, 612, 52);
    pl.dib(cCalle, '', [850, 40, 1160, 1760], D.edificio(860, 560, 100, 1190, { ladrillo: true, semilla: 4, luz: .35 }) + D.edificio(1420, 520, 160, 1190, { semilla: 5 }) +
      D.banqueta(860, 2000, 1180, 1290) + D.adoquines(860, 2000, 1316, 1800, 9) + D.banca(1250, BANQ, 270) + D.farol(1900, BANQ, 640));
    pl.dib(cCalle, '', [1940, 0, 1800, 1800], D.edificio(1960, 600, 40, 600, { semilla: 6, hasta: 560 }) + D.tienda(1960, 600, 600, 1190, 'sombreros', 3) + D.toldo(1950, 640, 620, 120) +
      D.edificio(2560, 540, 80, 1190, { ladrillo: true, semilla: 7 }) + D.edificio(3100, 600, 40, 600, { semilla: 8, hasta: 560 }) + D.tienda(3100, 600, 600, 1190, 'pasteles', 5) +
      D.toldo(3090, 640, 620, 120) + D.banqueta(1940, 3740, 1180, 1290) + D.adoquines(1940, 3740, 1316, 1800, 10) + D.banca(3420, BANQ, 270) +
      D.charco(2500, 1450, 160) + D.charco(2950, 1390, 140) + D.charco(3300, 1520, 200));
    pl.dib(cCalle, '', [3700, 300, 1500, 1500], D.edificio(3720, 480, 420, 1190, { semilla: 9 }) + D.edificio(4200, 520, 360, 1190, { ladrillo: true, semilla: 10 }) +
      D.edificio(4720, 460, 440, 1190, { semilla: 11 }) + D.banqueta(3700, 5200, 1180, 1290) + D.adoquines(3700, 5200, 1316, 1800, 11) + D.farol(4250, BANQ, 660) +
      D.charco(3950, 1420, 180) + D.charco(4520, 1500, 220) + D.charco(4180, 1610, 160));
    // el calendario: las hojas vuelan hasta que queda "ayer"
    P2.cal = grupo(cCalle, '', 1250, 520);
    pl.pz(P2.cal, '', D.calendario());
    lugar(el('div', 'nd-hoja ayer', 'AYER', P2.cal), 0, 101);
    P2.hojas = [10, 11, 12, 13, 14].map(function (n) { return lugar(el('div', 'nd-hoja', '' + n, P2.cal), 0, 101); });
    pl.pz(cLuz, '', D.farolLuz(1900, BANQ, 640));
    pl.pz(cLuz, '', D.farolLuz(4250, BANQ, 660));
    // los fotógrafos de prensa
    P2.fotos = [[150, -350, 1, 0, 1], [262, -260, 1, 1, .92], [745, 1260, -1, 0, 1]].map(function (q) {
      var g = grupo(cGente, '', q[0], BANQ);
      pl.pz(g, '', D.fotografo(q[2], q[3]), .95 * q[4]);
      var de = grupo(cGente, '', 0, 0);
      pl.pz(de, '', D.destello(120));
      var hu = grupo(cGente, '', 0, 0);
      pl.pz(hu, '', D.humito(150, 5 + q[3]));
      return { e: g, x: q[0], x0: q[1], sx: q[2], k: .95 * q[4], destello: de, humo: hu, flash: q[3] ? -552 : -532 };
    });
    P2.el = armarPersona('el', .95, cGente, pl.paleta);
    P2.ella = armarPersona('ella', .93, cGente, pl.paleta);
    // el corazón partido, sus puntadas y la aguja; el corazón ya sano que sube
    P2.cor = grupo(cGente, '', 0, 0);
    P2.corRoto = pl.pz(P2.cor, '', D.corazonPapel(150, true), .95);
    P2.puntadas = [[-6, -53], [-1, -27], [1, -2], [-1, 24], [4, 55]].map(function (q) { var g = grupo(P2.cor, '', q[0] * .95, q[1] * .95); pl.pz(g, '', D.puntada(), 2.2); return g; });
    P2.aguja = grupo(P2.ella.propsA, '', 0, 0);
    pl.pz(P2.aguja, '', D.aguja(), .93);
    P2.sano = grupo(cGente, '', 0, 0);
    pl.dib(P2.sano, '', [-130, -130, 260, 260], D.relleno(D.ovalo(0, 0, 120, 120), D.C.luz, .22) + D.corazonPapel(150).svg);
    // lágrimas
    P2.lagrimas = [0, 1].map(function () { var g = grupo(cGente, '', 0, 0); pl.dib(g, '', [-8, -14, 16, 24], D.tinta('M0 -12Q8 2 0 8Q-8 2 0 -12Z', D.C.luz, { w: 1.2 })); return g; });
    // el paraguas rojo (el origen es donde se agarra el mango)
    P2.paraguas = grupo(cGente, 'nd-paraguas', 0, 0);
    var pi = D.paraguas(380);
    pl.pz(grupo(P2.paraguas, '', 0, -200 * .95), '', pi, .95);
    // el chorro de agua al exprimir la manga
    P2.chorro = grupo(cGente, '', 0, 0);
    pl.dib(P2.chorro, '', [-40, -10, 80, 300], D.trazo('M-6 0Q-12 60 -4 120T-8 240M4 0Q10 80 2 150T6 250M0 6Q2 90 -2 180T0 270', D.C.luz, 3.4) + D.relleno(D.ovalo(0, 276, 34, 9), D.C.luz, .7));
    // las tarjetitas que se cuentan
    var dichos = ['¿y tú?', 'yo también', '¡no!', 'jaja', '…', '¿en serio?', 'te cuento', '♥', 'perdón', 'gracias'];
    P2.tarjetas = dichos.map(function (d) { var g = grupo(cGente, '', 0, 0); el('div', 'nd-tarjeta', '', g).textContent = d; return g; });
    // el globo de texto al que se le caen las letras, y el sello
    P2.globo = grupo(cGente, '', 2075, 610);
    var globo = el('div', 'nd-globo', '', P2.globo);
    P2.letras = Array.from('Te quiero decir que…').map(function (ch) { var b = el('b', '', '', globo); b.textContent = ch === ' ' ? ' ' : ch; return b; });
    D.sembrar(91);
    P2.orden = P2.letras.map(function (x, i) { return [D.rnd(), i]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
    P2.sello = grupo(cGente, '', 2075, 610);
    el('div', 'nd-sello', 'SILENCIADO', P2.sello);
    // el sueño de ella: la luna de papel en una burbuja
    P2.sueno = grupo(cGente, '', 3520, 520);
    var lun = D.lunaCuna(62, 1), bur = D.burbuja(300, 220);
    pl.dib(P2.sueno, '', [-220, -170, 440, 420], bur.svg + '<g transform="translate(0 -30)">' + lun.svg + '</g>' + D.tinta(D.estrellaD(-84, -40, 16, 0), D.C.estrella, { w: 1.4 }) + D.tinta(D.estrellaD(86, -54, 12, 10), D.C.estrella, { w: 1.4 }));
    P2.lluvia = hacerLluvia(pl, D.lluvia(900, 800, 2, 120));
    P2.corazones = hacerLluvia(pl, D.lluviaCorazones(900, 800, 6), 'lenta');
    P2.flash = el('div', 'nd-destello', '', pl.raiz);

    var KC = [[51.3, 330, 960, 1.45], [55.6, 340, 950, 1.5],
      [55.72, 440, 900, 1.08], [60.1, 450, 890, 1.04],
      [60.17, 1250, 900, 1.2], [64.6, 1250, 900, 1.24],
      [64.69, 1250, 880, 1.1], [69.1, 1255, 880, 1.12],
      [69.2, 2080, 920, 1.22], [75.1, 2080, 910, 1.3],
      [75.22, 2075, 880, 1.28], [83.7, 2075, 870, 1.34],
      [93.46, 3340, 930, 1.28], [97.8, 3340, 925, 1.3],
      [97.86, 3420, 860, 1.16], [102.95, 3420, 850, 1.2],
      [103.0, 3420, 900, 1.2], [104.45, 3420, 900, 1.16],
      [104.5, 4350, 880, 1.0], [112, 4350, 900, 1.08], [116.5, 4350, 900, 1.2], [121, 4350, 880, 1.34]];
    pl.cam = function (t) { if (entre(t, 83.7, 93.46)) return [medio2(t) + 30, 900, 1.08]; return interpola(KC, t); };
    var FLASH = [[56.6, 0], [57.3, 1], [58.05, 2], [58.8, 0], [59.3, 1]];
    pl.cuadro = function (t, dt, salto, c) {
      var e = P2.el, a = P2.ella, ir = null;
      var pe = { x: 260, y: BANQ }, pa = { x: 400, y: BANQ }, poE = { clases: 'camisa' }, poA = {}, par = null, corazon = null;
      if (t < 55.72) {
        // ella le cose el corazón partido
        var hc = aMundo(e, 0, -300);
        corazon = [hc[0], hc[1], 1];
        var bolsa = rampa(t, 55.15, 55.6);
        if (bolsa > 0) { var bo = aMundo(e, 24, -322); corazon = [mezcla(hc[0], bo[0], bolsa), mezcla(hc[1], bo[1], bolsa), 1 - .8 * bolsa]; }
        var mA = hacia(e, pe, corazon[0] - 64, corazon[1] + 14), mB = hacia(e, pe, corazon[0] + 64, corazon[1] + 14);
        poE.A = bolsa > .3 ? [-58, -190] : mA; poE.B = bolsa > .3 ? [24, -300] : mB; poE.sA = -1; poE.sB = 1;
        poE.cara = t < 54.9 ? 'triste' : 'normal'; poE.mira = .6; poE.cuello = 6;
        var cos = lineal(t, 52.2, 55.0) * 5, cual = Math.min(4, Math.floor(cos)), pu = P2.puntadas[cual];
        var px = corazon[0] + [-6, -1, 1, -1, 4][cual] * .95, py = corazon[1] + [-53, -27, -2, 24, 55][cual] * .95;
        var lp = hacia(a, pa, px + 30 + Math.sin(t * 9) * 16, py + 34 + Math.cos(t * 9) * 8);
        poA.A = t < 55.0 ? lp : [-58, -190]; poA.sA = -1; poA.cara = 'normal'; poA.mira = -1; poA.cuello = -6;
      } else if (t < 60.17) {
        // un hombre más llorando: llegan los fotógrafos y ella lo cubre con el paraguas
        pe.x = 420; pa.x = 540;
        poE.cara = 'triste'; poE.A = [-40, -250]; poE.B = [40, -250]; poE.cuello = 4;
        poA.cara = t < 56.9 ? 'o' : 'normal'; poA.mira = -1;
        if (t >= 56.9) {
          var lado = (t >= 58.0 && t < 58.75) ? 1 : -1, abre = rampa(t, 56.9, 57.2);
          var objetivo = lado < 0 ? [pe.x - 16, BANQ - 330] : [pa.x + 36, BANQ - 330];
          poA.A = hacia(a, pa, objetivo[0], objetivo[1]); poA.sA = lado < 0 ? -1 : 1;
          if (lado > 0) { poA.B = poA.A; poA.A = [-58, -190]; poA.sB = -1; }
          par = { lado: lado, abre: abre, rot: lado * 62 };
          poA.mira = lado;
        }
      } else if (t < 69.2) {
        // en la banca: el calendario se deshoja hasta "ayer"... y se cuentan todo
        pe.x = 1185; pa.x = 1315; pe.y = pa.y = BANQ + 2;
        poE.clases = 'camisa sentado'; poA.clases = 'sentado';
        poE.A = [-36, -232]; poE.B = [40, -232]; poA.A = [-40, -232]; poA.B = [36, -232];
        poE.cara = t < 64.69 ? 'o' : boca(t, 64.8, 69.0, 'risa'); poA.cara = t < 64.69 ? 'o' : boca(t + .2, 65.0, 69.0, 'risa');
        poE.mira = t < 64.69 ? .2 : 1; poA.mira = t < 64.69 ? -.2 : -1;
        if (t >= 64.69) { poE.cuello = 5; poA.cuello = -5; }
      } else if (t < 75.22) {
        // ¿molestar en abrazarme? Créeme, no es molestia
        pe.x = 2010; pa.x = mezcla(2150, 2080, rampa(t, 71.9, 72.5));
        var abre2 = rampa(t, 69.5, 70.5);
        poE.A = [mezcla(-58, -150, abre2), mezcla(-190, -340, abre2)]; poE.B = [mezcla(58, 150, abre2), mezcla(-190, -340, abre2)];
        poE.cara = t < 70.2 ? 'normal' : 'o'; poE.mira = .8; poA.mira = -.8; poA.cara = 'normal';
        if (t >= 71.9) {
          var ab = rampa(t, 71.95, 72.6);
          var h1 = aMundo(e, -40, -352), h2 = aMundo(e, 44, -340), cin = aMundo(a, 30, -240);
          var la = hacia(a, pa, h1[0], h1[1]), lb = hacia(a, pa, h2[0], h2[1]), lc = hacia(e, pe, cin[0], cin[1]);
          poA.A = [mezcla(-58, la[0], ab), mezcla(-190, la[1], ab)]; poA.B = [mezcla(58, lb[0], ab), mezcla(-190, lb[1], ab)]; poA.sA = -1; poA.sB = -1;
          poE.B = [mezcla(poE.B[0], lc[0], ab), mezcla(poE.B[1], lc[1], ab)]; poE.A = [mezcla(poE.A[0], -50, ab), mezcla(poE.A[1], -240, ab)];
          poE.cara = 'cerrados'; poA.cara = 'cerrados'; poE.cuello = 9 * ab; poA.cuello = -9 * ab; poE.clases = 'camisa sonrojo';
        }
      } else if (t < 85.5) {
        // intenta hablar con pocas palabras... y lo sellan
        pe.x = 2010; pa.x = 2130;
        poE.cara = t < 78.8 ? boca(t, 75.3, 78.8) : 'triste'; poE.mira = 0; poE.B = [70, -240];
        poA.cara = t < 79.52 ? 'normal' : 'triste'; poA.mira = -1;
        if (t >= 80.4) { var tm = rampa(t, 80.4, 81.0), m = manoMundo(e, 'B'), lm = hacia(a, pa, m[0], m[1]); poA.A = [mezcla(-58, lm[0], tm), mezcla(-190, lm[1], tm)]; poA.sA = -1; }
        if (t >= 81.6) { poA.cuello = -8 * rampa(t, 81.6, 82.2); poE.cuello = 5 * rampa(t, 81.6, 82.2); }
      } else if (t < 93.46) {
        // caminan bajo la lluvia, bajo su paraguas rojo
        var mid = medio2(t);
        pe.x = mid - 64; pa.x = mid + 60;
        var lu = hacia(a, pa, mid - 4, BANQ - 482 * .93);
        poA.A = lu; poA.sA = -1; poA.mira = -.6; poE.mira = .5; poE.A = [-46, -220]; poE.B = [46, -220];
        if (entre(t, 90.39, 92.6)) { poA.B = [12, -376]; poA.sB = 1; poE.cara = 'risa'; }
        par = { mano: 'A', rot: Math.sin(t * 2.1) * 3, abre: 1 };
      } else if (t < 97.86) {
        // la ropa ya está pesada: exprime la manga
        pe.x = 3270; pa.x = 3400;
        var ex = Math.sin(t * 10) * 7;
        poE.A = [-18 + ex, -300]; poE.B = [18 - ex, -288]; poE.sA = -1; poE.sB = 1; poE.cuello = 6; poE.cara = t > 95.4 ? 'risa' : 'o';
        poA.cara = t > 94.3 ? 'risa' : 'normal'; poA.mira = -1; poA.B = [62, -236];
        par = { lado: 1, rot: 24, abre: 1 };
      } else if (t < 103.0) {
        // en la banca, bajo el toldo: ella se duerme en su hombro y sueña con la luna de papel
        pe.x = 3356; pa.x = 3484 - 8 * rampa(t, 98.0, 98.8); pe.y = pa.y = BANQ + 2;
        poE.clases = 'camisa sentado sonrojo'; poA.clases = 'sentado';
        poE.A = [-36, -232]; poE.B = [40, -232]; poA.A = [-40, -232]; poA.B = [36, -232];
        poA.cuello = -13 * rampa(t, 98.0, 98.8); poA.cara = t > 98.6 ? 'cerrados' : 'normal'; poE.mira = .6;
      } else if (t < 104.5) {
        // la lluvia se detiene en el aire; él le ofrece la mano
        pe.x = 3360; pa.x = 3480;
        poE.B = [mezcla(58, 112, rampa(t, 103.3, 103.9)), mezcla(-190, -280, rampa(t, 103.3, 103.9))]; poE.mira = 1; poE.cara = 'normal';
        poA.cara = 'o'; poA.mira = t < 103.8 ? 0 : -1;
        if (t >= 104.0) { var mb = manoMundo(e, 'B'), lb2 = hacia(a, pa, mb[0], mb[1]); poA.A = lb2; poA.sA = -1; poA.cara = 'risa'; }
      } else {
        // bailan bajo los corazones
        var cx = 4350 + Math.sin((t - 104.5) * Math.PI / 2.2) * 26;
        pe.x = cx - 64; pa.x = cx + 64;
        var mano = [cx, BANQ - 250 * .95];
        poE.cara = 'risa'; poA.cara = 'risa'; poE.mira = 1; poA.mira = -1;
        var gira = lineal(t, 107.9, 109.5);
        if (gira > 0 && gira < 1) { mano = [pa.x - 6, BANQ - 600 * .93]; pa.esx = Math.cos(gira * Math.PI * 4); poA.cara = 'cerrados'; }
        var dip = rampa(t, 112.4, 113.0) * (1 - rampa(t, 115.0, 115.6));
        if (dip > 0) {
          pa.x += 30 * dip; pa.rot = 27 * dip; pe.rot = 6 * dip;
          var esp = aMundo(a, 0, -300), le = hacia(e, pe, esp[0], esp[1]);
          poE.B = le; poE.sB = 1;
          var hom = aMundo(e, 44, -360), lh = hacia(a, pa, hom[0], hom[1]);
          poA.A = lh; poA.sA = -1;
        } else {
          poE.B = hacia(e, pe, mano[0], mano[1]); poE.sB = 1; poA.A = hacia(a, pa, mano[0], mano[1]); poA.sA = -1;
        }
        poA.B = [62, -214];
        if (t >= 116.51) {
          var fr = rampa(t, 116.6, 117.4);
          pe.x = mezcla(pe.x, cx - 46, fr); pa.x = mezcla(pa.x, cx + 46, fr);
          poE.cuello = 12 * fr; poA.cuello = -12 * fr; poE.cara = 'cerrados'; poA.cara = 'cerrados'; poE.clases = 'camisa sonrojo'; poA.clases = 'sonrojo';
        }
      }
      aplicarPersona(e, pose(poE), pe, dt, salto);
      aplicarPersona(a, pose(poA), pa, dt, salto);
      // ---- el corazón, las puntadas y la aguja
      mostrar(P2.cor, !!corazon);
      if (corazon) {
        ponerEn(P2.cor, corazon, 0, corazon[2]);
        P2.puntadas.forEach(function (pu, i) { mostrar(pu, t >= 52.2 + i * .56); });
      }
      mostrar(P2.aguja, t >= 51.6 && t < 55.0);
      var sana = lineal(t, 72.6, 75.0);
      mostrar(P2.sano, sana > 0 && sana < 1);
      if (sana > 0 && sana < 1) {
        ponerEn(P2.sano, [2045 + Math.sin(t * 2) * 14, mezcla(BANQ - 470, 430, suav(sana))], Math.sin(t * 3) * 6, .25 + .55 * suav(sana * 2));
        opac(P2.sano, 1 - rampa(t, 74.4, 75.0));
      }
      // ---- lágrimas
      P2.lagrimas.forEach(function (g, i) {
        var on = entre(t, 55.8, 60.0);
        mostrar(g, on);
        if (on) { var ojo = caraMundo(e, i ? 18 : -18, -64), k = ((t + i * .37) % .8) / .8; ponerEn(g, [ojo[0], ojo[1] + k * 46]); opac(g, 1 - k); }
      });
      // ---- los fotógrafos, sus flashes y el humito
      var fotosOn = entre(t, 55.72, 60.17);
      P2.fotos.forEach(function (fo, i) {
        mostrar(fo.e, fotosOn);
        if (!fotosOn) { mostrar(fo.destello, false); mostrar(fo.humo, false); return; }
        var llega = rampa(t, 55.85 + i * .2, 56.5 + i * .2), va = rampa(t, 59.5, 60.15);
        var x = mezcla(fo.x0, fo.x, llega * (1 - va)) + (va > 0 ? 0 : 0);
        ponerEn(fo.e, [x - fo.x, Math.abs(Math.sin(t * 9 + i)) * -6 * (llega < 1 ? 1 : 0)]);
        var fl = null;
        FLASH.forEach(function (q) { if (q[1] === i && t >= q[0] && t < q[0] + 1.4) fl = q[0]; });
        var px = x + (-112 * fo.sx) * fo.k, py = BANQ + fo.flash * fo.k;
        mostrar(fo.destello, fl != null && t - fl < .3);
        if (fl != null) {
          ponerEn(fo.destello, [px, py], (t - fl) * 120, .5 + (t - fl) * 3);
          mostrar(fo.humo, true);
          ponerEn(fo.humo, [px, py - 20 - (t - fl) * 60], 0, .6 + (t - fl) * .4);
          opac(fo.humo, 1 - lineal(t, fl + .5, fl + 1.4));
        } else mostrar(fo.humo, false);
      });
      var fl2 = 0;
      FLASH.forEach(function (q) { if (t >= q[0] && t < q[0] + .25) fl2 = Math.max(fl2, (1 - (t - q[0]) / .25) * (q[1] === 2 || t < 57.0 ? .6 : .25)); });
      opac(P2.flash, fl2);
      // ---- el paraguas
      mostrar(P2.paraguas, !!par || t >= 104.5);
      if (par) {
        var hm = manoMundo(a, par.lado > 0 ? 'B' : 'A');
        ponerEn(P2.paraguas, hm, par.rot, mezcla(.3, 1, par.abre));
      } else if (t >= 104.5) ponerEn(P2.paraguas, [4000, 1040], 166, .8);
      // ---- el chorro de la manga
      var chorro = entre(t, 94.0, 96.6);
      mostrar(P2.chorro, chorro);
      if (chorro) { var m1 = manoMundo(e, 'A'), m2 = manoMundo(e, 'B'); ponerEn(P2.chorro, [(m1[0] + m2[0]) / 2, Math.max(m1[1], m2[1]) + 4], 0, 1, mezcla(.2, 1, rampa(t, 94.0, 94.4)) * (1 + Math.sin(t * 20) * .03)); }
      // ---- el calendario se deshoja
      P2.hojas.forEach(function (h, i) {
        var n = P2.hojas.length - 1 - i, t0 = 60.45 + n * .42, k = lineal(t, t0, t0 + 1.3);
        mostrar(h, k < 1);
        if (k > 0 && k < 1) { ponerEn(h, [-k * (260 + n * 34), -k * 150 + k * k * 460], -k * (220 + n * 30)); opac(h, 1 - k * k); }
        else if (k <= 0) ponerEn(h, [0, 0]);
      });
      // ---- las tarjetitas
      P2.tarjetas.forEach(function (tj, i) {
        var t0 = 64.8 + i * .42, k = lineal(t, t0, t0 + 1.3), on = k > 0 && k < 1;
        mostrar(tj, on);
        if (!on) return;
        var de = i % 2 ? a : e, aq = i % 2 ? e : a, p0 = caraMundo(de, 0, -40), p1 = caraMundo(aq, 0, -40);
        var x = mezcla(p0[0], p1[0], k), y = mezcla(p0[1], p1[1], k) - Math.sin(k * Math.PI) * (110 + (i % 3) * 40);
        ponerEn(tj, [x, y], (i % 2 ? -1 : 1) * (6 - 12 * k), .55 + .45 * suav(k * 3));
        opac(tj, Math.min(1, k * 8, (1 - k) * 6));
      });
      // ---- las letras que se caen y el sello
      var glo = entre(t, 75.3, 83.7);
      mostrar(P2.globo, glo);
      if (glo) {
        ponerEn(P2.globo, [0, 0], 0, mezcla(.6, 1, rampa(t, 75.3, 75.55)));
        P2.orden.forEach(function (j, n) {
          var t0 = 76.0 + n * .16, k = lineal(t, t0, t0 + .9), b = P2.letras[j];
          if (k <= 0) { if (b._t !== 'none') { b.style.transform = 'none'; b._t = 'none'; b.style.opacity = 1; } return; }
          var v = 'translate(0,' + f(k * k * 230 * u) + 'px) rotate(' + f(k * (j % 2 ? 80 : -70)) + 'deg)';
          if (b._t !== v) { b.style.transform = v; b._t = v; b.style.opacity = (1 - k).toFixed(2); }
        });
      }
      var se = t >= 79.52 && t < 83.7;
      mostrar(P2.sello, se);
      if (se) ponerEn(P2.sello, [0, 0], 0, mezcla(2.6, 1, rampa(t, 79.52, 79.68)));
      // ---- el sueño
      var su = entre(t, 98.4, 102.9);
      mostrar(P2.sueno, su);
      if (su) ponerEn(P2.sueno, [0, Math.sin(t * 1.5) * 8], 0, rampa(t, 98.4, 98.9) * (1 + rampa(t, 102.6, 102.9) * .3));
      if (su) opac(P2.sueno, 1 - rampa(t, 102.6, 102.9));
      // ---- la lluvia, que se detiene; luego corazones
      mostrar(P2.lluvia, entre(t, 85.5, 104.5));
      clase(P2.lluvia, 'quieta', t >= 103.0);
      mostrar(P2.corazones, t >= 104.5);
      // ---- iris
      if (t < 52.2) ir = irisAbre(t, 51.3, 52.2, enPantalla(c, 1, 300, 950));
      if (t >= 119.6) { var cab = caraMundo(e, 40, -80); ir = irisCierra(t, 119.6, 120.95, enPantalla(c, 1, cab[0] + 20, cab[1])); }
      return ir;
    };
    return pl;
  }

  // ======================================================================= ROLLO 3: el cuarto, el fuerte de cobijas y la vela (121 – 194)
  var P5 = {}, PISO5 = 1320, DY5 = 2240, DY7 = 40;
  // la puerta de gis: sube por la izquierda, da la vuelta por arriba y baja por la derecha
  var PUERTA = 'M405 1160V830A80 80 0 0 1 565 830V1160';
  function puntaPuerta(k) {
    var s = lim(k, 0, 1) * (660 + Math.PI * 80);
    if (s < 330) return [405, 1160 - s];
    s -= 330;
    if (s < Math.PI * 80) { var th = Math.PI + s / 80; return [485 + 80 * Math.cos(th), 830 + 80 * Math.sin(th)]; }
    return [565, 830 + (s - Math.PI * 80)];
  }
  // el humo del cerillo: sube en espiral y se vuelve corazón (el corazón va aparte para pasárselo a ella)
  var HUMO = 'M0 0C-14 -30 18 -60 6 -100S-16 -160 14 -190S62 -210 60 -237';
  var CORAZON_HUMO = 'M0 63C-14 42 -77 7 -70 -28C-63 -70 -7 -70 0 -35C7 -70 63 -70 70 -28C77 7 14 42 0 63';
  var FOCOS_AMBAR = ['#ffe6a0', '#ffd27a', '#fff1c4'], FOCOS_COLOR = ['#ffd75e', '#ff8fa3', '#9fd8ff', '#b6f09c', '#ffb36b'];
  // en qué orden se apagan las lucecitas (y se vuelven a prender al revés)
  var ORDEN_FOCOS = [7, 3, 11, 0, 14, 5, 9, 1, 13, 6, 8, 2, 12, 4, 10];
  // una línea que se va dibujando (el gis, el humo): SVG en coordenadas del padre; avanza(k) la dibuja de 0 a 1
  function lineaViva(padre, bb, d, trazos) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'nd-linea');
    s.setAttribute('viewBox', bb.join(' '));
    s.style.left = 'calc(' + f(bb[0]) + ' * var(--u))'; s.style.top = 'calc(' + f(bb[1]) + ' * var(--u))';
    s.style.width = 'calc(' + f(bb[2]) + ' * var(--u))'; s.style.height = 'calc(' + f(bb[3]) + ' * var(--u))';
    var ps = trazos.map(function (tz) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('pathLength', '1');
      p.setAttribute('stroke', tz[0]);
      p.setAttribute('stroke-width', tz[1]);
      if (tz[2] != null) p.setAttribute('opacity', tz[2]);
      p.style.strokeDasharray = '1 1';
      p.style.strokeDashoffset = '1';
      s.appendChild(p);
      return p;
    });
    padre.appendChild(s);
    var L = { e: s, k: -1 };
    L.avanza = function (k) {
      k = lim(k, 0, 1);
      if (Math.abs(k - L.k) < .0005) return;
      L.k = k;
      var v = (1 - k).toFixed(4);
      ps.forEach(function (p) { p.style.strokeDashoffset = v; });
      opac(s, k > 0 ? 1 : 0);
    };
    return L;
  }
  // la tira de lucecitas del fuerte: devuelve la parte "prendida" de cada foco
  function lucecitas(pl, padre, dy, tonos) {
    var tl = D.tiraLuces(dy);
    pl.pz(padre, '', tl.cable);
    return tl.focos.map(function (p, i) {
      var g = grupo(padre, '', p[0], p[1]);
      pl.pz(g, '', D.foco(false));
      var on = grupo(g, '', 0, 0);
      pl.pz(on, '', D.foco(true, D.A(tonos[i % tonos.length])));
      return on;
    });
  }
  // los dos sentados en el fuerte, él recargado en el hombro de ella y la vela en el piso (igual en ámbar y a color)
  function poseNido(dy) {
    return {
      pe: { x: 384, y: dy + 1414, rot: 8 }, pa: { x: 540, y: dy + 1362, rot: -3 },
      poE: { clases: 'camisa sentado sonrojo', A: [-6, -300], B: [26, -300], sA: -1, sB: 1, cara: 'cerrados', cuello: 13, mira: .4 },
      poA: { clases: 'sentado', A: [-40, -232], B: [36, -232], cara: 'cerrados', cuello: -10, mira: -.3 },
      vela: [470, dy + 1250]
    };
  }
  // pone a un muñeco delante (o detrás) de otro en su capa
  function delante(p, q, on) {
    if (p._delante === on) return;
    p._delante = on;
    if (on) q.raiz.after(p.raiz); else q.raiz.before(p.raiz);
  }
  // los relámpagos: [segundo, fuerza]
  function relampagos(t, lista) {
    var v = 0;
    lista.forEach(function (q) { if (t >= q[0] && t < q[0] + .3) v = Math.max(v, q[1] * (1 - (t - q[0]) / .3) * (Math.floor((t - q[0]) * 30) % 3 ? 1 : .4)); });
    return v;
  }
  function planoCuarto() {
    var pl = crearPlano('cuarto', [121.0, 194.0], 'ambar');
    var cFondo = pl.capa(1), cSombras = pl.capa(1), cMuebles = pl.capa(1), cPuerta = pl.capa(1), cFuerte = pl.capa(1), cGente = pl.capa(1), cFrente = pl.capa(1);
    var C = D.C, gis = colorDe(0, 'ambar');
    // el cuarto: tapiz, techo con moldura, la ventana con la tormenta
    pl.pz(cFondo, '', D.cuarto());
    pl.dib(cFondo, '', [-300, -300, 1500, 460], D.relleno(D.rect(-300, -300, 1500, 440), D.G(.16, '#ecd9b4')) + D.rayasCaja(null, [-300, -300, 1500, 410], { ang: 80, paso: 9, w: 1, op: .16 }) +
      D.tinta(D.rect(-300, 112, 1500, 28), C.madera, { w: 2 }) + D.trazo('M-300 128H1200', C.maderaO, 2) + D.relleno(D.rect(-300, 140, 1500, 14), C.negro, .25));
    pl.pz(cFondo, '', D.afuera(31));
    P5.rayo = pl.pz(cFondo, '', D.relampago());
    pl.pz(cFondo, '', D.ventanaCuarto());
    // las sombras en la pared (la de él se vuelve un niño con su globo)
    P5.sEl = armarPersona('el', 1, cSombras, 'sombra');
    P5.sElla = armarPersona('ella', 1, cSombras, 'sombra');
    P5.nino = grupo(cSombras, '', 0, 0);
    var ns = D.ninoSombra();
    capa('', ns.bb, ns.svg, P5.nino, 1.32, 'sombra');
    // muebles y la luz de la lámpara de pie
    pl.pz(cMuebles, '', D.muebles());
    P5.lampLuz = pl.pz(cMuebles, '', D.lamparaLuz(860, 1200));
    // la puerta de gis: lo de adentro (el fuerte prendido), la luz que sale, la hoja que se abre y el gis
    P5.puerta = grupo(cPuerta, '', 0, 0);
    var DP = PUERTA + 'Z', adentro = D.relleno(DP, D.G(.74, '#4a2418')) + D.relleno(D.ovalo(485, 1010, 110, 170), C.luz, .3);
    var cab = '', foc = '';
    for (var i = 0; i <= 6; i++) { var x = 405 + i * 160 / 6, y = 880 + 46 * (1 - Math.pow((x - 485) / 80, 2)); cab += (i ? 'L' : 'M') + f(x) + ' ' + f(y); foc += D.relleno(D.ovalo(x, y + 10, 15, 15), C.luz, .45) + D.tinta(D.ovalo(x, y + 10, 5, 7), D.A('#ffe39a'), { w: 1 }); }
    adentro += D.trazo(cab, C.negro, 2) + foc;
    var cojin = function (x, y, w, h) { return D.suave([[x - w, y + h], [x - w * 1.1, y - h * .2], [x - w * .6, y - h], [x + w * .6, y - h], [x + w * 1.1, y - h * .2], [x + w, y + h]], true); };
    adentro += D.tinta('M395 1080Q485 1060 575 1080V1170H395Z', D.G(.32, '#d9a05b'), { w: 2 }) + D.tinta(cojin(436, 1080, 42, 26), D.G(.55, '#b5524a'), { w: 1.8 }) + D.tinta(cojin(530, 1088, 38, 22), D.G(.45, '#5a7f9a'), { w: 1.8 });
    adentro += D.trazo('M395 1120Q485 1104 575 1120M395 1150Q485 1134 575 1150', D.G(.5, '#8e5b3a'), 1.6, ' stroke-dasharray="6 5"');
    P5.adentro = grupo(P5.puerta, '', 0, 0);
    pl.dib(P5.adentro, '', [395, 740, 180, 430], D.recorte(DP, adentro));
    P5.derrame = grupo(P5.puerta, '', 0, 0);
    pl.dib(P5.derrame, '', [240, 1150, 490, 300], D.relleno('M405 1160L565 1160L730 1440L240 1440Z', C.luz, .3) + D.relleno('M430 1160L540 1160L600 1300L370 1300Z', C.luz, .25));
    P5.hoja = grupo(P5.puerta, '', 405, 0);
    var HP = 'M0 1160V830A80 80 0 0 1 160 830V1160Z', hoja = D.relleno(HP, C.tapiz) + D.trazo('M63 740V1160M71 740V1160M159 740V1160', C.tapizO, 1.6, ' opacity=".7"');
    var ray = '';
    for (var r = -400; r < 200; r += 18) ray += 'M' + r + ' 1170L' + (r + 260) + ' 740';
    hoja += D.recorte(HP, D.trazo(ray, D.G(0, '#fbf3e4'), 2.2, ' opacity=".42"')) + D.tinta(D.ovalo(140, 975, 9, 9), D.G(0, '#fbf3e4'), { w: 1.4 });
    pl.dib(P5.hoja, '', [-10, 740, 180, 430], hoja);
    P5.gis = lineaViva(P5.puerta, [380, 720, 210, 460], PUERTA, [[gis, 7, .95]]);
    P5.perilla = lineaViva(P5.puerta, [520, 950, 50, 50], 'M536 975a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', [[gis, 5, .95]]);
    P5.tiza = grupo(P5.puerta, '', 0, 0);
    pl.dib(P5.tiza, '', [-10, -40, 20, 46], D.tinta(D.rect(-5, -36, 10, 36), D.G(0, '#fbf3e4'), { w: 1.4 }));
    // el fuerte de cobijas (más abajo en el mundo): fondo, colchón, lados, techo y la tira de lucecitas
    pl.pz(cFuerte, '', D.fuerteFondo(DY5));
    pl.pz(cFuerte, '', D.fuerteLados(DY5));
    pl.pz(cFuerte, '', D.fuerteTecho(DY5));
    P5.focos = lucecitas(pl, cFuerte, DY5, FOCOS_AMBAR);
    // ellos
    P5.el = armarPersona('el', 1, cGente, pl.paleta);
    P5.ella = armarPersona('ella', 1, cGente, pl.paleta);
    P5.cobija = grupo(P5.el.pecho, '', -26, -40);
    pl.pz(P5.cobija, '', D.cobija(250));
    // el foco que se le prende, el cerillo de él (y su humo), el cerillo y la vela de ella, la vela en el piso
    P5.foco = grupo(cGente, '', 0, 0);
    pl.pz(P5.foco, '', D.bombilla(false));
    P5.focoOn = grupo(P5.foco, '', 0, 0);
    pl.pz(P5.focoOn, '', D.bombilla(true));
    P5.cerillo = grupo(P5.el.propsB, '', 0, 0);
    pl.pz(P5.cerillo, '', D.cerillo());
    P5.llamaC = grupo(P5.cerillo, '', 0, -68);
    pl.pz(P5.llamaC, '', D.llama(9));
    P5.humoT = grupo(cGente, '', 0, 0);
    P5.lT = lineaViva(P5.humoT, [-50, -260, 140, 280], HUMO, [[colorDe(.12, 'ambar'), 15, .25], [colorDe(.03, 'ambar'), 5, .9]]);
    P5.humoC = grupo(cGente, '', 0, 0);
    P5.lC = lineaViva(P5.humoC, [-90, -90, 180, 170], CORAZON_HUMO, [[colorDe(.12, 'ambar'), 15, .25], [colorDe(.03, 'ambar'), 5, .9]]);
    P5.corcitos = [0, 1, 2, 3, 4, 5].map(function () { var g = grupo(cGente, '', 0, 0); pl.dib(g, '', [-24, -24, 48, 48], D.tinta(D.corazonD(0, 0, 30), C.rojo, { w: 1.4 })); return g; });
    P5.cerillo2 = grupo(P5.ella.propsA, '', 0, 0);
    pl.pz(P5.cerillo2, '', D.cerillo());
    P5.llamaA = grupo(P5.cerillo2, '', 0, -68);
    pl.pz(P5.llamaA, '', D.llama(9));
    P5.velaMano = grupo(P5.ella.propsB, '', 0, 0);
    pl.pz(P5.velaMano, '', D.vela(), .55);
    P5.llamaV = grupo(P5.velaMano, '', 0, -164 * .55);
    pl.pz(P5.llamaV, '', D.llama(14), .7);
    P5.velaPiso = grupo(cGente, '', 470, DY5 + 1250);
    pl.pz(P5.velaPiso, '', D.vela());
    P5.llamaP = grupo(P5.velaPiso, '', 0, -164);
    pl.pz(P5.llamaP, '', D.llama(14));
    // la orilla de la cobija en primer plano
    pl.pz(cFrente, '', D.fuertePrimer(DY5));
    P5.oscuro = el('div', 'nd-oscuro', '', pl.raiz);
    P5.oscuro.style.background = colorDe(1, 'ambar');
    P5.flash = el('div', 'nd-destello', '', pl.raiz);

    pl.cam = [[121.1, 430, 860, 1.06], [125.8, 440, 740, .98],
      [125.84, 440, 740, .98], [128.8, 470, 860, 1.04],
      [129.94, 480, 850, 1.12], [134.3, 490, 830, 1.18],
      [134.31, 500, 830, 1.16], [138.5, 500, 840, 1.2],
      [138.55, 460, 880, 1.12], [142.85, 460, 880, 1.22],
      [142.89, 520, 800, .98], [148.1, 500, 810, 1.02],
      [148.13, 470, 900, 1.12], [155.8, 480, 920, 1.16],
      [156.3, 485, 940, 1.2], [157.55, 485, 975, 4.0],
      [157.6, 450, DY5 + 860, 1.1], [168.7, 450, DY5 + 880, 1.2],
      [174.5, 480, DY5 + 880, 1.24], [185.1, 450, DY5 + 870, 1.2],
      [185.16, 460, DY5 + 900, 1.25], [194, 460, DY5 + 900, 1.25]];
    pl.cuadro = function (t, dt, salto, c) {
      var e = P5.el, a = P5.ella, ir = null, oscuro = 0, hoyo = null, lampara = .5, sombras = 0, nino = 0, borra = 1, borraA = 1;
      var pe = { x: 360, y: PISO5 }, pa = { x: 600, y: PISO5 }, poE = { clases: 'camisa' }, poA = {};
      var bombilla = 0, cerillo = false, fl = 0, cerilloA = false, velaMano = false, velaPiso = null, cobija = -1, crece = 0, inicio = 121.0;
      if (t < 125.84) {
        // no me siento mal, me siento raro: flota y acaba parado de cabeza en el techo
        var fk = rampa(t, 121.6, 124.6), gk = rampa(t, 122.0, 124.6);
        pe = piesDeCentro(mezcla(360, 400, fk), mezcla(1050, 400, fk) + Math.sin(t * 2.1) * 12 * fk * (1 - gk * .7), 180 * gk, 1);
        poE.A = [mezcla(-58, -110, fk), mezcla(-190, -300, fk)]; poE.B = [mezcla(58, 110, fk), mezcla(-190, -300, fk)];
        poE.cara = t < 122.3 ? 'normal' : (t < 124.9 ? 'o' : 'risa'); poE.quieto = true;
        poA.cara = t < 122.0 ? 'normal' : 'o'; poA.mira = -1; poA.cuello = -5 * fk;
        if (t > 122.5) { poA.A = [-84, -462]; poA.B = [84, -462]; poA.sA = -1; poA.sB = 1; }
      } else if (t < 129.94) {
        // es diferente, lo tengo claro: se le prende el foco; ella lo baja de la mano
        inicio = 125.84;
        var baja = rampa(t, 125.9, 126.5), bj = rampa(t, 126.9, 128.8);
        pe = piesDeCentro(400, mezcla(mezcla(400, 470, baja), 1050, bj), mezcla(180, 360, bj), 1);
        bombilla = 1 - rampa(t, 129.3, 129.9);
        var M = [470, mezcla(770, 1000, bj)], aga = rampa(t, 126.0, 126.6) * (1 - rampa(t, 128.9, 129.5));
        pa.x = 580; pa.y = PISO5 - 34 * Math.sin(Math.PI * lineal(t, 126.2, 126.7));
        var lE = hacia(e, pe, M[0], M[1]), lA = hacia(a, pa, M[0], M[1]);
        poE.A = [mezcla(-110, lE[0], aga), mezcla(-300, lE[1], aga)]; poE.B = bj < 1 ? [110, -300] : [58, -190];
        poA.A = [mezcla(-58, lA[0], aga), mezcla(-190, lA[1], aga)]; poA.sA = -1;
        poE.cara = t < 126.9 ? 'risa' : (t < 128.7 ? 'o' : 'risa'); poE.mira = t > 128.8 ? 1 : 0; poE.quieto = true;
        poA.cara = t < 128.8 ? 'normal' : 'risa'; poA.mira = -1;
      } else if (t < 138.55) {
        // prendo un cigarro y yo ya no fumo... pero si a ti te gusta, te paso el humo
        inicio = 129.94;
        pe.x = 380; pa.x = 590;
        cerillo = t < 134.2;
        var raspa = rampa(t, 130.12, 130.28);
        poE.B = cerillo ? [mezcla(30, 64, raspa), mezcla(-280, -326, raspa)] : [58, -190]; poE.sB = 1;
        fl = t >= 130.28 && t < 133.95 ? 1 : 0;
        poE.mira = t < 134.31 ? .2 : 1; poE.cara = t < 134.31 ? 'normal' : 'risa'; poE.cuello = t < 134.31 ? -4 : 3;
        poA.mira = -1; poA.cara = t < 131.4 ? 'normal' : (t < 136.0 ? 'o' : 'risa');
        if (t >= 136.0) { poA.clases = 'sonrojo'; poA.B = [14, -384]; poA.sB = 1; poA.cuello = -6; }
      } else if (t < 142.89) {
        // tómame la mano, abrázame fuerte
        inicio = 138.55;
        pe.x = 420; pa.x = mezcla(590, 510, rampa(t, 138.6, 139.4));
        poE.mira = .8; poA.mira = -.8; poE.cara = 'normal'; poA.cara = 'risa';
        var tm = rampa(t, 138.7, 139.2) * (1 - rampa(t, 139.6, 139.9));
        if (tm > 0) { var mb = manoMundo(e, 'B'), lm = hacia(a, pa, mb[0], mb[1]); poE.B = [60, -250]; poA.A = [mezcla(-58, lm[0], tm), mezcla(-190, lm[1], tm)]; poA.sA = -1; }
        if (t >= 139.6) {
          var ab = rampa(t, 139.6, 140.3);
          pa.x = mezcla(510, 490, ab);
          var h1 = aMundo(e, -40, -352), h2 = aMundo(e, 44, -340), cin = aMundo(a, 30, -240);
          var la = hacia(a, pa, h1[0], h1[1]), lb = hacia(a, pa, h2[0], h2[1]), lc = hacia(e, pe, cin[0], cin[1]);
          poA.A = [mezcla(-58, la[0], ab), mezcla(-190, la[1], ab)]; poA.B = [mezcla(58, lb[0], ab), mezcla(-190, lb[1], ab)]; poA.sA = -1; poA.sB = -1;
          poE.B = [mezcla(58, lc[0], ab), mezcla(-190, lc[1], ab)]; poE.A = [mezcla(-58, -50, ab), mezcla(-190, -240, ab)];
          poE.cara = 'cerrados'; poA.cara = 'cerrados'; poE.cuello = 9 * ab; poA.cuello = -9 * ab; poE.clases = 'camisa sonrojo';
        }
      } else if (t < 148.13) {
        // soy quien demuestra como adulto, pero como un niño siente: la lámpara pinta sus sombras en la pared
        inicio = 142.89;
        pe.x = 600; pa.x = 740;
        lampara = mezcla(.5, 1, rampa(t, 142.9, 143.4));
        sombras = rampa(t, 142.95, 143.6) * (1 - rampa(t, 147.6, 148.1));
        nino = rampa(t, 144.0, 145.2) * (1 - rampa(t, 147.0, 147.6));
        var mn = [670, PISO5 - 236];
        poE.B = hacia(e, pe, mn[0], mn[1]); poE.sB = 1; poA.A = hacia(a, pa, mn[0], mn[1]); poA.sA = -1;
        poE.mira = t < 145.6 ? -1 : 1; poA.mira = -1; poE.cuello = -3; poA.cuello = t < 145.6 ? -3 : -8;
        poE.cara = t < 144.1 ? 'normal' : (t < 145.6 ? 'o' : 'risa'); poA.cara = t < 145.6 ? 'normal' : 'risa';
        oscuro = .3 * sombras;
        hoyo = hoyoDe(c, 620, 820, 620, 560); hoyo.push(15);
      } else if (t < 157.6) {
        // préstame un espacio: ella dibuja una puerta de gis... y adentro hay un fuerte de cobijas
        inicio = 148.13;
        var kg = lineal(t, 148.4, 151.6), punta = puntaPuerta(kg);
        pe.x = 250; pe.y = 1300; pa.x = mezcla(630, 660, kg); pa.y = 1250;
        poA.mira = -1; poA.cara = 'normal'; poA.cuello = -4;
        if (t < 151.85) { var lt = hacia(a, pa, punta[0] + 4, punta[1] + 30); poA.A = lt; poA.sA = -1; }
        poE.mira = 1; poE.cara = t < 152.5 ? 'normal' : (t < 153.3 ? 'o' : 'risa');
        var w1 = rampa(t, 153.6, 155.6), w2 = rampa(t, 155.85, 157.0);
        if (t >= 153.3) { poA.cara = 'risa'; poA.mira = w2 > 0 ? -.4 : -1; }
        pe.x = mezcla(mezcla(250, 400, w1), 452, w2); pe.y = mezcla(mezcla(1300, 1272, w1), 1182, w2); pe.esc = mezcla(1, .8, w2);
        pa.x = mezcla(mezcla(pa.x, 610, w1), 520, w2); pa.y = mezcla(1250, 1182, w2); pa.esc = mezcla(1, .8, w2);
        if (w2 > 0) { var mm = [(pe.x + pa.x) / 2, mezcla(PISO5, 1182, w2) - 230 * pe.esc]; poE.B = hacia(e, pe, mm[0], mm[1]); poE.sB = 1; poA.A = hacia(a, pa, mm[0], mm[1]); poA.sA = -1; }
        borra = borraA = 1 - rampa(t, 156.7, 157.25);
      } else if (t < 174.5) {
        // adentro del fuerte: cuán mierda la ha estado pasando... y las lucecitas se apagan
        inicio = 157.6;
        pe = { x: 360, y: DY5 + 1362 }; pa = { x: 560, y: DY5 + 1362 };
        poE.clases = 'camisa sentado'; poA.clases = 'sentado';
        poE.A = [-36, -232]; poE.B = [40, -232]; poA.A = [-40, -232]; poA.B = [36, -232];
        poE.cara = t < 158.4 ? 'o' : 'risa'; poA.cara = t < 158.6 ? 'o' : 'risa'; poE.mira = .3; poA.mira = -.3;
        if (t >= 159.19) { poE.cara = 'triste'; poE.cuello = 8 * rampa(t, 159.2, 159.8); poE.mira = 0; poA.cara = 'normal'; poA.mira = -1; poA.cuello = -4; }
        if (t >= 162.62) poA.cara = 'triste';
        if (t >= 165.4) { var mb2 = manoMundo(e, 'B'), lm2 = hacia(a, pa, mb2[0], mb2[1]), kk = rampa(t, 165.4, 166.6); poA.A = [mezcla(-40, lm2[0], kk), mezcla(-232, lm2[1], kk)]; poA.sA = -1; }
        var ap = lineal(t, 162.9, 167.4);
        borra = 1 - .62 * rampa(t, 163.5, 168.2);
        oscuro = mezcla(.12, .8, ap);
        hoyo = hoyoDe(c, 460, DY5 + 900, mezcla(760, 300, ap), mezcla(700, 340, ap)); hoyo.push(25);
        if (t >= 168.76) { oscuro = mezcla(oscuro, 1, rampa(t, 170.2, 172.5)); }
      } else if (t < 185.16) {
        // en lo oscuro ella prende un cerillo, luego una vela; lo encuentra y lo cobija
        inicio = 174.5;
        var acerca = rampa(t, 177.0, 178.8);
        pe = { x: 360, y: DY5 + 1362 }; pa = { x: mezcla(610, 500, acerca), y: DY5 + 1362 };
        poE.clases = 'camisa sentado'; poA.clases = 'sentado';
        poE.A = [-36, -232]; poE.B = [40, -232]; poE.cara = 'triste'; poE.cuello = 10;
        cerilloA = t >= 174.6 && t < 175.9; velaMano = true;
        var rasp = rampa(t, 174.6, 174.7), junta = rampa(t, 175.0, 175.3) * (1 - rampa(t, 175.6, 175.9));
        poA.A = t < 175.9 ? [mezcla(mezcla(-30, -10, rasp), 2, junta), mezcla(mezcla(-270, -318, rasp), -330, junta)] : [-40, -232]; poA.sA = -1;
        poA.B = [30, -300]; poA.sB = 1;
        poA.cara = 'normal'; poA.mira = -1; poA.cuello = -4;
        if (t >= 178.87) { poE.cara = 'o'; poE.cuello = mezcla(10, -2, rampa(t, 178.87, 179.4)); poE.mira = 1; }
        if (t >= 180.6) {
          var hs = aMundo(e, 50, -362), lh = hacia(a, pa, hs[0], hs[1]), kh = rampa(t, 180.6, 181.0) * (1 - rampa(t, 181.8, 182.3));
          poA.A = [mezcla(-40, lh[0], kh), mezcla(-232, lh[1], kh)]; poA.sA = -1;
          cobija = rampa(t, 180.9, 181.5);
        }
        if (t >= 182.0) { poE.cara = 'risa'; poE.clases = 'camisa sentado sonrojo'; poA.cara = 'risa'; poE.A = [-6, -300]; poE.B = [26, -300]; poE.sA = -1; poE.sB = 1; }
        borra = mezcla(.38, 1, rampa(t, 176.2, 178.0));
      } else {
        // soñar más lindo contigo de almohada: la vela crece... y de ella sale el color
        inicio = 185.16;
        var nd = poseNido(DY5);
        pe = nd.pe; pa = nd.pa; poE = nd.poE; poA = nd.poA; velaPiso = nd.vela; cobija = 1;
        crece = rampa(t, 190.0, 192.0);
      }
      var corte = P5.seg !== inicio;
      P5.seg = inicio;
      delante(e, a, inicio === 185.16);
      if (t - inicio < .3) poE.quieto = poA.quieto = true;
      var poseE = pose(poE), poseA = pose(poA);
      aplicarPersona(e, poseE, pe, dt, salto || corte);
      aplicarPersona(a, poseA, pa, dt, salto || corte);
      opac(e.raiz, borra);
      opac(a.raiz, borraA);
      // ---- las sombras en la pared
      opac(P5.sEl.raiz, sombras * .55 * (1 - nino));
      opac(P5.sElla.raiz, sombras * .55);
      opac(P5.nino, sombras * .55 * nino);
      if (sombras > 0) {
        aplicarPersona(P5.sEl, poseE, { x: 1.15 * pe.x - 230, y: 1176, esc: 1.32 }, dt, salto || corte);
        aplicarPersona(P5.sElla, poseA, { x: 1.15 * pa.x - 230, y: 1176, esc: 1.32 }, dt, salto || corte);
        ponerEn(P5.nino, [1.15 * pe.x - 250, 1176]);
      }
      opac(P5.lampLuz, lampara);
      // ---- el foco de la idea
      mostrar(P5.foco, bombilla > 0);
      if (bombilla > 0) {
        var pop = rampa(t, 125.84, 126.0);
        ponerEn(P5.foco, aMundo(e, 0, -650), e.mundo.rot, (.3 + .7 * pop) * (1 + .18 * Math.sin(Math.PI * lineal(t, 125.84, 126.3))));
        opac(P5.foco, bombilla);
        mostrar(P5.focoOn, t >= 125.92);
      }
      // ---- el cerillo y el humo que se vuelve corazón
      mostrar(P5.cerillo, cerillo);
      mostrar(P5.llamaC, fl > 0);
      if (fl > 0) ponerEn(P5.llamaC, [0, 0], Math.sin(t * 13) * 4, mezcla(.3, 1, rampa(t, 130.28, 130.45)), 1 + Math.sin(t * 17) * .08);
      var humo = t >= 130.6 && t < 136.0;
      mostrar(P5.humoT, humo && t < 134.8);
      mostrar(P5.humoC, humo);
      if (humo) {
        var base = P5.base;
        if (t < 134.2 || !base) { var mh = manoMundo(e, 'B'); base = [mh[0], mh[1] - 68]; if (t < 134.2) P5.base = base; }
        ponerEn(P5.humoT, base, Math.sin(t * 1.3) * 2);
        opac(P5.humoT, 1 - rampa(t, 133.9, 134.8));
        P5.lT.avanza(lineal(t, 130.6, 132.2));
        var cf = caraMundo(a, 0, -20), dr = rampa(t, 134.4, 135.9);
        ponerEn(P5.humoC, [mezcla(base[0] + 60, cf[0], dr), mezcla(base[1] - 300, cf[1], dr) - Math.sin(dr * Math.PI) * 70], Math.sin(t * 2) * 5, mezcla(1, .5, dr));
        P5.lC.avanza(lineal(t, 132.0, 133.8));
      }
      P5.corcitos.forEach(function (g, i) {
        var k = lineal(t, 136.0, 137.4), on = k > 0 && k < 1;
        mostrar(g, on);
        if (!on) return;
        var ang = i / 6 * Math.PI * 2 - Math.PI / 2, cc = caraMundo(a, 0, -20), d = 30 + 160 * suav(k);
        ponerEn(g, [cc[0] + Math.cos(ang) * d, cc[1] + Math.sin(ang) * d - 70 * k], Math.sin(i + t * 4) * 20, .6 + .5 * suav(k * 2));
        opac(g, 1 - k * k);
      });
      // ---- la puerta de gis
      var hayPuerta = t >= 148.13 && t < 157.6;
      mostrar(P5.puerta, hayPuerta);
      if (hayPuerta) {
        var kp = lineal(t, 148.4, 151.6), abre = rampa(t, 152.5, 153.5);
        P5.gis.avanza(kp);
        P5.perilla.avanza(t < 151.95 ? lineal(t, 151.6, 151.85) : 0);
        var conTiza = t >= 148.3 && t < 151.95;
        mostrar(P5.tiza, conTiza);
        if (conTiza) ponerEn(P5.tiza, t < 151.6 ? puntaPuerta(kp) : [545 + 9 * Math.cos(lineal(t, 151.6, 151.85) * 6.3), 975 + 9 * Math.sin(lineal(t, 151.6, 151.85) * 6.3)], 28);
        opac(P5.hoja, rampa(t, 151.85, 152.15));
        mostrar(P5.adentro, t >= 152.3);
        ponerEn(P5.hoja, [0, 0], 0, mezcla(1, .06, abre), 1);
        opac(P5.derrame, abre * (1 - rampa(t, 157.0, 157.5) * 0));
      }
      // ---- las lucecitas del fuerte: se apagan una por una
      var apagadas = t < 162.9 ? 0 : Math.floor((t - 162.9) / .3) + 1;
      if (t >= 174.5) apagadas = 99;
      P5.focos.forEach(function (on, i) { mostrar(on, ORDEN_FOCOS.indexOf(i) >= apagadas); });
      // ---- el cerillo y la vela de ella, la vela del piso
      mostrar(P5.cerillo2, cerilloA);
      mostrar(P5.llamaA, cerilloA && t >= 174.7);
      if (cerilloA && t >= 174.7) ponerEn(P5.llamaA, [0, 0], Math.sin(t * 13) * 4, mezcla(.3, 1, rampa(t, 174.7, 174.85)), 1 + Math.sin(t * 17) * .08);
      mostrar(P5.velaMano, velaMano);
      mostrar(P5.llamaV, velaMano && t >= 175.4);
      if (velaMano && t >= 175.4) ponerEn(P5.llamaV, [0, 0], Math.sin(t * 9) * 3, mezcla(.2, 1, rampa(t, 175.4, 175.7)), 1 + Math.sin(t * 15) * .07);
      mostrar(P5.velaPiso, !!velaPiso);
      if (velaPiso) ponerEn(P5.llamaP, [0, 0], Math.sin(t * 9) * 3, 1 + .7 * crece, (1 + .7 * crece) * (1 + Math.sin(t * 15) * .07));
      // ---- la cobija que le cae en los hombros
      mostrar(P5.cobija, cobija >= 0);
      if (cobija >= 0) ponerEn(P5.cobija, [0, -460 * (1 - cobija) * (1 - cobija)], 0, 1, 1 - .1 * Math.sin(Math.PI * rampa(t, 181.45, 181.8)) * (t < 182 ? 1 : 0));
      // ---- la luz: en lo oscuro, la del cerillo y la de la vela
      if (t >= 174.5) {
        oscuro = .9;
        var src = null, R0 = 0;
        if (t < 185.16) {
          if (t >= 175.4) { var mv = manoMundo(a, 'B'); src = [mv[0], mv[1] - 100]; R0 = mezcla(200, 430, rampa(t, 175.4, 176.8)); }
          else if (t >= 174.7) { var mc = manoMundo(a, 'A'); src = [mc[0], mc[1] - 72]; R0 = 200 * rampa(t, 174.7, 174.8); }
        } else { src = [velaPiso[0], velaPiso[1] - 182]; R0 = 440 + 200 * crece; }
        if (src) { hoyo = hoyoDe(c, src[0], src[1], R0, R0 * 1.05); hoyo.push(28); } else oscuro = 1;
      }
      ponerOscuro(P5.oscuro, oscuro, hoyo);
      // ---- relámpagos: afuera de la ventana y en el fuerte
      var rv = relampagos(t, [[121.9, 1], [123.3, .8]]);
      opac(P5.rayo, rv);
      opac(P5.flash, relampagos(t, [[159.6, .32], [160.3, .22], [164.2, .26]]));
      // ---- iris: abre sobre él
      if (t < 122.1) ir = irisAbre(t, 121.1, 122.1, enPantalla(c, 1, 380, 900));
      return ir;
    };
    return pl;
  }

  // ======================================================================= EL FINAL: a todo color, en el teatro (192 – fin)
  var P7 = {}, PISO7 = 1235;
  function planoFinal() {
    var pl = crearPlano('final', [191.9, 230], 'color');
    var cFondo = pl.capa(.95), cPiso = pl.capa(1), cMarco = pl.capa(1), cFuerte = pl.capa(1), cNido = pl.capa(1), cGente = pl.capa(1), cNidoF = pl.capa(1), cTelon = pl.capa(1), cFrente = pl.capa(1.07);
    pl.pz(cFondo, '', D.fondoTeatro());
    P7.luna = grupo(cFondo, '', 450, 380);
    pl.pz(P7.luna, '', D.lunaCuna(230, 1500));
    P7.estrellas = [[150, 470, 30], [290, 250, 24], [640, 230, 28], [770, 450, 24], [540, 110, 20], [90, 220, 20], [820, 200, 22]].map(function (s) {
      var g = grupo(cFondo, '', s[0], s[1]);
      pl.pz(g, '', D.estrellaPapel(s[2], 1400));
      return g;
    });
    pl.pz(cPiso, '', D.tablado());
    pl.pz(cMarco, '', D.telonLado(-1));
    pl.pz(cMarco, '', D.telonLado(1));
    pl.pz(cMarco, '', D.bambalina());
    pl.pz(cMarco, '', D.proscenio());
    P7.cand = grupo(cMarco, '', 0, 0);
    pl.pz(P7.cand, '', D.candilejas());
    pl.pz(P7.cand, '', D.candilejasLuz());
    // el fuerte (en piezas que se van para arriba, como escenografía)
    P7.fAtras = grupo(cFuerte, '', 0, 0);
    pl.pz(P7.fAtras, '', D.fuerteFondo(DY7, 'atras'));
    P7.fLados = grupo(cFuerte, '', 0, 0);
    pl.pz(P7.fLados, '', D.fuerteLados(DY7));
    P7.fLuces = grupo(cFuerte, '', 0, 0);
    P7.focos = lucecitas(pl, P7.fLuces, DY7, FOCOS_COLOR);
    P7.fTecho = grupo(cFuerte, '', 0, 0);
    pl.pz(P7.fTecho, '', D.fuerteTecho(DY7));
    P7.nido = grupo(cNido, '', 0, 0);
    pl.pz(P7.nido, '', D.fuerteFondo(DY7, 'piso'));
    P7.el = armarPersona('el', 1, cGente, pl.paleta);
    P7.ella = armarPersona('ella', 1, cGente, pl.paleta);
    P7.cobija = grupo(P7.el.pecho, '', -26, -40);
    pl.pz(P7.cobija, '', D.cobija(250));
    P7.vela = grupo(cGente, '', 470, DY7 + 1250);
    pl.pz(P7.vela, '', D.vela());
    P7.llama = grupo(P7.vela, '', 0, -164);
    pl.pz(P7.llama, '', D.llama(14));
    P7.corazon = grupo(cGente, '', 0, 0);
    pl.dib(P7.corazon, '', [-130, -130, 260, 260], D.relleno(D.ovalo(0, 0, 120, 120), D.C.luz, .3) + D.corazonPapel(150).svg);
    P7.nidoF = grupo(cNidoF, '', 0, 0);
    pl.pz(P7.nidoF, '', D.fuertePrimer(DY7));
    // el telón que se cierra y el letrero de "Fin"
    P7.telonA = grupo(cTelon, '', 0, 168);
    pl.pz(P7.telonA, '', D.telonPanel(420, 1110, -1));
    P7.telonB = grupo(cTelon, '', 0, 168);
    pl.pz(P7.telonB, '', D.telonPanel(420, 1110, 1));
    P7.fin = grupo(cTelon, '', 450, 660);
    texto(P7.fin, 'nd-fin', '<b>Fin</b><small>LATIN MAFIA · No digas nada</small>', 0, 0, 40);
    pl.pz(cFrente, '', D.butacasSilueta());
    P7.petalos = hacerLluvia(pl, D.petalos(900, 800), 'lenta');
    P7.oscuro = el('div', 'nd-oscuro', '', pl.raiz);
    P7.oscuro.style.background = colorDe(1, 'color');
    // después del corte el marco del escenario va delante de ellos (y el telón que se cierra, detrás del marco)
    cTelon.style.zIndex = 4; cFrente.style.zIndex = 6; P7.petalos.style.zIndex = 7; P7.oscuro.style.zIndex = 8;
    P7.cMarco = cMarco; P7.cFrente = cFrente;

    pl.cam = [[191.9, 460, DY7 + 900, 1.25], [195.0, 460, DY7 + 900, 1.25], [198.4, 450, 812, .98], [199.5, 450, 806, .98],
      [199.53, 450, 870, 1.1], [208.1, 455, 880, 1.22], [209.5, 455, 880, 1.24], [211.8, 450, 800, .98], [222, 450, 790, 1.0]];
    pl.cuadro = function (t, dt, salto, c) {
      var e = P7.el, a = P7.ella, ir = null, oscuro = 0, hoyo = null, despues = t >= 199.53;
      var pe, pa, poE, poA, inicio = despues ? 199.53 : 191.9, crece = 0, corazon = 0;
      if (!despues) {
        var nd = poseNido(DY7);
        pe = nd.pe; pa = nd.pa; poE = nd.poE; poA = nd.poA;
        crece = 1 - rampa(t, 192.4, 194.2);
        // ¿cómo estoy yo?: el fuerte se va para arriba y despiertan en el teatro
        if (t >= 194.97) {
          var lev = rampa(t, 194.97, 195.9);
          pe.rot = mezcla(8, 0, lev); pe.y = mezcla(DY7 + 1414, DY7 + 1362, lev); pe.x = mezcla(384, 380, lev); pa.rot = mezcla(-3, 0, lev);
          poE.cuello = mezcla(13, -5, lev); poA.cuello = mezcla(-10, -5, lev);
          poE.cara = 'o'; poA.cara = 'o'; poE.mira = 0; poA.mira = 0; poE.clases = 'camisa sentado';
          if (t >= 197.6) { poE.cara = 'risa'; poA.cara = 'risa'; poE.mira = 1; poA.mira = -1; poE.cuello = 4; poA.cuello = -4; poE.clases = 'camisa sentado sonrojo'; }
        }
        // la luz de la vela y las lucecitas que se vuelven a prender, ahora a color
        oscuro = .9 * (1 - rampa(t, 192.3, 194.4));
        hoyo = hoyoDe(c, nd.vela[0], nd.vela[1] - 182, mezcla(640, 1100, rampa(t, 192.0, 194.4)), mezcla(672, 1150, rampa(t, 192.0, 194.4))); hoyo.push(28);
      } else {
        // bailan en el escenario, bajo la luna dorada
        var cx = 450 + Math.sin((t - 199.53) * Math.PI / 2.3) * 18;
        pe = { x: cx - 70, y: PISO7 }; pa = { x: cx + 70, y: PISO7 };
        poE = { clases: 'camisa', cara: 'risa', mira: 1 }; poA = { cara: 'risa', mira: -1 };
        poA.B = [62, -214];
        if (t >= 208.17) {
          // un beso en la mejilla
          var kb = rampa(t, 208.25, 208.75) * (1 - rampa(t, 209.7, 210.4));
          pa.x = mezcla(pa.x, pe.x + 66, kb); pa.rot = -6 * kb; pa.y = PISO7 - 8 * kb;
          poA.cuello = -14 * kb; poA.cara = kb > .5 ? 'cerrados' : 'risa';
          poE.cara = t > 208.75 ? 'risa' : 'o'; poE.clases = 'camisa sonrojo'; poE.cuello = 5 * kb;
          corazon = lineal(t, 208.7, 210.3);
        }
        var mano = [(pe.x + pa.x) / 2, PISO7 - 250];
        var gira = lineal(t, 204.4, 206.0);
        if (gira > 0 && gira < 1) { mano = [pa.x - 6, PISO7 - 600]; pa.esx = Math.cos(gira * Math.PI * 4); poA.cara = 'cerrados'; }
        poE.B = hacia(e, pe, mano[0], mano[1]); poE.sB = 1; poA.A = hacia(a, pa, mano[0], mano[1]); poA.sA = -1;
      }
      var corte = P7.seg !== inicio;
      P7.seg = inicio;
      delante(e, a, !despues);
      if (t - inicio < .3) poE.quieto = poA.quieto = true;
      aplicarPersona(e, pose(poE), pe, dt, salto || corte);
      aplicarPersona(a, pose(poA), pa, dt, salto || corte);
      // ---- el fuerte se va para arriba
      [[P7.fTecho, 195.0, 196.6], [P7.fLuces, 195.1, 196.7], [P7.fLados, 195.3, 196.9], [P7.fAtras, 195.5, 197.3]].forEach(function (q) {
        var k = lineal(t, q[1], q[2]);
        mostrar(q[0], k < 1);
        if (k < 1) ponerEn(q[0], [0, -2100 * k * k]);
      });
      P7.focos.forEach(function (on, i) { mostrar(on, t >= 192.3 + (14 - ORDEN_FOCOS.indexOf(i)) * .13); });
      mostrar(P7.nido, !despues); mostrar(P7.nidoF, !despues); mostrar(P7.vela, !despues); mostrar(P7.cobija, !despues);
      if (!despues) ponerEn(P7.llama, [0, 0], Math.sin(t * 9) * 3, 1 + .7 * crece, (1 + .7 * crece) * (1 + Math.sin(t * 15) * .07));
      mostrar(P7.cand, despues);
      mostrar(P7.cFrente, despues);
      mostrar(P7.petalos, despues);
      var z = despues ? '5' : '';
      if (P7.cMarco._z !== z) { P7.cMarco.style.zIndex = z; P7.cMarco._z = z; }
      // ---- la luna y las estrellas se mecen
      ponerEn(P7.luna, [0, Math.sin(t * .8) * 6], Math.sin(t * .9) * 2);
      P7.estrellas.forEach(function (g, i) { ponerEn(g, [0, Math.sin(t * 1.1 + i) * 5], Math.sin(t * 1.3 + i) * 4); });
      // ---- el corazón del beso
      mostrar(P7.corazon, corazon > 0 && corazon < 1);
      if (corazon > 0 && corazon < 1) {
        var hc = caraMundo(e, 0, -60);
        ponerEn(P7.corazon, [(hc[0] + caraMundo(a, 0, -60)[0]) / 2, hc[1] - 150 - 160 * suav(corazon)], Math.sin(t * 3) * 6, mezcla(0, 1, rampa(t, 208.7, 208.95)) * (1 + .2 * Math.sin(Math.PI * lineal(t, 208.7, 209.1))) * .7);
        opac(P7.corazon, 1 - rampa(t, 209.8, 210.3));
      }
      // ---- se cierra el telón: Fin
      var cierra = rampa(t, 209.6, 211.8);
      mostrar(P7.telonA, cierra > 0); mostrar(P7.telonB, cierra > 0);
      if (cierra > 0) { ponerEn(P7.telonA, [mezcla(-380, 40, cierra), 0]); ponerEn(P7.telonB, [mezcla(880, 450, cierra), 0]); }
      var fin = rampa(t, 212.0, 212.9);
      opac(P7.fin, fin);
      if (fin > 0) ponerEn(P7.fin, [0, 0], 0, mezcla(.92, 1, fin));
      ponerOscuro(P7.oscuro, oscuro, hoyo);
      // ---- iris: el color sale de la llama de la vela; al final cierra sobre el "Fin"
      if (t < 193.8) ir = irisAbre(t, 192.0, 193.8, enPantalla(c, 1, 470, DY7 + 1250 - 182));
      if (t >= 217) ir = irisCierra(t, 217, 222.4, enPantalla(c, 1, 450, 660));
      return ir;
    };
    return pl;
  }

  // %%PLANOS%%

  // ---------------------------------------------------------------- la cuenta regresiva y el título
  function hacerGuia() {
    guia.raiz = el('div', 'nd-guia', '', pelicula);
    guia.cuenta = el('div', 'nd-cuenta', '<div class="nd-barrido"></div><svg class="nd-mira" viewBox="-450 -800 900 1600" preserveAspectRatio="none"><circle r="330"/><circle r="278"/><path d="M-450 0H450M0 -800V800"/></svg><b class="nd-num">5</b>', guia.raiz);
    guia.barrido = guia.cuenta.querySelector('.nd-barrido');
    guia.num = guia.cuenta.querySelector('.nd-num');
    guia.titulo = el('div', 'nd-titulo', '<div class="nd-titulo-in"><p class="nd-pre">LATIN MAFIA presenta</p><h1>No digas<br>nada</h1><div class="nd-filete"><i></i><span>✦</span><i></i></div><p class="nd-subt">una película muda</p></div>', guia.raiz);
    guia.clip = null;
  }
  function cuadroGuia(t) {
    var vis = t < 8.15;
    if (guia.vis !== vis) { guia.raiz.style.display = vis ? '' : 'none'; guia.vis = vis; }
    if (!vis) return;
    var tc = t - .35, n = 5 - Math.floor(tc);
    var cuenta = tc >= 0 && n >= 2;
    mostrar(guia.cuenta, cuenta);
    if (cuenta) {
      if (guia.n !== n) { guia.num.textContent = n; guia.n = n; }
      var ang = ((tc % 1) * 360).toFixed(1);
      if (guia.ang !== ang) { guia.barrido.style.setProperty('--ang', ang + 'deg'); guia.ang = ang; }
    }
    opac(guia.titulo, rampa(t, 4.55, 5.1));
    var ir = t >= 7.55 ? irisCierra(t, 7.55, 8.12, [450, 800]) : null, v = ir ? 'circle(' + f(ir[2] * u) + 'px at ' + f(450 * u) + 'px ' + f(800 * u) + 'px)' : 'none';
    if (guia.clip !== v) { guia.raiz.style.clipPath = v; guia.raiz.style.webkitClipPath = v; guia.clip = v; }
  }

  // ---------------------------------------------------------------- letreros grandes (intertítulos)
  var CARTELES = [
    { a: 20.56, b: 22.7, txt: 'No digas nada' },
    { a: 83.7, b: 86.3, txt: 'Lo han callado bastante', salto: 85.5 },
    { a: 168.76, b: 174.6, txt: 'Me estoy apagando', quema: [170.6, 172.5] }
  ];
  function hacerCartel() {
    cartel.raiz = el('div', 'nd-cartel', '<div class="nd-cartel-in"><i class="es e1"></i><i class="es e2"></i><i class="es e3"></i><i class="es e4"></i><p></p><div class="nd-filete"><i></i><span>✦</span><i></i></div></div>', pelicula);
    cartel.p = cartel.raiz.querySelector('p');
    cartel.quema = grupo(cartel.raiz, 'nd-quema', 450, 800);
    var q = D.quemadura(150);
    capa('', q.bb, q.svg, cartel.quema, 1, 'color');
    cartel.actual = null;
  }
  function cuadroCartel(t) {
    var c = null;
    CARTELES.forEach(function (x) { if (t >= x.a && t < x.b) c = x; });
    if (c !== cartel.actual) {
      cartel.actual = c;
      cartel.raiz.style.display = c ? 'flex' : 'none';
      if (c) cartel.p.textContent = c.txt;
    }
    if (!c) return;
    // entra con un parpadeo de proyector
    var k = t - c.a, on = k > .16 || Math.floor(k * 30) % 2 === 0;
    opac(cartel.raiz, on ? 1 : .4);
    var sal = c.salto && t >= c.salto ? -1700 * rampa(t, c.salto, c.b) : 0;
    ponerEn(cartel.raiz, [0, sal]);
    var qk = c.quema ? lineal(t, c.quema[0], c.quema[1]) : 0;
    mostrar(cartel.quema, qk > 0);
    if (qk > 0) ponerEn(cartel.quema, [0, 0], qk * 40, .05 + qk * qk * 9);
  }

  // ---------------------------------------------------------------- el grano, las rayas, las motas y el parpadeo
  function hacerEfectos() {
    var c = document.createElement('canvas'), n = 256;
    c.width = c.height = n;
    var g = c.getContext('2d');
    D.sembrar(77);
    for (var i = 0; i < 2600; i++) { g.fillStyle = 'rgba(20,12,6,' + D.rnd(.08, .3).toFixed(2) + ')'; g.fillRect(D.rnd(0, n), D.rnd(0, n), D.rnd(.6, 1.8), D.rnd(.6, 1.8)); }
    for (i = 0; i < 900; i++) { g.fillStyle = 'rgba(255,246,220,' + D.rnd(.08, .28).toFixed(2) + ')'; g.fillRect(D.rnd(0, n), D.rnd(0, n), D.rnd(.6, 1.6), D.rnd(.6, 1.6)); }
    efx.grano = el('div', 'nd-grano', '', escenario);
    efx.grano.style.backgroundImage = 'url(' + c.toDataURL() + ')';
    efx.rayas = [0, 1].map(function () { return el('i', 'nd-raya', '', escenario); });
    var motas = ['M2 2q6 -4 10 2t8 6', 'M0 0q4 8 0 14q-3 6 2 12', 'M3 3l2 1'];
    efx.motas = motas.map(function (d, i) { var m = el('i', 'nd-mota', '<svg viewBox="-4 -4 30 34"><path d="' + d + '"/></svg>', escenario); m.dataset.i = i; return m; });
    efx.parpadeo = el('div', 'nd-parpadeo', '', escenario);
    efx.marco = el('div', 'nd-ventanilla', '', escenario);
    efx.q = null;
  }
  function efectos(t) {
    var q = Math.floor(t * 12);
    if (q === efx.q) return;
    efx.q = q;
    ponerEn(efx.grano, [-azar(q, 1) * 256, -azar(q, 2) * 256]);
    efx.rayas.forEach(function (r, i) {
      var seg = Math.floor(t * (.6 + i * .37)), on = azar(seg, 10 + i) < .45;
      mostrar(r, on);
      if (on) ponerEn(r, [60 + azar(seg, 20 + i) * 780 + (azar(q, 30 + i) - .5) * 5, 0]);
    });
    efx.motas.forEach(function (m, i) {
      var on = azar(q, 40 + i) < .05;
      mostrar(m, on);
      if (on) ponerEn(m, [azar(q, 50 + i) * 860, azar(q, 60 + i) * 1560], azar(q, 70 + i) * 360);
    });
    opac(efx.parpadeo, .02 + azar(q, 80) * .07);
  }

  // ---------------------------------------------------------------- subtítulos: cartelitas de cine mudo
  var lineas = [], lineaActual = -2, subVivo = null, paletaSubs = null;
  (window.LETRA_NADA_LRC || '').split(/\r?\n/).forEach(function (l) {
    var m = l.match(/^\s*\[(\d+):(\d+(?:\.\d+)?)\](.*)$/);
    if (m) lineas.push({ t: +m[1] * 60 + +m[2], texto: m[3].trim() });
  });
  function subtitulos(t) {
    var idx = -1;
    for (var i = 0; i < lineas.length; i++) { if (lineas[i].t <= t) idx = i; else break; }
    if (idx === lineaActual) return;
    lineaActual = idx;
    if (subVivo) { var viejo = subVivo; viejo.classList.add('sale'); setTimeout(function () { viejo.remove(); }, 500); subVivo = null; }
    var L = idx >= 0 ? lineas[idx] : null;
    if (!L || !L.texto) return;
    // la línea que ya sale en un letrero grande no se repite abajo
    for (var j = 0; j < CARTELES.length; j++) if (Math.abs(CARTELES[j].a - L.t) < .05) return;
    var html = L.texto.split(/(\([^)]*\))/).map(function (pt) {
      if (!pt.trim()) return '';
      var limpio = pt.replace(/[&<>]/g, '');
      return /^\(/.test(pt) ? '<i>' + limpio.replace(/[()]/g, '') + '</i>' : limpio;
    }).join(' ');
    var s = el('div', 'nd-sub', '<div class="nd-sub-in">' + html + '</div>', subs);
    s.style.setProperty('--d0', (-(t - L.t)).toFixed(3) + 's');
    subVivo = s;
  }

  // ---------------------------------------------------------------- construir
  function construir() {
    escena.innerHTML = '';
    el('div', 'nd-tira nd-tira-a', '<span>LATIN MAFIA · NO DIGAS NADA · ROLLO 1 · ROLLO 2 · ROLLO 3 · FIN</span>');
    el('div', 'nd-tira nd-tira-b', '<span>35 · NO DIGAS NADA · 35 · NO DIGAS NADA · 35</span>');
    escenario = el('div', 'nd-escenario');
    pelicula = el('div', 'nd-pelicula', '', escenario);
    planoTeatro();
    planoCalle();
    planoCuarto();
    planoFinal();
    // %%CONSTRUIR%%
    hacerGuia();
    hacerCartel();
    subs = el('div', 'nd-subs', '', escenario);
    hacerEfectos();
    construida = true;
  }

  // ---------------------------------------------------------------- cada cuadro
  var antesT = null, ultimoTs = 0;
  function cuadro(t, dt, salto) {
    var dx = deriva.x, dy = deriva.y, arriba = null;
    planos.forEach(function (pl) {
      var vis = t >= pl.ventana[0] && t < pl.ventana[1];
      if (pl.visible !== vis) { pl.raiz.style.display = vis ? '' : 'none'; pl.visible = vis; }
      if (!vis) return;
      var c = camara(pl, t);
      ponerCamara(pl, c, dx, dy);
      ponerIris(pl, pl.cuadro(t, dt, salto, c));
      arriba = pl;
    });
    // los letreros se tiñen con la paleta del rollo que se ve
    var pal = arriba ? arriba.paleta : 'sepia';
    if (pal !== paletaSubs) {
      paletaSubs = pal;
      escena.style.setProperty('--c-papel', colorDe(pal === 'color' ? .04 : .06, pal));
      escena.style.setProperty('--c-tinta', colorDe(pal === 'color' ? .97 : .93, pal));
      escena.dataset.rollo = pal;
    }
    cuadroGuia(t);
    cuadroCartel(t);
    subtitulos(t);
    efectos(t);
  }

  // ---------------------------------------------------------------- tiempo, medidas, dedo
  var relojT = null, relojReal = null;
  function ahora(dt) {
    if (window.__ndT != null) return window.__ndT;
    var r = audio.currentTime;
    if (relojT == null || audio.paused || audio.seeking || dt == null) { relojT = r; relojReal = r; return r; }
    relojT += dt * (audio.playbackRate || 1);
    if (r !== relojReal) { relojReal = r; var err = r - relojT; relojT = Math.abs(err) > .3 ? r : relojT + err * .1; }
    return relojT;
  }
  function medir() {
    var vw = innerWidth, vh = innerHeight;
    u = Math.min(Math.max(vw / 900, vh / 1600), vh / 1300);
    escena.style.setProperty('--u', u.toFixed(5) + 'px');
    escena.classList.toggle('nd-ancho', 900 * u < vw - 4);
    planos.forEach(function (pl) {
      pl.capas.forEach(function (L) { L.e._t = null; });
      pl.clip = null;
    });
    lineaActual = -2;
    antesT = null;
    if (construida) {
      Array.prototype.forEach.call(escena.querySelectorAll('.nd-p, .nd-j, .nd-props, .nd-rasgos, .nd-g, .nd-oscuro'), function (e) { e._t = null; e._m = null; });
      guia.clip = null; efx.q = null;
      if (cartel.raiz) cartel.raiz._t = null;
    }
  }
  window.addEventListener('resize', function () { if (construida) medir(); });
  var deriva = { x: 0, y: 0 }, objetivoDeriva = { x: 0, y: 0 };
  function apuntar(x, y) { objetivoDeriva.x = (x / innerWidth - .5) * 34; objetivoDeriva.y = (y / innerHeight - .5) * 22; }
  window.addEventListener('pointermove', function (ev) { apuntar(ev.clientX, ev.clientY); }, { passive: true });
  window.addEventListener('touchmove', function (ev) { var t = ev.touches[0]; if (t) apuntar(t.clientX, t.clientY); }, { passive: true });

  function bucle(ts) {
    if (!activa) { corriendo = false; return; }
    requestAnimationFrame(bucle);
    var dt = Math.min(.1, (ts - (ultimoTs || ts)) / 1000);
    ultimoTs = ts;
    var t = ahora(dt), salto = antesT == null || Math.abs(t - antesT) > .5;
    antesT = t;
    var kd = 1 - Math.exp(-dt * 2);
    deriva.x += (objetivoDeriva.x - deriva.x) * kd; deriva.y += (objetivoDeriva.y - deriva.y) * kd;
    cuadro(t, dt || .016, salto);
  }

  window.Escenas = window.Escenas || {};
  window.Escenas.nada = {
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
    cuadro: function (t) { window.__ndT = t; antesT = null; cuadro(t, .016, true); }
  };
})();
