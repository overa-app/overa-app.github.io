// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: pink; icon-glyph: sf:wand.and.stars;
// Widget de Scriptable: cómo voy este mes (Personal y Conjunta).
// Tamaños pequeño, mediano y grande. Fondo blanco siempre.
// Lee presupuesto.json, que dejan preparado la app (al abrirla, guardar o actualizar) y el propio widget.
//
// Cada cuenta: nombre · pastilla con lo que gastas al día (color del ritmo) · «límite X» en gris ·
// «gastado / presupuesto» a la derecha. La barra entera es el presupuesto del mes y va del color del ritmo
// (verde, naranja, rojo, con los mismos umbrales que la app). Si te pasas, lo que sobra sale en rojo oscuro.
// Un triangulito encima marca lo que tocaba llevar gastado hoy, solo cuando vas por encima de eso.
//
// INSTANCIA: «Gastos» (la de verdad) o «Gastos Prueba» (copia aislada). prueba/generar.js cambia SOLO este bloque. No lo edites a mano.
// >>> INSTANCIA
const INST = Object.assign({nombre: "Overa", carpeta: "Overa", modulo: "OveraApp/actual/Banco", widgetScript: "Overa", llavero: "overa_clave", widget: "Overa/presupuesto.json", slug: "overa", prueba: false}, (() => { try { const x = globalThis.__overa_inst; return x && typeof x === "object" ? x : {}; } catch (e) { return {}; } })());
// <<< INSTANCIA
const ROJO22 = true;   // r27 · regla 22: al pasarte del presupuesto, la cifra gastada en rojo (false = como antes)
const fm = FileManager.iCloud();
// con los datos de ejemplo puestos (Gastos/demo/activo.json), el widget enseña los del ejemplo, que van aparte
const DEMO = fm.fileExists(fm.joinPath(fm.joinPath(fm.joinPath(fm.documentsDirectory(), INST.carpeta), "demo"), "activo.json"));
const ruta = DEMO ? fm.joinPath(fm.joinPath(fm.joinPath(fm.documentsDirectory(), INST.carpeta), "demo"), "presupuesto.json") : fm.joinPath(fm.documentsDirectory(), INST.widget);

const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
// en inglés, formato inglés: «1,500» y «£1,500»; en español, «1.500» y «1.500 £» (igual que la app)
const miles = (v) => { const n = Math.round(v); return (n < 0 ? "-" : "") + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, EN ? "," : "."); };
let SIM = "€", EN = false;   // moneda principal e idioma (Ajustes de la app)
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const NOMBRE_EN = {Personal: "Personal", Conjunta: "Joint (½)", Global: "Global"};
const NOMBRE_ES = {Conjunta: "Conjunta (½)"};   // como en la app: la conjunta es tu mitad
const nombreDe = (b) => EN ? NOMBRE_EN[b.nombre] || b.nombre : NOMBRE_ES[b.nombre] || b.nombre;
const eur = (v) => EN ? (v < -0.5 ? "-" : "") + SIM + miles(Math.abs(v)) : miles(v) + " " + SIM;

const C = {   // mismos colores que la app
  verde: new Color("#28A745"), ambar: new Color("#E08A00"), rojo: new Color("#FF3B30"),
  tVerde: new Color("#E4F4EA"), tAmbar: new Color("#FFF1D6"), tRojo: new Color("#FDE7E6"),
  exceso: new Color("#9E2F2F"), fondo: new Color("#FFFFFF"), texto: new Color("#000000"),
  tenue: new Color("#8E8E93"), pista: new Color("#EDEDF2"), marca: new Color("#3A3A3C"),
};
const TINTE = {verde: C.tVerde, ambar: C.tAmbar, rojo: C.tRojo, gris: C.pista};
C.gris = C.tenue;   // r6 · sin presupuesto: pastilla gris, como en Mes (mismos grises que ya usa el widget)

async function leerJSON(r) {
  if (!fm.fileExists(r)) return null;
  await fm.downloadFileFromiCloud(r);
  try { return JSON.parse(fm.readString(r)); } catch (e) { return null; }
}

// Recalcula lo que depende del día de hoy (€/día, límite diario, color)
function alDia(d) {
  const hoy = new Date();
  const mes = hoy.getFullYear() + "-" + String(hoy.getMonth() + 1).padStart(2, "0");
  if (!d || !d.barras) return d;
  const actual = d.mes === mes;   // si el fichero es de otro mes, se usan su día y su número de días
  const dias = actual ? new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate() : d.dias_mes;
  const dia = actual ? hoy.getDate() : d.dia;
  const u = d.umbrales || {ambar: 90, rojo: 100};
  d.dia = dia; d.dias_mes = dias;
  for (const b of d.barras) {
    const g = b.gastado, p = b.presupuesto;
    b.al_dia = g / dia;
    b.limite_dia = p / dias;
    b.ritmo_pct = p ? Math.round(100 * b.al_dia / b.limite_dia) : null;
    b.color = d.sin_presupuesto || b.sin_presupuesto ? "gris" : g > p || b.ritmo_pct > u.rojo ? "rojo" : b.ritmo_pct > u.ambar ? "ambar" : "verde";
    b.marca = actual && p && g <= p && g > p * dia / dias ? dia / dias : null;   // triangulito: solo si vas por encima
  }
  return d;
}

// Barra: el ancho entero es el presupuesto. Relleno redondeado a la izquierda y recto a la derecha
// (los gastos pequeños quedan como una línea fina). Si te pasas: rojo hasta el presupuesto y el exceso en rojo oscuro.
// marca: posición (0–1) del triangulito «lo que tocaba llevar hoy»; null = sin triangulito.
// El lienzo siempre deja TRI px arriba para el triangulito, así las barras no se mueven si aparece.
const TRI = 7;
function dibujarBarra(W, alto, g, p, color, marca) {
  const R = alto / 2, dc = new DrawContext(), Y = TRI;
  dc.size = new Size(W, alto + TRI); dc.opaque = false; dc.respectScreenScale = true;
  const rr = (x, w, col) => { if (w <= 0) return; const pth = new Path(); pth.addRoundedRect(new Rect(x, Y, w, alto), R, R); dc.addPath(pth); dc.setFillColor(col); dc.fillPath(); };
  const rect = (x, w, col, ins) => { if (w <= 0) return; dc.setFillColor(col); dc.fillRect(new Rect(x, Y + (ins || 0), w, alto - 2 * (ins || 0))); };
  const desdeIzq = (w, col) => {
    if (w <= 0) return;
    if (w >= W - 0.5) { rr(0, W, col); return; }
    if (w >= R) { rr(0, w, col); rect(w - R, R, col); return; }
    rect(0, w, col, R - Math.sqrt(R * R - Math.pow(R - w / 2, 2)));
  };
  rr(0, W, C.pista);
  if (g <= p) desdeIzq(p ? g / p * W : 0, color);
  else {
    rr(0, W, C.exceso);
    desdeIzq(p / g * W, color);
    dc.setFillColor(C.fondo); dc.fillRect(new Rect(p / g * W, Y, 1.5, alto));   // separación fina
  }
  if (marca != null) {
    const x = Math.min(Math.max(marca * W, 5), W - 5), t = new Path();
    t.addLines([new Point(x - 5, 0), new Point(x + 5, 0), new Point(x, 6)]); t.closeSubpath();
    dc.addPath(t); dc.setFillColor(C.marca); dc.fillPath();
  }
  return dc.getImage();
}

function texto(stack, t, fuente, color) {
  const x = stack.addText(t);
  x.font = fuente; x.textColor = color; x.lineLimit = 1; x.minimumScaleFactor = 0.75;
  return x;
}

function pildora(stack, b, tam) {
  const p = stack.addStack();
  p.backgroundColor = TINTE[b.color]; p.cornerRadius = 8; p.setPadding(2, 7, 2, 7);
  texto(p, eur(b.al_dia) + (EN ? "/day" : "/día"), Font.semiboldSystemFont(tam), C[b.color]);
}

function cifras(stack, b, tam) {
  // en inglés, cada importe con su £/€ delante («£269 / £600»); en español, como siempre («269 / 600 €»)
  if (SIN_PPTO || b.sin_presupuesto) { texto(stack, eur(b.gastado), Font.boldSystemFont(tam), C.texto); return; }   // r6 · sin presupuesto: solo lo gastado
  texto(stack, EN ? eur(b.gastado) : miles(b.gastado), Font.boldSystemFont(tam), b.gastado > b.presupuesto ? (ROJO22 ? C.rojo : C.exceso) : C.texto);
  texto(stack, " / " + eur(b.presupuesto), Font.systemFont(tam - 4), C.tenue);
}

// Mediano y grande: una fila con nombre, pastilla, límite y cifras; debajo la barra
function fila(w, b, ancho, grande) {
  const f = w.addStack(); f.layoutHorizontally(); f.centerAlignContent();
  if (!b.sinNombre) texto(f, nombreDe(b), Font.semiboldSystemFont(grande ? 15 : 14), C.texto);   // sin conjunta, sin rótulo (como en Mes)
  if (O.dia) { if (!b.sinNombre) f.addSpacer(6); pildora(f, b, grande ? 12 : 11); }
  if (O.limite && !SIN_PPTO && !b.sin_presupuesto) { f.addSpacer(5); texto(f, (EN ? "limit " : "límite ") + eur(b.limite_dia), Font.systemFont(grande ? 12 : 11), C.tenue); }   // r10b: también el clásico, con moneda (decisión de la Diseñadora)
  f.addSpacer();
  const c = f.addStack(); c.bottomAlignContent(); cifras(c, b, grande ? 17 : 16);
  if (SIN_PPTO || b.sin_presupuesto) return;   // r6 · sin presupuesto no hay barra (r26 · F1: tampoco en la cuenta que está «sin poner»)
  w.addSpacer(grande ? 3 : 1);
  const img = w.addImage(dibujarBarra(ancho, grande ? 12 : 10, b.gastado, b.presupuesto, C[b.color], b.marca));
  img.imageSize = new Size(ancho, (grande ? 12 : 10) + TRI);
}

// Actualización automática desde el iPhone, cuando el widget se refresca (de 7:00 a 23:00): cada banco, si hace más de
// 8 horas de la última vez (sin ti delante, muchos bancos solo dejan unas 4 consultas al día). Un banco que deje más
// se pone en Gastos/banco/config.json › frecuencia, en horas (p. ej. {"Revolut": 2}).
// Si un banco contesta «límite de consultas», esa cuenta no se vuelve a intentar sola hasta mañana.
// El botón «↻ Actualizar» de la app no tiene estos límites.
//
// bancos que toca actualizar: los de estado.json cuya última vez (est[«nombre en minúsculas»]) es más antigua que su frecuencia
function bancosQueTocan(estado, cfg, est, ahora) {
  const bs = [...new Set(Object.values((estado || {}).cuentas || {}).filter((c) => !c.desconectada).map((c) => c.banco).filter(Boolean))];
  return bs.filter((b) => ahora - (est[b.toLowerCase()] || 0) > ((((cfg || {}).frecuencia || {})[b]) || 8) * 3600e3);
}
async function quizaActualizar() {
  try {
    if (!Keychain.contains(INST.llavero)) return;
    const h = new Date().getHours();
    if (h < 7 || h > 23) return;
    const dirBanco = fm.joinPath(fm.joinPath(fm.documentsDirectory(), INST.carpeta), "banco"), rEstado = fm.joinPath(dirBanco, "widget.json");
    const est = (await leerJSON(rEstado)) || {};
    const hoy = new Date().toISOString().slice(0, 10), ahora = Date.now();
    const bancos = bancosQueTocan(await leerJSON(fm.joinPath(dirBanco, "estado.json")), await leerJSON(fm.joinPath(dirBanco, "config.json")), est, ahora);
    if (!bancos.length) return;
    const saltar = Object.entries(est.limite || {}).filter(([, f]) => f === hoy).map(([cid]) => cid);
    // fuerza a bajar de iCloud la última versión del módulo (si no, el iPhone puede usar una antigua)
    try { const fmB = FileManager.iCloud(), rB = fmB.joinPath(fmB.documentsDirectory(), INST.modulo + ".js"); await fmB.downloadFileFromiCloud(rB); } catch (e) {}
    const Banco = importModule(INST.modulo); try { if (Banco.fijarInstancia) Banco.fijarInstancia(INST, typeof INST_CANAL === "object" ? INST_CANAL : null); } catch (e) {}   // r32b
    const r = await Promise.race([Banco.actualizarDesdeIphone(false, {bancos, saltar}),
      new Promise((_, no) => Timer.schedule(25000, false, () => no(new Error("tiempo agotado"))))]);
    for (const b of bancos) est[b.toLowerCase()] = ahora;
    est.limite = est.limite || {};
    for (const cid of r.limite || []) est.limite[cid] = hoy;
    fm.writeString(rEstado, JSON.stringify(est));
    return r.nuevos || 0;
  } catch (e) { console.log("Sin actualizar: " + e); }
  return 0;
}
// r24 · Hogar: si estás vinculado con tu pareja, se sube tu mes en curso (si han llegado movimientos) y se lee lo suyo, para que la app
// lo tenga al abrirse. 4 s como mucho: el widget nunca espera más por esto
async function quizaHogar(nuevos) {
  try {
    if (DEMO || !Keychain.contains(INST.llavero + "_hogar")) return;
    const Banco = importModule(INST.modulo); try { if (Banco.fijarInstancia) Banco.fijarInstancia(INST, typeof INST_CANAL === "object" ? INST_CANAL : null); } catch (e) {}   // r32b
    if (!Banco.hogarWidget) return;
    await Promise.race([Banco.hogarWidget({nuevos}), new Promise((ok) => Timer.schedule(4000, false, ok))]);
  } catch (e) { console.log("Hogar: " + e); }
}
await quizaHogar(await quizaActualizar());
const d = await leerJSON(ruta);
if (d && d.simbolo) SIM = d.simbolo;
if (d && d.idioma === "en") EN = true;
else if (!d) { try { EN = /^en/i.test(Device.language()); } catch (e) {} }   // sin datos aún: el idioma del iPhone
// avisos de Banco.js (vienen en español): en inglés se traducen
const avisoEN = (t) => !EN ? t : t.replace(/^Renueva (.+) antes del (\d\d)\/(\d\d)$/, "Renew $1 before $2/$3");
const w = new ListWidget();
// opciones elegidas en la app (Ajustes › Widget): qué barras, pastilla €/día, límite, días que quedan y fondo
const O = Object.assign({personal: true, conjunta: true, global: false, dia: true, limite: true, quedan: true, fondo: "blanco"}, (d && d.widget) || {});
const FONDO_APP = {azul: "#E3E9FD", gris: "#ECEDF1", verde: "#E4F5EA", rosa: "#FBE6EC", arena: "#F8EEDC"};
if (O.fondo === "oscuro") Object.assign(C, {fondo: new Color("#1C1C1E"), texto: new Color("#FFFFFF"), pista: new Color("#3A3A3C"), tenue: new Color("#98989D"), marca: new Color("#D1D1D6")});
else if (O.fondo === "app") C.fondo = new Color(FONDO_APP[(d && d.fondo) || "azul"] || FONDO_APP.azul);
w.backgroundColor = C.fondo;
const familia = config.widgetFamily || "medium";
w.setPadding(familia === "large" ? 16 : 14, 16, familia === "large" ? 16 : 14, 16);

const SIN_PPTO = !!(d && d.sin_presupuesto);
if (d && d.cargando) {   // r23 · mientras se cargan tus movimientos por primera vez, ninguna cifra
  w.addSpacer(); for (const [tx, f, col] of [[EN ? "Loading…" : "Cargando…", Font.semiboldSystemFont(15), C.texto], [EN ? "Your transactions are on their way" : "Tus movimientos están llegando", Font.systemFont(11), C.tenue]]) {
    const r = w.addStack(); r.addSpacer(); texto(r, tx, f, col); r.addSpacer(); }
  w.addSpacer();
} else if (d && d.v === 2 && d.barras) pintarV2(w, d);   // r6 · el widget nuevo (instalaciones nuevas); lo de abajo, el de siempre, sin cambios
else if (!d || !d.barras) {
  texto(w, EN ? "No data yet. Open the Gastos app." : "Aún no hay datos. Abre la app Gastos.", Font.systemFont(13), C.texto);
} else {
  // sin cuenta conjunta, calcular() da solo «Personal» (global = personal): se enseña esa, elija lo que elija
  const soloPer = !d.barras.some((b) => b.nombre === "Conjunta (total)");
  const orden = soloPer ? ["Personal"] : [O.personal && "Personal", O.conjunta && "Conjunta (total)", O.global && "Global"].filter(Boolean);
  const barras = orden.map((n) => d.barras.find((b) => b.nombre === n)).filter(Boolean)
    .map((b) => b.nombre === "Conjunta (total)"   // conjunta: tu mitad (gasto y presupuesto a la mitad)
      ? Object.assign({}, b, {nombre: "Conjunta", gastado: b.gastado / 2, presupuesto: b.presupuesto / 2})
      : Object.assign({}, b, soloPer ? {sinNombre: true} : {}));
  alDia(Object.assign(d, {barras}));   // €/día, límite, color y triangulito con las cifras ya a la mitad
  const grande = familia === "large" || familia === "extraLarge";
  // los fallos de los bancos no se enseñan (quedan en registro_errores.txt); nada técnico de la API, aunque venga de un ultimo.json antiguo
  const avisos = (d.avisos || []).filter((t) => !/\bAPI\b/.test(t));
  const resta = d.dias_mes - d.dia;

  // Cabecera: MES a la izquierda, días que quedan a la derecha
  {
    const cab = w.addStack();
    const f = Font.semiboldSystemFont(grande ? 13 : 11);
    // el presupuesto es solo gasto variable: «DICIEMBRE · GASTO VARIABLE» (en el pequeño no cabe, solo el mes)
    texto(cab, (EN ? MONTHS : MESES)[+d.mes.split("-")[1] - 1].toUpperCase() + (familia === "small" ? "" : EN ? " · VARIABLE SPENDING" : " · GASTO VARIABLE"), f, C.tenue);
    cab.addSpacer();
    if (O.quedan) texto(cab, EN ? (resta === 0 ? "last day" : resta === 1 ? "1 day left" : resta + " days left") : resta === 0 ? "último día" : resta === 1 ? "queda 1 día" : "quedan " + resta + " días", f, C.tenue);
  }
  w.addSpacer();
  if (familia === "small") {
    const W = 126;
    barras.forEach((b, i) => {
      if (i) w.addSpacer(8);
      const l = w.addStack(); l.centerAlignContent();
      if (!b.sinNombre) texto(l, nombreDe(b), Font.semiboldSystemFont(12), C.texto); l.addSpacer(); if (O.dia) pildora(l, b, 10);
      w.addSpacer(3);
      const c = w.addStack(); c.bottomAlignContent(); cifras(c, b, 14); c.addSpacer();
      if (SIN_PPTO || b.sin_presupuesto) return;   // r6 · sin presupuesto no hay barra
      w.addSpacer(1);
      const img = w.addImage(dibujarBarra(W, 8, b.gastado, b.presupuesto, C[b.color], b.marca));
      img.imageSize = new Size(W, 8 + TRI);
    });
  } else {
    const ancho = 306;
    barras.forEach((b, i) => { if (i) w.addSpacer(grande ? 26 : 14); fila(w, b, ancho, grande); });
  }
  w.addSpacer();
  // datos de ejemplo: una línea gris al pie, para que no se confundan con los tuyos
  if (SIN_PPTO && !d.demo && !avisos.length) { const pie = w.addStack(); pie.addSpacer(); texto(pie, EN ? "No budget" : "Sin presupuesto", Font.systemFont(familia === "small" ? 9 : 10), C.tenue); pie.addSpacer(); }
  if (d.demo) { const pie = w.addStack(); pie.addSpacer(); texto(pie, EN ? "Sample data" : "Datos de ejemplo", Font.systemFont(familia === "small" ? 9 : 10), C.tenue); pie.addSpacer(); }
  if ((d.faltan || []).length) { const pie = w.addStack(); pie.addSpacer(); texto(pie, (EN ? "Missing data from " : "Faltan datos de ") + d.faltan.join(", "), Font.systemFont(familia === "small" ? 9 : 10), C.tenue); pie.addSpacer(); }   // r23
  // Pie solo si hay algo que avisar (error al leer un banco, etc.)
  else if (avisos.length) {
    const pie = w.addStack(); pie.centerAlignContent(); pie.addSpacer();
    const tam = familia === "small" ? 9 : 10;
    const simbolo = SFSymbol.named("exclamationmark.triangle");
    simbolo.applyFont(Font.systemFont(tam));
    const ico = pie.addImage(simbolo.image);
    ico.imageSize = new Size(tam + 1, tam + 1); ico.tintColor = C.ambar;
    pie.addSpacer(3);
    texto(pie, avisoEN(avisos[0]), Font.systemFont(tam), C.ambar);
    pie.addSpacer();
  }
}


// ================= r6/r7 · widget nuevo (presupuesto.json con v: 2, solo instalaciones nuevas) =================
// Qué mide (AJ.widget.mide): variable (lo del presupuesto) · total (variables + fijos, frente a presupuesto + fijos del mes) · fijos (frente a
// la media de fijos de los meses anteriores: «de ~80 € habituales»). Estilo (AJ.widget.estilo): W-1 barras · W-2 anillo · W-3 cifra · W-4 gráfica.
// Pequeño: una cuenta y una cifra. Mediano: cada cuenta (o la cifra grande, o la gráfica). Grande: lo del mediano + ritmo del mes + categorías.
// Tema: auto (Color.dynamic: sigue al iPhone), claro u oscuro. Color: neutro o el degradado del fondo de la app.
// Barras y textos son pilas y textos (cambian solos con el tema). Anillos y gráficas son imágenes (DrawContext): en «auto» se dibujan con el
// tema que tenga el iPhone al pintarlas (Device.isUsingDarkAppearance) y con colores que se leen en los dos.
function pintarV2(w, d) {
  const W = d.widget || {}, pal = d.fondo || {}, ac = d.acento || {claro: "#007AFF", oscuro: "#0A84FF"};
  const tema = W.tema || "auto", app = W.color === "app", mide = W.mide || "variable", estilo = W.estilo || "barras";
  let oscIm = tema === "oscuro"; if (tema === "auto") { try { oscIm = Device.isUsingDarkAppearance(); } catch (e) {} }
  const K = (cl, os, a1, a2) => { const c1 = new Color(cl, a1 == null ? 1 : a1), c2 = new Color(os, a2 == null ? 1 : a2);
    return tema === "claro" ? c1 : tema === "oscuro" ? c2 : Color.dynamic(c1, c2); };
  const acW = K(ac.claro, ac.oscuro), acIm = oscIm ? ac.oscuro : ac.claro;
  const P = {
    texto: K("#000000", "#FFFFFF"), tenue: K("#8E8E93", "#98989D"),
    pista: app ? K("#000000", "#FFFFFF", 0.08, 0.14) : K("#EDEDF2", "#3A3A3C"),
    verde: K("#28A745", "#30D158"), ambar: K("#E08A00", "#FF9F0A"), rojo: K("#FF3B30", "#FF453A"), exceso: K("#9E2F2F", "#D0605A"), gris: K("#8E8E93", "#98989D"), acento: acW,
    tverde: K("#E4F4EA", "#30D158", 1, 0.18), tambar: K("#FFF1D6", "#FF9F0A", 1, 0.18), trojo: K("#FDE7E6", "#FF453A", 1, 0.18), tgris: K("#EDEDF2", "#FFFFFF", 1, 0.1), tacento: K(ac.claro, ac.oscuro, 0.14, 0.2),
  };
  const HEX = {verde: ["#28A745", "#30D158"], ambar: ["#E08A00", "#FF9F0A"], rojo: ["#FF3B30", "#FF453A"], gris: ["#8E8E93", "#98989D"], acento: [ac.claro, ac.oscuro]};
  if (app) { const g = new LinearGradient(); const cl = pal.claro || ["#C9D4FB", "#DDE4FC", "#EEF1FA"], os = pal.oscuro || ["#1C2547", "#131A33", "#0B0E1A"];
    g.colors = [K(cl[0], os[0]), K(cl[2], os[2])]; g.locations = [0, 1]; w.backgroundGradient = g; }
  else w.backgroundColor = K("#FFFFFF", "#1C1C1E");
  const familia = config.widgetFamily || "medium", grande = familia === "large" || familia === "extraLarge", peq = familia === "small";
  const dia = Math.max(1, d.dia), dias = d.dias_mes, resta = dias - dia, sinP = !!d.sin_presupuesto, u = d.umbrales || {ambar: 90, rojo: 100};
  // cada cuenta, ya con lo que mide: g (gastado), t (tope o null), serie (acumulada del día 0 a hoy), color
  const soloPer = !d.barras.some((b) => b.nombre === "Conjunta (total)");
  const todas = {};
  for (const b of d.barras) {
    const conj = b.nombre === "Conjunta (total)", f = conj ? 0.5 : 1, k = b.nombre === "Personal" ? "personal" : conj ? "conjunta" : "global";
    const gv = b.gastado * f, pv = sinP || b.sin_presupuesto ? null : b.presupuesto * f, gf = (b.fijos || 0) * f, mf = b.fijos_media == null ? null : b.fijos_media * f;
    const sv = (b.serie || []).map((x) => x * f), sf = (b.serie_fijos || []).map((x) => x * f);
    const g = mide === "fijos" ? gf : mide === "total" ? gv + gf : gv, t = mide === "fijos" ? (mf > 0.5 ? mf : null) : mide === "total" ? (pv == null ? null : pv + gf) : pv;
    const serie = mide === "fijos" ? sf : mide === "total" ? sv.map((x, i) => x + (sf[i] || 0)) : sv;
    let color = "gris";
    if (mide === "fijos") color = "acento";
    else if (t) { const r = Math.round(100 * (g / dia) / (t / dias)); color = g > t || r > u.rojo ? "rojo" : r > u.ambar ? "ambar" : "verde"; }
    todas[k] = {k, nombre: soloPer ? "" : conj ? "Conjunta" : b.nombre, g, t, serie, color, alDia: g / dia, limite: t ? t / dias : null};
  }
  const NOMBRE = (c) => !c.nombre ? (EN ? "Personal" : "Personal") : EN ? NOMBRE_EN[c.nombre] || c.nombre : NOMBRE_ES[c.nombre] || c.nombre;
  const corto = (c) => NOMBRE(c);   // r9b · H-11: «Conjunta (½)», como en la app
  const cifraDe = (c, cifra) => {   // [cifra grande, lo de debajo]
    if (mide === "fijos") return [eur(c.g), c.t ? (EN ? "of ~" + eur(c.t) + " usual" : "de ~" + eur(c.t) + " habituales") : (EN ? "first month" : "primer mes")];
    if (!c.t) return [eur(c.g), EN ? "spent" : "gastado"];   // sin presupuesto: nada de «0 €»
    if (cifra === "queda") { const q = c.t - c.g; return [eur(Math.abs(q)), q >= 0 ? (EN ? "left" : "te quedan") : (EN ? "over" : "de más")]; }
    if (cifra === "dia") return [eur(c.alDia), (EN ? "a day · limit " : "al día · límite ") + eur(c.limite)];
    return [eur(c.g), (EN ? "of " : "de ") + eur(c.t)];
  };
  const rojoSi = (c, cifra) => c.t && c.g > c.t && (ROJO22 ? true : (cifra === "queda" || mide !== "variable")) ? P.rojo : P.texto;
  const MIDE = {variable: EN ? "VARIABLE SPENDING" : "GASTO VARIABLE", total: EN ? "TOTAL SPENDING" : "GASTO TOTAL", fijos: EN ? "FIXED" : "FIJOS"}[mide];
  const MES = (EN ? MONTHS : MESES)[+d.mes.split("-")[1] - 1].toUpperCase();
  const quedanTx = EN ? (resta === 0 ? "last day" : resta === 1 ? "1 day left" : resta + " days left") : resta === 0 ? "último día" : resta === 1 ? "queda 1 día" : "quedan " + resta + " días";
  // r18 · triangulito de «lo que tocaba llevar hoy» (día / días del mes × tope), como en el widget clásico: solo si vas gastando más rápido
  // que el ritmo y sin pasarte del tope. En el hueco de encima de la barra (como mínimo 5 px), en #3A3A3C (en oscuro, #D1D1D6)
  const marcaV2 = (st, ancho, hueco, c) => { const hh = Math.max(5, hueco);
    if (!c.t || mide === "fijos" || !(c.g <= c.t && c.g > c.t * dia / dias)) { st.addSpacer(hueco); return; }
    const fr = Math.min(1, dia / dias), th = Math.min(6, hh), tw = th * 10 / 6;
    const dc = new DrawContext(); dc.size = new Size(ancho, hh); dc.opaque = false; dc.respectScreenScale = true;
    const x = Math.min(Math.max(fr * ancho, tw / 2), ancho - tw / 2), t = new Path();
    t.addLines([new Point(x - tw / 2, hh - th), new Point(x + tw / 2, hh - th), new Point(x, hh)]); t.closeSubpath();
    dc.addPath(t); dc.setFillColor(new Color(oscIm ? "#D1D1D6" : "#3A3A3C")); dc.fillPath();
    const im = st.addImage(dc.getImage()); im.imageSize = new Size(ancho, hh); };
  const pista = (st, ancho, alto, c) => {   // barra: pista = tope; lo gastado en su color; si te pasas, el exceso en rojo oscuro
    const b = st.addStack(); b.size = new Size(ancho, alto); b.cornerRadius = alto / 2; b.backgroundColor = P.pista; b.layoutHorizontally();
    const g = c.g, p = c.t || 0, col = P[c.color];
    if (g > p && p > 0) { b.backgroundColor = P.exceso; const x = b.addStack(); x.size = new Size(Math.max(2, ancho * p / g), alto); x.backgroundColor = col; b.addSpacer(); }
    else if (p > 0 && g > 0) { const x = b.addStack(); x.size = new Size(Math.max(alto, ancho * Math.min(1, g / p)), alto); x.cornerRadius = alto / 2; x.backgroundColor = col; b.addSpacer(); }
    else b.addSpacer();
  };
  const pild = (st, c, tam) => { const p = st.addStack(); p.backgroundColor = P["t" + c.color]; p.cornerRadius = 8; p.setPadding(2, 7, 2, 7);
    texto(p, eur(c.alDia) + (EN ? "/day" : "/día"), Font.semiboldSystemFont(tam), P[c.color]); };
  const cabecera = (izq, der, tam) => { const cb = w.addStack(); cb.layoutHorizontally(); const f = Font.semiboldSystemFont(tam || (grande ? 13 : 11));
    texto(cb, izq, f, P.tenue); cb.addSpacer(); if (der) texto(cb, der, f, P.tenue); return cb; };
  const ks0 = soloPer ? ["personal"] : ["personal", "conjunta", "global"].filter((k) => W[k] !== false && (k !== "global" || W.global));
  const ks = (ks0.length ? ks0 : ["personal"]).filter((k) => todas[k]);
  const cPeq = todas[!soloPer && todas[(W.peq || {}).cuenta] ? W.peq.cuenta : "personal"] || todas.personal;
  let cifraPeq = (W.peq || {}).cifra || "queda", cifraMed = W.cifra || "gastado";
  const ancho = 306;
  // ---- piezas ----
  const anillo = (st, c, dd, grosor, cent) => {   // anillo de Actividad: imagen de fondo y, encima, el % en texto
    const s = st.addStack(); s.size = new Size(dd, dd); s.backgroundImage = anilloIm(c, dd, grosor); s.layoutVertically(); s.centerAlignContent();
    s.addSpacer(); const r = s.addStack(); r.layoutHorizontally(); r.addSpacer();
    texto(r, c.t ? Math.round(Math.max(0, c.g) / c.t * 100) + " %" : "—", Font.boldSystemFont(cent), P.texto); r.addSpacer();
    if (dd > 80 && c.t) { const r2 = s.addStack(); r2.layoutHorizontally(); r2.addSpacer(); texto(r2, EN ? "used" : "usado", Font.systemFont(10), P.tenue); r2.addSpacer(); }
    s.addSpacer(); return s; };
  const anilloIm = (c, dd, grosor) => { const dc = new DrawContext(); dc.size = new Size(dd, dd); dc.opaque = false; dc.respectScreenScale = true;
    const r = (dd - grosor) / 2, cx = dd / 2, arco = (frac, col) => { const n = Math.max(2, Math.round(80 * frac)), pa = new Path();
      for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + 2 * Math.PI * frac * i / n, pt = new Point(cx + r * Math.cos(a), cx + r * Math.sin(a)); if (i) pa.addLine(pt); else pa.move(pt); }
      dc.addPath(pa); dc.setStrokeColor(new Color(col)); dc.setLineWidth(grosor); dc.strokePath(); };
    arco(1, oscIm ? "#3A3A3C" : "#E5E5EA");
    const fr = c.t ? Math.min(1, Math.max(0, c.g) / c.t) : 0; if (fr > 0.002) { arco(fr, HEX[c.color][oscIm ? 1 : 0]);
      for (const a of [-Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * fr]) { dc.setFillColor(new Color(HEX[c.color][oscIm ? 1 : 0])); dc.fillEllipse(new Rect(cx + r * Math.cos(a) - grosor / 2, cx + r * Math.sin(a) - grosor / 2, grosor, grosor)); } }
    return dc.getImage(); };
  const grafica = (c, Wd, Hd, conCifras) => { const im = w.addImage(graficaV2(c.serie, c.t, dia, dias, acIm, oscIm, Wd, Hd, conCifras)); im.imageSize = new Size(Wd, Hd); return im; };
  const filaBarra = (c, i, tamN) => {   // W-1: nombre · pastilla €/día · límite · cifra; debajo la barra
    if (i) w.addSpacer(grande ? 14 : 12);
    const f = w.addStack(); f.layoutHorizontally(); f.centerAlignContent();
    if (c.nombre) texto(f, NOMBRE(c), Font.semiboldSystemFont(tamN || (grande ? 15 : 14)), P.texto);
    if (W.dia !== false && mide !== "fijos") { if (c.nombre) f.addSpacer(6); pild(f, c, grande ? 12 : 11); }
    if (W.limite !== false && c.limite && mide !== "fijos") { f.addSpacer(5); texto(f, (EN ? "limit " : "límite ") + eur(c.limite), Font.systemFont(grande ? 12 : 11), P.tenue); }   // r10a · H-9: con moneda
    f.addSpacer();
    const cc = f.addStack(); cc.layoutHorizontally(); cc.bottomAlignContent(); const tam = grande ? 17 : 16;
    if (!c.t) texto(cc, eur(c.g), Font.boldSystemFont(tam), P.texto);
    else if (cifraMed === "queda" && mide !== "fijos") { const q = c.t - c.g; texto(cc, eur(Math.abs(q)), Font.boldSystemFont(tam), q < 0 ? P.rojo : P.texto);
      texto(cc, q >= 0 ? (EN ? " left" : " te quedan") : (EN ? " over" : " de más"), Font.systemFont(tam - 5), P.tenue); }
    else { texto(cc, EN ? eur(c.g) : miles(c.g), Font.boldSystemFont(tam), c.g > c.t && mide !== "fijos" ? P.exceso : P.texto);
      texto(cc, (mide === "fijos" ? " / ~" : " / ") + eur(c.t), Font.systemFont(tam - 4), P.tenue); }
    if (c.t) { marcaV2(w, ancho, grande ? 4 : 3, c); pista(w, ancho, grande ? 10 : 9, c); }
  };
  const pie = () => { w.addSpacer(); const nota = (d.faltan || []).length ? (EN ? "Missing data from " : "Faltan datos de ") + d.faltan.join(", ") : sinP && mide !== "fijos" ? (EN ? "No budget" : "Sin presupuesto") : d.demo ? (EN ? "Sample data" : "Datos de ejemplo") : null;
    if (nota) { const pi = w.addStack(); pi.addSpacer(); texto(pi, nota, Font.systemFont(peq ? 9 : 10), P.tenue); pi.addSpacer(); } };
  if (mide === "fijos") { cifraPeq = "gastado"; cifraMed = "gastado"; }
  if (!cPeq.t && cifraPeq !== "dia") cifraPeq = "gastado";
  // ================= pequeño =================
  if (peq) {
    const [a, b] = cifraDe(cPeq, cifraPeq);
    if (estilo === "anillo") {
      cabecera(corto(cPeq).toUpperCase(), W.quedan !== false ? resta + " d" : "", 11); w.addSpacer();
      const r = w.addStack(); r.layoutHorizontally(); r.addSpacer(); anillo(r, cPeq, 84, 11, 18); r.addSpacer(); w.addSpacer(4);
      const f = w.addStack(); f.layoutHorizontally(); f.addSpacer(); texto(f, a, Font.boldSystemFont(13), rojoSi(cPeq, cifraPeq)); texto(f, " " + b, Font.systemFont(10), P.tenue); f.addSpacer();
      return pie();
    }
    if (estilo === "cifra") {
      cabecera(MIDE.split(" ").pop(), "", 11); w.addSpacer();
      const t = texto(w, a.replace(" " + SIM, "").replace(SIM, ""), Font.boldSystemFont(40), rojoSi(cPeq, cifraPeq)); t.minimumScaleFactor = 0.5;
      texto(w, SIM + " · " + b, Font.systemFont(12), P.tenue);
      if (cPeq.t) { marcaV2(w, 126, 8, cPeq); pista(w, 126, 3, cPeq); }
      return pie();
    }
    if (estilo === "grafica") {
      cabecera(corto(cPeq).toUpperCase(), "", 11); w.addSpacer(4);
      texto(w, a, Font.boldSystemFont(24), rojoSi(cPeq, cifraPeq)).minimumScaleFactor = 0.6; texto(w, b, Font.systemFont(11), P.tenue);
      w.addSpacer(); grafica(cPeq, 130, 52, false);
      return pie();
    }
    cabecera(soloPer ? MES : corto(cPeq).toUpperCase(), W.quedan !== false ? resta + " d" : "", 11); w.addSpacer();
    texto(w, a, Font.boldSystemFont(30), rojoSi(cPeq, cifraPeq)).minimumScaleFactor = 0.5;
    texto(w, b, Font.systemFont(12), P.tenue); w.addSpacer(cPeq.t ? 2 : 8);
    if (cPeq.t) { marcaV2(w, 126, 6, cPeq); pista(w, 126, 7, cPeq); w.addSpacer(6); }
    if (mide !== "fijos") texto(w, cifraPeq === "dia" ? eur(cPeq.g) + (cPeq.t ? " / " + eur(cPeq.t) : "") : eur(cPeq.alDia) + (EN ? "/day" : "/día") + (cPeq.limite ? " · " + (EN ? "limit " : "límite ") + eur(cPeq.limite) : ""), Font.systemFont(10.5), P.tenue);
    return pie();
  }
  // ================= mediano (y la parte de arriba del grande) =================
  const c0 = todas[ks[0]] || todas.personal;
  if (estilo === "grafica") {
    const [a, b] = cifraDe(c0, cifraMed);
    const fila = w.addStack(); fila.layoutHorizontally();
    const iz = fila.addStack(); iz.layoutVertically(); iz.size = new Size(112, grande ? 130 : 0);
    texto(iz, MES, Font.semiboldSystemFont(11), P.tenue); iz.addSpacer(8);
    texto(iz, NOMBRE(c0), Font.semiboldSystemFont(12), P.texto);
    texto(iz, a, Font.boldSystemFont(26), rojoSi(c0, cifraMed)).minimumScaleFactor = 0.5; texto(iz, b, Font.systemFont(11), P.tenue);
    iz.addSpacer(); if (W.quedan !== false) texto(iz, quedanTx, Font.systemFont(11), P.tenue);
    fila.addSpacer(10);
    const im = fila.addImage(graficaV2(c0.serie, c0.t, dia, dias, acIm, oscIm, 190, 110, true)); im.imageSize = new Size(184, 106);
    if (grande) { w.addSpacer(12); ks.forEach((k, i) => filaBarra(todas[k], i, 14)); }
  } else {
    cabecera(MES + " · " + MIDE, W.quedan !== false ? quedanTx : "");
    if (estilo === "anillo") {
      w.addSpacer(grande ? 12 : null);
      const r = w.addStack(); r.layoutHorizontally(); r.addSpacer();
      ks.slice(0, 3).forEach((k) => { const c = todas[k], [a, b] = cifraDe(c, cifraMed);
        const col = r.addStack(); col.layoutVertically(); col.centerAlignContent(); col.size = new Size(96, 0);
        const ra = col.addStack(); ra.layoutHorizontally(); ra.addSpacer(); anillo(ra, c, 62, 9, 13); ra.addSpacer(); col.addSpacer(3);
        for (const [t, fnt, cl] of [[corto(c), Font.semiboldSystemFont(12), P.texto], [a, Font.boldSystemFont(12), rojoSi(c, cifraMed)], [b, Font.systemFont(9.5), P.tenue]]) {
          const l = col.addStack(); l.layoutHorizontally(); l.addSpacer(); texto(l, t, fnt, cl); l.addSpacer(); }
        r.addSpacer(); });
    } else if (estilo === "cifra") {
      const [a, b] = cifraDe(c0, cifraMed);
      w.addSpacer();
      const fila = w.addStack(); fila.layoutHorizontally(); fila.bottomAlignContent();
      const iz = fila.addStack(); iz.layoutVertically();
      texto(iz, NOMBRE(c0), Font.semiboldSystemFont(13), P.texto);
      const n = iz.addStack(); n.layoutHorizontally(); n.bottomAlignContent();
      texto(n, a.replace(" " + SIM, "").replace(SIM, ""), Font.boldSystemFont(44), rojoSi(c0, cifraMed)).minimumScaleFactor = 0.5; texto(n, " " + SIM, Font.boldSystemFont(20), P.texto);
      texto(iz, b, Font.systemFont(12), P.tenue);
      fila.addSpacer();
      const de = fila.addStack(); de.layoutVertically();
      for (const k of ks.slice(1)) { const c = todas[k], l = de.addStack(); l.layoutHorizontally(); l.addSpacer(); texto(l, corto(c) + " ", Font.systemFont(12), P.tenue); texto(l, cifraDe(c, cifraMed)[0], Font.boldSystemFont(12), P.texto); }
      if (mide !== "fijos" && W.dia !== false) { const l = de.addStack(); l.layoutHorizontally(); l.addSpacer(); texto(l, EN ? "a day " : "al día ", Font.systemFont(12), P.tenue); texto(l, eur(c0.alDia), Font.boldSystemFont(12), P.texto); }
      if (c0.t) { marcaV2(w, ancho, 8, c0); pista(w, ancho, 4, c0); }
    } else {
      w.addSpacer(grande ? 10 : null);
      ks.forEach((k, i) => filaBarra(todas[k], i));
    }
    if (grande && W.grafica !== false && (c0.serie || []).length > 1) {
      w.addSpacer(14);
      const t = w.addStack(); t.layoutHorizontally();
      texto(t, (EN ? "PACE · " : "RITMO · ") + corto(c0).toUpperCase(), Font.semiboldSystemFont(11), P.tenue);
      t.addSpacer(); if (c0.t) texto(t, mide === "fijos" ? (EN ? "dashed = your usual" : "discontinua = lo habitual") : (EN ? "dashed = to finish on budget" : "discontinua = para acabar justo"), Font.systemFont(11), P.tenue);
      w.addSpacer(3); grafica(c0, ancho, 72, true);
    }
  }
  if (grande && W.cats !== false && mide !== "fijos" && (d.cats || []).length) {
    w.addSpacer(12);
    texto(w, EN ? "TOP CATEGORIES" : "MÁS GASTO", Font.semiboldSystemFont(11), P.tenue);
    for (const c of d.cats) {
      const r = w.addStack(); r.layoutHorizontally(); r.centerAlignContent(); r.size = new Size(ancho, 24);
      const ic = r.addStack(); ic.size = new Size(20, 24); ic.centerAlignContent(); texto(ic, c.icono, Font.systemFont(13), P.texto);
      r.addSpacer(8); texto(r, c.nombre, Font.systemFont(13), P.texto); r.addSpacer();
      texto(r, eur(c.importe), Font.semiboldSystemFont(13), P.texto);
    }
  }
  pie();
}
// gráfica acumulada del mes (W-4 y «ritmo» del grande): la línea en el acento, «para acabar justo» discontinua y la raya del tope, con las cifras
function graficaV2(s, tope, dia, dias, acento, osc, Wd, Hd, conCifras) {
  Wd = Wd || 306; Hd = Hd || 78;
  const dc = new DrawContext(); dc.size = new Size(Wd, Hd); dc.opaque = false; dc.respectScreenScale = true;
  const te = new Color(osc ? "#98989D" : "#8E8E93"), tx = new Color(osc ? "#FFFFFF" : "#000000"), ac = new Color(acento);
  const p0 = tope || 0, hoyV = s[Math.min(dia, s.length - 1)] || 0, der = conCifras ? 40 : 8;
  const x = (dd) => 6 + (dd - 1) / Math.max(1, dias - 1) * (Wd - 6 - der), mx = Math.max(p0, hoyV, 1) * 1.08, y = (v) => (conCifras ? 14 : 6) + (1 - Math.max(0, v) / mx) * (Hd - (conCifras ? 28 : 12));
  const linea = (pts, col, ancho, discontinua) => {
    if (discontinua) { for (let i = 0; i < 40; i += 2) { const a = i / 40, b2 = (i + 1) / 40, pa = new Path();
        pa.move(new Point(pts[0].x + (pts[1].x - pts[0].x) * a, pts[0].y + (pts[1].y - pts[0].y) * a)); pa.addLine(new Point(pts[0].x + (pts[1].x - pts[0].x) * b2, pts[0].y + (pts[1].y - pts[0].y) * b2));
        dc.addPath(pa); dc.setStrokeColor(col); dc.setLineWidth(ancho); dc.strokePath(); } return; }
    const pa = new Path(); pa.move(pts[0]); for (const q of pts.slice(1)) pa.addLine(q); dc.addPath(pa); dc.setStrokeColor(col); dc.setLineWidth(ancho); dc.strokePath(); };
  const tx2 = (t, px, py, col, tam, alin, negrita) => { dc.setFont(negrita ? Font.boldSystemFont(tam) : Font.systemFont(tam)); dc.setTextColor(col);
    if (alin === "c") dc.setTextAlignedCenter(); else if (alin === "r") dc.setTextAlignedRight(); else dc.setTextAlignedLeft();
    const an = 60, x0 = alin === "c" ? px - an / 2 : alin === "r" ? px - an : px; dc.drawTextInRect(t, new Rect(x0, py, an, tam + 4)); };
  // relleno suave bajo la línea (como Bolsa)
  const pts = [new Point(x(1), y(0))]; for (let dd = 1; dd <= Math.min(dia, s.length - 1); dd++) pts.push(new Point(x(dd), y(s[dd])));
  const area = new Path(); area.move(new Point(x(1), y(0))); for (const q of pts) area.addLine(q); area.addLine(new Point(pts[pts.length - 1].x, y(0))); area.closeSubpath();
  dc.addPath(area); dc.setFillColor(new Color(acento, 0.14)); dc.fillPath();
  if (p0 > 0) {
    linea([new Point(x(1), y(p0)), new Point(x(dias), y(p0))], new Color(osc ? "#98989D" : "#8E8E93", 0.5), 0.8);
    if (conCifras) tx2(miles(p0), x(dias) + 4, y(p0) - 7, te, 10, "l");
    linea([new Point(x(1), y(0)), new Point(x(dias), y(p0))], te, 1.2, true);
  }
  linea(pts, ac, 2.2);
  const ph = pts[pts.length - 1];
  dc.setFillColor(ac); dc.fillEllipse(new Rect(ph.x - 3.6, ph.y - 3.6, 7.2, 7.2));
  if (conCifras) {
    tx2(miles(hoyV), ph.x, Math.max(0, ph.y - 19), tx, 11, "c", true);
    tx2(EN ? "today" : "hoy", ph.x, Hd - 13, te, 10, "c");   // r10b · D-7: 10 px como mínimo
    tx2("1", x(1), Hd - 13, te, 10, "l"); tx2(String(dias), x(dias), Hd - 13, te, 10, "r");
  }
  return dc.getImage();
}

w.url = "scriptable:///run/" + encodeURIComponent(INST.nombre);  // al tocar el widget se abre la app
w.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);   // se le pide a iOS cada 5 min (iOS decide)
if (config.runsInWidget) Script.setWidget(w);
else if (familia === "large") await w.presentLarge(); else if (familia === "small" && d && d.v === 2) await w.presentSmall(); else await w.presentMedium();
Script.complete();
