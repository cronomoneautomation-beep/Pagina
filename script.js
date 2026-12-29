// Tu número de WhatsApp, con indicativo de país y sin signos
const WHATSAPP = "573213002421";
const SEMANAS_AL_ANIO = 48;

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const enlaceWhatsApp = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
const limitar = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const suave = (n, a, b) => { const t = limitar((n - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- WhatsApp ---------- */
$$("[data-whatsapp]").forEach((a) => {
  a.href = enlaceWhatsApp(a.dataset.whatsapp);
  a.target = "_blank";
  a.rel = "noopener";
});

$("#form-tarea").addEventListener("submit", (e) => {
  e.preventDefault();
  const tarea = $("#tarea").value.trim();
  const texto = tarea
    ? `Hola Luis, vi tu página. La tarea que más tiempo me quita es: ${tarea}`
    : "Hola Luis, vi tu página y quiero contarte sobre una tarea que me quita tiempo.";
  window.open(enlaceWhatsApp(texto), "_blank", "noopener");
});

/* ---------- Menú ---------- */
const menu = $("#menu");
const botonMenu = $(".menu-boton");
const abrirMenu = (abierto) => {
  menu.classList.toggle("abierto", abierto);
  botonMenu.setAttribute("aria-expanded", abierto);
  botonMenu.textContent = abierto ? "Cerrar" : "Menú";
};
botonMenu.addEventListener("click", () => abrirMenu(!menu.classList.contains("abierto")));
menu.addEventListener("click", (e) => { if (e.target.closest("a")) abrirMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") abrirMenu(false); });

/* ---------- Escena ---------- */
const escena = $(".escena");
const cuadro = $(".cuadro");
const TRAMITES = ["Certificado", "Matrícula", "Factura", "Constancia", "Inscripción", "Paz y salvo"];
const DUDOSA = 4; // esta fila queda para revisión humana
const TOTAL = 48;
const HOJAS = 26;

$("#filas").innerHTML = TRAMITES.map((t, i) =>
  `<tr><td>2026-00${27 + i}</td><td>${t}</td><td>Pendiente</td></tr>`).join("");
$("#barras").innerHTML = [35, 52, 44, 70, 61, 88, 100].map((h) => `<i style="height:${h}%"></i>`).join("");
$("#pila").innerHTML = Array.from({ length: HOJAS }, (_, i) => `<i style="margin-left:${(i * 7) % 9}px"></i>`).join("");
$("#luces").innerHTML = Array.from({ length: 70 }, (_, i) => {
  const x = (i * 197) % 1440;
  const y = 338 + ((i * 53) % 46);
  return `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.5 : 2.3}"/>`;
}).join("");

const filas = $$("#filas tr");
const barras = $$("#barras i");
const hojas = $$("#pila i");
const campos = $$("#hoja .campo");
const vistas = $$(".vista");
const textos = $$(".texto");
const VISTA_POR_PASO = ["lista", "lista", "panel", "documento", "resumen"];
const TITULOS = ["Solicitudes pendientes", "Procesando solicitudes", "Panel de seguimiento", "Generando certificado", "Resumen de la noche"];
// En qué punto del recorrido empieza cada paso
const INICIOS = [0, 0.14, 0.36, 0.58, 0.8, 1];

function pintar() {
  const recorrido = escena.offsetHeight - cuadro.offsetHeight;
  const p = limitar(-escena.getBoundingClientRect().top / recorrido);
  let paso = 4;
  while (paso > 0 && p < INICIOS[paso]) paso--;
  const avance = limitar((p - INICIOS[paso]) / (INICIOS[paso + 1] - INICIOS[paso]));
  const q = limitar(avance * 1.35); // termina antes de cambiar de paso

  cuadro.style.setProperty("--p", p.toFixed(4));
  cuadro.style.setProperty("--alba", suave(p, 0.6, 0.76).toFixed(3));
  cuadro.style.setProperty("--dia", suave(p, 0.72, 0.82).toFixed(3));

  // Reloj: de 22:00 a 7:00
  const minutos = Math.round(suave(p, 0.04, 0.8) * 540 / 5) * 5 + 22 * 60;
  $("#reloj").textContent = `${String(Math.floor(minutos / 60) % 24).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
  $("#titulo-pantalla").textContent = TITULOS[paso];

  vistas.forEach((v) => v.classList.toggle("activa", v.dataset.vista === VISTA_POR_PASO[paso]));
  textos.forEach((t, i) => t.classList.toggle("activo", i === paso));

  const hechas = paso === 0 ? 0 : paso === 1 ? Math.floor(q * filas.length) : filas.length;
  filas.forEach((f, i) => {
    const lista = i < hechas;
    f.classList.toggle("hecha", lista && i !== DUDOSA);
    f.classList.toggle("duda", lista && i === DUDOSA);
    f.classList.toggle("ahora", paso === 1 && i === hechas);
    f.lastElementChild.textContent = lista ? (i === DUDOSA ? "Por revisar" : "Lista") : (paso === 1 && i === hechas ? "Leyendo" : "Pendiente");
  });

  const t2 = paso < 2 ? 0 : paso === 2 ? q : 1;
  const resueltas = Math.round(9 + t2 * 31);
  $("#n-hechas").textContent = resueltas;
  $("#n-faltan").textContent = TOTAL - resueltas;
  barras.forEach((b, i) => { b.style.transform = `scaleY(${limitar(t2 * 2 - i * 0.14, 0.03)})`; });

  const t3 = paso < 3 ? 0 : paso === 3 ? q : 1;
  campos.forEach((c, i) => {
    const texto = c.dataset.texto;
    c.textContent = texto.slice(0, Math.round(limitar(t3 * campos.length - i) * texto.length));
  });

  const quedan = Math.round(HOJAS - suave(p, 0.12, 0.8) * (HOJAS - 2));
  hojas.forEach((h, i) => h.classList.toggle("fuera", i >= quedan));

  $("#barra").classList.toggle("clara", p >= 0.8);
}

let pendiente = false;
const pedir = () => {
  if (pendiente) return;
  pendiente = true;
  requestAnimationFrame(() => { pendiente = false; pintar(); });
};
addEventListener("scroll", pedir, { passive: true });
addEventListener("resize", pedir);
pintar();

/* ---------- Capturas ---------- */
const captura = $("#captura");
$$(".caso-lista button").forEach((b) => b.addEventListener("click", () => {
  $$(".caso-lista button").forEach((o) => o.setAttribute("aria-pressed", o === b));
  captura.src = b.dataset.img;
  captura.alt = b.dataset.alt;
}));

/* ---------- Calculadora ---------- */
const pesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const numero = new Intl.NumberFormat("es-CO");
function calcular() {
  const personas = +$("#personas").value;
  const horas = +$("#horas").value;
  const valor = Math.max(0, +$("#valor").value || 0);
  const alAnio = personas * horas * SEMANAS_AL_ANIO;
  $("#o-personas").textContent = personas;
  $("#o-horas").textContent = horas;
  $("#r-horas").textContent = numero.format(alAnio);
  $("#r-pesos").textContent = pesos.format(alAnio * valor);
  const enviar = $("#r-enviar");
  enviar.href = enlaceWhatsApp(`Hola Luis, hice el cálculo en tu página: ${personas} persona(s), ${horas} horas por semana cada una. Son ${numero.format(alAnio)} horas al año (${pesos.format(alAnio * valor)}). La tarea es: `);
  enviar.target = "_blank";
  enviar.rel = "noopener";
}
$("#calc").addEventListener("input", calcular);
$("#calc").addEventListener("submit", (e) => e.preventDefault());
calcular();
