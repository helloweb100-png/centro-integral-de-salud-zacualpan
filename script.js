/* ==========================================================================
   Centro Integral de Salud Zacualpan · «El latido que conecta»
   Un solo bucle rAF para scrub/inclinación/partículas. Todo el contenido es visible
   por defecto: las animaciones solo lo mejoran y siempre hay respaldo.
   ========================================================================== */

/* Número de WhatsApp (formato internacional sin «+»). Vacío = se ocultan los botones de WhatsApp y el envío del formulario. */
const WHATSAPP_NUMBER = "522216507567";

(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  root.classList.add("ok");

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const mqDesk = window.matchMedia("(min-width: 900px)");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const raf = (fn) => window.requestAnimationFrame(fn);
  const hasAnime = () => typeof window.anime === "function";

  /* ------------------------------------------------------------------ WhatsApp */
  const waUrl = (msg) => "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(msg);
  function applyWa(el) {
    if (!WHATSAPP_NUMBER) { el.hidden = true; return; }
    el.href = waUrl(el.dataset.wa || "");
    el.target = "_blank";
    el.rel = "noopener";
  }
  function setWa(el, msg) { el.dataset.wa = msg; applyWa(el); }
  $$("[data-wa]").forEach(applyWa);
  if (!WHATSAPP_NUMBER) {
    const send = $("#f-send"); if (send) send.hidden = true;
  }

  /* ------------------------------------------------------------------ Datos derivados */
  const espCards = $$("[data-esp]");
  const nEsp = espCards.length;
  $$("[data-count-esp]").forEach((el) => { el.textContent = nEsp; });
  const hudTot = $("#hud-tot"); if (hudTot) hudTot.textContent = String(nEsp).padStart(2, "0");

  function countTo(el, to, dur) {
    if (!hasAnime() || reduced) { el.textContent = to; return; }
    const o = { v: 0 };
    window.anime({ targets: o, v: to, round: 1, duration: dur || 1400, easing: "easeOutExpo", update: () => { el.textContent = o.v; } });
  }

  /* ------------------------------------------------------------------ Hora en Ciudad de México */
  function mxNow() {
    try {
      const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Mexico_City", weekday: "short", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
      const get = (t) => (parts.find((p) => p.type === t) || {}).value;
      const map = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
      let h = parseInt(get("hour"), 10); if (h === 24) h = 0;
      const m = parseInt(get("minute"), 10);
      const d = map[get("weekday")] || 1;
      return { d, h, m, open: d <= 5 && h >= 8 && h < 20 };
    } catch (e) {
      const n = new Date(); const d = n.getDay() === 0 ? 7 : n.getDay();
      return { d, h: n.getHours(), m: n.getMinutes(), open: d <= 5 && n.getHours() >= 8 && n.getHours() < 20 };
    }
  }
  function updateStatus() {
    const t = mxNow();
    const st = $("#status"), stTxt = $("#status-txt");
    if (st && stTxt) {
      st.classList.toggle("status--closed", !t.open);
      stTxt.textContent = t.open ? "Abierto ahora · cerramos a las 8:00 pm" : "Abrimos lunes a viernes desde las 8:00 am";
    }
    const hs = $("#hours-state");
    if (hs) {
      hs.classList.toggle("hours__state--closed", !t.open);
      hs.lastElementChild.textContent = t.open ? "Abierto ahora · cerramos a las 8:00 pm" : "Cerrado ahora · lunes a viernes de 8:00 a 20:00 h";
    }
    $$(".day").forEach((row) => {
      const now = $(".now", row);
      const isToday = Number(row.dataset.d) === t.d;
      const frac = (t.h + t.m / 60 - 8) / 12;
      if (isToday && frac >= 0 && frac <= 1) { now.hidden = false; now.style.setProperty("--x", (frac * 100).toFixed(1) + "%"); }
      else now.hidden = true;
    });
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* ------------------------------------------------------------------ Cargador */
  const loader = $("#loader"), pctEl = $("#loader-pct");
  const t0 = performance.now();
  const MIN = reduced ? 400 : 1200, CAP = reduced ? 600 : 1700;
  let finished = false;
  (function tickPct() {
    if (finished) return;
    pctEl.textContent = Math.min(99, Math.round(((performance.now() - t0) / MIN) * 100));
    raf(tickPct);
  })();
  function finish() {
    if (finished) return;
    finished = true;
    pctEl.textContent = "100";
    root.classList.add("loaded");
    onReady();
    setTimeout(() => {
      if (loader) loader.classList.add("done");
      root.classList.remove("is-loading");
    }, reduced ? 220 : 720);
  }
  const afterLoad = () => setTimeout(finish, Math.max(0, MIN - (performance.now() - t0)));
  if (document.readyState === "complete") afterLoad(); else window.addEventListener("load", afterLoad);
  setTimeout(finish, CAP);

  /* ------------------------------------------------------------------ Entrada del héroe */
  function splitInto(node, out) {
    node.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { out.appendChild(document.createTextNode(" ")); return; }
          const wd = document.createElement("span"); wd.className = "wd";
          Array.from(tok).forEach((c) => { const s = document.createElement("span"); s.className = "ch"; s.textContent = c; wd.appendChild(s); });
          out.appendChild(wd);
        });
      } else if (n.nodeType === 1) {
        const c = document.createElement(n.tagName.toLowerCase());
        c.className = (n.className ? n.className + " " : "") + "split";
        splitInto(n, c);
        out.appendChild(c);
      }
    });
  }
  function heroEntrance() {
    const h1 = $(".hero h1");
    if (hasAnime() && !reduced && h1) {
      const chars = [];
      $$(".hl", h1).forEach((hl) => {
        const txt = hl.textContent.trim();
        const vis = document.createElement("span"); vis.setAttribute("aria-hidden", "true");
        splitInto(hl, vis);
        const sr = document.createElement("span"); sr.className = "sr-only"; sr.textContent = txt;
        hl.textContent = ""; hl.style.perspective = "800px"; hl.append(sr, vis);
        chars.push(...$$(".ch", vis));
      });
      $$("em.split .ch", h1).forEach((ch, i, all) => {
        const k = all.length > 1 ? i / (all.length - 1) : 0;
        const a = [45, 212, 230], b = [255, 92, 138];
        ch.style.color = "rgb(" + a.map((v, j) => Math.round(v + (b[j] - v) * k)).join(",") + ")";
      });
      window.anime.set(chars, { opacity: 0, rotateX: -80, translateY: 30 });
      window.anime({ targets: chars, opacity: 1, rotateX: 0, translateY: 0, delay: window.anime.stagger(35, { start: 250 }), duration: 1100, easing: "easeOutExpo" });
      setTimeout(() => chars.forEach((c) => { c.style.opacity = 1; c.style.transform = "none"; }), 3600);
    }
    if (!reduced && Element.prototype.animate) {
      const ease = "cubic-bezier(.16,1,.3,1)";
      [".status", ".hero__sub", ".hero__cta", ".mini"].forEach((sel, i) => {
        const el = $(sel, $(".hero__copy")); if (!el) return;
        el.animate([{ opacity: 0, translate: "0 24px" }, { opacity: 1, translate: "0 0" }], { duration: 1000, delay: 500 + i * 140, easing: ease, fill: "backwards" });
      });
      $$(".gchip").forEach((c, i) => c.animate([{ opacity: 0, translate: "-40px 26px" }, { opacity: 1, translate: "0 0" }], { duration: 1000, delay: 1100 + i * 220, easing: ease, fill: "backwards" }));
      const bd = $(".badge3d__persp");
      if (bd) bd.animate([{ opacity: 0, scale: ".85" }, { opacity: 1, scale: "1" }], { duration: 1300, delay: 200, easing: ease, fill: "backwards" });
    }
    $$(".mini [data-count-esp]").forEach((el) => countTo(el, nEsp, 1600));
  }
  function onReady() { heroEntrance(); sweepReveal(); }

  /* ------------------------------------------------------------------ Encabezado + menú */
  const header = $("#header"), burger = $("#burger"), menu = $("#menu");
  const themed = $$("[data-theme]");
  let lastY = window.scrollY;
  function headerState() {
    const y = window.scrollY;
    const open = document.body.classList.contains("menu-open");
    if (!open) header.classList.toggle("is-hidden", y > lastY + 4 && y > 200 ? true : (y < lastY - 4 || y < 200) ? false : header.classList.contains("is-hidden"));
    lastY = y;
    let light = false;
    for (const s of themed) {
      const r = s.getBoundingClientRect();
      if (r.top <= 44 && r.bottom > 44) { light = s.dataset.theme === "light"; break; }
    }
    header.classList.toggle("is-light", light && !open);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    root.style.setProperty("--page", max > 0 ? clamp(y / max).toFixed(4) : 0);
  }
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    menu.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", open ? "false" : "true");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    if (open) { header.classList.remove("is-hidden"); const a = $("a", menu); if (a) setTimeout(() => a.focus({ preventScroll: true }), 300); }
    else headerState();
  }
  burger.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); burger.focus(); } });
  mqDesk.addEventListener && mqDesk.addEventListener("change", () => { if (mqDesk.matches) setMenu(false); });

  /* ------------------------------------------------------------------ Revelado (IO + respaldo por geometría) */
  const revealEls = $$(".reveal");
  const reveal = (el) => el.classList.add("in");
  let io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });
    revealEls.forEach((el) => io.observe(el));
  }
  function sweepReveal() {
    const vh = window.innerHeight;
    revealEls.forEach((el) => {
      if (el.classList.contains("in")) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.98 && r.bottom > 0) reveal(el);
    });
  }
  setTimeout(sweepReveal, 2000);
  setTimeout(sweepReveal, 4000);
  window.addEventListener("load", sweepReveal);

  /* ------------------------------------------------------------------ Scrub con inercia */
  const scrubs = [];
  function addScrub(el, mode, onp, disabled) { if (el) scrubs.push({ el, mode, cur: 0, last: -1, onp, disabled }); }
  function targetOf(s) {
    const r = s.el.getBoundingClientRect(), vh = window.innerHeight;
    if (s.mode === "sticky") { const d = r.height - vh; return d > 0 ? clamp(-r.top / d) : 0; }
    if (s.mode === "enter") return clamp((vh - r.top) / (vh * 0.8));
    return clamp((vh * 0.7 - r.top) / r.height);
  }
  function scrubFrame() {
    for (const s of scrubs) {
      if (s.disabled && s.disabled()) continue;
      const t = targetOf(s);
      s.cur = reduced ? t : s.cur + (t - s.cur) * 0.1;
      if (Math.abs(t - s.cur) < 0.0005) s.cur = t;
      if (Math.abs(s.cur - s.last) > 0.0002) {
        s.last = s.cur;
        s.el.style.setProperty("--p", s.cur.toFixed(4));
        if (s.onp) s.onp(s.cur);
      }
    }
  }

  /* ---- Manifiesto */
  (function manifesto() {
    const sec = $("#nosotros"), txt = $("#manifesto-text"), nums = $(".nums", sec);
    if (!txt) return;
    const frag = document.createDocumentFragment(), words = [];
    txt.childNodes.forEach((n) => {
      const isEm = n.nodeType === 1;
      const text = n.textContent;
      text.split(/(\s+)/).forEach((tok) => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(" ")); return; }
        const s = document.createElement("span"); s.className = "w" + (isEm ? " k" : ""); s.textContent = tok;
        frag.appendChild(s); words.push(s);
      });
    });
    txt.textContent = ""; txt.appendChild(frag);
    let lastLit = -1, numsDone = false;
    if (reduced) { words.forEach((w) => w.classList.add("on")); nums.classList.add("on"); return; }
    addScrub(sec, "sticky", (p) => {
      const lit = Math.floor(clamp((p - 0.06) / 0.72) * words.length + 0.001);
      if (lit !== lastLit) { words.forEach((w, i) => w.classList.toggle("on", i < lit)); lastLit = lit; }
      if (p > 0.85 && !numsDone) {
        numsDone = true; nums.classList.add("on");
        $$("[data-count], [data-count-esp]", nums).forEach((el) => countTo(el, el.hasAttribute("data-count") ? Number(el.dataset.count) : nEsp, 1500));
      }
    });
  })();

  /* ---- Pasillo de especialidades */
  const hall = $("#especialidades"), track = $("#track");
  const hallCards = $$(".card", track);
  let hallOn = false, maxX = 0, hallCur = 0, activeIdx = -1;
  const hudCur = $("#hud-cur"), dotsEl = $("#dots");
  let hudStrip = null;
  (function buildHud() {
    if (!hudCur) return;
    hudStrip = document.createElement("span"); hudStrip.className = "hud__strip";
    for (let i = 1; i <= nEsp; i++) { const s = document.createElement("span"); s.textContent = String(i).padStart(2, "0"); hudStrip.appendChild(s); }
    hudCur.textContent = ""; hudCur.appendChild(hudStrip);
    espCards.forEach(() => { const i = document.createElement("i"); dotsEl.appendChild(i); });
  })();
  function setActive(i) {
    if (i === activeIdx) return;
    activeIdx = i;
    const idx = Math.min(i, nEsp - 1);
    if (hudStrip) hudStrip.style.transform = "translateY(" + -idx + "em)";
    $$("i", dotsEl).forEach((d, k) => d.classList.toggle("on", k === idx));
    const c = hallCards[i];
    hall.style.setProperty("--tint", c && c.dataset.tint ? c.dataset.tint : "#1F2C73");
  }
  function layoutHall() {
    const should = mqDesk.matches && !reduced;
    if (should !== hallOn) {
      hallOn = should;
      hall.classList.toggle("hall--on", hallOn);
      if (!hallOn) { hall.style.height = ""; track.style.transform = ""; hallCards.forEach((c) => { c.style.removeProperty("--off"); c.style.removeProperty("--abs"); }); }
      $$("img", track).forEach((im) => { im.loading = "eager"; });
    }
    if (hallOn) {
      track.style.transform = "none";
      maxX = Math.max(0, track.scrollWidth - window.innerWidth);
      hall.style.height = Math.round(maxX + window.innerHeight) + "px";
    }
  }
  function hallFrame(p) {
    if (!hallOn) return;
    const x = p * maxX, vw = window.innerWidth;
    track.style.transform = "translate3d(" + (-x).toFixed(1) + "px,0,0)";
    let best = 0, bestAbs = 9;
    hallCards.forEach((c, i) => {
      const w = c.offsetWidth;
      const off = (c.offsetLeft + w / 2 - x - vw / 2) / w;
      const abs = Math.min(1, Math.abs(off));
      c.style.setProperty("--off", clamp(off, -2, 2).toFixed(3));
      c.style.setProperty("--abs", abs.toFixed(3));
      if (Math.abs(off) < bestAbs) { bestAbs = Math.abs(off); best = i; }
    });
    setActive(best);
  }
  addScrub(hall, "sticky", hallFrame, () => !hallOn);
  track.addEventListener("scroll", () => {
    if (hallOn) return;
    raf(() => {
      const r = track.getBoundingClientRect(), mid = r.left + r.width / 2;
      let best = 0, bd = 1e9;
      hallCards.forEach((c, i) => { const cr = c.getBoundingClientRect(); const d = Math.abs(cr.left + cr.width / 2 - mid); if (d < bd) { bd = d; best = i; } });
      setActive(best);
    });
  }, { passive: true });
  setActive(0);
  layoutHall();
  hallCards.forEach((c) => {
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", (e.clientX - r.left).toFixed(0) + "px");
      c.style.setProperty("--my", (e.clientY - r.top).toFixed(0) + "px");
    });
  });

  /* ---- Póster de depilación y línea de tiempo */
  addScrub($(".depil__poster"), "enter");
  const tl = $("#tl");
  const tlItems = $$(".tl__item", tl);
  addScrub(tl, "line", (p) => { tlItems.forEach((it, i) => it.classList.toggle("on", p >= (i + 0.3) / 4 * 0.92)); });

  /* ------------------------------------------------------------------ Hero: partículas, inclinación, nodos */
  const hero = $("#inicio");
  const cv = $("#particles"), ctx = cv.getContext("2d");
  let pw = 0, ph = 0, dpr = 1, parts = [], partRun = false, mouse = { x: -999, y: -999 };
  const colors = ["45,212,230", "217,47,95", "255,255,255"];
  function initParticles() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    pw = cv.clientWidth; ph = cv.clientHeight;
    cv.width = pw * dpr; cv.height = ph * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = pw < 900 ? 34 : 78;
    parts = [];
    for (let i = 0; i < n; i++) {
      const cross = Math.random() < 0.3, sp = 0.08 + Math.random() * 0.22, a = Math.random() * 6.283;
      parts.push({ x: Math.random() * pw, y: Math.random() * ph, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, cross, r: cross ? 5 + Math.random() * 4 : 1 + Math.random() * 1.4, c: colors[(Math.random() * 3) | 0], o: 0.18 + Math.random() * 0.32 });
    }
    drawParticles(true);
  }
  function drawParticles(still) {
    ctx.clearRect(0, 0, pw, ph);
    const lines = pw >= 900;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (!still) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = pw + 10; else if (p.x > pw + 10) p.x = -10;
        if (p.y < -10) p.y = ph + 10; else if (p.y > ph + 10) p.y = -10;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 14400) { const d = Math.sqrt(d2) || 1, f = (120 - d) / 120; p.x += (dx / d) * f * 2.2; p.y += (dy / d) * f * 2.2; }
      }
      ctx.fillStyle = ctx.strokeStyle = "rgba(" + p.c + "," + p.o + ")";
      if (p.cross) {
        ctx.lineWidth = 1.5; ctx.beginPath();
        ctx.moveTo(p.x - p.r / 2, p.y); ctx.lineTo(p.x + p.r / 2, p.y);
        ctx.moveTo(p.x, p.y - p.r / 2); ctx.lineTo(p.x, p.y + p.r / 2); ctx.stroke();
      } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
      if (lines && !still) {
        for (let j = i + 1; j < parts.length; j++) {
          const q = parts[j], dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
          if (d2 < 12100) { ctx.strokeStyle = "rgba(45,212,230," + (0.14 * (1 - d2 / 12100)).toFixed(3) + ")"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
      }
    }
  }
  initParticles();
  let rzT; window.addEventListener("resize", () => { clearTimeout(rzT); rzT = setTimeout(() => { initParticles(); layoutHall(); }, 200); });
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { partRun = es[0].isIntersecting && !reduced; }).observe(hero);
  else partRun = !reduced;

  const tilt = $("#tilt");
  const tg = { x: 0, y: 0 }, tc = { x: 0, y: 0 };
  if (finePointer && !reduced) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      tg.x = (e.clientX / window.innerWidth - 0.5) * 2; tg.y = (e.clientY / window.innerHeight - 0.5) * 2;
    });
    hero.addEventListener("pointerleave", () => { mouse.x = mouse.y = -999; tg.x = tg.y = 0; });
  }

  /* Anillo de nodos + rótulo */
  const nodesEl = $("#nodes"), roleEl = $("#role");
  const names = espCards.map((c) => $("h3", c).textContent);
  names.forEach((_, i) => { const n = document.createElement("i"); n.style.setProperty("--a", (i * 360 / names.length).toFixed(2) + "deg"); nodesEl.appendChild(n); });
  const nodeList = $$("i", nodesEl);
  let ni = 0;
  function pulseNode() {
    nodeList.forEach((n, i) => n.classList.toggle("on", i === ni));
    roleEl.classList.remove("swap"); void roleEl.offsetWidth;
    roleEl.textContent = names[ni]; roleEl.classList.add("swap");
    ni = (ni + 1) % names.length;
  }
  pulseNode();
  setInterval(pulseNode, 1800);

  /* Botones magnéticos */
  if (finePointer && !reduced) {
    $$("[data-magnet]").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px " + ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + "px";
      });
      b.addEventListener("pointerleave", () => { b.style.translate = ""; });
    });
  }

  /* ------------------------------------------------------------------ Bucle único */
  function frame() {
    scrubFrame();
    if (finePointer && !reduced && tilt) {
      tc.x += (tg.x - tc.x) * 0.08; tc.y += (tg.y - tc.y) * 0.08;
      tilt.style.transform = "rotateX(" + (-tc.y * 14).toFixed(2) + "deg) rotateY(" + (tc.x * 14).toFixed(2) + "deg)";
    }
    if (partRun && !document.hidden) drawParticles(false);
    raf(frame);
  }
  raf(frame);
  scrubFrame();

  /* Scroll / resize */
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    raf(() => { ticking = false; headerState(); sweepReveal(); updateWire(); });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { raf(() => { onScroll(); updateWire(); }); });
  window.addEventListener("load", () => { layoutHall(); headerState(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutHall);
  headerState();

  /* ------------------------------------------------------------------ Orientador */
  const chips = $$(".ochip"), result = $("#result"), grid = $("#orient-grid"), wire = $("#wire"), wirePath = $("#wire-path");
  const resMedia = $("#res-media"), resEsp = $("#res-esp"), resPro = $("#res-pro"), resAlso = $("#res-also"), resCta = $("#res-cta");
  let activeChip = chips[0];
  const bySlug = (s) => $('[data-esp="' + s + '"]');
  const hasPerson = (t) => /^(Dra?\.|Lic\.|Nutri|Psic\.|Esp\.)/.test(t);
  function selectChip(btn, userAction) {
    activeChip = btn;
    chips.forEach((c) => c.setAttribute("aria-pressed", c === btn ? "true" : "false"));
    const slugs = btn.dataset.t.split(",");
    const main = bySlug(slugs[0]);
    const esp = $("h3", main).textContent, pro = $(".card__pro", main).textContent;
    const person = hasPerson(pro);
    resEsp.textContent = esp;
    resPro.textContent = person ? pro : $(".card__note", main).textContent;
    const others = slugs.slice(1).map((s) => $("h3", bySlug(s)).textContent);
    resAlso.textContent = others.length ? "También te puede ayudar: " + others.join(" y ") + "." : "Con cita previa, de lunes a viernes.";
    resCta.textContent = person ? "Estoy listo, agendar con " + pro : "Estoy listo, agendar mi cita";
    const motivo = btn.dataset.motivo.charAt(0).toLowerCase() + btn.dataset.motivo.slice(1);
    setWa(resCta, "Hola, " + motivo + ". Quiero agendar una cita de " + esp + (person ? " con " + pro : "") + " en el Centro Integral de Salud Zacualpan.");
    const media = $(".card__img", main).cloneNode(true);
    const n = $(".card__n", media); if (n) n.remove();
    $$("img", media).forEach((im) => { im.loading = "eager"; });
    resMedia.textContent = ""; resMedia.appendChild(media);
    if (userAction) {
      result.classList.remove("flip"); void result.offsetWidth; result.classList.add("flip");
      raf(() => { updateWire(); wirePath.classList.remove("draw"); void wirePath.getBoundingClientRect(); wirePath.classList.add("draw"); });
    }
  }
  function updateWire() {
    if (!activeChip || !wirePath) return;
    const g = grid.getBoundingClientRect();
    if (g.bottom < 0 || g.top > window.innerHeight) return;
    const b = activeChip.getBoundingClientRect(), r = result.getBoundingClientRect();
    const x1 = b.right - g.left, y1 = b.top + b.height / 2 - g.top;
    let d;
    if (mqDesk.matches) {
      const x2 = r.left - g.left, y2 = r.top + 70 - g.top, xm = x2 - 28;
      d = "M" + x1 + "," + y1 + " H" + xm + " V" + y2 + " H" + (x2 - 70) + " l10,0 l8,-14 l10,28 l8,-14 H" + x2;
    } else {
      const cx = r.left + r.width / 2 - g.left, xb = b.left + b.width / 2 - g.left, yb = b.bottom - g.top;
      const y2 = r.top - g.top, ym = y2 - 16;
      d = "M" + xb + "," + yb + " V" + ym + " H" + (cx - 40) + " l10,0 l8,-12 l10,24 l8,-12 H" + cx + " V" + y2;
    }
    wirePath.setAttribute("d", d);
  }
  chips.forEach((c) => c.addEventListener("click", () => selectChip(c, true)));
  selectChip(chips[0], false);

  /* ------------------------------------------------------------------ Bento: foco de luz e inclinación */
  $$("[data-tilt]").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      b.style.setProperty("--mx", (px * 100).toFixed(1) + "%"); b.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      if (finePointer && !reduced && mqDesk.matches) { b.style.setProperty("--ry", ((px - 0.5) * 10).toFixed(2) + "deg"); b.style.setProperty("--rx", ((0.5 - py) * 10).toFixed(2) + "deg"); }
    });
    b.addEventListener("pointerleave", () => { b.style.setProperty("--rx", "0deg"); b.style.setProperty("--ry", "0deg"); });
  });

  /* ------------------------------------------------------------------ Equipo */
  (function team() {
    const rows = $$(".row"), items = $$(".prev__item");
    let cur = 0;
    function activate(i) {
      rows.forEach((r, k) => r.classList.toggle("active", k === i));
      if (i === cur) return;
      const prev = items[cur];
      items.forEach((it) => it.classList.remove("on"));
      if (prev) { prev.classList.add("was"); setTimeout(() => prev.classList.remove("was"), 1000); }
      if (items[i]) items[i].classList.add("on");
      cur = i;
    }
    activate(0); rows[0].classList.add("active");
    if ("IntersectionObserver" in window) {
      const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) activate(rows.indexOf(e.target)); }), { rootMargin: "-45% 0px -45% 0px" });
      rows.forEach((r) => o.observe(r));
    }
  })();

  /* ------------------------------------------------------------------ Depilación */
  (function planner() {
    const f = $("#planner"); if (!f) return;
    const sum = $("#plan-sum"), cta = $("#plan-cta");
    function update() {
      const plan = $('input[name="plan"]:checked', f);
      const zones = $$('.zone input:checked', f).map((z) => z.value);
      const price = plan.dataset.price;
      sum.textContent = "Tu plan: " + plan.value + (zones.length ? " · " + zones.join(" + ") : "") + " · " + price;
      setWa(cta, "Hola, quiero mi primera sesión de depilación láser Soprano Titanium Ice. Plan: " + plan.value + " (" + price + "). Zonas: " + (zones.length ? zones.join(", ") : "por definir") + ".");
    }
    f.addEventListener("change", update);
    update();
  })();

  /* ------------------------------------------------------------------ Carteles + lightbox */
  const mqTracks = $$(".mq__track");
  const posterBtns = $$(".mq__track .pst");
  const items = [], seen = {};
  posterBtns.forEach((b) => {
    if (seen[b.dataset.poster]) return;
    seen[b.dataset.poster] = items.length;
    const im = $("img", b);
    items.push({ key: b.dataset.poster, tema: b.dataset.tema, full: b.dataset.full, alt: im.alt, btn: b });
  });
  mqTracks.forEach((t) => {
    Array.from(t.children).forEach((c) => { const k = c.cloneNode(true); k.setAttribute("aria-hidden", "true"); k.tabIndex = -1; t.appendChild(k); });
  });
  const lb = $("#lb"), lbImg = $("#lb-img"), lbCount = $("#lb-count"), lbCta = $("#lb-cta"), lbClose = $("#lb-close"), lbPrev = $("#lb-prev"), lbNext = $("#lb-next"), lbStage = $("#lb-stage");
  let lbIdx = 0, lbOpener = null, lbOpen = false;
  const EASE = "cubic-bezier(.16,1,.3,1)";
  function thumbOf(it) { return $("img", it.btn); }
  function showItem(idx, mode, dir, fromEl) {
    const it = items[idx]; lbIdx = idx;
    lbCount.textContent = (idx + 1) + " / " + items.length;
    setWa(lbCta, "Hola, me interesa la consulta de " + it.tema + " del Centro Integral de Salud Zacualpan. ¿Me ayudan a agendar una cita?");
    const th = thumbOf(it);
    lbImg.alt = it.alt;
    lbImg.src = th.currentSrc || th.src;
    const go = () => {
      if (Element.prototype.animate && !reduced) {
        if (mode === "flip" && fromEl) {
          const a = fromEl.getBoundingClientRect(), b = lbImg.getBoundingClientRect();
          if (b.width && a.width) lbImg.animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + (a.width / b.width) + "," + (a.height / b.height) + ")" }, { transform: "none" }], { duration: 600, easing: EASE });
        } else if (mode === "slide") lbImg.animate([{ opacity: 0, transform: "translateX(" + (dir * 50) + "px)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: EASE });
        else lbImg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
      }
      const big = new Image();
      big.onload = () => { if (lbIdx === idx) lbImg.src = it.full; };
      big.src = it.full;
    };
    if (lbImg.complete && lbImg.naturalWidth) go();
    else { lbImg.onload = () => { lbImg.onload = null; go(); }; }
  }
  function openLb(key, fromEl) {
    const idx = seen[key]; if (idx === undefined) return;
    lbOpener = document.activeElement; lbOpen = true;
    lb.hidden = false; document.body.classList.add("lb-open");
    showItem(idx, "flip", 0, fromEl);
    lbClose.focus({ preventScroll: true });
  }
  function closeLb() {
    if (!lbOpen) return; lbOpen = false;
    const th = thumbOf(items[lbIdx]), a = th.getBoundingClientRect(), b = lbImg.getBoundingClientRect();
    const done = () => {
      lb.hidden = true; document.body.classList.remove("lb-open");
      if (lbOpener && lbOpener.focus) lbOpener.focus({ preventScroll: true });
    };
    const visible = a.width > 0 && a.bottom > 0 && a.top < window.innerHeight && a.right > 0 && a.left < window.innerWidth;
    if (Element.prototype.animate && !reduced && visible && b.width) {
      lbImg.animate([{ transform: "none" }, { transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + (a.width / b.width) + "," + (a.height / b.height) + ")" }], { duration: 450, easing: EASE, fill: "forwards" }).onfinish = done;
    } else done();
  }
  const nav = (d) => showItem((lbIdx + d + items.length) % items.length, "slide", d);
  $("#carteles").addEventListener("click", (e) => {
    const b = e.target.closest(".pst"); if (!b) return;
    openLb(b.dataset.poster, $("img", b));
  });
  $$("[data-lb]").forEach((b) => b.addEventListener("click", () => openLb(b.dataset.lb, null)));
  lbClose.addEventListener("click", closeLb);
  $("[data-close]", lb).addEventListener("click", closeLb);
  lbPrev.addEventListener("click", () => nav(-1));
  lbNext.addEventListener("click", () => nav(1));
  lbCta.addEventListener("click", () => setTimeout(closeLb, 200));
  document.addEventListener("keydown", (e) => {
    if (!lbOpen) return;
    if (e.key === "Escape") closeLb();
    else if (e.key === "ArrowLeft") nav(-1);
    else if (e.key === "ArrowRight") nav(1);
    else if (e.key === "Tab") {
      const f = [lbClose, lbPrev, lbNext, lbCta].filter((x) => !x.hidden);
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      else if (i === -1) { e.preventDefault(); f[0].focus(); }
    }
  });
  let sx = null;
  lbStage.addEventListener("pointerdown", (e) => { sx = e.clientX; });
  lbStage.addEventListener("pointerup", (e) => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) nav(dx < 0 ? 1 : -1); });

  /* ------------------------------------------------------------------ Dirección */
  const copyBtn = $("#copy-addr"), toast = $("#toast");
  if (copyBtn) copyBtn.addEventListener("click", async () => {
    const txt = "Carretera Cuautla #12, Zacualpan de Amilpas, Morelos";
    let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {
      const t = document.createElement("textarea"); t.value = txt; t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select();
      try { ok = document.execCommand("copy"); } catch (e2) { ok = false; } t.remove();
    }
    toast.textContent = ok ? "Dirección copiada. ¡Te esperamos!" : "No se pudo copiar. Selecciónala y cópiala manualmente.";
    setTimeout(() => { toast.textContent = ""; }, 3500);
  });

  /* ------------------------------------------------------------------ Formulario → WhatsApp */
  (function form() {
    const f = $("#form-cita"); if (!f) return;
    const nombre = $("#f-nombre"), sel = $("#f-esp"), ok = $("#f-ok");
    function setErr(input, id, msg) {
      const box = input.closest(".field"), p = $("#" + id);
      box.classList.toggle("invalid", !!msg); input.setAttribute("aria-invalid", msg ? "true" : "false"); p.textContent = msg;
    }
    nombre.addEventListener("input", () => { if (nombre.value.trim()) setErr(nombre, "e-nombre", ""); });
    sel.addEventListener("change", () => setErr(sel, "e-esp", ""));
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = nombre.value.trim(), esp = sel.value;
      setErr(nombre, "e-nombre", name ? "" : "Escribe tu nombre para poder atenderte.");
      setErr(sel, "e-esp", esp ? "" : "Elige una especialidad para orientarte mejor.");
      if (!name) { nombre.focus(); return; }
      if (!esp) { sel.focus(); return; }
      if (!WHATSAPP_NUMBER) return;
      const quien = $('input[name="quien"]:checked', f).value, hora = $('input[name="hora"]:checked', f).value, extra = $("#f-msg").value.trim();
      const cita = esp.indexOf("No lo sé") === 0 ? "Quiero agendar una cita, pero no sé con qué especialista empezar: ¿me orientan?" : "Quiero agendar una cita de " + esp + " para " + quien + ".";
      const msg = "Hola, soy " + name + ". " + cita + " Horario preferido: " + hora + "." + (extra ? " " + extra : "");
      ok.hidden = false;
      setTimeout(() => { window.open(waUrl(msg), "_blank", "noopener"); }, 500);
      setTimeout(() => { ok.hidden = true; }, 4000);
    });
  })();

  /* ------------------------------------------------------------------ WhatsApp flotante: burbuja */
  (function bubble() {
    const w = $("#wa-float"); if (!w || !WHATSAPP_NUMBER) { if (w) w.hidden = true; return; }
    let passed = false;
    const show = () => { w.classList.add("show-bubble"); setTimeout(() => w.classList.remove("show-bubble"), 6000); };
    setTimeout(show, 6000);
    window.addEventListener("scroll", () => {
      if (!passed && window.scrollY > hero.offsetHeight) { passed = true; setTimeout(show, 600); }
    }, { passive: true });
  })();
})();
