// Habla con GitHub, que es donde vive la ropa: lee y guarda el catálogo, sube las fotos y mira cómo va cada prenda.
export const PAGINA = '/demos/empilchados/', DUENO = 'Ianchop', REPO = 'empilchados-ropa';           // la página de la tienda, y el lugar donde se guarda la ropa
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);                                   // en la Mac se prueba con pruebas/github_falso.py
export const API = LOCAL ? '/api' : 'https://api.github.com', CASA = `/repos/${DUENO}/${REPO}`, RAIZ = new URL('.', import.meta.url).pathname;
const FIRMA = { name: 'Empilchados', email: 'local@empilchados.invalid' };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- lo que se recuerda en este celular ----------
const G = {
  leer(k) { try { return JSON.parse(localStorage.getItem('empilchados-' + k)); } catch { return null; } },
  poner(k, v) { try { if (v === null) localStorage.removeItem('empilchados-' + k); else localStorage.setItem('empilchados-' + k, JSON.stringify(v)); } catch {} },
};
let mio = G.leer('pase'), llave = mio && mio.t;                                                         // { t: llave, hasta: día en que vence, k: final del enlace con el que entró }
export const entro = () => !!llave, pase = () => mio, vence = () => (mio && mio.hasta) || '';
export function recordar(p) { mio = p; llave = p && p.t; G.poner('pase', p); }
export const salir = () => { recordar(null); G.poner('catalogo', null); G.poner('cola', null); };

// ---------- pedidos ----------
/** tipo: 'red' (sin internet o GitHub caído), 'llave' (venció o la cambiaron), 'espera' (demasiados pedidos), 'permiso' u 'otra' */
export class Falla extends Error { constructor(tipo, codigo = 0, detalle = '') { super(detalle || tipo); this.tipo = tipo; this.codigo = codigo; } }
const deRespuesta = (c, m = '') => new Falla(c === 401 ? 'llave' : c === 429 || (c === 403 && /rate limit/i.test(m)) ? 'espera' : c === 403 ? 'permiso' : c >= 500 ? 'red' : 'otra', c, m);
const cabezas = (con, crudo) => ({ Accept: crudo ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(con ? { Authorization: 'Bearer ' + con } : {}) });
export async function pedir(met, ruta, cuerpo, { crudo = false, con = llave, casa = CASA } = {}) {
  let r; try { r = await fetch(API + casa + ruta, { method: met, cache: 'no-store', headers: { ...cabezas(con, crudo), ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined, signal: AbortSignal.timeout(45000) }); } catch { throw new Falla('red'); }
  if (r.ok) { try { return r.status === 204 ? null : await (crudo ? r.blob() : r.json()); } catch { throw new Falla('red'); } }
  throw deRespuesta(r.status, (await r.json().catch(() => ({}))).message);
}
/** sube un archivo y devuelve su huella */
export async function subir(blob, avance = () => {}) {
  const b64 = await new Promise((si, no) => { const f = new FileReader(); f.onload = () => si(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = no; f.readAsDataURL(blob); }), cuerpo = JSON.stringify({ encoding: 'base64', content: b64 });
  for (let vez = 0; ; vez++) {
    try {
      return await new Promise((si, no) => {
        const x = new XMLHttpRequest(); x.open('POST', API + CASA + '/git/blobs'); for (const [k, v] of Object.entries(cabezas(llave))) x.setRequestHeader(k, v); x.setRequestHeader('Content-Type', 'application/json'); x.timeout = 600000;
        x.upload.onprogress = (e) => { if (e.lengthComputable) avance(e.loaded / e.total); }; x.onerror = x.ontimeout = x.onabort = () => no(new Falla('red'));
        x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch {} if (x.status === 201 && j.sha) si(j.sha); else no(deRespuesta(x.status, j.message)); }; x.send(cuerpo);
      });
    } catch (e) { if (!['red', 'espera'].includes(e.tipo) || vez >= 3) throw e; avance(0); await espera(2500 * (vez + 1)); }
  }
}
const bajados = new Map();
/** la dirección de un archivo guardado, por su huella (sirve aunque la prenda todavía no esté publicada) */
export function traer(huella, tipo = 'image/webp') {
  if (!bajados.has(huella)) bajados.set(huella, pedir('GET', '/git/blobs/' + huella, null, { crudo: true }).then((b) => URL.createObjectURL(new Blob([b], { type: tipo }))).catch((e) => { bajados.delete(huella); throw e; }));
  return bajados.get(huella);
}
const json = async (ruta, ref) => JSON.parse(await (await pedir('GET', `/contents/${ruta}?ref=${ref}`, null, { crudo: true })).text());

// ---------- la clave ----------
// El enlace lleva la llave cifrada: sin la clave no sirve para nada, y la clave nunca sale del celular.
const a64 = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), de64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const emparejar = (c) => c.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/[\s,.-]+/g, '-');           // mayúsculas, acentos y espacios dan igual
async function deClave(clave, sal) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(emparejar(clave)), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: 600000 }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
export async function cifrar(texto, clave) { const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await deClave(clave, sal), new TextEncoder().encode(texto)); return a64(new Uint8Array([1, ...sal, ...iv, ...new Uint8Array(c)])); }
export async function descifrar(k, clave) { const u = de64(k); if (u[0] !== 1 || u.length < 46) throw new Error('enlace cortado'); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(17, 29) }, await deClave(clave, u.slice(1, 17)), u.slice(29))); }

// ---------- el catálogo ----------
// Cada cambio es una operación chica. Se ve al instante, queda anotada en el celular y se guarda en GitHub; si otro guardó en el medio, se vuelve a aplicar sobre lo último.
//   { q: 'estado', k: clave, d: { campo: valor (null = como estaba) } }     { q: 'poner', k: clave, p: prenda }     { q: 'sacar', k: clave, id }     { q: 'tocar' }
export function aplicar(cat, ops) {
  const c = structuredClone(cat || {}); c.version ||= 0; c.nuevas ||= []; c.estado ||= {};
  for (const o of ops) {
    if (o.q === 'estado') { const e = { ...c.estado[o.k] }; for (const [k, v] of Object.entries(o.d)) { if (v === null) delete e[k]; else e[k] = v; } if (Object.keys(e).length) c.estado[o.k] = e; else delete c.estado[o.k]; }
    if (o.q === 'poner') { const i = c.nuevas.findIndex((x) => x.id === o.p.id), p = { ...o.p, en: c.version + 1 }, e = { ...c.estado[o.k] }; if (i < 0) c.nuevas.unshift(p); else c.nuevas[i] = p; for (const k of ['nombre', 'precio', 'talles', 'detalle', 'oculta']) delete e[k]; if (Object.keys(e).length) c.estado[o.k] = e; else delete c.estado[o.k]; }
    if (o.q === 'sacar') { c.nuevas = c.nuevas.filter((x) => x.id !== o.id); delete c.estado[o.k]; }
  }
  return c;
}
export const N = { servidor: G.leer('catalogo'), pagina: 0, desde: 0, marcha: 'quieto' };                  // marcha: quieto, guardando, sinred, espera, llave, permiso, otra
let ops = G.leer('cola') || [], enviando = null, reloj = 0, cortes = 0, avisa = () => {};
export const alCambiar = (f) => { avisa = f; };
export const vista = () => aplicar(N.servidor, ops), pendientes = () => ops.length;
const marcha = (m) => { if (N.marcha !== m) { N.marcha = m; avisa(); } };
const segun = (e) => ({ red: 'sinred', llave: 'llave', espera: 'espera', permiso: 'permiso' })[e.tipo] || 'otra';
const recibir = (c) => { N.servidor = c; G.poner('catalogo', c); };
async function leerCatalogo(ref = 'main') { const r = await pedir('GET', '/contents/catalogo.json?ref=' + ref); return { huella: r.sha, cat: JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(r.content.replace(/\s/g, '')), (c) => c.charCodeAt(0)))) }; }
const enTexto = (c) => JSON.stringify(c) + '\n', enB64 = (t) => { const u = new TextEncoder().encode(t); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const siguiente = (cat, l) => ({ ...aplicar(cat, l), version: (cat.version || 0) + 1, cuando: Math.floor(Date.now() / 1000) });

export async function refrescar() { if (enviando) return; try { recibir((await leerCatalogo()).cat); if (N.marcha !== 'guardando') marcha('quieto'); avisa(); } catch (e) { marcha(segun(e)); throw e; } }
export function guardar(op, ya) {
  const u = ops[ops.length - 1]; if (!enviando && op.q === 'estado' && u && u.q === 'estado' && u.k === op.k) Object.assign(u.d, op.d); else ops.push(op);
  G.poner('cola', ops); avisa(); clearTimeout(reloj); reloj = setTimeout(() => enviar().catch(() => {}), ya ? 0 : 1100);
}
export function enviar() { clearTimeout(reloj); if (!ops.length) return Promise.resolve(); return (enviando ||= _enviar().finally(() => { enviando = null; })); }
async function _enviar() {
  marcha('guardando');
  for (let vez = 0; ops.length;) {
    const n = ops.length;
    try {
      const { huella, cat } = await leerCatalogo(), nuevo = siguiente(cat, ops.slice(0, n));
      await pedir('PUT', '/contents/catalogo.json', { message: 'Cambios desde el celular', content: enB64(enTexto(nuevo)), sha: huella, branch: 'main', author: FIRMA, committer: FIRMA });
      ops.splice(0, n); G.poner('cola', ops); recibir(nuevo); N.desde = Date.now(); vez = cortes = 0;
    } catch (e) {
      if (e.codigo === 409 && vez++ < 6) { await espera(300 + 500 * vez * Math.random()); continue; }           // otro celular guardó justo antes: se vuelve a leer y se aplica encima
      marcha(segun(e)); if (e.tipo !== 'llave') { clearTimeout(reloj); reloj = setTimeout(() => enviar().catch(() => {}), e.tipo === 'espera' ? 60000 : Math.min(30000, 2000 * 2 ** cortes++)); } throw e;
    }
  }
  marcha('quieto'); avisa();
}
addEventListener('online', () => enviar().catch(() => {}));
/** pone (o saca) una prenda: los archivos y el catálogo cambian juntos, en un solo movimiento */
export async function mover(op, archivos = [], mensaje = 'Prenda nueva') {
  await enviar(); marcha('guardando');
  try {
    for (let vez = 0; ; vez++) {
      const cab = (await pedir('GET', '/git/ref/heads/main')).object.sha, [com, { cat }] = await Promise.all([pedir('GET', '/git/commits/' + cab), leerCatalogo(cab)]), nuevo = siguiente(cat, [op]);
      const arbol = await pedir('POST', '/git/trees', { base_tree: com.tree.sha, tree: [...archivos.map(([path, sha]) => ({ path, mode: '100644', type: 'blob', sha })), { path: 'catalogo.json', mode: '100644', type: 'blob', content: enTexto(nuevo) }] });
      const c = await pedir('POST', '/git/commits', { message: mensaje, tree: arbol.sha, parents: [cab], author: FIRMA, committer: FIRMA });
      try { await pedir('PATCH', '/git/refs/heads/main', { sha: c.sha }); recibir(nuevo); N.desde = Date.now(); break; } catch (e) { if (e.codigo !== 422 || vez >= 5) throw e; await espera(400 * (vez + 1)); }
    }
    marcha('quieto'); avisa();
  } catch (e) { marcha(e.tipo === 'otra' || !e.tipo ? 'quieto' : segun(e)); throw e; }
}
/** los archivos de una prenda en la rama principal, para borrarla del todo */
export async function archivosDe(id) { const a = await pedir('GET', '/git/trees/main?recursive=1'); return a.tree.filter((x) => x.type === 'blob' && x.path.startsWith('ropa/') && new RegExp(`/${id}(-[\\w-]+)?\\.\\w+$`).test(x.path)).map((x) => [x.path, null]); }
/** qué versión del catálogo está mostrando la página */
export async function mirarPagina() { try { const r = await fetch(RAIZ + 'catalogo.json', { cache: 'no-cache' }); if (r.ok) { const v = (await r.json()).version || 0; if (v !== N.pagina) { N.pagina = v; avisa(); } } } catch {} return N.pagina; }
export const alDia = () => !ops.length && !!N.servidor && N.pagina >= (N.servidor.version || 0);

// ---------- las prendas que se están armando: cada una tiene su rama ----------
export const ramas = async () => (await pedir('GET', '/git/matching-refs/heads/carga/')).map((r) => ({ id: r.ref.replace('refs/heads/carga/', ''), sha: r.object.sha })).filter((r) => /^n[a-z0-9]{5,12}$/.test(r.id));
export async function leerCarga(id, sha) { const [pedido, res] = await Promise.all([json(`cargas/${id}/pedido.json`, sha), json(`cargas/${id}/resultado.json`, sha).catch((e) => { if (e.codigo === 404) return null; throw e; })]); return { id, sha, pedido, res: res && res.vuelta === pedido.vuelta ? res : null }; }
export async function mandarCarga(id, pedido, fotos) {
  const cab = (await pedir('GET', '/git/ref/heads/main')).object.sha, com = await pedir('GET', '/git/commits/' + cab), arbol = await pedir('POST', '/git/trees', { base_tree: com.tree.sha, tree: [{ path: `cargas/${id}/pedido.json`, mode: '100644', type: 'blob', content: JSON.stringify(pedido) }, ...fotos.map(([n, sha]) => ({ path: `cargas/${id}/${n}`, mode: '100644', type: 'blob', sha }))] });
  const c = await pedir('POST', '/git/commits', { message: 'Fotos de una prenda', tree: arbol.sha, parents: [cab], author: FIRMA, committer: FIRMA }); await ponerRama(id, c.sha, pedido.vuelta > 1); return c.sha;
}
export async function ponerRama(id, sha, esta) {                                                                  // esta: ya se sabe que la rama existe, así que se prueba primero cambiarla
  const nueva = () => pedir('POST', '/git/refs', { ref: 'refs/heads/carga/' + id, sha }), cambia = () => pedir('PATCH', '/git/refs/heads/carga/' + id, { sha, force: true });
  try { await (esta ? cambia() : nueva()); } catch (e) { if (e.codigo !== 422 && e.codigo !== 404) throw e; await (esta ? nueva() : cambia()); }
}
/** las fotos que ya están guardadas en la rama de una prenda: nombre -> huella */
export async function fotosDe(id, sha) { const a = await pedir('GET', `/git/trees/${sha}?recursive=1`), d = `cargas/${id}/`; return new Map(a.tree.filter((x) => x.type === 'blob' && x.path.startsWith(d) && /^[\w-]+\.jpg$/.test(x.path.slice(d.length))).map((x) => [x.path.slice(d.length), x.sha])); }
export const borrarRama = (id) => pedir('DELETE', '/git/refs/heads/carga/' + id).catch((e) => { if (![404, 422].includes(e.codigo)) throw e; });
/** en qué paso va la nube con esa prenda */
export async function corrida(id, sha) {
  const l = (await pedir('GET', `/actions/runs?branch=carga/${id}&per_page=5`)).workflow_runs, r = l.find((x) => x.head_sha === sha); if (!r) return { estado: 'cola', paso: '' };
  if (r.status === 'completed') return { estado: 'fin', bien: r.conclusion === 'success', paso: '' }; if (r.status !== 'in_progress') return { estado: 'cola', paso: '', inicio: Date.parse(r.created_at) };
  const j = (await pedir('GET', `/actions/runs/${r.id}/jobs`)).jobs[0], p = ((j && j.steps) || []).find((s) => s.status === 'in_progress'); return { estado: 'anda', paso: p ? p.name : '', inicio: Date.parse(r.created_at) };
}

// ---------- los borradores, con sus fotos, quedan en el celular ----------
const memoria = new Map(); let base = null;
const abrirBase = () => (base ||= new Promise((si, no) => { const q = indexedDB.open('empilchados', 1); q.onupgradeneeded = () => q.result.createObjectStore('borradores'); q.onsuccess = () => si(q.result); q.onerror = () => no(q.error); }));
const conBase = async (modo, f) => { const b = await abrirBase(); return new Promise((si, no) => { const t = b.transaction('borradores', modo), q = f(t.objectStore('borradores')); t.oncomplete = () => si(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
export const cajon = {
  async todos() { try { return await conBase('readonly', (s) => s.getAll()); } catch { return [...memoria.values()]; } },
  async guardar(d) { memoria.set(d.id, d); try { await conBase('readwrite', (s) => s.put(d, d.id)); } catch {} },
  async borrar(id) { memoria.delete(id); try { await conBase('readwrite', (s) => s.delete(id)); } catch {} },
};
