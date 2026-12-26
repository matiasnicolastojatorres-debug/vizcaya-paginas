{const BASE = window.MANGLAR_BASE;
// Une la página con la maqueta: scroll, fichas, plano y modo libre.
{
const $ = id => document.getElementById(id), raiz = document.documentElement, M = window.maqueta;
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- Contenido editable ----
// t = segundo del video donde se detiene; desde = segundo en que aparece su ficha
const PARADAS = [
  {t: 0, desde: 0},
  {n: 'Living', t: 5.5, desde: .5, d: 'Sillón grande, techo de hormigón visto y salida directa a la terraza.'},
  {n: 'Terraza', t: 15.9, desde: 12, d: 'Vista al mar desde el piso 12, con mesa exterior y parrillero propio.'},
  {n: 'Comedor', t: 16.75, desde: 16.35, d: 'Mesa redonda para cuatro, al lado de la cocina.'},
  {n: 'Cocina', t: 19.4, desde: 18.3, d: 'Integrada y equipada, con horno, microondas, cafetera y lavarropas.'},
  {n: 'Dormitorio', t: 26.5, desde: 23.6, d: 'Dos camas individuales y ventanal a la terraza.'},
  {n: 'Suite', t: 33.4, desde: 26.9, d: 'Cama queen, con vestidor y baño propios.'},
  {n: 'Vestidor', t: 40.7, desde: 38.6, d: 'Estantes, cajones y barral, antes del baño.'},
  {n: 'Baño suite', t: 44.8, desde: 42.6, d: 'Ducha con mampara. Hay otro baño completo para el resto del apartamento.'},
  {n: 'Tu turno', t: 44.8, desde: 99, d: 'Ahora podés entrar por tu cuenta y caminar por donde quieras.'}
];
// camino de la cámara para el punto del plano: [segundo, x, y, rumbo en grados]; un texto es el punto de una foto
const CAMINO = [
  [0, '014'], [9.2, '013'], [10.6, -3.35, -3.2, 118], [12, -3.45, -2.2, 100], [13.2, -3.65, -1.2, 85], [14.6, -3.8, -.3, 62], [16.2, '011'],
  [16.3, '017'], [17.4, -3.55, -4.35, -100], [18.6, -3.45, -4.6, -76], [19.6, '015'], [21, -2.9, -4.4, -30], [22.4, -2.1, -4.2, 0], [23.8, -1.35, -4.2, 25], [25.2, -.9, -3.85, 80], [26.8, '007'],
  [26.9, -.3, -4.2, 20], [28.2, .15, -4, 50], [29.5, .5, -3.2, 85], [30.8, .55, -2.2, 70], [32.2, .55, -1.2, 5], [33.7, '005'],
  [35.2, .55, -1.2, -68], [36.6, .55, -2.3, -84], [38, .75, -3.4, -78], [39.4, 1.05, -4.4, -58], [40.9, '000'], [42.2, 1.6, -5.15, -75], [43.6, 1.5, -5.08, -105], [44.9, '001']
];
// zonas del plano: ambiente, x, y, ancho, alto (en puntos de fotos/plano.png)
const ZONAS = [
  ['Terraza', 17, 15, 578, 113], ['Living', 17, 175, 188, 215], ['Comedor', 17, 392, 172, 208], ['Cocina', 191, 440, 106, 160], ['Dormitorio', 218, 136, 182, 226],
  ['Pasillo', 254, 372, 144, 56], ['Suite', 410, 136, 184, 266], ['Baño', 307, 440, 92, 174], ['Baño suite', 411, 440, 90, 174], ['Vestidor', 506, 410, 88, 204]
];
const WA = 'https://wa.me/59896402033?text=';

for (const a of document.querySelectorAll('[data-wa]')) a.href = WA + encodeURIComponent(a.dataset.wa);
const tira = $('tira'), pasa = d => tira.scrollBy({left: d * (tira.firstElementChild.offsetWidth + 14), behavior: quieto ? 'auto' : 'smooth'});
$('ant').onclick = () => pasa(-1); $('sig').onclick = () => pasa(1);
tira.onkeydown = e => { if (e.key == 'ArrowLeft' || e.key == 'ArrowRight') { e.preventDefault(); pasa(e.key == 'ArrowLeft' ? -1 : 1); } };

const TOUR = M.hay && window.MANGLAR_TOUR !== false; // en false: sin modo libre, el plano lleva al video
if (!TOUR) raiz.classList.add('sin3d');
const sec = $('recorrido'), esc = $('escena'), ficha = $('ficha'), mini = $('mini'), cinta = $('paradas'), tapa = $('tapa'), film = $('video');
let libre = false, en = null;
M.visible = false;

// ---- Recorrido en video ----
// U: a qué altura del scroll va cada segundo. En cada parada hay una pausa.
const U = [[0, 0], [0, .3]], INICIO = [0]; let total = .3;
PARADAS.forEach((p, i) => { if (!i) return; const dt = p.t - PARADAS[i - 1].t; total += i == 1 ? .8 : dt ? dt * .15 + .1 : .35; U.push([p.t, total]); INICIO.push(total + .15); total += .4; U.push([p.t, total]); });
const busca = (x, de, a) => { let i = 1; while (i < U.length - 1 && U[i][de] < x) i++; const A = U[i - 1], B = U[i], L = B[de] - A[de]; return A[a] + (B[a] - A[a]) * (L ? Math.max(0, Math.min(1, (x - A[de]) / L)) : 1); };
const segundo = u => busca(u, 1, 0), altura = t => busca(t, 0, 1), PASO = .85; // PASO: cuántas pantallas de scroll por unidad
let alto = 0, x = 0, v = 0, solo = false, sy = 0, listo = false, ultimo = -1;
const mide = () => { alto = esc.clientHeight || innerHeight; if (!libre) sec.style.height = alto * (total * PASO + 1) + 'px'; };
mide(); addEventListener('resize', mide);
const tope = () => sec.getBoundingClientRect().top + scrollY - 64, meta = () => Math.max(0, Math.min(total, (scrollY - tope()) / (alto * PASO)));
const irA = u => scrollTo({top: tope() + u * alto * PASO, behavior: 'instant'});
const centra = b => b && b.parentNode.scrollTo({left: b.offsetLeft - (b.parentNode.clientWidth - b.offsetWidth) / 2, behavior: 'smooth'});

cinta.innerHTML = '<button class="fuerte" id="play">Paseo automático</button>' + PARADAS.map((p, i) => i && i < PARADAS.length - 1 ? `<button data-i="${i}">${p.n}</button>` : '').join('') + '<button class="fuerte solo3d" data-libre>Recorrer libre</button>';
cinta.onclick = e => { const i = e.target.dataset.i; if (i) { para(); irA(INICIO[i]); } };
const muestra = i => {
  if (i === en) return; en = i; const p = PARADAS[i];
  tapa.classList.toggle('oculto', i !== 0); cinta.classList.toggle('oculto', i === 0); mini.classList.toggle('oculto', i === 0 || i === PARADAS.length - 1); esc.classList.toggle('inicio', i === 0);
  ficha.classList.toggle('oculto', !p?.n); if (p?.n) { ficha.firstElementChild.textContent = p.n; ficha.lastElementChild.textContent = p.d; }
  for (const b of cinta.children) { const si = i > 0 && b.dataset.i == i; b.setAttribute('aria-current', si); if (si) centra(b); }
};
const punto = t => { // dónde estás en el plano
  let i = 1; while (i < CAMINO.length - 1 && CAMINO[i][0] < t) i++;
  const de = q => { const f = M.FOTOS?.[q[1]]; return f ? [f.pos[0], f.pos[1], f.yaw * 180 / Math.PI] : q.slice(1); }, a = de(CAMINO[i - 1]), b = de(CAMINO[i]);
  if (a.length < 3 || b.length < 3) return; const k = Math.max(0, Math.min(1, (t - CAMINO[i - 1][0]) / (CAMINO[i][0] - CAMINO[i - 1][0]))), g = ((b[2] - a[2]) % 360 + 540) % 360 - 180;
  $('aca').setAttribute('transform', `translate(${(410 + 62 * (a[0] + (b[0] - a[0]) * k)).toFixed(1)} ${(132 - 61.3 * (a[1] + (b[1] - a[1]) * k)).toFixed(1)}) rotate(${(-a[2] - g * k).toFixed(1)})`);
};
const play = $('play'), para = () => { if (!solo) return; solo = false; v = 0; x = altura(film.currentTime); film.pause(); play.textContent = 'Paseo automático'; };
play.onclick = $('ver').onclick = () => {
  if (solo) return para(); if (!listo) return;
  if (meta() > total - .8) irA(0); film.currentTime = segundo(meta()); solo = true; sy = null; play.textContent = 'Pausar'; film.play().catch(para);
};
for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, ev => solo && !(ev.target.closest?.('#play,#ver')) && para(), {passive: true});
let antes = 0;
const cuadro = t => {
  requestAnimationFrame(cuadro); const dt = Math.min(.05, (t - antes) / 1000); antes = t; if (libre) return;
  if (solo) { // paseo automático: el video corre solo y la página lo acompaña
    if (sy !== null && Math.abs(scrollY - sy) > 60) return para();
    const s = film.currentTime; film.playbackRate = s < 9 ? 1.7 : 1; x = altura(s); irA(x); sy = scrollY;
    if (film.ended || s > 44.8) { para(); irA(x = INICIO[8]); }
  } else {
    if (sec.getBoundingClientRect().bottom < 0) return; const m = meta(); let n = m;
    if (quieto) { let j = 0; INICIO.forEach((u, i) => { if (Math.abs(u - m) < Math.abs(INICIO[j] - m)) j = i; }); n = INICIO[j]; }
    else if (Math.abs(m - x) < 2.5) { const w = 7.5, d = x - m, q = (v + w * d) * dt, e = Math.exp(-w * dt); v = (v - w * q) * e; n = m + (d + q) * e; } else v = 0; // resorte sin rebote
    x = n;
  }
  const s = segundo(x); if (Math.abs(s - ultimo) < .01 && en !== null && (solo || Math.abs(film.currentTime - s) < .03 || !listo)) return;
  if (listo && !solo && !film.seeking) film.currentTime = s; ultimo = s;
  let i = 0; PARADAS.forEach((p, j) => { if (s >= p.desde && j) i = j; }); if (x > U[U.length - 2][1] - .12) i = PARADAS.length - 1; else if (x < .3) i = 0; else if (!i) i = 1;
  if (s > 21.4 && s < 23.6) i = -1; muestra(i); punto(s);
};
requestAnimationFrame(cuadro); addEventListener('resize', () => en = null);

// el video se baja entero para que avance y retroceda sin trabarse
(async () => {
  const url = `${BASE}video/recorrido${Math.min(innerWidth, innerHeight) < 700 ? '-celular' : ''}.mp4`, barra = $('carga').lastElementChild; let fin = url;
  try {
    const r = await fetch(url); if (!r.ok) throw 0; const de = +film.dataset[url.includes('celular') ? 'celular' : 'grande'], L = r.body.getReader(), P = []; let n = 0;
    for (;;) { const q = await L.read(); if (q.done) break; P.push(q.value); n += q.value.length; barra.style.setProperty('--p', Math.min(100, n / de * 100) + '%'); }
    fin = URL.createObjectURL(new Blob(P, {type: 'video/mp4'}));
  } catch { /* abierto como archivo suelto: se usa directo */ }
  film.onloadeddata = async () => { film.onloadeddata = null; try { await film.play(); film.pause(); } catch {} listo = true; ultimo = -1; $('carga').classList.add('oculto'); }; // el arranque y pausa hace que el iPhone muestre los cuadros
  film.onerror = () => { $('carga').firstChild.textContent = 'No se pudo cargar el video'; };
  film.src = fin; film.load();
})();

let abreZona = n => { const i = PARADAS.findIndex(p => p.n == n); para(); irA(INICIO[i]); };
if (TOUR) {
  let pedida = false;
  const pideMaqueta = () => { if (pedida) return; pedida = true; for (let i = 0; i < 6; i++) { const s = document.createElement('script'); s.src = `${BASE}datos/fotos-${i}.js`; s.onload = () => s.remove(); document.body.append(s); } };
  addEventListener('maqueta-carga', e => { $('carga3d').lastElementChild.style.setProperty('--p', e.detail * 100 + '%'); if (e.detail >= 1) esc.classList.add('lista'); });
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); pideMaqueta(); } }, {rootMargin: '600px'}).observe($('plano')); // la maqueta se baja recién al llegar al plano o al entrar

  // ---- Modo libre ----
  const amb = $('ambientes'), nombres = Object.keys(M.VISTAS); let sala = null, idx = 0, foco = null;
  amb.innerHTML = nombres.map(n => `<button data-s="${n}">${n}</button>`).join('') + '<button data-s="arriba">Desde arriba</button>';
  const marca = () => {
    for (const b of amb.querySelectorAll('[data-s]')) { const s = b.dataset.s, si = s == 'arriba' ? M.alto : s == sala && !!M.elegida, L = M.VISTAS[s]; b.setAttribute('aria-current', si); if (L) b.textContent = si && L.length > 1 ? `${s} ${idx + 1} de ${L.length}` : s; if (si) centra(b); }
  };
  M.alCambiar(marca);
  const entra = (n, ya) => { if (n == 'arriba') { sala = n; return M.arriba(); } const L = M.VISTAS[n]; idx = sala == n && M.elegida ? (idx + 1) % L.length : 0; sala = n; M.ir(L[idx], ya); };
  const abre = n => { if (!libre) { foco = document.activeElement; para(); pideMaqueta(); libre = M.visible = true; esc.classList.add('suelta'); raiz.classList.add('quieta'); M.soltar(true); sala = null; $('cerrar').focus({preventScroll: true}); window.juego.entra(); } entra(n, true); };
  const cierra = () => { if (!libre) return; libre = M.visible = false; esc.classList.remove('suelta'); raiz.classList.remove('quieta'); window.juego.sale(); M.soltar(false); en = null; foco?.focus({preventScroll: true}); };
  $('cerrar').onclick = cierra; addEventListener('keydown', e => { if (e.key == 'Escape') cierra(); });
  for (const b of document.querySelectorAll('[data-libre]')) b.onclick = () => abre(PARADAS[en]?.n in M.VISTAS ? PARADAS[en].n : 'Living');
  amb.onclick = e => { const s = e.target.dataset.s; if (s) entra(s); };

  abreZona = abre;
}

// ---- Plano ----
{
  const NS = 'http://www.w3.org/2000/svg';
  for (const [n, a, b, w, h] of ZONAS) {
    if (!TOUR && !PARADAS.some(p => p.n == n)) continue;
    const r = document.createElementNS(NS, 'rect'), t = document.createElementNS(NS, 'title'); t.textContent = 'Entrar: ' + n; r.append(t);
    for (const [k, v] of Object.entries({x: a, y: b, width: w, height: h, rx: 6, class: 'zona', tabindex: 0, role: 'button', 'aria-label': 'Entrar: ' + n})) r.setAttribute(k, v);
    r.onclick = () => abreZona(n); r.onkeydown = e => { if (e.key == 'Enter' || e.key == ' ') { e.preventDefault(); abreZona(n); } }; $('planta').append(r);
  }
}
}

document.head.append(Object.assign(document.createElement('style'), {textContent: 'body.manglar1202 .wwidget{display:none!important}'}));

}