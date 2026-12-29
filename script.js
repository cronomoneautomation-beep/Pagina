// Tu número de WhatsApp, con indicativo de país y sin signos
const WHATSAPP = "573213002421";
const SEMANAS_AL_ANIO = 48;
const HORAS_JORNADA = 42; // jornada semanal legal en Colombia

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const enlaceWhatsApp = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
const abrirWhatsApp = (texto) => window.open(enlaceWhatsApp(texto), "_blank", "noopener");
const limitar = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const suave = (n, a, b) => { const t = limitar((n - a) / (b - a)); return t * t * (3 - 2 * t); };
const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
const marcar = (botones, elegido) => botones.forEach((b) => b.setAttribute("aria-pressed", b === elegido));

/* ---------- WhatsApp ---------- */
$$("[data-whatsapp]").forEach((a) => {
  a.href = enlaceWhatsApp(a.dataset.whatsapp);
  a.target = "_blank";
  a.rel = "noopener";
});
$("#form-tarea").addEventListener("submit", (e) => {
  e.preventDefault();
  const tarea = $("#tarea").value.trim();
  abrirWhatsApp(tarea
    ? `Hola Luis, vi tu página. La tarea que más tiempo me quita es: ${tarea}`
    : "Hola Luis, vi tu página y quiero contarte sobre una tarea que me quita tiempo.");
});

/* ---------- Barra ---------- */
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
const fijarBarra = () => $("#barra").classList.toggle("fija", scrollY > 30);
addEventListener("scroll", fijarBarra, { passive: true });
fijarBarra();
const vigia = new IntersectionObserver((entradas) => entradas.forEach((e) => {
  const enlace = $(`#menu a[href="#${e.target.id}"]`);
  enlace.classList.toggle("aqui", e.isIntersecting);
}), { rootMargin: "-45% 0px -54% 0px" });
["trabajos", "servicios", "calculadora", "preguntas"].forEach((id) => vigia.observe($("#" + id)));

/* ---------- Cordillera ---------- */
const cordillera = new Cordillera($("#cordillera"));
new Cordillera($("#amanecer"), { luz: 1, filas: 24, horizonte: 0.5 });

/* ---------- Capturas de CRONOM ONE ---------- */
// Posición en porcentaje sobre la imagen. Tercer valor: hacia dónde abre el texto
const PUNTOS = {
  mapa: [
    [25, 45.5, "izq", "Contadores que se actualizan con cada emergencia registrada."],
    [47, 84, "arr", "Cada punto es una emergencia, ubicada donde ocurrió."],
    [93, 45.5, "der", "314 de 372 emergencias tienen coordenadas GPS."],
  ],
  estadisticas: [
    [73, 13.5, "", "Los datos se leen en vivo de la base. Nadie arma el informe."],
    [71.5, 21, "", "Un reporte para cada módulo de la estación."],
    [50.5, 82.5, "arr", "La curva muestra qué meses tuvieron más emergencias."],
  ],
};
const captura = $("#captura");
const pantallas = $$(".caso-lista button");
const ponerPuntos = (clave) => {
  $("#puntos").innerHTML = (PUNTOS[clave] || []).map(([x, y, lado, t]) =>
    `<button type="button" class="punto ${lado}" style="left:${x}%;top:${y}%"><span>${t}</span></button>`).join("");
};
$("#puntos").addEventListener("click", (e) => {
  const p = e.target.closest(".punto");
  $$(".punto").forEach((o) => o.classList.toggle("abierto", o === p && !o.classList.contains("abierto")));
});
captura.addEventListener("error", () => { $(".sin-imagen").hidden = false; });
pantallas.forEach((b) => b.addEventListener("click", () => {
  marcar(pantallas, b);
  $(".sin-imagen").hidden = true;
  captura.classList.remove("revelar");
  void captura.offsetWidth; // reinicia el barrido
  captura.classList.add("revelar");
  captura.src = b.dataset.img;
  captura.alt = b.dataset.alt;
  ponerPuntos(b.dataset.clave);
}));
ponerPuntos("mapa");

/* ---------- A mano o con el robot ---------- */
$("#dias").innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="--i:${i}"></i>`).join("");
$$(".comparar [data-modo]").forEach((b) => b.addEventListener("click", () => {
  const robot = b.dataset.modo === "robot";
  marcar($$(".comparar [data-modo]"), b);
  $("#dias").classList.toggle("robot", robot);
  $("#dias-texto").textContent = robot ? "Horas" : "Semanas o meses";
}));

/* ---------- Servicios ---------- */
const servicios = $$(".lista-servicios details");
servicios.forEach((d) => d.addEventListener("toggle", () => {
  if (!d.open) return;
  servicios.forEach((o) => { if (o !== d) o.open = false; });
  $$(".demo").forEach((x) => x.classList.toggle("activa", x.dataset.demo === d.dataset.demo));
}));

// Robot: pasar facturas a mano o de una vez
const FACTURAS = [184000, 92500, 310000, 47800, 125000, 268300, 73900, 156000];
const pesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const origen = $("#origen"), destino = $("#destino"), botonRobot = $("#robot-boton");
let aMano = 0, inicioMano = 0, finMano = 0, corriendo = false;
const plural = (n) => `${n} ${n === 1 ? "factura" : "facturas"}`;
function reiniciarFacturas() {
  aMano = 0; inicioMano = 0;
  destino.innerHTML = "";
  origen.innerHTML = FACTURAS.map((v, i) => `<button type="button" class="factura"><span>F-${1001 + i}</span><span>${pesos.format(v)}</span></button>`).join("");
  botonRobot.textContent = "Que lo haga el robot";
  $("#robot-texto").textContent = `${plural(FACTURAS.length)} pendientes`;
}
function pasar(boton, robot) {
  destino.insertAdjacentHTML("beforeend", `<div class="factura ${robot ? "robot" : ""}">${boton.innerHTML}</div>`);
  boton.remove();
}
const tiempoMano = () => `Tú pasaste ${plural(aMano)} en ${Math.max(1, Math.round((finMano - inicioMano) / 1000))} s`;
origen.addEventListener("click", (e) => {
  const b = e.target.closest(".factura");
  if (!b || corriendo) return;
  const siguiente = b.nextElementSibling || b.previousElementSibling;
  if (!aMano) inicioMano = performance.now();
  aMano++;
  pasar(b, false);
  finMano = performance.now();
  if (siguiente) { siguiente.focus({ preventScroll: true }); $("#robot-texto").textContent = `Llevas ${plural(aMano)}. ${origen.children.length === 1 ? "Falta" : "Faltan"} ${origen.children.length}.`; }
  else { $("#robot-texto").textContent = `${tiempoMano()}. Ahora imagina 200 cada semana.`; botonRobot.textContent = "Empezar de nuevo"; }
});
botonRobot.addEventListener("click", () => {
  if (corriendo) return;
  if (!origen.children.length) return reiniciarFacturas();
  corriendo = true;
  botonRobot.disabled = true;
  const cuantas = origen.children.length;
  const seguir = () => {
    pasar(origen.firstElementChild, true);
    if (origen.children.length) return setTimeout(seguir, 110);
    corriendo = false;
    botonRobot.disabled = false;
    botonRobot.textContent = "Empezar de nuevo";
    $("#robot-texto").textContent = `${aMano ? tiempoMano() + ". " : ""}El robot pasó ${aMano ? "las otras " + cuantas : "las " + cuantas} de una sola vez. La velocidad real depende de tu sistema.`;
  };
  seguir();
});
reiniciarFacturas();

// Panel: filtrar por sede y tocar un mes
const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun"];
const SEDES = { Norte: [18, 24, 21, 30, 27, 36], Centro: [31, 29, 35, 33, 41, 44], Sur: [12, 15, 19, 17, 22, 28] };
SEDES.Todas = MESES.map((_, i) => SEDES.Norte[i] + SEDES.Centro[i] + SEDES.Sur[i]);
let sede = "Todas", mes = 5;
$("#sedes").innerHTML = ["Todas", "Norte", "Centro", "Sur"].map((s) => `<button type="button" aria-pressed="${s === sede}">${s}</button>`).join("");
$("#columnas").innerHTML = MESES.map((m) => `<button type="button"><b></b><i></i><span>${m}</span></button>`).join("");
function pintarPanel() {
  const datos = SEDES[sede], max = Math.max(...datos);
  $$("#columnas button").forEach((b, i) => {
    b.setAttribute("aria-pressed", i === mes);
    b.setAttribute("aria-label", `${MESES[i]}, ${datos[i]} millones`);
    $("b", b).textContent = datos[i];
    $("i", b).style.setProperty("--h", datos[i] / max * 100);
  });
  const cambio = mes ? Math.round((datos[mes] / datos[mes - 1] - 1) * 100) : null;
  $("#panel-texto").textContent = `${sede === "Todas" ? "Todas las sedes" : "Sede " + sede}, ${MESES[mes].toLowerCase()}: ${datos[mes]} millones de pesos${cambio === null ? "." : `, ${Math.abs(cambio)} % ${cambio < 0 ? "menos" : "más"} que el mes anterior.`}`;
}
$("#sedes").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; sede = b.textContent; marcar($$("#sedes button"), b); pintarPanel(); });
$("#columnas").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; mes = $$("#columnas button").indexOf(b); pintarPanel(); });
pintarPanel();

// Campo: guardar sin conexión y sincronizar
const senal = $("#senal");
let enCelular = 0, enOficina = 0;
const pintarCampo = (texto) => { $("#en-celular").textContent = enCelular; $("#en-oficina").textContent = enOficina; $("#campo-texto").textContent = texto; };
senal.addEventListener("click", () => {
  const hay = senal.getAttribute("aria-checked") !== "true";
  senal.setAttribute("aria-checked", hay);
  if (!hay) return pintarCampo("Sin conexión. Guarda igual: nada se pierde.");
  const n = enCelular;
  enOficina += n; enCelular = 0;
  pintarCampo(n ? `Volvió la señal y ${n === 1 ? "se envió 1 inspección" : `se enviaron ${n} inspecciones`}.` : "Con conexión, cada inspección llega de inmediato.");
});
$("#guardar").addEventListener("click", () => {
  if (senal.getAttribute("aria-checked") === "true") { enOficina++; pintarCampo("Guardada. Ya está en la oficina."); }
  else { enCelular++; pintarCampo("Guardada en el celular. Se enviará cuando vuelva la señal."); }
});

// Sistema: escoger módulos
const MODULOS = ["Clientes", "Pedidos", "Inventario", "Facturación", "Reportes", "Agenda", "Usuarios y permisos"];
$("#modulos").innerHTML = MODULOS.map((m, i) => `<label><input type="checkbox" value="${m}" ${[0, 1, 4].includes(i) ? "checked" : ""}><span>${m}</span></label>`).join("");
function pintarModulos() {
  const elegidos = $$("#modulos input:checked").map((i) => i.value);
  $("#maqueta-menu").innerHTML = elegidos.map((m) => `<div>${m}</div>`).join("");
  $("#maqueta-titulo").textContent = elegidos[0] || "Escoge un módulo";
  $("#modulos-texto").textContent = elegidos.length ? `${elegidos.length} ${elegidos.length === 1 ? "módulo" : "módulos"} en tu mensaje` : "Escoge al menos un módulo";
  $("#enviar-modulos").href = enlaceWhatsApp(`Hola Luis, quiero cotizar un sistema web a la medida${elegidos.length ? " con estos módulos: " + elegidos.join(", ") : ""}.`);
}
$("#modulos").addEventListener("change", pintarModulos);
pintarModulos();

/* ---------- Calculadora ---------- */
const numero = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });
$("#semanas").innerHTML = "<i></i>".repeat(SEMANAS_AL_ANIO);
function calcular() {
  const personas = +$("#personas").value, horas = +$("#horas").value, valor = Math.max(0, +$("#valor").value || 0);
  ["personas", "horas"].forEach((id) => {
    const r = $("#" + id);
    $("#o-" + id).textContent = r.value;
    r.style.setProperty("--v", `${(r.value - r.min) / (r.max - r.min) * 100}%`);
  });
  const alAnio = personas * horas * SEMANAS_AL_ANIO;
  const costo = pesos.format(alAnio * valor);
  const semanas = alAnio / HORAS_JORNADA;
  $("#r-pesos").textContent = costo;
  $("#r-horas").textContent = numero.format(alAnio);
  $("#r-equivale").textContent = semanas <= SEMANAS_AL_ANIO
    ? `Es como tener a una persona ${decimal.format(semanas)} semanas completas solo en esto.`
    : `Es el trabajo de ${decimal.format(semanas / SEMANAS_AL_ANIO)} personas de tiempo completo solo en esto.`;
  $$("#semanas i").forEach((c, i) => c.style.setProperty("--f", limitar(semanas - i).toFixed(2)));
  const enlace = $("#r-enviar");
  enlace.href = enlaceWhatsApp(`Hola Luis, hice el cálculo en tu página: ${personas} ${personas === 1 ? "persona" : "personas"}, ${horas} ${horas === 1 ? "hora" : "horas"} por semana cada una. Son ${numero.format(alAnio)} horas y ${costo} al año. Quiero saber qué se puede automatizar.`);
  enlace.target = "_blank";
  enlace.rel = "noopener";
}
$("#calc").addEventListener("input", calcular);
$("#calc").addEventListener("submit", (e) => e.preventDefault());
calcular();

/* ---------- Mensaje final ---------- */
const mensaje = $("#mensaje");
function armarMensaje() {
  const que = $("#m-tarea").value.trim();
  const frecuencia = $("input[name=frecuencia]:checked", mensaje)?.value;
  const fuentes = $$("input[name=fuente]:checked", mensaje).map((i) => i.value);
  let t = que ? `Hola Luis, quiero dejar de hacer esto a mano: ${que}.` : "Hola Luis, quiero dejar de hacer una tarea a mano.";
  if (frecuencia) t += ` Se hace ${frecuencia}.`;
  if (fuentes.length) t += ` La información está en ${fuentes.length > 1 ? fuentes.slice(0, -1).join(", ") + " y " + fuentes.at(-1) : fuentes[0]}.`;
  return t;
}
const pintarMensaje = () => { $("#burbuja").textContent = armarMensaje(); };
mensaje.addEventListener("input", pintarMensaje);
mensaje.addEventListener("submit", (e) => { e.preventDefault(); abrirWhatsApp(armarMensaje()); });
pintarMensaje();
