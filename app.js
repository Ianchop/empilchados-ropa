// La pantalla del dueño de Empilchados: la ropa que hay, sin stock, precios, talles, eliminar y subir prendas nuevas.
import { PAGINA, N, entro, pase, vence, recordar, salir, pendientes, descifrar, pedir, refrescar, enviar, guardar, alCambiar, alDia, mirarPagina, mover, archivosDe, borrarRama, vista } from './nube.js?v=4beda544';
import { $, $$, app, hoja, esc, espera, PANTALLAS, HACER, P, mostrar, ir, volver, aCasa, repintar, tope, abrirHoja, cerrarHoja, preguntar, cartel, problema, conBoton, estado, pintarEstado, aPrecio, campoPrecio, campoTexto, ponerFotos, marcha } from './comun.js?v=4beda544';
import { abrirPagina, ropa, deClave, esZapa, fotosDe, conFoto, enlace, precioT, tallesT, notaT, ponerStock, talleAgotado, colorAgotado, cambiarTalles, cambiarDato, eliminar, reponer } from './ropa.js?v=4beda544';
import { TALLES, ordenar } from './formas.js?v=4beda544';
import { B, abrirBorradores, enCamino, filaCamino, mirarNube, hayTrabajo, publicada, tirar } from './subir.js?v=4beda544';
import './corregir.js?v=4beda544';

// ---------- la lista ----------
let filtro = 'todo', busca = '', claves = []; const FILAS = new Map();
const pasa = { todo: (c) => !c.oculta, ropa: (c) => !c.oculta && !esZapa(c), zapas: (c) => !c.oculta && esZapa(c), sin: (c) => !c.oculta && c.sin, fuera: (c) => c.oculta };
const llano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const llave = (c) => `<button type="button" class="llave" role="switch" aria-checked="${!c.sin}" aria-label="Hay stock de ${esc(c.nombre)}" data-hace="stock" data-k="${c.clave}"><i></i><span>${c.sin ? 'Sin stock' : 'Hay stock'}</span></button>`;
function fila(c) {
  let li = FILAS.get(c.clave); const foto = fotosDe(c)[0], t = [precioT(c), tallesT(c)].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('') + (c.oculta || !notaT(c) || c.sin ? '' : `<span class="nota">${esc(notaT(c))}</span>`);
  if (!li) { li = document.createElement('li'); li.innerHTML = `<button type="button" class="f-abre" data-hace="abrir" data-k="${c.clave}"><span class="f-foto"><img alt="" loading="lazy" decoding="async"></span><span class="f-texto"></span></button><div></div>`; FILAS.set(c.clave, li); }
  li.className = 'fila' + (c.sin && !c.oculta ? ' sin' : ''); const im = $('img', li), tx = $('.f-texto', li), d = li.lastElementChild, h = `<strong>${esc(c.nombre)}</strong>${t}`;
  if (im.dataset.de !== foto) { im.dataset.de = foto; im.src = foto; im.className = conFoto(c) ? 'es-foto' : ''; } if (li.h !== h) { li.h = h; tx.innerHTML = h; }
  const que = c.oculta ? 'reponer' : 'stock'; if (d.dataset.que !== que) { d.dataset.que = que; d.innerHTML = c.oculta ? `<button type="button" class="enlace" data-hace="reponer" data-k="${c.clave}" aria-label="Volver a poner ${esc(c.nombre)} en la página">Ponerla</button>` : llave(c); }
  else if (!c.oculta) { const b = $('.llave', d); b.setAttribute('aria-checked', !c.sin); $('span', b).textContent = c.sin ? 'Sin stock' : 'Hay stock'; b.setAttribute('aria-label', 'Hay stock de ' + c.nombre); }
  return li;
}
function elegir() { const q = llano(busca.trim()); claves = ropa().lista.filter((c) => pasa[filtro](c) && (!q || llano(c.nombre).includes(q))).map((c) => c.clave); }
const FILTROS = [['todo', 'Todo'], ['ropa', 'Ropa'], ['zapas', 'Zapas'], ['sin', 'Sin stock'], ['fuera', 'Eliminadas']];
function pintarFiltros() { const l = ropa().lista, n = { sin: l.filter(pasa.sin).length, fuera: l.filter(pasa.fuera).length }; $('.filtros').innerHTML = FILTROS.map(([k, t]) => `<button type="button" data-hace="filtro" data-f="${k}" aria-pressed="${k === filtro}">${t}${n[k] ? ' ' + n[k] : ''}</button>`).join(''); }
let puestas = '';
function pintarFilas() {
  const m = ropa().mapa, l = claves.map((k) => m.get(k)).filter(Boolean), una = l.filter((c) => c.tipo !== 'look'), look = l.filter((c) => c.tipo === 'look'), ul = $$('.filas', app), h = l.map((c) => c.clave).join();
  if (h !== puestas || !ul[0].children.length) { puestas = h; ul[0].replaceChildren(...una.map(fila)); ul[1].replaceChildren(...look.map(fila)); } else l.forEach(fila);
  ul[0].hidden = !una.length; ul[1].hidden = $('.corte', app).hidden = !look.length;
  const v = $('.vacio', app); v.hidden = l.length > 0; v.textContent = busca ? 'No hay ninguna con ese nombre.' : { sin: 'Todo lo que está en la página tiene stock.', fuera: 'No eliminaste ninguna prenda.' }[filtro] || 'Todavía no hay ropa cargada.';
}
const CAMINO = new Map();                                                                                  // las que todavía se están armando o esperan que las ponga
function pintarCamino() {
  const s = $('.camino', app), u = $('ul', s), l = enCamino().map(filaCamino).map((f) => {
    let li = CAMINO.get(f.id); if (!li) { li = document.createElement('li'); li.innerHTML = `<button type="button" class="f-abre" data-hace="carga" data-id="${f.id}"><span class="f-foto"></span><span class="f-texto"><strong></strong><span></span><span class="marca-barra"><i></i></span></span></button>`; CAMINO.set(f.id, li); }
    if (li.foto !== f.foto) { li.foto = f.foto; $('.f-foto', li).innerHTML = f.foto; ponerFotos(li); } const [n, t, b] = $('.f-texto', li).children; n.textContent = f.nombre; t.textContent = f.t; t.className = f.falta ? 'falta' : ''; b.hidden = f.p === null; if (f.p !== null) b.style.setProperty('--p', f.p); return li;
  });
  s.hidden = !l.length; $('h2', s).textContent = l.length && enCamino().every(publicada) ? 'Cambios sin terminar' : 'Todavía no están en la página'; if (l.length !== u.children.length || l.some((x, i) => x !== u.children[i])) u.replaceChildren(...l);
}
function resumen() { const l = ropa().lista.filter((c) => !c.oculta && c.tipo !== 'look'), s = ropa().lista.filter(pasa.sin).length; return `${l.length} ${l.length === 1 ? 'prenda' : 'prendas'} en la página${s ? `, ${s} sin stock` : ''}.`; }
PANTALLAS.casa = () => {
  puestas = '';
  app.innerHTML = `<header class="tope"><img src="${PAGINA}img/logo-blanco.svg" alt="Empilchados" width="1003" height="410"><a href="${PAGINA}" target="_blank" rel="noopener">Ver la página</a></header>
  <div class="cuerpo"><h1 tabindex="-1">Tu ropa</h1><p class="estado" role="status"></p><button type="button" class="boton" data-hace="nueva">Subir una prenda</button>
  <section class="camino" hidden><h2>Todavía no están en la página</h2><ul></ul></section>
  <div class="busca"><input type="search" aria-label="Buscar por nombre" placeholder="Buscar por nombre" autocomplete="off" enterkeyhint="search" value="${esc(busca)}"></div>
  <div class="filtros" role="group" aria-label="Qué ropa ver"></div><ul class="filas"></ul><h3 class="corte" hidden>Sólo están en Armá tu look</h3><ul class="filas" hidden></ul><p class="vacio" hidden></p>
  <p class="pie-casa"><button type="button" class="enlace" data-hace="salir">Salir en este celular</button></p></div>`;
  $('.busca input', app).oninput = (e) => { busca = e.target.value; elegir(); pintarFilas(); };
  elegir(); pintarFiltros(); pintarFilas(); pintarCamino(); pintarEstado(resumen());
  let habia = ropa().lista.map((c) => c.clave + +c.oculta).join();
  return { alCambiar() { const h = ropa().lista.map((c) => c.clave + +c.oculta).join(); if (h !== habia) { habia = h; elegir(); } pintarFiltros(); pintarFilas(); pintarCamino(); pintarEstado(resumen()); } };
};
HACER.filtro = (d) => { filtro = d.f; elegir(); pintarFiltros(); pintarFilas(); $(`[data-f=${filtro}]`, app).scrollIntoView({ block: 'nearest', inline: 'center' }); };
HACER.abrir = (d) => ir('prenda', { k: d.k });
HACER.stock = (d) => { const c = deClave(d.k); if (c) ponerStock(c, c.sin); };
HACER.reponer = (d) => { const c = deClave(d.k); if (!c) return; reponer(c); cartel(`${c.nombre}: vuelve a la página.`); };
HACER.empujar = () => guardar({ q: 'tocar' }, true);
HACER.salir = async () => { if (await preguntar('¿Salir en este celular?', 'Para volver a entrar vas a necesitar el enlace y la clave.' + (pendientes() ? ' Hay cambios que todavía no se guardaron y se pierden.' : '') + (B.size ? ' Las prendas que quedaron sin terminar se borran.' : ''), 'Salir')) { for (const id of [...B.keys()]) await tirar(id); salir(); location.reload(); } };

// ---------- una prenda ----------
PANTALLAS.prenda = (x) => {
  const c0 = deClave(x.k); if (!c0) { queueMicrotask(() => aCasa()); return {}; }
  let huella = '';
  const armar = () => {
    const c = deClave(x.k); if (!c) return aCasa(); const look = c.tipo === 'look', f = fotosDe(c), im = f.map((u) => `<img src="${u}" alt="" class="${conFoto(c) ? 'es-foto' : ''}">`).join('');
    app.innerHTML = `${tope()}<div class="cuerpo${c.sin ? ' sin' : ''}"><div class="p-fotos">${im}</div><h1 tabindex="-1">${esc(c.nombre)}</h1><p class="estado" role="status"></p>${c.oculta ? `
      <div class="aviso-fuera"><h3>No está en la página</h3><p>La sacaste, pero quedó guardada con su precio y sus talles.</p><button type="button" class="boton" data-hace="reponer" data-k="${c.clave}">Volver a ponerla</button>${c.propia ? `<button type="button" class="boton claro" data-hace="borrar-todo" data-k="${c.clave}">Borrarla del todo</button>` : ''}</div>` : `
      <div class="stock"><div><h3 class="s-titulo"></h3><p class="chica s-texto"></p></div>${llave(c)}</div>
      ${look ? '' : `<section class="s-talles"></section>${c.colores && c.colores.length > 1 ? '<section class="s-colores"></section>' : ''}<section>${campoPrecio(c.precio)}${campoTexto('nombre', 'Nombre', c.nombre, 60)}${campoTexto('detalle', 'Una línea sobre la prenda', c.detalle, 120)}</section>`}
      <p><a class="enlace" href="${enlace(c)}" target="_blank" rel="noopener">Verla en la página</a></p>${c.propia ? `<p><button type="button" class="enlace" data-hace="editar" data-id="${c.id}">${c.tipo === 'perchero' ? 'Cambiar fotos y colores, o corregir el 3D' : 'Cambiar las fotos'}</button></p>` : ''}
      <div class="fin"><button type="button" class="enlace" data-hace="eliminar" data-k="${c.clave}">Eliminar de la página</button></div>`}</div>`;
    huella = `${c.oculta}${f.join()}`; vivo();
  };
  const vivo = () => {                                                                                      // lo que cambia al tocar, sin volver a armar la pantalla
    const c = deClave(x.k); if (!c) return aCasa(); if (`${c.oculta}${fotosDe(c).join()}` !== huella) return armar(); pintarEstado(c.oculta ? '' : ' '); if (c.oculta) return;
    $('.cuerpo', app).classList.toggle('sin', c.sin); if (document.activeElement?.dataset?.campo !== 'nombre') $('h1', app).textContent = c.nombre; const b = $('.llave', app); b.setAttribute('aria-checked', !c.sin); $('.s-titulo', app).textContent = c.sin ? 'Sin stock' : 'Hay stock';
    $('.s-texto', app).textContent = c.tipo === 'look' ? (c.sin ? 'No aparece en Armá tu look.' : 'Aparece en Armá tu look.') : c.sin ? 'En la página sigue estando, con el cartel de sin stock. No se puede agregar a la bolsa.' : 'Si se termina, tocá la llave.';
    const t = $('.s-talles', app), k = $('.s-colores', app);
    if (t) t.innerHTML = c.talles.length ? `<fieldset><legend>Talles</legend><p class="chica">Tocá el que se terminó. Queda tachado en la página.</p><div class="talles quedan">${c.talles.map((v) => `<button type="button" data-hace="talle" data-t="${esc(v)}" aria-pressed="${c.agotados.includes(v)}" aria-label="Talle ${esc(v)}${c.agotados.includes(v) ? ', se terminó' : ''}">${esc(v)}</button>`).join('')}</div></fieldset><button type="button" class="enlace" data-hace="editar-talles">Agregar o sacar talles</button>` : '<h3>Talles</h3><p class="chica">Todavía no pusiste ninguno.</p><button type="button" class="enlace" data-hace="editar-talles">Poner los talles</button>';
    if (k) k.innerHTML = `<fieldset><legend>Colores</legend><p class="chica">Tocá el que se terminó.</p><div class="colores">${c.colores.map((q) => { const no = c.sinColores.includes(q.tex); return `<button type="button" data-hace="color-stock" data-x="${q.tex}" aria-pressed="${no}"><i style="--c1:${q.muestra[0]};--c2:${q.muestra[1]}"></i>${esc(q.nombre)}<small>${no ? 'Se terminó' : ''}</small></button>`; }).join('')}</div></fieldset>`;
    for (const i of $$('input[data-campo]', app)) if (i !== document.activeElement && !i.sinGuardar) { const v = i.dataset.campo === 'precio' ? (c.precio ? c.precio.toLocaleString('es-AR') : '') : c[i.dataset.campo] || ''; if (i.value !== v) i.value = v; }
  };
  armar();
  const relojes = {}, anota = (i) => { clearTimeout(relojes[i.dataset.campo]); if (!i.sinGuardar) return; i.sinGuardar = false; const c = deClave(x.k), k = i.dataset.campo; if (!c) return; const v = k === 'precio' ? aPrecio(i.value) : i.value.trim(); if (k === 'nombre' && !v) return; if (v !== (c[k] || (k === 'precio' ? null : ''))) cambiarDato(c, k, v); };
  const escribe = (e) => { const i = e.target; if (!i.dataset.campo) return; i.sinGuardar = true; clearTimeout(relojes[i.dataset.campo]); relojes[i.dataset.campo] = setTimeout(() => anota(i), 900); }, sale = (e) => { if (e.target.dataset?.campo) { anota(e.target); setTimeout(vivo, 0); } }, tecla = (e) => { if (e.key === 'Enter' && e.target.dataset?.campo) e.target.blur(); };
  app.addEventListener('input', escribe); app.addEventListener('focusout', sale); app.addEventListener('keydown', tecla);
  return { alCambiar: vivo, alIrse() { for (const i of $$('input[data-campo]', app)) anota(i); app.removeEventListener('input', escribe); app.removeEventListener('focusout', sale); app.removeEventListener('keydown', tecla); } };
};
HACER.talle = (d) => { const c = deClave(P.k); if (c) talleAgotado(c, d.t); };
HACER['color-stock'] = (d) => { const c = deClave(P.k); if (c) colorAgotado(c, d.x); };
HACER.eliminar = async (d) => {
  const c = deClave(d.k); if (!c || !(await preguntar(`¿Eliminar ${esc(c.nombre)}?`, 'Deja de verse en la página. Queda guardada en Eliminadas, por si la querés volver a poner.', 'Eliminar', 'No, dejarla'))) return;
  eliminar(c); aCasa(); cartel(`${c.nombre}: eliminada de la página.`, () => { const q = deClave(d.k); if (q) reponer(q); });
};
HACER['borrar-todo'] = async (d) => {
  const c = deClave(d.k); if (!c || !(await preguntar(`¿Borrar ${esc(c.nombre)} del todo?`, 'Se borran las fotos y el 3D. Esto no se puede deshacer: para volver a tenerla hay que subirla de nuevo.', 'Borrar del todo', 'No, dejarla'))) return;
  const b = $('[data-hace=borrar-todo]', app); await conBoton(b, 'Borrando', async () => { await mover({ q: 'sacar', k: c.clave, id: c.id }, await archivosDe(c.id), 'Prenda borrada'); await borrarRama(c.id).catch(() => {}); await tirar(c.id, true); aCasa(`${c.nombre}: borrada.`); });
};
/** la hoja para elegir los talles que hay; la usan la prenda publicada y la que se está subiendo */
export function elegirTalles(forma, tiene, listo) {
  let l = [...tiene]; const base = TALLES[forma];
  const chips = () => { $('.talles', hoja).innerHTML = [...base, ...l.filter((t) => !base.includes(t))].map((t) => `<button type="button" data-t="${esc(t)}" aria-pressed="${l.includes(t)}">${esc(t)}</button>`).join(''); };
  abrirHoja(`<h2 id="h-titulo">Talles que hay</h2><p class="chica" style="margin-bottom:16px">Marcá todos los que trabajás de esta prenda.</p><div class="talles elige"></div><label class="campo" style="margin-top:20px"><span>Otro talle</span><input type="text" maxlength="6" autocomplete="off" autocapitalize="characters" enterkeyhint="done" placeholder="4XL"></label><button type="button" class="boton" data-listo>Listo</button>`); chips();
  const otro = $('input', hoja), suma = () => { const t = otro.value.replace(/[<>"]/g, '').trim().slice(0, 6); if (t && !l.includes(t)) { l.push(t); chips(); } otro.value = ''; };
  $('.talles', hoja).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const t = b.dataset.t; l = l.includes(t) ? l.filter((q) => q !== t) : [...l, t]; b.setAttribute('aria-pressed', l.includes(t)); };
  otro.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); suma(); } }; otro.onblur = suma; $('[data-listo]', hoja).onclick = () => { suma(); cerrarHoja(); listo(ordenar(l, forma)); };
}
HACER['editar-talles'] = () => { const c = deClave(P.k); if (c) elegirTalles(esZapa(c) ? 'zapatilla' : c.grupo === 'pantalones' ? 'pantalon' : 'arriba', c.talles, (l) => { const q = deClave(P.k); if (q) cambiarTalles(q, l); }); };

// ---------- entrar ----------
const pedazo = (n) => new URLSearchParams(location.hash.slice(1)).get(n);
PANTALLAS.entrar = () => {
  const k = pedazo('k'), marca = `<img src="${PAGINA}img/logo.svg" alt="Empilchados" width="1003" height="410">`;
  if (!k) { app.innerHTML = `<div class="entrada">${marca}<h1 tabindex="-1">Tu ropa</h1><p>Para entrar, abrí el enlace que te pasaron por WhatsApp.</p></div>`; return {}; }
  app.innerHTML = `<div class="entrada">${marca}<h1 tabindex="-1">Tu ropa</h1><p>Escribí la clave que te pasaron. Se pide una sola vez en este celular.</p><form novalidate><label class="campo"><span>Clave</span><input type="text" name="clave" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go"></label><p class="malo" role="alert"></p><button class="boton">Entrar</button></form></div>`;
  $('form', app).onsubmit = async (e) => {
    e.preventDefault(); const i = $('input', app), b = $('.boton', app), m = $('.malo', app); if (!i.value.trim()) { m.textContent = 'Escribí la clave.'; return i.focus(); } m.textContent = ''; b.disabled = true; b.textContent = 'Entrando';
    try {
      let p; try { p = JSON.parse(await descifrar(k, i.value)); } catch (x) { m.textContent = x.message === 'enlace cortado' ? 'El enlace llegó cortado. Pedí que te lo manden de nuevo.' : 'Esa no es la clave. Fijate y probá de nuevo.'; i.select(); return; }
      try { await pedir('GET', '', null, { con: p.t }); } catch (x) { m.textContent = problema(x); return; }
      const v = pase(); recordar({ ...p, k: k.slice(-16), viejas: v ? [...(v.viejas || []), v.k].filter(Boolean).slice(-9) : [] }); await empezar();
    } finally { if (b.isConnected) { b.disabled = false; b.textContent = 'Entrar'; } }
  };
  return {};
};

// ---------- arranque ----------
let ultimo = { catalogo: 0, pagina: 0, nube: 0 }, corriendo = false;
async function latido() {                                                                                   // cada tanto mira si se guardó, si ya se ve y cómo van las prendas que se están armando
  if (document.hidden || corriendo || !entro()) return; corriendo = true; const a = Date.now(), toca = (k, ms) => a - ultimo[k] >= ms && (ultimo[k] = a);
  try {
    if ((!N.pagina || !alDia()) && toca('pagina', 7000)) await mirarPagina();
    if (toca('nube', hayTrabajo() ? 6000 : 90000)) await mirarNube().catch(() => {});
    if (toca('catalogo', 90000)) await refrescar().catch(() => {});
    pintarEstado(P.p === 'casa' ? resumen() : ' ');
  } finally { corriendo = false; }
}
function avisoVence() { const h = vence(); if (!h) return; const d = Math.ceil((Date.parse(h + 'T12:00:00') - Date.now()) / 864e5); if (d <= 20) cartel(d <= 0 ? 'La llave venció. Pedí un enlace nuevo.' : `La llave vence en ${d === 1 ? 'un día' : d + ' días'}. Pedí un enlace nuevo antes.`); }
async function empezar() {
  app.innerHTML = '<p class="cargando">Buscando tu ropa</p>';
  const cat = N.servidor ? null : refrescar(), nube = Promise.all([abrirBorradores(), cat]).then(() => Promise.race([mirarNube().catch(() => {}), espera(3000)]));      // se espera a saber cuáles se están armando: si aparecieran después, correrían la lista justo cuando va a tocar
  try { await Promise.all([abrirPagina(), cat, nube]); }
  catch (e) { if (e.tipo === 'llave') { recordar(null); return mostrar({ p: 'entrar' }); } if (!e.tipo) console.error(e); app.innerHTML = `<div class="entrada"><h1 tabindex="-1">No pude abrir</h1><p>${esc(problema(e))}</p><button type="button" class="boton" data-hace="de-nuevo">Probar de nuevo</button></div>`; return; }
  marcha.lista = true; mostrar(history.state?.p ? history.state : { p: 'casa' }); alCambiar(repintar); ultimo = { catalogo: 0, pagina: 0, nube: Date.now() }; latido(); enviar().catch(() => {}); avisoVence();
}
HACER['de-nuevo'] = empezar;
setInterval(latido, 2000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { ultimo.catalogo = ultimo.nube = 0; latido(); } }); addEventListener('online', () => { ultimo.catalogo = 0; latido(); });
addEventListener('hashchange', () => location.reload());
if (!/iP(hone|ad|od)|Mac OS X.*Mobile/.test(navigator.userAgent)) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); }      // en iPhone el ícono se guarda con el enlace entero, que es lo que hace falta para volver a entrar
if (location.hash === '#preparar') { const { preparar } = await import('./preparar.js?v=4beda544'); preparar(); }
else { const k = (pedazo('k') || '').slice(-16), v = pase(); if (v && (!k || k === v.k || (v.viejas || []).includes(k))) empezar(); else mostrar({ p: 'entrar' }); }      // si llegó un enlace nuevo, pide la clave de ese
