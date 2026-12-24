// Subir una prenda: elegir qué es, sacarle las fotos, esperar a que se arme en 3D y ponerla en la página.
import { RAIZ, vista, pedir, subir, traer, mover, archivosDe, ramas, leerCarga, mandarCarga, ponerRama, borrarRama, fotosDe as guardadas, corrida, cajon, N } from './nube.js?v=4beda544';
import { $, $$, app, hoja, esc, PANTALLAS, HACER, P, ir, aCasa, repintar, tope, abrirHoja, cerrarHoja, preguntar, cartel, problema, conBoton, ponerFotos, campoPrecio, campoTexto, falta, aPrecio, mayus, minus, yla } from './comun.js?v=4beda544';
import { FRESCAS, claveDe, deClave } from './ropa.js?v=4beda544';
import { TIPOS, MANGAS, CUELLOS, TELAS } from './tipos.js?v=4beda544';
import { TALLES, CONSEJOS, dibujo, forma, ordenar } from './formas.js?v=4beda544';
import { preparar, encuadrar } from './fotos.js?v=4beda544';

export const B = new Map(), C = new Map();                                                                 // B: borradores de este celular · C: lo que hay en la nube de cada prenda { sha, pedido, res, corrida }
const SUBE = new Map(), PREPARA = new Set(), LADOS = ['frente', 'espalda'], QUE = { frente: 'adelante', espalda: 'atrás' };
export const publicada = (id) => vista().nuevas.find((q) => q.id === id), color = (d, k) => d.colores.find((c) => c.k === k), guardarB = (d) => cajon.guardar(d);
export async function abrirBorradores() { for (const d of await cajon.todos()) B.set(d.id, d); }
export async function tirar(id, nube) { B.delete(id); SUBE.delete(id); if (nube) C.delete(id); await cajon.borrar(id); }
const idNuevo = () => 'n' + Date.now().toString(36).slice(-6) + [...crypto.getRandomValues(new Uint8Array(3))].map((x) => (x % 36).toString(36)).join('');
const nuevo = (tipo) => { const T = TIPOS[tipo]; return { id: idNuevo(), tipo, mangas: T.mangas, cuello: T.cuello, tela: T.tela, atras: 'auto', largo: null, ancho: null, vuelta: 0, etapa: 'fotos', solo: T.forma === 'zapatilla', colores: [{ k: '1', nombre: '', frente: null, espalda: null }], fotos: [], cambios: [], datos: { nombre: '', precio: null, talles: [], detalle: '' }, creada: Date.now() }; };

// ---------- en qué anda cada una ----------
const PASOS = [['Arrancando', .05, 6], ['Trayendo las fotos', .08, 5], ['Preparando las herramientas', .12, 25], ['Recortando la prenda de la foto', .3, 60], ['Cosiéndola y colgándola en la percha', .6, 40], ['Sacándole fotos en 3D', .78, 40], ['Guardándola', .95, 8]];
function avancePaso(c) { const i = PASOS.findIndex((p) => p[0] === c.corrida.paso); if (i < 0) return .04; const [, a, s] = PASOS[i], b = (PASOS[i + 1] || [0, 1])[1]; return a + (b - a) * (1 - Math.exp(-(Date.now() - (c.pasoDesde || Date.now())) / 1000 / s)); }
export function situacion(id) {
  const d = B.get(id), c = C.get(id), s = SUBE.get(id), q = publicada(id);
  if (s) return s.falla ? { que: 'corte', t: 'No se pudo mandar', falla: s.falla } : { que: 'sube', t: s.t, p: s.p };
  if (d && (d.solo || d.etapa === 'fotos')) return { que: 'fotos', t: d.vuelta || q ? 'Falta terminar los cambios' : 'Falta terminarla' };
  if (!c) return { que: 'cola', t: 'Esperando turno', p: .02 };
  const res = c.res && (!d || c.res.vuelta >= d.vuelta) ? c.res : null;
  if (res) return d && d.cambios.length ? { que: 'cambio', t: 'Falta armarla de nuevo', res } : res.estado === 'listo' ? { que: 'lista', t: q ? 'Los cambios están listos' : 'Lista para poner en la página', res } : { que: 'mal', t: 'No salió', res };
  const r = c.corrida;
  if (r && r.estado === 'fin' && (!r.bien || Date.now() - c.finDesde > 45000)) return { que: 'mal', t: 'No salió', corte: true };
  if (r && r.estado === 'anda') return { que: 'anda', t: r.paso || 'Arrancando', p: avancePaso(c) };
  if (r && r.estado === 'fin') return { que: 'anda', t: 'Guardándola', p: .99 };
  const hace = Date.now() - ((r && r.inicio) || (d && d.desde) || Date.now()); return { que: 'cola', t: 'Esperando turno', p: .02, demora: hace > 150000, nada: hace > 600000 && !(r && r.inicio) };
}
const enMarcha = (id) => ['sube', 'cola', 'anda'].includes(situacion(id).que);
export function enCamino() {
  const l = new Map(); for (const d of B.values()) l.set(d.id, d.creada); for (const c of C.values()) if (!l.has(c.id) && publicada(c.id)?.de !== c.sha) l.set(c.id, (c.res ? c.res.cuando * 1000 : 0));
  return [...l].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
export const hayTrabajo = () => enCamino().some((id) => ['cola', 'anda'].includes(situacion(id).que));
const nombreDe = (id) => { const d = B.get(id), q = publicada(id), c = q && deClave(claveDe(q)); return (d && d.datos.nombre) || (c && c.nombre) || TIPOS[(d || C.get(id).pedido).tipo].nombre; };
export function filaCamino(id) {                                                                            // [lo que casi no cambia, texto, avance]
  const d = B.get(id), c = C.get(id), s = situacion(id), f = d && (d.fotos.find((x) => x.mini) || d.colores.find((x) => x.frente && x.frente.mini)?.frente), h = c && c.res && c.res.ver && (c.res.ver['1-frente'] || Object.values(c.res.ver)[0]);
  return { id, foto: f ? `<img src="${f.mini}" alt="" class="es-foto">` : h ? `<img data-huella="${h}" alt="" class="es-foto">` : dibujo(d || c.pedido), nombre: nombreDe(id), t: s.t, falta: !['sube', 'cola', 'anda'].includes(s.que), p: ['sube', 'cola', 'anda'].includes(s.que) ? s.p : null };
}
let mirando = null;
export const mirarNube = () => (mirando ||= mirar().finally(() => { mirando = null; }));
async function mirar() {
  const l = await ramas(); for (const id of [...C.keys()]) if (!l.some((r) => r.id === id) && !SUBE.has(id)) C.delete(id);
  for (const r of l) {
    if (SUBE.has(r.id)) continue; let c = C.get(r.id); const q = publicada(r.id); if (q && q.de === r.sha) { if (!c || c.sha !== r.sha) C.set(r.id, { id: r.id, sha: r.sha, pedido: null, res: null }); continue; }
    if (!c || c.sha !== r.sha || !c.pedido) { let n; try { n = await leerCarga(r.id, r.sha); } catch (e) { if (e.tipo === 'red' || e.tipo === 'llave') throw e; continue; } const era = c && c.pedido && !c.res && n.res, d = B.get(r.id); c = { ...n, corrida: null }; C.set(r.id, c); if (era && !d?.cambios.length && !(P.p === 'carga' && P.id === r.id)) cartel(`${nombreDe(r.id)}: ${n.res.estado === 'listo' ? 'ya está armada.' : 'no salió. Fijate qué pasó.'}`); }
    if (!c.res || (B.get(r.id) && c.res.vuelta < B.get(r.id).vuelta)) { const v = await corrida(r.id, r.sha); if (!c.corrida || c.corrida.paso !== v.paso) c.pasoDesde = Date.now(); if (v.estado === 'fin') c.finDesde ||= Date.now(); c.corrida = v; }
  }
  repintar();
}
/** lo que hay en la nube de una prenda: el pedido con sus fotos y cómo salió */
async function traerCarga(id) { let c = C.get(id); if (c && c.pedido) return c; const r = (await ramas()).find((x) => x.id === id); if (!r) return null; c = { ...(await leerCarga(id, r.sha)), corrida: null }; C.set(id, c); return c; }
/** el borrador de una prenda; si se empezó en otro celular o ya está publicada, se arma con lo que hay guardado */
export async function borradorDe(id) {
  const b = B.get(id); if (b) { if (b.vuelta && !b.solo) await traerCarga(id).catch(() => {}); return b; } if (A?.d?.id === id) return A.d; const q = publicada(id), p = q && deClave(claveDe(q)), datos = p ? { nombre: p.nombre, precio: p.precio, talles: [...p.talles], detalle: p.detalle || '' } : { nombre: '', precio: null, talles: [], detalle: '' }; let d;
  if (q && q.clase !== 'perchero') d = { ...nuevo(q.clase === 'zapas' ? 'zapatilla' : q.tipo && TIPOS[q.tipo] ? q.tipo : 'remera'), id, solo: true, datos, fotos: q.ficha.foto.map((n, i) => ({ nombre: n, url: `${RAIZ}ropa/img/tienda/${n}?v=${q.v}`, i })) };
  else {
    const c = await traerCarga(id); if (!c) throw new Error('No encontré las fotos de esta prenda. Para cambiarla hay que subirla de nuevo.');
    const e = c.pedido, h = await guardadas(id, c.sha), una = (f) => (f ? { ...f, huella: h.get(f.archivo) } : null);
    d = { ...nuevo(e.tipo), id, mangas: e.mangas, cuello: e.cuello, tela: e.tela, atras: e.atras || 'auto', largo: e.largo || null, ancho: e.ancho || null, vuelta: e.vuelta, etapa: 'mandada', colores: e.colores.map((x) => ({ k: x.k, nombre: (p && p.colores && p.colores.find((y) => y.tex === (x.k === '1' ? id : `${id}-${x.k}`))?.nombre) || x.nombre || '', frente: una(x.frente), espalda: una(x.espalda) })), datos };
  }
  if (q) d.creada = Date.now(); return d;                                                                   // se guarda recién cuando se cambia algo
}
const tomar = (d) => { d.tocada = true; B.set(d.id, d); return guardarB(d); };

// ---------- elegir qué es ----------
HACER.nueva = () => ir('nueva');
PANTALLAS.nueva = () => { app.innerHTML = `${tope()}<div class="cuerpo"><h1 tabindex="-1">¿Qué vas a subir?</h1><div class="tipos">${Object.entries(TIPOS).map(([k, t]) => `<button type="button" data-hace="tipo" data-t="${k}">${dibujo({ tipo: k, mangas: t.mangas, cuello: t.cuello })}${esc(t.nombre)}</button>`).join('')}</div></div>`; };
HACER.tipo = async (x) => { const d = nuevo(x.t); await tomar(d); ir('carga', { id: d.id }, true); };
HACER.carga = (x) => ir('carga', { id: x.id }); HACER.editar = (x) => ir('carga', { id: x.id });

// ---------- la pantalla de una prenda que se está subiendo ----------
const NOMBRES = { arriba: 'Remera Art Studios', pantalon: 'Jean baggy celeste', zapatilla: 'Vans Hylane negra' }, LINEAS = { arriba: 'Algodón peinado, corte regular.', pantalon: 'Tiro alto, sin roturas.', zapatilla: 'Suela de goma, horma grande.' };
let A = null;                                                                                               // la que está abierta: { d, vista3d, pintado }
const verFoto = (d, k, lado) => { const r = C.get(d.id)?.res; return r && r.ver && r.ver[`${k}-${lado}`]; };
function ranura(d, c, lado) {
  const f = c[lado], n = mayus(QUE[lado]), va = PREPARA.has(`${d.id}${c.k}${lado}`), h = f && !f.mini && verFoto(d, c.k, lado), mal = f && f.huella && C.get(d.id)?.res?.fotos?.[c.k]?.[lado]?.estado === 'mal', im = f && (f.mini ? `<img src="${f.mini}" alt="">` : h ? `<img data-huella="${h}" alt="">` : '');
  const t = va ? 'Preparando la foto' : !f ? (lado === 'frente' ? 'Sacale una foto' : 'Si querés') : mal ? 'Esta foto no sirvió' : 'Tocá para cambiarla';
  return `<button type="button" class="ranura" data-hace="foto" data-k="${c.k}" data-lado="${lado}"><span class="r-foto${im && !va ? ' llena' : ''}">${im && !va ? im : dibujo(d, { atras: lado === 'espalda' })}</span><span class="r-texto">${n}<small class="${mal ? 'ojo' : ''}">${t}</small></span></button>`;
}
const radio = (d, campo, l) => `<div class="opciones" style="--n:${Object.keys(l).length === 3 ? 3 : 2}">${Object.entries(l).map(([k, t]) => `<label><input type="radio" name="${campo}" data-arma="${campo}" value="${k}"${d[campo] === k ? ' checked' : ''}>${esc(t)}</label>`).join('')}</div>`;
const lista = (d, campo, l) => `<select data-arma="${campo}">${Object.entries(l).map(([k, t]) => `<option value="${k}"${d[campo] === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const ATRAS = { auto: 'Automática', lisa: 'Lisa, del color de la tela', trama: 'Seguir el tejido o las rayas', espejo: 'Repetir el dibujo de adelante' };
const coloresHTML = (d) => d.colores.map((c, i) => `<div class="color" data-k="${c.k}">${d.colores.length > 1 ? `<h3 style="margin-bottom:10px">${esc(c.nombre || 'Color ' + (i + 1))}</h3>` : ''}<div class="ranuras">${LADOS.map((l) => ranura(d, c, l)).join('')}</div>${i && d.colores.length > 1 ? `<button type="button" class="enlace" data-hace="sacar-color" data-k="${c.k}">Sacar este color</button>` : ''}</div>`).join('') + (d.colores[0].frente && d.colores.length < 8 ? '<button type="button" class="enlace" data-hace="otro-color" style="margin-top:12px">Agregar otro color de la misma prenda</button>' : '');
function fotosHTML(d) {
  if (d.solo) return `<h1 tabindex="-1">${esc(TIPOS[d.tipo].nombre)}</h1><p class="chica" style="margin:10px 0 18px">${d.tipo === 'zapatilla' ? 'Las zapas se ven con fotos. Podés poner hasta tres: la primera es la que aparece en la tienda.' : 'Se ve con fotos, sin el 3D. Podés poner hasta tres: la primera es la que aparece en la tienda.'}</p><div class="ranuras c-solas">${solasHTML(d)}</div>`;
  const f = forma(d), T = TIPOS[d.tipo];
  return `<h1 tabindex="-1">${esc(d.vuelta ? 'Cambiar las fotos' : T.nombre)}</h1><p class="chica" style="margin:10px 0 18px">Con la prenda estirada en el piso, sacale una foto desde arriba. Con la de adelante alcanza.</p><div class="c-colores">${coloresHTML(d)}</div>
    ${f === 'arriba' ? `<section><fieldset><legend>Mangas</legend>${radio(d, 'mangas', MANGAS)}</fieldset><fieldset><legend>Cuello</legend>${radio(d, 'cuello', CUELLOS)}</fieldset></section>` : '<section></section>'}
    <details><summary>Tela y medidas</summary><label class="campo"><span>Tela</span>${lista(d, 'tela', TELAS)}</label><div class="dos"><label class="campo"><span>Largo (cm)</span><input type="text" inputmode="decimal" data-arma="largo" value="${d.largo || ''}" placeholder="${T.largo}" autocomplete="off"></label><label class="campo"><span>${f === 'pantalon' ? 'Cintura (cm)' : 'Ancho (cm)'}</span><input type="text" inputmode="decimal" data-arma="ancho" value="${d.ancho || ''}" placeholder="${T.ancho}" autocomplete="off"></label></div><p class="chica" style="margin:-8px 0 20px">${f === 'pantalon' ? 'Estirado: el largo de la cintura a la botamanga, y la cintura de punta a punta.' : 'Estirada: el largo del cuello al ruedo, y el ancho de axila a axila.'} Si no las medís, uso las de un talle M.</p>${f === 'arriba' ? `<label class="campo"><span>Espalda, si no hay foto de atrás</span>${lista(d, 'atras', ATRAS)}</label>` : ''}</details>`;
}
const solasHTML = (d) => [...d.fotos, ...(d.fotos.length < 3 ? [null] : [])].map((f, i) => `<button type="button" class="ranura" data-hace="foto-sola" data-i="${i}"><span class="r-foto${f && !PREPARA.has(d.id + 's' + i) ? ' llena' : ''}">${f && !PREPARA.has(d.id + 's' + i) ? `<img src="${f.mini || f.url}" alt="">` : dibujo(d)}</span><span class="r-texto">${i ? 'Otra foto' : 'Foto principal'}<small>${PREPARA.has(d.id + 's' + i) ? 'Preparando la foto' : f ? 'Tocá para cambiarla' : i ? 'Si querés' : 'Sacale una foto'}</small></span></button>`).join('');
const marchaHTML = (d, s) => `<h1 tabindex="-1">Armándola en 3D</h1><div class="marcha">${dibujo(d, { hilo: s.p || 0 })}<h2 role="status">${esc(s.t)}</h2><p class="m-nota"></p></div>`;
const notaMarcha = (s) => (s.que === 'sube' ? 'Dejá esta pantalla abierta hasta que terminen de subir.' : s.demora ? 'Hay fila. Puede tardar unos minutos más: podés cerrar y volver después.' : 'Suele tardar unos 3 minutos. Podés cerrar: sigue sola.');
/** los avisos del motor sobre las fotos, dichos una sola vez */
function avisosDe(d, res) {
  const l = [], fotos = Object.entries(res.fotos).flatMap(([k, x]) => LADOS.filter((q) => x[q]).map((lado) => [k, lado, x[lado]]));
  for (const [k, lado, f] of fotos) { const de = res.ficha?.colores.find((c) => kDe(d, c) === k), dos = res.fotos[k].frente && res.fotos[k].espalda, que = [d.colores.length > 1 && (color(d, k)?.nombre || de?.nombre || 'Color ' + k), dos && QUE[lado]].filter(Boolean).map((t, i) => (i ? minus(t) : mayus(t))).join(', '); for (const t of f.estado === 'mal' ? [f.problema] : [...(f.recorte || []), ...(f.avisos || [])]) if (t) l.push({ t: que ? `${que}: ${minus(t)}` : t, k, lado, copia: !!Object.keys(f.mal || {}).length && /copio de la otra/.test(t) }); }
  return l;
}
const avisosHTML = (l) => (l.length ? `<ul class="avisos">${l.map((a) => `<li>${esc(a.t)}${a.copia ? `<br><button type="button" class="enlace" data-hace="sin-copia" data-k="${a.k}" data-lado="${a.lado}">No la copies, usá la foto como está</button>` : ''}</li>`).join('')}</ul>` : '');
function listaHTML(d, res) {
  const c = res.ficha.colores;
  return `<h1 tabindex="-1">Así ${publicada(d.id) ? 'queda' : 'quedó'}</h1><p class="chica" style="margin-top:8px">Girala con el dedo.</p><div class="lente"><p class="espera">Colgándola</p></div><div class="lados"><button type="button" data-hace="lado" data-l="0" aria-pressed="true">Adelante</button><button type="button" data-hace="lado" data-l="1" aria-pressed="false">Atrás</button></div>
    ${c.length > 1 ? `<div class="muestras">${c.map((x, i) => `<button type="button" data-hace="muestra" data-i="${i}" aria-pressed="${!i}"><i style="--c1:${x.muestra[0]};--c2:${x.muestra[1]}"></i>${esc(nombreColor(d, x))}</button>`).join('')}</div>` : ''}${avisosHTML(avisosDe(d, res))}`;
}
const kDe = (d, x) => (x.tex === d.id ? '1' : x.tex.slice(d.id.length + 1)), nombreColor = (d, x) => color(d, kDe(d, x))?.nombre || x.nombre;
const fila = (t, hace, mas = '') => `<li><button type="button" data-hace="${hace}"${mas}>${t}</button></li>`;
function arreglosHTML(d) {
  const f = forma(d), hay = d.colores.some((c) => c.espalda);
  return `<section><h2>¿Algo quedó mal?</h2><ul class="arreglos">${fila(f === 'arriba' ? (d.mangas === 'sin' ? 'El cuello o un hombro quedó mal' : 'El cuello o una manga quedó mal') : 'La cintura o una botamanga quedó mal', 'arreglar', ' data-que="puntos"')}${fila('Se ve un pedazo de piso, o falta tela', 'arreglar', ' data-que="recorte"')}${fila('Está de costado o patas para arriba', 'arreglar', ' data-que="girar"')}${fila(hay ? 'La espalda quedó mal' : 'La espalda no es así', 'espalda')}${fila('Cambiar una foto, la tela o agregar un color', 'a-fotos')}</ul></section>`;
}
function malHTML(d, s) {
  const l = s.res ? avisosDe(d, s.res) : [], leida = s.res && Object.values(s.res.fotos || {}).some((q) => q.frente?.estado === 'lista');
  return `<h1 tabindex="-1">No salió</h1>${s.corte ? `<p class="chica" style="margin-top:12px;font-size:17px">Se cortó antes de terminar. No es por la foto: probá de nuevo.</p>` : avisosHTML([...(s.res.problema ? [{ t: s.res.problema }] : []), ...l]) || '<p style="margin-top:12px">No pude armarla con esta foto.</p>'}
    <ul class="arreglos">${leida ? fila('Arreglar el recorte de la foto', 'arreglar', ' data-que="recorte"') : ''}${s.corte ? fila('Cambiar la foto', 'a-fotos') : ''}${fila('Ponerla con la foto, sin el 3D', 'sin-3d')}</ul>`;
}
const EJ = (d) => forma(d);
function datosHTML(d, titulo) {
  const f = forma(d), l = [...TALLES[f], ...d.datos.talles.filter((t) => !TALLES[f].includes(t))];
  return `<h2>${titulo}</h2>${campoTexto('nombre', 'Nombre', d.datos.nombre, 60, NOMBRES[EJ(d)])}${campoPrecio(d.datos.precio)}<fieldset><legend>Talles que hay</legend><div class="talles elige">${l.map((t) => `<button type="button" data-hace="talle-b" data-t="${esc(t)}" aria-pressed="${d.datos.talles.includes(t)}">${esc(t)}</button>`).join('')}</div></fieldset>${campoTexto('detalle', 'Una línea sobre la prenda', d.datos.detalle, 120, LINEAS[EJ(d)])}<div class="d-colores"></div>`;
}
const nombresHTML = (d, res) => { const c = res.ficha.colores; return c.map((x, i) => `<label class="campo"><span>${c.length > 1 ? 'Color ' + (i + 1) : 'Color'}</span><input type="text" data-color="${kDe(d, x)}" value="${esc(nombreColor(d, x))}" maxlength="30" autocomplete="off" enterkeyhint="done"></label>`).join(''); };
const finHTML = (d) => { const q = publicada(d.id); return `<div class="fin"><button type="button" class="enlace" data-hace="descartar">${q ? 'Dejarla como estaba' : 'Borrar esta prenda'}</button></div>`; };

function pintar(fuerza) {
  if (!A || !A.d) return; const { d } = A, s = situacion(d.id), que = ['sube', 'cola', 'anda'].includes(s.que) ? 'marcha' : s.que, firma = `${que}${s.res ? s.res.vuelta : ''}${s.corte || ''}${s.nada || ''}`;
  if (firma !== A.pintado || fuerza) {
    if (!fuerza && que !== 'marcha' && A.pintado && document.activeElement?.matches('.c-datos input')) return;             // si justo está escribiendo, se cambia cuando termina
    const primera = !A.pintado; A.pintado = firma; A.vista?.cerrar(); A.vista = null;
    const ar = $('.c-arriba', app), da = $('.c-datos', app), ab = $('.c-abajo', app), pie = $('.pie', app), con = d.solo || ['marcha', 'lista', 'cambio'].includes(que);
    ar.innerHTML = que === 'fotos' ? fotosHTML(d) : que === 'corte' ? `<h1 tabindex="-1">No se pudo mandar</h1><p style="margin:12px 0 32px">${esc(s.falla)}</p>` : que === 'marcha' ? marchaHTML(d, s) : que === 'mal' ? malHTML(d, s) : listaHTML(d, s.res);
    da.hidden = !con; if (con && !da.children.length) da.innerHTML = datosHTML(d, que === 'marcha' ? 'Mientras tanto' : 'Para la página'); else if (con) $('h2', da).textContent = que === 'marcha' ? 'Mientras tanto' : 'Para la página';
    if (s.res && s.res.ficha && con) $('.d-colores', da).innerHTML = nombresHTML(d, s.res);
    ab.innerHTML = (['lista', 'cambio'].includes(que) ? arreglosHTML(d) : '') + (que === 'marcha' && s.que === 'sube' ? '' : finHTML(d));
    if (['lista', 'cambio'].includes(que)) colgarla(s.res); ponerFotos(app); if (!primera && !fuerza) scrollTo({ top: 0 });
    pie.className = 'pie'; pintarPie();
  }
  if (que === 'marcha') { const h = $('.marcha h2', app); if (h.textContent !== s.t) h.textContent = s.t; $('.m-nota', app).textContent = notaMarcha(s); $('.hilo', app).setAttribute('stroke-dashoffset', 100 - 100 * (s.p || 0)); const ab = $('.c-abajo', app); if (s.que !== 'sube' && !ab.children.length) ab.innerHTML = finHTML(d); }      // ya subió: desde acá se puede dejar o borrar
}
function pintarPie() {
  const { d } = A, s = situacion(d.id), pie = $('.pie', app); let h = '';
  if (s.que === 'fotos' && d.solo) h = `<button type="button" class="boton" data-hace="publicar"${d.fotos.length ? '' : ' disabled'}>${publicada(d.id) ? 'Guardar los cambios' : 'Poner en la página'}</button>`;
  else if (s.que === 'fotos') h = `<button type="button" class="boton" data-hace="armar"${d.colores[0].frente ? '' : ' disabled'}>${d.vuelta ? 'Armarla de nuevo' : 'Armar en 3D'}</button>`;
  else if (s.que === 'corte') h = '<button type="button" class="boton" data-hace="armar">Probar de nuevo</button>';
  else if (s.que === 'mal') h = s.corte ? '<button type="button" class="boton" data-hace="armar">Probar de nuevo</button>' : '<button type="button" class="boton" data-hace="a-fotos">Cambiar la foto</button>';
  else if (s.que === 'cambio') h = `<p class="chica">Cambiaste ${esc(yla(d.cambios))}.</p><button type="button" class="boton" data-hace="armar">Armarla de nuevo</button>`;
  else if (s.que === 'lista') h = `<button type="button" class="boton" data-hace="publicar">${publicada(d.id) ? 'Guardar los cambios' : 'Poner en la página'}</button>`;
  else if (s.nada) h = '<p class="chica">Pasaron más de diez minutos y no arrancó.</p><button type="button" class="boton" data-hace="armar">Probar de nuevo</button>';
  pie.innerHTML = h; pie.hidden = !h;
}
async function colgarla(res) {
  const caja = $('.lente', app), yo = A;
  try { const { colgar } = await import('./vista3d.js?v=4beda544'), v = await colgar(caja, res); if (!v) return; if (A !== yo || !caja.isConnected) return v.cerrar(); yo.vista = v; $('.espera', caja)?.remove(); caja.addEventListener('giro', () => marcarLado(v.atras())); }
  catch (e) {                                                                                               // sin 3D en este celular: las dos fotos que ve la tienda
    console.warn(e); if (!caja.isConnected) return; const t = res.ficha.colores[0].tex; caja.className = 'lente fija'; caja.innerHTML = ['', '-atras'].map((a) => `<img data-huella="${res.archivos[`ropa/img/prendas/${t}${a}.webp`]}" alt="">`).join(''); $('.lados', app)?.remove(); ponerFotos(caja);
  }
}
const marcarLado = (atras) => { for (const b of $$('.lados button', app)) b.setAttribute('aria-pressed', (b.dataset.l === '1') === atras); };
HACER.lado = (x) => { const a = x.l === '1'; A?.vista?.lado(a); marcarLado(a); };
HACER.muestra = (x, b) => { A?.vista?.color(+x.i); for (const q of $$('.muestras button', app)) q.setAttribute('aria-pressed', q === b); };

PANTALLAS.carga = (x) => {
  const yo = A = { d: null, vista: null, pintado: '' };
  app.innerHTML = `${tope()}<div class="cuerpo con-pie"><p class="cargando" style="padding-top:24vh">Abriendo</p><div class="c-arriba"></div><section class="c-datos" hidden></section><div class="c-abajo"></div></div><div class="pie" hidden></div>`;
  borradorDe(x.id).then((d) => { if (A !== yo) return; yo.d = d; $('.cargando', app).remove(); if (!B.has(d.id) && d.solo) B.set(d.id, d); pintar(); mirarNube().catch(() => {}); }).catch((e) => { if (A !== yo) return; if (!e.tipo) console.error(e); aCasa(problema(e)); });
  const guarda = () => { clearTimeout(yo.reloj); yo.reloj = setTimeout(() => tomar(yo.d), 500); };
  const escribe = (e) => {
    const i = e.target, d = yo.d; if (!d) return; const { campo, arma, color: k } = i.dataset;
    if (campo) { d.datos[campo] = campo === 'precio' ? aPrecio(i.value) : i.value; guarda(); }
    if (k) { const c = color(d, k); if (c) { c.nombre = i.value; guarda(); } }
    if (arma && i.type === 'text') { const n = parseFloat(i.value.replace(',', '.')); d[arma] = n > 4 && n < 250 ? n : null; guarda(); }
  };
  const cambia = (e) => { const i = e.target, a = i.dataset.arma, d = yo.d; if (!a || !d || i.type === 'text') return; d[a] = i.value; if (a === 'mangas' || a === 'cuello') { sinPuntos(d); $('.c-colores', app).innerHTML = coloresHTML(d); ponerFotos(app); } guarda(); };
  const sale = () => setTimeout(() => { if (A === yo) pintar(); }, 60), tecla = (e) => { if (e.key === 'Enter' && e.target.matches('input[type=text]')) e.target.blur(); };
  app.addEventListener('input', escribe); app.addEventListener('change', cambia); app.addEventListener('focusout', sale); app.addEventListener('keydown', tecla); const late = setInterval(() => { if (yo.d && enMarcha(yo.d.id)) pintar(); }, 1000);
  return { alCambiar: () => pintar(), alIrse() {
    clearInterval(late); clearTimeout(yo.reloj); yo.vista?.cerrar(); A = null; app.removeEventListener('input', escribe); app.removeEventListener('change', cambia); app.removeEventListener('focusout', sale); app.removeEventListener('keydown', tecla);
    const d = yo.d; if (!d || !B.has(d.id)) return; if (!d.tocada) return void B.delete(d.id); if (!d.vuelta && !publicada(d.id) && !SUBE.has(d.id) && !d.fotos.length && !d.colores.some((c) => c.frente || c.espalda) && !d.datos.nombre && !quedo) tirar(d.id); else guardarB(d);      // si no llegó a poner nada, no queda dando vueltas
  } };
};
let quedo = false;                                                                                          // se fue a otra pantalla de la misma prenda
export const irDe = (p, mas) => { quedo = true; try { ir(p, mas); } finally { quedo = false; } };
const sinPuntos = (d) => { for (const c of d.colores) for (const l of LADOS) if (c[l]) for (const q of ['puntos', 'caja', 'escote', 'vistos']) delete c[l][q]; };
/** anota una corrección: se manda recién cuando toca "Armarla de nuevo" */
export async function corregido(d, k, lado, cambio, texto) { const f = color(d, k)[lado]; for (const [a, v] of Object.entries(cambio)) { if (v === undefined) delete f[a]; else f[a] = v; } const t = `${texto} de ${QUE[lado]}${d.colores.length > 1 ? ` (${(color(d, k).nombre || 'color ' + k).toLowerCase()})` : ''}`; if (!d.cambios.includes(t)) d.cambios.push(t); await tomar(d); }
HACER['talle-b'] = (x, b) => { const { d } = A, l = d.datos.talles; d.datos.talles = ordenar(l.includes(x.t) ? l.filter((t) => t !== x.t) : [...l, x.t], forma(d)); b.setAttribute('aria-pressed', d.datos.talles.includes(x.t)); tomar(d); };
HACER['otro-color'] = async () => { const { d } = A, k = String(Math.max(...d.colores.map((c) => +c.k)) + 1); d.colores.push({ k, nombre: '', frente: null, espalda: null }); await tomar(d); pintar(true); $(`.color[data-k="${k}"]`, app)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
HACER['sacar-color'] = async (x) => { const { d } = A, c = color(d, x.k); if ((c.frente || c.espalda) && !(await preguntar('¿Sacar este color?', 'Se sacan sus fotos de la prenda.', 'Sacarlo', 'No, dejarlo'))) return; d.colores = d.colores.filter((q) => q !== c); await tomar(d); pintar(true); };
HACER['a-fotos'] = async () => { const { d } = A; d.etapa = 'fotos'; await tomar(d); pintar(); scrollTo(0, 0); };
HACER.volverApintar = () => pintar(true);
HACER['sin-copia'] = async (x) => { await corregido(A.d, x.k, x.lado, { sin_copia: true }, 'las mangas'); pintar(true); };
HACER.descartar = async () => {
  const { d } = A, q = publicada(d.id), nada = !d.vuelta && !d.colores.some((c) => c.frente) && !d.fotos.length;
  if (!nada && !(await (q ? preguntar('¿Dejarla como estaba?', 'En la página sigue la versión de siempre. Los cambios que hiciste acá se pierden.', 'Dejarla como estaba', 'Seguir con los cambios') : preguntar('¿Borrar esta prenda?', 'Se borran las fotos que cargaste. Todavía no está en la página.', 'Borrarla', 'No, seguir')))) return;
  await conBoton($('[data-hace=descartar]', app), 'Un momento', async () => { const c = C.get(d.id); if (q && q.de && c && c.sha !== q.de) await ponerRama(d.id, q.de, true); else if (!q && (d.vuelta || c)) await borrarRama(d.id); await tirar(d.id, true); aCasa(q ? 'Quedó como estaba.' : 'Borrada.'); });
};

// ---------- sacar o elegir una foto ----------
let destino = null; const camara = $('#camara'), galeria = $('#galeria');
function guia(d, k, lado) {
  const atras = lado === 'espalda', za = d.tipo === 'zapatilla'; destino = { d, k, lado };
  abrirHoja(`<div class="piso">${dibujo(d, { atras })}</div><h2 id="h-titulo">${lado === 'sola' ? (za ? 'La foto de la zapa' : 'La foto') : atras ? 'La foto de atrás' : 'La foto de adelante'}</h2>${atras ? '<p>' + (forma(d) === 'pantalon' ? 'Dalo' : 'Dala') + ' vuelta sin cambiarle la forma y sacale otra foto igual. Si no la sacás, invento la espalda con la misma tela.</p>' : `<ul class="consejos">${CONSEJOS[lado === 'sola' ? 'zapatilla' : forma(d)].map((t) => `<li>${t}</li>`).join('')}</ul>`}<button type="button" class="boton" data-hace="camara">Sacar la foto</button><button type="button" class="boton claro" data-hace="galeria">Elegir una que ya tengo</button>`);
}
HACER.camara = () => { camara.value = ''; camara.click(); }; HACER.galeria = () => { galeria.value = ''; galeria.click(); };
for (const i of [camara, galeria]) i.addEventListener('change', () => { if (i.files.length && destino) recibir(i.files[0], destino); });
HACER.foto = (x) => {
  const { d } = A, c = color(d, x.k), f = c[x.lado]; if (PREPARA.has(d.id + x.k + x.lado)) return; if (!f) return guia(d, x.k, x.lado);
  const h = !f.mini && verFoto(d, x.k, x.lado), saca = x.lado === 'espalda';
  abrirHoja(`<h2 id="h-titulo">${x.lado === 'espalda' ? 'La foto de atrás' : 'La foto de adelante'}</h2><div class="piso">${f.mini ? `<img src="${f.mini}" alt="">` : h ? `<img data-huella="${h}" alt="">` : dibujo(d, { atras: saca })}</div>${(f.avisos || []).length ? `<ul class="avisos" style="margin-top:0">${f.avisos.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<button type="button" class="boton" data-otra>Cambiar la foto</button>${saca ? '<button type="button" class="boton claro" data-saca>Sacarla, que la invente el motor</button>' : ''}<button type="button" class="enlace" data-hace="cerrar-hoja">Dejar esta</button>`); ponerFotos(hoja);
  $('[data-otra]', hoja).onclick = () => guia(d, x.k, x.lado); const s = $('[data-saca]', hoja); if (s) s.onclick = async () => { c.espalda = null; cerrarHoja(); await tomar(d); pintar(true); };
};
async function recibir(archivo, { d, k, lado, i }) {
  cerrarHoja(); const llave = lado === 'sola' ? d.id + 's' + i : d.id + k + lado; PREPARA.add(llave); if (A?.d === d) pintar(true); let r;
  try { r = await preparar(archivo); } catch (e) { PREPARA.delete(llave); if (A?.d === d) pintar(true); abrirHoja(`<h2 id="h-titulo">Esa foto no sirve</h2><p>${esc(e.message)}</p><button type="button" class="boton" data-otra>Elegir otra</button>`); $('[data-otra]', hoja).onclick = () => (lado === 'sola' ? guiaSola(d, i) : guia(d, k, lado)); return; }
  PREPARA.delete(llave); const usar = async () => {
    if (lado === 'sola') { d.fotos[i] = { blob: r.blob, w: r.w, h: r.h, mini: r.mini, enc: { dx: 0, dy: 0, zoom: 1 } }; await tomar(d); return irDe('encuadre', { id: d.id, i }); }
    d.n = (d.n || 0) + 1; color(d, k)[lado] = { archivo: `${k}-${lado}-${d.vuelta + 1}${d.n}.jpg`, blob: r.blob, mini: r.mini, avisos: r.avisos }; await tomar(d); if (A?.d === d) pintar(true);
  };
  if (!r.avisos.length) return usar(); if (A?.d === d) pintar(true);
  abrirHoja(`<h2 id="h-titulo">Fijate cómo salió</h2><div class="piso"><img src="${r.mini}" alt=""></div><ul class="consejos">${r.avisos.map((t) => `<li>${esc(t)}</li>`).join('')}</ul><button type="button" class="boton" data-otra>Sacar otra</button><button type="button" class="boton claro" data-usa>Usarla igual</button>`);
  $('[data-otra]', hoja).onclick = () => (lado === 'sola' ? guiaSola(d, i) : guia(d, k, lado)); $('[data-usa]', hoja).onclick = () => { cerrarHoja(); usar(); };
}
const guiaSola = (d, i) => { guia(d, null, 'sola'); destino.i = i; };
HACER['foto-sola'] = (x) => {
  const { d } = A, i = +x.i, f = d.fotos[i]; if (PREPARA.has(d.id + 's' + i)) return; if (!f) return guiaSola(d, i);
  abrirHoja(`<h2 id="h-titulo">${i ? 'Otra foto' : 'Foto principal'}</h2><div class="piso"><img src="${f.mini || f.url}" alt=""></div><button type="button" class="boton" data-otra>Cambiar la foto</button>${f.blob ? '<button type="button" class="boton claro" data-enc>Acomodarla en el cuadro</button>' : ''}${d.fotos.length > 1 ? `${i ? '<button type="button" class="boton claro" data-primera>Ponerla primera</button>' : ''}<button type="button" class="boton claro" data-saca>Sacarla</button>` : ''}<button type="button" class="enlace" data-hace="cerrar-hoja">Dejar esta</button>`);
  const cambia = (s, f_) => { const b = $(s, hoja); if (b) b.onclick = async () => { cerrarHoja(); await f_(); await tomar(d); if (A?.d === d) pintar(true); }; };
  $('[data-otra]', hoja).onclick = () => guiaSola(d, i); const e = $('[data-enc]', hoja); if (e) e.onclick = () => { cerrarHoja(); irDe('encuadre', { id: d.id, i }); }; cambia('[data-saca]', () => { d.fotos.splice(i, 1); }); cambia('[data-primera]', () => { d.fotos.splice(i, 1); d.fotos.unshift(f); });
};
HACER['sin-3d'] = async (x, b) => {                                                                          // si el 3D no sale, se pone con la foto, como el resto de la tienda
  const { d } = A, f = d.colores.find((c) => c.frente).frente; await conBoton(b, 'Buscando la foto', async () => { const blob = f.blob || (await (await fetch(await traer(f.huella, 'image/jpeg'))).blob()), r = await preparar(new File([blob], 'foto.jpg', { type: 'image/jpeg' })); d.solo = true; d.fotos = [{ blob: r.blob, w: r.w, h: r.h, mini: r.mini, enc: { dx: 0, dy: 0, zoom: 1 } }]; await tomar(d); irDe('encuadre', { id: d.id, i: 0 }); });
};

// ---------- mandarla a armar ----------
const limpia = ({ archivo, pistas, giro, puntos, caja, escote, vistos, sin_copia }) => ({ archivo, pistas, giro, puntos, caja, escote, vistos, sin_copia });
HACER.armar = async () => {
  const { d } = A; if (SUBE.get(d.id) && !SUBE.get(d.id).falla) return; const s = { t: 'Subiendo las fotos', p: 0 }; SUBE.set(d.id, s); d.colores = d.colores.filter((c) => c.frente); B.set(d.id, d); await guardarB(d); $('.c-datos', app).innerHTML = ''; pintar(); scrollTo(0, 0);
  try {
    const l = d.colores.flatMap((c) => LADOS.map((x) => c[x]).filter((f) => f && f.blob)), total = l.reduce((a, f) => a + f.blob.size, 0) || 1; let va = 0;
    for (const f of l) { const n = f.blob.size; f.huella = await subir(f.blob, (p) => { s.p = .9 * (va + p * n) / total; if (A?.d === d) pintar(); }); va += n; delete f.blob; await guardarB(d); }
    s.t = 'Pidiendo turno'; s.p = .95; if (A?.d === d) pintar(); const vuelta = Math.max(d.vuelta, C.get(d.id)?.pedido?.vuelta || 0) + 1;
    const pedido = { id: d.id, tipo: d.tipo, mangas: d.mangas, cuello: d.cuello, tela: d.tela, atras: d.atras, largo: d.largo, ancho: d.ancho, vuelta, colores: d.colores.map((c) => ({ k: c.k, nombre: c.nombre, frente: limpia(c.frente), ...(c.espalda ? { espalda: limpia(c.espalda) } : {}) })) };
    const sha = await mandarCarga(d.id, pedido, d.colores.flatMap((c) => LADOS.map((x) => c[x]).filter(Boolean).map((f) => [f.archivo, f.huella])));
    Object.assign(d, { vuelta, etapa: 'mandada', cambios: [], desde: Date.now() }); C.set(d.id, { id: d.id, sha, pedido, res: null, corrida: null }); await guardarB(d); SUBE.delete(d.id);
  } catch (e) { if (!e.tipo) console.error(e); s.falla = problema(e); }
  repintar();
};

// ---------- ponerla en la página ----------
HACER.publicar = async (x, b) => {
  const { d } = A, nombre = d.datos.nombre.trim(); if (!nombre) return falta($('[data-campo=nombre]', app), 'Falta ponerle un nombre.');
  await conBoton(b, 'Guardando', async () => {
    const q = publicada(d.id), v = (q ? q.v : 0) + 1, datos = { nombre, precio: d.datos.precio, talles: d.datos.talles, detalle: d.datos.detalle.trim() }, p = { id: d.id, v, creada: q ? q.creada : Math.floor(d.creada / 1000), tipo: d.tipo }; let van, ficha;
    if (d.solo) {
      van = []; const foto = []; let k = 0;
      for (const f of d.fotos) { k++; if (f.nombre) { foto.push(f.nombre); continue; } const r = await encuadrar(f.blob, f.enc), n = `${d.id}-${v}${k}.jpg`, h = await subir(r.blob, (y) => { b.textContent = `Subiendo ${d.fotos.length > 1 ? `la foto ${k}` : 'la foto'}, ${Math.round(y * 100)} %`; }); van.push([`ropa/img/tienda/${n}`, h]); foto.push(n); FRESCAS.set(`${RAIZ}ropa/img/tienda/${n}?v=${v}`, URL.createObjectURL(r.blob)); }
      b.textContent = 'Guardando'; ficha = { ...datos, grupo: TIPOS[d.tipo].grupo, foto }; Object.assign(p, { clase: d.tipo === 'zapatilla' ? 'zapas' : 'tienda', ficha });
    } else {
      const c = C.get(d.id), r = c.res; van = Object.entries(r.archivos); ficha = { ...r.ficha, ...datos, colores: r.ficha.colores.map((y) => ({ ...y, nombre: nombreColor(d, y).trim() || y.nombre })) }; Object.assign(p, { clase: 'perchero', de: c.sha, ficha, malla: r.malla, parte: r.parte });
      for (const [a, h] of van) if (a.includes('/img/prendas/')) traer(h).then((u) => FRESCAS.set(`${RAIZ}${a}?v=${v}`, u)).catch(() => {});
    }
    const queda = new Set([...van.map(([a]) => a), ...(ficha.foto || []).map((n) => 'ropa/img/tienda/' + n)]), viejas = q ? (await archivosDe(d.id)).filter(([a]) => !queda.has(a)) : [];
    await mover({ q: 'poner', k: claveDe(p), p }, [...van, ...viejas], q ? 'Prenda cambiada' : 'Prenda nueva'); if (p.clase !== 'perchero' && C.has(d.id)) borrarRama(d.id).catch(() => {}); await tirar(d.id);
    aCasa(q ? `${nombre}: en un minuto se ven los cambios.` : `${nombre}: en un minuto está en la página.`);
  });
  if (N.marcha === 'llave') pintar();
};
