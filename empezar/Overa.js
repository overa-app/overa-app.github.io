// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-blue; icon-glyph: wallet;
// Overa · lanzador. Es el único script que hay que instalar en Scriptable: la app y el widget salen de aquí.
// Al abrir: mira si hay versión nueva en la web (version.json), la baja entera a una carpeta aparte, comprueba cada fichero con su
// sha256 y solo entonces la cambia por la de antes (que se guarda). Sin red, o si algo falla, abre la última versión buena sin decir nada.
// Nunca toca tus datos: solo escribe en la carpeta «OveraApp» (código); tus movimientos, ajustes y claves siguen en «Overa» y en el llavero.
// Para el widget: añade un widget de Scriptable y elige el script «Overa».
const LANZADOR = 1;
const BASE = "https://overa-app.github.io/app/";
const fm = FileManager.iCloud(), raiz = fm.documentsDirectory(), j = (...p) => p.reduce((a, b) => fm.joinPath(a, b));
const APP = j(raiz, "OveraApp"), ACT = j(APP, "actual"), ANT = j(APP, "anterior"), NUEVO = j(APP, "nuevo"), MALA = j(APP, "descartada"), EST = j(APP, "estado.json");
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
async function leerTexto(p) { if (!existe(p)) return null; try { await fm.downloadFileFromiCloud(p); return fm.readString(p); } catch (e) { return null; } }
async function leerJSON(p, d) { const t = await leerTexto(p); if (t == null) return d; try { return JSON.parse(t); } catch (e) { return d; } }
// una versión es buena si tiene su version.json y están todos sus ficheros con el tamaño esperado
async function version(dir) { const v = await leerJSON(j(dir, "version.json"), null); if (!v || !v.archivos) return null;
  for (const [n, a] of Object.entries(v.archivos)) { const t = await leerTexto(j(dir, n)); if (t == null || (a.caracteres != null && t.length !== a.caracteres)) return null; }
  return v; }
const espera = (ms) => new Promise((ok) => { try { Timer.schedule(ms, false, ok); } catch (e) { setTimeout(ok, ms); } });

// ---- actualizar: todo o nada
async function bajar(url, seg) { const r = new Request(url); r.timeoutInterval = seg; const t = await r.loadString();
  const st = r.response && r.response.statusCode; if (st && st !== 200) throw new Error("HTTP " + st); return t; }
async function actualizar(est) {
  const seg = enWidget ? 5 : 8;
  const v = JSON.parse(await bajar(BASE + "version.json?t=" + Date.now(), seg));
  if (!v || !v.version || !v.archivos) return false;
  const yo = await version(ACT);   // si la actual está a medias, se vuelve a bajar aunque sea la misma
  if (yo && yo.version === v.version) return false;
  if ((est.malas || []).includes(v.version)) return false;   // una versión que ya falló aquí no se vuelve a poner
  if ((v.lanzador_minimo || 1) > LANZADOR) return false;     // necesita un lanzador más nuevo: se queda la que hay
  borrar(NUEVO); fm.createDirectory(NUEVO, true);
  for (const [n, a] of Object.entries(v.archivos)) {
    const t = await bajar(BASE + n + "?v=" + encodeURIComponent(v.version), enWidget ? 10 : 30);
    if (sha256(t) !== a.sha256) throw new Error("integridad: " + n);
    fm.writeString(j(NUEVO, n), t); }
  fm.writeString(j(NUEVO, "version.json"), JSON.stringify(v));
  if (!(await version(NUEVO))) throw new Error("incompleta");
  // la de antes se guarda; la nueva pasa a ser la actual
  borrar(ANT); if (existe(ACT)) fm.move(ACT, ANT); fm.move(NUEVO, ACT);
  est.probando = v.version; est.instalada = new Date().toISOString(); guardaEst(est);
  return true;
}
function guardaEst(est) { try { fm.writeString(EST, JSON.stringify(est)); } catch (e) {} }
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
// ejecuta Gastos.js (la app) o Presupuesto.js (el widget) de la versión actual
async function ejecutar() { const src = await leerTexto(j(ACT, enWidget ? "Presupuesto.js" : "Gastos.js")); if (src == null) throw new Error("falta el código"); return new AF(src)(); }

// ---- arranque
if (!existe(APP)) fm.createDirectory(APP, true);
const est = await leerJSON(EST, {});
// en la vuelta del banco no se cambia nada (la app está a mitad de conectar); en el widget, como mucho cada 6 horas
const tocaMirar = !vuelta && (!enWidget || !est.mirado || Date.now() - est.mirado > 6 * 3600e3);
if (tocaMirar) { try { await actualizar(est); } catch (e) { est.ultimoFallo = String(e && e.message || e).slice(0, 200); borrar(NUEVO); } est.mirado = Date.now(); guardaEst(est); }
if (!(await version(ACT))) { if (!(await vueltaAtras(est, "actual incompleta", false))) {
  if (enWidget) { const w = new ListWidget(); w.addText("Abre Overa una vez con internet"); Script.setWidget(w); Script.complete(); }
  else { const a = new Alert(); a.title = "Overa"; a.message = "La primera vez hace falta internet para bajar la app. Vuelve a abrirla cuando tengas conexión."; a.addAction("OK"); await a.present(); }
  return; } }
// si la versión es nueva y falla al arrancar, se vuelve a la de antes y se abre esa (sin avisar)
let fallo = null; const corre = ejecutar().catch((e) => { fallo = e; });
await Promise.race([corre, espera(enWidget ? 20000 : 4000)]);
if (fallo && est.probando && await vueltaAtras(est, fallo && fallo.message)) { fallo = null; await ejecutar(); }
else { if (!fallo && est.probando) { est.probando = null; guardaEst(est); } await corre; if (fallo) throw fallo; }
