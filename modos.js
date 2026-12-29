/* ---------- Cambio entre el modo automático y el controlado ---------- */
{
  const MODOS = { automatico: Automatico, controlado: Cronom };
  let actual = "automatico";
  document.addEventListener("click", (e) => {
    const destino = e.target.closest("[data-ir]")?.dataset.ir;
    if (!destino || destino === actual) return;
    const foco = e.target.closest("#visor");
    MODOS[actual].salir();
    actual = destino;
    $("#modos").dataset.modo = destino;
    marcar($$("#modos button"), $(`#modos [data-ir="${destino}"]`));
    $$(".escena").forEach((x) => { x.classList.toggle("activa", x.id === destino); x.inert = x.id !== destino; });
    MODOS[destino].entrar();
    if (foco) $("#orbe").focus({ preventScroll: true });
  });
}
