// Prepara las fotos en el celular: las endereza, las achica, les saca los datos de ubicación y avisa si salieron oscuras o movidas.
const LADO = 2200;
async function abrir(archivo) {
  try { return await createImageBitmap(archivo, { imageOrientation: 'from-image' }); } catch {}
  const u = URL.createObjectURL(archivo); try { const i = new Image(); i.src = u; await i.decode(); return i; } catch { throw new Error('Esa foto está en un formato que este celular no puede leer. Probá sacarla de nuevo con el botón de la cámara.'); } finally { setTimeout(() => URL.revokeObjectURL(u), 4000); }
}
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const guardar = (c, q = .87) => new Promise((si, no) => c.toBlob((b) => (b ? si(b) : no(new Error('No pude preparar la foto. Cerrá otras aplicaciones y probá de nuevo.'))), 'image/jpeg', q));
export const medida = (im) => [im.width || im.naturalWidth, im.height || im.naturalHeight];
function achicar(im, lado) { const [w, h] = medida(im), k = Math.min(1, lado / Math.max(w, h)), c = lienzo(Math.round(w * k), Math.round(h * k)), x = c.getContext('2d', { willReadFrequently: lado < 1000 }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c; }
/** luz: 0 a 255. nitidez: cuánto cambia la imagen de un punto al de al lado, en la parte con más detalle */
export function mirar(im) {
  const c = achicar(im, 640), { width: w, height: h } = c, d = c.getContext('2d').getImageData(0, 0, w, h).data, g = new Float32Array(w * h); let luz = 0; for (let i = 0; i < g.length; i++) { g[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114; luz += g[i]; }
  const B = 8, z = []; for (let by = 0; by < B; by++) for (let bx = 0; bx < B; bx++) { let s = 0, s2 = 0, n = 0; for (let y = Math.max(1, by * h / B | 0); y < Math.min(h - 1, (by + 1) * h / B | 0); y++) for (let x = Math.max(1, bx * w / B | 0); x < Math.min(w - 1, (bx + 1) * w / B | 0); x++) { const i = y * w + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; s += l; s2 += l * l; n++; } z.push(s2 / n - (s / n) ** 2); }
  z.sort((a, b) => b - a); return { luz: luz / g.length, nitidez: z.slice(0, 12).reduce((a, b) => a + b, 0) / 12 };
}
export async function preparar(archivo) {
  const im = await abrir(archivo), [w, h] = medida(im); if (Math.max(w, h) < 700) throw new Error('Esa foto es muy chica. Elegí la original, no una captura ni una reenviada.');
  const m = mirar(im), avisos = []; if (Math.max(w, h) < 1100) avisos.push('Es una foto chica: de cerca se va a ver borrosa.'); if (m.luz < 62) avisos.push('Salió oscura. Con más luz se ven mejor el color y los detalles.'); if (m.nitidez < 14) avisos.push('Parece movida o fuera de foco. Conviene sacarla de nuevo.');
  const c = achicar(im, LADO), blob = await guardar(c), mini = achicar(c, 420).toDataURL('image/jpeg', .8); im.close?.(); return { blob, w: c.width, h: c.height, mini, avisos };
}
/** recorta la foto en proporción 3:4, como se ve en la tienda. dx y dy van de -1 a 1; zoom, de 1 para arriba */
export async function encuadrar(blob, { dx = 0, dy = 0, zoom = 1 } = {}) {
  const im = await abrir(blob), [w, h] = medida(im), k = Math.min(w / 3, h / 4) / zoom, aw = 3 * k, ah = 4 * k, x = (w - aw) / 2 * (1 + dx), y = (h - ah) / 2 * (1 + dy), s = Math.min(1, 1100 / ah), c = lienzo(Math.round(aw * s), Math.round(ah * s)), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(im, x, y, aw, ah, 0, 0, c.width, c.height); im.close?.(); return { blob: await guardar(c, .84), mini: achicar(c, 420).toDataURL('image/jpeg', .8) };
}
