// Lo que comparten todas las pantallas: moverse de una a otra, la hoja de abajo, los carteles y los textos.
import { N, pendientes, alDia, traer, sesion } from './nube.js?v=099511a9';
import { esc } from './formas.js?v=099511a9';
export { esc };
export const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], espera = (ms) => new Promise((r) => setTimeout(r, ms));
export const app = $('#app'), hoja = $('#hoja');
export const pesos = (n) => '$' + Math.round(n).toLocaleString('es-AR'), miles = (n) => (n ? Math.round(n).toLocaleString('es-AR') : ''), minus = (t) => t.charAt(0).toLowerCase() + t.slice(1), mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const yla = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]);
export const PANTALLAS = {}, HACER = {};                                                                  // cada archivo suma las suyas

// ---------- de una pantalla a otra: el botón "atrás" del celular vuelve a la anterior ----------
export let P = { p: 'casa' }; let gancho = {}, alturaCasa = 0;
export function mostrar(x) {
  gancho.alIrse?.(); gancho = {}; if (hoja.open) hoja.close(); if (P.p === 'casa' && x.p !== 'casa') alturaCasa = scrollY; P = x;
  gancho = (PANTALLAS[x.p] || PANTALLAS.casa)(x) || {}; scrollTo(0, x.p === 'casa' ? alturaCasa : 0); $('h1', app)?.focus({ preventScroll: true });
}
export function ir(p, mas = {}, reemplaza = false) { $('.cartel').hidden = true; const x = { p, ...mas, n: (history.state?.n || 0) + (reemplaza ? 0 : 1) }; history[reemplaza ? 'replaceState' : 'pushState'](x, ''); mostrar(x); }
let yendo = 0;                                                                                              // ya está volviendo: dos pedidos seguidos (o dos toques) irían demasiado atrás y se saldría de la página
const atras = (n) => { if (yendo) return; yendo = setTimeout(() => { yendo = 0; }, 1000); history.go(-n); };
export function volver() { if (history.state?.n) atras(1); else ir('casa', {}, true); }
export function aCasa(texto) { const n = history.state?.n || 0; alturaCasa = 0; if (n) atras(n); else mostrar({ p: 'casa' }); if (texto) cartel(texto); }
export const repintar = () => gancho.alCambiar?.();
export const marcha = { lista: false };                                                                     // hasta que no está cargada la ropa no hay pantallas adonde volver
history.scrollRestoration = 'manual';
addEventListener('popstate', (e) => { clearTimeout(yendo); yendo = 0; if (!marcha.lista) return; const x = e.state || { p: 'casa' }; if (x.p !== 'casa' || P.p !== 'casa') mostrar(x); });
export const tope = (t = (history.state?.n || 0) > 1 ? 'Volver' : 'Tu ropa', hace = 'volver') => `<header class="tope"><button type="button" data-hace="${hace}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2.5L5 8l5.5 5.5"/></svg>${t}</button></header>`;
HACER.volver = volver;

document.addEventListener('click', (e) => { const b = e.target.closest('[data-hace]'); if (b && !b.disabled && HACER[b.dataset.hace]) HACER[b.dataset.hace](b.dataset, b, e); });

// ---------- la hoja que sube desde abajo ----------
export function abrirHoja(html) { hoja.innerHTML = html; const t = $('#h-titulo', hoja); if (t) { t.tabIndex = -1; t.autofocus = true; } if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0; return hoja; }
export const cerrarHoja = () => { if (hoja.open) hoja.close(); };
HACER['cerrar-hoja'] = cerrarHoja;
hoja.addEventListener('click', (e) => { if (e.target !== hoja) return; const r = hoja.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) hoja.close(); });
export const preguntar = (titulo, texto, si, no = 'Mejor no') => new Promise((r) => {
  let va = false; abrirHoja(`<h2 id="h-titulo">${titulo}</h2><p>${texto}</p><button type="button" class="boton" data-si>${si}</button><button type="button" class="enlace" data-hace="cerrar-hoja">${no}</button>`);
  $('[data-si]', hoja).onclick = () => { va = true; hoja.close(); }; hoja.addEventListener('close', () => r(va), { once: true });
});

// ---------- carteles y problemas ----------
let relojCartel = 0, deshace = null;
export function cartel(texto, deshacer = null) { const c = $('.cartel'); $('p', c).textContent = texto; deshace = deshacer; $('button', c).hidden = !deshacer; c.hidden = false; clearTimeout(relojCartel); relojCartel = setTimeout(() => { c.hidden = true; }, deshacer ? 9000 : 6000); }
$('.cartel').addEventListener('click', (e) => { if (!e.target.closest('button')) e.currentTarget.hidden = true; });                         // si tapa algo, se toca y se va
HACER.deshacer = () => { $('.cartel').hidden = true; deshace?.(); deshace = null; };
export const problema = (e) => ({ red: 'La conexión se cortó. Fijate si hay internet y probá de nuevo.', llave: `Se venció la conexión con GitHub. ${sesion()?.admin ? 'Renovala en Cuentas.' : 'Avisale a quien te hizo la página.'}`, sesion: 'Hay que iniciar sesión de nuevo.', sinllave: 'Falta terminar de conectar la página. Avisale a quien te la hizo.', espera: 'Hubo muchos cambios juntos. Probá de nuevo en unos minutos.', permiso: 'Esta llave no tiene permiso para guardar. Avisale a quien te hizo la página.' })[e.tipo] || (e.tipo ? 'No se pudo guardar. Probá de nuevo.' : e.message || 'Algo salió mal. Probá de nuevo.');
/** hace algo con un botón: lo traba, cambia el texto mientras tanto y avisa si falla */
export async function conBoton(b, mientras, f) { const t = b.innerHTML; b.disabled = true; b.textContent = mientras; try { return await f(); } catch (e) { if (!e.tipo) console.error(e); cartel(problema(e)); return undefined; } finally { if (b.isConnected) { b.disabled = false; b.innerHTML = t; } } }

/** cómo viene lo guardado, en una línea */
export function estado() {
  const h = pendientes(), c = N.servidor && N.servidor.cuando ? N.servidor.cuando * 1000 : 0, desde = N.desde || c;
  if (N.marcha === 'llave') return sesion()?.admin ? { t: 'Se venció la conexión con GitHub.', ojo: true, boton: 'Renovarla', hace: 'cuentas' } : { t: problema({ tipo: 'llave' }), ojo: true };
  if (N.marcha === 'sinred') return { t: h ? 'Sin internet. Lo guardo apenas vuelva.' : 'Sin internet. Esto es lo último que vi.', ojo: true };
  if (N.marcha === 'espera') return { t: 'Hubo muchos cambios juntos. Sigo en unos minutos.', ojo: true };
  if (N.marcha === 'permiso') return { t: 'Esta llave no tiene permiso para guardar. Avisale a quien te hizo la página.', ojo: true };
  if (N.marcha === 'otra') return { t: h ? 'No se pudo guardar. Sigo probando.' : 'No pude ver los últimos cambios. Sigo probando.', ojo: true };
  if (h || N.marcha === 'guardando') return { t: 'Guardando' };
  if (!N.servidor) return { t: 'Buscando tu ropa' };
  if (!alDia() && N.pagina) return Date.now() - desde > 300000 ? { t: 'Está tardando más de lo normal en verse en la página.', ojo: true, boton: 'Probar de nuevo' } : { t: 'Guardado. En un minuto se ve en la página.' };
  return { t: N.desde && N.pagina ? 'Guardado. Ya se ve en la página.' : '' };
}
let avisado = '';
export function pintarEstado(quieto = '') { const l = $('.estado', app); if (!l) return; const e = estado(), t = esc(e.t || quieto) + (e.boton ? ` <button type="button" class="enlace" data-hace="${e.hace || 'empujar'}">${e.boton}</button>` : ''); if (l.innerHTML !== t) l.innerHTML = t; l.classList.toggle('ojo', !!e.ojo);
  if (!pendientes()) avisado = ''; else if (e.ojo && avisado !== e.t && $('.cartel').hidden && l.getBoundingClientRect().bottom < 60) { avisado = e.t; cartel(e.t); }      // está más abajo y esa línea no se ve: se le avisa ahí, una sola vez
}

/** pone las imágenes que se piden por su huella (todavía no están en la página) */
export function ponerFotos(e = app) { for (const i of $$('img[data-huella]', e)) { const h = i.dataset.huella; delete i.dataset.huella; traer(h).then((u) => { i.src = u; }).catch(() => {}); } }
// una foto recién publicada puede tardar un minuto en estar: se vuelve a pedir
document.addEventListener('error', (e) => { const i = e.target; if (i.tagName !== 'IMG' || !i.src || /^(blob|data):/.test(i.src)) return; const n = +(i.dataset.vez || 0) + 1; if (n > 15) return; i.dataset.vez = n; const s = i.src.replace(/[?&]r=\d+$/, ''); setTimeout(() => { if (i.isConnected) i.src = s + (s.includes('?') ? '&' : '?') + 'r=' + n; }, 7000); }, true);

// ---------- lo que se escribe de una prenda: nombre, precio, talles y una línea ----------
export const aPrecio = (t) => { const n = +String(t).replace(/,\d{0,2}$/, '').replace(/\D/g, ''); return n > 0 ? Math.min(n, 99999999) : null; };
document.addEventListener('focusout', (e) => { const i = e.target; if (i.dataset?.precio !== undefined) i.value = miles(aPrecio(i.value)); });
export const campoPrecio = (v) => `<label class="campo"><span>Precio</span><div class="plata"><b>$</b><input type="text" inputmode="numeric" data-precio data-campo="precio" value="${miles(v)}" autocomplete="off"></div><p class="chica">Si lo dejás vacío, la página dice "Precio por WhatsApp".</p></label>`;
/** un aviso pegado al campo que falta; se va cuando empieza a escribir */
export function falta(i, texto) { const l = i.closest('.campo'); if (!$('.malo', l)) l.insertAdjacentHTML('beforeend', `<p class="malo" role="alert">${texto}</p>`); i.addEventListener('input', () => $('.malo', l)?.remove(), { once: true }); i.focus({ preventScroll: true }); l.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
export const campoTexto = (campo, titulo, v, largo, ej = '') => `<label class="campo"><span>${titulo}</span><input type="text" data-campo="${campo}" value="${esc(v || '')}" maxlength="${largo}" autocomplete="off" enterkeyhint="done"${ej ? ` placeholder="${esc(ej)}"` : ''}></label>`;
