/* =========================================================
   UBICACIÓN: pegá acá el link exacto de Google Maps
   (por ejemplo "https://maps.app.goo.gl/xxxxxxxx").
   ========================================================= */
const MAPS_URL = "https://maps.app.goo.gl/4v2qa2KdPBhVhmJt7";

(function () {
  const mapa = document.getElementById("btn-mapa");
  if (MAPS_URL) {
    mapa.href = MAPS_URL;
  } else {
    mapa.addEventListener("click", (e) => e.preventDefault());
  }

  const card = document.getElementById("tarjeta");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Valores pseudo-aleatorios estables (cada recorte entra distinto)
  let seed = 11;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const between = (a, b) => a + (b - a) * rnd();

  const pieces = [...card.querySelectorAll(".pc, .tx")];

  pieces.forEach((el) => {
    const from = el.dataset.from || (rnd() < 0.5 ? "l" : "r");
    let fx = 0, fy = 0;
    if (from === "l") { fx = between(-45, -30); fy = between(-8, 10); }
    if (from === "r") { fx = between(30, 45); fy = between(-8, 10); }
    if (from === "t") { fx = between(-12, 12); fy = between(-28, -18); }
    if (from === "b") { fx = between(-10, 10); fy = between(18, 28); }
    if (el.classList.contains("big")) { fx = (rnd() < 0.5 ? -1 : 1) * between(22, 34); fy = between(-4, 6); }
    el.cfg = {
      fx, fy,                                  // en % del ancho de la tarjeta
      fr: between(-14, 14),                    // giro inicial (deg)
      dur: between(1.05, 1.3) * 1000,          // duración de la entrada (ms)
      jd: between(1.8, 2.6) * 1000,            // duración de un ciclo de flotado (ms)
      d: 0,                                    // retraso (ms)
    };
  });

  // Letras recortadas: la mitad izquierda entra desde la izquierda y la mitad
  // derecha desde la derecha, de afuera de la tarjeta, una detrás de la otra
  // en el orden de lectura.
  card.querySelectorAll(".word").forEach((w) => {
    [...w.querySelectorAll(".pc")]
      .sort((a, b) => parseFloat(a.style.getPropertyValue("--x")) - parseFloat(b.style.getPropertyValue("--x")))
      .forEach((el, i) => {
        const x = parseFloat(el.style.getPropertyValue("--x"));
        const wd = parseFloat(el.style.getPropertyValue("--w"));
        const c = el.cfg;
        c.stop = true;
        c.dur = 420;                            // llega rápido, a saltos grandes
        c.d = i * 55;                           // la siguiente sale enseguida detrás
        if (w.getAttribute("aria-label") === "TO") c.d = 460 + i * 120; // el TO termina justo después que LICENCIADA
        c.hop = 34;                             // alto de cada saltito (px del PSD)
        c.wob = 7;                              // giro suelto de cada cuadro (deg)
        c.fx = el.dataset.from === "l" ? -((x + wd) / 1242) * 100 - 4 : ((1242 - x) / 1242) * 100 + 4;
        c.fy = between(-3, 3);
        c.fr = (el.dataset.from === "l" ? -1 : 1) * between(12, 22);
      });
  });

  // Recortes de los costados: se arrastran desde su borde a saltitos (stop-motion)
  card.querySelectorAll(".side").forEach((el) => {
    const x = parseFloat(el.style.getPropertyValue("--x"));
    const wd = parseFloat(el.style.getPropertyValue("--w"));
    const c = el.cfg;
    c.stop = true;
    c.dur = between(520, 680);
    c.d = between(0, 220);
    c.fx = el.dataset.from === "l" ? -((x + wd) / 1242) * 100 - 3 : ((1242 - x) / 1242) * 100 + 3;
    c.fy = between(-4, 4);
    c.fr = (el.dataset.from === "l" ? -1 : 1) * between(10, 20);
    c.hop = 36;
    c.wob = 5;
  });

  // Todo lo demás (textos y recortes del centro) aparece en su lugar, desde atrás
  pieces.forEach((el) => {
    if (!el.cfg.stop) { el.cfg.pop = true; el.cfg.d = between(0, 120); }
  });

  // Destellos: estrellas en los espacios libres (centro x, centro y, tamaño en px del PSD)
  const SPARKS = [
    [340, 60, 55], [720, 60, 56], [120, 680, 60], [1080, 700, 62],
    [300, 1140, 71], [980, 1160, 69], [220, 1520, 59], [960, 1540, 70],
    [60, 2100, 67], [1160, 2140, 58], [360, 2360, 62], [740, 2360, 78],
    [220, 2720, 57], [840, 2800, 59], [400, 3060, 78], [280, 3580, 65],
    [880, 3580, 76], [1180, 3820, 71], [340, 4120, 60], [740, 4120, 57],
    [1000, 5740, 55], [920, 6140, 56], [320, 6180, 69], [1180, 6420, 70],
    [60, 6540, 57], [400, 6760, 62], [780, 6760, 64],
  ];
  const sparks = SPARKS.map(([x, y, sz]) => {
    const sp = document.createElement("div");
    sp.className = "sp";
    sp.setAttribute("aria-hidden", "true");
    sp.style.cssText = `--x:${x};--y:${y};--s:${sz}`;
    sp.cfg = {
      td: between(3.8, 5.6) * 1000,
      tdl: between(0, 4) * 1000,
      tr: (rnd() < 0.5 ? -1 : 1) * Math.round(between(60, 110)),
    };
    sp.innerHTML = '<img src="img/estrella.webp" width="240" height="230" alt="" loading="lazy" decoding="async">';
    card.prepend(sp);
    return sp;
  });

  if (reduce || !("IntersectionObserver" in window) || !Element.prototype.animate) {
    pieces.forEach((el) => ((el.querySelector(".in") || el).style.opacity = "1"));
    return;
  }

  /* ---------- Animaciones livianas ----------
     Web Animations con valores fijos (px / deg), solo transform y opacity:
     el celular las corre en la GPU sin recalcular estilos en cada cuadro. */
  const W = () => card.clientWidth;          // ancho de la tarjeta en px
  const U = () => W() / 1242;                // 1 px del PSD
  const loops = new Map();                   // elemento -> animación infinita (para pausar)
  const visible = new Set();
  const EASE_DRAG = "cubic-bezier(.25,.75,.3,1)";

  // Entrada tipo recorte arrastrado
  function drag(target, c) {
    const fx = (c.fx * W()) / 100, fy = (c.fy * W()) / 100, fr = c.fr;
    return target.animate([
      { offset: 0, opacity: 0, transform: `translate(${fx}px,${fy}px) rotate(${fr}deg) scale(1.08)`, easing: EASE_DRAG },
      { offset: 0.15, opacity: 1, easing: EASE_DRAG },
      { offset: 0.65, transform: `translate(${-0.03 * fx}px,${-0.03 * fy}px) rotate(${-0.1 * fr}deg) scale(1.02)`, easing: EASE_DRAG },
      { offset: 1, opacity: 1, transform: "none" },
    ], { duration: c.dur, delay: c.d, fill: "backwards" });
  }

  // Entrada stop-motion de las letras: se arrastran desde afuera a saltitos
  // (cuadros fijos, sin interpolar), con pequeños rebotes y giros sueltos.
  function dragStop(target, c) {
    const N = Math.max(6, Math.round(c.dur / 65)); // cuadros fijos (~15 por segundo)
    const fx = (c.fx * W()) / 100, fy = (c.fy * W()) / 100, h = (c.hop || 14) * U();
    const frames = [];
    for (let k = 0; k <= N; k++) {
      const t = k / N, p = 1 - Math.pow(1 - t, 1.6), rest = 1 - p;
      const hop = k === N ? 0 : (k % 2 ? -h : h * 0.3) * (0.4 + rest);
      const wob = k === N ? 0 : (k % 2 ? 1 : -1) * between(0.5, 1) * (c.wob || 4) * (0.3 + rest);
      frames.push({
        offset: t,
        opacity: 1,
        transform: k === N ? "none"
          : `translate(${fx * rest}px,${fy * rest + hop}px) rotate(${c.fr * rest + wob}deg)`,
        easing: "steps(1,end)",
      });
    }
    return target.animate(frames, { duration: c.dur, delay: c.d, fill: "backwards" });
  }

  // Aparece en su lugar desde atrás: chico, desenfocado y transparente -> nítido
  function pop(target, c) {
    return target.animate([
      { opacity: 0, transform: "scale(.84)", filter: "blur(6px)" },
      { opacity: 1, transform: "none", filter: "blur(0px)" },
    ], { duration: 450, delay: c.d, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" });
  }

  // Entrada sutil de textos secundarios
  function rise(el) {
    return el.animate([
      { opacity: 0, transform: `translateY(${30 * U()}px)` },
      { opacity: 1, transform: "none" },
    ], { duration: 900, delay: el.cfg.d, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
  }

  // Semi-flotado stop-motion (saltos cortos y sutiles)
  function jig(el) {
    let j = 3, ang = 0.8;
    if (el.classList.contains("lt") || el.classList.contains("num")) { j = 2.5; ang = 1.4; }
    if (el.classList.contains("side")) { j = 4.5; ang = 1; }
    if (el.classList.contains("btn")) { j = 1.5; ang = 0.4; }
    j *= U();
    const k = (x, y, r) => ({ transform: `translate(${x * j}px,${y * j}px) rotate(${r * ang}deg)`, easing: "steps(1,end)" });
    return el.querySelector(".fl").animate(
      [k(0, 0, 0), k(0.8, -1, 1), k(-0.6, 0.4, -0.6), k(0.3, 0.9, 0.5), k(0, 0, 0)],
      { duration: el.cfg.jd, iterations: Infinity }
    );
  }

  // Destello de estrella: crece, gira suave y se desvanece
  function twinkle(sp) {
    const { tr, td, tdl } = sp.cfg, e = "ease-in-out";
    return sp.firstChild.animate([
      { offset: 0, opacity: 0, transform: "scale(.2) rotate(0deg)", easing: e },
      { offset: 0.22, opacity: 0.85, transform: `scale(1) rotate(${tr * 0.45}deg)`, easing: e },
      { offset: 0.48, opacity: 0, transform: `scale(.35) rotate(${tr}deg)`, easing: e },
      { offset: 1, opacity: 0, transform: `scale(.2) rotate(${tr}deg)` },
    ], { duration: td, delay: tdl, iterations: Infinity });
  }

  function start(el) {
    const isPiece = el.classList.contains("pc");
    const target = isPiece ? el.querySelector(".in") : el;
    const anim = el.cfg.stop ? dragStop(target, el.cfg)
      : el.cfg.pop ? pop(target, el.cfg)
      : isPiece || el.classList.contains("big") ? drag(target, el.cfg) : rise(el);
    target.style.opacity = "1";
    anim.finished.then(() => {
      anim.cancel();                         // libera la capa de la GPU al terminar
      if (isPiece) {
        const a = jig(el);
        loops.set(el, a);
        if (!visible.has(el)) a.pause();
      }
    }).catch(() => {});
  }

  // Aparece al bajar
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        reveal.unobserve(en.target);
        start(en.target);
      }
    });
  }, { rootMargin: "0px 0px -4% 0px", threshold: 0.05 });

  // Pausa lo que sale de pantalla (ahorra batería)
  const idle = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      const el = en.target;
      if (en.isIntersecting) {
        visible.add(el);
        if (el.classList.contains("sp") && !loops.has(el)) loops.set(el, twinkle(el));
        const a = loops.get(el);
        if (a) a.play();
      } else {
        visible.delete(el);
        const a = loops.get(el);
        if (a) a.pause();
      }
    });
  }, { rootMargin: "15% 0px" });

  pieces.forEach((el) => { reveal.observe(el); idle.observe(el); });
  sparks.forEach((el) => idle.observe(el));
})();
