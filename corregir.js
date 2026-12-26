// Corregir una prenda con el dedo: mover los puntos, arreglar el recorte, girar la foto y encuadrar las que van sin 3D.
import { traer } from './nube.js?v=b4318b90';
import { $, $$, app, hoja, esc, PANTALLAS, HACER, P, volver, aCasa, abrirHoja, cerrarHoja, cartel } from './comun.js?v=b4318b90';
import { B, C, color, borradorDe, corregido, irDe, ladosDe, laFoto } from './subir.js?v=b4318b90';
import { dibujo, forma, puntosDe, guias, dondeVa } from './formas.js?v=b4318b90';
import { encuadrar } from './fotos.js?v=b4318b90';

const res = (id) => C.get(id)?.res, fotoRes = (id, k, lado) => res(id)?.fotos?.[k]?.[lado], cl = (v, a, b) => Math.min(b, Math.max(a, v));
const topeListo = (hace) => `<header class="tope"><button type="button" data-hace="volver">Cancelar</button><button type="button" data-hace="${hace}">Listo</button></header>`;

// ---------- qué foto se arregla ----------
HACER.arreglar = async (x) => { const id = P.id, d = await borradorDe(id), l = d.colores.filter((c) => fotoRes(id, c.k, 'frente')); if (l.length < 2) return arreglar(d, x.que, (l[0] || d.colores[0]).k, 'frente'); elegirColor(d, l, (k) => arreglar(d, x.que, k, 'frente')); };
function elegirColor(d, l, listo) {
  abrirHoja(`<h2 id="h-titulo">¿De qué color?</h2><ul class="arreglos">${l.map((c, i) => `<li><button type="button" data-k="${c.k}">${esc(c.nombre || (res(d.id).ficha?.colores.find((y) => y.tex === (c.k === '1' ? d.id : `${d.id}-${c.k}`)) || {}).nombre || 'Color ' + (i + 1))}</button></li>`).join('')}</ul>`);
  for (const b of $$('[data-k]', hoja)) b.onclick = () => { cerrarHoja(); listo(b.dataset.k); };
}
function arreglar(d, que, k, lado) {
  if (que === 'girar') return girar(d, k, lado); const f = fotoRes(d.id, k, lado);
  if (que === 'puntos' && color(d, k)[lado].pistas && JSON.stringify(color(d, k)[lado].pistas) !== JSON.stringify(C.get(d.id).pedido.colores.find((c) => c.k === k)?.[lado]?.pistas || undefined)) return cartel('Primero armala de nuevo con el recorte que cambiaste. Después movés los puntos.');
  if (!f || f.estado !== 'lista') return HACER['a-fotos'](); irDe(que, { id: d.id, k, lado });
}
HACER['recorte-zapa'] = async () => {                                                                        // de una zapatilla puede haber hasta tres fotos
  const d = await borradorDe(P.id), l = ladosDe(d).filter((q) => fotoRes(d.id, '1', q)?.estado === 'lista'); if (l.length < 2) return arreglar(d, 'recorte', '1', l[0] || 'costado');
  abrirHoja(`<h2 id="h-titulo">¿En qué foto?</h2><ul class="arreglos">${l.map((q) => `<li><button type="button" data-q="${q}">${laFoto(q).replace('l', 'L')}</button></li>`).join('')}</ul>`); for (const b of $$('[data-q]', hoja)) b.onclick = () => { cerrarHoja(); arreglar(d, 'recorte', '1', b.dataset.q); };
};
HACER.espalda = async () => {
  const d = await borradorDe(P.id), con = d.colores.filter((c) => fotoRes(d.id, c.k, 'espalda')?.estado === 'lista');
  if (!con.length) {
    const op = forma(d) === 'arriba' ? [['lisa', 'Lisa, del color de la tela'], ['trama', 'Que siga el tejido o las rayas'], ['espejo', 'Que repita el dibujo de adelante']].filter(([v]) => v !== d.atras) : [];
    abrirHoja(`<h2 id="h-titulo">La espalda</h2><p>La inventé con la misma tela. Para que sea la de verdad, sacale una foto de atrás.</p><button type="button" class="boton" data-foto>Sacarle una foto de atrás</button>${op.length ? `<h3 style="margin-top:24px">O inventarla de otra forma</h3><ul class="arreglos" style="margin-top:10px">${op.map(([v, t]) => `<li><button type="button" data-v="${v}">${t}</button></li>`).join('')}</ul>` : ''}`);
    $('[data-foto]', hoja).onclick = () => { cerrarHoja(); HACER['a-fotos'](); }; for (const b of $$('[data-v]', hoja)) b.onclick = async () => { cerrarHoja(); d.atras = b.dataset.v; await corregido(d, d.colores[0].k, 'frente', {}, 'la espalda'); d.cambios = [...new Set(d.cambios.map((t) => (t.startsWith('la espalda de') ? 'la espalda' : t)))]; HACER.volverApintar(); }; return;
  }
  const sigue = (k) => { abrirHoja(`<h2 id="h-titulo">La foto de atrás</h2><ul class="arreglos"><li><button type="button" data-q="puntos">Mover los puntos del cuello, las mangas y el ruedo</button></li><li><button type="button" data-q="recorte">Se ve un pedazo de piso, o falta tela</button></li><li><button type="button" data-q="girar">Está de costado o patas para arriba</button></li><li><button type="button" data-q="fotos">Cambiar la foto</button></li></ul>`); for (const b of $$('[data-q]', hoja)) b.onclick = () => { cerrarHoja(); if (b.dataset.q === 'fotos') HACER['a-fotos'](); else arreglar(d, b.dataset.q, k, 'espalda'); }; };
  if (con.length < 2) sigue(con[0].k); else elegirColor(d, con, sigue);
};

// ---------- girar ----------
function girar(d, k, lado) {
  const f = fotoRes(d.id, k, lado), h = res(d.id)?.ver?.[`${k}-${lado}`]; let v = 0; if (!f || !h) return HACER['a-fotos']();
  abrirHoja('<h2 id="h-titulo">Enderezarla</h2><p style="margin-bottom:14px">Tiene que quedar con el cuello o la cintura para arriba.</p><div class="piso" style="overflow:hidden"><img alt="" style="transition:transform .25s"></div><button type="button" class="boton claro" data-g>Girar</button><button type="button" class="boton" data-ok>Listo</button>'); const im = $('img', hoja); traer(h).then((u) => { im.src = u; });
  $('[data-g]', hoja).onclick = () => { v++; im.style.transform = `rotate(${v * 90}deg)`; }; $('[data-ok]', hoja).onclick = async () => { cerrarHoja(); if (!(v % 4)) return; await corregido(d, k, lado, { giro: (((f.giro || 0) - v) % 4 + 4) % 4, puntos: undefined, caja: undefined, escote: undefined, vistos: undefined }, 'el giro de la foto'); HACER.volverApintar(); };
}

// ---------- mover los puntos ----------
const listos = {};                                                                                          // lo que hace "Listo" en la pantalla abierta
HACER['listo-puntos'] = () => listos.puntos?.(); HACER['listo-recorte'] = () => listos.recorte?.(); HACER['listo-encuadre'] = (x, b) => listos.encuadre?.(b);
PANTALLAS.puntos = (x) => {
  const d = B.get(x.id), f0 = fotoRes(x.id, x.k, x.lado), h = res(x.id)?.ver?.[`${x.k}-${x.lado}`]; if (!f0 || !h) { queueMicrotask(() => recuperar(x)); return {}; }
  const dd = d || { ...C.get(x.id).pedido }, mia = d ? color(d, x.k)[x.lado] : {}, f = structuredClone({ ...f0, ...(mia.puntos ? { puntos: mia.puntos, escote: mia.escote || f0.escote, ojo: f0.ojo.filter((o) => !(mia.vistos || []).includes(o)) } : {}) }), m = 1000 / Math.max(f.w, f.h), W = f.w * m, H = f.h * m; let Q = puntosDe(dd, f, x.lado), movio = false;
  const borde = 'M' + f.contorno.map((p) => p.join(' ')).join('L') + 'Z', dudas = () => Q.filter((q) => q.ojo).length;
  app.innerHTML = `${topeListo('listo-puntos')}<h1 class="oculto" tabindex="-1">Mover los puntos</h1><div class="ajuste"><div class="mesa"><div class="plancha" style="--p:${f.w / f.h}"><img alt="" draggable="false"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path class="fuera" fill-rule="evenodd" d="M-9 -9H${W + 9}V${H + 9}H-9Z${borde}"/><path class="contorno" d="${borde}"/><path class="guias"/></svg></div></div><div class="panel"><div class="donde"></div><div class="par"><button type="button" class="enlace" data-hace="puntos-antes" style="visibility:hidden">Dejarlos como estaban</button></div></div></div>`;
  const pl = $('.plancha', app), mesa = $('.mesa', app), donde = $('.donde', app); let dir = ''; traer(h).then((u) => { dir = u; $('img', pl).src = u; }).catch(() => cartel('No pude traer la foto. Fijate si hay internet.'));
  const ubicar = () => { $$('.punto', pl).forEach((e) => e.remove()); Q.forEach((q) => { const e = document.createElement('span'); e.className = 'punto' + (q.ojo ? ' ojo' : ''); q.e = e; pl.append(e); poner(q); }); $('.guias', pl).setAttribute('d', guias(dd, f, x.lado)); };
  const poner = (q) => { q.e.style.left = q.p[0] / W * 100 + '%'; q.e.style.top = q.p[1] / H * 100 + '%'; };
  const cuenta = (q) => { const n = dudas(); donde.innerHTML = q ? `${dibujo(dd, { atras: x.lado === 'espalda', punto: dondeVa(dd, q) })}<p>${esc(q.nombre)}</p>` : `${dibujo(dd, { atras: x.lado === 'espalda' })}<p>Arrastrá el punto que quedó corrido.${n ? ` ${n === 1 ? 'En el amarillo tengo dudas.' : 'En los amarillos tengo dudas.'}` : ''}</p>`; $('[data-hace=puntos-antes]', app).style.visibility = movio ? '' : 'hidden'; };
  const mover = (q, a, b) => { q.p = [Math.round(cl(a, 0, W) * 10) / 10, Math.round(cl(b, 0, H) * 10) / 10]; if (q.k === 'escote') f.escote = q.p; else { f.puntos[q.L][q.k] = q.p; if (forma(dd) === 'pantalon' && q.k === 'A') f.puntos.R.A = q.p; } poner(q); $('.guias', pl).setAttribute('d', guias(dd, f, x.lado)); };
  let ag = null, lupa = null; const Z = 3.2;
  const lupar = (q) => { const r = pl.getBoundingClientRect(), w = r.width * Z, a = r.height * Z, u = q.p[0] / W, v = q.p[1] / H, px = r.left + u * r.width, py = r.top + v * r.height; lupa.style.left = cl(px, 84, innerWidth - 84) + 'px'; lupa.style.top = (py > 200 ? py - 125 : py + 125) + 'px'; lupa.style.backgroundImage = `url("${dir}")`; lupa.style.backgroundSize = `${w}px ${a}px`; lupa.style.backgroundPosition = `${71 - u * w}px ${71 - v * a}px`; };
  mesa.addEventListener('pointerdown', (e) => {
    if (e.button || ag) return; const r = pl.getBoundingClientRect(), dist = (q) => Math.hypot(q.p[0] / W * r.width + r.left - e.clientX, q.p[1] / H * r.height + r.top - e.clientY), q = Q.reduce((a, b) => (dist(b) < dist(a) ? b : a)); if (dist(q) > 52) return; e.preventDefault();
    ag = { q, id: e.pointerId, dx: q.p[0] / W * r.width + r.left - e.clientX, dy: q.p[1] / H * r.height + r.top - e.clientY }; mesa.setPointerCapture(e.pointerId); q.e.classList.add('agarrado'); lupa = document.createElement('div'); lupa.className = 'lupa'; document.body.append(lupa); lupar(q); cuenta(q);
  });
  mesa.addEventListener('pointermove', (e) => { if (!ag || e.pointerId !== ag.id) return; const r = pl.getBoundingClientRect(); ag.movio = true; mover(ag.q, (e.clientX + ag.dx - r.left) / r.width * W, (e.clientY + ag.dy - r.top) / r.height * H); lupar(ag.q); });
  const suelta = () => { if (!ag) return; const { q } = ag; lupa?.remove(); lupa = null; q.e.classList.remove('agarrado'); if (ag.movio) { movio = true; q.ojo = false; q.e.classList.remove('ojo'); f.ojo = f.ojo.filter((o) => o !== q.L + q.k); } ag = null; cuenta(q); };
  mesa.addEventListener('pointerup', suelta); mesa.addEventListener('pointercancel', suelta); mesa.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  HACER['puntos-antes'] = () => { f.puntos = structuredClone(f0.puntos); f.escote = f0.escote; f.ojo = [...f0.ojo]; Q = puntosDe(dd, f, x.lado); movio = false; ubicar(); cuenta(); };
  listos.puntos = async () => { if (!movio && !dudas()) return volver(); const e = await borradorDe(x.id); await corregido(e, x.k, x.lado, { puntos: f.puntos, caja: [f.w, f.h], escote: f.escote || undefined, vistos: f0.ojo }, 'los puntos'); volver(); };
  ubicar(); cuenta(); return { alIrse() { lupa?.remove(); listos.puntos = null; } };
};
const recuperar = async (x) => { try { await borradorDe(x.id); if (fotoRes(x.id, x.k, x.lado)) return PANTALLAS[x.p](x); } catch {} aCasa(); };

// ---------- arreglar el recorte: tocar lo que falta o lo que sobra ----------
const derecha = (x, y, g) => { for (let i = 0; i < (g % 4 + 4) % 4; i++) [x, y] = [y, 1 - x]; return [x, y]; }, original = (x, y, g) => { for (let i = 0; i < (g % 4 + 4) % 4; i++) [x, y] = [1 - y, x]; return [x, y]; };
PANTALLAS.recorte = (x) => {
  const f = fotoRes(x.id, x.k, x.lado), h = res(x.id)?.ver?.[`${x.k}-${x.lado}-todo`]; if (!f || !h) { queueMicrotask(() => recuperar(x)); return {}; }
  const mia = B.get(x.id) ? color(B.get(x.id), x.k)[x.lado] : C.get(x.id).pedido.colores.find((c) => c.k === x.k)[x.lado], antes = JSON.stringify(mia.pistas || []); let marcas = JSON.parse(antes).map(([a, b, l]) => [...derecha(a, b, f.giro || 0), l]), falta = 1;
  app.innerHTML = `${topeListo('listo-recorte')}<h1 class="oculto" tabindex="-1">Arreglar el recorte</h1><div class="ajuste"><div class="mesa"><div class="plancha" style="--p:${f.tw / f.th};touch-action:manipulation"><img alt="La foto entera, con lo que quedó afuera aclarado" draggable="false"></div></div><div class="panel"><p style="margin-bottom:12px">Lo aclarado quedó afuera. Elegí qué pasa y tocá la foto en ese lugar.</p><div class="opciones"><label><input type="radio" name="herr" value="1" checked>Falta un pedazo</label><label><input type="radio" name="herr" value="0">Sobra esto</label></div><p class="chica" style="margin-top:12px">Con uno o dos toques alcanza. Para sacar una marca, tocala.</p></div></div>`;
  const pl = $('.plancha', app); traer(h).then((u) => { $('img', pl).src = u; }).catch(() => cartel('No pude traer la foto. Fijate si hay internet.'));
  const pintar = () => { $$('.marcador', pl).forEach((e) => e.remove()); marcas.forEach(([a, b, l], i) => { const e = document.createElement('button'); e.type = 'button'; e.className = 'marcador' + (l ? '' : ' sobra'); e.style.left = a * 100 + '%'; e.style.top = b * 100 + '%'; e.textContent = l ? '+' : '−'; e.setAttribute('aria-label', l ? 'Marca de que falta. Tocar para sacarla' : 'Marca de que sobra. Tocar para sacarla'); e.onclick = (v) => { v.stopPropagation(); marcas.splice(i, 1); pintar(); }; pl.append(e); }); };
  for (const r of $$('[name=herr]', app)) r.onchange = () => { falta = +r.value; };
  pl.onclick = (e) => { const r = pl.getBoundingClientRect(); if (marcas.length < 20) marcas.push([cl((e.clientX - r.left) / r.width, 0, 1), cl((e.clientY - r.top) / r.height, 0, 1), falta]); pintar(); };
  listos.recorte = async () => { const l = marcas.map(([a, b, q]) => [...original(a, b, f.giro || 0).map((v) => Math.round(v * 1e4) / 1e4), q]); if (JSON.stringify(l) === antes) return volver(); await corregido(await borradorDe(x.id), x.k, x.lado, { pistas: l.length ? l : undefined, puntos: undefined, caja: undefined, escote: undefined, vistos: undefined }, 'el recorte'); volver(); };
  pintar(); return { alIrse() { listos.recorte = null; } };
};

// ---------- encuadrar una foto que va sin 3D ----------
PANTALLAS.encuadre = (x) => {
  const d = B.get(x.id), f = d?.fotos[x.i]; if (!f || !f.blob) { queueMicrotask(() => aCasa()); return {}; }
  const u = URL.createObjectURL(f.blob), e = { ...f.enc }; app.innerHTML = `${topeListo('listo-encuadre')}<h1 class="oculto" tabindex="-1">Acomodar la foto</h1><div class="ajuste"><div class="mesa"><div class="cuadro"><img src="${u}" alt="" draggable="false"></div></div><div class="panel"><p>Así se ve en la tienda. Movela con el dedo hasta que quede en el medio.</p><label class="campo" style="margin:12px 0 0"><span>Acercar</span><input type="range" min="1" max="3" step=".01" value="${e.zoom}"></label></div></div>`;
  const cu = $('.cuadro', app), im = $('img', cu), ra = $('input[type=range]', app), toques = new Map(); let g = null;
  const sobra = () => { const r = cu.getBoundingClientRect(), k = Math.max(r.width / f.w, r.height / f.h) * e.zoom; return { r, w: f.w * k, h: f.h * k }; };
  const pintar = () => { const { r, w, h } = sobra(); im.style.cssText = `width:${w}px;height:${h}px;left:${-(w - r.width) / 2 * (1 + e.dx)}px;top:${-(h - r.height) / 2 * (1 + e.dy)}px`; ra.value = e.zoom; };
  const correr = (px, py) => { const { r, w, h } = sobra(), a = (w - r.width) / 2, b = (h - r.height) / 2; e.dx = a > .5 ? cl(e.dx - px / a, -1, 1) : 0; e.dy = b > .5 ? cl(e.dy - py / b, -1, 1) : 0; pintar(); };
  const acercar = (z) => { const o = sobra(), cx = (o.w - o.r.width) / 2 * e.dx, cy = (o.h - o.r.height) / 2 * e.dy, k = cl(z, 1, 3) / e.zoom; e.zoom *= k; const n = sobra(), a = (n.w - n.r.width) / 2, b = (n.h - n.r.height) / 2; e.dx = a > .5 ? cl(cx * k / a, -1, 1) : 0; e.dy = b > .5 ? cl(cy * k / b, -1, 1) : 0; pintar(); };
  const entre = () => { const [a, b] = [...toques.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  cu.addEventListener('pointerdown', (v) => { toques.set(v.pointerId, { x: v.clientX, y: v.clientY }); cu.setPointerCapture(v.pointerId); if (toques.size === 2) g = { d: entre(), z: e.zoom }; });
  cu.addEventListener('pointermove', (v) => { const t = toques.get(v.pointerId); if (!t) return; const dx = v.clientX - t.x, dy = v.clientY - t.y; t.x = v.clientX; t.y = v.clientY; if (toques.size === 2 && g) acercar(g.z * entre() / Math.max(20, g.d)); else if (toques.size === 1) correr(dx, dy); });
  const fin = (v) => { toques.delete(v.pointerId); g = null; }; cu.addEventListener('pointerup', fin); cu.addEventListener('pointercancel', fin); ra.oninput = () => acercar(+ra.value);
  const ojo = new ResizeObserver(pintar); ojo.observe(cu);
  listos.encuadre = async (b) => { b.disabled = true; const r = await encuadrar(f.blob, e).catch(() => null); if (!r) { b.disabled = false; return cartel('No pude recortar la foto. Probá con otra.'); } f.enc = { dx: e.dx, dy: e.dy, zoom: e.zoom }; f.mini = r.mini; const { cajon } = await import('./nube.js?v=b4318b90'); await cajon.guardar(d); volver(); };
  pintar(); return { alIrse() { ojo.disconnect(); URL.revokeObjectURL(u); listos.encuadre = null; } };
};
