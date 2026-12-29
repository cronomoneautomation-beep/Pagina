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

/* ---------- Paisaje: cordillera generada, misma forma con tres luces ---------- */
const azar = (semilla) => () => {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const mezclar = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c, a = 1) => `rgba(${c.join(",")},${a})`;

function perfil(semilla, puntos, aspereza) {
  const r = azar(semilla);
  let linea = [r(), r()];
  let amplitud = 1;
  while (linea.length < puntos) {
    const nueva = [];
    for (let i = 0; i < linea.length - 1; i++) {
      nueva.push(linea[i], (linea[i] + linea[i + 1]) / 2 + (r() - 0.5) * amplitud);
    }
    nueva.push(linea[linea.length - 1]);
    linea = nueva;
    amplitud *= aspereza;
  }
  const min = Math.min(...linea), max = Math.max(...linea);
  return linea.map((v) => (v - min) / (max - min));
}

function dibujarPaisaje(lienzo, luz) {
  const W = 1600, H = 900, CAPAS = 7;
  lienzo.width = W;
  lienzo.height = H;
  const c = lienzo.getContext("2d");
  const cielo = c.createLinearGradient(0, 0, 0, H * 0.75);
  luz.cielo.forEach((color, i) => cielo.addColorStop(i / (luz.cielo.length - 1), rgb(color)));
  c.fillStyle = cielo;
  c.fillRect(0, 0, W, H);

  const r = azar(9);
  if (luz.estrellas) {
    for (let i = 0; i < 160; i++) {
      c.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.5})`;
      c.fillRect(r() * W, r() * r() * H * 0.5, 1.2, 1.2);
    }
  }
  const brillo = c.createRadialGradient(W * 0.66, H * 0.5, 0, W * 0.66, H * 0.5, W * 0.55);
  brillo.addColorStop(0, rgb(luz.brillo, luz.fuerza));
  brillo.addColorStop(1, rgb(luz.brillo, 0));
  c.fillStyle = brillo;
  c.fillRect(0, 0, W, H);

  for (let k = 0; k < CAPAS; k++) {
    const t = k / (CAPAS - 1);
    const linea = perfil(40 + k * 7, 500, 0.53);
    const base = H * (0.55 + t * 0.4);
    const alto = H * (0.24 - t * 0.09);
    const color = mezclar(luz.lejos, luz.cerca, Math.pow(t, 0.85));
    c.beginPath();
    c.moveTo(0, H);
    linea.forEach((v, i) => c.lineTo((i / (linea.length - 1)) * W, base - v * alto));
    c.lineTo(W, H);
    c.closePath();
    const relleno = c.createLinearGradient(0, base - alto, 0, base + H * 0.1);
    relleno.addColorStop(0, rgb(color));
    relleno.addColorStop(1, rgb(mezclar(color, luz.niebla, 0.55 * (1 - t * 0.6))));
    c.fillStyle = relleno;
    c.fill();

    if (luz.estrellas && k === 3) {
      // Luces de la ciudad en el valle
      for (let i = 0; i < 520; i++) {
        const grupo = [0.16, 0.4, 0.72, 0.9][i % 4];
        const x = (grupo + (r() + r() + r() - 1.5) * 0.16) * W;
        const y = base - alto * 0.25 + (r() + r() - 0.7) * 62;
        const radio = r() < 0.08 ? 5 : 1.6;
        const punto = c.createRadialGradient(x, y, 0, x, y, radio * 2);
        punto.addColorStop(0, `rgba(255,${190 + r() * 50},${120 + r() * 70},${0.35 + r() * 0.5})`);
        punto.addColorStop(1, "rgba(255,190,110,0)");
        c.fillStyle = punto;
        c.fillRect(x - radio * 2, y - radio * 2, radio * 4, radio * 4);
      }
    }
  }

  // Grano fino: evita franjas en los degradados
  const datos = c.getImageData(0, 0, W, H);
  for (let i = 0; i < datos.data.length; i += 4) {
    const n = (r() - 0.5) * 7;
    datos.data[i] += n; datos.data[i + 1] += n; datos.data[i + 2] += n;
  }
  c.putImageData(datos, 0, 0);
}

dibujarPaisaje($("#noche"), {
  cielo: [[7, 10, 17], [13, 21, 36], [30, 47, 74]], brillo: [92, 128, 190], fuerza: 0.3,
  lejos: [38, 56, 86], cerca: [6, 9, 15], niebla: [44, 64, 98], estrellas: true,
});
dibujarPaisaje($("#alba"), {
  cielo: [[30, 38, 66], [86, 74, 108], [240, 164, 122]], brillo: [255, 190, 130], fuerza: 0.55,
  lejos: [132, 100, 124], cerca: [22, 22, 36], niebla: [220, 150, 130],
});
dibujarPaisaje($("#dia"), {
  cielo: [[176, 208, 236], [214, 231, 244], [246, 249, 251]], brillo: [255, 250, 236], fuerza: 0.7,
  lejos: [178, 202, 220], cerca: [66, 104, 104], niebla: [236, 243, 247],
});

/* ---------- Escena ---------- */
const escena = $(".escena");
const cuadro = $(".cuadro");
const TRAMITES = [["Certificado", "Registro"], ["Matrícula", "Admisiones"], ["Factura", "Compras"], ["Constancia", "Registro"], ["Inscripción", "Admisiones"], ["Paz y salvo", "Cartera"]];
const DUDOSA = 4; // esta fila queda para revisión humana
const TOTAL = 48;

$("#filas").innerHTML = TRAMITES.map(([t, a], i) =>
  `<tr><td>2026-00${27 + i}</td><td>${t}</td><td>${a}</td><td><span>Pendiente</span></td></tr>`).join("");

const filas = $$("#filas tr");
const campos = $$("#hoja .campo");
const vistas = $$(".vista");
const textos = $$(".texto");
const menus = $$("[data-menu]");
const VISTA_POR_PASO = ["lista", "lista", "panel", "documento", "resumen"];
const TITULOS = { lista: "Solicitudes", panel: "Panel de seguimiento", documento: "Generar certificado", resumen: "Resumen de la noche" };
// En qué punto del recorrido empieza cada paso
const INICIOS = [0, 0.14, 0.36, 0.58, 0.8, 1];

function pintar() {
  const recorrido = escena.offsetHeight - cuadro.offsetHeight;
  const p = limitar(-escena.getBoundingClientRect().top / recorrido);
  let paso = 4;
  while (paso > 0 && p < INICIOS[paso]) paso--;
  const avance = limitar((p - INICIOS[paso]) / (INICIOS[paso + 1] - INICIOS[paso]));
  const q = limitar(avance * 1.35); // termina antes de cambiar de paso
  const vista = VISTA_POR_PASO[paso];

  cuadro.style.setProperty("--p", suave(p, 0, 0.8).toFixed(4));
  cuadro.style.setProperty("--alba", suave(p, 0.56, 0.72).toFixed(3));
  cuadro.style.setProperty("--dia", suave(p, 0.72, 0.82).toFixed(3));

  // Reloj: de 22:00 a 7:00
  const minutos = Math.round(suave(p, 0.04, 0.8) * 540 / 5) * 5 + 22 * 60;
  $("#reloj").textContent = `${String(Math.floor(minutos / 60) % 24).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
  $("#titulo-pantalla").textContent = TITULOS[vista];

  vistas.forEach((v) => v.classList.toggle("activa", v.dataset.vista === vista));
  menus.forEach((m) => m.classList.toggle("activo", m.dataset.menu === vista));
  textos.forEach((t, i) => t.classList.toggle("activo", i === paso));

  const hechas = paso === 0 ? 0 : paso === 1 ? Math.floor(q * filas.length) : filas.length;
  filas.forEach((f, i) => {
    const lista = i < hechas;
    const leyendo = paso === 1 && i === hechas;
    f.className = lista ? (i === DUDOSA ? "duda" : "hecha") : leyendo ? "ahora" : "";
    f.lastElementChild.firstElementChild.textContent = lista ? (i === DUDOSA ? "Por revisar" : "Lista") : leyendo ? "Leyendo" : "Pendiente";
  });
  $("#progreso").style.transform = `scaleX(${hechas / filas.length})`;
  $("#progreso-texto").textContent = paso === 0 ? "Robot en espera" : `${hechas} de ${filas.length} revisadas`;

  const t2 = paso < 2 ? 0 : paso === 2 ? q : 1;
  const resueltas = Math.round(9 + t2 * 31);
  $("#n-hechas").textContent = resueltas;
  $("#n-faltan").textContent = TOTAL - 2 - resueltas;
  $("#recorte-r").setAttribute("width", 40 + t2 * 360);

  const t3 = paso < 3 ? 0 : paso === 3 ? q : 1;
  campos.forEach((c, i) => {
    const texto = c.dataset.texto;
    c.textContent = texto.slice(0, Math.round(limitar(t3 * campos.length - i) * texto.length));
  });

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

/* ---------- Servicios ---------- */
$$(".lista-servicios details").forEach((d) => d.addEventListener("toggle", () => {
  if (d.open) $$(".demo").forEach((x) => x.classList.toggle("activa", x.dataset.demo === d.dataset.demo));
}));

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
