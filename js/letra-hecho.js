// Letra de "Hecho para ti" (LATIN MAFIA × Omar Apollo) en formato LRC: [mm:ss.cc] texto.
// Los tiempos son los de la letra de la canción corridos +13.8 s, porque el video oficial (3:00) trae 13.9 s antes
// de la primera línea. Se comprobó con el audio: la voz entra en 13.9 s (antes hay un silencio de 13.0 a 13.8), el bajo
// y la batería entran con el primer coro (35.1 s; la voz empieza 34.2), hay un corte de un segundo antes del segundo
// coro (74.0–75.1), la batería se va en "¿Qué soy de ti, mi amor?" (115.2) y regresa después del "¡ey, ey!" (135.1),
// y el bajo termina en 155.3. Del 160 al 180 es la salida del video. Para re-sincronizar usa sincronizar.html.
// La única línea en inglés ("Baby, you just make me wonder") va traducida, como en las demás escenas.
// La escena reacciona a cada línea (ver js/escena-hecho.js).
window.LETRA_HECHO_LRC = `
[00:13.84] ¿Qué estoy buscando? No puedo encontrarlo
[00:18.91] Odio intentarlo y aunque no puedo ver
[00:23.36] Creo que es mejor así
[00:28.81] Ciego como Stevie Wonder
[00:31.49] Bebé, solo me dejas con la duda
[00:34.27] ¿Qué soy de ti? (oh-oh)
[00:41.08] Te quedé muy grande
[00:43.64] Pero estoy hecho para ti
[00:49.28] Mi amor, mi amor
[00:53.22] Si no vas a amarme, corazón
[00:57.96] Prefiero que me odies, cariño
[01:03.86] Dime, cariño
[01:07.01] ¿Qué pasa por tu mente si me besas?
[01:14.15] ¿Qué soy de ti? (oh-oh)
[01:21.25] Te quedé muy grande
[01:23.34] Pero estoy hecho para ti
[01:29.28] Mi amor, mi amor
[01:36.44] No está tan lejos
[01:40.99] Y no es tan complicado
[01:45.83] Dime "lo siento"
[01:50.95] Mi amor no es tan pesado
[01:54.28] ¿Qué soy de ti, mi amor?
[02:01.26] Te quedé muy grande
[02:03.34] Pero estoy hecho para ti
[02:09.03] Mi amor, mi amor (¡ey, ey!)
[02:14.39] ¿Qué soy de ti? (oh-oh)
[02:21.46] Te quedé muy grande
[02:23.35] Pero estoy hecho para ti
[02:29.37] Mi amor, mi amor
[02:34.13] Oh-oh
[02:37.22] Yeah
[02:39.32]
`;

// Partes de la canción (en segundos): cada línea sale en una etiqueta impresa a dos placas (risografía):
// los versos en papel, el coro en amarillo, el puente en azul con letra de papel y el final en rosa.
window.SECCIONES_HECHO = [
  { desde: 0,      tipo: 'intro' },
  { desde: 13.8,   tipo: 'verso' },
  { desde: 34.1,   tipo: 'coro' },
  { desde: 53.1,   tipo: 'verso' },
  { desde: 74.0,   tipo: 'coro' },
  { desde: 96.3,   tipo: 'puente' },
  { desde: 114.1,  tipo: 'coro' },
  { desde: 154.0,  tipo: 'final' }
];
