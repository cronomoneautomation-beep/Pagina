/* ---------- Cronom: simulación del asistente de voz ---------- */
// Lo que dice está en voz/frases.js. Las grabaciones, si existen, en voz/grabada.js
const Cronom = (() => {
const PENDIENTES = {
  facturas: { nombre: "Registro de facturas", total: 48, unidad: "facturas", segundos: 9, duda: 29 },
  certificados: { nombre: "Envío de certificados", total: 12, unidad: "certificados", segundos: 5 },
  informe: { nombre: "Informe de ventas", total: 6, unidad: "archivos", segundos: 5 },
};
Object.values(PENDIENTES).forEach((t) => Object.assign(t, { hechas: 0, aparte: 0, estado: "pendiente" }));
const ESTADOS = { reposo: "EN ESPERA", pensando: "PENSANDO", hablando: "HABLANDO", confirmar: "TE ESCUCHO", trabajando: "TRABAJANDO" };
const TAREAS_IDS = Object.keys(PENDIENTES);

const orbe = $("#orbe");
const subtitulo = $("#subtitulo");
let activo = false, vozActiva = true, turno = 0, hablando = false, activa = null, espera = null, sonando = null;

/* Dibujo del orbe: reloj de 24 horas por fuera, un tramo por tarea y el anillo de voz */
const punto = (r, grados) => { const a = (grados - 90) * Math.PI / 180; return [200 + Math.cos(a) * r, 200 + Math.sin(a) * r].map((n) => n.toFixed(1)); };
const arco = (r, a, b) => `M${punto(r, a).join(" ")}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${punto(r, b).join(" ")}`;
function pintarHora() {
  const d = new Date(), g = (d.getHours() + d.getMinutes() / 60) * 15;
  let t = "";
  for (let i = 0; i < 24; i++) {
    const mayor = i % 6 === 0, [x, y] = punto(mayor ? 192 : 196, i * 15), [X, Y] = punto(203, i * 15);
    t += `<line class="${mayor ? "mayor" : ""}" x1="${x}" y1="${y}" x2="${X}" y2="${Y}"/>`;
    if (i % 3 === 0) { const [tx, ty] = punto(217, i * 15); t += `<text x="${tx}" y="${ty}">${String(i).padStart(2, "0")}</text>`; }
  }
  const [x, y] = punto(184, g), [X, Y] = punto(209, g);
  $("#r-dial").innerHTML = `${t}<line class="aguja" x1="${x}" y1="${y}" x2="${X}" y2="${Y}"/><circle cx="${X}" cy="${Y}" r="3.6"/>`;
}
const BARRAS = 72;
$("#r-voz").innerHTML = Array.from({ length: BARRAS }, (_, i) => `<line x1="200" y1="98" x2="200" y2="100" transform="rotate(${i * 5} 200 200)"/>`).join("");
const barras = $$("#r-voz line");
const niveles = new Array(BARRAS).fill(0);
let ondaViva = false;
function onda(t) {
  const m = orbe.dataset.modo;
  let quieta = true;
  barras.forEach((b, i) => {
    let meta = 0;
    if (m === "hablando") meta = 4 + 15 * Math.abs(Math.sin(t / 140 + i * 0.7)) * Math.abs(Math.sin(t / 410 + i * 0.13));
    else if (m === "pensando") { const d = Math.abs(((i * 5 - (t / 4) % 360 + 540) % 360) - 180); meta = d < 40 ? (40 - d) / 40 * 14 : 1; }
    niveles[i] += (meta - niveles[i]) * 0.25;
    if (niveles[i] > 0.3) quieta = false;
    b.setAttribute("y1", (98 - niveles[i]).toFixed(1));
  });
  if (!quieta || m === "hablando" || m === "pensando") requestAnimationFrame(onda); else ondaViva = false;
}
function modo(m) {
  orbe.dataset.modo = m;
  $("#r-estado").textContent = ESTADOS[m];
  if (!ondaViva && !sinMovimiento) { ondaViva = true; requestAnimationFrame(onda); }
}
const modoBase = () => modo(espera ? "confirmar" : activa ? "trabajando" : "reposo");

function pintarTareas() {
  $("#r-tareas").innerHTML = TAREAS_IDS.map((id, i) => {
    const t = PENDIENTES[id], a = i * 120 + 3, b = a + 114, f = t.hechas / t.total;
    return `<path d="${arco(156, a, b)}"/>${f ? `<path class="${t.estado}" d="${arco(156, a, a + 114 * f)}"/>` : ""}`;
  }).join("");
  $("#pendientes").innerHTML = TAREAS_IDS.map((id) => {
    const t = PENDIENTES[id];
    const texto = t.estado === "pendiente" ? `${t.total} ${t.unidad}`
      : t.estado === "lista" ? (t.aparte ? `${t.total - t.aparte} listas, ${t.aparte} aparte` : "Listo")
      : t.estado === "frenada" ? "Necesita tu decisión" : `${t.hechas} de ${t.total}`;
    return `<li class="${t.estado}"><b>${t.nombre}</b><span>${texto}</span><i style="--f:${t.hechas / t.total}"></i></li>`;
  }).join("");
  $("#r-sub").textContent = activa ? `${PENDIENTES[activa].hechas} de ${PENDIENTES[activa].total} ${PENDIENTES[activa].unidad}` : "";
}

/* Voz: grabación si existe, si no la voz en español del navegador, si no solo texto */
const conSintesis = "speechSynthesis" in window;
if (conSintesis) speechSynthesis.getVoices(); // algunos navegadores las cargan tarde
const vozEspanol = () => {
  const v = speechSynthesis.getVoices().filter((x) => /^es/i.test(x.lang));
  return v.find((x) => /es.(CO|MX|US|419)/i.test(x.lang) && /raul|jorge|juan|gonzalo|andr|male\b/i.test(x.name))
    || v.find((x) => /es.(CO|MX|US|419)/i.test(x.lang)) || v[0];
};
function callar() {
  turno++;
  hablando = false;
  if (sonando) { sonando.pause(); sonando = null; }
  if (conSintesis) speechSynthesis.cancel();
}
function sonar(clave, fin) {
  const texto = CRONOM_FRASES[clave];
  let listo = false;
  const terminar = () => { if (!listo) { listo = true; clearTimeout(tope); fin(); } };
  const leer = 900 + texto.length * 48; // tiempo para leerla si no suena
  let tope = setTimeout(terminar, leer);
  if (!vozActiva) return;
  const seguro = () => { clearTimeout(tope); tope = setTimeout(terminar, 5000 + texto.length * 120); };
  if (CRONOM_VOZ[clave]) {
    sonando = new Audio(CRONOM_VOZ[clave]);
    sonando.onplaying = seguro;
    sonando.onended = terminar;
    sonando.play().catch(() => {});
  } else if (conSintesis && vozEspanol()) {
    const u = new SpeechSynthesisUtterance(texto);
    u.voice = vozEspanol();
    u.lang = u.voice.lang;
    u.rate = 1.05;
    u.onstart = seguro;
    u.onend = terminar;
    speechSynthesis.speak(u);
  }
}
const anotar = (texto, quien) => {
  const c = $("#charla");
  c.insertAdjacentHTML("beforeend", `<li class="${quien}"></li>`);
  c.lastElementChild.textContent = texto;
  c.scrollTop = c.scrollHeight;
};
function decir(claves, despues) {
  callar();
  const mio = turno;
  const lista = [].concat(claves);
  hablando = true;
  const seguir = () => {
    if (mio !== turno) return;
    const clave = lista.shift();
    if (!clave) { hablando = false; modoBase(); if (despues) despues(); return; }
    modo("hablando");
    subtitulo.textContent = CRONOM_FRASES[clave];
    anotar(CRONOM_FRASES[clave], "cronom");
    sonar(clave, seguir);
  };
  seguir();
}

/* Lo que sabe hacer en la página */
const franja = () => { const h = new Date().getHours(); return h < 5 || h >= 19 ? "noches" : h < 12 ? "dias" : "tardes"; };
let saludo = false;
const saludar = () => { const s = saludo ? [] : [franja()]; saludo = true; return s; };
const faltan = () => TAREAS_IDS.filter((id) => PENDIENTES[id].estado === "pendiente");

function opciones() {
  const o = espera === "duda" ? ["Déjala aparte", "Regístrala así"]
    : espera ? ["Sí, dale", "No, espera"]
    : ["¿Qué tenemos para hoy?", "¿Qué se hizo anoche?", ...(activa ? [] : faltan().slice(0, 1).map((id) => ({ facturas: "Registra las facturas", certificados: "Envía los certificados", informe: "Arma el informe" })[id])), "¿Quién eres?"];
  $("#rapidas").innerHTML = o.map((t) => `<button type="button">${t}</button>`).join("");
}
function preguntar(claves, por) { espera = por; opciones(); decir(claves); }

function avanzar(id) {
  const t = PENDIENTES[id];
  if (t.duda === t.hechas && !t.resuelta) {
    t.estado = "frenada";
    pintarTareas();
    return preguntar(`${id}_duda`, "duda");
  }
  t.hechas++;
  if (activo) cordillera.pulso(t.aparte && t.hechas === t.duda + 1 ? "duda" : "lista");
  if (t.hechas === t.total) {
    t.estado = "lista";
    activa = null;
    cielo();
    pintarTareas();
    opciones();
    return decir(id === "facturas" && !t.aparte ? "facturas_todas" : `${id}_fin`);
  }
  pintarTareas();
  setTimeout(avanzar, t.segundos * 1000 / t.total, id);
}
function trabajar(id) {
  activa = id;
  PENDIENTES[id].estado = "corriendo";
  opciones();
  pintarTareas();
  decir(`${id}_ini`);
  setTimeout(avanzar, 1600, id);
}
function pedir(id) {
  if (PENDIENTES[id].estado === "lista") return decir("hecho");
  if (activa) return decir("ocupado");
  preguntar([...saludar(), `${id}_conf`], id);
}
function reporte() {
  const n = faltan().length;
  if (n === TAREAS_IDS.length) return preguntar([...saludar(), "hoy1", "hoy2"], "facturas");
  decir([...saludar(), n || activa ? "resto" : "nada"]);
}
function entender(texto) {
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (espera) {
    const por = espera;
    if (por === "duda") {
      const asi = /\basi\b|registr|igual|dale/.test(t), aparte = !asi && /apart|revis|deja|\bsi\b/.test(t);
      if (aparte || asi) {
        const f = PENDIENTES.facturas;
        espera = null;
        f.resuelta = true;
        f.aparte = aparte ? 1 : 0;
        f.estado = "corriendo";
        opciones();
        pintarTareas();
        decir("facturas_sigo");
        return setTimeout(avanzar, 1400, "facturas");
      }
      return preguntar("facturas_duda", "duda");
    }
    if (/^(no|cancel|espera|mejor no)\b/.test(t)) { espera = null; opciones(); return decir("cancelado"); }
    if (/\b(si|dale|hazlo|arranca|ok|listo|claro|bueno|empieza|envialos)\b/.test(t)) { espera = null; return trabajar(por); }
    espera = null;
    opciones();
  }
  if (/anoche|ayer|proces|hicieron|hizo/.test(t)) return decir([...saludar(), "anoche1", "anoche2"]);
  if (/factura/.test(t)) return pedir("facturas");
  if (/certificado/.test(t)) return pedir("certificados");
  if (/informe|reporte de ventas|excel/.test(t)) return pedir("informe");
  if (/precio|cuesta|vale|cobra|cotiz|contrat/.test(t)) return decir("precio");
  if (/quien|que eres|como funcionas|que haces/.test(t)) return decir("quien");
  if (/gracias/.test(t)) return decir("gracias");
  if (/hoy|pendiente|tenemos|agenda|reporte|al dia|buen|hola/.test(t)) return reporte();
  decir("no_entendi");
}
function ordenar(texto) {
  callar();
  const mio = turno;
  anotar(texto, "tu");
  modo("pensando");
  setTimeout(() => { if (mio === turno) entender(texto); }, 550);
}

$("#rapidas").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) ordenar(b.textContent); });
$("#orden").addEventListener("submit", (e) => {
  e.preventDefault();
  const campo = $("#orden-texto"), texto = campo.value.trim();
  if (texto) { campo.value = ""; ordenar(texto); }
});
orbe.addEventListener("click", () => {
  if (hablando) { callar(); modoBase(); return; }
  if (espera) return preguntar(espera === "duda" ? "facturas_duda" : `${espera}_conf`, espera);
  reporte();
});
$("#voz").addEventListener("click", (e) => {
  vozActiva = !vozActiva;
  if (!vozActiva) { if (sonando) sonando.muted = true; if (conSintesis) speechSynthesis.cancel(); }
  e.currentTarget.setAttribute("aria-pressed", vozActiva);
  e.currentTarget.textContent = vozActiva ? "Voz activada" : "Sin voz";
});
addEventListener("pagehide", callar);

pintarHora();
setInterval(pintarHora, 30000);
pintarTareas();
opciones();
subtitulo.textContent = `${CRONOM_FRASES[franja()].slice(0, -1)}. Toca el núcleo y te cuento qué hay para hoy.`;

let presentado = false;
// Amanece cuando ya no queda trabajo
const cielo = () => { if (activo) cordillera.amanecer(TAREAS_IDS.every((id) => PENDIENTES[id].estado === "lista") ? 1 : 0); };
return {
  entrar() {
    activo = true;
    cielo();
    if (!presentado) { presentado = true; setTimeout(() => { if (activo) reporte(); }, 700); }
  },
  salir() { activo = false; if (hablando) { callar(); modoBase(); } },
};
})();
