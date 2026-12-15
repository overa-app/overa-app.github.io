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
const INST = {nombre: "Overa", carpeta: "Overa", modulo: "OveraApp/actual/Banco", widgetScript: "Overa", llavero: "overa_clave", widget: "Overa/presupuesto.json", slug: "overa", prueba: false};
// <<< INSTANCIA

const fm = FileManager.iCloud();
const raiz = fm.documentsDirectory();
const dir = fm.joinPath(raiz, INST.carpeta);
// fuerza a bajar de iCloud la última versión del módulo (si no, el iPhone puede usar una antigua)
try { const fmB = FileManager.iCloud(), rB = fmB.joinPath(fmB.documentsDirectory(), INST.modulo + ".js"); await fmB.downloadFileFromiCloud(rB); } catch (e) {}
const Banco = importModule(INST.modulo);

async function leer(nombre, defecto) {
  const ruta = fm.joinPath(dir, nombre);
  if (!fm.fileExists(ruta)) return defecto;
  await fm.downloadFileFromiCloud(ruta);
  try { return JSON.parse(fm.readString(ruta)); } catch (e) { return defecto; }
}
// el «disco» que usa Banco.atender(): rutas desde la carpeta de Scriptable («Gastos/ajustes.json», «presupuesto.json»)
const ruta = (r) => fm.joinPath(raiz, r);
const disco = {
  leer(r, d) { const x = ruta(r); if (!fm.fileExists(x)) return d; try { return JSON.parse(fm.readString(x)); } catch (e) { return d; } },
  escribir(r, datos) { const x = ruta(r), c = x.slice(0, x.lastIndexOf("/")); if (!fm.fileExists(c)) fm.createDirectory(c, true); fm.writeString(x, JSON.stringify(datos)); },
  borrar(r) { const x = ruta(r); if (fm.fileExists(x)) fm.remove(x); },
  existe(r) { return fm.fileExists(ruta(r)); },
};
// baja de iCloud lo que se va a leer sin esperar (ajustes, configuración y datos de ejemplo)
async function bajarTodo() {
  for (const c of [INST.carpeta, INST.carpeta + "/banco", INST.carpeta + "/demo"]) {
    const d = ruta(c); if (!fm.fileExists(d)) continue;
    for (const n of fm.listContents(d)) if (n.endsWith(".json")) { try { await fm.downloadFileFromiCloud(fm.joinPath(d, n)); } catch (e) {} }
  }
}

const rutaHtml = fm.joinPath(raiz, "OveraApp/actual/app.html");   // Overa: el código va aparte de tus datos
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
  pegar: () => Pasteboard.paste() || "",
  uuid: () => UUID.string(),
  idioma: (() => { try { return /^en/i.test(Device.language()) ? "en" : "es"; } catch (e) { return "es"; } })(),
};

// Lo mismo que muestra el widget: se guarda en presupuesto.json para que el widget
// enseñe al momento los presupuestos y cambios hechos en la app. (Datos de ejemplo: en Gastos/demo/presupuesto.json)
let modo = "app";
function guardarWidget(datos, aj) {
  if (modo === "demo") { Banco.guardarWidgetFs(disco, datos, aj); return; }
  if (!datos) return;
  try { fm.writeString(rutaWidget, JSON.stringify(Banco.calcular(datos, aj))); } catch (e) { console.error(e); }
}

let eventosAlCargar = null;   // avisos para la app nada más abrirse (Fase 3: la vuelta del banco con code y state)
// r24 · Hogar: el buzón cifrado con los totales de cada mes de la pareja (red, llavero y azar del iPhone; ver Banco.js › Hogar)
const HOG = Banco.hogarHost ? Banco.hogarHost() : null;
let hogarQR = null;   // el código del QR escaneado con la cámara (scriptable:///run/Gastos?hogar=…)
const HOG_SES = String(Date.now());   // r26 · una «sesión» por cada vez que se abre la app (para los avisos del hogar: se ven una vez)
const hogarEst = () => { try { return Banco.hogarEstado(disco, HOG, HOG_SES); } catch (e) { return {vinculado: false}; } };
async function paginaHtml() {
  await bajarTodo();
  modo = Banco.modoDe(disco);
  const r = Banco.rutasDatos(disco);
  const sinCarpeta = (x) => x.startsWith(INST.carpeta + "/") ? x.slice(INST.carpeta.length + 1) : x;
  const datos = await leer(sinCarpeta(r.movs), null);
  const ajustes = await leer(sinCarpeta(r.aj), {});
  const hogar = r.hogar ? await leer(sinCarpeta(r.hogar), null) : null;   // r20 · totales de la pareja (si los hay)
  await fm.downloadFileFromiCloud(rutaHtml);
  guardarWidget(datos, ajustes);
  const seguro = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
  let idioma = "es"; try { idioma = /^en/i.test(Device.language()) ? "en" : "es"; } catch (e) {}
  // en la app, lo mismo de siempre; en la bienvenida y en el ejemplo, además el modo y el idioma del iPhone
  // (la copia de prueba, además, sus nombres: el script del widget; la vuelta del banco, su aviso «conexion»)
  // (sin vincular no se añade nada: la página es la de siempre)
  const he = modo === "app" && HOG ? hogarEst() : {vinculado: false};
  const hg = modo === "app" ? (he.vinculado || he.aviso || he.desvinculo ? `window.HOGAR_EST=${seguro(he)};` : "") + (hogarQR ? `window.HOGAR_QR=${seguro(hogarQR)};` : "") : "";
  hogarQR = null;
  const extra = hg + (modo === "app" ? "" : `window.MODO=${seguro(modo)};window.IDIOMA_IPHONE=${seguro(idioma)};`) + (eventosAlCargar ? `window.ONB_EVENTO=${seguro(eventosAlCargar)};` : "")
    + (INST.prueba ? `window.INSTANCIA=${seguro({nombre: INST.nombre, widgetScript: INST.widgetScript})};` : `window.INSTANCIA=${seguro({widgetScript: INST.widgetScript})};`);
  eventosAlCargar = null;
  return {datos, html: fm.readString(rutaHtml).replace("<!--DATOS-->",
    `<script>window.DATOS=${seguro(datos)};window.AJUSTES=${seguro(ajustes)};window.HOST="scriptable";${hogar ? `window.HOGAR=${seguro(hogar)};` : ""}${extra}</script>`)};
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
  let vuelta = null, vueltaBanco = null;
  if (qp.state || qp.code || qp.error) {
    await bajarTodo();
    const pend = disco.leer(INST.carpeta + "/banco/conexion_pendiente.json", null);
    if (pend && qp.state && qp.state === pend.state) { vuelta = qp; vueltaBanco = pend.banco; eventosAlCargar = [{id: "conexion", datos: {banco: pend.banco, estado: "conectando"}}]; }
    else registrar(["Vuelta del banco con un state que no es el de la conexión en curso: ignorada"]);
  }
  if (qp.hogar && !qp.state) hogarQR = String(qp.hogar).slice(0, 12);
  let {datos, html} = await paginaHtml();
  const wv = new WebView();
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
      const r = await Banco.actualizarDesdeIphone(true);   // lo lanzas tú: el banco no lo cuenta en su límite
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
      const o = await Banco.atender(url, disco, {simular: SIMULAR, real: SIMULAR ? null : real, hogar: HOG, hogarSes: HOG_SES, avisar: (ev, d) => responder(ev, d)});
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
  cargada();
  if (vuelta) seguir(terminarVuelta(vuelta));   // sin esperar: la app ya enseña «Conectando…» y recibe los avisos
  await wv.present(true);
}
} catch (e) {
  try { registrar([String((e && e.message) || e)]); } catch (e2) {}   // nunca un error técnico en pantalla
} finally {
  try { await cerrar(); } catch (e) {}
  Script.complete();
}
