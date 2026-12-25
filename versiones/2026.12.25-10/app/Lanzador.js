// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-blue; icon-glyph: wallet;
// Overa · lanzador. Es el único script que hay que instalar en Scriptable: la app y el widget salen de aquí.
// Al abrir: abre enseguida la versión que hay en el iPhone. Con la app ya abierta mira si hay versión nueva en la web (version.json), la
// baja entera a una carpeta aparte y comprueba cada fichero con su sha256; la próxima vez que abras la cambia por la de antes (que se
// guarda). Sin red, o si algo falla, sigue con la última versión buena sin decir nada. Solo la primera vez espera a bajarla.
// Nunca toca tus datos: solo escribe en la carpeta «OveraApp» (código); tus movimientos, ajustes y claves siguen en «Overa» y en el llavero.
// Para el widget: añade un widget de Scriptable y elige el script «Overa» (el widget usa la versión instalada: no baja nada).
// LOCAL (r32): lo propio de esta instalación, si es distinta de la normal. En la web va vacío (null); cuando la app cambia el lanzador por uno
// nuevo, este bloque se conserva. Campos: codigo (carpeta del código, «OveraApp» si no), canal («estable» o «beta») e inst (lo que cambia
// de la instancia: nombre del script, carpeta de datos, llavero, fichero del widget, prefijo de las conexiones…)
// >>> LOCAL
const LOCAL = null;
// <<< LOCAL
const LANZADOR = 4;
const T0 = Date.now();
const fm = FileManager.iCloud(), raiz = fm.documentsDirectory(), j = (...p) => p.reduce((a, b) => fm.joinPath(a, b));
const CODIGO = LOCAL && /^[A-Za-z0-9 _-]+$/.test(LOCAL.codigo || "") ? LOCAL.codigo : "OveraApp";
// canal: «beta» recibe cada versión antes que nadie; si no, el estable. (OveraApp/canal.txt, si existe, manda: para cambiarlo sin tocar el script)
const CANAL = (() => { let c = LOCAL && LOCAL.canal; try { const f = j(raiz, CODIGO, "canal.txt"); if (fm.fileExists(f)) c = fm.readString(f).trim(); } catch (e) {} return c === "beta" ? "beta" : "estable"; })();
const BASE = "https://overa-app.github.io/" + (CANAL === "beta" ? "beta/" : "") + "app/";
const APP = j(raiz, CODIGO), ACT = j(APP, "actual"), ANT = j(APP, "anterior"), NUEVO = j(APP, "nuevo"), MALA = j(APP, "descartada"), EST = j(APP, "estado.json");
const GL = (() => { try { return globalThis; } catch (e) { return {}; } })(), PRUEBA = GL.__overa_prueba || null;   // PRUEBA: solo comprobar que este lanzador carga (no abre nada)
const enWidget = !!config.runsInWidget, vuelta = !!(args.queryParameters && Object.keys(args.queryParameters).length);
const AF = Object.getPrototypeOf(async function () {}).constructor;

// ---- sha256 de un texto (UTF-8), sin depender de nada
function sha256(texto) {
  const b = []; for (const ch of texto) { let c = ch.codePointAt(0);
    if (c < 0x80) b.push(c); else if (c < 0x800) b.push(0xc0 | c >> 6, 0x80 | c & 63); else if (c < 0x10000) b.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63);
    else b.push(0xf0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63); }
  const K = [], H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  for (let n = 2, k = 0; k < 64; n++) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) K[k++] = (Math.pow(n, 1 / 3) % 1) * 4294967296 | 0; }
  const l = b.length; b.push(0x80); while (b.length % 64 !== 56) b.push(0);
  const hi = Math.floor(l / 0x20000000), lo = (l * 8) >>> 0; b.push(hi >>> 24 & 255, hi >>> 16 & 255, hi >>> 8 & 255, hi & 255, lo >>> 24, lo >>> 16 & 255, lo >>> 8 & 255, lo & 255);
  const r = (x, n) => (x >>> n) | (x << (32 - n)), w = new Array(64);
  for (let i = 0; i < b.length; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = (b[i + 4 * t] << 24) | (b[i + 4 * t + 1] << 16) | (b[i + 4 * t + 2] << 8) | b[i + 4 * t + 3];
    for (let t = 16; t < 64; t++) { const s0 = r(w[t - 15], 7) ^ r(w[t - 15], 18) ^ (w[t - 15] >>> 3), s1 = r(w[t - 2], 17) ^ r(w[t - 2], 19) ^ (w[t - 2] >>> 10); w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0; }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) { const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + w[t]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0; }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0; }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}

// ---- ficheros
const existe = (p) => fm.fileExists(p);
const borrar = (p) => { if (existe(p)) fm.remove(p); };
// (esta carpeta solo la escribe este iPhone: a iCloud solo se le pide lo que no esté ya bajado)
async function leerTexto(p) { if (!existe(p)) return null; try { let ya = false; try { ya = !!fm.isFileDownloaded(p); } catch (e) {} if (!ya) await fm.downloadFileFromiCloud(p); return fm.readString(p); } catch (e) { return null; } }
async function leerJSON(p, d) { const t = await leerTexto(p); if (t == null) return d; try { return JSON.parse(t); } catch (e) { return d; } }
// una versión es buena si tiene su version.json y están todos sus ficheros con el tamaño esperado. Cada fichero se lee una sola vez:
// el texto leído se aprovecha después (v.textos) para abrir la app sin volver a leerlo
async function version(dir) { const v = await leerJSON(j(dir, "version.json"), null); if (!v || !v.archivos) return null;
  const ns = Object.keys(v.archivos), ts = await Promise.all(ns.map((n) => leerTexto(j(dir, n)))), textos = {};
  for (const [i, n] of ns.entries()) { const t = ts[i], a = v.archivos[n]; if (t == null || (a.caracteres != null && t.length !== a.caracteres)) return null; textos[n] = t; }
  Object.defineProperty(v, "textos", {value: textos, enumerable: false}); return v; }
const espera = (ms) => new Promise((ok) => { try { Timer.schedule(ms, false, ok); } catch (e) { setTimeout(ok, ms); } });

// ---- estado (solo se escribe si cambia: cada escritura es una subida a iCloud)
let EST_TXT = null, EST_OBJ = null;
function guardaEst(est) { try { const t = JSON.stringify(est); if (t === EST_TXT) return; fm.writeString(EST, t); EST_TXT = t; } catch (e) {} }

// ---- bajar una versión nueva: todo o nada, a la carpeta «nuevo». No cambia la que está en uso: queda lista para la próxima vez
async function bajar(url, seg) { const r = new Request(url); r.timeoutInterval = seg; const t = await r.loadString();
  const st = r.response && r.response.statusCode; if (st && st !== 200) throw new Error("HTTP " + st); return t; }
async function bajarNueva(est, actual) {
  const v = JSON.parse(await bajar(BASE + "version.json?t=" + Date.now(), 8));
  if (!v || !v.version || !v.archivos) return false;
  if (actual && actual.version === v.version) { if (est.lista) { est.lista = null; borrar(NUEVO); guardaEst(est); } return false; }
  if (est.lista === v.version && existe(NUEVO)) return false;   // ya está bajada y comprobada, esperando a la próxima vez
  if ((est.malas || []).includes(v.version)) return false;     // una versión que ya falló aquí no se vuelve a poner
  if ((v.lanzador_minimo || 1) > LANZADOR) return false;       // necesita un lanzador más nuevo: se queda la que hay
  if (est.lista) { est.lista = null; guardaEst(est); }
  borrar(NUEVO); fm.createDirectory(NUEVO, true);
  for (const [n, a] of Object.entries(v.archivos)) {
    const t = await bajar(BASE + n + "?v=" + encodeURIComponent(v.version), 30);
    if (sha256(t) !== a.sha256) throw new Error("integridad: " + n);
    fm.writeString(j(NUEVO, n), t); }
  fm.writeString(j(NUEVO, "version.json"), JSON.stringify(v));
  if (!(await version(NUEVO))) throw new Error("incompleta");
  est.lista = v.version; guardaEst(est);
  return true;
}
// al abrir: si hay una versión bajada y comprobada, pasa a ser la actual (la de antes se guarda)
async function ponerLista(est) {
  if (!est.lista) { return false; }
  const v = await version(NUEVO), cual = est.lista; est.lista = null;
  if (!v || v.version !== cual || (est.malas || []).includes(v.version)) { borrar(NUEVO); guardaEst(est); return false; }
  borrar(ANT); if (existe(ACT)) fm.move(ACT, ANT); fm.move(NUEVO, ACT);
  est.probando = v.version; est.instalada = new Date().toISOString(); guardaEst(est);
  return true;
}
// volver a la versión de antes (si la nueva falla al arrancar)
async function vueltaAtras(est, motivo, mala = true) {
  if (!(await version(ANT))) return false;
  const v = await leerJSON(j(ACT, "version.json"), {});
  borrar(MALA); if (existe(ACT)) fm.move(ACT, MALA); fm.move(ANT, ACT);
  // una versión a medias (p. ej. iCloud cortado) no es «mala»: se puede volver a bajar
  if (mala) est.malas = [...new Set([...(est.malas || []), v.version].filter(Boolean))].slice(-10);
  est.probando = null; est.ultimoFallo = String(motivo || "").slice(0, 200); guardaEst(est);
  return true;
}
// ejecuta Gastos.js (la app) o Presupuesto.js (el widget) de la versión actual, con el texto ya leído al comprobarla
let ARRANCADA = false, MIRAR = null;
function ejecutar(v) { let src = v.textos[enWidget ? "Presupuesto.js" : "Gastos.js"]; if (src == null) throw new Error("falta el código");
  // r32 · lo propio de esta instalación (bloque LOCAL) y los ajustes del canal (lo último que se leyó de canal.json)
  const inst = LOCAL && LOCAL.inst ? Object.assign({}, LOCAL.inst, {modulo: CODIGO + "/actual/Banco"}) : null;
  const canal = EST_OBJ && EST_OBJ.canal_cfg && typeof EST_OBJ.canal_cfg === "object" ? EST_OBJ.canal_cfg : {};
  GL.__overa_inst = inst; GL.__overa_canal = canal;
  // r32c · y además, escrito en el propio texto que se ejecuta (su bloque INSTANCIA): no depende de que el código vea globalThis. El código se lo
  // pasa a Banco.js de forma explícita (Banco.fijarInstancia), porque importModule no comparte nada con quien lo llama
  if (inst) { const RI = /\/\/ >>> INSTANCIA\n[^\n]*\n\/\/ <<< INSTANCIA/; if (!RI.test(src)) throw new Error("el código no trae el bloque INSTANCIA");
    src = src.replace(RI, () => "// >>> INSTANCIA\nconst INST = " + JSON.stringify(inst) + "; const INST_CANAL = " + JSON.stringify(canal) + ";\n// <<< INSTANCIA"); }
  // para la app: desde cuándo se cuenta el arranque, la versión y el app.html ya leído (no se lee dos veces)
  if (!enWidget) GL.__overa_crono = {t0: T0, lanzador: LANZADOR, v: String(v.version || ""), html: v.textos["app.html"] || null, red: null, alVerse: () => { if (MIRAR) MIRAR(); }};
  ARRANCADA = true; return new AF(src)(); }

// ---- arranque
async function principal() {
  if (!existe(APP)) fm.createDirectory(APP, true);
  EST_TXT = await leerTexto(EST);
  let est = {}; try { est = EST_TXT ? JSON.parse(EST_TXT) : {}; } catch (e) {}
  EST_OBJ = est;
  if (PRUEBA) { PRUEBA.ok = LANZADOR; PRUEBA.actual = !!(await version(ACT)); return; }   // solo comprobar que carga y que ve la versión instalada
  // en la vuelta del banco no se cambia nada (la app está a mitad de conectar); el widget usa la versión que hay
  const quieta = vuelta || enWidget;
  if (!quieta) { try { await ponerLista(est); } catch (e) { est.ultimoFallo = String(e && e.message || e).slice(0, 200); guardaEst(est); } }
  let v = await version(ACT);
  // sin versión (la primera vez, o si la actual quedó a medias): hay que bajarla antes de abrir
  if (!v && !quieta) { try { est.lista = null; if (await bajarNueva(est, null)) await ponerLista(est); } catch (e) { est.ultimoFallo = String(e && e.message || e).slice(0, 200); borrar(NUEVO); guardaEst(est); }
    v = await version(ACT); }
  if (!v) { if (await vueltaAtras(est, "actual incompleta", false)) v = await version(ACT); }
  if (!v) {
    if (enWidget) { const w = new ListWidget(); w.addText("Abre Overa una vez con internet"); Script.setWidget(w); Script.complete(); }
    else { const a = new Alert(); a.title = "Overa"; a.message = "La primera vez hace falta internet para bajar la app. Vuelve a abrirla cuando tengas conexión."; a.addAction("OK"); await a.present(); }
    return; }
  // si la versión es nueva y falla al arrancar, se vuelve a la de antes y se abre esa (sin avisar)
  let fallo = null, acabada = false, mirada = false;
  // con la app ya a la vista (ella avisa; si no, a los 4 s): ¿hay versión nueva? Se baja y se comprueba sin molestar, y se pondrá la
  // próxima vez que abras. Nunca antes de que se vea la app, y nunca se cambia la versión que está en uso
  MIRAR = () => { if (mirada || acabada || fallo || quieta) return; mirada = true; const t = Date.now();
    bajar(BASE + "canal.json?t=" + Date.now(), 8).then((t) => { const c = JSON.parse(t); if (c && typeof c === "object" && JSON.stringify(c) !== JSON.stringify(est.canal_cfg || null)) { est.canal_cfg = c; guardaEst(est); } }).catch(() => {});
    bajarNueva(est, v).catch((e) => { est.ultimoFallo = String(e && e.message || e).slice(0, 200); try { borrar(NUEVO); } catch (e2) {} guardaEst(est); })
      .then(() => { try { if (GL.__overa_crono) GL.__overa_crono.red = Date.now() - t; } catch (e) {} }); };
  const corre = Promise.resolve().then(() => ejecutar(v)).then(() => { acabada = true; }, (e) => { acabada = true; fallo = e; });
  await Promise.race([corre, espera(enWidget ? 20000 : 4000)]);
  if (fallo && est.probando && await vueltaAtras(est, fallo && fallo.message)) { fallo = null; MIRAR = null; const v2 = await version(ACT); if (!v2) throw new Error("falta el código"); await ejecutar(v2); return; }
  if (!fallo && est.probando) { est.probando = null; guardaEst(est); }
  if (MIRAR) MIRAR();
  await corre; if (fallo) throw fallo;
}
// si este lanzador falla antes de abrir nada y queda guardado el de antes (OveraApp/lanzador_anterior.js), se abre con aquel
try { await principal(); }
catch (e) {
  if (ARRANCADA || PRUEBA) throw e;
  const ant = await leerTexto(j(APP, "lanzador_anterior.js")); if (ant == null) throw e;
  return new AF(ant)();
}
