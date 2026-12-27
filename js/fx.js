// ลูกเล่นของหน้าเว็บ: โหมดจัดเต็ม (3D + แอนิเมชันตอนเลื่อน) และโหมดเบา (สำหรับเครื่องสเปกต่ำ)
// โหมดจัดเต็มโหลด GSAP, ScrollTrigger, Lenis และ Three.js จาก CDN เมื่อต้องใช้เท่านั้น
import { createNexy } from "./nexy3d.js";

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const root = document.documentElement;
const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LIBS = {
  three: "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
  gsap: "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js",
  st: "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js",
  lenis: "https://unpkg.com/lenis@1.1.13/dist/lenis.min.js"
};

export const mouse = { x: 0, y: 0, cx: -200, cy: -200 };
addEventListener("pointermove", (e) => { mouse.cx = e.clientX; mouse.cy = e.clientY; mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = -(e.clientY / innerHeight * 2 - 1); }, { passive: true });

const F = {
  mode: root.dataset.mode === "full" ? "full" : "lite", chosen: !!window.__chosen,
  libs: false, libP: null, gl: null, lenis: null, lenisRaf: null, velTick: null,
  ctx: null, route: "", offs: [], ticks: [], timers: [], io: null,
  introDone: false, busy: false, mob: innerWidth < 760,
  notify: () => {}, rerender: () => {}, cursorTick: null, cursorOver: null, fpsTick: null
};
const G = () => window.gsap;
const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); F.offs.push(() => el.removeEventListener(ev, fn, o)); };
const store = { get(k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } }, set(k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} } };

export const getMode = () => F.mode;

/* ---------- loading ---------- */
const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.appendChild(s); });
function loadLibs(onP, extra) {
  if (F.libP) { onP(1); return F.libP; }
  let done = 0; const total = 5 + (extra ? 1 : 0); const tick = () => onP(++done / total);
  const one = (src) => loadScript(src).then(tick, (e) => { tick(); throw e; });
  const fonts = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(2500)]).then(tick);
  const jobs = [one(LIBS.three), one(LIBS.gsap).then(() => one(LIBS.st)), one(LIBS.lenis), fonts];
  if (extra) jobs.push(Promise.race([extra, wait(5000)]).then(tick, tick));
  F.libP = Promise.allSettled(jobs).then(() => { if (!window.gsap || !window.ScrollTrigger) { F.libP = null; throw new Error("gsap"); } });
  return F.libP;
}
let shown = 0;
function progress(p) {
  const target = Math.round(p * 100), from = shown, t0 = performance.now();
  const lp = $("#ldPct"), lb = $("#ldBar"), ws = $("#wpS");
  const step = (now) => { const k = Math.min(1, (now - t0) / 350); shown = Math.round(from + (target - from) * k); if (lp) { lp.textContent = shown; lb.style.setProperty("--p", shown / 100); } if (ws && F.busy) ws.textContent = "กำลังโหลด " + shown + "%"; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function hideLoader(now) {
  const ld = $("#loader"); if (!ld) return;
  if (now) { ld.remove(); return; }
  ld.classList.add("out"); setTimeout(() => ld.remove(), 1100);
}

/* ---------- full mode: global parts ---------- */
function enterFull() {
  const gsap = G(), ST = window.ScrollTrigger; gsap.registerPlugin(ST);
  if (window.Lenis) {
    F.lenis = new window.Lenis({ lerp: 0.09 });
    F.lenis.on("scroll", ST.update);
    F.lenisRaf = (t) => F.lenis && F.lenis.raf(t * 1000);
    gsap.ticker.add(F.lenisRaf); gsap.ticker.lagSmoothing(0);
    if (document.body.classList.contains("modal-open")) F.lenis.stop();
  }
  try { F.gl = window.THREE ? createNexy(window.THREE, $("#gl"), mouse) : null; } catch (e) { F.gl = null; }
  root.classList.toggle("no-gl", !F.gl);
  if (F.gl) { F.velTick = () => F.gl && F.gl.setVel(F.lenis ? F.lenis.velocity : 0); gsap.ticker.add(F.velTick); }
  if (fine) startCursor();
  startFps();
}
function exitFull() {
  teardownRoute();
  const gsap = G();
  if (F.lenis) { F.lenis.destroy(); F.lenis = null; }
  if (gsap) { [F.lenisRaf, F.velTick, F.fpsTick].forEach((t) => t && gsap.ticker.remove(t)); }
  F.lenisRaf = F.velTick = F.fpsTick = null;
  if (F.gl) { F.gl.destroy(); F.gl = null; }
  stopCursor(); root.classList.remove("no-gl");
}
function startCursor() {
  const c = $("#cursor"); if (!c) return;
  const dot = $(".c-dot", c), ring = $(".c-ring", c), lab = $("span", ring);
  c.classList.add("on"); root.classList.add("nocur");
  let rx = mouse.cx, ry = mouse.cy, n = 0;
  F.cursorTick = () => {
    if (mouse.cx > -100) c.classList.add("moved");
    rx += (mouse.cx - rx) * 0.2; ry += (mouse.cy - ry) * 0.2;
    dot.style.transform = "translate(" + mouse.cx + "px," + mouse.cy + "px)"; ring.style.transform = "translate(" + rx + "px," + ry + "px)";
    if (++n % 5 === 0) { const h = $("#hudXY"); if (h) h.textContent = "X " + mouse.x.toFixed(2) + " · Y " + mouse.y.toFixed(2); }
  };
  G().ticker.add(F.cursorTick);
  F.cursorOver = (e) => {
    const t = e.target.closest && e.target.closest("a,button,[data-cursor],label,select");
    const lbl = t && t.getAttribute("data-cursor") || "";
    ring.classList.toggle("big", !!lbl); ring.classList.toggle("hov", !!t && !lbl); lab.textContent = lbl;
  };
  document.addEventListener("pointerover", F.cursorOver);
}
function stopCursor() {
  const c = $("#cursor");
  if (F.cursorTick && G()) G().ticker.remove(F.cursorTick);
  if (F.cursorOver) document.removeEventListener("pointerover", F.cursorOver);
  F.cursorTick = F.cursorOver = null;
  if (c) c.classList.remove("on", "moved"); root.classList.remove("nocur");
}
function startFps() {
  if (F.chosen || store.get("ngj-fps", true)) return;
  let fc = 0, ft = 0; const t0 = performance.now();
  F.fpsTick = () => {
    const now = performance.now(); if (now - t0 < 2500 || document.hidden) return;
    fc++; if (!ft) ft = now;
    if (now - ft > 3000) {
      G().ticker.remove(F.fpsTick); F.fpsTick = null; store.set("ngj-fps", "1", true);
      const fps = fc / ((now - ft) / 1000);
      if (fps < 32 && !F.chosen) F.notify("ภาพดูกระตุกไหม? เครื่องนี้น่าจะลื่นกว่าในโหมดเบา", { label: "ใช้โหมดเบา", fn: () => setMode("lite", { save: true }) });
    }
  };
  G().ticker.add(F.fpsTick);
}

/* ---------- per page ---------- */
function teardownRoute() {
  if (F.ctx) { try { F.ctx.revert(); } catch (e) {} F.ctx = null; }
  F.offs.forEach((f) => f()); F.offs = [];
  if (G()) F.ticks.forEach((t) => G().ticker.remove(t)); F.ticks = [];
  F.timers.forEach(clearInterval); F.timers = [];
  if (F.io) { F.io.disconnect(); F.io = null; }
  if (F.gl) F.gl.setAnchors(null, null);
}
const GLY = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/";
function scramble(el, text, dur) {
  dur = dur || 650; cancelAnimationFrame(el._sr); const t0 = performance.now();
  const step = (now) => { const p = Math.min(1, (now - t0) / dur); let s = ""; for (let i = 0; i < text.length; i++) s += (text[i] === " " || p >= 0.25 + 0.75 * i / text.length) ? text[i] : GLY[Math.random() * GLY.length | 0]; el.textContent = s; if (p < 1) el._sr = requestAnimationFrame(step); };
  el._sr = requestAnimationFrame(step);
}
function common() {
  const rw = $("#rotWord"); if (!rw) return;
  let list = []; try { list = JSON.parse(rw.getAttribute("data-words") || "[]"); } catch (e) {}
  if (list.length < 2) return;
  let i = 0;
  F.timers.push(setInterval(() => {
    i = (i + 1) % list.length;
    if (F.mode === "full") scramble(rw, list[i]);
    else { rw.classList.remove("sw"); void rw.offsetWidth; rw.textContent = list[i]; rw.classList.add("sw"); }
  }, 2600));
}
function buildLite() {
  F.io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); F.io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px" });
  $$(".rv:not(.in)").forEach((el) => F.io.observe(el));
  $$(".vis svg").forEach((s) => s.pauseAnimations && s.pauseAnimations());
  if (fine) {
    let q = 0;
    const eyes = () => { q = 0; $$(".nx").forEach((n) => { n.style.setProperty("--ex", (mouse.x * 4).toFixed(1) + "px"); n.style.setProperty("--ey", (-mouse.y * 3).toFixed(1) + "px"); }); };
    on(window, "pointermove", () => { if (!q) q = requestAnimationFrame(eyes); }, { passive: true });
  }
}

function marquee() {
  const rows = $$(".mrow").map((el, i) => ({ el, x: 0, dir: i ? 1 : -1, half: el.scrollWidth / 2 }));
  if (!rows.length) return;
  let mv = 0, n = 0;
  const t = () => {
    const v = F.lenis ? F.lenis.velocity : 0; mv += (v - mv) * 0.1; n++;
    rows.forEach((r) => {
      if (n % 120 === 0 || !r.half) r.half = r.el.scrollWidth / 2;
      r.x += r.dir * (0.6 + Math.abs(mv) * 0.35); if (r.x < -r.half) r.x += r.half; if (r.x > 0) r.x -= r.half;
      r.el.style.transform = "translate3d(" + r.x + "px,0,0) skewX(" + Math.max(-12, Math.min(12, -mv * 0.25)) + "deg)";
    });
  };
  G().ticker.add(t); F.ticks.push(t);
}
function bindTilt() {
  if (!fine) return;
  $$(".wc-in:not([data-tilt])").forEach((el) => {
    el.setAttribute("data-tilt", "1");
    on(el, "pointermove", (e) => { const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; el.style.setProperty("--ry", ((px - 0.5) * 14).toFixed(2) + "deg"); el.style.setProperty("--rx", (-(py - 0.5) * 14).toFixed(2) + "deg"); el.style.setProperty("--gx", px * 100 + "%"); el.style.setProperty("--gy", py * 100 + "%"); });
    on(el, "pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
  });
}
function interactions() {
  if (!fine) return;
  const gsap = G();
  $$(".mag").forEach((el) => {
    on(el, "pointermove", (e) => { const r = el.getBoundingClientRect(); gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.4, duration: 0.5, ease: "power3.out" }); });
    on(el, "pointerleave", () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1,.4)" }));
  });
  bindTilt();
  $$(".bento").forEach((b) => on(b, "pointermove", (e) => { $$(".tile", b).forEach((t) => { const r = t.getBoundingClientRect(); t.style.setProperty("--mx", e.clientX - r.left + "px"); t.style.setProperty("--my", e.clientY - r.top + "px"); }); }));
}
function gridAnim() {
  const gsap = G(), ST = window.ScrollTrigger;
  const cards = $$("#gridbox .wcard:not([data-anim])"); if (!cards.length) return;
  cards.forEach((c) => c.setAttribute("data-anim", "1"));
  gsap.set(cards, { opacity: 0, y: 70, rotateX: -18, transformPerspective: 900, transformOrigin: "50% 100%" });
  ST.batch(cards, { start: "top 94%", onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, rotateX: 0, stagger: 0.08, duration: 1, ease: "expo.out", overwrite: true }) });
}
function refreshSoon() {
  const ST = window.ScrollTrigger; let t = 0;
  const go = () => { clearTimeout(t); t = setTimeout(() => ST.refresh(), 160); };
  $$("#main img").forEach((im) => { if (!im.complete) on(im, "load", go); });
  if (document.fonts) document.fonts.ready.then(go);
  requestAnimationFrame(() => ST.refresh());
}

function homeAnims() {
  const gsap = G(), P = F.gl && F.gl.pose;
  if (!F.introDone) {
    F.introDone = true;
    const tl = gsap.timeline({ delay: 0.15 });
    tl.from(".title .ch", { yPercent: 115, rotateX: -90, opacity: 0, stagger: 0.04, duration: 1.1, ease: "expo.out" })
      .from(".hero .tag,.hero .lead,.hero .rot,.hero .cta>*,.hero-foot", { y: 26, opacity: 0, stagger: 0.07, duration: 0.9, ease: "power3.out" }, "-=.75")
      .from(".hud", { opacity: 0, scale: 0.92, duration: 1, ease: "expo.out" }, "<");
    if (P) { tl.fromTo(P, { s: 0 }, { s: 1, duration: 1.4, ease: "elastic.out(1,.55)" }, 0.1); tl.fromTo(P, { hello: 1 }, { hello: 0, duration: 0.8 }, 2.6); }
  }
  gsap.to(".hero-copy", { y: -90, opacity: 0, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom 20%", scrub: true } });

  const track = $(".ftrack"), pin = $(".f-pin");
  if (track && pin) {
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    if (dist() > 60) {
      pin.classList.add("pinned");
      const hz = gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: pin, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
      gsap.to(".fbar i", { scaleX: 1, ease: "none", scrollTrigger: { trigger: pin, start: "top top", end: () => "+=" + dist(), scrub: true, invalidateOnRefresh: true } });
      $$(".ftrack > *").forEach((c) => gsap.fromTo(c, { rotateY: -48, z: -260, yPercent: 8, opacity: 0.2, transformPerspective: 1100, transformOrigin: "0% 50%" }, { rotateY: 0, z: 0, yPercent: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: c, containerAnimation: hz, start: "left 102%", end: "left 52%", scrub: true } }));
    }
    gsap.from(".ftrack > *", { y: 80, opacity: 0, stagger: 0.06, duration: 1, ease: "expo.out", scrollTrigger: { trigger: pin, start: "top 75%" } });
  }
  if ($(".bento")) gsap.from(".tile", { y: 90, rotateX: -28, opacity: 0, transformOrigin: "50% 100%", stagger: 0.1, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: ".bento", start: "top 82%" } });
  if ($(".st-text")) {
    gsap.fromTo(".st-text .w", { opacity: 0.13 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ".st-text", start: "top 75%", end: "bottom 45%", scrub: true } });
    gsap.from(".st-sign", { y: 24, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: ".st-sign", start: "top 94%" } });
  }
}
function worksAnims() {
  const gsap = G();
  gsap.from(".page-head .tag,.page-head .lead,.toolbar", { y: 24, opacity: 0, stagger: 0.08, duration: 0.9, ease: "power3.out", delay: 0.1 });
  gsap.from(".chips .chip", { y: 16, opacity: 0, stagger: 0.04, duration: 0.7, ease: "power3.out", delay: 0.3 });
  gridAnim();
}
function aboutAnims() {
  const gsap = G();
  gsap.from(".ah-name .ch", { yPercent: 110, opacity: 0, stagger: 0.04, duration: 1, ease: "expo.out", delay: 0.1 });
  gsap.from(".ah-copy .tag,.ah-role,.bio", { y: 24, opacity: 0, stagger: 0.08, duration: 0.9, ease: "power3.out", delay: 0.25 });
  if ($(".portrait")) gsap.from(".portrait", { rotate: -10, y: 80, opacity: 0, duration: 1.3, ease: "expo.out", delay: 0.2 });
  $$(".skill").forEach((s) => gsap.from($(".sk-bar i", s), { scaleX: 0, duration: 1.5, ease: "expo.out", scrollTrigger: { trigger: s, start: "top 90%" } }));
  gsap.from(".skill", { y: 30, opacity: 0, stagger: 0.08, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: ".skills", start: "top 85%" } });
  if ($(".tools")) gsap.from(".tool", { scale: 0.6, y: 24, opacity: 0, stagger: 0.04, duration: 0.8, ease: "back.out(2)", scrollTrigger: { trigger: ".tools", start: "top 86%" } });
  if ($(".tline")) {
    gsap.fromTo(".tl-line b", { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".tline", start: "top 70%", end: "bottom 60%", scrub: true } });
    $$(".tline li").forEach((li) => gsap.from(li, { x: -40, opacity: 0, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: li, start: "top 88%" } }));
  }
}

function nexyRoute(route) {
  const gl = F.gl; if (!gl) return;
  const P = gl.pose, gsap = G(), mob = F.mob;
  const A = $('[data-anchor="hero"]'), C = $('[data-anchor="slot"]');
  gl.setAnchors(A, C);
  if (route === "admin" || route === "setup") { gsap.set(P, { dim: 0, ah: 0, ac: 0 }); return; }
  const comp = mob ? { x: 0.72, y: -0.8, s: 0.2, ry: -0.5 } : { x: 0.88, y: -0.74, s: 0.22, ry: -0.55 };
  let cur = A ? { ah: 1, ac: 0, x: 0.5, y: 0, s: 1, ry: -0.25, spin: 0, dim: 1, wave: 0 } : Object.assign({ ah: 0, ac: 0, spin: 0, dim: 1, wave: 0 }, comp);
  gsap.set(P, cur);
  const steps = [];
  if (route === "home") {
    const KP = mob
      ? { works: { x: 0.62, y: 0.64, s: 0.2, ry: -0.5 }, cats: { x: 0, y: 0, s: 0.4, dim: 0 }, st: { x: 0.6, y: -0.76, s: 0.3, ry: -0.5, dim: 1 } }
      : { works: { x: 0.78, y: 0.7, s: 0.36, ry: -0.6 }, cats: { x: 0, y: 0, s: 0.5, dim: 0 }, st: { x: 0.7, y: -0.06, s: 0.8, ry: -0.45, dim: 1 } };
    if ($(".featured")) steps.push([".featured", "top bottom", "top 10%", Object.assign({ ah: 0 }, KP.works)]);
    if ($(".cats")) steps.push([".cats", "top bottom", "top 35%", Object.assign({ ry: 0, spin: Math.PI * 2 }, KP.cats)]);
    if ($(".statement")) steps.push([".statement", "top bottom", "top 30%", Object.assign({ spin: Math.PI * 2 }, KP.st)]);
  } else {
    const first = route === "works" ? "#gridbox" : ".about-sec";
    if (A && $(first)) steps.push([first, "top 85%", "top 25%", Object.assign({ ah: 0 }, comp)]);
  }
  if (C) steps.push([".contact", "top bottom", "top 15%", { ac: 1, x: 0, y: 0.3, s: 0.6, ry: 0, dim: 1, wave: 1, spin: "+" }]);
  steps.forEach(([trigger, start, end, to]) => {
    const t = Object.assign({}, to);
    if (t.spin === "+") t.spin = (cur.spin || 0) + Math.PI * 2;
    const from = Object.assign({}, cur);
    gsap.fromTo(P, from, Object.assign({}, t, { ease: "none", immediateRender: false, scrollTrigger: { trigger, start, end, scrub: 1.2 } }));
    cur = Object.assign({}, cur, t);
  });
}

function buildFull(route) {
  const gsap = G();
  F.mob = innerWidth < 760;
  F.ctx = gsap.context(() => {
    $$(".sec-h h2,.contact h2,.ph-title").forEach((h) => { const ws = $$(".w", h); if (ws.length) gsap.from(ws, { yPercent: 110, rotate: 5, opacity: 0, stagger: 0.06, duration: 1, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 88%" } }); });
    $$(".sec-h .side").forEach((s) => gsap.from(s.children, { y: 20, opacity: 0, stagger: 0.08, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: s, start: "top 90%" } }));
    $$(".rv").filter((el) => !el.matches(".wcard,.tile,.tool,.skill,.tline li,.sec-h") && !el.closest(".statement")).forEach((el) => gsap.from(el, { y: 40, opacity: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 92%" } }));
    $$("[data-count]").forEach((b) => { const n = +b.getAttribute("data-count") || 0; if (n > 1) gsap.from(b, { textContent: 0, snap: { textContent: 1 }, duration: 1.4, ease: "power2.out", scrollTrigger: { trigger: b, start: "top bottom" } }); });
    if ($(".contact .socials")) gsap.from(".contact .sub,.socials>*", { y: 26, opacity: 0, stagger: 0.07, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: ".socials", start: "top 94%" } });
    if (route === "home") homeAnims();
    else if (route === "works") worksAnims();
    else if (route === "about") aboutAnims();
    nexyRoute(route);
  });
  marquee(); interactions(); refreshSoon();
}

/* ---------- API used by app.js ---------- */
export function fxInit(o) {
  F.notify = o.notify || F.notify; F.rerender = o.rerender || F.rerender;
  const deep = /^#(work\/|admin)/.test(location.hash);
  const once = !store.get("ngj-modemsg", true);
  if (F.mode === "full") {
    if (deep) hideLoader(true);
    loadLibs(progress, o.ready).then(() => {
      enterFull(); F.libs = true; F.rerender(); hideLoader();
      if (!F.chosen && once) { store.set("ngj-modemsg", "1", true); setTimeout(() => F.notify('เปิดโหมดจัดเต็มให้อัตโนมัติ ถ้าเครื่องหน่วง กด "เบา" ที่แถบด้านบนได้'), 1800); }
    }).catch(() => {
      root.dataset.mode = F.mode = "lite"; hideLoader(true); F.rerender();
      F.notify("โหลดลูกเล่นโหมดจัดเต็มไม่สำเร็จ เลยแสดงโหมดเบาแทน");
    });
  } else {
    hideLoader(true);
    if (!F.chosen && once) { store.set("ngj-modemsg", "1", true); setTimeout(() => F.notify('เปิดโหมดเบาให้อัตโนมัติตามสเปกเครื่อง อยากเห็นลูกเล่นทั้งหมด กด "จัดเต็ม" ที่แถบด้านบน'), 1200); }
  }
  let rz = 0;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { const mob = innerWidth < 760; if (mob !== F.mob && F.mode === "full" && F.libs && !F.busy && !document.body.classList.contains("modal-open")) F.rerender(); }, 300); });
}
export function fxBefore() { teardownRoute(); }
export function fxAfter(route) {
  F.route = route;
  common();
  if (F.mode === "lite") buildLite();
  else if (F.libs) buildFull(route);
}
export function fxGrid() {
  if (F.mode === "lite") { if (F.io) $$("#gridbox .rv:not(.in)").forEach((el) => F.io.observe(el)); return; }
  if (!F.libs || !F.ctx) return;
  F.ctx.add(() => gridAnim());
  bindTilt();
  window.ScrollTrigger.refresh();
}
export function fxScrollTop() { if (F.lenis) { try { F.lenis.resize(); } catch (e) {} F.lenis.scrollTo(0, { immediate: true, force: true }); } window.scrollTo(0, 0); }
export function fxScrollTo(el) { if (!el) return; if (F.lenis) F.lenis.scrollTo(el, { offset: -20, duration: 1.3 }); else el.scrollIntoView({ behavior: "smooth" }); }
export function fxLock(lock) { if (F.lenis) lock ? F.lenis.stop() : F.lenis.start(); }
export function fxFlip(el, rect) {
  if (F.mode !== "full" || !G() || !el || !rect) return;
  const b = el.getBoundingClientRect(); if (!b.width) return;
  el.classList.add("flip");
  G().fromTo(el, { x: rect.left + rect.width / 2 - (b.left + b.width / 2), y: rect.top + rect.height / 2 - (b.top + b.height / 2), scale: Math.min(1, rect.width / b.width), opacity: 0.4 }, { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.75, ease: "expo.out", clearProps: "transform,opacity" });
}
export async function setMode(m, opt) {
  opt = opt || {};
  if (F.busy || m === F.mode) return;
  F.busy = true;
  if (opt.save) { F.chosen = true; store.set("ngj-mode", m); }
  const list = () => $$("#main > *");
  let idx = 0; list().forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.45) idx = i; });
  const wipe = $("#wipe");
  $("#wpT").textContent = m === "full" ? "โหมดจัดเต็ม" : "โหมดเบา";
  $("#wpS").textContent = m === "full" ? "กำลังโหลด…" : "ปิดลูกเล่นหนัก ๆ ให้เครื่องเบาลง";
  wipe.className = "on"; await wait(650);
  if (F.mode === "full") exitFull(); else teardownRoute();
  root.dataset.mode = F.mode = m;
  if (m === "full") {
    try { await loadLibs(progress); enterFull(); F.libs = true; }
    catch (e) { root.dataset.mode = F.mode = "lite"; F.notify("โหลดลูกเล่นโหมดจัดเต็มไม่สำเร็จ เลยใช้โหมดเบาแทน"); }
  }
  F.introDone = true;
  F.rerender();
  await wait(F.mode === "full" ? 380 : 60);
  const el = list()[idx];
  if (window.ScrollTrigger && F.mode === "full") window.ScrollTrigger.refresh();
  const y = !idx || !el ? 0 : el.getBoundingClientRect().top + scrollY - 70;
  if (F.lenis) { try { F.lenis.resize(); } catch (e) {} F.lenis.scrollTo(y, { immediate: true, force: true }); } else window.scrollTo({ top: y, behavior: "instant" });
  await wait(120);
  wipe.className = "on off"; await wait(650); wipe.className = "snap"; void wipe.offsetWidth; wipe.className = "";
  F.busy = false;
}
