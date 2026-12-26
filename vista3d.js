// La prenda o la zapatilla en 3D, con la misma escena de la página, para verla antes de publicarla. Se gira arrastrando.
import { PAGINA, traer } from './nube.js?v=b4318b90';
export async function colgar(caja, res) {
  const f = res.ficha, urls = {}, de = (n) => res.archivos['ropa/3d/' + n], cols = f.colores.filter((c) => de(c.tex + '.webp'));
  await Promise.all([traer(de(f.id + '.bin'), 'application/octet-stream').then((u) => { urls[f.id + '.bin'] = u; }), ...cols.map((c, i) => traer(de((i ? c.tex : c.tex + '-g') + '.webp')).then((u) => { urls[c.tex + '.webp'] = urls[c.tex + '-g.webp'] = u; }))]);
  const { crear } = await import(PAGINA + '3d/perchero.min.js'), canvas = document.createElement('canvas'); if (!caja.isConnected) return null; caja.prepend(canvas);
  const e = await crear({ canvas, base: PAGINA + '3d/', prendas: [{ id: f.id, ...res.malla, pinzas: f.grupo === 'pantalones', escala: f.escala || 1, colores: cols, urls }] });
  const medir = () => { const w = caja.clientWidth, h = caja.clientHeight; if (w && h) e.medir({ vw: w, vh: h, ppm: h * .92, riel: h * .13, sep: .05, det: { x: w * .06, y: 6, w: w * .88, h: h - 26 } }); };
  medir(); const ojo = new ResizeObserver(medir); ojo.observe(caja); e.saltar(0); e.entrada(true); await e.abrir(0);
  cols.slice(1).forEach((c) => traer(de(c.tex + '-g.webp')).then((u) => { urls[c.tex + '-g.webp'] = u; }).catch(() => {}));
  let g = null; const suelta = () => { if (!g) return; if (performance.now() - g.t > 90) e.girar(0, 0); g = null; e.agarrar(false); };
  canvas.addEventListener('pointerdown', (v) => { if (v.button) return; g = { x: v.clientX, t: performance.now(), v: 0, id: v.pointerId }; canvas.setPointerCapture(v.pointerId); e.agarrar(true); });
  canvas.addEventListener('pointermove', (v) => { if (!g || v.pointerId !== g.id) return; const t = performance.now(), dx = v.clientX - g.x, a = dx * .0098; g.v = g.v * .6 + a / (Math.max(8, t - g.t) / 1000) * .4; g.x = v.clientX; g.t = t; e.girar(a, g.v); caja.dispatchEvent(new Event('giro')); });
  canvas.addEventListener('pointerup', suelta); canvas.addEventListener('pointercancel', suelta);
  return { lado: (atras) => e.ladear(atras), atras: () => e.atras, color: (i) => e.color(0, i), cerrar() { ojo.disconnect(); e.activo(false); e.r.dispose(); e.r.forceContextLoss(); canvas.remove(); } };
}
/** una zapatilla, con el mismo visor de la página: se gira para los costados y, moviendo el dedo en diagonal, también se la mira de arriba */
export async function girarZapa(caja, res) {
  const { id } = res, urls = {}; await Promise.all(['.bin', '.webp', '-g.webp'].map((x) => traer(res.archivos['ropa/3d/' + id + x], x === '.bin' ? 'application/octet-stream' : 'image/webp').then((u) => { urls[id + x] = u; })));
  const { suelto } = await import(PAGINA + '3d/perchero.min.js'), canvas = document.createElement('canvas'); if (!caja.isConnected) return null; caja.prepend(canvas);
  const v = await suelto({ canvas, base: PAGINA + '3d/', id, info: res.d3, urls }), medir = () => v.medir(caja.clientWidth, caja.clientHeight); medir(); const ojo = new ResizeObserver(medir); ojo.observe(caja);
  let g = null; const suelta = () => { if (!g) return; if (performance.now() - g.t > 90) v.girar(0, 0); g = null; v.agarrar(false); };
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; g = { x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); v.agarrar(true); });
  canvas.addEventListener('pointermove', (e) => { if (!g || e.pointerId !== g.id) return; const t = performance.now(), s = Math.max(8, t - g.t) / 1000, a = (e.clientX - g.x) * .0098, b = (e.clientY - g.y) * .006; g.vx = g.vx * .6 + a / s * .4; g.vy = g.vy * .6 + b / s * .4; g.x = e.clientX; g.y = e.clientY; g.t = t; v.girar(a, b, g.vx, g.vy); });
  canvas.addEventListener('pointerup', suelta); canvas.addEventListener('pointercancel', suelta);
  return { cerrar() { ojo.disconnect(); v.cerrar(); canvas.remove(); } };
}
