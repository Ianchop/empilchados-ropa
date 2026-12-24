// La ropa del local: la fija de la página, más lo que se cambia desde acá. Usa la misma cuenta que la página (catalogo.js), así las dos ven lo mismo.
import { PAGINA, RAIZ, vista, guardar } from './nube.js?v=099511a9';
import { pesos, yla } from './comun.js?v=099511a9';
const guion = (src) => new Promise((si, no) => { const s = document.createElement('script'); s.src = src; s.onload = si; s.onerror = () => no(Object.assign(new Error('red'), { tipo: 'red' })); document.head.append(s); });
let J = null, base = null, de = '', R = { lista: [], mapa: new Map() };
export async function abrirPagina() {
  if (base) return; try { J = await import(PAGINA + 'catalogo.js'); } catch { throw Object.assign(new Error('red'), { tipo: 'red' }); }
  if (!window.MALLAS) { await guion(PAGINA + 'prendas.js'); await Promise.all([guion(PAGINA + 'nuevas.js'), guion(PAGINA + '3d/mallas.js')]); }
  base = { perchero: PERCHERO, tienda: TIENDA, zapas: ZAPAS, look: LOOK, mallas: window.MALLAS };              // eslint-disable-line no-undef
}
/** todo lo que hay, también lo eliminado: { lista, mapa: clave -> prenda } */
export function ropa() {
  const c = vista(), h = JSON.stringify(c); if (h === de) return R; de = h; const x = J.juntar(base, c, RAIZ, true), l = [];
  for (const [tipo, q] of [['perchero', x.perchero], ['tienda', x.tienda], ['zapas', x.zapas], ['look', x.sueltos]]) for (const p of q) l.push({ ...p, tipo });
  return (R = { lista: l, mapa: new Map(l.map((p) => [p.clave, p])) });
}
export const deClave = (k) => ropa().mapa.get(k);
export const claveDe = (q) => ({ zapas: 'z', tienda: 't' })[q.clase || ''] ? ({ zapas: 'z', tienda: 't' })[q.clase] + q.id : q.id;
export const esZapa = (c) => c.tipo === 'zapas' || c.fila === 'zapas';

// ---------- las fotos ----------
export const FRESCAS = new Map();                                                                          // las de una prenda recién publicada desde este celular, hasta que estén en la página
const cual = (u, propia) => FRESCAS.get(u) || (propia ? '' : PAGINA) + u;
export function fotosDe(c, k = 0) {
  if (c.tipo === 'look') return [`${PAGINA}img/looks/${c.tex}.webp`];
  if (c.tipo === 'perchero') return ['', '-atras'].map((a) => cual(J.dir(c, `img/prendas/${c.colores[k].tex}${a}.webp`), c.propia));
  return c.foto.map((_, i) => cual(J.fotoDe(c, i), c.propia));
}
export const conFoto = (c) => c.tipo === 'tienda' || c.tipo === 'zapas';                                    // son fotos con fondo, no recortes
export const enlace = (c) => (c.tipo === 'look' ? `${PAGINA}#look` : `${PAGINA}?prenda=${encodeURIComponent(c.clave)}`);

// ---------- lo que se cuenta de cada una ----------
export const precioT = (c) => (c.tipo === 'look' ? 'Sólo está en Armá tu look' : c.precio ? pesos(c.precio) : 'Precio por WhatsApp');
export const tallesT = (c) => { const h = J.hay(c); return !h.length ? '' : (h.length === 1 ? 'Talle ' : 'Talles ') + J.rango(h); };
export function notaT(c) {
  if (c.oculta) return 'No está en la página'; if (c.sin) return 'Sin stock'; const l = [];
  if (c.agotados.length) l.push(`${c.agotados.length === 1 ? 'Se terminó el' : 'Se terminaron los'} ${c.agotados.length > 3 ? J.rango(c.agotados) : yla(c.agotados)}`);
  const k = (c.colores || []).filter((x) => c.sinColores.includes(x.tex)); if (k.length) l.push(`${l.length ? 's' : 'S'}in stock en ${yla(k.map((x) => x.nombre.toLowerCase()))}`); return l.join(', ');
}

// ---------- los cambios ----------
const anotar = (c, d, ya) => guardar({ q: 'estado', k: c.clave, d }, ya), agotados = (t, k) => (t.length || k.length ? { talles: t, colores: k } : null);
export function ponerStock(c, hay) {
  if (!hay) return anotar(c, { stock: false }); const t = c.talles.length && c.agotados.length === c.talles.length ? [] : c.agotados, k = c.colores && c.sinColores.length === c.colores.length ? [] : c.sinColores; anotar(c, { stock: null, agotados: agotados(t, k) });
}
const otro = (l, x) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
export const talleAgotado = (c, t) => anotar(c, { agotados: agotados(otro(c.agotados, t), c.sinColores) });
export const colorAgotado = (c, x) => anotar(c, { agotados: agotados(c.agotados, otro(c.sinColores, x)) });
export const cambiarTalles = (c, l) => anotar(c, { talles: l, agotados: agotados(c.agotados.filter((t) => l.includes(t)), c.sinColores) });
export const cambiarDato = (c, campo, v) => anotar(c, { [campo]: v });
export const eliminar = (c) => anotar(c, { oculta: true }, true), reponer = (c) => anotar(c, { oculta: null }, true);
