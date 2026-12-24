// Las cuentas: quién puede entrar, con su correo y su contraseña. Las verifica Firebase, de Google.
// La llave de GitHub, con la que se guarda la ropa, está en su base de datos y sólo la pueden leer los correos habilitados (cuentas/firestore.rules).
import { Falla, LOCAL, sesion, recordar } from './nube.js?v=099511a9';
export const PROYECTO = 'empilchados-acceso', WEB = 'AIzaSyCrxhqeDlLuH1isSPkOBBByz-DApvFZSfk';                                                                   // el proyecto de Firebase y su clave web, que es pública: sólo dice a qué proyecto se le habla
const ID = LOCAL ? '/identidad' : 'https://identitytoolkit.googleapis.com', FICHA = LOCAL ? '/identidad' : 'https://securetoken.googleapis.com', BASE = `${LOCAL ? '/base' : 'https://firestore.googleapis.com'}/v1/projects/${LOCAL ? 'ensayo' : PROYECTO}/databases/(default)/documents/`;
let ficha = null, hasta = 0, pidiendo = null;                                                           // dura una hora; se pide otra con lo que quedó guardado al entrar

async function llamar(url, { met = 'POST', cuerpo, cabezas = {} } = {}) {
  let r; try { r = await fetch(url, { method: met, cache: 'no-store', headers: { ...(cuerpo ? { 'Content-Type': 'application/json' } : {}), ...cabezas }, body: cuerpo && (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)), signal: AbortSignal.timeout(20000) }); } catch { throw new Falla('red'); }
  const j = await r.json().catch(() => ({})); if (r.ok) return j;
  const m = String(j.error?.message || j.error?.status || ''); throw new Falla(r.status >= 500 ? 'red' : /TOO_MANY/.test(m) || r.status === 429 ? 'intentos' : 'cuenta', r.status, m);
}
const cuenta = (que, cuerpo, cabezas) => llamar(`${ID}/v1/accounts:${que}?key=${WEB}`, { cuerpo, cabezas });
const tomar = (id, dura) => { ficha = id; hasta = Date.now() + (+dura - 120) * 1000; };
async function pedirFicha() {
  if (ficha && Date.now() < hasta) return ficha; const s = sesion(); if (!s?.r) throw new Falla('sesion');
  return (pidiendo ||= (async () => {
    let j; try { j = await llamar(`${FICHA}/v1/token?key=${WEB}`, { cuerpo: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: s.r }).toString(), cabezas: { 'Content-Type': 'application/x-www-form-urlencoded' } }); }
    catch (e) { throw e.tipo === 'cuenta' ? new Falla('sesion', e.codigo, e.message) : e; }                       // cambió la contraseña, o se borró la cuenta
    tomar(j.id_token, j.expires_in); if (sesion()?.u === s.u && j.refresh_token !== s.r) recordar({ ...sesion(), r: j.refresh_token }); return ficha;
  })().finally(() => { pidiendo = null; }));
}
const base = async (met, ruta, campos) => llamar(BASE + ruta, { met, cuerpo: campos && { fields: campos }, cabezas: { Authorization: 'Bearer ' + await pedirFicha() } });

export const limpio = (c) => c.trim().toLowerCase(), pareceCorreo = (c) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c);
/** la llave de GitHub, y si esta cuenta es la que administra */
async function permisos() {
  const [l, a] = await Promise.all([base('GET', 'privado/llave').catch((e) => { if (e.codigo === 404) return null; throw e.codigo === 403 ? new Falla('nohabilitado', 403) : e; }), base('GET', 'cuentas?pageSize=1').then(() => true, (e) => { if (e.codigo === 403) return false; throw e; })]);
  return { t: l?.fields?.t?.stringValue || '', hasta: l?.fields?.hasta?.stringValue || '', admin: a };
}
export async function entrar(correo, clave) {
  const j = await cuenta('signInWithPassword', { email: limpio(correo), password: clave, returnSecureToken: true }); tomar(j.idToken, j.expiresIn);
  try { recordar({ ...await permisos(), r: j.refreshToken, u: j.localId, correo: limpio(correo) }); } catch (e) { ficha = null; throw e; }
}
/** ¿sigue habilitada? Trae también la llave, por si se renovó. Devuelve si cambió */
export async function revisarAcceso() { const s = sesion(), p = await permisos(); if (!s || sesion()?.u !== s.u) return false; const cambio = p.t !== s.t; if (cambio || p.admin !== s.admin || p.hasta !== s.hasta) recordar({ ...sesion(), ...p }); return cambio; }
export async function olvido(correo) { try { await cuenta('sendOobCode', { requestType: 'PASSWORD_RESET', email: limpio(correo) }, { 'X-Firebase-Locale': 'es' }); } catch (e) { if (!/EMAIL_NOT_FOUND/.test(e.message)) throw e; } }       // no se dice si ese correo tiene cuenta

// ---------- lo que hace quien administra ----------
export async function listar() { const j = await base('GET', 'cuentas?pageSize=100'); return (j.documents || []).map((d) => ({ u: d.name.split('/').pop(), correo: d.fields.correo?.stringValue || '', activa: !!d.fields.activa?.booleanValue })).sort((a, b) => a.correo.localeCompare(b.correo)); }
export const habilitar = (u, correo, activa) => base('PATCH', 'cuentas/' + u, { correo: { stringValue: correo }, activa: { booleanValue: activa } });
export async function sumar(correo, clave) {
  const d = { email: limpio(correo), password: clave, returnSecureToken: true }; let j;
  try { j = await cuenta('signUp', d); } catch (e) { if (!/EMAIL_EXISTS/.test(e.message)) throw e; try { j = await cuenta('signInWithPassword', d); } catch (x) { throw x.tipo === 'cuenta' ? new Falla('existe') : x; } }      // si se cortó a la mitad, la segunda vez termina
  await habilitar(j.localId, d.email, true);
}
export async function guardarLlave(t, dia) { await base('PATCH', 'privado/llave', { t: { stringValue: t }, hasta: { stringValue: dia } }); recordar({ ...sesion(), t, hasta: dia }); }
export const olvidarFicha = () => { ficha = null; };
