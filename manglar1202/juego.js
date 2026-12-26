// Parte lúdica del modo libre: tele, detalles para encontrar, medidor y sonido.
{
const M = window.maqueta, $ = id => document.getElementById(id);
if (M.hay) {
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, esc = $('escena'), aviso = $('aviso'), acota = (x, a, b) => Math.max(a, Math.min(b, x));
  const LUZ = M.luz, suelta = () => esc.classList.contains('suelta');
  // ---- Detalles (x, y, z en metros dentro de la maqueta) ----
  const DETALLES = [
    ['Vista al mar', [97, 96, -1], 'Desde la terraza se ve la Brava.', 1],
    ['Parrillero propio', [-5.8, .17, 1.38], 'En la terraza, con mesada y espacio para cuatro en la mesa.'],
    ['Cafetera', [-2.25, -5.94, 1.06], 'Lista en la mesada, al lado de la pileta.'],
    ['Lavarropas', [-2.49, -6.28, .46], 'Integrado abajo de la mesada de la cocina.'],
    ['Techo de hormigón', [-4.1, -4.1, 2.5], 'Hormigón visto en el living, el comedor y los dormitorios.'],
    ['Tele del living', [-3.52, -2.13, 1.58], 'Tocala: se prende y muestra los espacios del edificio.'],
    ['Velador', [-2.9, -1.36, .62], 'Entre las dos camas.'],
    ['Espejo de cuerpo entero', [2.9, -3.82, 1.2], 'En la suite, antes de entrar al vestidor.'],
    ['Cama queen', [2.0, -1.9, .72], 'Con mesa de luz de los dos lados y salida a la terraza.'],
    ['Vestidor', [2.5, -5.3, 1.02], 'Estantes, cajones y barral, con el baño al lado.']
  ];
  const vistos = new Set(), cuenta = $('cuenta'), capa = $('puntos'); let tiempo = 0;
  const di = (t, d, ms = 6000) => { aviso.innerHTML = ''; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = t; s.textContent = d || ''; aviso.append(b, s); aviso.classList.remove('oculto'); clearTimeout(tiempo); if (ms) tiempo = setTimeout(() => aviso.classList.add('oculto'), ms); };
  const puntos = DETALLES.map(([n, p, d, lejos], i) => {
    const b = document.createElement('button'); b.className = 'punto'; b.setAttribute('aria-label', 'Detalle: ' + n); b.hidden = true; capa.append(b);
    b.onclick = () => { const nuevo = !vistos.has(i); vistos.add(i); b.classList.add('visto'); cuenta.textContent = `Detalles: ${vistos.size} de ${DETALLES.length}`; di(n, d); if (nuevo) { suena('hallazgo'); if (vistos.size == DETALLES.length) setTimeout(premio, 2200); } };
    return {b, p, lejos, ve: false};
  });
  let ultima = '', revisa = 0;
  const ubica = t => { // acomoda los puntos sobre la imagen; los tapados por una pared no se muestran
    if (!suelta()) return; const c = M.cam, firma = [...c.pos, c.yaw, c.pit, c.f, innerWidth, innerHeight].map(v => v.toFixed(3)).join(); if (firma == ultima && revisa <= 0) return;
    const mide = t - revisaT > 180; if (mide) revisaT = t; revisa = firma == ultima ? 0 : 2; ultima = firma;
    for (const q of puntos) {
      const s = M.alto ? null : M.proyecta(q.p), L = Math.hypot(...q.p.map((v, i) => v - c.pos[i])), cerca = q.lejos ? c.pos[1] > -.7 : L < 6.5 && L > .5;
      const dentro = s && cerca && s[0] > 24 && s[1] > 70 && s[0] < innerWidth - 24 && s[1] < innerHeight - 130;
      if (!dentro) q.ve = false; else if (mide) { const h = M.toca(s[0], s[1]), d = Math.hypot(...h.map((v, i) => v - c.pos[i])); q.ve = q.lejos ? d > 30 : d > L - .35; }
      q.b.hidden = !(dentro && q.ve); if (dentro) q.b.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`;
    }
  };
  let revisaT = 0;
  const premio = () => { document.querySelector('#ambientes [data-s="Terraza"]').click(); di('¡Encontraste los 10!', 'Ya conocés el apartamento. Te llevamos a la terraza para cerrar con la vista.', 9000); };
  cuenta.onclick = () => { const f = DETALLES.filter((_, i) => !vistos.has(i)); f.length ? di('Te falta encontrar', f.map(q => q[0]).join(', ') + '.', 8000) : premio(); };

  // ---- Medidor ----
  const regla = $('regla'); let midiendo = false, A = null, B = null;
  const dibuja = () => {
    if (!A) { regla.innerHTML = ''; return; } const p = M.proyecta(A), q = B && M.proyecta(B); let s = '';
    if (p && q) { const d = Math.hypot(...A.map((v, i) => v - B[i])), x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, t = d.toFixed(2).replace('.', ',') + ' m'; s += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#23392c" stroke-width="7"/><line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#e0a45c" stroke-width="3"/><rect x="${x - 45}" y="${y - 17}" width="90" height="34" rx="17" fill="#23392c"/><text x="${x}" y="${y + 6}" text-anchor="middle" fill="#fff" font-size="17" font-weight="600">${t}</text>`; }
    for (const r of [p, q]) if (r) s += `<circle cx="${r[0]}" cy="${r[1]}" r="7" fill="#e0a45c" stroke="#23392c" stroke-width="3"/>`; regla.innerHTML = s;
  };
  $('medir').onclick = e => { midiendo = !midiendo; A = B = null; e.currentTarget.setAttribute('aria-pressed', midiendo); esc.classList.toggle('mide', midiendo); dibuja(); midiendo ? di('Medir', 'Tocá dos puntos y te digo la distancia, aproximada.', 6000) : aviso.classList.add('oculto'); };

  // ---- Tele ----
  M.alTocar = (x, y) => {
    const p = M.toca(x, y), L = Math.hypot(...p.map((v, i) => v - M.cam.pos[i]));
    if (midiendo) { if (L > 25) { di('Eso está muy lejos', 'Medí algo dentro del apartamento.'); return true; } if (!A || B) { A = p; B = null; } else B = p; suena('tic'); dibuja(); return true; }
    if (p[0] > -3.65 && p[0] < -3.38 && p[1] > -2.8 && p[1] < -1.48 && p[2] > 1.18 && p[2] < 1.97) { const si = !M.partes.TV.si; M.tele(si); suena('tic'); return true; }
    return false;
  };

  // ---- Sonido: olas, viento y pasos, hechos en el momento (arranca apagado) ----
  let ac = null, mar, viento, sale, si = false, paso = 0, pasoPos = null, bum = 0;
  const ruido = s => { const b = ac.createBuffer(1, ac.sampleRate * s, ac.sampleRate), d = b.getChannelData(0); let u = 0; for (let i = 0; i < d.length; i++) { u = u * .97 + (Math.random() * 2 - 1) * .03; d[i] = u * 6; } return b; };
  const arranca = () => {
    ac = new (window.AudioContext || window.webkitAudioContext)(); sale = ac.createGain(); sale.gain.value = 0; sale.connect(ac.destination); const R = ruido(7);
    const hilo = (f, r) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = R; s.loop = true; s.playbackRate.value = r; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = 0; s.connect(q).connect(g).connect(sale); s.start(); return {q, g}; };
    mar = hilo(700, 1); viento = hilo(260, .6); arranca.R = R;
  };
  const golpe = (f, v, d, q = 1) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = arranca.R; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(sale); s.start(t, Math.random() * 5, d + .05); };
  const nota = (f, t0, d) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(sale); o.start(t); o.stop(t + d + .05); };
  function suena(q) { if (!si) return; if (q == 'tic') golpe(2600, .9, .05, 2); if (q == 'hallazgo') { nota(660, 0, .35); nota(990, .11, .5); } }
  $('sonido').onclick = e => { si = !si; if (!ac) arranca(); ac.resume(); sale.gain.setTargetAtTime(si ? .8 : 0, ac.currentTime, .3); e.currentTarget.setAttribute('aria-pressed', si); };
  const ambiente = dt => {
    if (!si || !ac) return; const c = M.cam.pos, dentro = acota(-c[1] - .2, 0, 6), t = ac.currentTime, ola = .55 + .45 * Math.sin(t * .62) * Math.sin(t * .23 + 1); const v = !suelta() ? 0 : M.alto ? .25 : 1 / (1 + dentro * 1.1);
    mar.g.gain.setTargetAtTime(v * .5 * ola, t, .4); mar.q.frequency.setTargetAtTime(280 + 900 * v * ola, t, .4); viento.g.gain.setTargetAtTime(v * .3, t, .6);
    if (pasoPos && suelta() && !M.alto) { const d = Math.hypot(c[0] - pasoPos[0], c[1] - pasoPos[1]); if (d < .6) paso += d; if (paso > .68) { paso = 0; golpe(170 + Math.random() * 50, 1.1, .09, 1.2); } } pasoPos = [c[0], c[1]];
    if (LUZ.fuegos && LUZ.noche > .6 && (bum -= dt) < 0) { bum = 1.1 + Math.random() * 1.3; golpe(90, 2.2 * v + .2, .7, .6); }
  };

  let antes = 0;
  const cuadro = t => {
    const dt = Math.min((t - antes) / 1000, .1); antes = t;
    if (suelta()) { ubica(t); if (A) dibuja(); } ambiente(dt); requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
  addEventListener('keydown', e => { if (!suelta() || e.target.matches('input,button')) return; if (e.key == 'm') $('medir').click(); });
  window.juego = {
    entra() { di('Es tuyo por un rato', 'Arrastrá para mirar y tocá el piso para caminar. La tele se prende si la tocás.', 9000); ultima = ''; },
    sale() { if (midiendo) $('medir').click(); M.tele(false); aviso.classList.add('oculto'); }, DETALLES
  };
}
}
