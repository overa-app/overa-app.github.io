// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: gray; icon-glyph: sf:wand.and.stars;
// App de gastos para Scriptable (iPhone). Abre la app a pantalla completa.
// Lee los datos de iCloud Drive > Scriptable > Gastos y guarda ahí tus cambios (ajustes.json).
// El botón «↻ Actualizar» de la app descarga los bancos desde el propio iPhone (módulo Banco.js).
//
// Qué abre (Banco.modoInicio): la app; la bienvenida la primera vez (sin movimientos.json, o a medias); o los datos de
// ejemplo, si hay Gastos/demo/activo.json (van en Gastos/demo/, nunca con los tuyos). Protocolo app ↔ Gastos.js: los
// mensajes gastos://… de la app se interceptan en shouldAllowRequest; las respuestas vuelven con window.respuesta(id, datos).
// Lo nuevo de la bienvenida y del ejemplo lo resuelve Banco.atender(), el mismo código que usan las pruebas.

// Fase 3: la clave, la lista de bancos, la autorización y la vuelta del banco van a Enable Banking de verdad (Banco.atender
// con ctx.real). La vuelta llega por la página puente (scriptable:///run/Gastos?code=…&state=… → args.queryParameters) o con
// «Pegar enlace». El banco simulado de la Fase 2 solo existe en la copia de prueba y solo si hay «<carpeta>/simular.json».

// INSTANCIA: «Gastos» (la de verdad) o «Gastos Prueba» (copia aislada: otra carpeta, otro llavero, otro widget).
// prueba/generar.js cambia SOLO este bloque (es el mismo en Gastos.js, Banco.js y Presupuesto.js). No lo edites a mano.
// >>> INSTANCIA
const INST = Object.assign({nombre: "Overa", carpeta: "Overa", modulo: "OveraApp/actual/Banco", widgetScript: "Overa", llavero: "overa_clave", widget: "Overa/presupuesto.json", slug: "overa", prueba: false}, (() => { try { const x = globalThis.__overa_inst; return x && typeof x === "object" ? x : {}; } catch (e) { return {}; } })());
// <<< INSTANCIA

const fm = FileManager.iCloud();
const raiz = fm.documentsDirectory();
const dir = fm.joinPath(raiz, INST.carpeta);
// r32 · CANAL32: con el código en su propia carpeta (instancias que se actualizan solas: INST.modulo «XApp/actual/Banco»), app.html está ahí
const CANAL32 = true;
const COD32 = INST.modulo.indexOf("/") >= 0 ? INST.modulo.slice(0, INST.modulo.lastIndexOf("/")) : null;
const rutaHtml = CANAL32 && COD32 ? fm.joinPath(raiz, COD32 + "/app.html") : fm.joinPath(dir, "app.html");
// r26b · cronómetro: cuánto tarda cada paso al abrir, para «Enviar diagnóstico» (solo la hora, milisegundos y recuentos: ni nombres,
// ni importes, ni cuentas). Se guarda en el iPhone, fuera de iCloud, las últimas 20 veces. Si algo de esto falla, la app abre igual.
const CRONO = (() => {
  let g = null; try { g = globalThis.__overa_crono || null; } catch (e) {}
  const ini = Date.now(), t0 = (g && g.t0) || ini, d = new Date(ini), p2 = (x) => String(x).padStart(2, "0");
  const r = {id: ini, d: d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()) + " " + p2(d.getHours()) + ":" + p2(d.getMinutes()), v: (g && g.v) || "", l: g ? ini - t0 : null};
  let fl = null, ruta = null, ult = ini, abriendo = true;
  try { fl = FileManager.local(); ruta = fl.joinPath(fl.libraryDirectory(), INST.slug + "_tiempos.json"); } catch (e) { fl = null; }
  const lista = () => { let L = []; try { if (fl && fl.fileExists(ruta)) L = JSON.parse(fl.readString(ruta)) || []; } catch (e) {}
    if (g && g.red != null) r.red = g.red; return [...L.filter((x) => x && x.id !== r.id), r].slice(-20); };
  return {r, g, lista,
    paso(k) { if (!abriendo) return; const a = Date.now(); r[k] = (r[k] || 0) + (a - ult); ult = a; },   // lo que ha pasado desde el paso anterior se apunta en «k»
    visto() { if (abriendo) r.tot = Date.now() - t0; abriendo = false; },
    guardar() { try { if (fl) fl.writeString(ruta, JSON.stringify(lista())); } catch (e) {} }};
})();
// r29 · punto 2: nunca en blanco al abrir. Antes de nada (iCloud, leer los datos, montar la página de ~1 MB), la hoja ya se ve con el
// degradado del arranque (el primer fotograma de la animación 52b); la app se carga después en esa misma hoja y la animación sigue desde ahí.
// (En la app nativa no hace falta: tiene su pantalla de arranque. En las pruebas del lanzador tampoco.)
const TAPA29 = true;
// (la hoja de la app es una sola desde el principio: la misma que enseña la tapa)
const wv = new WebView();
let PRES29 = null;
try { if (TAPA29 && typeof __nativoPeticion !== "function" && !globalThis.__overa_prueba && !(typeof config !== "undefined" && config.runsInWidget)) {
  await wv.loadHTML('<!DOCTYPE html><html style="height:100%;background:linear-gradient(160deg,#3E8BFF,#6A4CE6)"><head><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body style="margin:0"></body></html>');
  PRES29 = wv.present(true); CRONO.paso("tapa"); } } catch (e) { PRES29 = null; }
// r29 · punto 2: lo que ya está en el iPhone no espera a iCloud más de 1,5 s (lo nuevo, si llega después, se ve la próxima vez que se abra);
// lo que no está bajado se espera siempre, como antes
const ICLOUD29 = 1500;
// iCloud: lo que se va a leer se pide todo a la vez (antes, un fichero detrás de otro). Si la carpeta solo la escribe este iPhone
// (la app se instaló sola aquí), solo se pide lo que no esté ya bajado; si el código llega desde otro equipo, se pide siempre lo último
const OTRO_EQUIPO = INST.modulo.indexOf("/") < 0;
// r30 · en el cronómetro, «sin bajar» = los que de verdad no estaban en el iPhone (antes, «por bajar» contaba los que se piden a iCloud,
// que con el código de otro equipo son siempre todos). Y solo cuenta lo de antes de verse la app (no las recargas de después)
const CRONO30 = true;
const PEGAR31 = true;
async function bajar(rutas) {
  const cuenta30 = !CRONO30 || CRONO.r.tot == null;
  if (CRONO30 && cuenta30 && CRONO.r.icb == null) CRONO.r.icb = 0;
  await Promise.all(rutas.map(async (r) => {
    if (cuenta30) CRONO.r.icn = (CRONO.r.icn || 0) + 1;
    let ya = false; try { ya = !!fm.isFileDownloaded(r); } catch (e) {}
    if (CRONO30 && cuenta30 && !ya) CRONO.r.icb++;
    if (!OTRO_EQUIPO && ya) return;
    if (cuenta30) CRONO.r.icf = (CRONO.r.icf || 0) + 1; let p = null; try { p = Promise.resolve(fm.downloadFileFromiCloud(r)).catch(() => {}); } catch (e) {}
    if (!p) return;
    if (ICLOUD29 && ya) { let tm = null; await Promise.race([p, new Promise((ok) => { try { tm = Timer.schedule(ICLOUD29, false, () => { CRONO.r.ict = (CRONO.r.ict || 0) + 1; ok(); }); } catch (e) { ok(); } })]); try { if (tm) tm.invalidate(); } catch (e) {} }
    else await p; }));
}
const rutasDatos = () => { const o = [];
  for (const c of [INST.carpeta, INST.carpeta + "/banco", INST.carpeta + "/demo"]) { const d = fm.joinPath(raiz, c); if (!fm.fileExists(d)) continue;
    for (const n of fm.listContents(d)) if (n.endsWith(".json")) o.push(fm.joinPath(d, n)); }
  return o; };
// (el módulo: si no se pide, el iPhone puede usar uno antiguo; va en la misma tanda que los datos y el app.html)
let PRIMERA = null;
try { PRIMERA = bajar([fm.joinPath(raiz, INST.modulo + ".js"), rutaHtml, ...rutasDatos()]); await PRIMERA; } catch (e) {}
CRONO.paso("ic");
const Banco = importModule(INST.modulo);
// r32b · el módulo no ve lo que puso el lanzador (importModule no comparte globalThis): se le pasa la instancia
try { if (Banco.fijarInstancia) Banco.fijarInstancia(INST, typeof INST_CANAL === "object" ? INST_CANAL : null); } catch (e) {}
const esMovs = (r) => /(^|\/)movimientos\.json$/.test(r);

async function leer(nombre, defecto) {
  const ruta = fm.joinPath(dir, nombre);
  if (!fm.fileExists(ruta)) return defecto;
  try { const d = JSON.parse(fm.readString(ruta)); return esMovs(ruta) ? Banco.conHora(fm, ruta, d) : d; } catch (e) { return defecto; }
}
// el «disco» que usa Banco.atender(): rutas desde la carpeta de Scriptable («Gastos/ajustes.json», «presupuesto.json»)
const ruta = (r) => fm.joinPath(raiz, r);
const disco = {
  leer(r, d) { const x = ruta(r); if (!fm.fileExists(x)) return d; try { const o = JSON.parse(fm.readString(x)); return esMovs(x) ? Banco.conHora(fm, x, o) : o; } catch (e) { return d; } },
  // r26b · lo que no ha cambiado no se vuelve a escribir (cada escritura es una subida a iCloud)
  escribir(r, datos) { const x = ruta(r), c = x.slice(0, x.lastIndexOf("/")); if (!fm.fileExists(c)) fm.createDirectory(c, true);
    if (esMovs(x)) Banco.guardarMovs(fm, x, datos); else Banco.escribirSiCambia(fm, x, JSON.stringify(datos)); },
  borrar(r) { const x = ruta(r); if (fm.fileExists(x)) fm.remove(x); if (esMovs(x)) { const h = x.replace(/\.json$/, ".hora.json"); if (fm.fileExists(h)) fm.remove(h); } },
  existe(r) { return fm.fileExists(ruta(r)); },
};
// baja de iCloud lo que se va a leer sin esperar (ajustes, configuración y datos de ejemplo). La primera vez ya está pedido arriba
async function bajarTodo() {
  if (PRIMERA) { const p = PRIMERA; PRIMERA = null; await p; return; }
  await bajar([rutaHtml, ...rutasDatos()]);
}

// registro de fallos de los bancos (no se enseña en la app): Gastos/registro_errores.txt, lo último arriba, máx. 300 líneas
function registrar(errores) {
  if (!errores || !errores.length) return;
  try {
    const ruta = fm.joinPath(dir, "registro_errores.txt"), ahora = new Date().toISOString().replace("T", " ").slice(0, 16);
    const antes = fm.fileExists(ruta) ? fm.readString(ruta).split("\n") : [];
    fm.writeString(ruta, [...errores.map((x) => ahora + "  " + x), ...antes].slice(0, 300).join("\n"));
  } catch (e) { console.error(e); }
}
const rutaWidget = fm.joinPath(fm.documentsDirectory(), INST.widget);
// el banco simulado (Fase 2): solo en la copia de prueba y solo si existe <carpeta>/simular.json (para ensayar sin bancos)
const SIMULAR = INST.prueba && fm.fileExists(fm.joinPath(dir, "simular.json"));
// lo que Banco.atender necesita del iPhone para hablar con Enable Banking (ver «Enable Banking de verdad» en Banco.js)
const LLAVE_NUEVA = INST.llavero + "_nueva";
const real = {
  http: async (metodo, url, cabeceras, cuerpo) => {
    const req = new Request(url); req.method = metodo; req.headers = cabeceras || {}; req.timeoutInterval = 60;
    if (cuerpo != null) req.body = cuerpo;
    const texto = await req.loadString();
    return {status: (req.response || {}).statusCode || 0, texto};
  },
  llavero: {
    leer: () => Keychain.contains(INST.llavero) ? Keychain.get(INST.llavero) : null,
    guardar: (pem) => Keychain.set(INST.llavero, pem),
    leerNueva: () => Keychain.contains(LLAVE_NUEVA) ? Keychain.get(LLAVE_NUEVA) : null,
    guardarNueva: (pem) => Keychain.set(LLAVE_NUEVA, pem),
    borrarNueva: () => { if (Keychain.contains(LLAVE_NUEVA)) Keychain.remove(LLAVE_NUEVA); },
  },
  // el selector de Archivos: el .pem que se descargó al registrar la aplicación (Archivos › Descargas)
  async elegirArchivo() {
    let r; try { r = await DocumentPicker.openFile(); } catch (e) { return null; }   // cancelado
    if (!r) return null;
    const fl = FileManager.local(); let texto = "";
    try { texto = fl.readString(r) || ""; } catch (e) { try { const d = fl.read(r); texto = d ? d.toRawString() : ""; } catch (e2) {} }
    return {nombre: r.split("/").pop(), texto};
  },
  // r31 · PEGAR31: el enlace copiado en Safari puede estar como dirección (URL) y no como texto: se mira primero como texto y, si no hay, lo que haya
  pegar: () => { if (!PEGAR31) return Pasteboard.paste() || ""; let t = null; try { t = Pasteboard.pasteString(); } catch (e) {}
    if (!t) { try { const x = Pasteboard.paste(); t = typeof x === "string" ? x : x != null && typeof x !== "object" ? String(x) : null; } catch (e) {} } return t || ""; },
  uuid: () => UUID.string(),
  idioma: (() => { try { return /^en/i.test(Device.language()) ? "en" : "es"; } catch (e) { return "es"; } })(),
};

// Lo mismo que muestra el widget: se guarda en presupuesto.json para que el widget
// enseñe al momento los presupuestos y cambios hechos en la app. (Datos de ejemplo: en Gastos/demo/presupuesto.json)
let modo = "app";
function guardarWidget(datos, aj) {
  if (modo === "demo") { Banco.guardarWidgetFs(disco, datos, aj); return; }
  if (!datos) return;
  try { Banco.escribirSiCambia(fm, rutaWidget, JSON.stringify(Banco.calcular(datos, aj))); } catch (e) { console.error(e); }
}

// r26b · el lanzador (el script instalado en Scriptable) es lo único que no se actualiza solo. Si la versión trae uno nuevo
// («Lanzador.js», con su sha256 en version.json como los demás ficheros), la app lo cambia así: comprueba el sha256; lo prueba en este
// iPhone (tiene que cargar y ver la versión instalada, sin abrir nada); guarda el de antes (OveraApp/lanzador_anterior.js); lo escribe
// y lo vuelve a leer. Si algo no cuadra, se queda el de antes. Y si el nuevo fallara al abrir, él mismo abre con el guardado.
async function ponerLanzador() {
  try {
    if (OTRO_EQUIPO || config.runsInWidget) return;
    const cod = fm.joinPath(raiz, INST.modulo.slice(0, INST.modulo.lastIndexOf("/"))), rN = fm.joinPath(cod, "Lanzador.js"), rV = fm.joinPath(cod, "version.json");
    if (!fm.fileExists(rN) || !fm.fileExists(rV)) return;
    const a = (JSON.parse(fm.readString(rV)).archivos || {})["Lanzador.js"]; if (!a) return;
    let nuevo = fm.readString(rN); if (nuevo.length !== a.caracteres || Banco.hex(Banco.sha256(Banco.utf8(nuevo))) !== a.sha256) return;
    // r32 · el lanzador de la instancia (INST.nombre: también si se ha abierto desde un script que solo lo llama) y su bloque LOCAL (lo propio
    // de esta instalación: carpetas, llavero, canal) se conserva: lo que viene de la web lleva el bloque vacío y su sha256 se ha comprobado antes
    const rM = fm.joinPath(raiz, (CANAL32 ? INST.nombre : Script.name()) + ".js"); if (!fm.fileExists(rM)) return;
    const mio = fm.readString(rM), RL = /\/\/ >>> LOCAL\n[\s\S]*?\n\/\/ <<< LOCAL/, loc = CANAL32 ? RL.exec(mio) : null;
    if (loc && RL.test(nuevo)) nuevo = nuevo.replace(RL, () => loc[0]);
    if (mio === nuevo) return;
    const num = (x) => +((/^const LANZADOR = (\d+);/m.exec(x) || [])[1] || 0);
    if (!num(mio) || num(nuevo) <= num(mio)) return;   // solo sobre un lanzador de Overa, y solo hacia delante
    const AF = Object.getPrototypeOf(async function () {}).constructor, P = {};
    globalThis.__overa_prueba = P; try { await new AF(nuevo)(); } finally { try { delete globalThis.__overa_prueba; } catch (e) { globalThis.__overa_prueba = null; } }
    if (P.ok !== num(nuevo) || !P.actual) return;
    fm.writeString(fm.joinPath(raiz, INST.modulo.split("/")[0] + "/lanzador_anterior.js"), mio);
    fm.writeString(rM, nuevo);
    if (fm.readString(rM) !== nuevo) { fm.writeString(rM, mio); registrar(["lanzador: no se ha podido cambiar; se queda el de antes"]); }
  } catch (e) { try { registrar(["lanzador: " + String((e && e.message) || e)]); } catch (e2) {} }
}

let eventosAlCargar = null;   // avisos para la app nada más abrirse (Fase 3: la vuelta del banco con code y state)
// r24 · Hogar: el buzón cifrado con los totales de cada mes de la pareja (red, llavero y azar del iPhone; ver Banco.js › Hogar)
const HOG = Banco.hogarHost ? Banco.hogarHost() : null;
let hogarQR = null;   // el código del QR escaneado con la cámara (scriptable:///run/Gastos?hogar=…)
const HOG_SES = String(Date.now());   // r26 · una «sesión» por cada vez que se abre la app (para los avisos del hogar: se ven una vez)
const hogarEst = () => { try { return Banco.hogarEstado(disco, HOG, HOG_SES); } catch (e) { return {vinculado: false}; } };
let pintadas28 = 0;   // r28 · 13b: la animación de arranque solo sale la primera vez que se pinta (al abrir), no en las recargas
// y solo al abrir «en frío»: si la app se abrió hace menos de 5 min (volvía de segundo plano, o vuelve del banco), tampoco
const ARRANQUE28 = true;   // r28b · 13b: en Scriptable cerrar la app termina el script: cada apertura es «en frío» (al volver de segundo plano no se recarga y no sale)
let LIMPIA29 = true, VUELTA29 = false;
async function paginaHtml() {
  await bajarTodo();
  if (LIMPIA29) { LIMPIA29 = false; try { if (!VUELTA29 && Banco.limpiaAlta29) Banco.limpiaAlta29(disco); } catch (e) {} }   // r29 · un alta de la clave a medias no se retoma al abrir
  modo = Banco.modoDe(disco);
  const r = Banco.rutasDatos(disco);
  const sinCarpeta = (x) => x.startsWith(INST.carpeta + "/") ? x.slice(INST.carpeta.length + 1) : x;
  const datos = await leer(sinCarpeta(r.movs), null);
  const ajustes = await leer(sinCarpeta(r.aj), {});
  const hogar = r.hogar ? await leer(sinCarpeta(r.hogar), null) : null;   // r20 · totales de la pareja (si los hay)
  guardarWidget(datos, ajustes);
  CRONO.paso("le");
  const seguro = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
  let idioma = "es"; try { idioma = /^en/i.test(Device.language()) ? "en" : "es"; } catch (e) {}
  // en la app, lo mismo de siempre; en la bienvenida y en el ejemplo, además el modo y el idioma del iPhone
  // (la copia de prueba, además, sus nombres: el script del widget; la vuelta del banco, su aviso «conexion»)
  // (sin vincular no se añade nada: la página es la de siempre)
  const he = modo === "app" && HOG ? hogarEst() : {vinculado: false};
  const hg = modo === "app" ? (he.vinculado || he.aviso || he.desvinculo ? `window.HOGAR_EST=${seguro(he)};` : "") + (hogarQR ? `window.HOGAR_QR=${seguro(hogarQR)};` : "") : "";
  hogarQR = null;
  const extra = `window.ARRANQUE=${++pintadas28 === 1 && ARRANQUE28 && !eventosAlCargar};` + hg + (modo === "app" ? "" : `window.MODO=${seguro(modo)};window.IDIOMA_IPHONE=${seguro(idioma)};`) + (eventosAlCargar ? `window.ONB_EVENTO=${seguro(eventosAlCargar)};` : "")
    + (INST.prueba ? `window.INSTANCIA=${seguro({nombre: INST.nombre, widgetScript: INST.widgetScript})};` : CANAL32 && COD32 ? `window.INSTANCIA=${seguro({widgetScript: INST.widgetScript})};` : "");
  eventosAlCargar = null;
  // (el app.html: si el lanzador ya lo ha leído al comprobar la versión, se usa ese texto la primera vez y no se lee dos veces)
  let base = null; if (CRONO.g && CRONO.g.html) { base = CRONO.g.html; CRONO.g.html = null; }
  const html = (base || fm.readString(rutaHtml)).replace("<!--DATOS-->",
    `<script>window.DATOS=${seguro(datos)};window.AJUSTES=${seguro(ajustes)};window.HOST="scriptable";${hogar ? `window.HOGAR=${seguro(hogar)};` : ""}${extra}</script>`);
  if (CRONO.r.tot == null) { CRONO.paso("pg"); CRONO.r.kb = Math.round(html.length / 1024); CRONO.r.modo = modo; }
  return {datos, html};
}

// r8 · «Another script is running in Scriptable»: al cerrar la app el script termina SIEMPRE (Script.complete en un finally) y no
// deja nada vivo: los avisos con Timer se anulan y lo que estaba a medias (una actualización, la vuelta del banco, un guardado)
// tiene como mucho ESPERA_CIERRE ms para acabar de escribir; después se corta. Si algo falla al abrir, también termina.
const VIVOS = new Set(), TIMERS = [], ESPERA_CIERRE = 4000;
let CERRADO = false;
function seguir(p) { if (p && p.then) { VIVOS.add(p); p.then(() => VIVOS.delete(p), () => VIVOS.delete(p)); } return p; }
async function cerrar() {
  CERRADO = true;
  for (const t of TIMERS.splice(0)) { try { t.invalidate(); } catch (e) {} }
  if (VIVOS.size) await Promise.race([Promise.all([...VIVOS]).catch(() => {}), new Promise((ok) => { const t = new Timer(); t.timeInterval = ESPERA_CIERRE; t.schedule(ok); TIMERS.push(t); })]);
  for (const t of TIMERS.splice(0)) { try { t.invalidate(); } catch (e) {} }
}

try {
if (!fm.fileExists(rutaHtml)) {
  // sin la app no hay nada que enseñar (sin movimientos.json ya no es un fallo: sale la bienvenida)
  const a = new Alert();
  let en = false; try { en = /^en/i.test(Device.language()); } catch (e) {}
  a.title = en ? "Gastos isn't installed yet" : "Gastos aún no está instalado";
  a.message = en ? "Install it again from the Gastos page." : "Vuelve a instalarlo desde la página de Gastos.";
  a.addAction(en ? "OK" : "Vale");
  await a.present();
} else {
  // ¿Se abre desde la página de vuelta del banco? (scriptable:///run/Gastos?code=…&state=… → args.queryParameters)
  // Si el state es el de la conexión pendiente, la app se abre ya con el banco «conectando» y, detrás, Banco.atender("vuelta")
  // hace POST /sessions y la primera descarga. Un state ajeno (otra conexión, otra instancia, una dirección vieja) se ignora.
  const qp = (typeof args !== "undefined" && args && args.queryParameters) || {};
  VUELTA29 = !!(qp.state || qp.code || qp.error);
  let vuelta = null, vueltaBanco = null;
  if (qp.state || qp.code || qp.error) {
    await bajarTodo();
    const pend = disco.leer(INST.carpeta + "/banco/conexion_pendiente.json", null);
    if (pend && qp.state && qp.state === pend.state) { vuelta = qp; vueltaBanco = pend.banco; eventosAlCargar = [{id: "conexion", datos: {banco: pend.banco, estado: "conectando"}}]; }
    else registrar(["Vuelta del banco con un state que no es el de la conexión en curso: ignorada"]);
  }
  if (qp.hogar && !qp.state) hogarQR = String(qp.hogar).slice(0, 12);
  let {datos, html} = await paginaHtml();
  // (r29: la hoja, «wv», se crea al principio del todo, para poder enseñar la tapa antes de nada)
  // r24 · lo de la pareja: se pide su buzón mientras la app se abre (3 s como mucho) y entra después, sin esperar a nada
  let cargada = null; const pagina = new Promise((ok) => { cargada = ok; });
  function leerHogar() {
    if (modo !== "app" || !HOG || !hogarEst().vinculado) return null;
    return seguir(Banco.hogarLeer(disco, HOG, 3).then(async (r) => { await pagina; if (CERRADO || !r || modo !== "app") return;
      await wv.evaluateJavaScript(`typeof hogarNuevo24==="function"&&hogarNuevo24(${JSON.stringify(r.hogar || null).replace(/</g, "\\u003c")},${JSON.stringify(hogarEst()).replace(/</g, "\\u003c")},${r.estado === "red"})`).catch(() => {}); }).catch(() => {}));
  }
  leerHogar();
  let actualizando = false;
  const avisar = (t) => wv.evaluateJavaScript(`typeof toast==="function"&&toast(${JSON.stringify(t)})`).catch(() => {});
  const responder = (id, d) => wv.evaluateJavaScript(`typeof respuesta==="function"&&respuesta(${JSON.stringify(id)},${JSON.stringify(d).replace(/</g, "\\u003c")})`).catch(() => {});
  const dondeEstoy = async () => { try { return await wv.evaluateJavaScript(`typeof estadoVista==="function"?estadoVista():JSON.stringify({tab, mes})`); } catch (e) { return null; } };
  const volverA = (donde) => wv.evaluateJavaScript(`(function(){const d=${donde};if(typeof restauraVista==="function")restauraVista(d);else{tab=d.tab;mes=d.mes;pintar();}})()`).catch(() => {});
  // vuelve a abrir la app con los datos y ajustes nuevos; si ya estabas en la app (y sigues), en la misma pantalla
  async function recargar() {
    const antes = modo, donde = antes === "app" ? await dondeEstoy() : null;
    ({datos, html} = await paginaHtml());
    await wv.loadHTML(html);
    if (donde && modo === "app") await volverA(donde);
  }

  async function actualizarBancos() {
    if (actualizando) return;
    actualizando = true;
    avisar("Actualizando bancos…");
    try {
      const tA = Date.now();
      const r = await Banco.actualizarDesdeIphone(true);   // lo lanzas tú: el banco no lo cuenta en su límite
      if (CRONO.r.act == null) { CRONO.r.act = Date.now() - tA; CRONO.r.actn = r.nuevos || 0; CRONO.guardar(); }
      // r26b · si no ha llegado nada nuevo (lo guardado es lo mismo que ya tiene la pantalla), no se le vuelve a mandar todo ni se
      // recalcula nada: solo cambia la hora de «Actualizado…». Con cualquier diferencia, como siempre
      let igual = false;
      if (modo === "app" && datos) { try { const nuevo = await leer(Banco.rutasDatos(disco).movs.slice(INST.carpeta.length + 1), null), sinHora = (x) => JSON.stringify(Object.assign({}, x, {actualizado: null}));
        if (nuevo && sinHora(nuevo) === sinHora(datos)) { igual = (await wv.evaluateJavaScript(`typeof soloHora26==="function"?soloHora26(${JSON.stringify(nuevo.actualizado || null)}):0`)) === 1; if (igual) datos = nuevo; } } catch (e) { igual = false; } }
      if (!igual) {
      // recuerda la pestaña y el mes para volver al mismo sitio tras recargar
      const donde = await dondeEstoy();
      ({datos, html} = await paginaHtml());
      // los datos nuevos entran en la pantalla abierta sin recargarla (nada se mueve); si la app es antigua, se recarga como antes
      let enSitio = 0;
      try { enSitio = await wv.evaluateJavaScript(`typeof nuevosDatos==="function"?nuevosDatos(${JSON.stringify(datos).replace(/</g, "\\u003c")}):0`); } catch (e) {}
      if (!enSitio) {
        await wv.loadHTML(html);
        if (donde) await volverA(donde);
      }
      }
      // los fallos no se enseñan en la app: se apuntan en Gastos/registro_errores.txt (solo para ti)
      registrar(r.errores || []);
      // (el banco pidió esperar —429— y no hay nada nuevo: se dice sin códigos; lo demás, como siempre)
      avisar(r.limite && r.limite.length && !r.nuevos ? "Actualizado · tu banco pide esperar para el resto" : `Actualizado · ${r.nuevos} movimientos nuevos`);
      leerHogar();   // r24 · y lo de la pareja
    } catch (e) {
      wv.evaluateJavaScript(`typeof finActualizar==="function"&&finActualizar()`).catch(() => {});
      registrar([String(e.message || e)]);   // sin avisos en pantalla: queda apuntado
    }
    actualizando = false;
  }

  // bienvenida y datos de ejemplo: Banco.atender() hace el trabajo; aquí solo se entrega el resultado a la app
  async function atender(url) {
    const id = (/[?&]id=([^&]+)/.exec(url) || [])[1];
    try {
      const o = await Banco.atender(url, disco, {simular: SIMULAR, real: SIMULAR ? null : real, hogar: HOG, hogarSes: HOG_SES, tiempos: CRONO.lista, avisar: (ev, d) => responder(ev, d)});
      registrar(o.errores || []);   // el detalle técnico, solo al registro
      if (o.real) {   // algo que Banco.atender no sabe hacer: la app recibe «no se ha podido», el detalle va al registro
        registrar(["Gastos: «" + o.real + "» no está disponible"]);
        if (id) responder(+id, {ok: false, motivo: "otro"});
        return;
      }
      if (o.resp !== undefined && id) responder(+id, o.resp);
      await entregar(o);
    } catch (e) {
      registrar([String(e.message || e)]);   // nunca un error técnico en pantalla
      if (id) responder(+id, {ok: false, motivo: "otro"});
    }
  }
  // lo que pide Banco.atender además de la respuesta: avisos, Safari, portapapeles, volver a abrir la app
  async function entregar(o) {
    // en la app (Ajustes › Bancos), un banco recién conectado trae movimientos nuevos: se vuelve a abrir con ellos y con su aviso
    const okApp = modo === "app" && (o.eventos || []).some(([, ev, d]) => ev === "conexion" && d && d.estado === "ok");
    if (okApp) { eventosAlCargar = o.eventos.map(([, ev, d]) => ({id: ev, datos: d})); await recargar(); return; }
    for (const [ms, ev, d] of o.eventos || []) if (!CERRADO) TIMERS.push(Timer.schedule(Math.max(ms, 1), false, () => { if (!CERRADO) responder(ev, d); }));
    if (o.abrir) Safari.open(o.abrir);
    if (o.copiar) Pasteboard.copyString(o.copiar);
    if (o.compartir) { try { await ShareSheet.present([o.compartir]); } catch (e) { try { Pasteboard.copyString(o.compartir); } catch (e2) {} } }   // r23 · «Enviar diagnóstico»
    if (o.recargar) await recargar();
  }
  // la vuelta del banco (ya comprobado que el state es el de la conexión pendiente): sesión, cuentas y primera descarga
  async function terminarVuelta(q) {
    try {
      const o = await Banco.atender("gastos://vuelta?" + Object.entries(q).filter(([k]) => /^(code|state|error|error_description)$/.test(k))
        .map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&"), disco, {real, avisar: (ev, d) => responder(ev, d)});
      registrar(o.errores || []);
      await entregar(o);
    } catch (e) {
      registrar([String(e.message || e)]);   // nunca un error técnico en pantalla
      const b = ((eventosAlCargar || [])[0] || {datos: {}}).datos.banco || (vueltaBanco || "");
      responder("conexion", {banco: b, estado: "error", motivo: "otro"});
    }
  }

  // La app se comunica navegando a gastos://...; aquí se intercepta.
  wv.shouldAllowRequest = (req) => {
    if (!req.url.startsWith("gastos://") && /^scriptable:/i.test(req.url)) return false;   // la app nunca abre scripts
    if (!req.url.startsWith("gastos://")) return true;
    // en la bienvenida y con los datos de ejemplo, guardar va por Banco.atender (el ejemplo se guarda aparte)
    if (modo !== "app" && req.url.startsWith("gastos://guardar")) { seguir(atender(req.url)); return false; }
    if (req.url.startsWith("gastos://guardar")) {
      const d = decodeURIComponent(req.url.split("?d=")[1] || "");
      try {
        const aj = JSON.parse(d);
        fm.writeString(fm.joinPath(dir, "ajustes.json"), d);
        guardarWidget(datos, aj);
        // cambio de moneda principal: se vuelve a abrir la app con los ajustes nuevos, en la misma pantalla
        if (req.url.startsWith("gastos://guardarrecarga")) seguir(recargar());
      } catch (e) { console.error("No se pudo guardar: " + e); }
      return false;
    }
    if (req.url.startsWith("gastos://actualizar")) {
      // tus bancos de verdad, como siempre; en el ejemplo, en la bienvenida o con el banco simulado, Banco.atender
      if (modo === "app" && !(SIMULAR && (disco.leer(INST.carpeta + "/banco/config.json", {}) || {}).simulado)) seguir(actualizarBancos());
      else seguir(atender(req.url));
      return false;
    }
    // Ajustes › Exportar a Excel: guarda el .csv con el selector de Archivos (desde ahí se abre en Excel o Numbers)
    if (req.url.startsWith("gastos://exportar")) {
      const q = {};
      for (const par of (req.url.split("?")[1] || "").split("&")) { const i = par.indexOf("="); if (i > 0) q[par.slice(0, i)] = decodeURIComponent(par.slice(i + 1)); }
      DocumentPicker.exportString(q.d || "", q.n || "Gastos.csv").then(() => avisar("Exportado")).catch(() => {});
      return false;
    }
    seguir(atender(req.url));   // config, clave, appid, bancos, conectar, cuentas, recargar, listo, demo, salirdemo, abrir, copiar
    return false;
  };
  await wv.loadHTML(html);
  CRONO.paso("wv"); CRONO.visto(); CRONO.guardar();
  try { if (CRONO.g && CRONO.g.alVerse) CRONO.g.alVerse(); } catch (e) {}   // la app ya se ve: el lanzador puede mirar si hay versión nueva
  seguir(ponerLanzador());
  cargada();
  if (vuelta) seguir(terminarVuelta(vuelta));   // sin esperar: la app ya enseña «Conectando…» y recibe los avisos
  // r28b · 13b: la animación espera parada hasta que la hoja ya se ve (si no, se reproducía mientras la página se cargaba, sin verse)
  const presentada = PRES29 || wv.present(true);   // (r29: si la hoja ya se veía, la animación sale en cuanto la página está cargada)
  try { TIMERS.push(Timer.schedule(PRES29 ? 60 : 450, false, () => { if (!CERRADO) wv.evaluateJavaScript("window.empieza52&&empieza52()").catch(() => {}); })); } catch (e) {}
  await presentada;
}
} catch (e) {
  try { registrar([String((e && e.message) || e)]); } catch (e2) {}   // nunca un error técnico en pantalla
} finally {
  try { await cerrar(); } catch (e) {}
  CRONO.guardar();
  Script.complete();
}
