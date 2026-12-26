// Calendario de fechas disponibles y calculadora de la estadía.
{
// ---- Contenido editable ----
// Días que no se pueden elegir: [primero, último], los dos incluidos.
const OCUPADO = [['2027-01-01', '2027-01-05']];
// Precio por noche de cada tramo (a y b incluidos). Se cobra noches x precio, sin precios cerrados.
const TRAMOS = [
  {a: '2027-01-06', b: '2027-01-15', noche: 580},
  {a: '2027-01-16', b: '2027-02-28', noche: 418},
  {a: '2027-03-01', b: '2027-03-30', noche: 350}
];
const COMISION = .12, GARANTIA = .25;
// Lista de períodos: nombre, entrada, salida
const PERIODOS = [
  ['Del 6 al 15 de enero', '2027-01-06', '2027-01-16'], ['Segunda quincena de enero', '2027-01-16', '2027-01-31'], ['Primera quincena de febrero', '2027-02-01', '2027-02-16'],
  ['Segunda quincena de febrero', '2027-02-16', '2027-03-01'], ['Febrero completo', '2027-02-01', '2027-03-01'],
  ['Primera quincena de marzo', '2027-03-01', '2027-03-16'], ['Segunda quincena de marzo', '2027-03-16', '2027-03-31'], ['Marzo completo', '2027-03-01', '2027-03-31']
];
const MESES = [[2027, 0, 'Enero 2027'], [2027, 1, 'Febrero 2027'], [2027, 2, 'Marzo 2027']], ULTIMO = '2027-03-31'; // último día para irse

const $ = id => document.getElementById(id), DIA = 864e5, num = s => Date.parse(s) / DIA, hoy = new Date(), HOY = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) / DIA;
const T = TRAMOS.map(t => ({...t, a: num(t.a), b: num(t.b)})), O = OCUPADO.map(o => o.map(num)), FIN = num(ULTIMO);
const tramo = d => T.find(t => d >= t.a && d <= t.b), libre = d => d >= HOY && !!tramo(d) && !O.some(([a, b]) => d >= a && d <= b); // ¿se puede dormir esa noche?
const usd = n => 'USD ' + Math.round(n).toLocaleString('es-UY').replace(/[\s,]/g, '.'), fecha = (d, m = 'short') => { const f = new Date(d * DIA); return `${f.getUTCDate()} ${m == 'long' ? 'de ' : ''}${f.toLocaleDateString('es-UY', {month: m, timeZone: 'UTC'}).replace('.', '').toLowerCase()}`; };
const seguidas = (a, b) => { for (let d = a; d < b; d++) if (!libre(d)) return false; return b > a; };
const alquiler = (a, b) => T.reduce((s, t) => s + Math.max(0, Math.min(b, t.b + 1) - Math.max(a, t.a)) * t.noche, 0);
let entra = null, sale = null;
// Ocho períodos: 4 + 4 en computadora y de a dos en tablet. Va acá para no tener que volver a pegar el bloque en Brokian.
document.head.insertAdjacentHTML('beforeend', '<style>@media(min-width:1001px){#fechas #periodos{grid-template-columns:repeat(4,minmax(0,1fr))}}#fechas #periodos li:last-child{grid-column:auto}#fechas #periodos small{font-size:15px;font-weight:400}#fechas #periodos .tot{display:block;margin-top:4px}@media(max-width:620px){#fechas #periodos b{text-align:right}}</style>');
document.querySelector('.reserva .nota').textContent = 'Precios por noche en dólares, al 26 de diciembre de 2026. La disponibilidad se confirma por WhatsApp.';

const lista = PERIODOS.map(([n, a, b]) => [n, num(a), num(b)]).filter(([, a, b]) => seguidas(a, b));
$('periodos').innerHTML = lista.map(([n, a, b], i) => `<li><button data-p="${i}"><span>${n}</span><b>${usd(tramo(a).noche)} <small>por noche</small><small class="tot">${b - a} noches: ${usd(alquiler(a, b))}</small></b></button></li>`).join('');
$('meses').innerHTML = MESES.map(([y, m, n]) => {
  const uno = Date.UTC(y, m, 1) / DIA, dias = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), corre = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
  return `<div class="mes"><h3>${n}</h3><div>${['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map(d => `<i aria-hidden="true">${d}</i>`).join('')}` + Array.from({length: dias}, (_, i) => { const d = uno + i, t = tramo(d); return `<button class="dia" data-d="${d}"${i ? '' : ` style="grid-column:${corre + 1}"`}>${i + 1}${libre(d) ? `<small>${Math.round(t.noche)}</small>` : ''}</button>`; }).join('') + '</div></div>';
}).join('');
const dias = [...document.querySelectorAll('.dia')];

const pinta = (mira = null) => { // mira: día bajo el cursor mientras se elige la salida
  const fin = sale ?? (mira > entra && seguidas(entra, mira) ? mira : null), eligiendo = entra !== null && sale === null;
  for (const b of dias) {
    const d = +b.dataset.d, puedeSalir = eligiendo && d > entra && d <= FIN && seguidas(entra, d), ok = libre(d) || puedeSalir;
    b.disabled = !ok; const p = d === entra || (fin !== null && d === fin);
    b.classList.toggle('punta', p); b.classList.toggle('final', d === FIN); b.classList.toggle('sale', d === fin); b.classList.toggle('medio', fin !== null && d > entra && d < fin);
    b.setAttribute('aria-pressed', p); b.setAttribute('aria-label', fecha(d, 'long') + (d === entra ? ', entrada' : d === fin ? ', salida' : libre(d) ? `, ${usd(tramo(d).noche)} por noche` : ok ? ', solo salida' : ', no disponible'));
  }
  if (mira !== null) return;
  document.querySelectorAll('#periodos button').forEach((b, i) => b.setAttribute('aria-pressed', lista[i][1] === entra && lista[i][2] === sale));
  const listo = entra !== null && sale !== null, n = listo ? sale - entra : 0, r = listo ? alquiler(entra, sale) : 0, c = Math.round(r * COMISION), g = Math.round(r * GARANTIA), v = x => listo ? usd(x) : '–';
  $('c-entra').textContent = entra === null ? '–' : fecha(entra); $('c-sale').textContent = listo ? fecha(sale) : '–';
  $('c-noches').textContent = listo ? `Alquiler, ${n} ${n == 1 ? 'noche' : 'noches'}` : 'Alquiler'; $('c-alquiler').textContent = v(r); $('c-comision').textContent = v(c); $('c-garantia').textContent = v(g); $('c-total').textContent = v(r + c + g);
  $('guia').textContent = listo ? 'Para cambiar las fechas, tocá otro día de entrada.' : entra === null ? 'Tocá el día que entrás.' : 'Ahora tocá el día que te vas.';
  const wa = $('c-wa'); wa.setAttribute('aria-disabled', !listo); wa.tabIndex = listo ? 0 : -1;
  wa.href = 'https://wa.me/59896402033?text=' + encodeURIComponent(listo ? `Hola, me interesa Manglar Brava 1202 del ${fecha(entra, 'long')} al ${fecha(sale, 'long')} (${n} ${n == 1 ? 'noche' : 'noches'}). Alquiler ${usd(r)}, comisión ${usd(c)}, garantía ${usd(g)}. Total ${usd(r + c + g)}. ¿Está disponible?` : 'Hola, quiero consultar fechas para Manglar Brava 1202.');
};
$('meses').onclick = e => {
  const b = e.target.closest('.dia'); if (!b || b.disabled) return; const d = +b.dataset.d;
  if (entra !== null && sale === null && d > entra && seguidas(entra, d)) sale = d; else if (libre(d)) { entra = d; sale = null; }
  pinta();
};
$('meses').onpointerover = e => { const b = e.target.closest('.dia'); if (b && e.pointerType == 'mouse' && entra !== null && sale === null) pinta(+b.dataset.d); };
$('periodos').onclick = e => { const b = e.target.closest('button'); if (!b) return; [, entra, sale] = lista[b.dataset.p]; pinta(); };
if (lista.length) [, entra, sale] = lista[0];
pinta();
}
