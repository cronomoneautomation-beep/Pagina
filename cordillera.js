/* Cordillera en movimiento. Cada documento que procesa el robot lanza un pulso de luz por una cresta. */
const Cordillera = (() => {
  const azar = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const suavizar = (t) => t * t * (3 - 2 * t);
  const ruido = (x, y) => {
    const X = Math.floor(x), Y = Math.floor(y), u = suavizar(x - X), v = suavizar(y - Y);
    const a = azar(X, Y), b = azar(X + 1, Y), c = azar(X, Y + 1), d = azar(X + 1, Y + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  // Crestas afiladas: así se ve una cordillera y no unas olas
  const altura = (x, z) => {
    let s = 0, amp = 0.58, f = 1;
    for (let i = 0; i < 4; i++) { s += amp * (1 - Math.abs(2 * ruido(x * f + i * 17, z * f * 0.55 + i * 9) - 1)); amp *= 0.46; f *= 2.1; }
    return Math.pow(Math.max(0, s - 0.28), 1.7);
  };
  const mezcla = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const color = (c, a) => `rgba(${c},${a})`;
  const NOCHE = { alto: [3, 12, 20], bajo: [9, 46, 66], linea: [95, 224, 255], sol: [60, 170, 210] };
  const ALBA = { alto: [8, 26, 42], bajo: [112, 72, 52], linea: [255, 196, 118], sol: [255, 158, 66] };
  const PULSOS = { lista: [120, 255, 200], duda: [255, 181, 71] };

  return class {
    constructor(lienzo, { filas = 30, luz = 0, horizonte = 0.42 } = {}) {
      Object.assign(this, { lienzo, filas, horizonte, luz, meta: luz, z: 0, cursor: 0, desvio: 0, pulsos: [], cache: new Map(), viva: false });
      this.c = lienzo.getContext("2d");
      this.quieta = matchMedia("(prefers-reduced-motion: reduce)").matches;
      new ResizeObserver(() => this.medir()).observe(lienzo);
      new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.arrancar(); }).observe(lienzo);
      lienzo.parentElement.addEventListener("pointermove", (e) => { this.cursor = e.clientX / innerWidth - 0.5; }, { passive: true });
      this.medir();
    }
    medir() {
      const e = Math.min(devicePixelRatio || 1, 1.5), r = this.lienzo.getBoundingClientRect();
      this.W = Math.max(1, Math.round(r.width * e));
      this.H = Math.max(1, Math.round(r.height * e));
      this.e = e;
      this.lienzo.width = this.W;
      this.lienzo.height = this.H;
      this.puntos = Math.round(Math.min(190, Math.max(80, r.width / 9)));
      this.cache.clear();
      this.dibujar();
    }
    amanecer(valor) { this.meta = valor; if (this.quieta) { this.luz = valor; this.dibujar(); } }
    pulso(tipo = "lista") {
      if (this.quieta || this.pulsos.length > 26) return;
      const alReves = Math.random() < 0.5;
      this.pulsos.push({ fila: Math.floor(this.z) + 4 + Math.floor(Math.random() * (this.filas - 9)), x: alReves ? 1.1 : -0.1, v: (alReves ? -1 : 1) * (0.32 + Math.random() * 0.2), color: PULSOS[tipo] });
    }
    fila(n) {
      let f = this.cache.get(n);
      if (!f) {
        const escala = this.W / this.e / 330;
        f = Float32Array.from({ length: this.puntos + 1 }, (_, i) => altura((i / this.puntos) * escala + 40, n * 0.21));
        this.cache.set(n, f);
        if (this.cache.size > this.filas + 6) this.cache.delete(Math.min(...this.cache.keys()));
      }
      return f;
    }
    arrancar() {
      if (this.viva || this.quieta) return;
      this.viva = true;
      let antes = performance.now();
      const cuadro = (ahora) => {
        if (!this.visible || document.hidden) { this.viva = false; return; }
        requestAnimationFrame(cuadro);
        const dt = Math.min(0.1, (ahora - antes) / 1000);
        if (dt < 0.03) return; // 30 cuadros por segundo bastan
        antes = ahora;
        this.z += dt * 0.32;
        this.luz += (this.meta - this.luz) * Math.min(1, dt * 4);
        this.desvio += (this.cursor - this.desvio) * Math.min(1, dt * 3);
        this.pulsos.forEach((p) => { p.x += p.v * dt; });
        this.pulsos = this.pulsos.filter((p) => p.x > -0.3 && p.x < 1.3 && p.fila > this.z);
        this.dibujar();
      };
      requestAnimationFrame(cuadro);
    }
    dibujar() {
      const { c, W, H, luz, filas, puntos } = this;
      const t = {};
      for (const k in NOCHE) t[k] = mezcla(NOCHE[k], ALBA[k], luz);
      const yH = H * this.horizonte;
      const cielo = c.createLinearGradient(0, 0, 0, yH * 1.25);
      cielo.addColorStop(0, color(t.alto, 1));
      cielo.addColorStop(1, color(t.bajo, 1));
      c.fillStyle = cielo;
      c.fillRect(0, 0, W, H);
      c.fillStyle = color([220, 240, 255], 0.55 * (1 - luz));
      for (let i = 0; i < 90; i++) c.fillRect(azar(i, 3) * W, azar(i, 7) * azar(i, 11) * yH, this.e * (azar(i, 5) < 0.1 ? 2 : 1), this.e);
      const x0 = W * 0.62, sol = c.createRadialGradient(x0, yH, 0, x0, yH, W * 0.45);
      sol.addColorStop(0, color(t.sol, 0.3 + 0.45 * luz));
      sol.addColorStop(1, color(t.sol, 0));
      c.fillStyle = sol;
      c.fillRect(0, 0, W, H);

      const base = Math.floor(this.z), resto = this.z - base;
      for (let k = filas; k >= 1; k--) {
        const lejos = (k - resto) / filas; // 1 en el horizonte, 0 encima de quien mira
        if (lejos <= 0) continue;
        const cerca = Math.pow(1 - lejos, 1.9);
        const y = yH + (H * 1.12 - yH) * cerca;
        const alto = H * (0.17 + 0.16 * cerca);
        const ancho = W * (1.08 + 0.5 * cerca), izq = (W - ancho) / 2 - this.desvio * W * 0.07 * cerca;
        const f = this.fila(base + k);
        const px = (i) => izq + (i / puntos) * ancho, py = (i) => y - f[i] * alto;
        c.beginPath();
        c.moveTo(px(0), py(0));
        for (let i = 1; i <= puntos; i++) c.lineTo(px(i), py(i));
        const linea = new Path2D();
        linea.moveTo(px(0), py(0));
        for (let i = 1; i <= puntos; i++) linea.lineTo(px(i), py(i));
        c.lineTo(px(puntos), H + 5);
        c.lineTo(px(0), H + 5);
        c.closePath();
        c.fillStyle = color(mezcla([4, 18, 28], t.bajo, 0.42 * lejos * lejos), 1);
        c.fill();
        c.lineWidth = this.e * (0.7 + 0.6 * cerca);
        c.strokeStyle = color(t.linea, 0.1 + 0.42 * Math.pow(lejos, 1.5) * Math.min(1, (1 - lejos) * filas / 3 + 0.1));
        c.stroke(linea);

        for (const p of this.pulsos) {
          if (p.fila !== base + k) continue;
          const cola = 0.13 * Math.sign(p.v), pasos = 14;
          for (let j = 0; j < pasos; j++) {
            const a = p.x - cola * (j / pasos), b = p.x - cola * ((j + 1) / pasos);
            const ia = a * puntos, ib = b * puntos;
            if (ia < 0 || ib < 0 || ia > puntos || ib > puntos) continue;
            const alt = (q) => { const n = Math.min(puntos - 1, Math.floor(q)); return y - (f[n] + (f[n + 1] - f[n]) * (q - n)) * alto; };
            c.beginPath();
            c.moveTo(px(ia), alt(ia));
            c.lineTo(px(ib), alt(ib));
            c.lineWidth = this.e * (3 - 2 * j / pasos);
            c.strokeStyle = color(p.color, 1 - j / pasos);
            c.stroke();
          }
          if (p.x > 0 && p.x < 1) {
            const q = p.x * puntos, n = Math.min(puntos - 1, Math.floor(q)), X = px(q), Y = y - (f[n] + (f[n + 1] - f[n]) * (q - n)) * alto;
            const halo = c.createRadialGradient(X, Y, 0, X, Y, 16 * this.e);
            halo.addColorStop(0, color(p.color, 0.75));
            halo.addColorStop(1, color(p.color, 0));
            c.fillStyle = halo;
            c.fillRect(X - 16 * this.e, Y - 16 * this.e, 32 * this.e, 32 * this.e);
          }
        }
      }
    }
  };
})();
