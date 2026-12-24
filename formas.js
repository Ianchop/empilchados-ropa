// Los dibujos de cada prenda, los consejos para la foto y los puntos que se pueden corregir.
import { DIBUJOS } from './dibujos.js?v=4beda544';
import { TIPOS } from './tipos.js?v=4beda544';
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const forma = (d) => TIPOS[d.tipo].forma;
export const TALLES = { arriba: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Único'], pantalon: ['34', '36', '38', '40', '42', '44', '46', '48', '50', '52'], zapatilla: ['34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'] };
export const ordenar = (l, f) => { const o = TALLES[f] || []; return [...l].sort((a, b) => (o.indexOf(a) + 1 || 99) - (o.indexOf(b) + 1 || 99) || a.localeCompare(b, 'es', { numeric: true })); };

const clave = (d) => (forma(d) === 'arriba' ? `arriba-${d.mangas}-${d.cuello}` : d.tipo);
export function dibujo(d, { atras = false, punto = null, hilo = null } = {}) {
  const b = DIBUJOS[clave(d)], l = [];
  if (atras && forma(d) === 'arriba') l.push(b.lineas[0], b.lineas[1], b.lineas[2], ...(d.mangas === 'sin' ? [] : [b.lineas[3], b.lineas[4]]));
  else { l.push(...b.lineas); if (d.tipo === 'campera' && b.entero) l.push(b.entero); else if (b.medio) l.push(b.medio); if (b.bolsillo) l.push(b.bolsillo); }
  const c = (p, r, k) => `<circle cx="${p[0]}" cy="${p[1]}" r="${r}"${k ? ` class="${k}"` : ''}/>`;
  let x = `<path class="borde" d="${b.borde}"/>${l.map((p) => `<path d="${p}"/>`).join('')}${((!atras && b.botones) || []).map((p) => c(p, 1)).join('')}`;
  if (hilo !== null) x += `<path class="hilo" d="${b.borde}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - 100 * hilo}"/>`;
  if (punto) x += c(punto, .07 * Math.max(b.caja[2], b.caja[3]), 'marca-punto');
  return `<svg class="dibujo" viewBox="${b.caja.join(' ')}" aria-hidden="true">${x}</svg>`;
}
export const CONSEJOS = {
  arriba: ['Estirala en el piso o sobre la cama, sola y sin percha.', 'Abrí las mangas: entre cada manga y el cuerpo se tiene que ver el piso.', 'Sacá la foto desde arriba, derecha, con la prenda entera y un poco de piso alrededor.', 'Que el piso sea liso y de otro color, con luz pareja y sin flash.'],
  pantalon: ['Estiralo en el piso o sobre la cama, solo y con el cierre abrochado.', 'Separá un poco las piernas: entre las dos se tiene que ver el piso.', 'Sacá la foto desde arriba, derecha, con el pantalón entero y un poco de piso alrededor.', 'Que el piso sea liso y de otro color, con luz pareja y sin flash.'],
  zapatilla: ['De costado y entera, con el celular parado.', 'Con luz pareja y sin flash.', 'Que atrás no haya nada que distraiga.'],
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
