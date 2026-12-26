// Los dibujos de cada prenda, los consejos para la foto y los puntos que se pueden corregir.
import { DIBUJOS } from './dibujos.js?v=b4318b90';
import { TIPOS } from './tipos.js?v=b4318b90';
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const forma = (d) => TIPOS[d.tipo].forma;
export const TALLES = { arriba: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Único'], pantalon: ['34', '36', '38', '40', '42', '44', '46', '48', '50', '52'], zapatilla: ['34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'] };
export const ordenar = (l, f) => { const o = TALLES[f] || []; return [...l].sort((a, b) => (o.indexOf(a) + 1 || 99) - (o.indexOf(b) + 1 || 99) || a.localeCompare(b, 'es', { numeric: true })); };

const clave = (d) => (forma(d) === 'arriba' ? `arriba-${d.mangas}-${d.cuello}` : d.tipo);
const TALON = { caja: [6, 5, 40, 52], borde: 'M10.5 44.5C9.6 36 11.6 28 13.4 20C14.6 13.6 17.4 9.4 26 9.2C34.6 9.4 37.4 13.6 38.6 20C40.4 28 42.4 36 41.5 44.5C43.4 47 43 53 38.6 53H13.4C9 53 8.6 47 10.5 44.5Z', lineas: ['M10.5 44.5H41.5', 'M16.6 12.4C19.4 18.4 32.6 18.4 35.4 12.4', 'M18.6 44.5C17.8 35.5 19.2 28.5 21.6 23.6H30.4C32.8 28.5 34.2 35.5 33.4 44.5', 'M23.6 16.6V23.6', 'M28.4 16.6V23.6'] };      // la zapa vista de atrás
/** lado: de una zapatilla, qué foto se le va a sacar ('costado', 'otro' o 'atras') */
export function dibujo(d, { atras = false, lado = '', punto = null, hilo = null } = {}) {
  const b = lado === 'atras' ? TALON : DIBUJOS[clave(d)], l = [];
  if (atras && forma(d) === 'arriba') l.push(b.lineas[0], b.lineas[1], b.lineas[2], ...(d.mangas === 'sin' ? [] : [b.lineas[3], b.lineas[4]]));
  else { l.push(...b.lineas); if (d.tipo === 'campera' && b.entero) l.push(b.entero); else if (b.medio) l.push(b.medio); if (b.bolsillo) l.push(b.bolsillo); }
  const c = (p, r, k) => `<circle cx="${p[0]}" cy="${p[1]}" r="${r}"${k ? ` class="${k}"` : ''}/>`;
  let x = `<path class="borde" d="${b.borde}"/>${l.map((p) => `<path d="${p}"/>`).join('')}${((!atras && b.botones) || []).map((p) => c(p, 1)).join('')}`;
  if (hilo !== null) x += `<path class="hilo" d="${b.borde}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - 100 * hilo}"/>`;
  if (punto) x += c(punto, .07 * Math.max(b.caja[2], b.caja[3]), 'marca-punto');
  if (lado === 'otro') x = `<g transform="translate(${2 * b.caja[0] + b.caja[2]} 0) scale(-1 1)">${x}</g>`;
  return `<svg class="dibujo" viewBox="${b.caja.join(' ')}" aria-hidden="true">${x}</svg>`;
}
export const CONSEJOS = {
  arriba: ['Estirala en el piso o sobre la cama, sola y sin percha.', 'Abrí las mangas: entre cada manga y el cuerpo se tiene que ver el piso.', 'Sacá la foto desde arriba, derecha, con la prenda entera y un poco de piso alrededor.', 'Que el piso sea liso y de otro color, con luz pareja y sin flash.'],
  pantalon: ['Estiralo en el piso o sobre la cama, solo y con el cierre abrochado.', 'Separá un poco las piernas: entre las dos se tiene que ver el piso.', 'Sacá la foto desde arriba, derecha, con el pantalón entero y un poco de piso alrededor.', 'Que el piso sea liso y de otro color, con luz pareja y sin flash.'],
  zapatilla: ['De costado y entera, con el celular parado.', 'Con luz pareja y sin flash.', 'Que atrás no haya nada que distraiga.'],
  costado: ['Una sola zapa, apoyada en el piso o en una mesa. Sin la mano, sin la otra al lado y sin etiquetas colgando.', 'El celular parado, a la altura de la zapa y justo de costado.', 'Que entre entera, con un poco de aire alrededor.', 'Sobre algo liso, con luz pareja y sin flash.'],
  otro: ['Dala vuelta, apoyala igual y sacale la foto del otro costado.', 'Si no la sacás, ese lado sale igual al primero.'],
  atras: ['Ponete justo detrás del talón, con el celular a la altura de la zapa.', 'Si no la sacás, el talón lo completo con lo que se ve de costado.'],
};
const NOMBRE = {
  arriba: { N: (d) => (d.cuello === 'capucha' ? 'Donde la capucha toca el hombro' : d.cuello === 'redondo' ? 'Punta del cuello, sobre el hombro' : 'Punta de arriba del cuello'), J: (d) => (d.mangas === 'sin' ? 'Punta del hombro' : 'Donde el cuello toca el hombro'), CO: () => 'Puño, punta de afuera', CI: () => 'Puño, punta de adentro', A: () => 'Axila', H: () => 'Esquina de abajo' },
  pantalon: { N: () => 'Punta de la cintura', CO: () => 'Botamanga, punta de afuera', CI: () => 'Botamanga, punta de adentro', A: () => 'Entrepierna' },
};
/** los puntos que se muestran sobre la foto. d = prenda, f = resultado de esa foto */
export function puntosDe(d, f, lado) {
  const r = [], fo = forma(d), pant = fo === 'pantalon', n = pant ? ['N', 'CO', 'CI', 'A'] : d.mangas === 'sin' ? ['N', 'J', 'A', 'H'] : ['N', ...(d.cuello === 'solapa' || d.cuello === 'alto' ? ['J'] : []), 'CO', 'CI', 'A', 'H'];
  for (const L of ['L', 'R']) for (const k of n) { if (!f.puntos[L][k] || (pant && k === 'A' && L === 'R')) continue; r.push({ L, k, p: f.puntos[L][k], nombre: NOMBRE[fo][k](d) + (pant && k === 'A' ? '' : L === 'L' ? ', a la izquierda' : ', a la derecha'), ojo: (f.ojo || []).includes(L + k) }); }
  const e = f.escote || f.escote_visto; if (!pant && lado === 'frente' && e) r.push({ L: 'M', k: 'escote', p: e, nombre: 'Fondo del escote', ojo: false });
  return r;
}
export function guias(d, f, lado) {
  const { L, R } = f.puntos, s = (a, b) => (a && b ? `M${a[0]} ${a[1]}L${b[0]} ${b[1]}` : ''), e = f.escote || f.escote_visto;
  if (forma(d) === 'pantalon') return s(L.N, R.N) + s(L.CO, L.CI) + s(R.CO, R.CI) + s(L.CI, L.A) + s(R.CI, R.A || L.A);
  const cu = lado === 'frente' && e ? `M${L.N[0]} ${L.N[1]}Q${2 * e[0] - (L.N[0] + R.N[0]) / 2} ${2 * e[1] - (L.N[1] + R.N[1]) / 2} ${R.N[0]} ${R.N[1]}` : s(L.N, R.N);
  return cu + (d.mangas === 'sin' ? s(L.J, L.A) + s(R.J, R.A) : s(L.CO, L.CI) + s(R.CO, R.CI)) + s(L.H, R.H);
}
export const dondeVa = (d, q) => { const b = DIBUJOS[clave(d)]; return q.k === 'escote' ? [0, d.cuello === 'solapa' || d.cuello === 'alto' ? 3.4 : 8] : b.puntos[q.L]?.[q.k]; };
