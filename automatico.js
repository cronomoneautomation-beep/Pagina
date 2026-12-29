/* ---------- Dial: una noche de trabajo, de 22:00 a 7:00 ---------- */
const Automatico = (() => {
const TOTAL = 48;
const DUDOSAS = [17, 38]; // estas quedan para que las decida una persona
const MINUTOS = 540;
const GIRO = 135; // el dial va de -135° a 135°
const SEGUNDOS = 18; // lo que dura la noche al reproducirla

const TAREAS = {
  facturas: {
    haciendo: "Revisando facturas",
    pasos: [[0, "Abrir el correo"], [35, "Descargar 48 facturas"], [70, "Comparar con la orden de compra"], [500, "Avisar lo que no coincide"]],
    listas: "facturas registradas",
    dudas: ["F-1018: el valor no coincide", "F-1039: falta la orden de compra"],
  },
  certificados: {
    haciendo: "Generando certificados",
    pasos: [[0, "Leer las solicitudes"], [35, "Consultar los datos"], [70, "Llenar y guardar cada PDF"], [500, "Dejar los correos preparados"]],
    listas: "certificados generados",
    dudas: ["Solicitud 18: falta una firma", "Solicitud 39: el nombre no coincide"],
  },
  informe: {
    haciendo: "Consolidando archivos",
    pasos: [[0, "Abrir la carpeta compartida"], [35, "Leer 48 archivos de Excel"], [70, "Unir, limpiar y calcular"], [500, "Publicar el panel"]],
    listas: "archivos consolidados",
    dudas: ["Archivo 18: tiene una hoja vacía", "Archivo 39: hay fechas repetidas"],
  },
};
const PROVEEDORES = ["Papelería Ejemplo", "Ferretería Muestra", "Servicios Demo", "Transportes Prueba", "Aseo Modelo"];
const NOMBRES = ["Ana Ejemplo Pérez", "Luis Muestra Gómez", "Sara Prueba Díaz", "Juan Modelo Ríos"];
const ALTURAS = [42, 56, 49, 71, 64, 83, 95];

const dial = $("#dial");
const visor = $("#visor");
const botonNoche = $("#reproducir");
let minuto = 0, tarea = "facturas", andando = false, anterior = 0, activo = true, previas = 0;

const polar = (grados, r) => {
  const a = (grados - 90) * Math.PI / 180;
  return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
};
const arco = (a, b, r) => `M${polar(a, r)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${polar(b, r)}`;
const comoHora = (m) => {
  const t = Math.floor(m) + 22 * 60;
  return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

{
  let marcas = "";
  for (let i = 0; i <= 54; i++) {
    const g = -GIRO + i * 5, enHora = i % 6 === 0;
    marcas += `<line class="${enHora ? "hora" : ""}" y1="${enHora ? -222 : -219}" y2="-211" transform="rotate(${g})"/>`;
    if (enHora) { const [x, y] = polar(g, 243).split(" "); marcas += `<text x="${x}" y="${y}">${(22 + i / 6) % 24}</text>`; }
  }
  $("#marcas").innerHTML = marcas;
  const paso = (GIRO * 2) / TOTAL;
  $("#tramos").innerHTML = Array.from({ length: TOTAL }, (_, i) =>
    `<path d="${arco(-GIRO + i * paso + 0.7, -GIRO + (i + 1) * paso - 0.7, 183)}"/>`).join("");
}
const tramos = $$("#tramos path");

function pintarVisor(avance, hechas) {
  const t = TAREAS[tarea];
  // Al terminar, el resumen ocupa también el espacio de la bitácora
  const fin = minuto >= MINUTOS, consola = visor.parentElement;
  if (fin !== consola.classList.contains("final")) {
    visor.style.height = fin ? `${$("small", consola).offsetTop - visor.offsetTop - 8}px` : "";
    consola.classList.toggle("final", fin);
  }
  if (fin) {
    visor.innerHTML = `<div class="saludo"><strong>Buenos días. Esto se hizo anoche.</strong>
      <dl><dt>${TOTAL - DUDOSAS.length}</dt><dd>${t.listas}</dd><dt class="duda">${DUDOSAS.length}</dt><dd>para que las decida una persona</dd></dl>
      ${t.dudas.map((d) => `<p>${d}</p>`).join("")}
      <button type="button" class="boton boton-chico" data-ir="controlado">Ahora mándalo tú</button></div>`;
    return;
  }
  if (tarea === "facturas") {
    const desde = limitar(hechas - 3, 0, TOTAL - 6);
    visor.innerHTML = Array.from({ length: 6 }, (_, k) => {
      const i = desde + k, lista = i < hechas, duda = lista && DUDOSAS.includes(i), ahora = i === hechas && avance > 0;
      return `<div class="fila ${duda ? "duda" : lista ? "hecha" : ahora ? "ahora" : ""}"><span>F-${1001 + i}</span><span>${PROVEEDORES[i % 5]}</span><span>${duda ? "Por revisar" : lista ? "Lista" : ahora ? "Leyendo" : "Pendiente"}</span></div>`;
    }).join("");
  } else if (tarea === "certificados") {
    const grupo = avance * 8, n = Math.min(7, Math.floor(grupo)), q = avance ? limitar((grupo - n) * 1.3) : 0;
    const campos = [NOMBRES[n % 4], `2026-${String(Math.max(1, hechas)).padStart(4, "0")}`, "29 de diciembre de 2026"];
    const escrito = campos.map((c, i) => c.slice(0, Math.round(limitar(q * 3 - i) * c.length)));
    visor.innerHTML = `<div class="hoja"><strong>Certificado</strong>Se hace constar que<b>${escrito[0]}</b>completó el trámite número<b>${escrito[1]}</b>con fecha de expedición<b>${escrito[2]}</b></div>`;
  } else {
    visor.innerHTML = `<div class="barras"><p><b>${hechas}</b> de ${TOTAL} archivos en el informe</p><div>${ALTURAS.map((h, i) => `<i style="--h:${(h * limitar(avance * 7 - i * 0.85)).toFixed(1)}"></i>`).join("")}</div></div>`;
  }
}

function pintarNoche() {
  const p = minuto / MINUTOS;
  const avance = limitar((minuto - 70) / 430); // el trabajo ocurre entre 23:10 y 6:20
  const hechas = Math.floor(avance * TOTAL + 1e-6);
  const g = -GIRO + p * GIRO * 2;
  if (activo) cordillera.amanecer(suave(p, 0.6, 1));
  if (activo && hechas > previas) for (let i = Math.max(previas, hechas - 4); i < hechas; i++) cordillera.pulso(DUDOSAS.includes(i) ? "duda" : "lista");
  previas = hechas;
  $("#aguja").setAttribute("transform", `rotate(${g})`);
  $("#recorrido").setAttribute("d", p > 0.002 ? arco(-GIRO, g, 205) : "");
  tramos.forEach((s, i) => s.setAttribute("class", i < hechas ? (DUDOSAS.includes(i) ? "duda" : "hecha") : ""));
  const hora = comoHora(minuto);
  $("#hora").textContent = hora;
  const estado = minuto <= 0 ? "Robot en espera" : minuto >= MINUTOS ? "Todo listo para ti" : `${TAREAS[tarea].haciendo}: ${hechas} de ${TOTAL}`;
  $("#estado").textContent = estado;
  dial.setAttribute("aria-valuenow", Math.round(minuto));
  dial.setAttribute("aria-valuetext", `${hora}, ${estado}`);
  $$("#bitacora li").forEach((li, i) => li.classList.toggle("ya", minuto >= TAREAS[tarea].pasos[i][0]));
  pintarVisor(avance, hechas);
}

function textoBoton() {
  botonNoche.textContent = andando ? "Pausar" : minuto >= MINUTOS ? "Repetir la noche" : "Reproducir la noche";
  $("#automatico .reloj").classList.toggle("andando", andando);
}
function cuadro(ahora) {
  if (!andando) return;
  minuto = Math.min(MINUTOS, minuto + Math.min(100, ahora - anterior) / 1000 * (MINUTOS / SEGUNDOS));
  anterior = ahora;
  pintarNoche();
  if (minuto >= MINUTOS) { andando = false; textoBoton(); } else requestAnimationFrame(cuadro);
}
function reproducir() {
  if (minuto >= MINUTOS) minuto = 0;
  andando = true;
  anterior = performance.now();
  textoBoton();
  requestAnimationFrame(cuadro);
}
function irA(m) { andando = false; minuto = limitar(m, 0, MINUTOS); pintarNoche(); textoBoton(); }

botonNoche.addEventListener("click", () => { if (andando) { andando = false; textoBoton(); } else reproducir(); });
dial.addEventListener("keydown", (e) => {
  const saltos = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15, PageUp: 60, PageDown: -60, Home: -MINUTOS, End: MINUTOS };
  if (e.key in saltos) { e.preventDefault(); irA(minuto + saltos[e.key]); }
});
const desdePuntero = (e) => {
  const c = dial.getBoundingClientRect();
  const g = Math.atan2(e.clientX - c.left - c.width / 2, c.top + c.height / 2 - e.clientY) * 180 / Math.PI;
  // En el hueco de abajo se queda en el extremo donde iba
  if (Math.abs(g) > GIRO) return minuto > MINUTOS / 2 ? MINUTOS : 0;
  const m = (g + GIRO) / (GIRO * 2) * MINUTOS;
  return arrastrando && Math.abs(m - minuto) > MINUTOS * 0.6 ? minuto : m;
};
let arrastrando = false;
dial.addEventListener("pointerdown", (e) => {
  const c = dial.getBoundingClientRect();
  const r = Math.hypot(e.clientX - c.left - c.width / 2, e.clientY - c.top - c.height / 2) / c.width * 520;
  if (e.target.closest("#aguja") === null && (e.pointerType === "touch" || r < 155)) return;
  dial.setPointerCapture(e.pointerId);
  irA(desdePuntero(e));
  arrastrando = true;
});
dial.addEventListener("pointermove", (e) => { if (arrastrando) irA(desdePuntero(e)); });
["pointerup", "pointercancel"].forEach((t) => dial.addEventListener(t, () => { arrastrando = false; }));

function elegirTarea(nombre) {
  tarea = nombre;
  marcar($$("[data-tarea]"), $(`[data-tarea="${nombre}"]`));
  $("#bitacora").innerHTML = TAREAS[nombre].pasos.map(([m, t]) => `<li><time>${comoHora(m)}</time>${t}</li>`).join("");
  pintarNoche();
}
$$("[data-tarea]").forEach((b) => b.addEventListener("click", () => {
  elegirTarea(b.dataset.tarea);
  if (minuto >= MINUTOS && !sinMovimiento) reproducir();
}));
elegirTarea("facturas");
if (sinMovimiento) irA(290); else reproducir();

let seguia = false;
return {
  entrar() { activo = true; pintarNoche(); if (seguia) reproducir(); },
  salir() { activo = false; seguia = andando; andando = false; textoBoton(); },
};
})();
