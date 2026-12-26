// Las pantallas para entrar: iniciar sesión, "olvidé mi contraseña" y, para quien administra, las cuentas habilitadas y la conexión con GitHub.
import { PAGINA, DUENO, REPO, Falla, pedir, sesion, entro, refrescar, enviar } from './nube.js?v=b4318b90';
import { $, app, esc, PANTALLAS, HACER, mostrar, ir, tope, marcha, falta, preguntar, cartel, problema, conBoton } from './comun.js?v=b4318b90';
import { entrar, olvido, listar, habilitar, sumar, guardarLlave, pareceCorreo, limpio } from './cuentas.js?v=b4318b90';

const quePaso = (e) => ({ intentos: 'Hubo demasiados intentos. Esperá unos minutos y probá de nuevo.', nohabilitado: 'Ese correo no está habilitado.', existe: 'Ese correo ya tenía una cuenta, con otra contraseña. Borrala en Firebase y probá de nuevo.' })[e.tipo] || (e.tipo !== 'cuenta' ? problema(e) : /INVALID_EMAIL|MISSING_EMAIL/.test(e.message) ? 'Ese correo no está bien escrito.' : /WEAK_PASSWORD/.test(e.message) ? 'Esa contraseña es muy corta.' : /DISABLED/.test(e.message) ? 'Ese correo no está habilitado.' : /INVALID_LOGIN|INVALID_PASSWORD|EMAIL_NOT_FOUND/.test(e.message) ? 'El correo o la contraseña no son correctos.' : 'No se pudo. Probá de nuevo en un rato.');
const campoCorreo = (v = '', auto = 'username') => `<label class="campo"><span>Correo</span><input type="email" name="correo" inputmode="email" autocomplete="${auto}" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(v)}"></label>`;
const marco = (h) => { app.innerHTML = `<div class="entrada"><img src="${PAGINA}img/logo.svg" alt="Empilchados" width="1003" height="410">${h}</div>`; };
let escrito = '';

// ---------- iniciar sesión ----------
PANTALLAS.entrar = (x) => {
  marco(`<h1 tabindex="-1">Iniciar sesión</h1><form novalidate>${campoCorreo(escrito)}<label class="campo"><span>Contraseña</span><input type="password" name="clave" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go"></label><button type="button" class="enlace ver" aria-pressed="false">Mostrar contraseña</button><p class="malo" role="alert">${esc(x.aviso || '')}</p><button class="boton">Entrar</button></form><button type="button" class="enlace olvide">Olvidé mi contraseña</button><a class="enlace" href="${PAGINA}">Volver a la tienda</a>`);
  const c = $('[name=correo]', app), i = $('[name=clave]', app), b = $('.boton', app), m = $('.malo', app), ver = $('.ver', app);
  ver.onclick = () => { const v = i.type === 'password'; i.type = v ? 'text' : 'password'; ver.textContent = v ? 'Ocultar contraseña' : 'Mostrar contraseña'; ver.setAttribute('aria-pressed', v); };
  $('.olvide', app).onclick = () => { escrito = c.value.trim(); mostrar({ p: 'olvide' }); };
  $('form', app).onsubmit = async (e) => {
    e.preventDefault(); if (b.disabled) return; if (!pareceCorreo(limpio(c.value))) { m.textContent = c.value.trim() ? 'Ese correo no está bien escrito.' : 'Escribí tu correo.'; return c.focus(); } if (!i.value) { m.textContent = 'Escribí la contraseña.'; return i.focus(); }
    m.textContent = ''; b.disabled = true; b.textContent = 'Entrando'; escrito = c.value.trim();
    try { await entrar(c.value, i.value); await alEntrar(); } catch (x) { if (!x.tipo) console.error(x); m.textContent = quePaso(x); } finally { if (b.isConnected) { b.disabled = false; b.textContent = 'Entrar'; } }
  };
  return {};
};
/** ya hay sesión: a la ropa, o a conectar GitHub si todavía falta */
export async function alEntrar() { if (entro()) return HACER['de-nuevo'](); if (sesion()?.admin) return mostrar({ p: 'cuentas' }); throw new Falla('sinllave'); }

PANTALLAS.olvide = () => {
  marco(`<h1 tabindex="-1">Olvidé mi contraseña</h1><p class="pide">Escribí tu correo y te mandamos un mensaje para elegir otra.</p><form novalidate>${campoCorreo(escrito)}<p class="malo" role="alert"></p><button class="boton">Mandar el mensaje</button></form><button type="button" class="enlace vuelve">Volver a iniciar sesión</button>`);
  const c = $('input', app), m = $('.malo', app); $('.vuelve', app).onclick = () => { if (c.value.trim()) escrito = c.value.trim(); mostrar({ p: 'entrar' }); };
  $('form', app).onsubmit = (e) => { e.preventDefault(); if (!pareceCorreo(limpio(c.value))) { m.textContent = c.value.trim() ? 'Ese correo no está bien escrito.' : 'Escribí tu correo.'; return c.focus(); } m.textContent = ''; escrito = c.value.trim();
    conBoton($('.boton', app), 'Mandando', async () => { try { await olvido(c.value); } catch (x) { m.textContent = quePaso(x); return; } $('.pide', app).remove(); $('form', app).outerHTML = `<p class="mandado" role="status">Si <b>${esc(limpio(escrito))}</b> está habilitado, en unos minutos le llega el mensaje. Si no aparece, mirá en la carpeta de spam.</p>`; }); };
  return {};
};

// ---------- las cuentas (sólo quien administra) ----------
const DIAS = 365, NUEVA = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({ name: 'Empilchados celular', description: 'Para que el local cambie su ropa desde el celular', target_name: DUENO, expires_in: DIAS, contents: 'write', actions: 'read' });                                            // más de 365 GitHub no acepta, y pone 30
const enFecha = (dias) => { const h = new Date(Date.now() + dias * 864e5); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`; };
const PALABRAS = 'abrigo alero algodon almendra ancla anillo arena arroyo avion bahia balcon banco barco barrio bolsillo bosque botella boton brillo bronce brujula cabana cactus cadena calle camino campana campera canasta cancha canela canto capucha carbon carpa carreta cascada castillo cebolla cereza cielo cinta ciruela ciudad cobre cocina colina collar columna cometa copa coral corcho corona cosecha costura cristal cuaderno cuadro cubierta cuchara cuero cumbre delta desierto diamante dibujo domingo dorado durazno enero escalera escudo esmeralda espejo espiga esquina estrella estufa fabrica farol febrero feria flauta flecha flota fogata fresa frontera fuente galope ganso garza gaviota girasol globo gorra granate granito grillo guante guitarra helado hilo hormiga hornero horno humo isla jardin jazmin jinete kiosco ladera ladrillo laguna lampara lana lapiz laurel lechuza lenteja leopardo limon linterna llanura lluvia lobo loma lona lunes madera maleta mango manta manzana mapa marea marfil marmol martes martillo mate melon menta mercado metal miel molino moneda montana mora mosaico motor muelle musgo naranja nieve nogal nube nuez oasis oceano olivo onda otono oveja palmera paloma pampa panal pandero pantalon papel paraguas parque pastel patio pera percha perfume perla piano piedra pileta pimienta pincel pino pintura piramide pista plata playa plaza pluma polera pomelo portal pradera primavera puente puerto quinta radio rambla rampa raqueta rayo reloj remera remo rincon rio roble rocio romero ruta sabado salto sandia sauce selva semilla sendero sierra silla sol sombra sombrero sur taller tambor tejado telar templo tigre timbre toldo torre tostada tren trigo trineo trompeta tulipan tunel uva valija valle vapor velero ventana verano verde viento viernes violeta vivero volcan zafiro zapato zorro'.split(' ');
const azar = (n) => { const t = Math.floor(0x100000000 / n) * n; let v; do v = crypto.getRandomValues(new Uint32Array(1))[0]; while (v >= t); return v % n; };
const inventar = () => { const l = new Set(); while (l.size < 4) l.add(PALABRAS[azar(PALABRAS.length)]); return [...l].join(' ') + ' ' + (10 + azar(90)); };

/** ¿sirve esta llave? Devuelve el problema, o '' si está bien */
async function revisar(t) {
  if (/^gh[pousr]_/.test(t)) return 'Esa llave abre todo tu GitHub. Hace falta una de las nuevas, que sirva sólo para esta web: usá el botón de arriba.'; if (!/^github_pat_\w{8,}$/.test(t)) return 'Eso no parece una llave de GitHub. Empieza con github_pat_ y es larga.';
  try { await pedir('GET', '', null, { con: t }); } catch (e) { return e.codigo === 401 ? 'GitHub no la reconoce. Copiala de nuevo, entera.' : problema(e); }
  try { await pedir('POST', '/git/blobs', { content: 'prueba', encoding: 'utf-8' }, { con: t }); } catch (e) { return e.tipo === 'red' ? problema(e) : `No puede guardar en ${REPO}. Fijate que esté marcado en "Only select repositories" y que "Contents" diga "Read and write".`; }
  try { await pedir('POST', '/git/refs', { ref: 'refs/heads/no-existe', sha: '0'.repeat(40) }, { con: t, casa: `/repos/${DUENO}/demos` }); } catch (e) { if (e.codigo === 422) return 'Esta llave también puede tocar tus otras webs. Hacé otra marcando sólo ' + REPO + '.'; if (e.tipo === 'red') return problema(e); }        // el pedido está mal a propósito: nunca crea nada, sólo muestra si tendría permiso
  return '';
}
const enPalabras = (d) => new Date(d + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
PANTALLAS.cuentas = () => {
  const s = sesion(); if (!s?.admin) { queueMicrotask(() => ir('casa', {}, true)); return {}; }
  app.innerHTML = `${marcha.lista ? tope('Tu ropa') : `<header class="tope"><img src="${PAGINA}img/logo-blanco.svg" alt="Empilchados" width="1003" height="410"></header>`}<div class="cuerpo"><h1 tabindex="-1">${s.t ? 'Cuentas' : 'Falta conectar GitHub'}</h1>${s.t ? `
  <section><h2>Quién puede entrar</h2><ul class="filas cuentas"><li class="fila"><div><b>${esc(s.correo)}</b><span class="chica">Vos, con permiso para habilitar a otros</span></div></li></ul><p class="chica lista-dice" role="status">Buscando las demás</p></section>
  <section><h2>Habilitar un correo</h2><form novalidate class="nueva">${campoCorreo('', 'off')}<label class="campo"><span>Contraseña</span><input type="text" name="clave" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label><button type="button" class="enlace inventa">Inventar una</button><p class="malo" role="alert"></p><button class="boton">Habilitar</button></form></section>` : ''}
  <section class="github"></section>${s.t ? '' : '<p class="pie-casa"><button type="button" class="enlace" data-hace="salir">Cerrar sesión</button></p>'}</div>`;
  const github = (abierto) => { const g = $('.github', app), d = sesion(); g.innerHTML = (s.t ? '<h2>Conexión con GitHub</h2>' : '') + (d.t && !abierto ? `<p>Conectada. Vence el ${enPalabras(d.hasta)}.</p><button type="button" class="enlace renueva">Renovarla</button>` : `<p>Ahí se guardan los cambios de la ropa. Se hace una vez por año y sirve para todas las cuentas.</p>
  <ol class="pasos"><li><h3>Creá la llave en GitHub</h3><p>Se abre con casi todo completo. En "Repository access" elegí "Only select repositories" y marcá ${REPO}. Después tocá "Generate token" y copiala.</p><a class="boton claro" href="${NUEVA}" target="_blank" rel="noopener">Abrir GitHub</a></li>
  <li><h3>Pegala acá</h3><input type="password" id="t" aria-label="La llave de GitHub" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" style="margin-top:12px"><label class="campo" style="margin-top:18px"><span>Vence el</span><input type="date" id="vence" value="${enFecha(DIAS)}" min="${enFecha(1)}" max="${enFecha(DIAS + 1)}"><p class="chica">Tiene que ser la fecha que dice GitHub en "Expiration".</p></label><p class="malo" role="alert"></p><button type="button" class="boton" id="conectar">Conectar</button></li></ol>`);
    if (d.t && !abierto) { $('.renueva', g).onclick = () => github(true); return; }
    $('#conectar').onclick = (e) => conBoton(e.currentTarget, 'Revisando', async () => { const t = $('#t'), q = $('.malo', g), v = t.value.trim(), dia = $('#vence').value, x = !v ? 'Falta pegar la llave.' : !dia || dia < enFecha(0) || dia > enFecha(DIAS + 1) ? 'Revisá la fecha en que vence: tiene que ser la de GitHub.' : await revisar(v); q.textContent = x; if (x) return;
      try { await guardarLlave(v, dia); } catch (y) { q.textContent = quePaso(y); return; } t.value = ''; if (!marcha.lista) return HACER['de-nuevo'](); github(); cartel('Conectada.'); refrescar().then(enviar).catch(() => {}); }); };
  github(); if (!s.t) return {};                                                                          // primero se conecta; después se habilita a otros
  const ul = $('.cuentas', app), dice = $('.lista-dice', app), f = $('.nueva', app), c = $('[name=correo]', f), k = $('[name=clave]', f), m = $('.malo', f);
  const pintar = async () => { let l; try { l = await listar(); } catch (e) { dice.textContent = quePaso(e); return; } if (!ul.isConnected) return; dice.textContent = '';
    ul.replaceChildren(ul.firstElementChild, ...l.map((x) => { const li = document.createElement('li'); li.className = 'fila'; li.innerHTML = `<div><b>${esc(x.correo)}</b><span class="chica">${x.activa ? 'Puede entrar' : 'Sin acceso'}</span></div><button type="button" class="enlace">${x.activa ? 'Quitar' : 'Habilitar'}</button>`;
      $('button', li).onclick = async (e) => { const b = e.currentTarget; if (x.activa && !await preguntar('¿Quitarle el acceso?', `${esc(x.correo)} deja de poder entrar. Lo podés habilitar de nuevo cuando quieras.`, 'Quitar')) return; conBoton(b, 'Guardando', async () => { try { await habilitar(x.u, x.correo, !x.activa); } catch (y) { cartel(quePaso(y)); return; } await pintar(); }); }; return li; })); };
  $('.inventa', f).onclick = () => { k.value = inventar(); m.textContent = ''; };
  f.onsubmit = (e) => { e.preventDefault(); m.textContent = limpio(c.value) === s.correo ? 'Ese es tu correo: ya podés entrar. Acá va el de otra persona.' : !pareceCorreo(limpio(c.value)) ? 'Falta el correo, o no está bien escrito.' : k.value.length < 8 ? 'La contraseña tiene que tener 8 letras o números, por lo menos.' : ''; if (m.textContent) return;
    conBoton($('.boton', f), 'Habilitando', async () => { try { await sumar(c.value, k.value); } catch (x) { m.textContent = quePaso(x); return; } cartel(`Listo. ${limpio(c.value)} ya puede entrar.`); c.value = k.value = ''; await pintar(); }); };
  pintar(); return {};
};
HACER.cuentas = () => ir('cuentas');
