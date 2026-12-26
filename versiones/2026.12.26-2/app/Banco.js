// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: red; icon-glyph: sf:wand.and.stars;
// Banco.js — módulo para Scriptable (iPhone). Descarga los movimientos y saldos de tus bancos
// (Enable Banking), los clasifica y deja preparados movimientos.json (para la app Gastos) y
// presupuesto.json (para el widget).
//
// Todo lo que es de cada persona (sus cuentas, sus reglas, su pareja, sus presupuestos…) vive en
// Gastos/banco/config.json, nunca en este código. Ver «config.json» más abajo.
//
// Lo usan Gastos.js (botón «Actualizar») y Presupuesto.js (el widget, unas 3 veces al día).
// Los datos viven en iCloud Drive > Scriptable > Gastos > banco. La clave privada está en el
// llavero del iPhone (Keychain «enablebanking_clave»), nunca en un archivo.
//
// INSTANCIA: el mismo código sirve para la app de verdad («Gastos») y para una copia de prueba aislada («Gastos Prueba»:
// otra carpeta, otra entrada del llavero, otro widget y otros nombres de script). prueba/generar.js crea los scripts de
// prueba cambiando SOLO el bloque de abajo (igual en Gastos.js, Banco.js y Presupuesto.js). No lo edites a mano.
// >>> INSTANCIA
const INST = Object.assign({nombre: "Overa", carpeta: "Overa", modulo: "OveraApp/actual/Banco", widgetScript: "Overa", llavero: "overa_clave", widget: "Overa/presupuesto.json", slug: "overa", prueba: false}, (() => { try { const x = globalThis.__overa_inst; return x && typeof x === "object" ? x : {}; } catch (e) { return {}; } })());
// <<< INSTANCIA

// ================= bytes, base64 y UTF-8 =================
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function b64dec(s) {
  s = s.replace(/[^A-Za-z0-9+/]/g, "");
  const out = [];
  let buf = 0, bits = 0;
  for (const ch of s) {
    buf = (buf << 6) | B64.indexOf(ch); bits += 6;
    if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 255); }
  }
  return Uint8Array.from(out);
}
function b64url(bytes) {
  let s = "", i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    s += B64[n >> 18 & 63] + B64[n >> 12 & 63] + B64[n >> 6 & 63] + B64[n & 63];
  }
  if (i < bytes.length) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8);
    s += B64[n >> 18 & 63] + B64[n >> 12 & 63] + (i + 1 < bytes.length ? B64[n >> 6 & 63] : "");
  }
  return s.replace(/\+/g, "-").replace(/\//g, "_");
}
function utf8(str) {
  const out = [];
  for (const ch of str) {
    let c = ch.codePointAt(0);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | c >> 6, 0x80 | c & 63);
    else if (c < 0x10000) out.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63);
    else out.push(0xf0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63);
  }
  return Uint8Array.from(out);
}
const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");

// ================= SHA-256 =================
const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
  0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f,
  0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70,
  0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
function sha256(msg) {
  const l = msg.length, nb = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(nb);
  m.set(msg); m[l] = 0x80;
  const bitsHi = Math.floor(l / 0x20000000), bitsLo = (l << 3) >>> 0;
  m[nb - 8] = bitsHi >>> 24; m[nb - 7] = bitsHi >>> 16 & 255; m[nb - 6] = bitsHi >>> 8 & 255; m[nb - 5] = bitsHi & 255;
  m[nb - 4] = bitsLo >>> 24; m[nb - 3] = bitsLo >>> 16 & 255; m[nb - 2] = bitsLo >>> 8 & 255; m[nb - 1] = bitsLo & 255;
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], w = new Array(64);
  const r = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < nb; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = (m[o + 4 * i] << 24 | m[o + 4 * i + 1] << 16 | m[o + 4 * i + 2] << 8 | m[o + 4 * i + 3]) >>> 0;
    for (let i = 16; i < 64; i++) {
      const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  const out = new Uint8Array(32);
  H.forEach((x, i) => { out[4 * i] = x >>> 24; out[4 * i + 1] = x >>> 16 & 255; out[4 * i + 2] = x >>> 8 & 255; out[4 * i + 3] = x & 255; });
  return out;
}

// ================= clave RSA (PEM PKCS#8 o PKCS#1) y firma RS256 =================
function leerDER(b, pos) {   // -> {tag, ini, fin, sig}
  const tag = b[pos];
  let len = b[pos + 1], p = pos + 2;
  if (len & 0x80) { const n = len & 0x7f; len = 0; for (let i = 0; i < n; i++) len = len * 256 + b[p++]; }
  return {tag, ini: p, fin: p + len};
}
const aBig = (b) => b.length ? BigInt("0x" + hex(b)) : 0n;
function claveRSA(pem) {
  let der = b64dec(pem.replace(/-----[^-]+-----/g, ""));
  let s = leerDER(der, 0), p = s.ini;
  let v = leerDER(der, p); p = v.fin;   // versión
  const sig = leerDER(der, p);
  if (sig.tag === 0x30) {   // PKCS#8: AlgorithmIdentifier y luego OCTET STRING con la clave PKCS#1
    const oct = leerDER(der, sig.fin);
    der = der.slice(oct.ini, oct.fin);
    s = leerDER(der, 0); p = s.ini; v = leerDER(der, p); p = v.fin;
  }
  const nums = [];
  while (p < s.fin && nums.length < 8) { const x = leerDER(der, p); nums.push(aBig(der.slice(x.ini, x.fin))); p = x.fin; }
  const [n, e, d, P, Q, dp, dq, qi] = nums;
  return {n, e, d, p: P, q: Q, dp, dq, qi, k: Math.ceil(n.toString(16).length / 2)};
}
function modPow(b, e, m) {
  let r = 1n; b %= m;
  while (e > 0n) { if (e & 1n) r = r * b % m; e >>= 1n; b = b * b % m; }
  return r;
}
const DIGEST_SHA256 = "3031300d060960864801650304020105000420";
function firmar(clave, datos) {   // RSASSA-PKCS1-v1_5 con SHA-256
  const h = hex(sha256(datos)), t = DIGEST_SHA256 + h;
  const relleno = "ff".repeat(clave.k - 3 - t.length / 2);
  const m = BigInt("0x0001" + relleno + "00" + t);
  // CRT: mucho más rápido que m^d mod n
  const m1 = modPow(m, clave.dp, clave.p), m2 = modPow(m, clave.dq, clave.q);
  let hh = (clave.qi * (m1 - m2)) % clave.p; if (hh < 0n) hh += clave.p;
  const s = (m2 + hh * clave.q).toString(16).padStart(clave.k * 2, "0");
  return Uint8Array.from(s.match(/../g).map((x) => parseInt(x, 16)));
}
function tokenJWT(clave, appId, ahoraSeg) {
  const cab = b64url(utf8(JSON.stringify({typ: "JWT", alg: "RS256", kid: appId})));
  const cue = b64url(utf8(JSON.stringify({iss: "enablebanking.com", aud: "api.enablebanking.com", iat: ahoraSeg, exp: ahoraSeg + 3600})));
  return cab + "." + cue + "." + b64url(firmar(clave, utf8(cab + "." + cue)));
}

// ================= config.json (lo de cada persona) =================
// Gastos/banco/config.json. Todo es opcional salvo app_id:
//   app_id, pais                       Enable Banking
//   nombres_propios: ["NOMBRE APELLIDO"] cómo escriben los bancos tu nombre (traspasos entre tus cuentas)
//   pareja: {nombre, nombre_largo, en_banco: ["NOMBRE APELLIDO"], restar}   quien comparte contigo la conjunta
//           (se acepta también el antiguo nombres_pareja)
//   cuentas: {"<4 últimos del IBAN>": {nombre, corto, dinero}}   nombre y grupo de dinero de cada cuenta
//   reglas_categoria: [[categoría, "patrón|patrón", n?]]  tus comercios; se añaden a la regla de esa categoría
//           (n: si la categoría sale varias veces en las reglas de abajo, en cuál; por defecto, la primera)
//   reglas_fijas: [{cuenta, signo, importe, margen, tipo, motivo}]   p. ej. un ingreso fijo en una cuenta
//   bancos_con_historico: ["Banco"]     bancos cuyo pasado ya está en historico.json (no se pide historial)
//   frecuencia: {"Banco": horas}        cada cuánto lo actualiza el widget solo (8 h por defecto)
//   presupuestos: {personal, conjunta}  por defecto, si en la app no has puesto ninguno
//   inicio_bancos, excluir_siempre, ingresos, umbrales_color
const INGRESOS_POR_DEFECTO = {
  restan: ["Bizum", "Transfer from", "Payment from", "Transferencia de", "Refund", "Devolución", "Devolucion", "Reembolso",
    "Abono compra", "Anulación", "Anulacion"],
  ignorar: ["Nómina", "Nomina", "Salario", "Intereses", "Interest", "AEAT", "Hacienda", "Beca", "Cashback", "Dividend", "Dividendo"],
  resto: "ignorar", amigos: [],
};
const SIMBOLO = {EUR: "€", GBP: "£", USD: "$"};
const ORDEN_SALDO = ["ITBD", "CLBD", "XPCD", "ITAV", "CLAV", "OTHR"];
// Reglas de categoría genéricas: cadenas y palabras que valen para cualquiera. Las de cada persona
// (sus caseros, su universidad, sus viajes…) van en config.json › reglas_categoria y se suman a estas.
const REGLAS_CAT = [
  ["Vivienda", ""],
  ["Suministros y casa", "Zara Home|e\\.on next|Thames Water|Hyperoptic|Dry Cleaner|Tintoreria|Home Needs|IKEA|Pound ?[Ss]hop|Poundland|Robert Dyas|Ferreter|Leyland|Verdecora|Bazar|Clarel|Flying Tiger"],
  ["Educación", ""],
  ["Golf y deporte", "golf|Padel|Decathlon|Tennis|Club Deportivo|Leisure"],
  ["Viajes", "Divers|Diving|Fast Boat|Iberia|British Airways|EasyJet|Ryanair|Vueling|eDreams|Booking|Hotel|Resort|Holafly|Immigration|Helicopter|Ski|Trip\\.com|CarTrawler|Green Motion|Car - Hire|Airport|Aeropuerto|Swissport|Gate Gourmet|Immfly|Avolta|World Duty|Villa|Lodge|Spa|Chalet|Avanti|GWR|National Express|Heathrow|Railcard|Airport Bus"],
  ["Supermercado", "Ocado|^Dia$|Waitrose|Asda|Tesco|Sainsbury|Co-op|ALDI|Lidl|Mercadona|Marks & Spencer|Food & Wine|Food Centre|Supermarket|Nisa|Londis|Costcutter|Alcampo|Merca|Alimentacion|Frutas|Panaderia|Corner Shop|Spar|Tiendas 7x24"],
  ["Transporte", "Uber Boat|Transport for London|Bolt|Uber$|Lime|Santander Cycles|Taxi|Cab|Curb|Repsol|BP$|Galp|Shell|Esso|Moeve|TotalEnergies|Estación de Servicio|E\\.s\\. |Telpark|Parking|Autopistas|Arriva|Paymeter|Norauto|Autogrill"],
  ["Suscripciones y apps", "^Apple$|OpenAI|Claude|Canva|Lovable|Amazon Prime"],
  ["Salud y cuidado personal", "^Dr |Boots|Farmacia|Fcia|Pharmacy|Specsavers|Vision Direct|Peluquer|Barber"],
  // opción A (13 categorías, dic 2026): comisiones → Facturas («Suministros y casa»); tabaco y eventos → Otros
  ["Suministros y casa", "RETENCI[OÓ]N FISCAL|CUOTA T\\. VISA|Comisi[oó]n"],
  ["Otros", "Estanco|Tabac|Le-Vap|Vuse"],
  ["Compras y ropa", "Amazon|Harrods|El Corte Ingl|Massimo Dutti|UNIQLO|H&M|TK Maxx|Temu|Patagonia|WhSmith|Ryman|dhl"],
  ["Otros", "Event Tickets|Entradas|Tickets|Vivaticket|Fourvenues|Resident Advisor|Kinepolis|Taquilla"],
];
// r27 · reglas 59 y 60 (15 dic): categoría «Ocio» (eventos, entradas, cine, museos, zoos, excursiones…) y cuatro reglas genéricas para que
// «Otros» se quede en lo mínimo: alquiler de coches → Viajes; recarga de coche eléctrico → Transporte; panadería y café → Restaurantes;
// «Flyingtiger» junto → Facturas. Con OCIO27 = false, como antes. Lo que pusiste a mano en la app no cambia nunca (manda sobre esto)
const OCIO27 = true;
if (OCIO27) {
  REGLAS_CAT[REGLAS_CAT.length - 1] = ["Ocio", "Event Tickets|Entradas|Tickets|Vivaticket|Fourvenues|Resident Advisor|Kin[eé]polis|Taquilla|Ticketmaster|Eventbrite|DICE\\b|See Tickets|Cinema|\\bCines?\\b|Odeon|\\bVue\\b|Cineworld|Yelmo|Cinesa|Museo|Museum|Galer[ií]a|Gallery|Teatro|Theatre|Theater|\\bZoo\\b|Acuario|Aquarium|Wildlife Park|Safari Park|Theme Park|Parque de atracciones|Bolera|Bowling|Escape Room|Concierto|Concert|Boat Trip|River Cruise|Waterbus"];
  REGLAS_CAT.push(["Viajes", "\\bSixt\\b|Europcar|Hertz|\\bAvis\\b|Enterprise Rent|Budget Rent|Goldcar|Record Go|Car Hire|Alquiler de coches"],
    ["Transporte", "Gridserve|Pod Point|Ionity|ChargePoint|BP Pulse|Supercharger|InstaVolt|Osprey|Zunder|Wenea"],
    ["Restaurantes, bares y cafés", "Bakery|Panader[ií]a|Coffee|\\bCaf[eé](?![a-z])"],
    ["Suministros y casa", "Flying ?Tiger"]);
}
// las genéricas + las tuyas (cada una se suma a su categoría, en el mismo sitio de la lista, así el orden no cambia)
const _reglas = new WeakMap();
function reglasCat(cfg) {
  if (cfg && _reglas.has(cfg)) return _reglas.get(cfg);
  const pats = REGLAS_CAT.map(([n, p]) => [n, p ? [p] : []]), antes = [];
  for (const r of (cfg && cfg.reglas_categoria) || []) {
    const [n, p, k] = Array.isArray(r) ? r : [r.categoria, r.patron, r.n];
    if (!n || !p) continue;
    const pos = pats.map(([x], i) => x === n ? i : -1).filter((i) => i >= 0);
    if (pos.length) pats[pos[Math.min(pos.length, Math.max(1, k || 1)) - 1]][1].push(p); else antes.push([n, [p]]);
  }
  const out = [...antes, ...pats].filter(([, ps]) => ps.length).map(([n, ps]) => [n, new RegExp(ps.join("|"), "i")]);
  if (cfg) _reglas.set(cfg, out);
  return out;
}
const PERSONAS = /Bizum|Transfer to|Transferencia a|SWIFT Transfer/i;
// las 13 de la app, en su orden (la app ya no rehace la lista con esto, pero así el JSON dice lo mismo)
const CATEGORIAS = ["Vivienda", "Educación", "Suministros y casa", "Supermercado", "Restaurantes, bares y cafés", "Transporte", "Viajes", "Golf y deporte",
  ...(OCIO27 ? ["Ocio"] : []), "Compras y ropa", "Suscripciones y apps", "Salud y cuidado personal", "Pagos a personas (Bizum/transfer.)", "Otros"];
// Reglas genéricas para las instalaciones nuevas (config.json › reglas_genericas: true; lo pone la bienvenida). Van por debajo
// de todo lo demás (REGLAS_CAT, tus reglas y los pagos a personas): solo deciden lo que se quedaría en «Otros». Con la clave
// ausente o a false (instalaciones de antes de la bienvenida) no se usan y nada cambia.
// palabras enteras (sin lookbehind, que los iPhone con iOS antiguo no entienden)
const palabras = (l) => new RegExp("(?:^|[^A-Za-zÀ-ÿ])(?:" + l + ")(?![A-Za-zÀ-ÿ])", "i");
const REGLAS_GEN = [
  ["Vivienda", palabras("alquiler(es)?|renta|rent|hipoteca|mortgage|comunidad de propietarios|lettings")],
  ["Suscripciones y apps", palabras("netflix|spotify|disney\\+?|hbo|prime video|youtube premium|apple icloud|icloud|apple music|dazn|filmin|audible|apple\\.com/bill|anthropic|openai|chatgpt|plan fee")],
  ["Suministros y casa", palabras("movistar|vodafone|orange|yoigo|m[aá]sm[oó]vil|digi|jazztel|pepephone|lowi|simyo|o2|ee|three mobile|virgin media|sky|bt|bt broadband|iberdrola|endesa|naturgy|holaluz|octopus energy|british gas|edf|ovo energy|thames water|canal de isabel ii")],
  ["Golf y deporte", palabras("gimnasio|gym|puregym|basic-?fit|david lloyd|anytime fitness|mcfit|holmes place|fitness")],
  ["Salud y cuidado personal", palabras("dental|dentista|cl[ií]nica|clinic|m[eé]dico|hospital|[oó]ptica|optician|fisioterapia|physio")],
  ["Transporte", palabras("metro|metro de madrid|renfe|cercan[ií]as|tfl|transport for london|emt|tmb|autob[uú]s|bus|trainline|oyster|alsa|ouigo|iryo")],
  ["Restaurantes, bares y cafés", palabras("restaurante?s?|bar|caf[eé]|cafeter[ií]a|coffee|pizzer[ií]a|taberna|tasca|sushi|burger|pub|bistro|grill|kitchen|bakery|pret a manger|nando'?s|wagamama|dishoom|franco manca|starbucks|mcdonald'?s|kfc|telepizza|domino'?s|just eat|glovo|deliveroo|uber eats|cervecer[ií]a|asador|kebab|tapas")],
];
// recibos que se pagan cada mes (en una instalación nueva, la app los marca «Siempre fijo» una vez; se pueden quitar)
const RE_RECIBO = palabras("netflix|spotify|disney\\+?|hbo|prime video|youtube premium|apple icloud|icloud|apple music|dazn|filmin|audible|movistar|vodafone|orange|yoigo|m[aá]sm[oó]vil|digi|jazztel|pepephone|lowi|simyo|o2|virgin media|sky|bt broadband|iberdrola|endesa|naturgy|holaluz|octopus energy|british gas|edf|ovo energy|thames water|gimnasio|gym|puregym|basic-?fit|david lloyd|anytime fitness|mcfit|holmes place");
const RE_VIVIENDA = REGLAS_GEN[0][1];
// r33 · CADENAS33: supermercados y comida rápida evidentes van siempre a su categoría, antes que cualquier otra regla (también las tuyas de
// un viaje: un Mercadona en un viaje es súper, no viaje). Lo que cambias a mano en la app manda sobre esto. false = como antes
const CADENAS33 = true;
const SUPER33 = /\b(?:mercadona|lidl|carrefour|aldi|alcampo|eroski|consum|caprabo|bonpreu|condis|hipercor|supercor|ahorramas|gadis|froiz|el[ -]?arbol|bm supermercados|supermercados? dia|dia market|tesco|sainsbury'?s?|waitrose|asda|morrisons|ocado|iceland foods|co-?op food|whole foods|albert heijn|monoprix|franprix|intermarch[eé]|auchan|leclerc|rewe|edeka|kaufland|esselunga|pingo doce|continente|spar|covir[aá]n|londis|costcutter|nisa|budgens)\b|^dia\s*(?:%|market|supermercados?)?\s*$/i;
const COMIDA33 = /\b(?:mc ?donald'?s?|burger king|kfc|starbucks|five guys|pret(?: a manger)?|subway|domino'?s|telepizza|pizza hut|papa john'?s|popeyes|taco bell|wendy'?s|tim hortons|costa coffee|caff[eè] nero|greggs|itsu|wagamama|nando'?s|shake shack|wingstop|chipotle|goiko|100 montaditos|foster'?s hollywood|vips|rodilla|pans ?& ?company|dunkin'?|krispy kreme|honest burgers|leon restaurants?)\b/i;
const cadena33 = (texto) => { if (!CADENAS33) return null; const t = String(texto || ""); return SUPER33.test(t) ? "Supermercado" : COMIDA33.test(t) ? "Restaurantes, bares y cafés" : null; };
// r34 · A · el clasificador nuevo (MCC del banco + diccionario por palabras enteras). false = como en r33
const CLASIF34 = true;
// r34 · CLASIF34: clasificador de comercios (gratis, sin servicios de fuera). Va igual en Banco.js y en app.html.
// 1) código de comercio del banco (MCC), si lo manda; 2) diccionario de comercios y tipos de comercio de España y Reino Unido,
// buscando PALABRAS ENTERAS (no trozos: «Espacio» no es «Spa», «Traspaso» no es «Spa», «Skin» no es «Ski»), en el nombre del comercio
// ya limpio (sin «COMPRA TARJ.», números de tarjeta, pasarelas «Sq *»… ni la ciudad o el país del final). Si encajan varias, la más larga
// («Uber Eats» antes que «Uber», «Hotel Chocolat» antes que «Hotel»). Grupo A: decide el tipo de comercio y va antes que las reglas de cada
// persona (un súper en un viaje es Súper). Grupo C: palabras de viaje (hotel, villa, spa…) y otras dudosas: van después de las reglas de cada
// persona. Viajes es solo transporte de larga distancia, alojamiento, agencias, alquiler de coches y forfait. Nada de esto marca «fijo».
const MCC34 = [
  [[3000, 3299], "Viajes"], [[3351, 3441], "Viajes"], [[3501, 3999], "Viajes"], [[4411, 4411], "Viajes"], [[4511, 4511], "Viajes"], [[4582, 4582], "Viajes"],
  [[4722, 4723], "Viajes"], [[7011, 7012], "Viajes"], [[7032, 7033], "Viajes"], [[7512, 7512], "Viajes"], [[7519, 7519], "Viajes"], [[4112, 4112], "Viajes"],
  [[4111, 4111], "Transporte"], [[4121, 4121], "Transporte"], [[4131, 4131], "Transporte"], [[4784, 4784], "Transporte"], [[4789, 4789], "Transporte"],
  [[5172, 5172], "Transporte"], [[5541, 5542], "Transporte"], [[5552, 5552], "Transporte"], [[7511, 7511], "Transporte"], [[7523, 7523], "Transporte"],
  [[7531, 7549], "Transporte"], [[5531, 5533], "Transporte"],
  [[5300, 5300], "Supermercado"], [[5411, 5411], "Supermercado"], [[5422, 5422], "Supermercado"], [[5441, 5451], "Supermercado"], [[5499, 5499], "Supermercado"],
  [[5462, 5462], "Restaurantes, bares y cafés"], [[5811, 5814], "Restaurantes, bares y cafés"],
  [[5912, 5912], "Salud y cuidado personal"], [[5975, 5977], "Salud y cuidado personal"], [[7230, 7230], "Salud y cuidado personal"], [[7297, 7298], "Salud y cuidado personal"],
  [[8011, 8099], "Salud y cuidado personal"], [[4119, 4119], "Salud y cuidado personal"], [[5122, 5122], "Salud y cuidado personal"],
  [[5200, 5200], "Suministros y casa"], [[5211, 5261], "Suministros y casa"], [[5712, 5722], "Suministros y casa"], [[7210, 7217], "Suministros y casa"],
  [[4812, 4816], "Suministros y casa"], [[4899, 4900], "Suministros y casa"], [[6300, 6300], "Suministros y casa"], [[5960, 5960], "Suministros y casa"],
  [[5815, 5818], "Suscripciones y apps"],
  [[5045, 5045], "Compras y ropa"], [[5094, 5094], "Compras y ropa"], [[5137, 5139], "Compras y ropa"],
  [[5309, 5311], "Compras y ropa"], [[5331, 5331], "Compras y ropa"], [[5399, 5399], "Compras y ropa"], [[5611, 5699], "Compras y ropa"],
  [[5732, 5735], "Compras y ropa"], [[5931, 5940], "Compras y ropa"], [[5944, 5950], "Compras y ropa"], [[5964, 5969], "Compras y ropa"], [[5970, 5974], "Compras y ropa"],
  [[5978, 5999], "Compras y ropa"], [[5941, 5941], "Golf y deporte"], [[7941, 7941], "Golf y deporte"], [[7992, 7992], "Golf y deporte"], [[7997, 7997], "Golf y deporte"],
  [[5942, 5943], "Educación"], [[8211, 8299], "Educación"], [[8351, 8351], "Educación"],
  [[7832, 7841], "Ocio"], [[7911, 7933], "Ocio"], [[7991, 7991], "Ocio"], [[7994, 7996], "Ocio"], [[7998, 7999], "Ocio"],
  [[6513, 6513], "Vivienda"],
  [[5993, 5993], "Otros"], [[8398, 8398], "Otros"], [[9211, 9399], "Otros"], [[6010, 6011], "Otros"],
];
// «*» al final: la palabra empieza así («peluquer*» = peluquería, peluquero); «^» delante: al principio del nombre; «=» delante: el nombre entero
const DIC34 = [
  // ---------------- grupo A: el tipo de comercio decide ----------------
  ["Supermercado", "A", "hiper|hipers|super|supers|supermercat|supermercats|hipermercat|alimentacio|queviures|carnisseria|peixateria|fruiteria|forn de pa|fleca|hiper asia|super asia|asia market|asia supermarket|asian market|asian supermarket|minimarket asia|bazar alimentacion|supermercado*|supermarket*|hipermercado*|minimercado*|minimarket|mercado|mercat|=dia|dia market|supermercados dia|mercadona|lidl|carrefour|aldi|alcampo|eroski|consum|caprabo|bonpreu|bon preu|condis|hipercor|supercor|ahorramas|gadis|froiz|el arbol|bm supermercados|coviran|masymas|mas y mas|family cash|lupa|hiperdino|dinosol|e leclerc|leclerc|sabeco|plusfresc|bonarea|bon area|ametller|veritas|spar|costco|makro|too good to go|toogoodtogo|tesco|tesco express|tesco metro|waitrose|sainsbury*|asda|morrisons|ocado|iceland|iceland foods|co op|coop|co op food|co op group food|whole foods|wholefoods|marks spencer|m s simply food|m s food|food hall|planet organic|budgens|nisa|nisa local|londis|costcutter|one stop|premier stores|bestway|booker|albert heijn|monoprix|franprix|intermarche|auchan|rewe|edeka|kaufland|esselunga|conad|pingo doce|continente|getir|gorillas|zapp|amazon fresh|alimentacion*|alimentos|ultramarinos|colmado|fruteria|fruta|frutas|fruitveg|fruit veg|fruit and veg|greengrocer*|verduleria|carniceria|charcuteria|pescaderia|butcher*|fishmonger|polleria|vinoteca|off licence|food centre|food cent*|food wine|food and wine|corner shop|convenience|express market|tiendas 7x24|panaderia|panificadora|horno|forn"],
  ["Restaurantes, bares y cafés", "A", "super bock|bocateria|bocadilleria|bocatas|cafe bar|bar restaurante|restaurant bar|tasca|xurreria|gelats|orxateria|horchateria|restaurante*|restaurant*|resto|bar|bares|cafe|cafes|cafeteria|coffee|coffee shop|espresso|cervecer*|taberna|tasca|meson|asador|braseria|marisqueria|pizzeria|pizza|pizzas|trattoria|osteria|ristorante|taqueria|taco|tacos|burrito*|kebab*|shawarma|doner|falafel|sushi|ramen|tonkotsu|noodle*|dim sum|wok|poke|bistro|bistrot|brasserie|grill|grillhouse|steakhouse|diner|canteen|kitchen|eatery|deli|tapas|pintxos|vermuteria|chiringuito|gastrobar|cocteleria|cocktail*|wine bar|pub|pubs|inn|tavern|taverna|arms|brewery|brewdog|taproom|wetherspoon*|jd wetherspoon|fullers|greene king|nicholsons|youngs|royal oak|red lion|white hart|white horse|black horse|kings head|queens head|kings arms|the crown|the plough|the swan|the ship|the bell|the fox|the anchor|the george|the castle|the angel|prince albert|gelateria|gelato|heladeria|helados|ice cream|creperia|churreria|chocolateria|pasteleria|reposteria|bakery|patisserie|boulangerie|donut*|dunkin|krispy kreme|mc donalds|mcdonalds|mcdonald|burger*|burger king|hamburgues*|kfc|starbucks|five guys|pret|pret a manger|subway|dominos|domino s|telepizza|pizza hut|papa johns|popeyes|taco bell|wendys|tim hortons|costa coffee|caffe nero|cafe nero|greggs|itsu|wagamama|nandos|shake shack|wingstop|chipotle|goiko|100 montaditos|fosters hollywood|vips|ginos|rodilla|pans company|honest burgers|leon|le pain quotidien|gails|benugo|joe the juice|black sheep coffee|caffe concerto|blank street|grind|dishoom|franco manca|pizza express|pizzaexpress|zizzi|ask italian|bella italia|prezzo|carluccios|wahaca|chopstix|tossed|wasabi|yo sushi|sushi shop|udon|tgb|the good burger|la tagliatella|tagliatella|muerde la pasta|tommy mels|bacoa|alsur|federal cafe|santagloria|ole mi abuela|cafe de indias|just eat|glovo|deliveroo|uber eats|ubereats|selecta|vending|furancho|taperia|sidreria|pulperia|merendero|catering|comedor|cantina|food court|street food|kiosko"],
  ["Transporte", "A", "aparcament|aparcaments|parquing|benzinera|gasolinera|tfl|transport for london|oyster|tfl travel*|tfl cycle hire|santander cycles|lime|bolt|=uber|uber trip|uber uk rides|uber rides|uber bv|uber boat|cabify|freenow|free now|mytaxi|taxi|taxis|radio taxi|cab|cabs|addison lee|gett|curb|bicing|bicimad|voi|dott|cooltra|acciona motosharing|zity|share now|sharenow|getaround|metro|metro de madrid|metro bilbao|tmb|emt|crtm|consorcio de transportes|abono transporte|tarjeta transporte|cercanias|rodalies|fgc|euskotren|tram|tranvia|autobus|autobuses|bus|buses|arriva|stagecoach|first bus|national rail|thameslink|southern railway|southeastern|south western railway|c2c|greater anglia|elizabeth line|london overground|dlr|trainline|gasolinera*|estacion de servicio|estaciones de servicio|est servicio|carburante*|petrol|petrol station|fuel|pfs|tesco pfs|sainsburys petrol|asda petrol|repsol|cepsa|moeve|galp|bp|shell|esso|texaco|totalenergies|total energies|petronor|ballenoil|plenoil|petroprix|easygas|campsa|q8|applegreen|euro garages|eg group|welcome break|roadchef|peaje*|autopista*|via t|viat|bip drive|telepeaje|dart charge|congestion charge|ulez|parking*|aparcamiento|telpark|empark|saba|indigo|apcoa|ncp|ringgo|justpark|paybyphone|paymeter|elparking|el parking|easypark|ser madrid|norauto|midas|feu vert|kwik fit|halfords autocentre|taller|neumaticos|lavado|car wash|itv|gridserve|pod point|ionity|chargepoint|bp pulse|supercharger|tesla supercharger|instavolt|osprey|zunder|wenea|iberdrola recarga|endesa x|electrolinera|recarga coche|thames clippers|autogrill"],
  ["Viajes", "A", "telesilla|telesillas|telecabina|remontes|remuntadors|forfets|forfet|estacion de esqui|estacio d esqui|esqui|esquiar|pistas de esqui|airbnb|booking com|booking|bkg|expedia|edreams|lastminute|lastminute com|opodo|kayak|skyscanner|trip com|trivago|hotels com|agoda|hostelworld|vrbo|homeaway|holidu|rumbo|logitravel|destinia|atrapalo|centraldereservas|viajes el corte ingles|halcon viajes|viajes halcon|barcelo viajes|nautalia|tui|jet2|jet2holidays|on the beach|loveholidays|iberia|iberia express|iberojet|air europa|vueling|ryanair|easyjet|wizz|wizz air|wizzair|volotea|binter|air nostrum|british airways|ba com|virgin atlantic|lufthansa|air france|klm|tap air portugal|ita airways|aer lingus|norwegian|emirates|qatar airways|etihad|turkish airlines|united airlines|american airlines|aeromexico|latam|avianca|eurostar|sncf|ouigo|iryo|renfe|alvia|avlo|trenitalia|italo|db bahn|deutsche bahn|sbb|avanti|avanti west coast|avantiwestcoast|gwr|great western railway|lner|crosscountry|cross country|transpennine|east midlands railway|caledonian sleeper|lumo|grand central|hull trains|heathrow express|gatwick express|stansted express|national express|megabus|blablacar|bla bla car|flixbus|flix|alsa|avanza|omio|rail europe|railcard|interrail|eurail|flibco|terravision|aerobus|sixt|europcar|hertz|avis|enterprise rent|enterprise rent a car|budget rent|goldcar|record go|centauro|okmobility|ok mobility|firefly|thrifty|green motion|cartrawler|rentalcars|rental cars|doyouspain|do you spain|holiday autos|car hire|rent a car|alquiler barco|alquiler de barco|alquiler barcos|alquiler de barcos|alquiler de material|alquiler material|alquiler esquis|alquiler de esquis|alquiler kayak|alquiler de kayak|alquiler de coches|alquiler coches|clickandboat|click boat|samboat|balearia|trasmediterranea|fred olsen|naviera armas|brittany ferries|p o ferries|dfds|stena line|holafly|airalo|forfait|forfaits|ski pass|skipass|sierra nevada|grandvalira|formigal|parador|paradores|melia|nh hotels|nh hotel|barcelo|riu|iberostar|h10|eurostars|hotusa|catalonia hotels|ac hotels|marriott|hilton|hyatt|sheraton|westin|ibis|novotel|mercure|premier inn|travelodge|holiday inn|radisson|best western|motel one|citizenm|hostal|hostales|pension|albergue|hostel|guesthouse|guest house|bed and breakfast|camping|glamping|apartamentos turisticos|casa rural|airport parking|world duty free|duty free|dufry|avolta|immfly|swissport|gate gourmet|immigration|visa fee|evisa|travel insurance"],
  ["Compras y ropa", "A", "amazon|amzn|amznmktplace|amzn mktp|amazon marketplace|ebay|aliexpress|temu|shein|vinted|wallapop|etsy|zalando|asos|mercado libre|mercadolibre|el corte ingles|el corte ingl*|corte ingles|zara|bershka|pull bear|pull and bear|stradivarius|massimo dutti|oysho|lefties|mango|primark|h m|uniqlo|arket|desigual|springfield|cortefiel|women secret|womensecret|tous|pandora|swarovski|parfois|sfera|kiabi|jd sports|foot locker|footlocker|nike|adidas|puma|new balance|vans|converse|clarks|schuh|office shoes|deichmann|zapatos|zapateria|calzados|john lewis|selfridges|harrods|harvey nichols|liberty london|fenwick|house of fraser|debenhams|tk maxx|tkmaxx|t k maxx|sports direct|river island|new look|topshop|whistles|reiss|ted baker|jigsaw|boden|white stuff|fatface|fat face|superdry|all saints|allsaints|ralph lauren|tommy hilfiger|calvin klein|levis|abercrombie|hollister|patagonia|the north face|north face|barbour|hackett|charles tyrwhitt|tm lewin|moss bros|apple store|media markt|mediamarkt|fnac|pc componentes|pccomponentes|worten|currys|argos|game stores|cex|back market|backmarket|samsung|xiaomi|whsmith|wh smith|ryman|waterstones|casa del libro|paperchase|smiggle|toys r us|toysrus|hamleys|imaginarium|juguettos|lego|the entertainer|claires|accessorize|lush|kiko|sephora|douglas|primor|druni|perfumeria*|perfumes|the body shop|rituals|space nk|jo malone|hotel chocolat|lindt|thorntons|godiva|papeleria*|stationery|regalos|regalo|gift shop|gifts|joyeria|relojeria|dhl|ups|correos|royal mail|post office|parcel|inpost|mrw|seur|nacex|gls|dpd|evri|hermes parcel|mail boxes|privalia|veepee|groupon"],
  ["Suministros y casa", "A", "gestoria|gestorias|asesoria|asesorias|asesores|gestor administrativo|hiper bazar|bazar asia|basar|drogueria|ferreteria|ferreteria*|merceria|ikea|leroy merlin|leroymerlin|bricomart|brico depot|bricodepot|bauhaus|bricor|obramat|ferreter*|droguer*|bazar|clarel|zara home|h m home|maisons du monde|kave home|sklum|conforama|jysk|habitat|dunelm|the range|b q|wickes|homebase|screwfix|toolstation|robert dyas|wilko|poundland|pound shop|poundshop|home bargains|bm stores|the works|tiger stores|flying tiger|flyingtiger*|leyland|verdecora|viveros|garden centre|tintoreria|lavanderia|laundrette|dry cleaner*|dry cleaning|home needs|iberdrola|endesa|naturgy|holaluz|octopus|octopus energy|british gas|edf|edf energy|ovo|ovo energy|eon|e on|e on next|eon next|scottish power|sse|so energy|thames water|affinity water|severn trent|canal de isabel ii|aqualia|agbar|emasesa|movistar|vodafone|=orange|orange espagne|orange espana|orange spain|orange es|yoigo|masmovil|mas movil|digi|digi mobil|jazztel|pepephone|lowi|simyo|o2|ee|three mobile|giffgaff|lebara|lycamobile|tesco mobile|sky|sky uk|virgin media|bt|bt group|bt broadband|plusnet|talktalk|hyperoptic|community fibre|finetwork|adamo|avatel|euskaltel|telecable|tv licence|tv licensing|tasa basura|comunidad de propietarios|mapfre|mutua madrilena|linea directa|axa|allianz|generali|zurich seguros|reale seguros|ocaso|catalana occidente|verti|direct line|admiral|aviva|hastings direct|sanitas|adeslas|dkv|asisa|bupa|seguro|seguros|insurance|securitas direct|prosegur|verisure|recibo platinum|cuota tarjeta|cuota t visa|cuota visa|cuota mantenimiento|comision|comisiones|comision mantenimiento|comision mant|comision transferencia|comision emision|comisiones bancarias|retencion fiscal|plan fee|metal fee|premium fee|plus fee|ultra fee|account fee|monthly fee|overdraft fee|card fee|bank charge*"],
  ["Educación", "A", "universidad|university|universitat|universite|college|colegio|colegio mayor|residencia universitaria|residencia de estudiantes|student accommodation|unite students|iq student|scape student|escuela|school|instituto|academia|academy|campus|matricula|matriculas|tuition|tasas universitarias|uned|ucm|uam|uc3m|upm|upv|uab|upf|ugr|ufv|urjc|ceu|cunef|esade|iese|ie university|deusto|lse|ucl|kcl|imperial college|copisteria|reprografia|fotocopias|libreria|librerias|bookshop|bookstore|udemy|coursera|edx|domestika|masterclass|babbel|busuu|preply|italki|cambridge assessment|british council|kumon|edu|moodle|guarderia|escuela infantil|nursery"],
  ["Salud y cuidado personal", "A", "farmacia*|fcia|pharmacy|chemist|boots|superdrug|lloyds pharmacy|lloydspharmacy|well pharmacy|parafarmacia|clinica*|clinic|clinics|dental|dentist*|ortodonc*|medico*|medical|doctor|^dr|hospital|quiron|quironsalud|hm hospitales|vithas|nhs|nuffield|optica*|optician*|specsavers|vision express|vision direct|general optica|alain afflelou|afflelou|multiopticas|opticalia|fisio*|physio*|osteopat*|podolog*|psicolog*|psycholog*|therapy|terapia|laboratorio|analisis clinicos|peluquer*|barber*|barbershop|hair|hairdresser*|salon|nails|manicura|estetica|beauty|waxing|depilacion|masaje*|massage|tattoo|tatuaje*|cosmetic*|skin clinic|dermatolog*|veterinari*|vet|vets"],
  ["Golf y deporte", "A", "golf|golf club|club de golf|pro shop|padel|tennis|tenis|squash|club deportivo|polideportivo|piscina|gimnasio*|gym|gyms|puregym|pure gym|the gym group|basic fit|basicfit|david lloyd|anytime fitness|mcfit|holmes place|fitness|fitness first|virgin active|nuffield health|third space|f45|barrys|psycle|1rebel|crossfit|yoga|pilates|dreamfit|altafit|vivagym|go fit|gofit|forus|decathlon|sprinter|forum sport|deportes|running|boxing|climbing|escalada|rocodromo|surf|ski rental|playtomic|matchi|clubspark|everyone active|parkrun"],
  ["Ocio", "A", "taquilla|taquillas|entradas|ticket|tickets|cine|teatre|museu|concert|concerts|exposicio|event tickets|entradas|entrada|tickets|ticket|vivaticket|fourvenues|resident advisor|kinepolis|taquilla|ticketmaster|eventbrite|dice|see tickets|atg tickets|todaytix|cinema|cine|cines|odeon|vue|cineworld|picturehouse|curzon|everyman|yelmo|cinesa|ocine|museo|museum|musee|musei|galeria|gallery|exposicion|exhibition|teatro|theatre|theater|zoo|acuario|aquarium|oceanografic|faunia|parque warner|port aventura|portaventura|wildlife park|safari park|theme park|parque de atracciones|bolera|bowling|escape room|karting|karts|paintball|concierto|concert|festival|wizink center|discoteca|nightclub|boat trip|river cruise|waterbus|london eye|madame tussauds|kew gardens|national trust|english heritage|historic royal palaces|tower of london|sagrada familia|alhambra|monasterio|catedral|palacio real|patrimonio nacional|visita guiada|free tour|guided tour|tours|tour|trips|steam|playstation|psn|xbox|nintendo|epic games|g2a|riot games|lottery|loteria|loterias|national lottery|bet365|betfair|sportium|codere|casino"],
  ["Suscripciones y apps", "A", "netflix|spotify|disney|disney plus|disneyplus|hbo|hbo max|prime video|amazon prime|primevideo|apple com bill|apple bill|itunes|icloud|apple icloud|apple music|apple one|apple tv|=apple|google storage|google one|google play|youtube premium|dazn|filmin|movistar plus|atresplayer|skyshowtime|now tv|britbox|paramount|crunchyroll|audible|kindle|kindle unlimited|storytel|scribd|deezer|tidal|openai|chatgpt|anthropic|claude|claude ai|midjourney|perplexity|github|notion|canva|lovable|dropbox|microsoft|microsoft 365|office 365|adobe|figma|zoom|slack|1password|lastpass|nordvpn|expressvpn|surfshark|duolingo|headspace|strava|whoop|tinder|bumble|hinge|linkedin|medium|substack|patreon|the times|the economist|financial times|el pais|la vanguardia|new york times|unidad editorial|uber one|glovo prime|deliveroo plus"],
  ["Vivienda", "A", "alquiler|alquileres|hipoteca|mortgage|lettings|letting agent|estate agent|inmobiliaria|rightmove|zoopla|openrent|spareroom|purplebricks|foxtons|savills|knight frank|hamptons|rent payment"],
  ["Impuestos", "A", "agencia tributaria|aeat|hacienda publica|delegacion de hacienda|ministerio de hacienda|modelo 303|modelo 130|modelo 111|modelo 100|tesoreria general|tesoreria gral|seguridad social|tgss|cuota autonomos|cuota de autonomos|reta|ibi|ivtm|impuesto*|tasa municipal|tasas municipales|hmrc|council tax|national insurance"],
  ["Otros", "A", "estanco|estancos|tabac*|expendeduria|le vap|vuse|iqos|vape*|dgt|multa|multas|sancion*|registro civil|notaria|notario|cajero|atm|cash withdrawal|retirada de efectivo|reintegro|donacion|donativo|cruz roja|unicef|caritas|cancer research|oxfam|charity"],
  // ---------------- grupo C: después de las reglas de cada persona ----------------
  ["Viajes", "C", "hotel|hotels|resort|resorts|villa|villas|lodge|chalet|chalets|spa|ski|apartments|apartamentos|suites|aparthotel|refugio|heathrow|gatwick|stansted|barajas|airport|airport bus|aeropuerto|aerolineas|airlines|airways|helicopter|diving|divers|fast boat|ferry|ferries|crucero|cruise|cruises"],
  ["Golf y deporte", "C", "leisure|club|sports"],
  ["Compras y ropa", "C", "tienda|shop|store"],
];
const sinAcentos34 = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const limpia34 = (x) => sinAcentos34(x).replace(/['’´`]/g, "").replace(/[^a-z0-9*^=]+/g, " ").replace(/\s+/g, " ").trim();
// índice: palabra sola exacta → entradas; el resto (varias palabras, «*», «^», «=») se mira una a una
const IDX34 = (() => { const exactas = new Map(), otras = []; let ord = 0;
  for (const [cat, grupo, lista] of DIC34) for (const raw of lista.split("|")) { const e = limpia34(raw); if (!e) continue;
    const ini = e.startsWith("^"), ent = e.startsWith("="), pre = e.endsWith("*"), w = e.replace(/^[\^=]/, "").replace(/\*$/, "").trim(); if (!w) continue;
    const it = {cat, grupo, w, ini, ent, pre, len: w.length, ord: ord++};
    if (!ini && !ent && !pre && !w.includes(" ")) { if (!exactas.has(w)) exactas.set(w, []); exactas.get(w).push(it); } else otras.push(it); }
  return {exactas, otras}; })();
const CIUDADES34 = new Set(["london", "londres", "madrid", "barcelona", "valencia", "sevilla", "malaga", "bilbao", "zaragoza", "paris", "roma", "rome", "milano", "lisboa", "dublin",
  "gb", "gbr", "uk", "es", "esp", "espana", "spain", "fr", "fra", "it", "ita", "ie", "irl", "pt", "prt", "de", "deu", "nl", "us", "usa", "eu", "lu", "lux", "be", "ch"]);
const CODIGOS_OK34 = new Set(["o2", "h10", "q8", "f45", "c2c", "uc3m", "7x24", "1rebel", "1password", "jet2", "jet2holidays", "g2a", "100"]);
// el nombre del comercio, limpio, tal como se busca (el que se ve en la app no cambia: regla 43)
function norm34(texto, sinCiudad = true) {
  const segs = String(texto || "").split("|").map((x) => x.trim()).filter((x) => x && !/^\/?txt\/?[a-z]?\/?$/i.test(x));
  let t = sinAcentos34(segs[0] || "");
  if (segs.length > 1 && /^(?:compra(?: tarj(?:eta)?\.?)?|pago(?: con tarjeta)?|card payment|transaccion|cargo)$/.test(t.trim())) t = sinAcentos34(segs[1]);
  t = t.replace(/^\s*\/?txt\/[a-z]\/?\s*/, "")
    .replace(/^\s*bizum purchase at:?\s*/, "")
    .replace(/^\s*(?:compra (?:con )?tarj(?:eta)?\.?(?: (?:de )?(?:debito|credito))?|compra tarj|compra en|compra|pago (?:con )?(?:tarjeta |movil |bizum )?en|pago con tarjeta|pago tarjeta|cargo (?:por )?compra|card payment(?: to)?|pos purchase|contactless(?: payment)?|apple pay|google pay)(?![a-z])[\s:.\-]*/, "")
    .replace(/\b(?:\d{4}[\s*x]{1,3}){1,3}\d{4}\b|\bx{2,}\d{2,4}\b|\btarj(?:eta)?\.?\s*\d+/g, " ")
    .replace(/^\s*(?:sq|sumup|zettle|izettle|iz|paypal|pp|crv|pmt|tst|fh|sp|ccl|wl|vp|cnv|dnh|lsp)\s*[*_\-]+\s*/, "")
    .replace(/^\s*(?:ls|www)[\s.]+(?=\S)/, "")
    .replace(/^\s*e\.?\s?s\.?\s+(?=\S)/, "estacion de servicio ");
  t = limpia34(t.replace(/[*^=]/g, " "));
  // códigos que el banco pega al nombre («Easyjet000kdl1x7k» → «easyjet»; «Dgdhf1bp2» fuera) y números largos fuera
  const ws = t.split(" ").map((w) => CODIGOS_OK34.has(w) || !(/\d/.test(w) && /[a-z]/.test(w) && w.length > 3) ? w : (/^[a-z]{4,}/.exec(w) || [""])[0])
    .filter((w) => w && (CODIGOS_OK34.has(w) || !/^\d{3,}$/.test(w)));
  while (sinCiudad && ws.length > 1 && CIUDADES34.has(ws[ws.length - 1])) ws.pop();
  return ws.join(" ");
}
// ¿parece un pago a una persona? (Bizum, transferencias): eso lo deciden las reglas de personas, no el diccionario
const PERSONA34 = /bizum(?! purchase at)|(?:^|\|\s*)(?:to|from|transfer to|transfer from|payment to|payment from)\s|transferencia|traspaso|\bswift\b/i;
// la mejor entrada del diccionario para un texto: {cat, grupo} o null
// en un pago a una persona solo cuenta lo que se escribe en el concepto («Padel indoor», «Cena»), no su nombre
function dic34(texto) {
  if (PERSONA34.test(texto || "")) { let b = null;
    for (const x of String(texto || "").split("|").slice(1)) { if (PERSONA34.test(x) || /^\s*(?:to|from)\b/i.test(x)) continue; const r = dic34(x); if (r && (!b || r.grupo < b.grupo)) b = r; }
    return b; }
  let best = null;
  const toma = (it) => { if (!best || it.grupo < best.grupo || (it.grupo === best.grupo && (it.len > best.len || (it.len === best.len && it.ord < best.ord)))) best = it; };
  // con la ciudad o el país del final y sin ellos («Transport for London» y «DIA MADRID» → «dia»)
  for (const t of new Set([norm34(texto, false), norm34(texto, true)])) { if (!t) continue;
    const pad = " " + t + " ";
    for (const w of t.split(" ")) for (const it of IDX34.exactas.get(w) || []) toma(it);
    for (const it of IDX34.otras) {
      if (it.ent) { if (it.pre ? t.startsWith(it.w) : t === it.w) toma(it); continue; }
      if (it.ini) { if (it.pre ? t.startsWith(it.w) : (t === it.w || t.startsWith(it.w + " "))) toma(it); continue; }
      if (it.pre) { if (pad.includes(" " + it.w)) toma(it); continue; }
      if (pad.includes(" " + it.w + " ")) toma(it);
    } }
  return best ? {cat: best.cat, grupo: best.grupo} : null;
}
function mcc34(mcc) {
  const n = parseInt(String(mcc == null ? "" : mcc).replace(/\D/g, ""), 10); if (!(n > 0)) return null;
  for (const [[a, b], c] of MCC34) if (n >= a && n <= b) return c;
  return null;
}

// solo las reglas de cada persona (config.json › reglas_categoria), sin las genéricas de REGLAS_CAT (esas están ya en DIC34, por palabra entera)
const _propias34 = new WeakMap();
function reglasPropias34(cfg) {
  if (cfg && _propias34.has(cfg)) return _propias34.get(cfg);
  const out = [];
  for (const r of (cfg && cfg.reglas_categoria) || []) { const [n, p] = Array.isArray(r) ? r : [r.categoria, r.patron];
    if (!n || !p) continue; const x = out.find((o) => o[0] === n); if (x) x[1].push(p); else out.push([n, [p]]); }
  const res = out.map(([n, ps]) => [n, new RegExp(ps.join("|"), "i")]); if (cfg) _propias34.set(cfg, res); return res;
}
// orden: código del banco (MCC) › diccionario, grupo A (el tipo de comercio) › tus reglas › pagos a personas › diccionario, grupo C › Otros
function categoria34(texto, cfg, mcc, gen) {
  const persona = PERSONA34.test(texto || "");
  const m = !persona && mcc34(mcc); if (m && (m !== "Ocio" || OCIO27)) return m;
  const d = dic34(texto), ok = (c) => c && (c !== "Ocio" || OCIO27) ? c : null;
  if (d && d.grupo === "A" && ok(d.cat)) return d.cat;
  for (const [n, re] of reglasPropias34(cfg)) if (re.test(texto)) return n;
  if (PERSONAS.test(texto) && !(gen && /bizum purchase at/i.test(texto))) return "Pagos a personas (Bizum/transfer.)";
  return (d && ok(d.cat)) || "Otros";
}
function categoria(texto, cfg, mcc) {
  const gen = !!(cfg && cfg.reglas_genericas === true);
  // instalaciones nuevas: un cambio de divisa, tu hucha o tu inversión no son de ninguna categoría («Exchanged to GBP» no es Transporte)
  if (gen && internoTexto(texto)) return "Otros";
  if (CLASIF34) return categoria34(texto, cfg, mcc, gen);
  { const c = cadena33(texto); if (c) return c; }
  for (const [n, re] of reglasCat(cfg)) if (re.test(texto)) return n;
  // «Bizum purchase at: COMERCIO» es una compra en un comercio, no un pago a una persona (solo en las instalaciones nuevas)
  if (PERSONAS.test(texto) && !(gen && /bizum purchase at/i.test(texto))) return "Pagos a personas (Bizum/transfer.)";
  if (gen) for (const [n, re] of REGLAS_GEN) if (re.test(texto)) return n;
  return "Otros";
}
// ---- Traspasos que reconocen las reglas genéricas (solo instalaciones nuevas: config.json › reglas_genericas: true) ----
// Lo que Revolut (y cualquier banco) no cuenta como gasto ni como ingreso: cambiar de divisa, mover dinero a tu hucha, a tu
// ahorro o a tu cuenta de inversión, y enviar o recibir dinero de otra cuenta tuya (también la conjunta). En las instalaciones
// de antes (sin reglas_genericas) nada de esto corre.
const RE_CAMBIO_DIV = /(?:^|\|\s*)(?:exchanged (?:to|from)|cambiado (?:a|de)|cambio de divisa|currency exchange)\b/i;
const RE_AHORRO = /(?:^|\|\s*)(?:to|from|transfer to|transfer from|a|de|hacia|desde)\s+(?:(?:my|your|tu|mi)\s+)?(?:[A-Z]{3}\s+)?(?:investment account|investments?|vault|savings(?: account| vault)?|pocket|instant access savings|flexible (?:cash )?funds?|cuenta de inversi[oó]n|inversi[oó]n|hucha|ahorros?|cuenta de ahorro)\b/i;
const internoTexto = (texto) => RE_CAMBIO_DIV.test(texto || "") ? "cambio de divisa" : RE_AHORRO.test(texto || "") ? "a tu ahorro o inversión" : null;
// tu nombre tal como lo da el banco (titular de la cuenta, config.json › nombres_propios): sin tildes ni mayúsculas y en
// cualquier orden («Ana Pérez Gil» = «GIL ANA PEREZ»); hacen falta al menos dos palabras del nombre y que estén todas
const sinTildesB = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
function nombrePropioEn(texto, nombres) {
  const t = " " + sinTildesB(texto).replace(/[^a-z0-9]+/g, " ") + " ";
  return (nombres || []).some((n) => { const ws = sinTildesB(n).split(/[^a-z0-9]+/).filter((w) => w.length > 1);
    return ws.length >= 2 && ws.every((w) => t.includes(" " + w + " ")); });
}
// r30 · NETO30: un cargo de la cuenta conjunta que va a uno de los dos (su nombre como en las aportaciones) es un traspaso que le devuelve
// dinero: no es gasto de la conjunta y la app lo resta de lo que aportó esa persona. false = como antes (cuenta como gasto)
const NETO30 = true;
function devueltoConj30(cfg, texto) {
  if (internoTexto(texto)) return false;
  const pj = pareja(cfg), gen = cfg.reglas_genericas === true;
  return gen ? nombrePropioEn(texto, cfg.nombres_propios) || nombrePropioEn(texto, pj.en_banco) : contiene(texto, cfg.nombres_propios) || contiene(texto, pj.en_banco);
}
// ¿es un traspaso según las reglas genéricas? texto: la otra parte y el concepto; cargo: sale dinero; conjunta: la cuenta lo es
function internoGenerico(cfg, texto, cargo, conjunta) {
  if (!cfg || cfg.reglas_genericas !== true) return null;
  const i = internoTexto(texto); if (i) return i;
  // una devolución de Revolut trae tu nombre como «pagador»: no es un traspaso
  if (!cargo && /(?:^|\|\s*)refund from\s/i.test(texto || "")) return null;
  if (!nombrePropioEn(texto, cfg.nombres_propios)) return null;
  if (conjunta) return cargo ? null : "aportación a la conjunta";   // en la conjunta, solo lo que entra de ti es traspaso
  return "traspaso entre tus cuentas";
}
// pareja (config.json › pareja; se acepta también el formato antiguo nombres_pareja)
const pareja = (cfg) => {
  const p = (cfg && cfg.pareja) || {};
  return {nombre: p.nombre || "", largo: p.nombre_largo || p.nombre || "tu pareja", en_banco: p.en_banco || (cfg && cfg.nombres_pareja) || []};
};
const cidDe = (uid, c) => (c && c.cid) || uid.slice(0, 8);   // id corto y estable de la cuenta (no cambia al renovar el permiso)
// conceptos del redondeo / ahorro automático de Revolut (también lo usa la app para los movimientos ya guardados)
const AHORRO_REVOLUT = ["revpoints", "spare change", "round up", "round-up", "roundup"];
const REGLAS_EXTRA = [
  [["TRASPASO PROPIO"], "fuera", "traspaso entre tus cuentas"],
  [["COND.CUOTA", "CONDONACION CUOTA", "CONDONACIÓN CUOTA"], "neteo", "te devuelven la cuota"],
];

const contiene = (texto, lista) => { const t = (texto || "").toLowerCase(); return (lista || []).some((x) => t.includes(String(x).toLowerCase())); };
// Concepto: la otra parte (no tú) y las notas, sin repetir (Revolut repite el nombre recortado: «Uber *» de «Uber *one…»)
const juntar = (x) => (x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
function textoMov(t) {
  const otra = t.credit_debit_indicator === "DBIT" ? t.creditor : t.debtor;
  const out = [];
  for (const s of [(otra || {}).name || "", ...(t.remittance_information || [])].map((x) => (x || "").trim()).filter(Boolean)) {
    const n = juntar(s); if (!n || out.some((o) => juntar(o).includes(n))) continue;
    for (let i = out.length - 1; i >= 0; i--) if (n.startsWith(juntar(out[i]))) out.splice(i, 1);
    out.push(s);
  }
  return out.join(" | ");
}
// Hora y lugar, si el banco los manda (la fecha a veces viene con hora; la dirección, en la del comercio)
function extrasApi(t) {
  const o = {};
  for (const f of [t.transaction_date, t.booking_date, t.value_date]) { const m = /[T ](\d{2}):(\d{2})/.exec(f || ""); if (m && m[0] !== "T00:00") { o.hora = m[1] + ":" + m[2]; break; } }
  const pa = ((t.credit_debit_indicator === "DBIT" ? t.creditor : t.debtor) || {}).postal_address;
  if (pa) { const d = [...(pa.address_line || []), [pa.street_name, pa.building_number].filter(Boolean).join(" "), [pa.post_code, pa.town_name].filter(Boolean).join(" "), pa.country].filter(Boolean);
    if (d.length) o.dir = [...new Set(d)].join(", "); }
  if (t.merchant_category_code) o.mcc = t.merchant_category_code;
  return o;
}
// ---- Conceptos de Revolut en el histórico ----
// Los CSV de Revolut no traen la nota que escribe quien te paga o a quien pagas; la API sí (primera línea de
// remittance_information). Esto busca, para cada movimiento de la API, su gemelo del CSV y le añade la nota.
const GENERICO = /^(from|to|payment from|payment to|transfer from|transfer to|bizum payment from:?|bizum payment to:?|exchanged to|refund from|money added via|apple pay top-up)(\s|:|$)|^transferencia$/i;
const notaApi = (t) => (t.remittance_information || []).map((x) => (x || "").trim()).filter((x) => x && !GENERICO.test(x))[0] || null;
const VACIAS = new Set(["from", "payment", "transfer", "bizum", "money", "added", "via", "refund", "transferencia", "the", "and", "para", "por", "con", "del", "los", "las"]);
const normaliza = (x) => (x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ");
// ---- Revolut: la API manda (sustituye a los CSV de sep-nov) ----
// Cada movimiento de la API se empareja con su fila del CSV (importe, fecha ±2 días, cuenta y, si se puede, nombre)
// para conservar el id: así tus ajustes (revisados, categorías, notas, mes, repartos…) siguen valiendo. Lo que solo
// está en la API entra nuevo; lo que solo estaba en el CSV sale (queda en el informe y en la copia de seguridad).
function migrarRevolut(hist, txs, cfg, cambio, bancos) {
  const dias = (a, b) => Math.abs((new Date(a) - new Date(b)) / 864e5), usados = new Set();
  const api = txs.filter(({t}) => t.status !== "RJCT" && t.status !== "CNCL").map(({t, uid, c}) => {
    const cargo = t.credit_debit_indicator === "DBIT", imp = Math.round(Math.abs(parseFloat(t.transaction_amount.amount)) * 100) / 100;
    const moneda = t.transaction_amount.currency || c.moneda, fecha = (t.booking_date || t.transaction_date || t.value_date || "").slice(0, 10), ex = extrasApi(t);
    const [auto, motivo] = clasificar(cfg, c.conjunta, t, "Revolut", bancos);
    const otra = ((cargo ? t.creditor : t.debtor) || {}).name || (t.remittance_information || []).join(" ");
    const clave = t.transaction_id || t.entry_reference || hex(sha256(utf8([fecha, imp, moneda, cargo, textoMov(t)].join("|")))).slice(0, 16);
    return {t, grupo: c.conjunta ? "conjunta" : "personal", tok: normaliza(otra).split(/\s+/).filter((w) => w.length > 2 && !VACIAS.has(w)),
      m: {id: cidDe(uid, c) + ":" + clave, cid: cidDe(uid, c), fecha, mes: fecha.slice(0, 7),
        cuenta: `${c.conjunta ? "Conjunta" : "Personal"} ${moneda} · Revolut`, grupo: c.conjunta ? "conjunta" : "personal",
        concepto: textoMov(t), divisa: moneda, importe: imp, signo: cargo ? "D" : "C",
        eur: Math.round(imp * (cambio[moneda] || 1) * 100) / 100, parte: c.conjunta ? 0.5 : 1.0,
        categoria: cargo || auto === "neteo" ? categoria(textoReglas(t), cfg, t.merchant_category_code) : null, auto, motivo, ...ex}};
  }).filter((a) => a.m.fecha && a.m.importe > 0);
  const candidatos = (a) => hist.filter((h) => !usados.has(h.id) && h.signo === a.m.signo && h.grupo === a.grupo && h.divisa === a.m.divisa && Math.abs(h.importe - a.m.importe) < 0.006 && dias(h.fecha, a.m.fecha) <= 2);
  const casar = (a, h) => { usados.add(h.id); a.m.id = h.id; if (h.eur) a.m.eur = h.eur; if (h.hora && !a.m.hora) a.m.hora = h.hora; if (h.categoria && (!a.m.categoria || a.m.categoria === "Otros")) a.m.categoria = h.categoria; a.antes = h.concepto; };
  for (const a of api) { const c = candidatos(a).filter((h) => a.tok.some((w) => normaliza(h.concepto).includes(w))).sort((x, y) => dias(x.fecha, a.m.fecha) - dias(y.fecha, a.m.fecha)); if (c[0]) casar(a, c[0]); }
  for (const a of api) { if (a.antes != null) continue; const c = candidatos(a).sort((x, y) => dias(x.fecha, a.m.fecha) - dias(y.fecha, a.m.fecha)); if (c.length && (c.length === 1 || dias(c[0].fecha, a.m.fecha) < dias(c[1].fecha, a.m.fecha))) casar(a, c[0]); }
  const soloCsv = hist.filter((h) => !usados.has(h.id));
  const informe = {fecha: new Date().toISOString().slice(0, 16), api: api.length, emparejados: api.filter((a) => a.antes != null).length,
    solo_api: api.filter((a) => a.antes == null).map((a) => [a.m.fecha, a.m.signo, a.m.importe, a.m.divisa, a.m.concepto.slice(0, 60)]),
    solo_csv: soloCsv.map((h) => [h.fecha, h.signo, h.importe, h.divisa, (h.concepto || "").slice(0, 60)])};
  return {hist: api.map((a) => a.m).sort((x, y) => x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : 0), informe};
}
function completarHistorico(hist, txs) {   // txs: [{t, grupo}] ; devuelve cuántos ha completado
  let n = 0; const usados = new Set(), dias = (a, b) => Math.abs((new Date(a) - new Date(b)) / 864e5);
  const datos = txs.map(({t, grupo}) => {
    // solo transferencias y Bizum (en pagos con tarjeta la «nota» es el nombre del comercio, que el CSV ya trae)
    const cod = ((t.bank_transaction_code || {}).code || "").toUpperCase();
    if (!["TRANSFER", "TOPUP"].includes(cod) && !(t.remittance_information || []).some((x) => GENERICO.test(x || ""))) return null;
    const nota = notaApi(t); if (!nota) return null;
    const signo = t.credit_debit_indicator === "DBIT" ? "D" : "C", imp = Math.abs(parseFloat(t.transaction_amount.amount)), div = t.transaction_amount.currency;
    const f = (t.booking_date || t.transaction_date || t.value_date || "").slice(0, 10); if (!f) return null;
    const otra = ((signo === "C" ? t.debtor : t.creditor) || {}).name || (t.remittance_information || []).filter((x) => GENERICO.test(x || "")).map((x) => x.replace(/^[^:]*?(from|to):?\s*/i, ""))[0] || "";
    const tok = normaliza(otra).split(/\s+/).filter((w) => w.length > 2);
    const cand = hist.filter((h) => h.signo === signo && h.grupo === grupo && h.divisa === div && Math.abs(h.importe - imp) < 0.006 && dias(h.fecha, f) <= 2);
    return {t, nota, tok, f, cand, otra};
  }).filter(Boolean);
  const poner = (d, h, conNombre) => {
    usados.add(h.id); if ((h.concepto || "").includes(d.nota)) return;
    // Bizum (el CSV solo dice «Money added via BIZUM») o CSV sin el nombre: se usa el texto completo de la API
    if (/money added via bizum/i.test(h.concepto || "") || !conNombre) h.concepto = [d.otra && !(d.t.remittance_information || []).some((x) => normaliza(x).includes(normaliza(d.otra))) ? d.otra : null, ...(d.t.remittance_information || [])].filter(Boolean).join(" | ");
    else h.concepto = h.concepto + " | " + d.nota;
    n++; };
  // 1.ª pasada: importe, fecha, cuenta y nombre; 2.ª: si solo queda un candidato libre, aunque el CSV no diga el nombre
  for (const d of datos) { const c = d.cand.filter((h) => !usados.has(h.id) && d.tok.some((w) => normaliza(h.concepto).includes(w))).sort((a, b) => dias(a.fecha, d.f) - dias(b.fecha, d.f)); if (c[0]) { d.ok = 1; poner(d, c[0], true); } }
  for (const d of datos) { if (d.ok) continue; const c = d.cand.filter((h) => !usados.has(h.id)); if (c.length === 1) poner(d, c[0], false); }
  return n;
}
function textoReglas(t) {   // solo la otra parte y el concepto (no tu nombre)
  const cargo = t.credit_debit_indicator === "DBIT", otra = (cargo ? t.creditor : t.debtor) || {};
  return [otra.name || "", ...(t.remittance_information || [])].filter(Boolean).join(" | ");
}
// bancos: los bancos que tienes conectados (para reconocer un traspaso de uno a otro)
function clasificar(cfg, conjunta, t, banco, bancos) {
  const txt = textoReglas(t), cargo = t.credit_debit_indicator === "DBIT";
  if (contiene(txt, cfg.excluir_siempre)) return ["fuera", "cambio, recarga o hucha"];
  // un movimiento que nombra a otro de tus bancos es un traspaso a ese banco (en Revolut no: sus conceptos son de comercios)
  if (banco !== "Revolut") for (const b of bancos || []) if (b !== banco && contiene(txt, [b])) return ["fuera", "traspaso a " + b];
  // lo que Revolut aparta solo (redondeo a RevPoints o a la hucha): es tu dinero, no un gasto
  if (banco === "Revolut" && contiene(txt, AHORRO_REVOLUT)) return ["fuera", "redondeo a ahorro (Revolut)"];
  // Revolut (API): las devoluciones de una compra traen tu nombre como «pagador»; no es un traspaso tuyo
  const rem = (t.remittance_information || []).map((x) => (x || "").trim());
  if (!cargo && rem.some((x) => /^refund from\s/i.test(x))) return ["neteo", "devolución de una compra"];
  // instalaciones nuevas: cambios de divisa, hucha/ahorro/inversión y lo que va o viene de otra cuenta tuya (sin tildes ni mayúsculas)
  const gen = cfg.reglas_genericas === true;
  if (gen) { const g = internoGenerico(cfg, txt, cargo, conjunta); if (g) return ["fuera", g]; }
  const pj = pareja(cfg), propio = gen ? nombrePropioEn(txt, cfg.nombres_propios) : contiene(txt, cfg.nombres_propios),
    dePareja = contiene(txt, pj.en_banco) || (gen && nombrePropioEn(txt, pj.en_banco));
  if (conjunta) { if (!cargo && (propio || dePareja)) return ["fuera", "aportación a la conjunta"]; }
  else if (propio) return ["fuera", "traspaso entre tus cuentas"];
  if (cargo) return ["gasto", "gasto"];
  const r = Object.assign({}, INGRESOS_POR_DEFECTO, cfg.ingresos || {});
  if (contiene(txt, r.ignorar)) return ["ingreso", "ingreso real (lista ignorar)"];
  // lo que te paga tu pareja en tu cuenta personal resta de tu gasto (salvo pareja.restar = false)
  const restar = r.restar_lo_que_paga_pareja != null ? r.restar_lo_que_paga_pareja : (cfg.pareja || {}).restar != null ? cfg.pareja.restar : true;
  if (dePareja && !conjunta) return restar ? ["neteo", "te lo paga " + pj.largo] : ["ingreso", pj.largo];
  if (r.amigos.length && contiene(txt, r.amigos)) return ["neteo", "te lo devuelve un amigo"];
  // r18 · una devolución de Hacienda es un ingreso (categoría «Devoluciones de Hacienda»), no la devolución de un gasto
  if (/\b(aeat|hmrc)\b|agencia tributaria|tax refund/i.test(txt)) return ["ingreso", "devolución de Hacienda"];
  if (contiene(txt, r.restan)) return ["neteo", "Bizum, transferencia o devolución"];
  if (rem.some((x) => /^from\s/i.test(x))) return ["neteo", "transferencia de alguien"];   // Revolut (API): «From NOMBRE S»
  if (r.resto === "restar") return ["neteo", "resto de ingresos"];
  return ["ingreso", "ingreso sin regla"];
}
function aplicarReglasExtra(m, cfg) {
  if (!m.id.includes(":")) return;
  // reglas fijas de config.json (p. ej. «lo que entra en esta cuenta por este importe es tu ingreso mensual»)
  for (const r of (cfg && cfg.reglas_fijas) || [])
    if (m.cid === r.cuenta && (!r.signo || m.signo === r.signo) && Math.abs((m.importe || 0) - r.importe) < (r.margen != null ? r.margen : 1)) { m.auto = r.tipo || "ingreso"; m.motivo = r.motivo || "ingreso mensual"; return; }
  for (const [textos, clas, motivo] of REGLAS_EXTRA) if (contiene(m.concepto, textos)) {
    m.auto = clas; m.motivo = motivo; if (clas === "neteo" && !m.categoria) m.categoria = "Suministros y casa";   // antes «Comisiones» (ahora dentro de Facturas) return;
  }
}
// siglas de la insignia de cada cuenta: las de los bancos conocidos y, si no, las iniciales del banco
const SIGLAS = {Revolut: "R", CaixaBank: "CX", BBVA: "BBVA", Santander: "S", Sabadell: "SAB", Bankinter: "BK", ING: "ING", "Openbank": "OB",
  Monzo: "MZ", "N26": "N26", Wise: "W", Unicaja: "UNI", Abanca: "AB", Ibercaja: "IB", Kutxabank: "KB"};
const siglas = (b) => SIGLAS[b] || (b || "?").split(/[\s-]+/).map((w) => w[0]).join("").toUpperCase().slice(0, 3);
function infoCuentas(cfg, estado) {
  const extra = cfg.cuentas || {}, out = {}, lista = Object.entries((estado || {}).cuentas || {});
  for (const [uid, c] of lista) {
    if (c.no_usar) continue;   // r6 · «No usar» (Ajustes › Bancos)
    const cid = cidDe(uid, c), sim = SIMBOLO[c.moneda] || c.moneda || "", e = extra[(c.iban || "").slice(-4)] || {};
    const mismoBanco = lista.filter(([, x]) => x.banco === c.banco);
    // varias monedas en el mismo banco: el símbolo en la insignia («R €», «R £»); con una sola, solo las siglas
    const variasMon = new Set(mismoBanco.map(([, x]) => x.moneda)).size > 1;
    const corto = siglas(c.banco) + (c.conjunta ? "C" : "") + (variasMon ? " " + sim : "");
    // nombre: «Personal €» / «Conjunta £» si el banco tiene varias monedas; con una sola, «Personal» / «Conjunta» (el «£» suelto
    // quedaba raro: «Joint £»); si hay dos iguales en el mismo banco, «Cuenta 1234»
    const repe = mismoBanco.filter(([, x]) => x.moneda === c.moneda && !!x.conjunta === !!c.conjunta).length > 1;
    const nombre = repe ? "Cuenta " + (c.iban || "").slice(-4) : (c.conjunta ? "Conjunta" : "Personal") + (variasMon ? " " + sim : "");
    out[cid] = {id: cid, banco: c.banco, nombre: e.nombre || nombre, corto: e.corto || corto, divisa: c.moneda, conjunta: c.conjunta, dinero: e.dinero || (c.conjunta ? "conjunta" : "dia")};
  }
  return out;
}
function asignarCuenta(m, cuentas) {
  if (m.cid) return;
  const pref = m.id.split(":")[0];
  if (cuentas[pref]) { m.cid = pref; return; }
  for (const c of Object.values(cuentas))
    if (c.banco === "Revolut" && c.conjunta === (m.grupo === "conjunta") && c.divisa === m.divisa) { m.cid = c.id; return; }
}

// ---- Renovar el permiso de un banco sin cambiar los ids ----
// Al renovar, Enable Banking da a cada cuenta un «uid» nuevo. El uid solo sirve para llamar a la API; los ids de los
// movimientos, los saldos y tus ajustes por cuenta usan el «cid», que se guarda en estado.json y no cambia: la cuenta
// renovada se reconoce por su identification_hash (o, en las conectadas antes de guardarlo, por IBAN + moneda + conjunta)
// y conserva el cid que tenía (el de siempre: los 8 primeros caracteres de su primer uid).
// estado: el de estado.json; banco: nombre del banco; cuentas: [{uid, identification_hash, iban, moneda, conjunta, ...datos}]
// Devuelve el estado nuevo (las cuentas antiguas de ese banco que no vuelven, fuera; las demás, con su cid de siempre).
function renovarCuentas(estado, banco, cuentas) {
  const antes = Object.entries((estado || {}).cuentas || {}), usadas = new Set(), out = {};
  for (const [uid, c] of antes) if (c.banco !== banco) out[uid] = c;
  for (const n of cuentas) {
    const igual = ([u, c]) => !usadas.has(u) && c.banco === banco && (n.identification_hash && c.identification_hash
      ? n.identification_hash === c.identification_hash || (SESION31 && !!n.iban && n.iban === c.iban && n.moneda === c.moneda)
      : !!n.iban && n.iban === c.iban && n.moneda === c.moneda && !!n.conjunta === !!c.conjunta);
    const previa = antes.find(igual);
    const {uid, ...datos} = n;
    const cid = previa ? cidDe(previa[0], previa[1]) : uid.slice(0, 8);
    if (previa) usadas.add(previa[0]);
    out[uid] = Object.assign({}, datos, {banco, cid});
  }
  return Object.assign({}, estado, {cuentas: out});
}

// ================= r26b · rapidez: iCloud y ficheros =================
// Cada escritura en la carpeta es una subida a iCloud, y cada comprobación de iCloud una espera. Aquí: no se escribe lo que no ha
// cambiado; solo se pide a iCloud lo que no está ya bajado (y todo a la vez); y los pasos de abrir se cronometran (solo tiempos).
// (la instalación que se copia desde otro equipo —el código llega por iCloud— pide siempre la última versión de cada fichero;
// la que se instala sola en este iPhone solo pide lo que no tenga bajado: nadie más escribe en su carpeta)
let OTRO_EQUIPO = INST.modulo.indexOf("/") < 0;
function escribirSiCambia(fm, ruta, texto) {
  try { if (fm.fileExists(ruta) && fm.readString(ruta) === texto) return false; } catch (e) {}
  fm.writeString(ruta, texto); return true;
}
// baja de iCloud solo lo que falta, todo a la vez. «forzar»: ficheros que otro equipo puede haber cambiado (se piden siempre)
async function bajarLoQueFalta(fm, rutas, forzar) {
  let faltan = 0;
  await Promise.all(rutas.map(async (r) => {
    try { if (!forzar && typeof fm.isFileDownloaded === "function" && fm.isFileDownloaded(r)) return; } catch (e) {}
    faltan++; try { await fm.downloadFileFromiCloud(r); } catch (e) {} }));
  return faltan;
}
// movimientos.json: si lo único nuevo es la hora de la última actualización, no se vuelve a subir entero (cientos de KB): la hora va
// en un fichero mínimo al lado (movimientos.hora.json) y al leer se junta. Devuelve 0 (igual), 1 (solo la hora) o 2 (escrito entero)
const rutaHora = (ruta) => ruta.replace(/\.json$/, ".hora.json");
function guardarMovs(fm, ruta, datos) {
  const txt = JSON.stringify(datos);
  try {
    if (fm.fileExists(ruta)) { const viejo = fm.readString(ruta);
      if (viejo === txt) { if (fm.fileExists(rutaHora(ruta))) escribirSiCambia(fm, rutaHora(ruta), JSON.stringify({actualizado: datos.actualizado || null})); return 0; }
      const v = JSON.parse(viejo);
      if (v && typeof v === "object" && "actualizado" in v && datos.actualizado) { v.actualizado = datos.actualizado;
        if (JSON.stringify(v) === txt) { escribirSiCambia(fm, rutaHora(ruta), JSON.stringify({actualizado: datos.actualizado})); return 1; } } }
  } catch (e) {}
  fm.writeString(ruta, txt); return 2;
}
function conHora(fm, ruta, datos) {
  try { const rh = rutaHora(ruta); if (datos && typeof datos === "object" && !Array.isArray(datos) && fm.fileExists(rh)) { const h = JSON.parse(fm.readString(rh));
    if (h && h.actualizado && (!datos.actualizado || h.actualizado > datos.actualizado)) datos.actualizado = h.actualizado; } } catch (e) {}
  return datos;
}
// cronómetro: texto para «Enviar diagnóstico» (solo fechas, milisegundos y recuentos; sin conceptos, nombres, importes ni cuentas)
function textoTiempos(lista, datos, aj) {
  const L = [], n = (x) => x == null ? "–" : String(Math.round(x));
  if (datos && Array.isArray(datos.movimientos)) {
    const porAno = {}; let m0 = null, m1 = null; const meses = new Set();
    for (const m of datos.movimientos) { const mm = String(m.mes || "").slice(0, 7); if (!mm) continue; meses.add(mm); porAno[mm.slice(0, 4)] = (porAno[mm.slice(0, 4)] || 0) + 1; if (!m0 || mm < m0) m0 = mm; if (!m1 || mm > m1) m1 = mm; }
    const mov = Object.values((aj || {}).mes_mov || {}).map(String).sort();
    L.push("En la app", `  movimientos: ${datos.movimientos.length} · meses con movimientos: ${meses.size}${m0 ? " (" + m0 + " – " + m1 + ")" : ""}`,
      "  por año: " + (Object.entries(porAno).sort().map(([a, k]) => a + ": " + k).join(" · ") || "nada"),
      `  cambiados de mes a mano: ${mov.length}${mov.length ? " (el más antiguo, a " + mov[0] + ")" : ""}`, "");
  }
  L.push("Tiempos al abrir (milisegundos) · últimas " + Math.min((lista || []).length, 20) + " veces");
  if (!(lista || []).length) L.push("  todavía no hay ninguno");
  for (const t of (lista || []).slice(-20).reverse()) {
    L.push(`  ${t.d || "?"}${t.v ? " · " + t.v : ""} · hasta verse ${n(t.tot)} · lanzador ${n(t.l)} · iCloud ${n(t.ic)}${t.icn != null ? " (" + t.icn + " ficheros, " + (t.icb != null ? t.icb + " sin bajar" + (t.ict ? ", " + t.ict + " sin esperar" : "") : (t.icf || 0) + " por bajar") + ")" : ""} · leer ${n(t.le)} · montar ${n(t.pg)} · cargar ${n(t.wv)}`
      + `${t.kb ? " (" + t.kb + " KB)" : ""}${t.act != null ? " · bancos " + n(t.act) + (t.actn != null ? " (" + t.actn + " nuevos)" : "") : ""}${t.red != null ? " · versión " + n(t.red) : ""}${t.modo && t.modo !== "app" ? " · " + t.modo : ""}`);
  }
  return L.join("\n");
}

// ================= fechas =================
const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const masDias = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };

// ================= actualizar (descarga y prepara todo) =================
// env: {http(metodo, url, cabeceras) -> {status, texto}, leer(nombre, defecto), escribir(nombre, datos),
//       pem: texto de la clave, ahora: Date, presente: bool (lo lanzas tú), aviso(texto)}
// ---- r23 · meses incompletos (para la app) y diagnóstico para compartir (sin conceptos, nombres ni importes) ----
function mesesDe(a, b) { const o = []; for (let m = a.slice(0, 7); m <= b.slice(0, 7); m = mesSig(m)) o.push(m); return o; }
function incompletos(diag) {
  const out = [];
  for (const [cid, d] of Object.entries(diag || {})) {
    const huecos = [...new Set((d.huecos || []).flatMap((h) => mesesDe(h.desde, h.hasta)))].sort(), sosp = (d.sospechosos || []).filter((m) => !huecos.includes(m));
    if (huecos.length) out.push({cid, banco: d.banco, moneda: d.moneda, meses: huecos, tipo: "hueco"});
    if (sosp.length) out.push({cid, banco: d.banco, moneda: d.moneda, meses: sosp, tipo: "sospechoso"});
    if (d.saldo_cuadra === false) out.push({cid, banco: d.banco, moneda: d.moneda, meses: [], tipo: "saldo"});
  }
  return out;
}
function textoDiagnostico(diag, estado, conexiones30) {
  const L = ["Diagnóstico de la descarga · " + new Date().toISOString().slice(0, 10), "(sin conceptos, nombres ni importes)", ""];
  const tipos = {}; for (const [u, c] of Object.entries((estado || {}).cuentas || {})) tipos[cidDe(u, c)] = c;
  for (const [cid, d] of Object.entries(diag || {})) {
    const c = tipos[cid] || {};
    L.push(`Cuenta ${cid} · ${d.banco || c.banco || "?"} · ${d.moneda || c.moneda || "?"}${c.conjunta ? " · conjunta" : ""}${c.desconectada ? " · desconectada" : ""}`);
    if (d.error) L.push("  error al descargar: " + d.error);
    if (d.pedido) L.push(`  pedido: ${d.pedido[0]} – ${d.pedido[1]}`);
    L.push("  recibido: " + (d.recibido ? d.recibido.join(" – ") : "nada"));
    if (d.sin_historial) L.push("  el banco no da historial antes de " + d.sin_historial);
    if (DIAG30 && d.reconectar) L.push(`  necesita reconectar: el banco no acepta el permiso desde ${d.reconectar.desde} (${d.reconectar.error || "HTTP 401"}${d.reconectar.codigo ? " " + d.reconectar.codigo : ""}); último intento ${d.reconectar.ultimo}`);
    if (!DIAG30) for (const v of d.ventanas || []) L.push(`  ventana ${v.desde} – ${v.hasta}: ${v.paginas} páginas, ${v.movimientos} movimientos${v.intentos > 1 ? ", " + v.intentos + " intentos" : ""}${v.error ? ", error " + v.error : ""}`);
    else { const g = [];   // r30 · las ventanas iguales seguidas (mismo tramo y páginas, sin error), en una línea «×N»
      for (const v of d.ventanas || []) { const k = [v.desde, v.hasta, v.paginas, v.error || "", v.intentos > 1 ? v.intentos : 1].join("|"), u = g[g.length - 1];
        if (u && u.k === k) { u.n++; u.min = Math.min(u.min, v.movimientos); u.max = Math.max(u.max, v.movimientos); } else g.push({k, v, n: 1, min: v.movimientos, max: v.movimientos}); }
      for (const {v, n, min, max} of g) L.push(`  ventana ${v.desde} – ${v.hasta}: ${v.paginas} páginas, ${min === max ? min : min + "–" + max} movimientos${v.intentos > 1 ? ", " + v.intentos + " intentos" : ""}${v.error ? ", error " + v.error : ""}${n > 1 ? " (×" + n + ")" : ""}`);
      if (d.desde_inc) L.push("  la última vez, solo desde " + d.desde_inc + " (lo anterior ya estaba)");
      if (d.ms) L.push(`  tiempo: movimientos ${d.ms.movimientos} ms${d.ms.saldo != null ? " · saldo " + d.ms.saldo + " ms" : ""}`); }
    for (const h of d.huecos || []) L.push(`  HUECO ${h.desde} – ${h.hasta} (${h.error})`);
    if (d.duplicados) L.push("  repetidos descartados: " + d.duplicados);
    if (d.colisiones) L.push("  ids repetidos con distinto contenido (se conservan los dos): " + d.colisiones);
    if ((d.sospechosos || []).length) L.push("  meses con pocos movimientos: " + d.sospechosos.join(", "));
    if (d.reintentos) L.push("  reintentos de meses: " + d.reintentos);
    const sd30 = DIAG30 && d.saldo_detalle;
    L.push("  saldo cuadra: " + (d.saldo_cuadra == null ? "sin saldo" : d.saldo_cuadra ? "sí" : "no") + (sd30 ? ` (saldo ${sd30.tipo || "?"}; pendientes ${sd30.pendientes}${sd30.pendientes ? (sd30.pendientes_cuentan ? ", cuentan" : ", no cuentan") : ""}; en otra divisa ${sd30.otra_divisa}; posteriores al saldo ${sd30.posteriores}; desde ${sd30.primero || "–"}${sd30.antes_r30 === false && d.saldo_cuadra ? "; antes de r30 decía «no»" : ""})` : ""));
    L.push("  movimientos por mes: " + Object.entries(d.por_mes || {}).sort().map(([m, n]) => m + ": " + n).join(" · "));
    L.push("");
  }
  if (DIAG30 && conexiones30 && conexiones30.length) { L.push("Intentos de conectar o renovar (los últimos " + conexiones30.length + ")");
    for (const x of conexiones30) L.push(`  ${x.cuando || "?"} · ${x.banco || "?"} (${x.pais || "?"}) · ${x.paso === "auth" ? "POST /auth" : "POST /sessions"} → HTTP ${x.status}${x.codigo ? " " + x.codigo : ""}${x.mensaje ? " «" + x.mensaje + "»" : ""}${x.aspsp_en_lista === false ? " · el banco no estaba en la lista de bancos" : ""}${x.motivo ? " · la app dice: " + x.motivo : " · bien"}`);
    L.push(""); }
  return L.join("\n");
}
// ---- r23 · descarga fiable de una cuenta ----
// Causas de «meses vacíos» que se cubren aquí (todas reproducidas en pruebas/arnes_descarga.js):
//  · ids repetidos: algunos bancos repiten transaction_id / entry_reference (p. ej. un número de orden que vuelve a empezar cada mes o
//    cada página). Antes, «visto» descartaba como repetido todo lo que llevaba un id ya visto: con el banco mandando del más viejo al más
//    nuevo, se quedaban los meses viejos y desaparecían los últimos. Ahora solo es repetido lo que es igual del todo (mismo id, fecha,
//    importe, signo y concepto); con el mismo id y distinto contenido, son dos movimientos (el segundo lleva el id con su «firma»).
//  · ventanas: con solo date_from, hay bancos que devuelven un tramo limitado (90 días desde date_from) y nada después. Las descargas
//    largas se piden por ventanas de 90 días con date_from y date_to, de la más vieja a la más nueva, cada una con todas sus páginas.
//  · paginación: se sigue continuation_key hasta el final (aunque una página venga vacía); si se repite, se para (nunca en bucle).
//  · fallos: cada ventana se reintenta 2 veces (no con 429: el límite de consultas del día). La que no llega se apunta como hueco
//    (diagnostico.json) y lo que ya había guardado de esas fechas se conserva; la app avisa del mes y del banco.
//  · historial: si el banco no da más de 90 días (400/422 en las primeras ventanas), se empieza en la primera que sí llega: no es un hueco.
//  · fechas: booking_date, y si no viene, transaction_date o value_date; los pendientes (PDNG) entran con su fecha y «pendiente».
//  · comprobación: meses con muchos menos movimientos de lo normal o días seguidos sin nada en una cuenta con uso → se vuelve a pedir esa
//    ventana; si sigue igual, queda en «sospechosos» (aviso discreto en la cuenta).
const VENTANA_DIAS = 90;
const motivoCorto = (m) => { const x = / (\d{3}) /.exec(String(m || "")); return x ? "HTTP " + x[1] : (SESION30 ? /offline|internet|timed? ?out|network|hostname|could not connect|connection (?:was lost|refused|reset)|not connected/i : /offline|internet|timed? ?out|network/i).test(String(m)) ? "sin conexión" : "error"; };
const firmaTx = (t) => [(t.booking_date || t.transaction_date || t.value_date || "").slice(0, 10), t.credit_debit_indicator, (t.transaction_amount || {}).amount, (t.transaction_amount || {}).currency,
  (t.remittance_information || []).join("|"), ((t.creditor || t.debtor) || {}).name || "", t.status].join("#");
async function descargaCuenta(llamar, uid, desdeC, desde, hoy, nueva, pendientes, progreso) {
  const larga = desdeC < masDias(hoy, -(VENTANA_DIAS + 5));
  const ventanas = [];
  // lo que faltaba de otra vez (huecos): primero se vuelve a pedir, mes a mes
  const previos = (pendientes || []).filter((h) => h.desde && h.desde < desdeC).flatMap((h) => mesesDe(h.desde, [h.hasta, masDias(desdeC, -1)].sort()[0]).map((m) => ({desde: [m + "-01", h.desde].sort().pop(), hasta: [masDias(mesSig(m) + "-01", -1), h.hasta].sort()[0], reintento: true})));
  ventanas.push(...previos);
  if (!larga) ventanas.push({desde: desdeC, hasta: null});
  else for (let a = desdeC; a <= hoy; a = masDias(a, VENTANA_DIAS)) { const b = masDias(a, VENTANA_DIAS - 1); ventanas.push({desde: a, hasta: b < hoy ? b : hoy}); }
  const bajar = async (v) => { const l = []; let ck = null, paginas = 0, bucle = false; const cks = new Set();
    do { const r = await llamar(`/accounts/${uid}/transactions`, {date_from: v.desde, date_to: v.hasta || null, continuation_key: ck});
      paginas++; for (const t of r.transactions || []) l.push(t);
      ck = r.continuation_key || null; if (ck && cks.has(ck)) { bucle = true; break; } if (ck) cks.add(ck);
    } while (ck && paginas < 400);
    if (ck && paginas >= 400) bucle = true;
    return {l, paginas, bucle}; };
  const intenta = async (v) => { let e0;
    for (let i = 0; i < 3; i++) { try { const r = await bajar(v); return Object.assign(r, {intentos: i + 1}); }
      catch (e) { e0 = e; if (/ 429 /.test(e.message) || / 40[0-4] | 422 /.test(e.message)) break; } }
    throw e0; };
  const crudo = [], diagV = [], fallidas = []; let primera = null, limite = false, sinHistorial = null;
  const anota = (v, r) => { crudo.push(...r.l); diagV.push({desde: v.desde, hasta: v.hasta || hoy, paginas: r.paginas, movimientos: r.l.length, intentos: r.intentos, ...(r.bucle ? {error: "paginación"} : {})});
    if (r.bucle) fallidas.push({desde: v.desde, hasta: v.hasta || hoy, error: "paginación"}); };
  const noDisp31 = [];
  if (HIST31 && (larga || previos.length)) {   // r31 · de lo reciente a lo antiguo
    // ventanas de 90 días contadas desde hoy hacia atrás (la más reciente, entera: es la que todos los bancos dan)
    const principales = []; if (!larga) principales.push({desde: desdeC, hasta: null});
    else for (let b = hoy; b >= desdeC; b = masDias(b, -VENTANA_DIAS)) { const a = masDias(b, -(VENTANA_DIAS - 1)); principales.push({desde: a > desdeC ? a : desdeC, hasta: b}); }
    const reint = ventanas.filter((v) => v.reintento), porV = [], okD = [];
    const guarda = (v, r) => { const n0 = crudo.length; anota(v, r); porV.push([v.desde, crudo.splice(n0)]); okD.push(v.desde); };
    // hay bancos que recortan cada petición (p. ej. 60 días desde date_from aunque se pida más): si lo que llega acaba mucho antes del
    // final de la ventana, se pide lo que falta (como mucho 4 veces); lo repetido se descarta igual que siempre
    const fdT = (t) => (t.booking_date || t.transaction_date || t.value_date || "").slice(0, 10);
    const completa = async (v, r) => { let fin = r.l.map(fdT).filter(Boolean).sort().pop(), tope = v.hasta || hoy;
      for (let k = 0; k < 4 && fin && fin < masDias(tope, -7); k++) { const resto = {desde: masDias(fin, 1), hasta: v.hasta || null};
        let r2; try { r2 = await intenta(resto); } catch (e) { if (/ 429 /.test(e.message)) limite = true; fallidas.push({desde: resto.desde, hasta: tope, error: motivoCorto(e.message)}); diagV.push({desde: resto.desde, hasta: tope, paginas: 0, movimientos: 0, error: motivoCorto(e.message)}); return; }
        guarda(resto, r2); const f2 = r2.l.map(fdT).filter(Boolean).sort().pop(); if (!f2 || f2 <= fin) return; fin = f2; } };
    let e429 = null, n429 = 0;
    const noHay = (e) => okD.length && / 40\d | 422 /.test(e.message);
    let n = 0, corta = false;
    for (const v of principales) {
      if (progreso) try { progreso({desde: v.desde, hasta: v.hasta || hoy, hecho: n, total: ventanas.length}); } catch (e) {} n++;
      if (limite) { fallidas.push({desde: v.desde, hasta: v.hasta || hoy, error: "HTTP 429"}); continue; }
      let r1 = null;
      try { r1 = await intenta(v); } catch (e) {
        // límite de consultas (429): se apunta como hueco; si es la primera, se prueba una vez la siguiente (más antigua); si no, se para
        if (/ 429 /.test(e.message)) { e429 = e; fallidas.push({desde: v.desde, hasta: v.hasta || hoy, error: "HTTP 429"}); if (okD.length || n429++) limite = true; continue; }
        if (noHay(e)) { sinHistorial = v.hasta || hoy; diagV.push({desde: v.desde, hasta: v.hasta || hoy, paginas: 0, movimientos: 0, error: motivoCorto(e.message), sin_historial: true}); break; }
        if (!larga || (!okD.length && / 40[13] /.test(e.message))) throw e;   // la más reciente: el permiso no vale (o la única, como antes)
        // la ventana no llega: mes a mes (del más nuevo al más viejo), para que el hueco sea solo lo que de verdad falta
        const meses = []; for (let a = v.desde; a <= (v.hasta || hoy); a = mesSig(a.slice(0, 7)) + "-01") meses.push({desde: a, hasta: [masDias(mesSig(a.slice(0, 7)) + "-01", -1), v.hasta || hoy].sort()[0]});
        for (const sub of meses.reverse()) {
          try { guarda(sub, await intenta(sub)); }
          catch (e2) { if (/ 429 /.test(e2.message)) limite = true;
            if (noHay(e2)) { sinHistorial = sub.hasta; diagV.push({desde: sub.desde, hasta: sub.hasta, paginas: 0, movimientos: 0, error: motivoCorto(e2.message), sin_historial: true}); corta = true; break; }
            fallidas.push({desde: sub.desde, hasta: sub.hasta, error: motivoCorto(e2.message)}); diagV.push({desde: sub.desde, hasta: sub.hasta, paginas: 0, movimientos: 0, error: motivoCorto(e2.message)}); } }
        if (corta) break;
        continue;
      }
      guarda(v, r1); if (larga) await completa(v, r1);
    }
    if (!okD.length && e429 && fallidas.every((x) => x.error === "HTTP 429")) throw e429;   // nada más que el límite: como antes
    // lo que faltaba de otras veces (huecos), después; si el banco ya no da esas fechas (40x), deja de ser hueco
    for (const v of reint) {
      if (progreso) try { progreso({desde: v.desde, hasta: v.hasta || hoy, hecho: n, total: ventanas.length}); } catch (e) {} n++;
      if (limite) { fallidas.push({desde: v.desde, hasta: v.hasta || hoy, error: "HTTP 429"}); continue; }
      try { const n0 = crudo.length; anota(v, await intenta(v)); porV.push([v.desde, crudo.splice(n0)]); }
      catch (e) { if (/ 429 /.test(e.message)) limite = true;
        if (noHay(e)) { noDisp31.push({desde: v.desde, hasta: v.hasta}); diagV.push({desde: v.desde, hasta: v.hasta, paginas: 0, movimientos: 0, error: motivoCorto(e.message), sin_historial: true}); continue; }
        fallidas.push({desde: v.desde, hasta: v.hasta, error: motivoCorto(e.message)}); diagV.push({desde: v.desde, hasta: v.hasta, paginas: 0, movimientos: 0, error: motivoCorto(e.message)}); }
    }
    // como antes: de la ventana más vieja a la más nueva (mismos ids y mismo orden que pidiéndolo al revés)
    for (const [, l] of porV.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)) crudo.push(...l);
    diagV.sort((a, b) => a.desde < b.desde ? -1 : a.desde > b.desde ? 1 : 0);
    if (okD.length) primera = okD.sort()[0];
  } else
  for (const [i, v] of ventanas.entries()) {
    if (progreso) try { progreso({desde: v.desde, hasta: v.hasta || hoy, hecho: i, total: ventanas.length}); } catch (e) {}
    if (limite) { fallidas.push({desde: v.desde, hasta: v.hasta || hoy, error: "HTTP 429"}); continue; }   // con el límite del día, el resto, otro día
    try { anota(v, await intenta(v)); if (primera == null && !v.reintento) primera = v.desde; }
    catch (e) {
      if (v.reintento) { if (/ 429 /.test(e.message)) limite = true; fallidas.push({desde: v.desde, hasta: v.hasta, error: motivoCorto(e.message)}); diagV.push({desde: v.desde, hasta: v.hasta, paginas: 0, movimientos: 0, error: motivoCorto(e.message)}); continue; }
      if (/ 429 /.test(e.message)) { limite = true; if (primera == null) throw e; fallidas.push({desde: v.desde, hasta: v.hasta || hoy, error: "HTTP 429"}); continue; }
      // el banco no da tanto historial: lo de antes de la primera ventana que llega no es un hueco
      if (primera == null && nueva && larga && / 40\d | 422 /.test(e.message) && i < ventanas.length - 1) { sinHistorial = v.hasta; diagV.push({desde: v.desde, hasta: v.hasta, paginas: 0, movimientos: 0, error: motivoCorto(e.message), sin_historial: true}); continue; }
      if (!larga) throw e;
      // la ventana no llega: se prueba mes a mes, para que el hueco sea solo lo que de verdad falta
      for (let a = v.desde; a <= (v.hasta || hoy); a = mesSig(a.slice(0, 7)) + "-01") {
        const sub = {desde: a, hasta: [masDias(mesSig(a.slice(0, 7)) + "-01", -1), v.hasta || hoy].sort()[0]};
        try { anota(sub, await intenta(sub)); if (primera == null) primera = sub.desde; }
        catch (e2) { if (/ 429 /.test(e2.message)) limite = true;
          fallidas.push({desde: sub.desde, hasta: sub.hasta, error: motivoCorto(e2.message)}); diagV.push({desde: sub.desde, hasta: sub.hasta, paginas: 0, movimientos: 0, error: motivoCorto(e2.message)}); } }
      if (primera == null) primera = v.desde; }
  }
  if (primera == null) { if (fallidas.length) throw new Error("Enable Banking no respondió (" + fallidas[0].error + ")"); primera = desdeC; }
  // repetidos y colisiones de id
  const porId = new Map(), lista = []; let duplicados = 0, colisiones = 0;
  for (const t of crudo) {
    const raw = t.transaction_id || t.entry_reference || null, f = firmaTx(t);
    if (!raw) { const id = hex(sha256(utf8(JSON.stringify(t)))).slice(0, 16); if (porId.has(id)) { duplicados++; continue; } porId.set(id, [f]); t._id = id; lista.push(t); continue; }
    const vistas = porId.get(raw);
    if (!vistas) { porId.set(raw, [f]); t._id = raw; lista.push(t); continue; }
    if (vistas.includes(f)) { duplicados++; continue; }
    vistas.push(f); colisiones++; t._id = raw + "~" + hex(sha256(utf8(f))).slice(0, 8); lista.push(t);
  }
  // comprobación: movimientos por mes y huecos de días en cuentas con uso habitual
  const fd = (t) => (t.booking_date || t.transaction_date || t.value_date || "").slice(0, 10);
  const porMes = {}; for (const t of lista) { const f = fd(t); if (f >= primera) porMes[f.slice(0, 7)] = (porMes[f.slice(0, 7)] || 0) + 1; }
  const sospechosos = sospechosas(porMes, lista.map(fd).filter((f) => f >= primera).sort(), primera, hoy, fallidas);
  let reintentos = 0;
  for (const mm of sospechosos.slice()) {   // se vuelve a pedir ese mes una vez; si ahora llega algo nuevo, se añade
    const v = {desde: mm + "-01", hasta: masDias(mesSig(mm) + "-01", -1)};
    if (v.hasta > hoy) v.hasta = hoy;
    try { const r = await intenta(v); reintentos++;
      let n0 = 0; for (const t of r.l) { const raw = t.transaction_id || t.entry_reference || hex(sha256(utf8(JSON.stringify(t)))).slice(0, 16), f = firmaTx(t), vs = porId.get(raw);
        if (vs && vs.includes(f)) continue; if (vs) { vs.push(f); t._id = raw + "~" + hex(sha256(utf8(f))).slice(0, 8); } else { porId.set(raw, [f]); t._id = raw; } lista.push(t); n0++; porMes[mm] = (porMes[mm] || 0) + 1; }
      if (n0) sospechosos.splice(sospechosos.indexOf(mm), 1);
    } catch (e) { if (/ 429 /.test(e.message)) break; }
  }
  const fechas = lista.map(fd).filter(Boolean).sort();
  const reVent = ventanas.filter((v) => v.reintento && !fallidas.some((f) => f.desde === v.desde));   // huecos ya llenados
  return {lista, desde: primera, rellenos: reVent, pedido: desdeC, recibido: fechas.length ? [fechas[0], fechas[fechas.length - 1]] : null, ventanas: diagV, fallidas, duplicados, colisiones, porMes, sospechosos, reintentos, limite, sinHistorial, noDisp31};
}
// meses raros en una cuenta con uso habitual (mediana ≥ 8 movimientos al mes): con menos de una cuarta parte de lo normal, o con más
// de 21 días seguidos sin nada. Ni el primer mes (puede empezar a medias) ni el mes en curso cuentan
const mesSig = (m) => m.slice(5) === "12" ? (+m.slice(0, 4) + 1) + "-01" : m.slice(0, 5) + String(+m.slice(5) + 1).padStart(2, "0");
function sospechosas(porMes, fechas, primera, hoy, fallidas) {
  const hueco = new Set((fallidas || []).flatMap((v) => mesesDe(v.desde, v.hasta)));   // lo de un hueco ya se avisa como hueco
  const meses = []; for (let m = primera.slice(0, 7); m < hoy.slice(0, 7); m = mesSig(m)) meses.push(m);
  const llenos = meses.slice(1).filter((m) => !hueco.has(m)), ns = llenos.map((m) => porMes[m] || 0).sort((a, b) => a - b), med = ns.length ? ns[Math.floor(ns.length / 2)] : 0;
  if (med < 8) return [];
  const out = new Set(llenos.filter((m) => (porMes[m] || 0) < med / 4));
  for (let i = 1; i < fechas.length; i++) { const a = fechas[i - 1], b = fechas[i];
    if ((new Date(b) - new Date(a)) / 864e5 > 21 && !mesesDe(a, b).some((m) => hueco.has(m))) for (let m = a.slice(0, 7); m <= b.slice(0, 7); m = mesSig(m)) if (llenos.includes(m)) out.add(m); }
  return [...out].sort();
}
async function actualizar(env) {
  const ahora = env.ahora || new Date(), hoy = iso(ahora);
  const cfg = env.leer("config.json", null), estado = env.leer("estado.json", null);
  if (!cfg || !estado) throw new Error("Faltan config.json o estado.json en Gastos/banco");
  // env.token: solo para el modo demo y el banco simulado (no hay clave ni red de verdad)
  const tok = env.token || tokenJWT(claveRSA(env.pem), cfg.app_id, Math.floor(ahora.getTime() / 1000));
  const cab = {Authorization: "Bearer " + tok, Accept: "application/json", "Content-Type": "application/json"};
  // r26b · lo que no depende de nada (tu IP y los cambios de divisa) se pide a la vez; cada respuesta se usa donde siempre, en su orden
  const aLaVez = !env.progreso && env.enSerie !== true, pre = new Map();
  const http0 = (url) => { const p = pre.get(url); if (p) { pre.delete(url); return p; } return env.http("GET", url, {}); };
  if (aLaVez) { const us = [];
    if (env.presente) us.push("https://api.ipify.org");
    for (const m of [...new Set(Object.values(estado.cuentas).map((c) => c.moneda))].filter((m) => m && m !== "EUR")) us.push(`https://api.frankfurter.app/latest?from=${m}&to=EUR`);
    try { const ks = Object.keys(env.leer("cambios_dia.json", {})).sort();
      if (!ks.length || ks[ks.length - 1] < hoy) us.push(`https://api.frankfurter.app/${ks.length ? masDias(ks[ks.length - 1], -7) : masDias(hoy, -800)}..?from=EUR&to=${[...new Set(["GBP", "USD", ...Object.values(estado.cuentas).map((c) => c.moneda)])].filter((m) => m && m !== "EUR").join(",")}`); } catch (e) {}
    for (const u of us) { let p; try { p = env.http("GET", u, {}); } catch (e) { p = Promise.reject(e); } p.catch(() => {}); pre.set(u, p); } }
  if (env.presente) {
    try { const r = await http0("https://api.ipify.org"); if (r.status === 200 && /^[\d.:a-f]+$/i.test(r.texto.trim())) {
      cab["Psu-Ip-Address"] = r.texto.trim(); cab["Psu-User-Agent"] = "Mozilla/5.0 (iPhone) presupuesto"; } } catch (e) {}
  }
  const llamar = async (ruta, params) => {
    let url = "https://api.enablebanking.com" + ruta;
    const q = Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => k + "=" + encodeURIComponent(v));
    if (q.length) url += "?" + q.join("&");
    const r = await env.http("GET", url, cab);
    if (r.status >= 400) throw new Error(`Enable Banking respondió ${r.status} en ${ruta}: ${r.texto.slice(0, 200)}`);
    return JSON.parse(r.texto || "{}");
  };

  // cambio de divisa (euros por unidad), BCE vía frankfurter.app
  const cambios = env.leer("cambios.json", {});
  for (const m of [...new Set(Object.values(estado.cuentas).map((c) => c.moneda))].filter((m) => m && m !== "EUR")) {
    try { const r = await http0(`https://api.frankfurter.app/latest?from=${m}&to=EUR`); if (r.status === 200) cambios[m] = JSON.parse(r.texto).rates.EUR; }
    catch (e) { env.aviso && env.aviso(`No he podido actualizar el cambio ${m}`); }
  }
  env.escribir("cambios.json", cambios);
  const cambio = Object.assign({EUR: 1}, cambios);
  // cambio de cada día (como Revolut: cada movimiento se pasa a tu moneda principal con el cambio de su día). BCE, euros por unidad
  try {
    const hist = env.leer("cambios_dia.json", {}), ks = Object.keys(hist).sort();
    const desdeH = ks.length ? masDias(ks[ks.length - 1], -7) : masDias(hoy, -800);
    const mons = [...new Set(["GBP", "USD", ...Object.values(estado.cuentas).map((c) => c.moneda)])].filter((m) => m && m !== "EUR");
    if (!ks.length || ks[ks.length - 1] < hoy) {
      const r = await http0(`https://api.frankfurter.app/${desdeH}..?from=EUR&to=${mons.join(",")}`);
      if (r.status === 200) { for (const [f, rs] of Object.entries(JSON.parse(r.texto).rates || {})) { hist[f] = {}; for (const [m, v] of Object.entries(rs)) if (v) hist[f][m] = Math.round(1e6 / v) / 1e6; } env.escribir("cambios_dia.json", hist); }
    }
  } catch (e) { env.aviso && env.aviso("No he podido actualizar el cambio de cada día"); }

  const inicio = cfg.inicio_bancos || null;   // antes de esta fecha no se piden movimientos (si la hay)
  let desde = hoy.slice(0, 8) + "01";
  if (ahora.getDate() <= 5) desde = masDias(desde, -1).slice(0, 8) + "01";
  if (inicio && desde < inicio) desde = inicio;
  const bancos = [...new Set(Object.values(estado.cuentas).map((c) => c.banco))];
  const conHistorico = cfg.bancos_con_historico || [];
  // cuentas que ya tienen su pasado en historico.json (aunque config.json no lo diga): tampoco se les pide historial
  const cidsHistorico = new Set(env.leer("historico.json", []).map((m) => m.cid).filter(Boolean));
  let cache = env.leer("cache_bancos.json", {});
  // «visto»: cuándo apareció cada movimiento por primera vez (el banco solo da la fecha; así los de un refresco
  // posterior quedan por encima de los que ya estaban ese día)
  const vistoAhora = iso(ahora) + "T" + [ahora.getHours(), ahora.getMinutes(), ahora.getSeconds()].map((x) => String(x).padStart(2, "0")).join(":");
  const relleno = env.leer("relleno.json", {});
  const limites31 = HIST31 ? env.leer("limites_bancos.json", {}) || {} : {};   // r31 · cuántos días de historial da cada banco
  const avisos = [], errores = [], bloqueadas = new Set(), limite = [];
  const diag = env.leer("diagnostico.json", {});   // r23 · por cuenta: qué se pidió, qué llegó, páginas, errores, movimientos por mes, saldo
  let nuevos = 0;
  // env.bancos: solo estos bancos (p. ej. ["Revolut"]); env.saltar: cuentas que hoy ya dieron «límite»
  // (desconectada: quitada en Ajustes › Bancos; sus movimientos se quedan, pero ya no se descarga)
  const toca = (uid, c) => !c.desconectada && (!env.bancos || env.bancos.includes(c.banco)) && !(env.saltar || []).includes(cidDe(uid, c));
  const permiso30 = (uid, c) => uid + "|" + (c.sesion || "") + "|" + (c.valida_hasta || "");
  const salta30 = (uid, c) => { const r = SESION30 && (diag[cidDe(uid, c)] || {}).reconectar; return !!r && r.permiso === permiso30(uid, c) && r.ultimo === hoy; };
  const muestra = [];
  // qué se le pide a cada cuenta (lo mismo para pedirlo antes, a la vez, que en su turno)
  const pedido = (uid, c) => {
    let desdeC = desde;
    // cuenta nueva (o recién reconectada): se pide todo el historial que el banco quiera dar (hasta 2 años; solo lo dan
    // en los minutos siguientes a autorizar); si no lo da, los últimos 90 días. No en los bancos cuyo pasado ya está en historico.json
    const cid = cidDe(uid, c);
    const nueva = !conHistorico.includes(c.banco) && !cidsHistorico.has(cid) && !relleno[cid];
    if (nueva) { let d2 = masDias(hoy, -730); const lim = HIST31 && (limites31[c.banco] || {}).dias; if (lim && masDias(hoy, -lim) > d2) d2 = masDias(hoy, -lim); if (d2 < desdeC) desdeC = d2; }
    // r23 · descarga fiable: el historial completo y continuo de cada cuenta (ver «descargaCuenta»). Lo que no se ha podido traer
    // queda apuntado (diagnostico.json › huecos) y la app lo dice; nunca se enseña un mes a medias como si estuviera bien
    const pendientes = ((diag[cid] || {}).huecos || []);
    // r30 · después de la primera descarga completa del día, solo lo último (con margen) y desde el pendiente más antiguo
    let inc30 = false;
    if (INCREMENTAL30 > 0 && !nueva && !pendientes.length && env.completo !== true) { const d0 = diag[cid] || {};
      if (d0.completo === hoy && !d0.error) { let ult = null, pend = null;
        for (const m of Object.values(cache)) if (m.cid === cid) { if (m.pendiente) { if (!pend || m.fecha < pend) pend = m.fecha; } else if (!ult || m.fecha > ult) ult = m.fecha; }
        let d = masDias([ult || d0.fecha, d0.fecha].sort()[0], -INCREMENTAL30); if (pend && pend < d) d = pend;
        if (d > desdeC) { desdeC = d < hoy ? d : hoy; inc30 = true; } } }
    const prog = env.progreso ? (v) => env.progreso({cid, banco: c.banco, cuenta: c.nombre || c.nombre_banco || c.moneda, moneda: c.moneda, ...v}) : null;
    return {desdeC, cid, nueva, inc30, pide: async () => { const t0 = Date.now(); const r = await descargaCuenta(llamar, uid, desdeC, desde, hoy, nueva, pendientes, prog); r.ms30 = Date.now() - t0; return r; }};
  };
  // r26b · los bancos se piden a la vez; dentro de un mismo banco, una cuenta detrás de otra, como siempre (nunca dos peticiones a la
  // vez al mismo banco: así no se llega antes a su límite). Lo que llega se trata después en el orden de siempre, así que el resultado
  // y las peticiones son los mismos. No en la primera descarga larga, que va contando su avance cuenta a cuenta
  const colas = new Map(), enCola0 = (banco, f) => { const p = (colas.get(banco) || Promise.resolve()).then(f, f); colas.set(banco, p.then(() => {}, () => {})); return p; };
  // r30 · hasta PARALELO30 a la vez por banco, en el orden de siempre (primero los movimientos de todas sus cuentas, luego los saldos)
  const sem30 = new Map(), enCola = PARALELO30 <= 1 ? enCola0 : (banco, f) => { const sm = sem30.get(banco) || {n: 0, q: []}; sem30.set(banco, sm);
    return new Promise((ok, ko) => { const corre = () => { sm.n++; Promise.resolve().then(f).then(ok, ko).then(() => { sm.n--; const sig = sm.q.shift(); if (sig) sig(); }); };
      if (sm.n < PARALELO30) corre(); else sm.q.push(corre); }); };
  const enCurso = new Map();
  if (aLaVez) { const vistos = new Set();
    for (const [uid, c] of Object.entries(estado.cuentas)) { if (!toca(uid, c) || salta30(uid, c)) continue; const P = pedido(uid, c); if (vistos.has(P.cid)) continue; vistos.add(P.cid);
      const p = enCola(c.banco, () => P.pide()); p.catch(() => {}); enCurso.set(uid, p); } }
  // r26b · y el saldo de cada cuenta, en la cola de su banco detrás de sus movimientos (solo si sus movimientos han llegado bien: con un
  // fallo no se pide, igual que antes). Las mismas consultas que antes, ni una más
  const saldoEnCurso = new Map();
  if (aLaVez) { const sal0 = env.leer("saldos.json", {});
    for (const [uid, c] of Object.entries(estado.cuentas)) { const cid = cidDe(uid, c), mov = enCurso.get(uid);
      if (!mov || !toca(uid, c) || (!env.presente && (sal0[cid] || {}).consultado === hoy)) continue;
      const p = enCola(c.banco, () => mov.then(() => llamar(`/accounts/${uid}/balances`))); p.catch(() => {}); saldoEnCurso.set(uid, p); } }
  for (const [uid, c] of Object.entries(estado.cuentas)) {
    if (!toca(uid, c)) continue;
    if (salta30(uid, c)) { bloqueadas.add(cidDe(uid, c)); continue; }   // r30 · ya dio 401/403 hoy con este mismo permiso: no se repite
    const caduca = (c.valida_hasta || "").slice(0, 10);
    if (caduca && caduca <= masDias(hoy, 10)) avisos.push(`Renueva ${c.banco} antes del ${caduca.slice(8, 10)}/${caduca.slice(5, 7)}`);
    const P = pedido(uid, c), cid = P.cid;
    let desdeC = P.desdeC, res;
    try { res = await (enCurso.get(uid) || (aLaVez ? enCola(c.banco, () => P.pide()) : P.pide())); }
    catch (e) {
      const fin = (c.iban || "").slice(-4);
      // r31 · una conexión más nueva del mismo banco ha sustituido esta sesión (el banco caduca la anterior): no es un error de verdad
      if (SESION31 && / 40[13] /.test(e.message)) { let ya = null; try { ya = ((env.leer("estado.json", {}) || {}).cuentas || {})[uid]; } catch (x) {}
        if (!ya || (ya.sesion || "") !== (c.sesion || "")) { bloqueadas.add(cidDe(uid, c)); continue; } }
      errores.push(`${c.banco} ${c.moneda} …${fin}: ${e.message}`);
      bloqueadas.add(cid);
      if (/ 429 /.test(e.message)) limite.push(cid);
      diag[cid] = Object.assign({}, diag[cid], {banco: c.banco, moneda: c.moneda, fecha: hoy, error: motivoCorto(e.message), pedido: [desdeC, hoy]});
      if (SESION30 && / 40[13] /.test(e.message)) { const r0 = diag[cid].reconectar || {};   // r30 · el banco ya no acepta el permiso
        diag[cid].reconectar = {desde: r0.permiso === permiso30(uid, c) && r0.desde ? r0.desde : hoy, ultimo: hoy, permiso: permiso30(uid, c), error: motivoCorto(e.message),
          codigo: (/"error"\s*:\s*"([A-Z_]+)"/.exec(e.message) || [])[1] || null}; }
      continue;
    }
    const lista = res.lista; desdeC = res.desde;
    if (HIST31 && P.nueva && res.sinHistorial) { const dias = Math.round((Date.parse(hoy) - Date.parse(res.sinHistorial)) / 864e5); if (dias > 0) limites31[c.banco] = {dias, fecha: hoy}; }
    if (res.limite) limite.push(cid);
    for (const v of res.fallidas) errores.push(`${c.banco} ${c.moneda}: ${v.desde}–${v.hasta}: ${v.error}`);
    const pref = cid + ":";
    const previa = cache;
    cache = {};
    // de lo que ya estaba guardado, se rehace solo lo de las ventanas que han llegado bien (lo de una ventana que ha fallado se queda)
    const bien = (f) => (f >= desdeC || res.rellenos.some((v) => f >= v.desde && f <= v.hasta)) && !res.fallidas.some((v) => f >= v.desde && f <= v.hasta);
    for (const [k, v] of Object.entries(previa)) if (!(k.startsWith(pref) && bien(v.fecha))) cache[k] = v;
    if (desdeC < desde) relleno[cid] = desdeC;
    // diagnóstico: la descarga larga (la primera) se guarda entera; las de cada día se suman (meses, huecos que quedan y la última ventana)
    const d0 = diag[cid] || {}, larga = res.ventanas.length > 1 || !d0.por_mes;
    const huecosPrev = (d0.huecos || []).filter((h) => !res.rellenos.some((v) => v.desde >= h.desde && v.hasta <= h.hasta) && h.desde < res.desde)
      .filter((h) => !(HIST31 && (res.noDisp31 || []).some((v) => v.hasta >= h.desde && v.desde <= h.hasta) && !res.fallidas.some((v) => v.hasta >= h.desde && v.desde <= h.hasta)));
    const huecosNuevos = res.fallidas.map((v) => ({desde: v.desde, hasta: v.hasta, error: v.error}));
    diag[cid] = {banco: c.banco, moneda: c.moneda, fecha: hoy, pedido: larga ? [res.pedido, hoy] : d0.pedido || [res.pedido, hoy], recibido: larga || !d0.recibido ? res.recibido : [d0.recibido[0], (res.recibido || d0.recibido)[1]],
      ventanas: larga ? res.ventanas : [...(d0.ventanas || []).slice(-20), ...res.ventanas],
      huecos: [...huecosPrev.filter((h) => !huecosNuevos.some((x) => x.desde === h.desde)), ...huecosNuevos].sort((a, b) => a.desde < b.desde ? -1 : 1),
      duplicados: (larga ? 0 : d0.duplicados || 0) + res.duplicados, colisiones: (larga ? 0 : d0.colisiones || 0) + res.colisiones, por_mes: Object.assign({}, larga ? {} : d0.por_mes, res.porMes),
      sospechosos: larga ? res.sospechosos : [...new Set([...(d0.sospechosos || []).filter((m) => !res.porMes[m]), ...res.sospechosos])].sort(), reintentos: res.reintentos, sin_historial: res.sinHistorial || d0.sin_historial || null};
    if (INCREMENTAL30 > 0) diag[cid].completo = P.inc30 ? d0.completo : hoy;   // r30 · la descarga completa del día ya está hecha
    if (DIAG30) { diag[cid].ms = {movimientos: res.ms30 || 0}; if (P.inc30) diag[cid].desde_inc = desdeC; }

    // orden en que los manda el banco (Revolut: del más nuevo al más viejo; CaixaBank: al revés): se guarda con «visto»
    // para que, dentro de un día y de una misma actualización, los movimientos no cambien de sitio
    const fd = (t) => (t.booking_date || t.transaction_date || t.value_date || "").slice(0, 10);
    const desc = lista.length > 1 && fd(lista[0]) > fd(lista[lista.length - 1]);
    for (const [i, t] of lista.entries()) {
      if (t.status === "RJCT" || t.status === "CNCL") continue;
      const fecha = (t.booking_date || t.transaction_date || t.value_date || hoy).slice(0, 10);
      if (!bien(fecha)) continue;   // r23: también lo de los huecos que se han vuelto a pedir (y nada de una ventana que no ha llegado entera)
      const id = pref + t._id, ant = previa[id] || {};
      const imp = Math.abs(parseFloat(t.transaction_amount.amount)), moneda = t.transaction_amount.currency || c.moneda;
      if (!(imp > 0)) continue;   // comprobaciones de tarjeta a 0: no son movimientos
      const ex = extrasApi(t);
      if (muestra.length < 12 && t.credit_debit_indicator === "DBIT") muestra.push(t);
      const [auto, motivo] = clasificar(cfg, c.conjunta, t, c.banco, bancos), cargo = t.credit_debit_indicator === "DBIT";
      if (!previa[id]) nuevos++;
      // r28 · punto 7: el banco ha cambiado el importe de un movimiento que ya teníamos: se guarda el de antes (el primero) para que la app
      // lo vuelva a poner en «Sin revisar» con «Importe actualizado»; y el equivalente en euros se rehace con el importe nuevo
      const impN = Math.round(imp * 100) / 100, cambiaImp = IMPORTE28 && ant.importe != null && Math.abs(ant.importe - impN) >= 0.005;
      const antesImp = IMPORTE28 ? (ant.importe_antes != null ? ant.importe_antes : cambiaImp ? ant.importe : null) : null;
      cache[id] = {
        id, cid, fecha, mes: fecha.slice(0, 7),
        cuenta: `${c.conjunta ? "Conjunta" : "Personal"} ${moneda} · ${c.banco}`, grupo: c.conjunta ? "conjunta" : "personal",
        concepto: textoMov(t), divisa: moneda, importe: Math.round(imp * 100) / 100, signo: cargo ? "D" : "C",
        eur: (cambiaImp ? 0 : ant.eur) || Math.round(imp * (cambio[moneda] || 1) * 100) / 100, parte: c.conjunta ? 0.5 : 1.0,
        categoria: cargo || auto === "neteo" ? categoria(textoReglas(t), cfg, t.merchant_category_code) : null,
        auto, motivo, pendiente: t.status === "PDNG",
        hora: ex.hora || ant.hora, dir: ex.dir || ant.dir, mcc: ex.mcc || ant.mcc, visto: ant.visto || vistoAhora + "." + String(desc ? lista.length - 1 - i : i).padStart(4, "0"),
        ...(antesImp != null && Math.abs(antesImp - impN) >= 0.005 ? {importe_antes: antesImp} : {}),
      };
    }
  }
  env.escribir("cache_bancos.json", cache);
  if (DIAG30) for (const [cid, d] of Object.entries(diag)) { if (d.fecha !== hoy || d.error) continue; const pm = {};   // r30 · por mes, en lo guardado
    for (const m of Object.values(cache)) if (m.cid === cid) pm[m.mes] = (pm[m.mes] || 0) + 1; d.por_mes = pm; }
  // muestra de lo que manda el banco (para ver qué campos trae: hora, dirección…); solo si lo lanzas tú
  if (env.presente && muestra.length) env.escribir("muestra_api.json", muestra);
  env.escribir("relleno.json", relleno);
  if (HIST31 && Object.keys(limites31).length) env.escribir("limites_bancos.json", limites31);

  // saldos: como mucho una vez al día por cuenta (si lo lanzas tú, siempre)
  const saldos = env.leer("saldos.json", {}), fotos = {};   // fotos: los saldos de verdad que llegan hoy (para saldos_historico.json)
  const hora = String(ahora.getHours()).padStart(2, "0") + ":" + String(ahora.getMinutes()).padStart(2, "0");
  for (const [uid, c] of Object.entries(estado.cuentas)) {
    const cid = cidDe(uid, c);
    if (!toca(uid, c) || bloqueadas.has(cid) || (!env.presente && (saldos[cid] || {}).consultado === hoy)) continue;
    try { const tS = Date.now();
      const r = await (saldoEnCurso.get(uid) || (aLaVez ? enCola(c.banco, () => llamar(`/accounts/${uid}/balances`)) : llamar(`/accounts/${uid}/balances`)));
      if (DIAG30 && diag[cid] && diag[cid].ms) diag[cid].ms.saldo = Date.now() - tS;
      const bs = (r.balances || []).slice().sort((a, b) => (ORDEN_SALDO.indexOf(a.balance_type) + 1 || 99) - (ORDEN_SALDO.indexOf(b.balance_type) + 1 || 99));
      if (bs.length) { const b = bs[0];
        saldos[cid] = {importe: parseFloat(b.balance_amount.amount), divisa: b.balance_amount.currency, tipo: b.balance_type,
          fecha: (b.reference_date || hoy).slice(0, 10), consultado: hoy};
        // «ref»: el día cuyo final refleja el saldo. CLBD (CaixaBank) es el cierre del día anterior si el banco no dice otra cosa
        fotos[cid] = {importe: saldos[cid].importe, divisa: saldos[cid].divisa, tipo: b.balance_type, hora,
          ref: b.reference_date ? b.reference_date.slice(0, 10) : b.balance_type === "CLBD" ? masDias(hoy, -1) : hoy}; }
    } catch (e) { /* el saldo no es imprescindible */ }
  }
  env.escribir("saldos.json", saldos);
  // r23 · ¿cuadra el saldo? saldo de hoy − la suma de los movimientos = saldo al empezar (si sale negativo en una cuenta corriente,
  // faltan ingresos o sobran gastos). Solo para las cuentas descargadas hoy
  for (const [uid, c] of Object.entries(estado.cuentas)) { const cid = cidDe(uid, c), d = diag[cid]; if (!d || d.fecha !== hoy || !saldos[cid]) continue;
    const ms = Object.values(cache).filter((m) => m.cid === cid && !m.pendiente && m.divisa === saldos[cid].divisa);
    const suma = ms.reduce((a, m) => a + (m.signo === "C" ? 1 : -1) * m.importe, 0), inicio = Math.round((saldos[cid].importe - suma) * 100) / 100;
    const credito = /credit|tarjeta|card/i.test(c.tipo || c.nombre || "");
    d.saldo_cuadra = !(inicio < -1 && !credito);
    if (SALDO30) {   // r30 · con los pendientes si el saldo es «disponible», lo de otra divisa con su equivalente y nada posterior a un saldo de cierre
      const S = saldos[cid], disp = /^(ITAV|CLAV|XPCD|OPAV|FWAV|PRCD)$/.test(S.tipo || ""), cierre = /^(CLBD|CLAV)$/.test(S.tipo || "");
      const lim = cierre ? (S.fecha && S.fecha < hoy ? S.fecha : masDias(hoy, -1)) : null, aDiv = (m) => m.divisa === S.divisa ? m.importe : S.divisa === "EUR" ? (m.eur || 0) : (m.eur || 0) / (cambio[S.divisa] || 1);
      const todos = Object.values(cache).filter((m) => m.cid === cid && (!lim || m.fecha <= lim));
      const usados = todos.filter((m) => !m.pendiente || disp), suma2 = usados.reduce((a, m) => a + (m.signo === "C" ? 1 : -1) * aDiv(m), 0), inicio2 = Math.round((S.importe - suma2) * 100) / 100;
      const antes = d.saldo_cuadra; d.saldo_cuadra = !(inicio2 < -1 && !credito);
      d.saldo_detalle = {tipo: S.tipo || null, pendientes: todos.filter((m) => m.pendiente).length, pendientes_cuentan: disp, otra_divisa: todos.filter((m) => m.divisa !== S.divisa).length,
        posteriores: lim ? Object.values(cache).filter((m) => m.cid === cid && m.fecha > lim).length : 0, primero: todos.length ? todos.map((m) => m.fecha).sort()[0] : null, antes_r30: antes}; } }
  env.escribir("diagnostico.json", diag);
  try { historicoSaldos(env, fotos, hoy, avisos); } catch (e) { errores.push("Histórico de saldos: " + e.message); }
  // Solo si hay un historico.json con movimientos de Revolut sacados de sus CSV: una sola vez, cuando lo lanzas tú (no
  // cuenta en el límite), lo de Revolut de antes de «inicio» pasa a venir de la API
  const histCsv = env.presente && !relleno.revolut_api && inicio ? env.leer("historico.json", []) : [];
  if (histCsv.length && conHistorico.includes("Revolut")) {
    try {
      const hist = histCsv, txs = [];
      const desdeH = hist.reduce((a, h) => h.fecha < a ? h.fecha : a, inicio);
      for (const [uid, c] of Object.entries(estado.cuentas)) {
        if (c.banco !== "Revolut") continue;
        if (bloqueadas.has(cidDe(uid, c))) throw new Error("Revolut no respondió hoy; se reintenta en la próxima actualización");
        const base = {date_from: desdeH, date_to: masDias(inicio, -1)};
        let ck = null;
        do { const r = await llamar(`/accounts/${uid}/transactions`, Object.assign({}, base, {continuation_key: ck}));
          for (const t of r.transactions || []) txs.push({t, uid, c});
          ck = r.continuation_key; } while (ck);
      }
      const {hist: nuevo, informe} = migrarRevolut(hist, txs, cfg, cambio, bancos);
      env.escribir("historico.antes-api.json", hist);
      env.escribir("historico.json", nuevo);
      env.escribir("migracion_revolut.json", informe);
      relleno.revolut_api = hoy; env.escribir("relleno.json", relleno);
      // información técnica de la API: solo al registro (Gastos/registro_errores.txt), nunca al widget ni a la app
      errores.push(`Revolut desde la API (hecho): ${informe.api} movimientos (${informe.emparejados} con tus ajustes, ${informe.solo_api.length} nuevos)`);
    } catch (e) { errores.push("Revolut desde la API: " + e.message); }
  }
  const actualizado = hoy + "T" + String(ahora.getHours()).padStart(2, "0") + ":" + String(ahora.getMinutes()).padStart(2, "0");
  env.escribir("ultimo.json", {actualizado, avisos, errores, desde: env.presente ? "iPhone (tú)" : "iPhone (automático)"});
  return {actualizado, avisos, errores, nuevos, limite, datos: construir(env, {actualizado, avisos, errores})};
}

// Junta histórico + bancos y prepara el contenido de movimientos.json (lo que lee la app)
// r23 · B: instalaciones nuevas de verdad (la bienvenida pone reglas_genericas; el ejemplo lleva app_id «demo» y sigue como siempre)
const esEstricto = (cfg) => !!cfg && cfg.reglas_genericas === true && cfg.app_id !== "demo" && cfg.propuestas !== false;
function construir(env, estadoAct) {
  const cfg = env.leer("config.json", {}), estado = env.leer("estado.json", {});
  const movs = env.leer("historico.json", []).concat(Object.values(env.leer("cache_bancos.json", {})))
    .sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : a.id < b.id ? -1 : 1);
  const cuentas = infoCuentas(cfg, estado), saldos = env.leer("saldos.json", {});
  const estricto = esEstricto(cfg);
  // r6 · cuentas que has marcado «No usar» en Ajustes › Bancos: sus movimientos no entran (en las de siempre no hay ninguna)
  const noUsar = new Set(Object.entries((estado || {}).cuentas || {}).filter(([, c]) => c.no_usar).map(([u, c]) => cidDe(u, c)));
  for (const c of Object.values(cuentas)) c.saldo = saldos[c.id] || null;
  for (const m of movs) {
    asignarCuenta(m, cuentas);
    // instalaciones nuevas: lo ya descargado también se corrige con las reglas genéricas de traspasos (no toca lo que cambies
    // a mano en la app: eso va en ajustes.json y manda sobre esto)
    if (cfg.reglas_genericas === true && m.id.includes(":")) {
      const g = internoGenerico(cfg, m.concepto || "", m.signo === "D", m.grupo === "conjunta");
      if (g && m.auto !== "fuera") { m.auto = "fuera"; m.motivo = g; }
      if (g && m.signo === "D") m.categoria = "Otros";
      if (m.signo === "D" && m.categoria === "Pagos a personas (Bizum/transfer.)" && /bizum purchase at/i.test(m.concepto || "")) m.categoria = null;
    }
    aplicarReglasExtra(m, cfg);
    if (NETO30 && m.grupo === "conjunta" && m.signo === "D" && m.auto === "gasto" && devueltoConj30(cfg, m.concepto)) { m.auto = "fuera"; m.motivo = "devuelto desde la conjunta"; m.categoria = "Otros"; }
    // r23 · B: en una instalación nueva (no en el ejemplo) solo se clasifica solo lo que es un movimiento interno (traspasos entre tus
    // cuentas, aportaciones a la conjunta, cambios de divisa, hucha, ahorro, inversión y redondeos). Una devolución, lo que te paga tu
    // pareja o un amigo, un Bizum…: entra como ingreso y queda como propuesta («¿Es una devolución?») hasta que la aceptas en Revisión
    if (estricto && m.id.includes(":") && m.auto === "neteo") { m.sug = "neteo"; m.sug_motivo = m.motivo; m.auto = "ingreso"; m.motivo = "ingreso"; }
    // r34 · lo ya guardado se vuelve a clasificar con el clasificador nuevo: todo gasto automático de los bancos (la categoría que pones a mano
    // va en ajustes.json y manda sobre esto) y, de lo anterior a los bancos, solo lo que estaba en «Otros»
    if (CLASIF34 && m.signo === "D" && ((m.id.includes(":") && m.auto === "gasto") || m.categoria == null || m.categoria === "Otros")) m.categoria = categoria(m.concepto || "", cfg, m.mcc);
    else if (m.id.includes(":") && m.signo === "D" && (m.categoria == null || m.categoria === "Otros")) m.categoria = categoria(m.concepto || "", cfg);
    else if (CADENAS33 && m.signo === "D") { const c = cadena33(m.concepto); if (c && m.categoria !== c) m.categoria = c; }   // r33 · lo ya guardado también
  }
  if (noUsar.size) for (let i = movs.length - 1; i >= 0; i--) if (noUsar.has(movs[i].cid)) movs.splice(i, 1);
  const ult = estadoAct || env.leer("ultimo.json", {});
  const ppd = Object.assign({personal: 0, conjunta: 0}, cfg.presupuestos || {});   // 0 = sin poner (la app los pide)
  // desde cuándo hay datos de los bancos que no vienen de historico.json: la fecha más antigua que dio cada cuenta
  const relleno = Object.entries(env.leer("relleno.json", {})).filter(([k]) => /^[0-9a-f]{8}$/i.test(k)).map(([, v]) => v);
  const pj = pareja(cfg);
  return {
    actualizado: ult.actualizado, avisos: ult.avisos || [], errores: ult.errores || [],
    config: {
      presupuestos_por_defecto: {personal: ppd.personal, conjunta: ppd.conjunta, global: ppd.personal + ppd.conjunta / 2},
      umbrales: Object.assign({ambar: 90, rojo: 100}, cfg.umbrales_color || {}), categorias: CATEGORIAS,
      inicio_bancos: cfg.inicio_bancos || null, nombres_propios: cfg.nombres_propios || [],
      // r23 · meses que no han llegado enteros de algún banco (la app avisa y no los da por buenos)
      ...(() => { const inc = incompletos(env.leer("diagnostico.json", {})); return inc.length ? {incompletos: inc} : {}; })(),
      // instalaciones nuevas: la app marca como fijos (una vez) los recibos conocidos y el alquiler que se repite
      ...(cfg.reglas_genericas === true ? {reglas_genericas: true, fijos_genericos: {recibos: RE_RECIBO.source, vivienda: RE_VIVIENDA.source}} : {}),
      ...(estricto ? {propuestas: true} : {}),   // r23 · B: fijos, devoluciones…, solo como propuesta en Revisión
      caixa_desde: relleno.length ? relleno.sort()[0] : (cfg.inicio_bancos || null),
      // para la app: cómo se llama tu pareja (si la hay); lo demás de tu perfil lo guarda la app en ajustes.json
      ...(pj.nombre ? {perfil: {pareja: {nombre: pj.nombre, nombre_largo: pj.largo, en_banco: pj.en_banco}, yo: {en_banco: cfg.nombres_propios || []}}} : {}),
    },
    cuentas: Object.values(cuentas), cambios: Object.assign({}, env.leer("cambios.json", {}), {EUR: 1}), cambios_dia: env.leer("cambios_dia.json", {}), movimientos: movs,
    // histórico de saldos por cuenta y día (para «Saldo al empezar / al acabar» del Desglose; la app aún no lo pinta)
    ...(() => { const h = env.leer("saldos_historico.json", {}); return Object.keys(h).length ? {saldos_hist: h} : {}; })(),
  };
}

// ---- Histórico de saldos: saldos_historico.json = {cid: {"AAAA-MM-DD": {importe, divisa, tipo, hora, ref} | {importe, divisa, ref, reconstruido: true}}}
// · Cada consulta a la API deja la foto de ese día (la última del día manda). Las fotos antiguas no se borran nunca.
// · Los días sin foto se reconstruyen con los movimientos (importe firmado en la divisa de la cuenta), desde la foto de verdad más
//   cercana: hacia atrás desde la siguiente o, si no hay, hacia delante desde la anterior. Las reconstruidas se rehacen en cada
//   consulta; las de verdad nunca se tocan. «ref»: el día cuyo final refleja ese saldo (en CLBD, el día anterior a la consulta).
// · Con dos fotos de verdad seguidas: si lo que cambió el saldo no cuadra con los movimientos entre ellas (> 0,01), un aviso.
function reconstruirSaldos(H, movs, hoy) {
  const r2 = (x) => Math.round(x * 100) / 100;
  // reconstruir hacia atrás (y entre fotos) los días sin foto de verdad
  for (const [cid, h] of Object.entries(H)) {
    const reales = Object.entries(h).filter(([, e]) => !e.reconstruido).map(([d, e]) => e).sort((a, b) => a.ref.localeCompare(b.ref));
    if (!reales.length) continue;
    const div = reales[reales.length - 1].divisa, ms = movs.filter((m) => m.cid === cid && m.divisa === div && !m.pendiente && m.fecha);
    const neto = {}; for (const m of ms) neto[m.fecha] = (neto[m.fecha] || 0) + (m.signo === "C" ? 1 : -1) * m.importe;
    const dias = Object.keys(neto).sort(); if (!dias.length) continue;
    for (const d of Object.keys(h)) if (h[d].reconstruido) delete h[d];   // se rehacen
    const conFoto = new Set(Object.keys(h));
    for (let d = dias[0]; d <= hoy; d = masDias(d, 1)) {
      if (conFoto.has(d)) continue;
      const sig = reales.find((e) => e.ref >= d) && reales.filter((e) => e.ref >= d && e.divisa === div)[0], ant = reales.filter((e) => e.ref < d && e.divisa === div).pop();
      let v;
      if (sig) { v = sig.importe; for (const k of dias) if (k > d && k <= sig.ref) v -= neto[k]; }
      else if (ant) { v = ant.importe; for (const k of dias) if (k > ant.ref && k <= d) v += neto[k]; }
      else continue;
      h[d] = {importe: r2(v), divisa: div, ref: d, reconstruido: true};
    }
  }
  return H;
}
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
function historicoSaldos(env, fotos, hoy, avisos) {
  const H = env.leer("saldos_historico.json", {}), cfg = env.leer("config.json", {}), estado = env.leer("estado.json", {});
  const cuentas = infoCuentas(cfg, estado);
  const movs = env.leer("historico.json", []).concat(Object.values(env.leer("cache_bancos.json", {})));
  for (const m of movs) if (!m.cid) asignarCuenta(m, cuentas);
  const r2 = (x) => Math.round(x * 100) / 100;
  for (const [cid, f] of Object.entries(fotos)) {
    const h = H[cid] = H[cid] || {};
    // comprobación de huecos con la foto de verdad anterior (antes de guardar la de hoy)
    const prev = Object.entries(h).filter(([d, e]) => !e.reconstruido && d < hoy).sort(([a], [b]) => a.localeCompare(b)).pop();
    if (prev && prev[1].divisa === f.divisa && prev[1].ref < f.ref) {
      const p = prev[1], ms = movs.filter((m) => m.cid === cid && m.divisa === f.divisa && !m.pendiente);
      const suma = (lo, hi, inclLo, inclHi) => r2(ms.filter((m) => (inclLo ? m.fecha >= lo : m.fecha > lo) && (inclHi ? m.fecha <= hi : m.fecha < hi))
        .reduce((a, m) => a + (m.signo === "C" ? 1 : -1) * m.importe, 0));
      const delta = r2(f.importe - p.importe), cierre = (t) => t === "CLBD";
      // con un saldo «de hoy» (no de cierre) los movimientos de ese mismo día pueden caer antes o después de la foto: se aceptan las dos
      const opciones = [[false, true], ...(cierre(p.tipo) ? [] : [[true, true]]), ...(cierre(f.tipo) ? [] : [[false, false]]), ...(cierre(p.tipo) || cierre(f.tipo) ? [] : [[true, false]])];
      const sumas = opciones.map(([a, b]) => suma(p.ref, f.ref, a, b));
      if (!sumas.some((x) => Math.abs(x - delta) <= 0.01)) {
        const c = cuentas[cid] || {}, sim = {EUR: "€", GBP: "£", USD: "$"}[f.divisa] || f.divisa, falta = r2(delta - sumas[0]);
        const dia = (d) => +d.slice(8, 10) + (d.slice(5, 7) === f.ref.slice(5, 7) ? "" : " " + MESES_CORTOS[+d.slice(5, 7) - 1]);
        avisos.push(`${c.banco || "Cuenta"} ${sim}: faltan movimientos entre el ${dia(p.ref)} y el ${+f.ref.slice(8, 10)} ${MESES_CORTOS[+f.ref.slice(5, 7) - 1]}, por ${falta < 0 ? "−" : ""}${Math.abs(falta).toFixed(2).replace(".", ",")} ${sim}`);
      }
    }
    // la última foto del día manda (r26b: si es la misma de antes —mismo saldo—, se queda la que había: el fichero no cambia)
    const ya = h[hoy]; h[hoy] = ya && !ya.reconstruido && ya.importe === f.importe && ya.divisa === f.divisa && ya.tipo === f.tipo && ya.ref === f.ref ? ya : f;
  }
  reconstruirSaldos(H, movs, hoy);
  env.escribir("saldos_historico.json", H);
  return H;
}

// Importe de un movimiento en tu moneda principal: lo que pagaste en esa moneda, tal cual; lo demás, con el cambio de su día
// (si ese día no hay cambio, el del último día que lo haya; si no hay ninguno, el de hoy)
function convertidor(datos, mon) {
  const hist = datos.cambios_dia || {}, ks = Object.keys(hist).sort(), hoyC = Object.assign({EUR: 1}, datos.cambios || {});
  const tasa = (f, d) => { if (d === "EUR") return 1; let lo = 0, hi = ks.length - 1, r = -1;
    while (lo <= hi) { const k = (lo + hi) >> 1; if (ks[k] <= f) { r = k; lo = k + 1; } else hi = k - 1; }
    for (let i = r; i >= 0 && i > r - 10; i--) if (hist[ks[i]][d]) return hist[ks[i]][d];
    return hoyC[d] || 1; };
  return (m) => m.divisa === mon ? Math.abs(m.importe) : mon === "EUR" && !ks.length ? m.eur : Math.round(Math.abs(m.importe) * tasa(m.fecha, m.divisa) / tasa(m.fecha, mon) * 100) / 100;
}

// Mismo cálculo que el widget (barras del mes en curso) a partir de movimientos.json y ajustes.json
function calcular(datos, aj, ahora) {
  const SIGNO = {gasto: 1, fijo: 1, neteo: -1, ingreso: 0, fuera: 0, empresa: 0};
  const cambios = aj.cambios || {}, fijados = aj.presupuestos || {};
  const hoy = ahora || new Date(), mes = iso(hoy).slice(0, 7);
  const dias = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(), dia = hoy.getDate();
  const p = Object.assign({}, datos.config.presupuestos_por_defecto);
  const ks = Object.keys(fijados).filter((k) => k <= mes).sort();
  if (ks.length) { const f = fijados[ks[ks.length - 1]]; if (f.personal != null) p.personal = f.personal; if (f.conjunta != null) p.conjunta = f.conjunta; }
  // r6 · sin ningún presupuesto puesto (bienvenida › «Ahora no»): el widget lo dice en vez de enseñar «/ 0 €» (como Mes en la app)
  const sinPpto = !ks.length && !(p.personal > 0) && !(p.conjunta > 0);
  // sin cuenta conjunta (ni movimientos suyos) no hay nada de conjunta: global = personal y una sola barra
  const hayConj = (datos.cuentas || []).some((c) => c.conjunta) || datos.movimientos.some((m) => m.grupo === "conjunta");
  if (!hayConj) p.conjunta = 0;
  p.global = p.personal + p.conjunta / 2;
  // r26 · F1: con conjunta, uno de los dos puede estar «sin poner» (0): esa barra va sin presupuesto y no hay presupuesto global
  const parcial = hayConj && !sinPpto && (p.personal > 0) !== (p.conjunta > 0);
  if (parcial) p.global = 0;
  let per = 0, con = 0;
  // r6 · widget nuevo (solo instalaciones nuevas): gasto variable de cada día (para la gráfica del grande) y por categoría
  // migración · instalaciones de antes (sin reglas_genericas): el widget de siempre hasta que eliges sus opciones (como en r7)
  const v2 = !!(datos.config && datos.config.reglas_genericas === true) || ["tema", "color", "peq", "cifra", "grafica", "cats", "mide", "estilo"].some((k) => k in (aj.widget || {}));
  const dPer = new Array(dias + 1).fill(0), dCon = new Array(dias + 1).fill(0), porCat = {};
  // r7b · widget «Mide» (total / fijos): los fijos del mes, de cada día, y la media de los 3 meses anteriores (los que tengan movimientos)
  const fdPer = new Array(dias + 1).fill(0), fdCon = new Array(dias + 1).fill(0), fPrev = {};
  const prev3 = v2 ? [1, 2, 3].map((k) => { const [y, mo] = mes.split("-").map(Number), d0 = new Date(y, mo - 1 - k, 1); return d0.getFullYear() + "-" + String(d0.getMonth() + 1).padStart(2, "0"); }) : [];
  const bancoDe = {}; for (const c of datos.cuentas || []) bancoDe[c.id] = c.banco;
  const conv = convertidor(datos, aj.moneda || "EUR");
  for (const m0 of datos.movimientos) {
    const mmM = (aj.mes_mov || {})[m0.id] || m0.mes;
    if (mmM !== mes && !prev3.includes(mmM)) continue;   // (sin widget nuevo, prev3 está vacío: como siempre)
    const m = Object.assign({}, m0, {eur: conv(m0)});
    let c = cambios[m.id] || m.auto;
    // redondeo / ahorro de Revolut ya guardado como gasto: traspaso (igual que en la app)
    if (!cambios[m.id] && contiene(m.concepto, AHORRO_REVOLUT) && (bancoDe[m.cid] || (/revolut/i.test(m.cuenta || "") || !m.id.includes(":") ? "Revolut" : "")) === "Revolut") c = "fuera";
    // de empresa (Ajustes en la app): no cuenta; con el ajuste apagado, vuelve a su tipo de siempre
    if (c === "empresa" && !aj.empresa_on) c = m.auto === "empresa" ? (m.signo === "C" ? "ingreso" : "gasto") : m.auto;
    // los fijos los decides tú en la app («Siempre fijo» en un comercio, o cambiando el tipo); nada automático
    // comercios marcados «siempre fijo» en la app
    if (!cambios[m.id] && c === "gasto" && m.signo !== "C" && Object.keys(aj.fijo_comercio || {}).some((k) => normaliza(m.concepto).includes(k))) c = "fijo";
    if (mmM !== mes) {   // r7b · un mes anterior: solo sus fijos, para la media
      const x = fPrev[mmM] = fPrev[mmM] || {per: 0, con: 0}; if (c === "fijo") x[m.grupo === "conjunta" ? "con" : "per"] += m.eur; continue; }
    if (c === "fijo") {
      if (v2) { const dd = m.mes === mes ? Math.min(Math.max(+String(m.fecha || "").slice(8, 10) || 1, 1), dias) : 1; (m.grupo === "conjunta" ? fdCon : fdPer)[dd] += m.eur; }
      continue;
    }
    const s = SIGNO[c];
    // lo que te deben (gastos repartidos) y lo devuelto que ya pagaba una deuda no cuentan
    const ra = m.importe ? m.eur / Math.abs(m.importe) : 1;
    let e = m.eur;
    const rep = (aj.reparto || {})[m.id], cob = (aj.cobro || {})[m.id];
    if (c === "gasto" && rep) e -= Math.min(rep.deudas.reduce((x, d) => x + (+d.v || 0), 0), Math.abs(m.importe)) * ra;
    else if (cob && m.signo === "C") e -= Math.min(+cob.v || 0, Math.abs(m.importe)) * ra;
    if (m.grupo === "conjunta") con += s * e; else per += s * e;
    if (v2 && s) {   // movido a este mes desde otro: cuenta el día 1
      const dd = m.mes === mes ? Math.min(Math.max(+String(m.fecha || "").slice(8, 10) || 1, 1), dias) : 1;
      (m.grupo === "conjunta" ? dCon : dPer)[dd] += s * e;
      const k = catWidget(aj, m), f = m.grupo === "conjunta" ? 0.5 : 1; porCat[k] = (porCat[k] || 0) + s * e * f;
    }
  }
  const u = datos.config.umbrales || {ambar: 90, rojo: 100};
  const barra = (nombre, g, ppto, destacada) => {
    const ritmo = ppto ? Math.round(100 * (g / dia) / (ppto / dias)) : null;
    const color = g > ppto || ritmo > u.rojo ? "rojo" : ritmo > u.ambar ? "ambar" : "verde";
    return {nombre, destacada, gastado: g, presupuesto: ppto, fraccion: ppto ? g / ppto : 0, quedan: ppto - g,
      por_dia_restante: (ppto - g) / (dias - dia + 1), ritmo_pct: ritmo, color, ...(parcial && !(ppto > 0) ? {sin_presupuesto: true} : {})};
  };
  const barras = hayConj ? [barra("Personal", per, p.personal), barra("Conjunta (total)", con, p.conjunta), barra("Global", per + con / 2, p.global, true)] : [barra("Personal", per, p.personal)];
  let extra = {};
  if (v2) {
    // serie: gasto variable acumulado del día 1 a hoy (índice = día; el 0 vale 0). La conjunta, entera (el widget la parte a la mitad, como el gasto)
    const acum = (arr) => { let a = 0; return arr.slice(0, dia + 1).map((x, i) => i === 0 ? 0 : Math.round((a += x) * 100) / 100); };
    const sP = acum(dPer), sC = acum(dCon);
    for (const b of barras) b.serie = b.nombre === "Personal" ? sP : b.nombre === "Conjunta (total)" ? sC : sP.map((x, i) => Math.round((x + sC[i] / 2) * 100) / 100);
    // r7b · fijos: del mes (fijos), su serie por día (serie_fijos) y la media de los meses anteriores (fijos_media; null si aún no hay ninguno)
    const fP = acum(fdPer), fC = acum(fdCon);
    const fPerM = fdPer.reduce((a, x) => a + x, 0), fConM = fdCon.reduce((a, x) => a + x, 0), mPrev = Object.values(fPrev);
    const media = (k) => mPrev.length ? Math.round(mPrev.reduce((a, x) => a + (k === "per" ? x.per : k === "con" ? x.con : x.per + x.con / 2), 0) / mPrev.length * 100) / 100 : null;
    for (const b of barras) {
      const k = b.nombre === "Personal" ? "per" : b.nombre === "Conjunta (total)" ? "con" : "glob";
      b.fijos = Math.round((k === "per" ? fPerM : k === "con" ? fConM : fPerM + fConM / 2) * 100) / 100;
      b.serie_fijos = k === "per" ? fP : k === "con" ? fC : fP.map((x, i) => Math.round((x + fC[i] / 2) * 100) / 100);
      b.fijos_media = media(k);
    }
    const en = aj.idioma === "en";
    const cats = Object.entries(porCat).filter(([, x]) => x > 0.5).sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([k, x]) => { const cp = CATS29 && !CAT_WIDGET[k] ? (aj.cats28 || []).find((c) => c.k === k) : null;   // r29 · una categoría propia, con su nombre y su icono
        return {categoria: k, nombre: cp ? cp.k : (CAT_WIDGET[k] || CAT_WIDGET.Otros)[en ? 2 : 1], icono: cp ? cp.ico : (CAT_WIDGET[k] || CAT_WIDGET.Otros)[0], importe: Math.round(x * 100) / 100}; });
    const kf = PALETA_WIDGET[aj.fondo] ? aj.fondo : "azul", pal = PALETA_WIDGET[kf];
    extra = {v: 2, cats, acento: {claro: pal.ac[0], oscuro: pal.ac[1]}, fondo: {clave: kf, claro: pal.c, oscuro: pal.o}, widget: opcWidget(aj.widget)};
  }
  // r23 · A: mientras la bienvenida no ha acabado, el widget enseña «Cargando…» (no cifras); si al mes en curso le faltan movimientos de un
  // banco, se dice debajo
  const cargando = !!(aj.asistente && aj.configurado !== true), faltan = ((datos.config || {}).incompletos || []).filter((x) => x.tipo === "hueco" && x.meses.includes(mes)).map((x) => x.banco);
  return {mes, dia, dias_mes: dias, fraccion_mes: dia / dias, ...(sinPpto ? {sin_presupuesto: true} : {}), ...(cargando ? {cargando: true} : {}), ...(faltan.length ? {faltan: [...new Set(faltan)]} : {}),
    barras,
    actualizado: datos.actualizado, avisos: datos.avisos || [], errores: datos.errores || [],
    widget: aj.widget || {}, fondo: aj.fondo || "azul", simbolo: {EUR: "€", GBP: "£", USD: "$"}[aj.moneda || "EUR"] || "€", idioma: aj.idioma || "es",   // opciones del widget (Ajustes › Widget de la app)
    ...extra};   // r6: el widget nuevo (v: 2) — en las instalaciones de antes no hay nada de esto y presupuesto.json queda igual
}
// ---- r6 · widget nuevo: opciones, colores y categorías ----
// Opciones de Ajustes › Widget (AJ.widget). Lo antiguo sigue valiendo: fondo blanco → claro + neutro, oscuro → oscuro + neutro,
// app → claro + color de la app (misma regla que opcW() del prototipo r6).
function opcWidget(W0) {
  const W = Object.assign({personal: true, conjunta: true, global: false, dia: true, limite: true, quedan: true, cifra: "gastado", grafica: true, cats: true, mide: "variable", estilo: "barras"}, W0 || {});
  if (!W.tema) W.tema = W.fondo === "oscuro" ? "oscuro" : W.fondo ? "claro" : "auto";
  if (!W.color) W.color = W.fondo === "app" ? "app" : "neutro";
  W.peq = Object.assign({cuenta: "personal", cifra: "queda"}, W.peq || {});
  if (W.mide === "fijos") { W.cifra = "gastado"; W.peq.cifra = "gastado"; }   // los fijos no tienen presupuesto: solo «gastado» (como opcW7)
  delete W.fondo; delete W.catmov; delete W.catmes;   // (catmov: solo para las categorías, no hace falta en presupuesto.json)
  return W;
}
// colores de cada fondo de la app (la misma paleta que paletas() del prototipo r6): degradado claro y oscuro (g1, g2, g3) y acento claro / oscuro
const PALETA_WIDGET = {
  azul: {c: ["#C9D4FB", "#DDE4FC", "#EEF1FA"], o: ["#1C2547", "#131A33", "#0B0E1A"], ac: ["#007AFF", "#0A84FF"]},
  gris: {c: ["#DCDDE3", "#E7E8EC", "#EFEFF3"], o: ["#2B2C31", "#1D1E22", "#111113"], ac: ["#4B5B7A", "#A8B5CF"]},
  verde: {c: ["#CDEFD9", "#DFF4E6", "#EEF6F1"], o: ["#143522", "#0E2417", "#07130C"], ac: ["#0A7B73", "#3FCFC4"]},
  rosa: {c: ["#F8D3DE", "#FBE2E9", "#F7EEF1"], o: ["#3E1A2C", "#2A121E", "#150A0F"], ac: ["#A93C8A", "#F07ACB"]},
  arena: {c: ["#F3E3C7", "#F7ECD9", "#F6F1E8"], o: ["#3A2D1A", "#271F12", "#140F09"], ac: ["#7A5634", "#D6A877"]},
};
// las 13 categorías: icono y nombre corto (es / en), como en la app (ICONO, CORTO_CAT y su inglés)
const CAT_WIDGET = {"Vivienda": ["🏠", "Vivienda", "Housing"], "Educación": ["🎓", "Educación", "Education"], "Suministros y casa": ["🧾", "Facturas", "Bills"],
  "Supermercado": ["🛒", "Súper", "Groceries"], "Restaurantes, bares y cafés": ["🍽️", "Restaurantes", "Restaurants"], "Transporte": ["🚕", "Transporte", "Transport"],
  "Viajes": ["✈️", "Viajes", "Travel"], "Golf y deporte": ["⛳", "Deporte", "Sport"], ...(OCIO27 ? {"Ocio": ["🎟️", "Ocio", "Entertainment"]} : {}), "Compras y ropa": ["🛍️", "Compras", "Shopping"],
  "Suscripciones y apps": ["📱", "Suscripciones", "Subscriptions"], "Salud y cuidado personal": ["💊", "Salud", "Health"],
  "Pagos a personas (Bizum/transfer.)": ["💸", "Transferencias", "Sent to people"], "Impuestos": ["⚖️", "Impuestos", "Taxes"], "Otros": ["•••", "Otros", "Other"]};
const FUSION_WIDGET = {"Tabaco y vapeo": "Otros", "Comisiones": "Suministros y casa", "Seguros": "Suministros y casa", "Regalos": "Compras y ropa",
  "Eventos y celebraciones": OCIO27 ? "Ocio" : "Otros", "Donación": "Otros", "Efectivo": "Otros"};
// categoría de un movimiento para el widget: la que le pusiste en la app y, si no, la del banco (sin el resto de pistas de la app)
function catWidget(aj, m) {
  // la app puede dejar en AJ.widget.catmov la categoría que ella da a cada gasto del mes (con todo lo que ha aprendido): manda
  const cm = ((aj.widget || {}).catmov || {})[m.id];
  const c0 = cm || ((aj.categoria || {})[m.id]) || m.categoria || "Otros", c = FUSION_WIDGET[c0] || c0;
  return CAT_WIDGET[c] || (CATS29 && (aj.cats28 || []).some((x) => x.k === c)) ? c : "Otros";   // r29 · y las categorías propias, con la suya
}

// ================= modo demo y banco simulado =================
// Datos de ejemplo (bienvenida › «Probar con datos de ejemplo» y Ajustes) y el «puente» simulado de la bienvenida
// (Fase 2: país, bancos, autorización y cuentas inventados). Todo pasa por actualizar() y construir(), igual que un banco
// de verdad, pero con un Enable Banking de mentira que contesta en memoria: sin red, sin clave y sin llavero.
// Personas, comercios e importes son inventados.

// ¿Qué abre Gastos? «bienvenida», «demo» o «app».
//   demo: hay Gastos/demo/activo.json · bienvenida: no hay movimientos.json, o la bienvenida se dejó a medias
//   (ajustes.asistente sin ajustes.configurado). Con movimientos.json y sin «asistente» (instalaciones de antes de la
//   bienvenida) se abre la app aunque falte «configurado»: así nadie configurado la ve nunca.
// r28 · punto 6: con la bienvenida terminada (configurado) se entra en la app aunque aún no haya bancos ni movimientos; y «Añadir banco» sin
// clave abre solo los pasos de la clave de la bienvenida (asistente.soloClave). false = como antes
const SIN_BANCOS28 = true;
// r28 · punto 7: guardar «importe_antes» cuando el banco cambia el importe de un movimiento. false = como antes
const IMPORTE28 = true;
// r29 · 72B: al acabar la bienvenida sin bancos (o al cancelar la clave sin ninguno), se entra con datos de ejemplo y la tarjeta «Conectar»
const DEMO72 = true;
// r29 · un «Añadir banco» dejado a medias (AJ.asistente.soloClave) no se retoma al abrir la app pasados 30 min (ni si no dice cuándo empezó)
const ALTA29 = true;
// r29 · el widget grande enseña las categorías propias con su nombre y su icono (antes, como «Otros»)
const CATS29 = true;
// ================= r30 · actualizar los bancos más deprisa y con mejor diagnóstico =================
// PARALELO30: cuántas cuentas de un mismo banco se piden a la vez (antes, una detrás de otra). 1 = como antes
const PARALELO30 = 3;
// INCREMENTAL30: después de la primera descarga completa del día, cada cuenta se pide solo desde su último día ya descargado (o el de la
// última vez) menos este margen de días, y desde su pendiente más antiguo si lo hay. 0 = como antes (todo el mes, cada vez)
const INCREMENTAL30 = 3;
// SESION30: una cuenta que da 401/403 (el banco ya no acepta el permiso) se marca «necesita reconectar» y no se vuelve a pedir ese día
// (salvo que se reconecte). misBancos() lo dice por banco y por cuenta; la app lo enseña como en la imagen 82b
const SESION30 = true;
// SALDO30: «¿cuadra el saldo?» bien hecho: con un saldo disponible (ITAV, CLAV, XPCD…) cuentan también los pendientes; lo de otra divisa
// cuenta con su equivalente; con un saldo de cierre (CLBD) no cuenta lo posterior a su fecha. El diagnóstico dice con qué se ha calculado
const SALDO30 = true;
// DIAG30: diagnóstico compacto (ventanas iguales seguidas en una línea «×N»), movimientos por mes contados en lo guardado, el tiempo de cada
// cuenta y el resultado de los últimos intentos de conectar o renovar (código HTTP y código de error de Enable Banking, sin datos tuyos)
const DIAG30 = true;
// COLOR30: el color de Hogar viaja con «color_fijo» (lo ha elegido a mano) y «color_ts» (cuándo): el primero que lo fija se lo queda
const COLOR30 = true;
// ================= r31 · bancos que no dan tanto historial, sesiones que se sustituyen, «sin cuentas» =================
// HIST31: la primera descarga larga (historial) pide primero lo reciente y va hacia atrás. Si una ventana antigua da 400/401/403/422
// cuando las recientes han llegado bien, el banco no da más historial: se para ahí (no es un hueco, no se marca «reconectar», la cuenta
// sigue bien). Un 401/403 en la ventana más reciente sí es un problema del permiso (como antes). Lo que llega se ordena como antes (de la
// ventana más vieja a la más nueva), así los ids y el orden son los mismos. Un hueco antiguo que el banco ya no da (40x) deja de ser hueco.
// También se apunta cuántos días da cada banco (limites_bancos.json) para no pedir más la próxima vez que se conecte una cuenta suya.
const HIST31 = true;
// SESION31: (1) valid_until nunca más de lo que admite el banco (maximum_consent_validity, con la lista al día) y, si el banco lo rechaza,
// otra vez con 90 días; (2) una cuenta es la misma si coincide su identification_hash O su IBAN y moneda (hay bancos que cambian el hash
// en cada conexión: así no se duplica); (3) un 401/403 de una cuenta cuya sesión ya se ha sustituido por otra más nueva (otra conexión del
// mismo banco) no cuenta: ni error ni «reconectar»; (4) al conectar, lo que quedaba vacío de las conexiones anteriores se borra del
// diagnóstico; (5) una sesión sin cuentas da el motivo «sin_cuentas» (la app pide enlazar el banco en Enable Banking)
const SESION31 = true;
// r32 · CANAL32: la dirección de vuelta del banco: la de config.json si la fija; si no, la del canal de la web (canal.json, que el lanzador deja
// en globalThis.__overa_canal); si no, la de siempre. Así se puede cambiar sin tocar config.json a mano
const CANAL32 = true;
let CANAL_FIJO32 = null;   // r32c · los ajustes del canal que pasa quien importa este módulo (fijarInstancia)
const canal32 = () => { if (!CANAL32) return {}; if (CANAL_FIJO32) return CANAL_FIJO32; try { const c = globalThis.__overa_canal; return c && typeof c === "object" ? c : {}; } catch (e) { return {}; } };
const vuelta32 = (cfg) => cfg.redirect_url || (typeof canal32().redirect_url === "string" && /^https:\/\/[^\s"<>]+$/.test(canal32().redirect_url) ? canal32().redirect_url : null) || URL_PUENTE;
const colorFijo30 = (p) => COLOR30 && typeof p.color_fijo === "boolean" ? {color_fijo: p.color_fijo, color_ts: +p.color_ts || 0} : {};
// r29 · al abrir (no en la vuelta del banco): un alta de la clave a medias de hace más de 30 min se olvida; la app abre normal
function limpiaAlta29(fs, ahora) {
  if (!ALTA29) return false;
  const aj = fs.leer(RUTA.aj, null), a = aj && aj.asistente; if (!a || !a.soloClave) return false;
  if (a.desde29 && (ahora || Date.now()) - a.desde29 < 30 * 60e3) return false;
  delete aj.asistente; fs.escribir(RUTA.aj, aj); return true;
}
function modoInicio(o) {
  const aj = (o && o.aj) || {};
  if (o && o.demo) return "demo";
  if (SIN_BANCOS28 && aj.asistente && aj.asistente.soloClave) return "bienvenida";
  if (!(o && o.hayMovs)) return SIN_BANCOS28 && aj.configurado === true ? "app" : "bienvenida";
  if (aj.configurado === true) return "app";
  if (aj.asistente) return "bienvenida";
  return "app";
}

// números al azar pero siempre los mismos para la misma semilla (el ejemplo no cambia cada vez que se abre)
function azar(semilla) {
  let a = 0x9E3779B9; for (const ch of String(semilla)) a = Math.imul(a ^ ch.charCodeAt(0), 2654435761) >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const uidDe = (s) => { const h = hex(sha256(utf8(String(s)))); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20, 32)].join("-"); };

// Mundos de ejemplo: España en euros y Reino Unido en libras. [nombre, mínimo, máximo] o [nombre, importe, día]
const MUNDO_DEMO = {
  EUR: {pais: "ES", yo: "NURIA PRIETO GIL", pareja: "ALEX MORENO DIAZ", banco: "BBVA", otro: "Revolut",
    nomina: ["ACME SERVICIOS SL", ["NOMINA"], 2150], alquiler: ["Alquileres Sol SL", "Alquiler piso", 950, 1250],
    traspaso: (b) => "Traspaso a " + b, aporta: (n) => "Transferencia de " + n, aportacion: 950,
    super: [["Mercadona", 22, 74], ["Lidl", 15, 48], ["Dia", 6, 24], ["ALDI", 12, 40]],
    rest: [["Taberna La Esquina", 14, 38], ["Pizzería Nápoles", 18, 42], ["Café Central", 3.2, 9], ["Sushi Kiro", 24, 56], ["Burger Lab", 11, 22], ["Bar Pepe", 4, 12]],
    metro: ["Metro de Madrid", 12.2], taxi: ["Cabify", 7, 19], gasolina: ["Repsol", 45, 68], bici: ["Bolt", 3, 9],
    subs: [["Netflix", 13.99, 5], ["Spotify", 11.99, 12], ["Apple iCloud", 2.99, 20]],
    gym: ["Gimnasio Vivo", 39.9, 3], movil: ["Movistar", 25, 8], fibra: ["Movistar Fibra", 45, 8], luz: ["Iberdrola", 62, 95],
    pelu: ["Peluquería Rizos", 18, 28], dentista: ["Clínica Dental Sonrisa", 55],
    amazon: ["Amazon", 12, 45], ropa: ["UNIQLO", 49.9], ropaDev: ["Devolución compra"], tienda: ["El Corte Inglés", 25, 70],
    personas: ["PABLO RUIZ", "CLARA DIAZ", "MARIO SANZ"], aPersona: ["regalo Teresa", "cumple Laura", "cena de grupo"], dePersona: ["cena", "lotería", "comida"],
    bizumOut: (n) => ["Bizum"], bizumIn: (n) => ["Bizum"],
    viaje: [["Iberia", 186.4], ["Booking.com", 248]], casa: ["IKEA", 89.5],
    reglas: [["Restaurantes, bares y cafés", "Taberna|Pizzer|Café Central|Sushi|Burger|Bar Pepe"], ["Vivienda", "Alquileres Sol"],
      ["Suscripciones y apps", "Netflix|Spotify|iCloud"], ["Suministros y casa", "Iberdrola|Movistar"], ["Golf y deporte", "Gimnasio"],
      ["Salud y cuidado personal", "Clínica Dental"], ["Transporte", "Metro de Madrid|Cabify"]],
    fijos: ["alquileres sol", "netflix", "spotify", "apple icloud", "gimnasio vivo", "movistar", "movistar fibra", "iberdrola"]},
  GBP: {pais: "GB", yo: "SAM TAYLOR", pareja: "ALEX MORGAN", banco: "Monzo", otro: "Revolut",
    nomina: ["ACME LTD", ["SALARY"], 2650], alquiler: ["Harbour Lettings", "Rent flat 2", 1150, 1650],
    traspaso: (b) => "Transfer to " + b, aporta: (n) => "Transfer from " + n, aportacion: 1375,
    super: [["Tesco", 18, 62], ["Sainsbury's", 14, 55], ["Waitrose", 20, 70], ["ALDI", 10, 36]],
    rest: [["Pret A Manger", 4.5, 11], ["Dishoom", 28, 58], ["Nando's", 14, 30], ["Wagamama", 16, 34], ["Franco Manca", 15, 32], ["Gail's Bakery", 3.5, 9]],
    metro: ["Transport for London", 9.6], taxi: ["Uber", 9, 22], gasolina: ["Shell", 48, 66], bici: ["Lime", 2.5, 7],
    subs: [["Netflix", 10.99, 5], ["Spotify", 11.99, 12], ["Apple iCloud", 2.99, 20]],
    gym: ["PureGym", 29.99, 3], movil: ["Vodafone", 18, 8], fibra: ["BT Broadband", 38, 8], luz: ["Octopus Energy", 58, 92],
    pelu: ["Barber Shop Soho", 18, 26], dentista: ["Smile Dental Care", 60],
    amazon: ["Amazon", 10, 40], ropa: ["UNIQLO", 45], ropaDev: [], tienda: ["John Lewis", 22, 65],
    personas: ["TOM BAKER", "EMMA WILSON", "JAMES REID"], aPersona: ["Birthday present", "Team dinner", "Football"], dePersona: ["Dinner", "Drinks", "Lunch"],
    bizumOut: (n) => ["Transfer to " + n], bizumIn: (n) => ["Payment from " + n],
    viaje: [["British Airways", 164.2], ["Booking.com", 236]], casa: ["IKEA", 82.5],
    reglas: [["Restaurantes, bares y cafés", "Pret A Manger|Dishoom|Nando|Wagamama|Franco Manca|Gail"], ["Vivienda", "Harbour Lettings"],
      ["Suscripciones y apps", "Netflix|Spotify|iCloud"], ["Suministros y casa", "Octopus Energy|Vodafone|BT Broadband"], ["Golf y deporte", "PureGym"],
      ["Salud y cuidado personal", "Dental"], ["Transporte", "Lime"], ["Compras y ropa", "John Lewis"], ["Pagos a personas (Bizum/transfer.)", "Payment from"]],
    fijos: ["harbour lettings", "netflix", "spotify", "apple icloud", "puregym", "vodafone", "bt broadband", "octopus energy"]},
};
const mundoDe = (mon) => MUNDO_DEMO[mon === "GBP" ? "GBP" : "EUR"];

// Movimientos (formato de Enable Banking) de una cuenta entre «desde» y «hasta». rol: principal | conjunta | secundaria.
// otro: banco al que la principal hace el traspaso del mes (la conjunta o la otra cuenta), o null.
function movimientosDemo(o) {
  const {rol, moneda, desde, hasta, otro, otros, conPareja, yo, pareja, semilla} = o, W = mundoDe(moneda), r = azar(semilla + rol);
  const entre = (a, b) => Math.round((a + r() * (b - a)) * 100) / 100, elige = (l) => l[Math.floor(r() * l.length)];
  const out = []; let n = 0;
  const tx = (fecha, imp, cargo, nombre, rem) => out.push({transaction_id: rol.slice(0, 3) + fecha.replace(/-/g, "") + String(n++).padStart(3, "0"),
    booking_date: fecha, value_date: fecha, status: "BOOK", credit_debit_indicator: cargo ? "DBIT" : "CRDT",
    transaction_amount: {amount: imp.toFixed(2), currency: moneda}, [cargo ? "creditor" : "debtor"]: {name: nombre}, remittance_information: rem || []});
  const g = (fecha, [nom, a, b]) => tx(fecha, b == null ? a : entre(a, b), true, nom);
  const d0 = new Date(desde + "T12:00:00"), d1 = new Date(hasta + "T12:00:00");
  for (let d = new Date(d0); d <= d1; d.setDate(d.getDate() + 1)) {
    const f = iso(d), dia = d.getDate(), dow = d.getDay(), mesesAtras = (d1.getFullYear() - d.getFullYear()) * 12 + d1.getMonth() - d.getMonth();
    if (rol === "principal") {
      if (dia === 1) tx(f, W.nomina[2], false, W.nomina[0], W.nomina[1]);
      // r18 · ingresos de otras categorías (inventados): intereses cada mes, una venta y una devolución de Hacienda
      if (dia === 28) tx(f, Math.round(entre(2, 6) * 100) / 100, false, W.pais === "GB" ? "Interest earned" : "Intereses cuenta remunerada", [W.pais === "GB" ? "Savings interest" : "Intereses"]);
      if (dia === 16 && mesesAtras === 1) tx(f, 45, false, W.pais === "GB" ? "Vinted" : "Wallapop", [W.pais === "GB" ? "Vinted payout" : "Wallapop venta"]);
      if (dia === 20 && mesesAtras === 2) tx(f, W.pais === "GB" ? 280 : 312.4, false, W.pais === "GB" ? "HMRC" : "AEAT", [W.pais === "GB" ? "HMRC tax refund" : "AEAT Devolución IRPF"]);
      if (dia === 1 && !conPareja) tx(f, W.alquiler[2], true, W.alquiler[0], [W.alquiler[1]]);
      // con conjunta, cada uno aporta lo que cuesta la mitad de la cuenta (alquiler, recibos y la compra): así no se vacía
      if (dia === 2 && otros) { for (const [b, imp] of otros) tx(f, imp, true, yo, [W.traspaso(b)]); }   // r26 · F7: banco simulado, cada entrada con su salida
      else if (dia === 2 && otro) tx(f, conPareja ? W.aportacion : 300, true, yo, [W.traspaso(otro)]);
      if (dia === W.gym[2]) g(f, [W.gym[0], W.gym[1]]);
      if (dia === W.movil[2]) g(f, [W.movil[0], W.movil[1]]);
      for (const s of W.subs) if (dia === s[2] && !(conPareja && s[0] === "Netflix") && !(otro && !conPareja && s[0] === "Spotify")) g(f, [s[0], s[1]]);
      if ((dow === 2 || dow === 5) && r() < (conPareja ? 0.55 : 0.85)) g(f, elige(W.super));
      if (r() < 0.24) g(f, elige(W.rest));
      if (dow === 1 && r() < 0.9) g(f, [W.metro[0], W.metro[1]]);
      if (r() < 0.06) g(f, W.taxi);
      if (dia === 15) g(f, W.gasolina);
      if (dia === 20 && mesesAtras % 2 === 1) g(f, W.pelu);
      if (dia === 11 && mesesAtras === 2) g(f, [W.dentista[0], W.dentista[1]]);
      if (r() < 0.05) g(f, W.amazon);
      if (dia === 14 && mesesAtras === 2) g(f, [W.ropa[0], W.ropa[1]]);
      if (dia === 19 && mesesAtras === 2) tx(f, W.ropa[1], false, W.ropa[0], W.ropaDev.length ? W.ropaDev : ["Refund from " + W.ropa[0]]);
      if (dia === 25 && mesesAtras === 1) g(f, W.tienda);
      if ((dia === 9 || dia === 23) && r() < 0.9) { const p = elige(W.personas); tx(f, Math.round(entre(10, 35)), true, p, [...W.bizumOut(p), elige(W.aPersona)]); }
      if ((dia === 12 || dia === 27) && r() < 0.8) { const p = elige(W.personas); tx(f, Math.round(entre(8, 30)), false, p, [...W.bizumIn(p), elige(W.dePersona)]); }
      if (mesesAtras === 1 && dia === 4) g(f, [W.viaje[0][0], W.viaje[0][1]]);
      if (mesesAtras === 1 && dia === 6 && !conPareja) g(f, [W.viaje[1][0], W.viaje[1][1]]);
    } else if (rol === "conjunta") {
      if (dia === 2) { tx(f, W.aportacion, false, yo, [W.aporta(yo)]); if (pareja) tx(f, W.aportacion, false, pareja, [W.aporta(pareja)]); }
      if (dia === 1) tx(f, W.alquiler[3], true, W.alquiler[0], [W.alquiler[1]]);
      if (dia === W.fibra[2]) g(f, [W.fibra[0], W.fibra[1]]);
      if (dia === 16) g(f, W.luz);
      if (dia === 5) g(f, [W.subs[0][0], W.subs[0][1]]);
      if (dow === 6 && r() < 0.9) { const s = elige(W.super); g(f, [s[0], s[1] * 2.4, s[2] * 1.8]); }
      if ((dow === 5 || dow === 6) && r() < 0.4) { const s = elige(W.rest); g(f, [s[0], Math.max(s[1] * 2, 18), s[2] * 1.7]); }
      if (mesesAtras === 3 && dia === 18) g(f, [W.casa[0], W.casa[1]]);
      if (mesesAtras === 1 && dia === 6) g(f, [W.viaje[1][0], W.viaje[1][1]]);
    } else {   // secundaria: una cuenta personal más, para el día a día con tarjeta
      if (dia === 2) tx(f, 300, false, yo, [W.aporta(yo)]);
      if (dia === W.subs[1][2]) g(f, [W.subs[1][0], W.subs[1][1]]);
      if (r() < 0.12) g(f, elige(W.rest));
      if (r() < 0.07) g(f, W.bici);
      if (r() < 0.04) g(f, W.amazon);
    }
  }
  return out.reverse();   // del más nuevo al más viejo, como Revolut
}
// Enable Banking de mentira: contesta a lo que pide actualizar() con lo que hay en estado.json.
// op: {hoy (Date), desde (AAAA-MM-DD), yo, pareja, fallos: {banco: "no_vinculado"|"limite"}}
function httpSimulado(leer, op) {
  const hoy = iso(op.hoy || new Date()), cache = {};
  const cuentas = () => Object.entries((leer("estado.json", {}) || {}).cuentas || {});
  const rolDe = (uid) => { const cs = cuentas(), c = (cs.find(([u]) => u === uid) || [])[1] || {};
    if (c.conjunta) return "conjunta"; const per = cs.filter(([, x]) => !x.conjunta); return per.length && per[0][0] === uid ? "principal" : "secundaria"; };
  const otroDe = () => { const cs = cuentas(), per = cs.filter(([, x]) => !x.conjunta); const dest = cs.find(([, x]) => x.conjunta) || per[1];
    return dest && per.length && dest[1].banco !== per[0][1].banco ? dest[1].banco : null; };
  return async (metodo, url) => {
    if (/ipify/.test(url)) return {status: 200, texto: "198.51.100.7"};
    if (/frankfurter.*latest\?from=(\w+)/.test(url)) { const m = /from=(\w+)/.exec(url)[1]; return {status: 200, texto: JSON.stringify({rates: {EUR: {GBP: 1.17, USD: 0.92}[m] || 1}})}; }
    if (/frankfurter/.test(url)) return {status: 200, texto: JSON.stringify({rates: {}})};
    const a = /\/accounts\/([^/?]+)\/(transactions|balances)/.exec(url);
    if (!a) return {status: 404, texto: "{}"};
    const uid = a[1], c = (cuentas().find(([u]) => u === uid) || [])[1];
    if (!c) return {status: 404, texto: "{}"};
    const fallo = (op.fallos || {})[c.banco];
    if (fallo === "limite") return {status: 429, texto: "{\"message\":\"ASPSP_RATE_LIMIT_EXCEEDED\"}"};
    if (fallo) return {status: 403, texto: "{\"message\":\"account not linked (restricted)\"}"};
    const rol = rolDe(uid);
    // r26 · F7: lo que entra el día 2 en la conjunta (tu aportación) y en cada cuenta secundaria (300) sale de la principal, sea del banco
    // que sea: antes, con las dos en el mismo banco (o con conjunta y otra cuenta a la vez) ese dinero aparecía de la nada y el saldo
    // subía cada mes más que el ahorro
    const salen = () => { const cs = cuentas(), per = cs.filter(([, x]) => !x.conjunta);
      return [...cs.filter(([, x]) => x.conjunta).map(([, x]) => [x.banco, mundoDe(x.moneda).aportacion]), ...per.slice(1).map(([, x]) => [x.banco, 300])]; };
    if (!cache[uid]) cache[uid] = movimientosDemo({rol, moneda: c.moneda, desde: op.desde, hasta: hoy, otro: rol === "principal" ? otroDe() : null, otros: rol === "principal" ? salen() : null,
      conPareja: cuentas().some(([, x]) => x.conjunta), yo: op.yo, pareja: op.pareja, semilla: (op.semilla || "") + uid});
    if (a[2] === "balances") {
      // r9 B-6: el saldo de ejemplo cuadra con los movimientos de cada demo: hacia atrás nunca baja de 300 (antes, el mismo en todas)
      const sig = (t) => (t.credit_debit_indicator === "CRDT" ? 1 : -1) * Math.abs(parseFloat(t.transaction_amount.amount));
      const ts = cache[uid].slice().sort((x, y) => (y.booking_date || "").localeCompare(x.booking_date || "")); let despues = 0, peor = 0;
      for (const t of ts) { despues += sig(t); peor = Math.max(peor, despues); }
      const base = Math.round(Math.max({principal: 3240.55, conjunta: 1120.3, secundaria: 410.75}[rol], peor + 300) * 100) / 100;
      return {status: 200, texto: JSON.stringify({balances: [{balance_type: "CLBD", balance_amount: {amount: base.toFixed(2), currency: c.moneda}, reference_date: hoy}]})};
    }
    const q = {}; for (const p of (url.split("?")[1] || "").split("&")) { const i = p.indexOf("="); if (i > 0) q[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1)); }
    return {status: 200, texto: JSON.stringify({transactions: cache[uid].filter((t) => t.booking_date >= (q.date_from || "0") && (!q.date_to || t.booking_date <= q.date_to))})};
  };
}
// Un «disco» en memoria para actualizar(): ficheros = {"config.json": …, "estado.json": …}
function entornoMemoria(ficheros, op) {
  const copia = (x) => x == null ? x : JSON.parse(JSON.stringify(x));
  const leer = (n, d) => n in ficheros ? copia(ficheros[n]) : d;
  return {leer, escribir(n, d) { ficheros[n] = copia(d); }, http: httpSimulado(leer, op), token: "simulado", presente: true, ahora: op.hoy || new Date()};
}
// primer día del mes que queda «n» meses atrás
const mesAtras = (hoy, n) => { const d = new Date(hoy.getFullYear(), hoy.getMonth() - n, 1, 12); return iso(d); };

// r17 · revisor de saldos: en el ejemplo, una semana de fotos «de verdad» (inventadas) sacadas de lo reconstruido: la 2.ª cuenta como
// CaixaBank (CLBD: la foto del día es el cierre del anterior) y, en la 1.ª, un descuadre de ejemplo (un cargo de 23,40 que el banco no mandó)
function fotosDemo(H, movs, hoy) {
  const cids = Object.keys(H), dia = (n) => masDias(hoy, -n);
  cids.forEach((cid, i) => { const h = H[cid], base = JSON.parse(JSON.stringify(h)), val = (d) => (base[d] || {}).importe, div = (Object.values(h)[0] || {}).divisa;
    for (const n of [8, 6, 5, 3, 2, 1, 0]) { const d = dia(n), clbd = i === 1, ref = clbd ? dia(n + 1) : d; if (val(ref) == null) continue;
      h[d] = {importe: Math.round((val(ref) + (i === 0 && n === 8 ? 23.4 : 0)) * 100) / 100, divisa: div, tipo: clbd ? "CLBD" : "ITBD", hora: n ? "08:1" + n : "09:30", ref}; } });
  return reconstruirSaldos(H, movs, hoy);
}
// Genera el ejemplo entero: lo que serían Gastos/movimientos.json y Gastos/ajustes.json de una persona inventada con 4 meses
// de movimientos (3 completos y el actual). op: {conjunta, moneda: "EUR"|"GBP", idioma: "es"|"en", hoy: Date}
async function generarDemo(op) {
  const hoy = op.hoy || new Date(), W = mundoDe(op.moneda), mon = op.moneda === "GBP" ? "GBP" : "EUR", conj = !!op.conjunta;
  const iban = (n) => (W.pais === "GB" ? "GB29NWBK601613319" : "ES910182000000000") + n;
  const cuentas = {
    [uidDe("demo-principal-" + mon)]: {banco: W.banco, moneda: mon, conjunta: false, iban: iban("4821"), identification_hash: "demo-1", valida_hasta: iso(new Date(hoy.getTime() + 150 * 864e5)) + "T00:00:00Z"},
    [uidDe("demo-otra-" + mon + conj)]: {banco: W.otro, moneda: mon, conjunta: conj, iban: iban(conj ? "7730" : "5512"), identification_hash: "demo-2", valida_hasta: iso(new Date(hoy.getTime() + 150 * 864e5)) + "T00:00:00Z"},
  };
  const cfg = {app_id: "demo", nombres_propios: [W.yo], reglas_categoria: W.reglas, inicio_bancos: mesAtras(hoy, 3), reglas_genericas: true,
    ...(conj ? {pareja: {nombre: "Alex", nombre_largo: "Alex", en_banco: [W.pareja]}} : {})};
  const ficheros = {"config.json": cfg, "estado.json": {cuentas}};
  const r = await actualizar(entornoMemoria(ficheros, {hoy, desde: mesAtras(hoy, 3), yo: W.yo, pareja: conj ? W.pareja : null, semilla: "demo"}));
  const datos = r.datos;
  if (datos.saldos_hist) datos.saldos_hist = fotosDemo(datos.saldos_hist, datos.movimientos, iso(hoy));
  const aj = {idioma: op.idioma === "en" ? "en" : "es", moneda: mon, fondo: "azul", fijos_manual: 1, mig_cat1: true, configurado: true,
    fijo_comercio: Object.fromEntries(W.fijos.map((k) => [k, 1])), presupuestos: {}, ...(conj ? {perfil: {pareja: {nombre: "Alex", nombre_largo: "Alex"}}} : {})};
  // presupuesto: la media de los 3 meses completos, redondeada (como lo haría alguien al empezar)
  const fin = (n) => new Date(hoy.getFullYear(), hoy.getMonth() - n + 1, 0, 12);
  const ms = [3, 2, 1].map((n) => calcular(datos, aj, fin(n)).barras);
  const med = (nom) => { const v = ms.map((b) => (b.find((x) => x.nombre === nom) || {}).gastado || 0); return Math.round(v.reduce((a, b) => a + b, 0) / v.length * 1.05 / 50) * 50; };
  aj.presupuestos[mesAtras(hoy, 3).slice(0, 7)] = {personal: med("Personal"), conjunta: conj ? med("Conjunta (total)") : 0};
  datos.config.presupuestos_por_defecto = {personal: aj.presupuestos[mesAtras(hoy, 3).slice(0, 7)].personal, conjunta: aj.presupuestos[mesAtras(hoy, 3).slice(0, 7)].conjunta};
  datos.config.presupuestos_por_defecto.global = datos.config.presupuestos_por_defecto.personal + datos.config.presupuestos_por_defecto.conjunta / 2;
  // r20 · la pareja inventada del ejemplo comparte sus totales del mes (modo Hogar en Evolución y Proyección). Mismo formato que el
  // fichero real hogar_pareja.json: {nombre, meses: {"aaaa-mm": {gastos, variables, fijos, ingresos, saldo}}}. El mes en curso, a medias
  if (!conj) return {datos, ajustes: aj};
  // r26 · F7: su saldo sale de sus propias cifras (saldo del mes anterior + ingresos − gastos − lo que aporta a la conjunta el día 2, que es
  // lo que entra de su parte en tus movimientos): así, en el ejemplo, el saldo del hogar cambia cada mes lo mismo que el ahorro del hogar.
  // (En libras, sus ingresos van con la nómina de ese ejemplo, para que también le quede algo después de aportar.)
  const k = mon === "GBP" ? 0.86 : 1, ki = W.nomina[2] / 2150, dHoy = hoy.getDate(), dMes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate();
  const P = [[640, 470, 2380, 9120], [710, 470, 2380], [585, 485, 2420], [620, 485, 2420]], meses = {};
  let saldo = 0;
  P.forEach(([v, f, i, sal], j) => { const n = 3 - j, mm = mesAtras(hoy, n).slice(0, 7), fr = n ? 1 : dHoy / dMes, r = (x) => Math.round(x * k);
    const vv = r(v * fr), ff = r(f * (n ? 1 : Math.min(1, fr * 1.6))), ing = n ? Math.round(i * ki) : Math.round(i * ki * (fr > 0.9 ? 1 : 0));
    saldo = j ? saldo + ing - vv - ff - (n || dHoy >= 2 ? W.aportacion : 0) : r(sal);
    meses[mm] = {gastos: vv + ff, variables: vv, fijos: ff, ingresos: ing, saldo}; });
  return {datos, ajustes: aj, hogar: {nombre: "Alex", meses}};
}

// ---- Puente simulado de la bienvenida (Fase 2) ----
// Mismas respuestas que dará Gastos.js en la Fase 3 con la API de verdad, pero inventadas. sim: {clave: "ok"|"mal"|"sinid"|"rechazada",
// fallos: {banco: "no_vinculado"|"cancelado"|"caducado"|"sin_red"|"otro"}}
const BANCOS_SIM = {
  ES: ["BBVA", "Bankinter", "CaixaBank", "ING", "N26", "Openbank", "Revolut", "Sabadell", "Santander", "Unicaja", "Abanca", "Kutxabank", "Ibercaja"],
  GB: ["Barclays", "HSBC", "Lloyds", "Monzo", "Nationwide", "Revolut", "Santander", "Starling", "N26", "NatWest", "Halifax", "First Direct"],
  PT: ["Millennium bcp", "Caixa Geral de Depósitos", "Novo Banco", "Santander", "Revolut", "N26"],
  FR: ["BNP Paribas", "Crédit Agricole", "Société Générale", "Boursorama", "Revolut", "N26"],
  DE: ["Deutsche Bank", "Commerzbank", "Sparkasse", "ING", "Revolut", "N26"],
  IT: ["Intesa Sanpaolo", "UniCredit", "Fineco", "Revolut", "N26"],
  IE: ["AIB", "Bank of Ireland", "PTSB", "Revolut", "N26"],
  NL: ["ING", "ABN AMRO", "Rabobank", "bunq", "Revolut"],
};
const simBancos = (pais) => (BANCOS_SIM[pais] || []).map((nombre) => ({nombre, pais, beta: nombre === "Unicaja" || nombre === "First Direct", logo: "https://enablebanking.com/brands/" + pais + "/" + encodeURIComponent(nombre) + "/"}))   // (simulado: con la forma de la dirección real)
  .sort((a, b) => a.nombre.localeCompare(b.nombre, "es", {sensitivity: "base"}));   // r9 B-9: en orden, como la lista de verdad
// la clave: sin selector de archivos de verdad, se «elige» un .pem inventado
function simClave(sim) {
  const s = (sim || {}).clave || "ok";
  if (s === "mal") return {ok: false, motivo: "pem", archivo: "notas.txt"};
  if (s === "sinred") return {ok: false, motivo: "sin_red", archivo: "3f9a62c1-7b0e-4d2a-9c41-5e8f0a6b2d17.pem"};
  if (s === "rechazada") return {ok: false, motivo: "clave", archivo: "3f9a62c1-7b0e-4d2a-9c41-5e8f0a6b2d17.pem", appId: "3f9a62c1-7b0e-4d2a-9c41-5e8f0a6b2d17"};
  if (s === "sinid") return {ok: true, archivo: "clave_privada.pem", appId: null};
  if (s === "inactiva") return {ok: false, motivo: "inactiva", archivo: "3f9a62c1-7b0e-4d2a-9c41-5e8f0a6b2d17.pem", appId: "3f9a62c1-7b0e-4d2a-9c41-5e8f0a6b2d17"};
  return {ok: true, archivo: "3f9a62c1-7b0e-4d2a-9c41-5e8f0a6b2d17.pem", appId: "3f9a62c1-7b0e-4d2a-9c41-5e8f0a6b2d17"};
}
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// cuentas que «devuelve» un banco al autorizar: una personal y, si compartes cuenta y aún no hay conjunta, una compartida
// (la de Revolut se llama como en su app). op: {moneda, idioma, pareja (nombre que puso), yaHayConjunta, yo}
function simCuentas(banco, pais, op) {
  const mon = op.moneda === "GBP" ? "GBP" : "EUR", en = op.idioma === "en", rev = banco === "Revolut";
  const yo = op.yo || (en ? "JAMIE SMITH" : "SARA VIDAL ORTEGA");
  const otro = op.pareja ? op.pareja.toUpperCase() + (en ? " BROWN" : " LOPEZ") : null;
  const base = String(banco).replace(/[^A-Za-z]/g, "").slice(0, 4).toUpperCase() || "BANK";
  const l = [{uid: uidDe("sim-" + banco + "-p"), banco, moneda: mon, conjunta: false, titulares: [yo], identification_hash: "sim-" + banco + "-p",
    nombre: rev ? (en ? "Personal · " : "Personal · ") + mon : en ? "Current account" : "Cuenta nómina", iban: (pais === "GB" ? "GB29" : pais + "91") + base + "0000004821"}];
  if (op.pareja && !op.yaHayConjunta) l.push({uid: uidDe("sim-" + banco + "-c"), banco, moneda: mon, conjunta: false, sugerida: true, titulares: [yo, otro], identification_hash: "sim-" + banco + "-c",
    nombre: rev ? (en ? "Joint · " : "Conjunta · ") + mon : en ? "Joint account" : "Cuenta compartida", iban: (pais === "GB" ? "GB29" : pais + "91") + base + "0000007730"});
  return l;
}
// cómo responde el banco simulado al conectar: null si va bien; si no, el motivo (sin nada técnico)
const simFallo = (banco, sim) => ((sim || {}).fallos || {})[banco] || null;


// ---- Enable Banking de verdad (Fase 3) ----
// Lo que hacen «clave», «appid», «bancos», «conectar», la vuelta del banco, «Pegar enlace» y Ajustes › Bancos con la API real.
// ctx.real lo da Gastos.js (en las pruebas, un arnés con respuestas simuladas):
//   http(metodo, url, cabeceras, cuerpo) -> {status, texto}   (sin red: lanza o status 0)
//   llavero: {leer(), guardar(pem), leerNueva(), guardarNueva(pem), borrarNueva()}   la clave (la «nueva», mientras se prueba)
//   elegirArchivo() -> {nombre, texto} | null   (DocumentPicker; null si se cancela)
//   pegar() -> texto del portapapeles · uuid() -> texto aleatorio · idioma: "es"|"en"
//   avisar(id, datos) (opcional): avisos a la app mientras dura algo largo (p. ej. «bajando»)
// Nada técnico llega a la app: solo «motivos» (no_vinculado, cancelado, caducado, sin_red, clave, inactiva, direccion, limite, otro).
// El detalle va a out.errores, que Gastos.js apunta en registro_errores.txt.
const API_EB = "https://api.enablebanking.com";
const URL_PUENTE = "https://overa-app.github.io/vuelta/";   // la 1.ª de URLS_VUELTA (app.html); config.json › redirect_url la cambia
const PENDIENTE_MAX_MS = 60 * 60 * 1000;   // una autorización a medias vale 1 hora
const UUID_EN = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
// llama a la API firmando con la clave. Devuelve {status, datos, error (texto de Enable Banking o RED/CLAVE), detalle}
async function llamarEB(real, pem, appId, metodo, ruta, cuerpo, params, ahora) {
  let url = API_EB + ruta;
  const q = Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => k + "=" + encodeURIComponent(v));
  if (q.length) url += "?" + q.join("&");
  let tok;
  try { tok = tokenJWT(claveRSA(pem), appId, Math.floor((ahora || new Date()).getTime() / 1000)); }
  catch (e) { return {status: -1, datos: null, error: "CLAVE", detalle: "clave ilegible"}; }
  const cab = {Authorization: "Bearer " + tok, Accept: "application/json", "Content-Type": "application/json"};
  let r;
  try { r = await real.http(metodo, url, cab, cuerpo == null ? null : JSON.stringify(cuerpo)); }
  catch (e) { return {status: 0, datos: null, error: "RED", detalle: String(e && e.message || e).slice(0, 200)}; }
  if (!r || !r.status) return {status: 0, datos: null, error: "RED", detalle: "sin respuesta"};
  let datos = null; try { datos = JSON.parse(r.texto || "{}"); } catch (e) {}
  const error = r.status >= 400 ? (datos && datos.error) || "HTTP" : null;
  return {status: r.status, datos, error, detalle: r.status >= 400 ? `${metodo} ${ruta} → ${r.status} ${(r.texto || "").slice(0, 200)}` : ""};
}
// de la respuesta de Enable Banking a un «motivo» para la app (paso: "prueba" de la clave, "auth" o "sesion").
// Se mira el código (error) y, si no lo trae, el texto (message): la API de verdad responde a veces solo con el texto, p. ej.
// 403 {"message": "Application is not active"} cuando la aplicación aún no tiene ningún banco vinculado (visto en una prueba real, 9 dic).
function motivoEB(r, paso) {
  if (r.status === 0) return "sin_red";
  if (r.status === -1 || r.status === 401) return "clave";
  const e = r.error && r.error !== "HTTP" ? r.error : "", msg = String(((r.datos || {}).message) || "");
  if (/application is not active|not active/i.test(msg)) return "inactiva";
  if (e === "REDIRECT_URI_NOT_ALLOWED" || /redirect uri not allowed/i.test(msg)) return "direccion";
  if (/^(EXPIRED_AUTHORIZATION_CODE|WRONG_AUTHORIZATION_CODE)$/.test(e) || /authorization code is expired|wrong authorization code/i.test(msg)) return "caducado";
  if (r.status === 429 || e === "ASPSP_RATE_LIMIT_EXCEEDED") return "limite";
  if (/^(UNAUTHORIZED_IP|AUTHORIZATION_NOT_PROVIDED|WRONG_CREDENTIALS_PROVIDED)$/.test(e)) return "clave";
  if (paso === "prueba" && r.status === 403) return "clave";
  if (/^(NO_ACCOUNTS_ADDED|ACCESS_DENIED|ASPSP_ACCOUNT_NOT_ACCESSIBLE|UNAUTHORIZED_ACCESS)$/.test(e) || /no allowed accounts added/i.test(msg) || r.status === 403) return "no_vinculado";
  // ASPSP_ERROR, ASPSP_TIMEOUT, WRONG_ASPSP_PROVIDED, sesiones cerradas o caducadas…: «No se ha podido conectar. Vuelve a intentarlo.»
  return "otro";
}
// la dirección que pega el usuario (plan B) o con la que vuelve: de https://localhost/gastos?…, de la página puente o de
// scriptable:///run/…?… saca code, state, error y error_description (en la búsqueda o tras «#»)
function leerVuelta(texto) {
  const t = String(texto || "").trim(), m = /[?#&](?:code|state|error)=[^\s]*/.exec(t);
  if (!m) return null;
  const out = {};
  for (const p of m[0].slice(1).split(/[&#?]/)) {
    const i = p.indexOf("="); if (i <= 0) continue;
    const k = p.slice(0, i); if (!/^(code|state|error|error_description)$/.test(k)) continue;
    try { out[k] = decodeURIComponent(p.slice(i + 1).replace(/\+/g, " ")); } catch (e) { out[k] = p.slice(i + 1); }
  }
  return out.state || out.code || out.error ? out : null;
}
// cuentas que devuelve POST /sessions, en el formato de estado.json. Las que ya conocías (mismo identification_hash, o el
// mismo IBAN y moneda) conservan lo tuyo: si es la conjunta, su nombre y su cid (este último lo pone renovarCuentas)
function cuentasDeSesion(s, banco, pais, previas) {
  const lista = [];
  for (const a of (s && s.accounts) || []) {
    if (!a || !a.uid) continue;
    const iban = ((a.account_id || {}).iban) || "", moneda = a.currency || "", hash = a.identification_hash || null;
    const previa = previas.find((c) => hash && c.identification_hash ? c.identification_hash === hash || (SESION31 && !!iban && c.iban === iban && c.moneda === moneda) : !!iban && c.iban === iban && c.moneda === moneda);
    const nombreBanco = a.product || a.name || a.details || "";
    const nueva = {uid: a.uid, moneda, iban, identification_hash: hash, nombre_banco: nombreBanco, titulares: a.name ? [a.name] : [],
      valida_hasta: (s.access || {}).valid_until || null, sesion: s.session_id || null, pais, conjunta: false};
    if (previa) { for (const k of ["conjunta", "nombre", "corto", "dinero", "titulares"]) if (previa[k] != null && (k !== "titulares" || !nueva.titulares.length)) nueva[k] = previa[k]; }
    else nueva.sugerida = /conjunt|compartid|joint|shared/i.test(nombreBanco + " " + (a.name || "")) || / (y|and|&) /i.test(a.name || "");
    lista.push(nueva);
  }
  return lista;
}
// descarga de verdad (solo los bancos pedidos) y deja movimientos.json y el widget como actualizarDesdeIphone()
async function descargarReal(fs, hoy, real, pem, bancos, progreso) {
  const leer = (n, d) => fs.leer(RUTA.banco + n, d);
  const env = {leer, escribir: (n, d) => fs.escribir(RUTA.banco + n, d), presente: true, ahora: hoy, pem, bancos, progreso,
    http: (m, u, c) => real.http(m, u, c, null)};
  const r = await actualizar(env);
  fs.escribir(RUTA.movs, r.datos);
  guardarWidgetFs(fs, r.datos, fs.leer(RUTA.aj, {}), hoy);
  return r;
}
// Ajustes › Bancos: cada banco con su caducidad y sus cuentas (las desconectadas no salen)
// r30 · los últimos 10 intentos de conectar o renovar (banco, paso, código HTTP, código y mensaje de Enable Banking; nada tuyo)
function apuntaConexion30(fs, x) { try { const r = RUTA.banco + "conexiones.json", l = fs.leer(r, []) || []; l.push(x); fs.escribir(r, l.slice(-10)); } catch (e) {} }
function misBancos(fs, cfg) {
  const est = fs.leer(RUTA.banco + "estado.json", {cuentas: {}}), por = {};
  for (const [u, c] of Object.entries(est.cuentas || {})) {
    if (c.desconectada) continue;
    const b = por[c.banco] || (por[c.banco] = {banco: c.banco, pais: c.pais || cfg.pais || "ES", caduca: null, cuentas: []});
    const v = (c.valida_hasta || "").slice(0, 10); if (v && (!b.caduca || v < b.caduca)) b.caduca = v;
    // migración · con config.json › cuentas (instalación de antes), el mismo nombre que ves en la app (el de config o «Personal €»)
    const nc = Object.keys(cfg.cuentas || {}).length ? ((infoCuentas(cfg, est)[cidDe(u, c)] || {}).nombre) : null;   // (y las demás, como en la app)
    const sd = (fs.leer(RUTA.banco + "saldos.json", {}))[cidDe(u, c)], dg = (fs.leer(RUTA.banco + "diagnostico.json", {}))[cidDe(u, c)] || {};
    const rec30 = SESION30 && dg.reconectar && dg.reconectar.permiso === u + "|" + (c.sesion || "") + "|" + (c.valida_hasta || "") ? dg.reconectar.desde : null;   // r30
    if (rec30 && (!b.reconectar || rec30 < b.reconectar)) { b.reconectar = rec30; b.reconectar_codigo = dg.reconectar.codigo || null; }
    if (SESION30 && dg.recibido && dg.recibido[1] && (!b.ultimo_dato || dg.recibido[1] > b.ultimo_dato)) b.ultimo_dato = dg.recibido[1];   // r30 · el último día con movimientos
    b.cuentas.push({id: cidDe(u, c), ...(rec30 ? {reconectar: rec30} : {}), nombre: nc || c.nombre || c.nombre_banco || c.moneda || "", nombre_banco: c.nombre_banco || null, fin: (c.iban || "").slice(-4), moneda: c.moneda || "", conjunta: !!c.conjunta, no_usar: !!c.no_usar,
      saldo: sd && sd.divisa === c.moneda ? sd.importe : null, segun_banco: !!c.sugerida, huecos: (dg.huecos || []).length ? [...new Set(dg.huecos.flatMap((h) => mesesDe(h.desde, h.hasta)))] : []});
  }
  return Object.values(por).sort((a, b) => a.banco.localeCompare(b.banco));
}

// ---- Lo que hace Gastos.js con cada mensaje gastos:// de la bienvenida y del modo demo ----
// Común a Gastos.js (iPhone) y al anfitrión simulado de las pruebas (sim/anfitrion.js), para que hagan exactamente lo mismo.
// fs: {leer(ruta, defecto), escribir(ruta, datos), borrar(ruta), existe(ruta)} con rutas desde la carpeta de Scriptable
// («Gastos/ajustes.json», «presupuesto.json»). ctx: {hoy: Date, sim: {clave, fallos}, real: {...}} (real: Fase 3).
// Devuelve {resp: datos para window.respuesta(id) | undefined, eventos: [[ms, id, datos]], recargar, abrir, copiar, real}
let C_ = INST.carpeta + "/";
const RUTA = {aj: C_ + "ajustes.json", movs: C_ + "movimientos.json", banco: C_ + "banco/", demo: C_ + "demo/", widget: INST.widget};
const enDemo = (fs) => fs.existe(RUTA.demo + "activo.json");
const modoDe = (fs) => modoInicio({hayMovs: fs.existe(RUTA.movs), aj: fs.leer(RUTA.aj, {}), demo: enDemo(fs)});
// dónde están los datos que enseña la app ahora (los de ejemplo van aparte, nunca con los tuyos)
// r20 · hogar: los totales por mes de la pareja (gastos, ingresos, saldo; nunca movimientos). Sin ese fichero, la app no enseña el modo Hogar
const rutasDatos = (fs) => enDemo(fs) ? {aj: RUTA.demo + "ajustes.json", movs: RUTA.demo + "movimientos.json", widget: RUTA.demo + "presupuesto.json", hogar: RUTA.demo + "hogar_pareja.json"}
  : {aj: RUTA.aj, movs: RUTA.movs, widget: RUTA.widget, hogar: C_ + "hogar_pareja.json"};
function guardarWidgetFs(fs, datos, aj, hoy) {
  if (!datos || !datos.movimientos) return;
  try { const w = calcular(datos, aj || {}, hoy); if (enDemo(fs)) w.demo = true; fs.escribir(rutasDatos(fs).widget, w); } catch (e) {}
}
const fusionar = (dst, src) => { for (const [k, v] of Object.entries(src || {})) { if (v === null) delete dst[k]; else dst[k] = v; } return dst; };
// descarga con el banco simulado (Fase 2) y deja movimientos.json y presupuesto.json como lo haría actualizarDesdeIphone()
async function descargarSimulado(fs, hoy, sim) {
  const leer = (n, d) => fs.leer(RUTA.banco + n, d);
  const estado = leer("estado.json", {cuentas: {}}), cs = Object.values(estado.cuentas || {});
  const yo = ((cs.find((c) => !c.conjunta) || cs[0] || {}).titulares || [])[0] || null;
  const conj = cs.find((c) => c.conjunta), pareja = conj ? (conj.titulares || []).find((t) => t !== yo) || null : null;
  const env = {leer, escribir: (n, d) => fs.escribir(RUTA.banco + n, d), presente: true, ahora: hoy, token: "simulado",
    http: httpSimulado(leer, {hoy, desde: mesAtras(hoy, 3), yo, pareja, fallos: (sim || {}).fallosDescarga, semilla: "sim"})};
  const r = await actualizar(env);
  fs.escribir(RUTA.movs, r.datos);
  guardarWidgetFs(fs, r.datos, fs.leer(RUTA.aj, {}), hoy);
  return r;
}
// r6 · un movimiento ya guardado, otra vez por las reglas (al cambiar en Ajustes si su cuenta es la compartida): con su concepto, que es
// lo mismo que miran las reglas (la otra parte y las notas del banco)
function reclasificarGuardado(m, cfg, conjunta, banco, bancos) {
  // migración · ida y vuelta: al volver la cuenta a lo que era, cada movimiento recupera la clase y la categoría que tenía (no se
  // vuelve a clasificar: lo descargado con el código de antes podía tener otra pista, y tus cifras no deben moverse por probar)
  const era = m.grupo === "conjunta";
  if (!m.orig_tipo) m.orig_tipo = {conjunta: era, auto: m.auto, motivo: m.motivo, categoria: m.categoria, hayCat: "categoria" in m};
  else if (m.orig_tipo.conjunta === !!conjunta) { const o = m.orig_tipo; delete m.orig_tipo;
    m.grupo = conjunta ? "conjunta" : "personal"; m.parte = conjunta ? 0.5 : 1.0;
    m.cuenta = String(m.cuenta || "").replace(/^(Personal|Conjunta)/, conjunta ? "Conjunta" : "Personal");
    m.auto = o.auto; m.motivo = o.motivo; if (o.hayCat) m.categoria = o.categoria; else delete m.categoria; return; }
  m.grupo = conjunta ? "conjunta" : "personal"; m.parte = conjunta ? 0.5 : 1.0;
  m.cuenta = String(m.cuenta || "").replace(/^(Personal|Conjunta)/, conjunta ? "Conjunta" : "Personal");
  const t = {credit_debit_indicator: m.signo === "D" ? "DBIT" : "CRDT", remittance_information: String(m.concepto || "").split(" | ")};
  const [auto, motivo] = clasificar(cfg, conjunta, t, banco, bancos); m.auto = auto; m.motivo = motivo;
  if ((m.signo === "D" || auto === "neteo") && !m.categoria) m.categoria = categoria(m.concepto || "", cfg, m.mcc);
}
// vuelve a hacer movimientos.json (y el widget) con lo que ya hay guardado, sin llamar al banco
function reconstruirFs(fs, hoy) {
  const env = {leer: (n, d) => fs.leer(RUTA.banco + n, d), escribir: (n, d) => fs.escribir(RUTA.banco + n, d)};
  const datos = construir(env); fs.escribir(RUTA.movs, datos); guardarWidgetFs(fs, datos, fs.leer(RUTA.aj, {}), hoy);
  return datos;
}
async function atender(url, fs, ctx) {
  const hoy = (ctx && ctx.hoy) || new Date(), sim = (ctx && ctx.sim) || {};
  const orden = (/^gastos:\/\/([a-z]+)/.exec(url) || [])[1] || "";
  const q = {}; for (const p of (url.split("?")[1] || "").split("&")) { const i = p.indexOf("="); if (i > 0) q[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1)); }
  const json = (x, d) => { try { return JSON.parse(x); } catch (e) { return d; } };
  const out = {eventos: []};
  const cfgR = RUTA.banco + "config.json", estR = RUTA.banco + "estado.json";
  const cfg = () => fs.leer(cfgR, {}), simulado = () => !!cfg().simulado;
  const SIM = !!(ctx && ctx.simular), R = (!SIM && ctx && ctx.real) || null;
  const pendR = RUTA.banco + "conexion_pendiente.json";
  const errores = (out.errores = []);
  const pemDe = () => R.llavero.leer();
  const llamar = (metodo, ruta, cuerpo, params, pem, appId) => llamarEB(R, pem || pemDe(), appId || cfg().app_id, metodo, ruta, cuerpo, params, hoy);
  const paisDef = () => cfg().pais || ((fs.leer(RUTA.aj, {}) || {}).moneda === "GBP" ? "GB" : "ES");
  // GET /aspsps: la lista de bancos (se guarda lo justo para «conectar»: cuánto permiso da cada uno)
  const listaBancos = async (pais, pem, appId) => {
    const r = await llamar("GET", "/aspsps", null, {country: pais, psu_type: "personal"}, pem, appId);
    if (r.status !== 200) return {r};
    const l = ((r.datos || {}).aspsps || []).filter((a) => a && a.name && (!a.psu_types || a.psu_types.includes("personal")) && !a.sandbox);
    l.sort((a, b) => a.name.localeCompare(b.name));
    fs.escribir(RUTA.banco + "aspsps_" + pais + ".json", l.map((a) => ({nombre: a.name, pais: a.country, max: a.maximum_consent_validity || null, beta: !!a.beta,
      ...(SESION31 ? {leido: hoy.toISOString().slice(0, 10), ...(a.required_psu_headers && a.required_psu_headers.length ? {psu: a.required_psu_headers} : {})} : {})})));
    return {r, bancos: l.map((a) => ({nombre: a.name, pais: a.country, beta: !!a.beta, logo: a.logo || null}))};
  };
  // la clave elegida (en el llavero como «nueva») se da por buena si GET /aspsps responde; entonces pasa a ser «la» clave
  const probarClave = async (appId, archivo) => {
    const pem = R.llavero.leerNueva() || pemDe();
    if (!pem) return {ok: false, motivo: "pem", archivo};
    const {r} = await listaBancos(paisDef(), pem, appId);
    if (r.status !== 200) { errores.push("Clave: " + (r.detalle || r.error)); const mo = motivoEB(r, "prueba"); return {ok: false, motivo: mo === "sin_red" || mo === "inactiva" ? mo : "clave", archivo, appId}; }
    R.llavero.guardar(pem); R.llavero.borrarNueva();
    fs.escribir(cfgR, Object.assign(cfg(), {app_id: appId}));
    return {ok: true, appId, archivo};
  };
  if (orden === "guardar" || orden === "guardarrecarga") {
    const aj = json(q.d, null); if (!aj) return out;
    const r = rutasDatos(fs); fs.escribir(r.aj, aj); guardarWidgetFs(fs, fs.leer(r.movs, null), aj, hoy);
    out.recargar = orden === "guardarrecarga"; return out;
  }
  // r24 · Hogar (Ajustes › Hogar y los totales que sube la app): ctx.hogar = {http, llavero, azar} (hogarHost() en el iPhone)
  if (orden === "hogar") { try { out.resp = await hogarOrden(fs, ctx && ctx.hogar, Object.assign(q, {ses: (ctx && ctx.hogarSes) || q.ses})); } catch (e) { errores.push("Hogar: " + (e.message || e)); out.resp = {ok: false, motivo: "otro"}; }
    if (C57B) errores.push(...FALLOS57.splice(0)); return out; }
  if (orden === "config") {   // bienvenida: pareja, presupuestos… (null borra la clave)
    const c = fusionar(cfg(), json(q.d, {})); if (ctx && ctx.simular) c.simulado = true;
    if (c.reglas_genericas == null) c.reglas_genericas = true;   // solo la bienvenida manda «config»: es una instalación nueva
    fs.escribir(cfgR, c); out.resp = {ok: true}; return out;
  }
  if (orden === "clave" && R) {   // DocumentPicker → ¿es una clave? → llavero → App ID del nombre del archivo → prueba con GET /aspsps
    const f = await R.elegirArchivo();
    if (!f) { out.resp = {ok: false, motivo: "nada"}; return out; }   // ha cancelado el selector: todo sigue como estaba
    const archivo = String(f.nombre || "").split("/").pop(), texto = String(f.texto || "");
    let valida = /PRIVATE KEY-----/.test(texto) && texto.length < 20000;
    if (valida) { try { claveRSA(texto); } catch (e) { valida = false; } }
    if (!valida) { out.resp = {ok: false, motivo: "pem", archivo}; return out; }
    R.llavero.guardarNueva(texto);
    const m = UUID_EN.exec(archivo);
    out.resp = m ? await probarClave(m[0].toLowerCase(), archivo) : {ok: true, appId: null, archivo};
    return out;
  }
  if (orden === "clave") {
    if (!SIM) { out.real = "clave"; return out; }
    const r = simClave(sim);
    if (r.ok && r.appId) fs.escribir(cfgR, Object.assign(cfg(), {app_id: r.appId, simulado: true}));
    out.resp = r; return out;
  }
  if (orden === "appid") {
    const id = (q.d || "").trim();
    if (!UUID_RE.test(id)) { out.resp = {ok: false, motivo: "appid"}; return out; }
    if (R) { out.resp = await probarClave(id.toLowerCase(), null); return out; }
    if (!SIM) { out.real = "appid"; return out; }
    fs.escribir(cfgR, Object.assign(cfg(), {app_id: id, simulado: true})); out.resp = {ok: true, appId: id}; return out;
  }
  if (orden === "bancos" && R) {   // GET /aspsps?country=…&psu_type=personal
    if (!pemDe() || !cfg().app_id) { out.resp = {ok: false, motivo: "clave"}; return out; }
    const {r, bancos} = await listaBancos(q.pais || paisDef());
    if (!bancos) { errores.push("Bancos: " + (r.detalle || r.error)); out.resp = {ok: false, motivo: motivoEB(r, "prueba")}; return out; }
    out.resp = {ok: true, pais: q.pais || paisDef(), bancos}; return out;
  }
  if (orden === "bancos") {
    if (!SIM) { out.real = "bancos"; return out; }
    out.resp = {ok: true, pais: q.pais, bancos: simBancos(q.pais)}; return out;
  }
  if (orden === "conectar" && R) {   // POST /auth → conexion_pendiente.json → Safari. Sigue en «vuelta» (al volver del banco)
    const banco = q.banco, pais = q.pais || paisDef();
    if (!pemDe() || !cfg().app_id) { out.resp = {ok: false, motivo: "clave"}; return out; }
    let asp = (fs.leer(RUTA.banco + "aspsps_" + pais + ".json", []) || []).find((a) => a.nombre === banco);
    // r31 · la lista de bancos, al día (lo que admite cada banco puede cambiar): si tiene más de 7 días, se vuelve a pedir
    if (SESION31 && asp && (!asp.leido || Date.parse(asp.leido) < hoy.getTime() - 7 * 864e5)) { try { await listaBancos(pais); asp = (fs.leer(RUTA.banco + "aspsps_" + pais + ".json", []) || []).find((a) => a.nombre === banco) || asp; } catch (e) {} }
    if (!asp) { await listaBancos(pais); asp = (fs.leer(RUTA.banco + "aspsps_" + pais + ".json", []) || []).find((a) => a.nombre === banco); }
    const max = Math.min((asp && asp.max) || 90 * 86400, 180 * 86400) - 3600;   // lo que dé el banco, como mucho 180 días, menos 1 h
    const valida = new Date(hoy.getTime() + max * 1000).toISOString();
    const state = INST.slug + "." + String(R.uuid()).toLowerCase().replace(/[^0-9a-f-]/g, "");
    const idioma = (fs.leer(RUTA.aj, {}) || {}).idioma === "en" ? "en" : R.idioma === "en" ? "en" : "es";
    let r = await llamar("POST", "/auth", {access: {valid_until: valida}, aspsp: {name: banco, country: pais}, state,
      redirect_url: vuelta32(cfg()), psu_type: "personal", language: idioma});
    // r31 · si el banco no acepta esa caducidad, otra vez con 90 días (lo que admiten todos)
    if (SESION31 && (r.status === 400 || r.status === 422) && /valid|consent|access/i.test(String(r.error || "") + " " + String(((r.datos || {}).message) || "") + " " + JSON.stringify((r.datos || {}).detail || "")) && max > 90 * 86400 - 3600) {
      if (DIAG30) apuntaConexion30(fs, {cuando: hoy.toISOString().slice(0, 16), banco, pais, paso: "auth", status: r.status, codigo: r.error && r.error !== "HTTP" ? r.error : null, mensaje: String(((r.datos || {}).message) || "").slice(0, 80) || null, dias: Math.round(max / 86400), motivo: "otra vez con 90 días"});
      r = await llamar("POST", "/auth", {access: {valid_until: new Date(hoy.getTime() + (90 * 86400 - 3600) * 1000).toISOString()}, aspsp: {name: banco, country: pais}, state,
        redirect_url: vuelta32(cfg()), psu_type: "personal", language: idioma}); }
    if (DIAG30) apuntaConexion30(fs, {cuando: hoy.toISOString().slice(0, 16), banco, pais, paso: "auth", status: r.status, codigo: r.error && r.error !== "HTTP" ? r.error : null,
      mensaje: String(((r.datos || {}).message) || "").slice(0, 80) || null, aspsp_en_lista: !!asp, ...(SESION31 ? {dias: Math.round(max / 86400), max_banco: asp && asp.max ? Math.round(asp.max / 86400) : null} : {}), motivo: r.status === 200 && (r.datos || {}).url ? null : motivoEB(r, "auth")});
    if (r.status !== 200 || !(r.datos || {}).url) { errores.push(banco + ": " + (r.detalle || r.error)); out.resp = {ok: false, motivo: motivoEB(r, "auth")}; return out; }
    fs.escribir(pendR, {state, banco, pais, creado: hoy.toISOString(), origen: modoDe(fs) === "app" ? "ajustes" : "bienvenida"});
    out.resp = {ok: true}; out.abrir = r.datos.url; return out;
  }
  // la vuelta del banco: por la página puente (Gastos.js la recibe en args.queryParameters) o pegando la dirección («Pegar enlace»)
  if ((orden === "vuelta" || orden === "pegar") && R) {
    const v = orden === "pegar" ? leerVuelta(R.pegar()) : {code: q.code, state: q.state, error: q.error, error_description: q.error_description};
    if (!v) { out.resp = {ok: false, motivo: "nada"}; return out; }
    const pend = fs.leer(pendR, null);
    // un state que no es el de la conexión en curso (otra conexión, otro iPhone, una dirección antigua): no se toca nada
    if (!pend || !v.state || v.state !== pend.state) { errores.push("Vuelta del banco con un state que no es el de la conexión en curso: ignorada"); out.resp = {ok: false, motivo: "ajeno"}; out.ignorada = true; return out; }
    const banco = pend.banco, pais = pend.pais, aviso = (d) => { if (ctx.avisar) ctx.avisar("conexion", Object.assign({banco}, d)); };
    const fallo = (motivo, txt) => { if (txt) errores.push(banco + ": " + txt); out.eventos.push([0, "conexion", {banco, estado: "error", motivo}]); out.resp = {ok: true, banco, estado: "error", motivo}; return out; };
    fs.borrar(pendR);   // el code sirve una sola vez: pase lo que pase, la conexión pendiente se acaba aquí
    out.banco = banco; out.origen = pend.origen;
    if (hoy.getTime() - Date.parse(pend.creado) > PENDIENTE_MAX_MS) return fallo("caducado", "la autorización tenía más de 1 hora");
    if (v.error || !v.code) return fallo(v.error === "access_denied" ? "cancelado" : "otro", "el banco devolvió " + (v.error || "sin code") + (v.error_description ? " (" + String(v.error_description).slice(0, 80) + ")" : ""));
    aviso({estado: "conectando"});
    const s = await llamar("POST", "/sessions", {code: v.code});
    if (DIAG30) apuntaConexion30(fs, {cuando: hoy.toISOString().slice(0, 16), banco, pais, paso: "sessions", status: s.status, codigo: s.error && s.error !== "HTTP" ? s.error : null,
      mensaje: String(((s.datos || {}).message) || "").slice(0, 80) || null, motivo: s.status === 200 ? null : motivoEB(s, "sesion")});
    if (s.status !== 200) return fallo(motivoEB(s, "sesion"), s.detalle || s.error);
    const estado = fs.leer(estR, {cuentas: {}}), previas = Object.values(estado.cuentas || {}).filter((c) => c.banco === banco);
    const nuevas = cuentasDeSesion(s.datos, banco, pais, previas);
    if (!nuevas.length) return fallo(SESION31 ? "sin_cuentas" : "no_vinculado", "la sesión no trae ninguna cuenta");
    // la sesión anterior de este banco (al renovar) ya no hace falta: se cierra (si falla, da igual)
    for (const sid of new Set(previas.map((c) => c.sesion).filter((x) => x && x !== s.datos.session_id))) { try { await llamar("DELETE", "/sessions/" + sid); } catch (e) {} }
    const est31 = renovarCuentas(estado, banco, nuevas);
    fs.escribir(estR, est31);
    // r31 · lo que quedó de conexiones anteriores de este banco sin ningún movimiento (sesiones que el banco ya ha caducado): fuera del diagnóstico
    if (SESION31) { try { const vivos = new Set(Object.entries(est31.cuentas || {}).map(([u, c]) => cidDe(u, c))), cache = fs.leer(RUTA.banco + "cache_bancos.json", {}) || {};
      const conMovs = new Set(Object.values(cache).map((m) => m.cid)), dg = fs.leer(RUTA.banco + "diagnostico.json", {}) || {}; let cambia = false;
      for (const [k, d] of Object.entries(dg)) if (/^[0-9a-f]{8}$/i.test(k) && d && d.banco === banco && !vivos.has(k) && !conMovs.has(k)) { delete dg[k]; cambia = true; }
      if (cambia) fs.escribir(RUTA.banco + "diagnostico.json", dg); } catch (e) {} }
    const c0 = cfg(); if (!c0.pais) c0.pais = pais;
    if (pend.origen === "bienvenida" && c0.reglas_genericas == null) c0.reglas_genericas = true;
    fs.escribir(cfgR, c0);
    aviso({estado: "bajando"});
    let r = null;
    // r23 · el progreso de la primera descarga, cuenta a cuenta y tramo a tramo («Revolut € ✓ · Sabadell: cargando septiembre–noviembre…»)
    const hechas = {}, prog = (p) => { hechas[p.cid] = hechas[p.cid] || {cuenta: p.cuenta, moneda: p.moneda}; Object.assign(hechas[p.cid], {desde: p.desde, hasta: p.hasta, hecho: p.hecho, total: p.total});
      aviso({estado: "bajando", progreso: Object.values(hechas)}); };
    try { r = await descargarReal(fs, hoy, R, pemDe(), [banco], prog); errores.push(...(r.errores || [])); }
    catch (e) { errores.push(banco + ": primera descarga: " + (e && e.message || e)); }
    const est = fs.leer(estR, {cuentas: {}}), mias = Object.entries(est.cuentas).filter(([, c]) => c.banco === banco && !c.desconectada);
    const cids = new Set(mias.map(([u, c]) => cidDe(u, c)));
    const faltan = incompletos(fs.leer(RUTA.banco + "diagnostico.json", {})).filter((x) => cids.has(x.cid) && x.tipo === "hueco").map((x) => ({cuenta: (est.cuentas[Object.keys(est.cuentas).find((u) => cidDe(u, est.cuentas[u]) === x.cid)] || {}).nombre || x.moneda, moneda: x.moneda, meses: x.meses}));
    const d = {banco, estado: "ok", faltan, movimientos: r ? r.datos.movimientos.filter((m) => cids.has(m.cid)).length : 0,
      cuentas: mias.map(([u, c]) => { const sd = (fs.leer(RUTA.banco + "saldos.json", {}))[cidDe(u, c)];   // r23 · C-2: el nombre del banco, el saldo y si el banco dice que es conjunta
        return {id: cidDe(u, c), banco, nombre: c.nombre || c.nombre_banco || c.moneda, nombre_banco: c.nombre_banco || null, fin: (c.iban || "").slice(-4), moneda: c.moneda, sugerida: !!c.sugerida, conjunta: !!c.conjunta,
          saldo: sd && sd.divisa === c.moneda ? sd.importe : null}; })};
    out.eventos.push([0, "conexion", d]); out.resp = {ok: true, banco, estado: "ok"}; out.nuevos = r ? r.nuevos : 0;
    return out;
  }
  if (orden === "vuelta" || orden === "pegar") { out.resp = {ok: false, motivo: "nada"}; return out; }   // banco simulado: no hay vuelta
  // r23 · «Reintentar»: vuelve a pedir lo que falta de un banco (sus huecos) y avisa como la primera descarga
  if (orden === "rellenar") {
    const banco = q.banco, aviso = (d) => { if (ctx.avisar) ctx.avisar("conexion", Object.assign({banco}, d)); };
    if (simulado() || !R) { out.resp = {ok: true}; out.eventos.push([300, "conexion", {banco, estado: "ok", faltan: []}]); return out; }
    aviso({estado: "bajando"}); let r = null; const hechas = {};
    try { r = await descargarReal(fs, hoy, R, pemDe(), [banco], (p) => { hechas[p.cid] = Object.assign({cuenta: p.cuenta, moneda: p.moneda}, p); aviso({estado: "bajando", progreso: Object.values(hechas)}); }); errores.push(...(r.errores || [])); }
    catch (e) { errores.push(banco + ": reintento: " + (e && e.message || e)); }
    const est = fs.leer(estR, {cuentas: {}}), cids = new Set(Object.entries(est.cuentas).filter(([, c]) => c.banco === banco).map(([u, c]) => cidDe(u, c)));
    const faltan = incompletos(fs.leer(RUTA.banco + "diagnostico.json", {})).filter((x) => cids.has(x.cid) && x.tipo === "hueco").map((x) => ({moneda: x.moneda, meses: x.meses}));
    out.eventos.push([0, "conexion", {banco, estado: "ok", faltan}]); out.resp = {ok: true, faltan}; out.recargar = modoDe(fs) === "app"; return out;
  }
  if (orden === "diagnostico") {   // r23 · Ajustes › Bancos › «Enviar diagnóstico»: texto sin conceptos, nombres ni importes
    let t = textoDiagnostico(fs.leer(RUTA.banco + "diagnostico.json", {}), fs.leer(estR, {cuentas: {}}), DIAG30 ? fs.leer(RUTA.banco + "conexiones.json", []) : null);
    // r26b · y el cronómetro de las últimas veces que se abrió (lo da el iPhone: ctx.tiempos), con los recuentos de lo que hay en la app
    try { if (ctx && ctx.tiempos) t += "\n" + textoTiempos(ctx.tiempos(), fs.leer(RUTA.movs, null), fs.leer(RUTA.aj, {})); } catch (e) {}
    out.resp = {ok: true, texto: t}; return out;
  }
  if (orden === "compartir") { out.compartir = String(q.t || ""); out.resp = {ok: true}; return out; }
  if (orden === "misbancos") {   // Ajustes › Bancos
    const pend = fs.leer(pendR, null), vivo = pend && hoy.getTime() - Date.parse(pend.creado) <= PENDIENTE_MAX_MS;
    out.resp = {ok: true, bancos: misBancos(fs, cfg()), pendiente: vivo ? {banco: pend.banco} : null, hoy: iso(hoy), ...(SIN_BANCOS28 && R ? {clave: !!(pemDe() && cfg().app_id)} : {})}; return out;
  }
  // r6 · Ajustes › Bancos › una cuenta: Personal / Compartida / No usar. Lo ya descargado de esa cuenta se reclasifica aquí mismo,
  // con su concepto (sin volver a pedirlo al banco, que el historial solo lo da al autorizar). «No usar»: se sigue descargando,
  // pero sus movimientos no entran en la app ni en el widget (si cambias de idea, vuelven). Solo instalaciones nuevas (la app no
  // lo ofrece en las de antes)
  if (orden === "tipocuenta") {
    const tipo = q.tipo, est = fs.leer(estR, {cuentas: {}});
    const e = Object.entries(est.cuentas || {}).find(([u, c]) => cidDe(u, c) === q.cid);
    if (!e || !["personal", "conjunta", "nousar"].includes(tipo)) { out.resp = {ok: false}; return out; }
    const c = e[1]; c.conjunta = tipo === "conjunta"; if (tipo === "nousar") c.no_usar = true; else delete c.no_usar;
    fs.escribir(estR, est);
    // quién eres tú y quién tu pareja, por los titulares (se añaden; nunca se quitan nombres que ya estaban)
    const c0 = cfg(), cs = Object.values(est.cuentas).filter((x) => !x.desconectada && !x.no_usar);
    const yoL = [...new Set([...(c0.nombres_propios || []), ...cs.filter((x) => !x.conjunta).flatMap((x) => x.titulares || [])])];
    const yo = (n) => yoL.some((y) => sinTildesB(y) === sinTildesB(n));
    const otros = cs.filter((x) => x.conjunta).flatMap((x) => x.titulares || []).filter((n) => !yo(n));
    c0.nombres_propios = yoL;
    if (otros.length) { c0.pareja = c0.pareja || {}; c0.pareja.en_banco = [...new Set([...(c0.pareja.en_banco || []), ...otros])]; }
    fs.escribir(cfgR, c0);
    const cacheR = RUTA.banco + "cache_bancos.json", cache = fs.leer(cacheR, {}), bancos = [...new Set(Object.values(est.cuentas).map((x) => x.banco))];
    for (const m of Object.values(cache)) if (m.cid === q.cid) reclasificarGuardado(m, c0, c.conjunta, c.banco, bancos);
    fs.escribir(cacheR, cache);
    reconstruirFs(fs, hoy);
    out.resp = {ok: true}; out.recargar = true; return out;
  }
  // r6 · el nombre de la persona con quien compartes (vacío: se quita). La app lo guarda también en ajustes.json › perfil
  if (orden === "pareja") {
    const n = String(q.nombre || "").replace(/\s+/g, " ").trim().slice(0, 40), c0 = cfg();
    if (n) c0.pareja = Object.assign({}, c0.pareja, {nombre: n, nombre_largo: n}); else if (c0.pareja) { delete c0.pareja.nombre; delete c0.pareja.nombre_largo; }
    fs.escribir(cfgR, c0); reconstruirFs(fs, hoy);
    out.resp = {ok: true}; return out;
  }
  if (orden === "desconectar") {   // deja de descargar ese banco (y cierra su sesión en Enable Banking); lo ya descargado se queda
    const banco = q.banco, est = fs.leer(estR, {cuentas: {}});
    const sids = new Set(Object.values(est.cuentas).filter((c) => c.banco === banco && c.sesion).map((c) => c.sesion));
    if (R) for (const sid of sids) { const r = await llamar("DELETE", "/sessions/" + sid); if (r.status >= 400 || r.status === 0) errores.push(banco + ": cerrar sesión: " + (r.detalle || r.error)); }
    for (const c of Object.values(est.cuentas)) if (c.banco === banco) c.desconectada = true;
    fs.escribir(estR, est); out.resp = {ok: true}; return out;
  }
  if (orden === "conectar") {
    if (!SIM) { out.real = "conectar"; return out; }
    const banco = q.banco, pais = q.pais || "ES", aj = fs.leer(RUTA.aj, {});
    out.resp = {ok: true, sim: true};
    const fallo = simFallo(banco, sim);
    if (fallo) { out.eventos.push([1200, "conexion", {banco, estado: "error", motivo: fallo}]); return out; }
    const estado = fs.leer(estR, {cuentas: {}}), otros = Object.values(estado.cuentas || {}).filter((c) => c.banco !== banco && !c.desconectada);
    const previas = Object.values(estado.cuentas || {}).filter((c) => c.banco === banco);
    const de = (c) => previas.find((p) => p.identification_hash && p.identification_hash === c.identification_hash) || {};
    const pareja = ((aj.perfil || {}).pareja || {}).nombre || null;
    const nuevas = simCuentas(banco, pais, {moneda: aj.moneda, idioma: aj.idioma, pareja, yaHayConjunta: otros.some((c) => (c.titulares || []).length > 1),
      yo: ((otros.find((c) => !c.conjunta) || {}).titulares || [])[0]});
    const valida = iso(new Date(hoy.getTime() + 180 * 864e5)) + "T00:00:00Z";
    fs.escribir(estR, renovarCuentas(estado, banco, nuevas.map((c) => ({uid: c.uid, banco, moneda: c.moneda, conjunta: !!de(c).conjunta, pais, iban: c.iban, nombre_banco: c.nombre,
      titulares: c.titulares, identification_hash: c.identification_hash, sugerida: !!c.sugerida, valida_hasta: valida}))));
    const c0 = cfg(); fs.escribir(cfgR, Object.assign(c0, {simulado: true, pais: c0.pais || pais, reglas_genericas: c0.reglas_genericas == null ? true : c0.reglas_genericas}));
    out.eventos.push([700, "conexion", {banco, estado: "bajando"}]);
    const r = await descargarSimulado(fs, hoy, sim);
    const est = fs.leer(estR, {cuentas: {}}), mias = Object.entries(est.cuentas).filter(([, c]) => c.banco === banco);
    const cids = new Set(mias.map(([u, c]) => cidDe(u, c)));
    out.eventos.push([1700, "conexion", {banco, estado: "ok", movimientos: r.datos.movimientos.filter((m) => cids.has(m.cid)).length,
      cuentas: mias.map(([u, c]) => ({id: cidDe(u, c), banco, nombre: c.nombre_banco || c.moneda, fin: (c.iban || "").slice(-4), moneda: c.moneda, sugerida: !!c.sugerida, conjunta: !!c.conjunta}))}]);
    return out;
  }
  if (orden === "cuentas") {   // cuáles son las conjuntas (r21: una, varias o ninguna): {cid: true|false}
    const elegir = json(q.d, {}), est = fs.leer(estR, {cuentas: {}});
    for (const [u, c] of Object.entries(est.cuentas)) { const k = cidDe(u, c); if (k in elegir) c.conjunta = !!elegir[k]; }
    fs.escribir(estR, est);
    const cs = Object.values(est.cuentas), yo = ((cs.find((c) => !c.conjunta) || cs[0] || {}).titulares || [])[0];
    const c = cfg(); c.nombres_propios = yo ? [yo] : [];
    const otro = [...new Set(cs.filter((x) => x.conjunta).flatMap((x) => (x.titulares || []).filter((t) => t !== yo)))];
    if (c.pareja) c.pareja.en_banco = otro;
    fs.escribir(cfgR, c);
    if (simulado()) { fs.borrar(RUTA.banco + "cache_bancos.json"); fs.borrar(RUTA.banco + "relleno.json"); await descargarSimulado(fs, hoy, sim); }
    else {
      // r21 · BUG de la bienvenida («se queda en el paso de la conjunta»): antes se volvía a bajar todo el historial del banco. Pasado el
      // rato de la autorización, el banco ya no da más de 90 días (PSD2) y con varias cuentas (Revolut) tardaba o no acababa, con la app
      // esperando. Lo de la primera descarga ya está guardado: se vuelve a clasificar aquí, sin llamar al banco (como «tipocuenta»)
      try {
        const cacheR = RUTA.banco + "cache_bancos.json", cache = fs.leer(cacheR, {}), bancos = [...new Set(cs.map((x) => x.banco))], porCid = {};
        for (const [u, x] of Object.entries(est.cuentas)) porCid[cidDe(u, x)] = x;
        for (const m of Object.values(cache)) { const x = porCid[m.cid]; if (!x) continue; const cj = !!x.conjunta;
          m.grupo = cj ? "conjunta" : "personal"; m.parte = cj ? 0.5 : 1.0; m.cuenta = String(m.cuenta || "").replace(/^(Personal|Conjunta)/, cj ? "Conjunta" : "Personal");
          const t = {credit_debit_indicator: m.signo === "D" ? "DBIT" : "CRDT", remittance_information: String(m.concepto || "").split(" | ")};
          const [auto, motivo] = clasificar(c, cj, t, x.banco, bancos); m.auto = auto; m.motivo = motivo;
          if ((m.signo === "D" || auto === "neteo") && !m.categoria) m.categoria = categoria(m.concepto || "", c, m.mcc); }
        fs.escribir(cacheR, cache); reconstruirFs(fs, hoy);
      } catch (e) { errores.push("Cuentas: " + (e && e.message || e)); }
    }
    out.resp = {ok: true}; return out;
  }
  if (DEMO72 && (orden === "recargar" || orden === "listo") && q.demo72 === "1" && !fs.existe(RUTA.movs)) {
    const aj = json(q.d, null); if (aj) fs.escribir(RUTA.aj, aj);
    const d = await generarDemo({conjunta: q.conjunta === "1", moneda: q.moneda, idioma: q.idioma, hoy});
    d.ajustes.sin_datos_propios = true; d.ajustes.conectar72 = true;
    fs.escribir(RUTA.demo + "movimientos.json", d.datos); fs.escribir(RUTA.demo + "ajustes.json", d.ajustes);
    if (d.hogar) fs.escribir(RUTA.demo + "hogar_pareja.json", d.hogar); else fs.borrar(RUTA.demo + "hogar_pareja.json");
    fs.escribir(RUTA.demo + "activo.json", {desde: iso(hoy), conjunta: q.conjunta === "1", conectar72: true});
    guardarWidgetFs(fs, d.datos, d.ajustes, hoy);
    out.recargar = true; return out;
  }
  if (orden === "recargar" || orden === "listo") {
    const aj = json(q.d, null); if (aj) fs.escribir(RUTA.aj, aj);
    guardarWidgetFs(fs, fs.leer(RUTA.movs, null), aj || fs.leer(RUTA.aj, {}), hoy);
    out.recargar = true; return out;
  }
  if (orden === "demo") {
    const d = await generarDemo({conjunta: q.conjunta !== "0", moneda: q.moneda, idioma: q.idioma, hoy});
    if (!fs.existe(RUTA.movs)) d.ajustes.sin_datos_propios = true;   // recién instalado: «Salir del ejemplo», sin «tus datos están intactos»
    fs.escribir(RUTA.demo + "movimientos.json", d.datos); fs.escribir(RUTA.demo + "ajustes.json", d.ajustes);
    if (d.hogar) fs.escribir(RUTA.demo + "hogar_pareja.json", d.hogar); else fs.borrar(RUTA.demo + "hogar_pareja.json");
    fs.escribir(RUTA.demo + "activo.json", {desde: iso(hoy), conjunta: q.conjunta !== "0"});
    guardarWidgetFs(fs, d.datos, d.ajustes, hoy);
    out.recargar = true; return out;
  }
  if (orden === "salirdemo") {
    for (const n of ["activo.json", "movimientos.json", "movimientos.hora.json", "ajustes.json", "presupuesto.json", "hogar_pareja.json"]) fs.borrar(RUTA.demo + n);   // (r26b: y la hora aparte)
    if (DEMO72 && q.conectar === "1") { const aj = fs.leer(RUTA.aj, {}) || {};   // r29 · 72B: «Conectar» → la clave (como «Añadir banco»)
      aj.asistente = {paso: "4", hist: [], soloClave: 1, pais: aj.moneda === "GBP" ? "GB" : "ES", desde29: hoy.getTime ? hoy.getTime() : Date.now()}; fs.escribir(RUTA.aj, aj); }
    out.recargar = true; return out;
  }
  if (orden === "actualizar") {
    const m = modoDe(fs);
    if (m !== "app") { out.eventos.push([300, "fin", {}]); return out; }   // en el ejemplo y en la bienvenida no hay banco que actualizar
    if (!simulado()) { out.real = "actualizar"; return out; }
    const r = await descargarSimulado(fs, hoy, sim);
    out.eventos.push([500, "datos", {datos: r.datos, nuevos: r.nuevos}]); return out;
  }
  if (orden === "abrir") { out.abrir = q.u; return out; }
  if (orden === "copiar") { out.copiar = q.t; return out; }
  out.real = orden; return out;   // exportar y cualquier otra cosa: las hace Gastos.js
}

// ================= Scriptable =================
// Rutas y funciones listas para usar desde Gastos.js y Presupuesto.js
function entornoScriptable(presente) {
  const fm = FileManager.iCloud(), base = fm.joinPath(fm.documentsDirectory(), INST.carpeta), dir = fm.joinPath(base, "banco");
  const ruta = (n) => fm.joinPath(dir, n);
  return {
    fm, base, dir, presente,
    async preparar() {   // baja de iCloud lo que haga falta antes de leer (r26b: solo lo que falta, y todo a la vez)
      await bajarLoQueFalta(fm, fm.listContents(dir).filter((n) => n.endsWith(".json")).map(ruta), OTRO_EQUIPO);
    },
    leer(n, defecto) { const r = ruta(n); if (!fm.fileExists(r)) return defecto; try { return JSON.parse(fm.readString(r)); } catch (e) { return defecto; } },
    escribir(n, d) { escribirSiCambia(fm, ruta(n), JSON.stringify(d)); },   // r26b: lo que no cambia no se vuelve a subir a iCloud
    async http(metodo, url, cabeceras, cuerpo) {
      const req = new Request(url); req.method = metodo; req.headers = cabeceras || {}; req.timeoutInterval = 60;
      if (cuerpo != null) req.body = cuerpo;
      const texto = await req.loadString();
      return {status: (req.response || {}).statusCode || 0, texto};
    },
    pem: Keychain.contains(INST.llavero) ? Keychain.get(INST.llavero) : null,
  };
}
// Actualiza desde el iPhone y escribe movimientos.json y presupuesto.json. Devuelve el resumen.
async function actualizarDesdeIphone(presente, opciones) {
  const env = Object.assign(entornoScriptable(presente), opciones || {});
  if (!env.pem) throw new Error("Falta la clave de Enable Banking en el llavero del iPhone.");
  await env.preparar();
  const r = await actualizar(env);
  // r26b · «cambio»: 0 nada · 1 solo la hora de la actualización · 2 hay datos nuevos (la app solo los vuelve a recibir con 2)
  const cambio = guardarMovs(env.fm, env.fm.joinPath(env.base, "movimientos.json"), r.datos);
  const rutaAj = env.fm.joinPath(env.base, "ajustes.json");
  let aj = {};
  if (env.fm.fileExists(rutaAj)) { await bajarLoQueFalta(env.fm, [rutaAj], OTRO_EQUIPO); try { aj = JSON.parse(env.fm.readString(rutaAj)); } catch (e) {} }
  escribirSiCambia(env.fm, env.fm.joinPath(env.fm.documentsDirectory(), INST.widget), JSON.stringify(calcular(r.datos, aj)));
  return {actualizado: r.actualizado, errores: r.errores, avisos: r.avisos, nuevos: r.nuevos, limite: r.limite, cambio};
}

// ================= r24 · Hogar: los totales de cada mes, cifrados, entre los dos =================
// Cada uno sube SOLO sus totales por mes (gastos, variables, fijos, ingresos, saldo; nunca movimientos ni categorías) a un buzón
// gratuito (Cloudflare Worker + D1) que solo guarda texto cifrado. El código de vinculación (8 letras) vive solo en el llavero.
//   código → PBKDF2-SHA256 (100.000 vueltas, sal fija) → maestra (32 bytes)
//   clave AES-256-GCM = HMAC(maestra, "clave"); buzón de cada uno = hex(HMAC(maestra, "caja A" | "caja B")) (64 hex)
// Los buzones salen de la maestra (no de sha256(código)): con un código corto, un sha256 directo dejaría adivinar el código desde
// el identificador del buzón en segundos; así cada intento cuesta las 100.000 vueltas.
// Quien crea el código es «A»; quien lo escribe, «B». Llavero (INST.llavero + "_hogar"): {v, codigo, rol, clave, mio, suyo,
// compartir, visto}. En iCloud solo van los totales: Gastos/hogar_pareja.json (los de la pareja, para abrir al momento) y
// Gastos/banco/hogar.json (los tuyos y la huella de lo último subido, para no subir dos veces lo mismo).
const HOGAR_URL = "https://overa-hogar.overa-app.workers.dev/v1/caja/";
const HOGAR_ITER = 100000, HOGAR_SAL = "overa-hogar-v1", HOGAR_ALFA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const HOGAR_R = {pareja: C_ + "hogar_pareja.json", yo: RUTA.banco + "hogar.json"};
// r32b · la instancia de quien importa este módulo (Gastos.js o Presupuesto.js, que la tienen de su lanzador): en Scriptable, importModule no
// comparte globalThis con quien lo llama, así que aquí no se puede leer lo que puso el lanzador. Cambia INST y todas las rutas que salen de él
function fijarInstancia(o, canal) {
  if (canal && typeof canal === "object") CANAL_FIJO32 = canal;
  if (!o || typeof o !== "object" || !o.carpeta || !o.modulo) return false;
  Object.assign(INST, o); C_ = INST.carpeta + "/"; OTRO_EQUIPO = INST.modulo.indexOf("/") < 0;
  Object.assign(RUTA, {aj: C_ + "ajustes.json", movs: C_ + "movimientos.json", banco: C_ + "banco/", demo: C_ + "demo/", widget: INST.widget});
  Object.assign(HOGAR_R, {pareja: C_ + "hogar_pareja.json", yo: RUTA.banco + "hogar.json"});
  return true;
}

// ---- SHA-256 rápido (para PBKDF2: un bloque por vuelta, sin crear arrays) ----
const SHA_IV = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
function shaW(H, W) {   // H: 8 palabras (se cambian), W: 64 palabras con las 16 primeras puestas
  for (let i = 16; i < 64; i++) {
    const a = W[i - 15], b = W[i - 2];
    const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3), s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }
  let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
  for (let i = 0; i < 64; i++) {
    const t1 = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
    const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
  H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
}
const unir = (...xs) => { const n = xs.reduce((a, x) => a + x.length, 0), o = new Uint8Array(n); let p = 0; for (const x of xs) { o.set(x, p); p += x.length; } return o; };
function hmac(clave, msg) {
  let k = clave.length > 64 ? sha256(clave) : clave; const ip = new Uint8Array(64), op = new Uint8Array(64); ip.set(k); op.set(k);
  for (let i = 0; i < 64; i++) { ip[i] ^= 0x36; op[i] ^= 0x5c; }
  return sha256(unir(op, sha256(unir(ip, msg))));
}
function pbkdf2(pass, sal, iter) {   // PBKDF2-HMAC-SHA256, 32 bytes
  let k = pass.length > 64 ? sha256(pass) : pass; const ip = new Uint8Array(64), op = new Uint8Array(64); ip.set(k); op.set(k);
  for (let i = 0; i < 64; i++) { ip[i] ^= 0x36; op[i] ^= 0x5c; }
  const est = (blq) => { const H = Int32Array.from(SHA_IV), W = new Int32Array(64); for (let i = 0; i < 16; i++) W[i] = blq[4 * i] << 24 | blq[4 * i + 1] << 16 | blq[4 * i + 2] << 8 | blq[4 * i + 3]; shaW(H, W); return H; };
  const Hi = est(ip), Ho = est(op), u1 = hmac(pass, unir(sal, Uint8Array.of(0, 0, 0, 1)));
  const U = new Int32Array(8), T = new Int32Array(8), S = new Int32Array(8), W = new Int32Array(64);
  for (let i = 0; i < 8; i++) U[i] = T[i] = u1[4 * i] << 24 | u1[4 * i + 1] << 16 | u1[4 * i + 2] << 8 | u1[4 * i + 3];
  for (let n = 1; n < iter; n++) {
    W.fill(0); W.set(U); W[8] = 0x80000000; W[15] = 768; S.set(Hi); shaW(S, W);
    W.fill(0); W.set(S); W[8] = 0x80000000; W[15] = 768; U.set(Ho); shaW(U, W);
    for (let i = 0; i < 8; i++) T[i] ^= U[i];
  }
  const out = new Uint8Array(32); for (let i = 0; i < 8; i++) { out[4 * i] = T[i] >>> 24; out[4 * i + 1] = T[i] >>> 16 & 255; out[4 * i + 2] = T[i] >>> 8 & 255; out[4 * i + 3] = T[i] & 255; }
  return out;
}
// ---- AES-256 y GCM (lo justo para cifrar unos pocos KB) ----
let AES_SB = null;
function aesTablas() {
  if (AES_SB) return AES_SB; const sb = new Uint8Array(256), ex = new Uint8Array(256), lg = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { ex[i] = x; lg[x] = i; x ^= (x << 1) ^ (x & 0x80 ? 0x11b : 0); x &= 255; }
  for (let i = 0; i < 256; i++) { let q = i ? ex[(255 - lg[i]) % 255] : 0, s = q; for (let r = 0; r < 4; r++) { q = ((q << 1) | (q >>> 7)) & 255; s ^= q; } sb[i] = s ^ 0x63; }
  return (AES_SB = sb);
}
function aesExpandir(k) {   // 32 bytes → 240 bytes (15 claves de ronda)
  const sb = aesTablas(), w = new Uint8Array(240); w.set(k); let rc = 1;
  for (let i = 32; i < 240; i += 4) {
    let t = [w[i - 4], w[i - 3], w[i - 2], w[i - 1]];
    if (i % 32 === 0) { t = [sb[t[1]] ^ rc, sb[t[2]], sb[t[3]], sb[t[0]]]; rc = (rc << 1) ^ (rc & 0x80 ? 0x11b : 0); }
    else if (i % 32 === 16) t = t.map((x) => sb[x]);
    for (let j = 0; j < 4; j++) w[i + j] = w[i + j - 32] ^ t[j];
  }
  return w;
}
const xt = (x) => ((x << 1) ^ (x & 0x80 ? 0x1b : 0)) & 255;
function aesBloque(w, inp) {
  const sb = aesTablas(), s = new Uint8Array(16); for (let i = 0; i < 16; i++) s[i] = inp[i] ^ w[i];
  for (let r = 1; r <= 14; r++) {
    const t = new Uint8Array(16);
    for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) t[4 * c + f] = sb[s[4 * ((c + f) % 4) + f]];   // SubBytes + ShiftRows
    if (r < 14) for (let c = 0; c < 4; c++) { const a0 = t[4 * c], a1 = t[4 * c + 1], a2 = t[4 * c + 2], a3 = t[4 * c + 3], x = a0 ^ a1 ^ a2 ^ a3;
      t[4 * c] ^= x ^ xt(a0 ^ a1); t[4 * c + 1] ^= x ^ xt(a1 ^ a2); t[4 * c + 2] ^= x ^ xt(a2 ^ a3); t[4 * c + 3] ^= x ^ xt(a3 ^ a0); }
    for (let i = 0; i < 16; i++) s[i] = t[i] ^ w[16 * r + i];
  }
  return s;
}
function gmul(X, Y) {
  const Z = new Uint8Array(16), V = Uint8Array.from(Y);
  for (let i = 0; i < 128; i++) {
    if (X[i >> 3] & (0x80 >> (i & 7))) for (let j = 0; j < 16; j++) Z[j] ^= V[j];
    const lsb = V[15] & 1; for (let j = 15; j > 0; j--) V[j] = (V[j] >>> 1) | ((V[j - 1] & 1) << 7); V[0] >>>= 1; if (lsb) V[0] ^= 0xe1;
  }
  return Z;
}
function gcm(clave, iv, datos) {   // → {sal: datos XOR flujo, tag(datos cifrados)} — el mismo para cifrar y descifrar
  const w = aesExpandir(clave), H = aesBloque(w, new Uint8Array(16)), J = new Uint8Array(16); J.set(iv); J[15] = 1;
  const sal = new Uint8Array(datos.length), ctr = Uint8Array.from(J);
  for (let o = 0; o < datos.length; o += 16) {
    for (let i = 15; i >= 12; i--) { ctr[i] = (ctr[i] + 1) & 255; if (ctr[i]) break; }
    const ks = aesBloque(w, ctr); for (let i = 0; i < 16 && o + i < datos.length; i++) sal[o + i] = datos[o + i] ^ ks[i];
  }
  const tag = (C) => { let Y = new Uint8Array(16);
    for (let o = 0; o < C.length; o += 16) { const b = new Uint8Array(16); b.set(C.subarray(o, Math.min(o + 16, C.length))); for (let i = 0; i < 16; i++) Y[i] ^= b[i]; Y = gmul(Y, H); }
    const L = new Uint8Array(16), bits = C.length * 8; L[12] = bits >>> 24 & 255; L[13] = bits >>> 16 & 255; L[14] = bits >>> 8 & 255; L[15] = bits & 255; L[11] = Math.floor(bits / 2 ** 32) & 255;
    for (let i = 0; i < 16; i++) Y[i] ^= L[i]; Y = gmul(Y, H); const E = aesBloque(w, J); for (let i = 0; i < 16; i++) Y[i] ^= E[i]; return Y; };
  return {sal, tag};
}
const b64 = (b) => { const s = b64url(b).replace(/-/g, "+").replace(/_/g, "/"); return s + "=".repeat((4 - s.length % 4) % 4); };
function deUtf8(b) { let s = ""; for (let i = 0; i < b.length;) { const c = b[i++];
  if (c < 0x80) s += String.fromCharCode(c);
  else if (c < 0xe0) s += String.fromCharCode((c & 31) << 6 | b[i++] & 63);
  else if (c < 0xf0) { s += String.fromCharCode((c & 15) << 12 | (b[i++] & 63) << 6 | b[i++] & 63); }
  else { const p = ((c & 7) << 18 | (b[i++] & 63) << 12 | (b[i++] & 63) << 6 | b[i++] & 63) - 0x10000; s += String.fromCharCode(0xd800 + (p >> 10), 0xdc00 + (p & 1023)); } }
  return s; }
const deHex = (s) => Uint8Array.from((String(s).match(/../g) || []).map((x) => parseInt(x, 16)));
// texto del buzón: "1." + base64(iv 12 bytes ‖ cifrado ‖ tag 16 bytes)
function hogarCifrar(claveHex, obj, ivBytes) {
  const iv = ivBytes.slice(0, 12), {sal, tag} = gcm(deHex(claveHex), iv, utf8(JSON.stringify(obj)));
  const t = tag(sal); return "1." + b64(unir(iv, sal, t));
}
function hogarDescifrar(claveHex, texto) {
  if (typeof texto !== "string" || !texto.startsWith("1.")) return null;
  const b = b64dec(texto.slice(2)); if (b.length < 29) return null;
  const iv = b.slice(0, 12), C = b.slice(12, b.length - 16), t = b.slice(b.length - 16), {sal, tag} = gcm(deHex(claveHex), iv, C);
  const t2 = tag(C); let dif = 0; for (let i = 0; i < 16; i++) dif |= t[i] ^ t2[i]; if (dif) return null;
  try { return JSON.parse(deUtf8(sal)); } catch (e) { return null; }
}
// ---- código y claves ----
const hogarNormal = (s) => String(s || "").toUpperCase().replace(/[\s\-·.]/g, "");
const hogarValido = (s) => { const c = hogarNormal(s); return c.length === 8 && [...c].every((x) => HOGAR_ALFA.includes(x)); };
const hogarBonito = (c) => c.slice(0, 4) + "-" + c.slice(4);
function hogarCodigoNuevo(azar) {   // azar: texto aleatorio (dos UUID del iPhone) → 8 letras de 32 (40 bits)
  const h = sha256(utf8(String(azar))); let s = "";
  for (let i = 0; i < 8; i++) { const bit = i * 5, v = ((h[bit >> 3] << 8 | h[(bit >> 3) + 1]) >>> (11 - (bit & 7))) & 31; s += HOGAR_ALFA[v]; }
  return s;
}
function hogarDerivar(codigo, iter) {
  const m = pbkdf2(utf8(hogarNormal(codigo)), utf8(HOGAR_SAL), iter || HOGAR_ITER);
  return {clave: hex(hmac(m, utf8("clave"))), A: hex(hmac(m, utf8("caja A"))), B: hex(hmac(m, utf8("caja B")))};
}
// ---- el anfitrión: red, llavero y azar (Scriptable de verdad; las pruebas pasan uno simulado) ----
function hogarHost() {
  const LL = INST.llavero + "_hogar";
  return {
    async http(metodo, url, cuerpo, seg) {
      const req = new Request(url); req.method = metodo; req.timeoutInterval = seg || 8; req.headers = {"Content-Type": "application/json"};
      if (cuerpo != null) req.body = cuerpo;
      try { const texto = await req.loadString(); return {status: (req.response || {}).statusCode || 0, texto}; } catch (e) { return {status: 0, texto: String(e && e.message || e)}; }
    },
    llavero: {leer: () => Keychain.contains(LL) ? Keychain.get(LL) : null, guardar: (s) => Keychain.set(LL, s), borrar: () => { if (Keychain.contains(LL)) Keychain.remove(LL); }},
    azar: () => UUID.string() + UUID.string(),
  };
}
const hogarLlave = (H) => { try { const x = JSON.parse(H.llavero.leer() || "null"); return x && x.clave && x.mio && x.suyo ? x : null; } catch (e) { return null; } };
const hogarGuardaLlave = (H, x) => H.llavero.guardar(JSON.stringify(x));
const hogarIv = (H) => sha256(utf8(H.azar() + Date.now())).slice(0, 12);
// lo que se sube: {v, compartir, nombre, moneda, meses: {"aaaa-mm": {gastos, variables, fijos, ingresos, saldo}}} (redondeado al euro)
// r27 C2 · reglas 29 y 47: los ajustes a mano de la conjunta ([huella de 16, ajuste, valor, hora]); nada más pasa
const AJ_CO1 = {cat: (v) => v === null || (typeof v === "string" && v.length <= 60 && !/[<>]/.test(v)), tipo: (v) => v === null || ["gasto", "fijo", "fuera", "neteo", "ingreso"].includes(v),
  reemb: (v) => v === 0 || v === 1, mes: (v) => v === null || (typeof v === "string" && /^\d{4}-\d\d$/.test(v))};
function marcasValidas(l) { if (!Array.isArray(l)) return {};
  const ok = l.filter((x) => Array.isArray(x) && x.length === 4 && /^[0-9a-f]{16}$/.test(x[0]) && AJ_CO1[x[1]] && AJ_CO1[x[1]](x[2]) && typeof x[3] === "number" && isFinite(x[3])).slice(-500);
  return ok.length ? {marcas: ok.map((x) => [x[0], x[1], x[2], Math.round(x[3])])} : {}; }
// r38 · objetivos del hogar: propuestas y aprobaciones (nunca cifras de movimientos). [{id, p, pt, pr, ok, v, vt}]; p/v = {tipo, modo, importe, desde, hasta, term} o null
const OBJ38 = true;
function objValidos38(l) {
  if (!OBJ38 || !Array.isArray(l)) return {};
  const mm = (x) => typeof x === "string" && /^\d{4}-\d\d$/.test(x), ts = (x) => typeof x === "number" && isFinite(x) && x >= 0 ? Math.round(x) : 0;
  const def = (d) => d && typeof d === "object" && ["ahorro", "gasto", "ingresos"].includes(d.tipo) && typeof d.importe === "number" && d.importe > 0 && d.importe < 1e9 && mm(d.desde) && mm(d.hasta) && d.hasta >= d.desde
    ? {tipo: d.tipo, modo: d.modo === "max" ? "max" : "llegar", importe: Math.round(d.importe), desde: d.desde, hasta: d.hasta, term: d.term === "hasta" ? "hasta" : "dura"} : null;
  const ok = l.filter((x) => x && typeof x === "object" && typeof x.id === "string" && /^[a-z0-9]{4,24}$/.test(x.id)).slice(0, 30)
    .map((x) => ({id: x.id, p: def(x.p), pt: ts(x.pt), pr: x.pr === "B" ? "B" : "A", ok: ts(x.ok), v: def(x.v), vt: ts(x.vt)}));
  return ok.length ? {objetivos: ok} : {};
}
// r42 · el presupuesto de la cuenta conjunta, compartido (propuesta y aprobación); solo números
const PC42B = true;
function pcValido42(x) { if (!PC42B || !x || typeof x !== "object") return {}; const n = (v) => typeof v === "number" && isFinite(v) && v >= 0 && v < 1e13 ? Math.round(v) : 0;
  return {pc42: {desde: n(x.desde), base: n(x.base), p: n(x.p), pt: n(x.pt), pr: x.pr === "B" ? "B" : "A", ok: n(x.ok), v: n(x.v), vt: n(x.vt)}}; }
// r42b · cada móvil dice qué versión de Hogar entiende («hv»: 42 = objetivos y presupuesto compartido); un móvil sin «hv» es de antes
const HV42B = true;
const hvValido42b = (x) => HV42B && typeof x === "number" && isFinite(x) && x > 0 && x < 1000 ? {hv: Math.round(x)} : {};
// r44 · el límite personal de cada uno (solo el número, por mes), para Mes › Hogar
const LIM44B = true;
function limValido44(x) { if (!LIM44B || !x || typeof x !== "object" || Array.isArray(x)) return {}; const o = {};
  for (const [k, v] of Object.entries(x).slice(0, 6)) if (/^\d{4}-\d\d$/.test(k) && typeof v === "number" && isFinite(v) && v > 0 && v < 1e9) o[k] = Math.round(v);
  return Object.keys(o).length ? {lim44: o} : {}; }
// r53 · la conjunta en los dos móviles: huellas, clasificación y los movimientos de la conjunta que le faltan al otro (nunca lo personal)
const C54B = true;
const C53B = true;
function c53Valido53(x) {
  if (!C53B || !x || typeof x !== "object" || Array.isArray(x)) return {};
  const hk = (v) => typeof v === "string" && /^[0-9a-f]{16}(#\d{1,3})?$/.test(v), mm = (v) => typeof v === "string" && /^\d{4}-\d\d$/.test(v), tx = (v, n) => typeof v === "string" && v.length <= n && !/[<>]/.test(v);
  const num = (v) => typeof v === "number" && isFinite(v) && v >= 0 && v < 1e15;
  const h = (Array.isArray(x.h) ? x.h : []).filter(hk).slice(-600);
  const e = (Array.isArray(x.e) ? x.e : []).filter((y) => Array.isArray(y) && y.length === 7 && hk(y[0]) && (y[1] === null || tx(y[1], 60)) && (y[2] === null || ["gasto", "fijo", "fuera", "neteo", "ingreso"].includes(y[2])) && (y[3] === null || mm(y[3])) && num(y[4]) && num(y[5]) && num(y[6]))
    .slice(-600).map((y) => [y[0], y[1], y[2], y[3], Math.round(y[4]), Math.round(y[5]), Math.round(y[6])]);
  const m = (Array.isArray(x.m) ? x.m : []).filter((y) => Array.isArray(y) && y.length === 9 && hk(y[0]) && typeof y[1] === "string" && /^\d{4}-\d\d-\d\d$/.test(y[1]) && mm(y[2]) && num(y[3]) && y[3] < 1e8 && (y[4] === "D" || y[4] === "C")
    && typeof y[5] === "string" && /^[A-Z]{3}$/.test(y[5]) && tx(y[6], 120) && (y[7] === null || tx(y[7], 60)) && (y[8] === null || tx(y[8], 12))).slice(-300);
  // r54 · n: el importe neto de un movimiento de la conjunta que A reparte o descuenta (solo A → B)
  const n = C54B ? (Array.isArray(x.n) ? x.n : []).filter((y) => Array.isArray(y) && y.length === 2 && hk(y[0]) && typeof y[1] === "number" && isFinite(y[1]) && Math.abs(y[1]) < 1e8).slice(-600) : [];
  return h.length || e.length || m.length || n.length ? {c53: {h, e, m, ...(n.length ? {n} : {})}} : {};
}
function hogarPaquete(p) {
  const meses = {}; for (const mm of Object.keys((p && p.meses) || {}).filter((k) => /^\d{4}-\d\d$/.test(k)).sort()) { const x = p.meses[mm] || {}, o = {};
    for (const k of ["gastos", "variables", "fijos", "ingresos", "saldo"]) if (typeof x[k] === "number" && isFinite(x[k])) o[k] = C54B ? Math.round(x[k] * 100) / 100 : Math.round(x[k]);
    meses[mm] = o; }
  // r27 C · PK-1 (regla 17): el color que cada uno elige para Hogar viaja con sus totales (un móvil de antes no lo manda ni lo lee)
  const color = p && ["azul", "rosa", "turquesa"].includes(p.color) ? {color: p.color, ...(COLOR30 && typeof p.color_fijo === "boolean" ? {color_fijo: p.color_fijo, color_ts: +p.color_ts || 0} : {})} : {};
  return {v: 1, compartir: true, nombre: String((p && p.nombre) || "").slice(0, 40), moneda: (p && p.moneda) || "EUR", meses, ...color, ...marcasValidas(p && p.marcas), ...objValidos38(p && p.objetivos), ...pcValido42(p && p.pc42), ...hvValido42b(p && p.hv), ...limValido44(p && p.lim44), ...c53Valido53(p && p.c53), ...(C54B && p && p.manda54 === true ? {manda54: true} : {}), ...extra57(p)};
}
const huella = (o) => hex(sha256(utf8(JSON.stringify(o)))).slice(0, 32);
// r57 · Proyección › Hogar (la estimación de cada uno y la de la conjunta), los previstos de la conjunta y la hora de bancos del otro
const C57B = true;
const ct57b = (v) => Math.round(v * 100) / 100, MM57 = /^\d{4}-\d\d$/;
function proyValida57(x, n) {
  if (!x || typeof x !== "object" || typeof x.mh !== "string" || !MM57.test(x.mh) || !x.f || typeof x.f !== "object" || Array.isArray(x.f)) return null;
  const f = {}; for (const [k, v] of Object.entries(x.f).slice(0, 40)) if (MM57.test(k) && Array.isArray(v) && v.length === n && v.every((y) => typeof y === "number" && isFinite(y) && Math.abs(y) < 1e9)) f[k] = v.map(ct57b);
  return Object.keys(f).length ? {mh: x.mh, f} : null;
}
function vieneValido57(x) {
  if (!x || typeof x !== "object" || !Array.isArray(x.l)) return null;
  const tx = (v, n) => typeof v === "string" && v.length > 0 && v.length <= n && !/[<>]/.test(v), mm = (v) => typeof v === "string" && MM57.test(v);
  const me = (v) => typeof v === "string" && /^(\d{4}-)?\d\d$/.test(v), imp = (v) => typeof v === "number" && isFinite(v) && v >= 0 && v < 1e9, fr = (v) => ["mes", "año", "una"].includes(v);
  const tr = (t) => t && typeof t === "object" && imp(t.importe) && fr(t.freq || "mes") && (t.desde == null || mm(t.desde)) && (t.hasta == null || mm(t.hasta)) && (t.mes == null || me(t.mes))
    ? {importe: ct57b(t.importe), freq: t.freq || "mes", desde: t.desde || null, hasta: t.hasta || null, mes: t.mes || null} : null;
  const l = x.l.filter((v) => v && typeof v === "object" && tx(v.id, 160)).slice(0, 60).map((v) => { const o = {id: v.id};
    if (tx(v.nombre, 60)) o.nombre = v.nombre; if (v.tipo === "ingreso" || v.tipo === "gasto") o.tipo = v.tipo;
    if (v.off) o.off = 1; if (v.conj) o.conj = 1; if (v.neto) o.neto = 1;
    if (imp(v.importe)) o.importe = ct57b(v.importe); if (fr(v.freq)) o.freq = v.freq; if (me(v.mes)) o.mes = v.mes; if (mm(v.desde)) o.desde = v.desde; if (mm(v.hasta)) o.hasta = v.hasta;
    if (Array.isArray(v.tramos)) o.tramos = v.tramos.map(tr).filter(Boolean).slice(0, 24);
    return o; });
  return {k: (Array.isArray(x.k) ? x.k : []).filter((v) => tx(v, 160)).slice(0, 200), l};
}
function extra57(p) {
  if (!C57B || !p || typeof p !== "object") return {};
  const o = {}, a = proyValida57(p.p57, 3), c = proyValida57(p.c57, 2), v = vieneValido57(p.v57);
  if (a) o.p57 = a; if (c) o.c57 = c; if (v) o.v57 = v;
  if (typeof p.ab57 === "number" && isFinite(p.ab57) && p.ab57 > 0 && p.ab57 < 1e13) o.ab57 = Math.round(p.ab57);
  return o;
}
// r57 · 2: los fallos al subir (también los del widget) van a registro_errores.txt
const FALLOS57 = [];
async function hogarPut(H, ll, obj) {
  const r = await H.http("PUT", HOGAR_URL + ll.mio, JSON.stringify({data: hogarCifrar(ll.clave, obj, hogarIv(H))}), 8);
  if (C57B && r.status !== 200) FALLOS57.push("Hogar: no se ha podido subir tu paquete (" + (r.status ? "HTTP " + r.status : "sin conexión") + ")");
  return r.status === 200;
}
// sube tus totales (si los compartes y han cambiado). paquete: {nombre, moneda, meses}; sin paquete, los últimos guardados
async function hogarSubir(fs, H, paquete, forzar) {
  const ll = hogarLlave(H), yo = fs.leer(HOGAR_R.yo, {}) || {};
  if (paquete) { yo.mio = hogarPaquete(paquete); fs.escribir(HOGAR_R.yo, yo); }
  if (!ll || ll.compartir === false || !yo.mio) return {subido: false, motivo: !ll ? "sin_vinculo" : "no_comparte"};
  const h = huella(yo.mio); if (!forzar && yo.huella === h && !(C57B && Date.now() - (+yo.subido || 0) >= 36e5)) return {subido: false, motivo: "igual"};   // r57 · 2: sin cambios, cada hora
  const ok = await hogarPut(H, ll, Object.assign({}, yo.mio, {hecho: Date.now()}));
  if (ok) { const y2 = fs.leer(HOGAR_R.yo, {}) || {}; y2.huella = h; y2.subido = Date.now(); fs.escribir(HOGAR_R.yo, y2); }
  return {subido: ok, motivo: ok ? "ok" : "red"};
}
// r26 · D-2: un aviso por cada cambio del hogar (se une, pausa, vuelve a compartir, desvincula), para los dos. Se guarda el último en
// Gastos/banco/hogar.json › aviso = {id, tipo, propio, nombre, ts, ses0?, visto?, ses?}. La app lo enseña en Evolución la siguiente vez que
// se abre después del cambio (lo que haces tú, a partir de la sesión siguiente: ses0), y deja de salir cuando ya se ha visto y la app se
// cierra (otra sesión), o a las 24 h de verlo. Nunca vuelve a salir por el mismo cambio.
function hogarAviso(yo, tipo, propio, nombre, ses) {
  yo.aviso = {id: tipo + ":" + Date.now(), tipo, propio: !!propio, nombre: nombre || "", ts: Date.now(), ...(propio && ses ? {ses0: String(ses)} : {})};
}
function hogarAvisoVivo(fs, yo, ses) {
  const a = yo.aviso; if (!a) return null;
  if (a.visto && (Date.now() - a.visto > 864e5 || (ses && a.ses && a.ses !== String(ses)))) { delete yo.aviso; fs.escribir(HOGAR_R.yo, yo); return null; }
  if (a.ses0 && ses && a.ses0 === String(ses)) return null;   // lo acabas de hacer tú: sale la próxima vez que abras la app
  return {id: a.id, tipo: a.tipo, propio: !!a.propio, nombre: a.nombre || ""};
}
function hogarAvisoVisto(fs, id, ses) {
  const yo = fs.leer(HOGAR_R.yo, {}) || {}, a = yo.aviso; if (!a || a.id !== id || a.visto) return {ok: !!a};
  a.visto = Date.now(); a.ses = String(ses || ""); fs.escribir(HOGAR_R.yo, yo); return {ok: true};
}
// lee el buzón de la pareja (con poco tiempo: nunca se espera por esto) y deja hogar_pareja.json al día
//   → {estado: "ok" | "esperando" | "pausado" | "pausa_mia" | "desvinculado" | "red" | "sin_vinculo", hogar (lo que debe ver la app), cambio}
// r26 · D-1: la pausa es para los dos: si tú no compartes, tampoco se guarda (ni se ve) lo de tu pareja.
// r26 · D-7: si tu pareja ha desvinculado (su buzón ya no existe), este móvil se desvincula solo: se borra tu buzón, el llavero y lo
// guardado, y queda apuntado quién y cuándo (hogar.json › desvinculo) para decirlo en Ajustes › Hogar.
async function hogarLeer(fs, H, seg) {
  const ll = hogarLlave(H); if (!ll) return {estado: "sin_vinculo", hogar: null, cambio: false};
  const antes = fs.leer(HOGAR_R.pareja, null), yo = fs.leer(HOGAR_R.yo, {}) || {};
  const r = await H.http("GET", HOGAR_URL + ll.suyo, null, seg || 3);
  const pon = (x) => { if (x) fs.escribir(HOGAR_R.pareja, x); else fs.borrar(HOGAR_R.pareja); return {cambio: JSON.stringify(antes) !== JSON.stringify(x || null), hogar: x}; };
  if (r.status === 404) {
    if (ll.visto) {
      const nombre = yo.pareja_nombre || (antes && antes.nombre) || "";
      await H.http("DELETE", HOGAR_URL + ll.mio, null, seg || 3);
      H.llavero.borrar();
      const y2 = {desvinculo: {nombre, ts: Date.now()}}; hogarAviso(y2, "desvinculo", false, nombre); fs.escribir(HOGAR_R.yo, y2);
      return Object.assign({estado: "desvinculado"}, pon(null));
    }
    if (yo.pareja_estado !== "esperando") { yo.pareja_estado = "esperando"; fs.escribir(HOGAR_R.yo, yo); }
    return Object.assign({estado: "esperando"}, pon(null));
  }
  let d = null; try { d = JSON.parse(r.texto || "null"); } catch (e) {}
  if (r.status !== 200 || !d || typeof d.data !== "string") return {estado: "red", hogar: antes, cambio: false};
  const p = hogarDescifrar(ll.clave, d.data);
  if (!p) return {estado: "red", hogar: antes, cambio: false};
  if (p.nombre) yo.pareja_nombre = p.nombre;
  if (!ll.visto) { ll.visto = true; hogarGuardaLlave(H, ll); if (ll.rol === "A") hogarAviso(yo, "unio", false, yo.pareja_nombre); }
  if (p.compartir === false) {
    if (yo.pareja_estado !== "pausado") { if (yo.pareja_estado === "ok") hogarAviso(yo, "pausa", false, yo.pareja_nombre); yo.pareja_estado = "pausado"; }
    fs.escribir(HOGAR_R.yo, yo); return Object.assign({estado: "pausado"}, pon(null));
  }
  if (yo.pareja_estado === "pausado") hogarAviso(yo, "vuelve", false, yo.pareja_nombre);
  yo.pareja_estado = "ok"; fs.escribir(HOGAR_R.yo, yo);
  if (ll.compartir === false) return Object.assign({estado: "pausa_mia"}, pon(null));
  const x = {nombre: p.nombre || "", moneda: p.moneda || "EUR", meses: p.meses || {}, ts: d.ts || null, leido: Date.now(),
    ...(["azul", "rosa", "turquesa"].includes(p.color) ? {color: p.color, ...colorFijo30(p)} : {}), ...marcasValidas(p.marcas), ...objValidos38(p.objetivos), ...pcValido42(p.pc42), ...hvValido42b(p.hv), ...limValido44(p.lim44), ...c53Valido53(p.c53), ...(C54B && p.manda54 === true ? {manda54: true} : {}), ...extra57(p)};   // r27 C · PK-1: el color de la pareja (si lo manda)
  fs.escribir(HOGAR_R.pareja, x);
  const sinL = (o) => o ? JSON.stringify(Object.assign({}, o, {leido: 0})) : "";
  return {estado: "ok", hogar: x, cambio: sinL(antes) !== sinL(x)};
}
// para la app (sin red): en qué punto está el vínculo. El código solo se enseña mientras la pareja aún no lo ha usado.
// ses: la sesión de la app (una por cada vez que se abre), para los avisos de D-2
function hogarEstado(fs, H, ses) {
  const ll = hogarLlave(H), yo = fs.leer(HOGAR_R.yo, {}) || {}, par = fs.leer(HOGAR_R.pareja, null);
  const aviso = hogarAvisoVivo(fs, yo, ses), mas = Object.assign(aviso ? {aviso} : {}, ses ? {ses: String(ses)} : {});
  if (!ll) return Object.assign({vinculado: false}, yo.desvinculo ? {desvinculo: yo.desvinculo} : {}, mas);
  const esperando = !ll.visto;
  return Object.assign({vinculado: true, rol: ll.rol, compartir: ll.compartir !== false, esperando, codigo: esperando && ll.rol === "A" ? hogarBonito(ll.codigo) : null,
    pareja: yo.pareja_nombre || (par && par.nombre) || "", estado: esperando ? "esperando" : yo.pareja_estado || "ok", ts: par && par.ts || null, leido: par && par.leido || null, subido: yo.subido || null}, mas);
}
// dv: el código y sus claves, ya calculados en la app (crypto.subtle del WebView: en Scriptable, sin JIT, las 100.000 vueltas
// tardarían segundos). Sin dv (pruebas), se calculan aquí
const hogarDv = (dv, codigo) => dv && hogarValido(dv.codigo) && (!codigo || hogarNormal(codigo) === hogarNormal(dv.codigo)) && [dv.clave, dv.A, dv.B].every((x) => /^[0-9a-f]{64}$/.test(x || ""))
  ? {codigo: hogarNormal(dv.codigo), clave: dv.clave, A: dv.A, B: dv.B} : null;
async function hogarCrear(fs, H, paquete, dv) {
  if (hogarLlave(H)) return {ok: false, motivo: "ya"};
  const d0 = hogarDv(dv), codigo = d0 ? d0.codigo : hogarCodigoNuevo(H.azar()), k = d0 || hogarDerivar(codigo);
  hogarGuardaLlave(H, {v: 1, codigo, rol: "A", clave: k.clave, mio: k.A, suyo: k.B, compartir: true, visto: false, desde: Date.now()});
  const previo = fs.leer(HOGAR_R.yo, null), yo = {}; if (paquete) yo.mio = hogarPaquete(paquete); fs.escribir(HOGAR_R.yo, yo);
  // el buzón tiene que existir ya: así, quien escriba el código sabe al momento si es bueno. Sin red, no se queda a medias
  const ok = yo.mio ? (await hogarSubir(fs, H, null, true)).subido : await hogarPut(H, hogarLlave(H), {v: 1, compartir: true, nombre: "", moneda: "EUR", meses: {}});
  if (!ok) { H.llavero.borrar(); if (previo) fs.escribir(HOGAR_R.yo, previo); else fs.borrar(HOGAR_R.yo); return {ok: false, motivo: "red"}; }
  return {ok: true, codigo: hogarBonito(codigo)};
}
async function hogarUnir(fs, H, codigo, paquete, dv, ses) {
  if (hogarLlave(H)) return {ok: false, motivo: "ya"};
  if (!hogarValido(codigo)) return {ok: false, motivo: "codigo"};
  const c = hogarNormal(codigo), k = hogarDv(dv, c) || hogarDerivar(c);
  const r = await H.http("GET", HOGAR_URL + k.A, null, 8);
  if (r.status === 404) return {ok: false, motivo: "codigo"};
  let d = null; try { d = JSON.parse(r.texto || "null"); } catch (e) {}
  if (r.status !== 200 || !d) return {ok: false, motivo: "red"};
  const p = hogarDescifrar(k.clave, d.data); if (!p) return {ok: false, motivo: "codigo"};
  hogarGuardaLlave(H, {v: 1, codigo: c, rol: "B", clave: k.clave, mio: k.B, suyo: k.A, compartir: true, visto: true, desde: Date.now()});
  const yo = {pareja_nombre: p.nombre || "", pareja_estado: p.compartir === false ? "pausado" : "ok"}; if (paquete) yo.mio = hogarPaquete(paquete);
  hogarAviso(yo, "unio", true, yo.pareja_nombre, ses); fs.escribir(HOGAR_R.yo, yo);
  if (p.compartir !== false) fs.escribir(HOGAR_R.pareja, {nombre: p.nombre || "", moneda: p.moneda || "EUR", meses: p.meses || {}, ts: d.ts || null, leido: Date.now(),
    ...(["azul", "rosa", "turquesa"].includes(p.color) ? {color: p.color, ...colorFijo30(p)} : {}), ...marcasValidas(p.marcas)});   // r27 C · PK-1
  if (yo.mio) await hogarSubir(fs, H, null, true); else await hogarPut(H, hogarLlave(H), {v: 1, compartir: true, nombre: "", moneda: "EUR", meses: {}});
  return {ok: true, pareja: p.nombre || ""};
}
// r26 · D-1: al pausar, ninguno de los dos ve el hogar: se sube «no comparto» y se borra lo guardado de la pareja. Al volver, se suben
// tus totales y se lee lo suyo en el momento
async function hogarCompartir(fs, H, on, ses) {
  const ll = hogarLlave(H); if (!ll) return {ok: false};
  const era = ll.compartir !== false; ll.compartir = !!on; hogarGuardaLlave(H, ll);
  const yo = fs.leer(HOGAR_R.yo, {}) || {}; delete yo.huella;
  if (era !== !!on) hogarAviso(yo, on ? "vuelve" : "pausa", true, yo.pareja_nombre, ses);
  fs.escribir(HOGAR_R.yo, yo);
  if (!on) { fs.borrar(HOGAR_R.pareja); const ok = await hogarPut(H, ll, {v: 1, compartir: false, nombre: (yo.mio || {}).nombre || "", moneda: (yo.mio || {}).moneda || "EUR", meses: {}}); return {ok: true, subido: ok, hogar: null}; }
  const s = await hogarSubir(fs, H, null, true), l = await hogarLeer(fs, H, 3);
  return {ok: true, subido: s.subido, hogar: l.hogar || null};
}
async function hogarDesvincular(fs, H, ses) {
  const ll = hogarLlave(H), yo = fs.leer(HOGAR_R.yo, {}) || {};
  let borrado = true; if (ll) { const r = await H.http("DELETE", HOGAR_URL + ll.mio, null, 8); borrado = r.status === 200; }
  H.llavero.borrar(); fs.borrar(HOGAR_R.pareja);
  // (si ya habías vinculado con alguien, queda el aviso de D-2 para la próxima vez que abras la app; cancelar un código sin usar no avisa)
  if (ll && ll.visto) { const y2 = {}; hogarAviso(y2, "desvinculo", true, yo.pareja_nombre, ses); fs.escribir(HOGAR_R.yo, y2); } else fs.borrar(HOGAR_R.yo);
  return {ok: true, borrado};
}
// ---- el widget: tus totales del mes en curso (mismas reglas que calcular y que la app) ----
function hogarMesBanco(datos, aj, ahora) {
  const SIGNO = {gasto: 1, fijo: 1, neteo: -1, ingreso: 0, fuera: 0, empresa: 0}, TIPOS = {cargo: ["gasto", "fijo", "fuera", "empresa"], abono: ["ingreso", "neteo", "fuera", "empresa"]};
  const hoy = ahora || new Date(), mes = iso(hoy).slice(0, 7), cambios = aj.cambios || {}, conv = convertidor(datos, aj.moneda || "EUR");
  const bancoDe = {}; for (const c of datos.cuentas || []) bancoDe[c.id] = c.banco;
  const fc = Object.keys(aj.fijo_comercio || {});
  let vari = 0, fij = 0, ing = 0;
  for (const m0 of datos.movimientos || []) {
    if (((aj.mes_mov || {})[m0.id] || m0.mes) !== mes || m0.grupo === "conjunta") continue;
    const eur = conv(m0), abono = m0.signo === "C", vale = (t) => TIPOS[abono ? "abono" : "cargo"].includes(t);
    const rev = (bancoDe[m0.cid] || "") === "Revolut" && /revpoints|spare change|round[- ]?up/i.test(m0.concepto || "");
    const auto = rev ? "fuera" : !abono && m0.auto === "gasto" && fc.some((k) => normaliza(m0.concepto).includes(k)) ? "fijo" : vale(m0.auto) ? m0.auto : abono ? "ingreso" : "gasto";
    let c = cambios[m0.id]; c = c && vale(c) && (c !== "empresa" || aj.empresa_on) ? c : auto;
    const ra = m0.importe ? eur / Math.abs(m0.importe) : 1, rep = (aj.reparto || {})[m0.id], cob = (aj.cobro || {})[m0.id];
    let e = eur;
    if (c === "gasto" && rep) e -= Math.min(rep.deudas.reduce((x, d) => x + (+d.v || 0), 0), Math.abs(m0.importe)) * ra;
    else if (cob && abono) e -= Math.min(+cob.v || 0, Math.abs(m0.importe)) * ra;
    if (c === "fijo") fij += e; else vari += SIGNO[c] * e;
    if (c === "ingreso" && abono) ing += eur;
  }
  const mon = aj.moneda || "EUR", tasas = Object.assign({EUR: 1}, datos.cambios || {}), b = tasas[mon] || 1;
  let saldo = 0, haySaldo = false;
  for (const c of datos.cuentas || []) { if (c.conjunta || !c.saldo) continue; const v = c.saldo.importe * ((tasas[c.saldo.divisa || c.divisa] || 1) / b); if (isFinite(v)) { saldo += Math.max(0, v); haySaldo = true; } }
  if (vari < 0) vari = 0;
  return {[mes]: Object.assign({gastos: vari + fij, variables: vari, fijos: fij, ingresos: ing}, haySaldo ? {saldo} : {})};
}
// en el widget, al refrescarse: si han llegado movimientos, el mes en curso se recalcula y se sube; y se lee lo de la pareja
async function hogarWidget(opc) {
  const H = (opc && opc.H) || hogarHost(); if (!hogarLlave(H)) return {estado: "sin_vinculo"};
  const fs = (opc && opc.fs) || discoScriptable();
  const yo = fs.leer(HOGAR_R.yo, {}) || {}, tareas = [];
  if (opc && opc.nuevos && yo.mio) {
    const r = rutasDatos(fs), datos = fs.leer(r.movs, null), aj = fs.leer(r.aj, {}) || {};
    if (datos) { const mes = hogarMesBanco(datos, aj, opc.hoy); const p = Object.assign({}, yo.mio, {meses: Object.assign({}, yo.mio.meses, mes)});
      if (C57B && datos.actualizado) { const t = new Date(datos.actualizado).getTime(); if (isFinite(t) && t > 0) p.ab57 = t; }   // r57 · 3
      tareas.push(hogarSubir(fs, H, p)); }
  } else tareas.push(hogarSubir(fs, H, null));
  tareas.push(hogarLeer(fs, H, 3));
  const [s, l] = await Promise.all(tareas);
  if (C57B && FALLOS57.length && fs.anotar) { try { fs.anotar(FALLOS57.splice(0)); } catch (e) {} }
  return {subido: s.subido, estado: l.estado};
}
function discoScriptable() {
  const fm = FileManager.iCloud(), raiz = fm.documentsDirectory(), ruta = (r) => fm.joinPath(raiz, r);
  return {
    leer(r, d) { const x = ruta(r); if (!fm.fileExists(x)) return d; try { const o = JSON.parse(fm.readString(x)); return /(^|\/)movimientos\.json$/.test(x) ? conHora(fm, x, o) : o; } catch (e) { return d; } },
    escribir(r, datos) { const x = ruta(r), c = x.slice(0, x.lastIndexOf("/")); if (!fm.fileExists(c)) fm.createDirectory(c, true); fm.writeString(x, JSON.stringify(datos)); },
    borrar(r) { const x = ruta(r); if (fm.fileExists(x)) fm.remove(x); },
    existe(r) { return fm.fileExists(ruta(r)); },
    // r57 · 2: como Gastos.js (lo último arriba, máx. 300 líneas)
    anotar(lineas) { const x = ruta((INST.carpeta || "Gastos") + "/registro_errores.txt"), t = new Date().toISOString().replace("T", " ").slice(0, 16);
      const antes = fm.fileExists(x) ? fm.readString(x).split("\n") : []; fm.writeString(x, [...lineas.map((l) => t + "  " + l), ...antes].slice(0, 300).join("\n")); },
  };
}
// órdenes de la app: gastos://hogar?o=estado|crear|unir|compartir|desvincular|subir|leer
async function hogarOrden(fs, H, q) {
  const json = (x) => { try { return JSON.parse(x); } catch (e) { return null; } }, est = () => hogarEstado(fs, H, q.ses);
  if (!H) return {ok: false, motivo: "otro"};
  if (q.o === "estado") return est();
  if (q.o === "crear") { const r = await hogarCrear(fs, H, json(q.d), json(q.k)); return Object.assign(r, {estado: est()}); }
  if (q.o === "unir") { const r = await hogarUnir(fs, H, q.codigo, json(q.d), json(q.k), q.ses); return Object.assign(r, {estado: est(), hogar: fs.leer(HOGAR_R.pareja, null)}); }
  if (q.o === "compartir") { const r = await hogarCompartir(fs, H, q.on === "1", q.ses); return Object.assign(r, {estado: est()}); }
  if (q.o === "desvincular") { const r = await hogarDesvincular(fs, H, q.ses); return Object.assign(r, {estado: est()}); }
  if (q.o === "subir") return hogarSubir(fs, H, json(q.d));
  if (q.o === "leer") { const r = await hogarLeer(fs, H, 3); return Object.assign(r, {estado2: est()}); }
  if (q.o === "visto") return hogarAvisoVisto(fs, q.av, q.ses);   // r26 · D-2: el aviso ya se ha visto en Evolución
  return {ok: false, motivo: "otro"};
}
module.exports = {dic34, norm34, mcc34, cadena33, canalDe32: () => canal32(), fijarInstancia, instancia: () => Object.assign({}, INST), historicoSaldos, reconstruirSaldos, fotosDemo, opcWidget, PALETA_WIDGET, CAT_WIDGET, renovarCuentas, infoCuentas, reglasCat, migrarRevolut, completarHistorico, actualizar, construir, calcular, convertidor, clasificar, categoria, claveRSA, firmar, tokenJWT, sha256, b64url, utf8, hex,
  entornoScriptable, actualizarDesdeIphone, escribirSiCambia, bajarLoQueFalta, guardarMovs, conHora, textoTiempos, OTRO_EQUIPO, discoScriptable,
  modoInicio, limpiaAlta29, generarDemo, movimientosDemo, textoDiagnostico, incompletos, descargaCuenta, httpSimulado, entornoMemoria, simBancos, simClave, simCuentas, simFallo, uidDe, UUID_RE, atender, modoDe, rutasDatos, guardarWidgetFs, descargarSimulado,
  INST, RUTA, URL_PUENTE, leerVuelta, motivoEB, llamarEB, cuentasDeSesion, misBancos,
  hogarCifrar, hogarDescifrar, hogarDerivar, hogarCodigoNuevo, hogarValido, hogarNormal, hogarHost, hogarEstado, hogarCrear, hogarUnir, hogarSubir, hogarLeer, hogarCompartir, hogarDesvincular, hogarMesBanco, hogarWidget, hogarOrden, hogarPaquete, objValidos38, pcValido42, limValido44, pbkdf2, hmac, gcm, HOGAR_URL, HOGAR_R};
