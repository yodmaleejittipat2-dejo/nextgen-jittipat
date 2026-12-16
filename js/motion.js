// Scroll motion for NextGen Jittipat. Uses GSAP + ScrollTrigger when the CDN loaded;
// without them the page stays fully visible and the CSS-only motion keeps running.
import { mascot, POSE_FOR_KIND } from "./mascot.js";

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
let ctx = null, gridCtx = null, cleanups = [];
let G = null, ST = null;

function libs() {
  if (G) return true;
  if (window.gsap && window.ScrollTrigger) { G = window.gsap; ST = window.ScrollTrigger; G.registerPlugin(ST); ST.config({ ignoreMobileResize: true }); return true; }
  return false;
}
const isDesk = () => window.matchMedia("(min-width: 900px) and (hover: hover)").matches;
const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); cleanups.push(() => el.removeEventListener(ev, fn, opt)); };

export function killMotion() {
  cleanups.forEach((f) => { try { f(); } catch (e) {} }); cleanups = [];
  if (gridCtx) { gridCtx.revert(); gridCtx = null; }
  if (ctx) { ctx.revert(); ctx = null; }
  hideBuddy(true);
}

/* ---------------------------------------------------------------- shared, no GSAP needed */
let lastY = 0, vel = 0, rafV = 0;
function scrollVelocity() {
  // feeds marquee speed and ring spin from how fast the page is scrolled
  const anims = () => $$(".ticker-in, .ring-hero").flatMap((el) => el.getAnimations ? el.getAnimations() : []);
  let list = anims();
  const tick = () => {
    vel *= 0.9;
    const rate = 1 + Math.min(6, Math.abs(vel) / 18);
    list.forEach((a) => { try { a.playbackRate = rate; } catch (e) {} });
    const sk = Math.max(-8, Math.min(8, vel / 6));
    $$(".tickers").forEach((t) => { t.style.setProperty("--skew", sk.toFixed(2) + "deg"); });
    if (Math.abs(vel) > 0.05) rafV = requestAnimationFrame(tick); else { rafV = 0; list.forEach((a) => { try { a.playbackRate = 1; } catch (e) {} }); }
  };
  lastY = scrollY;
  on(window, "scroll", () => {
    const y = scrollY; vel += (y - lastY) * 0.6; lastY = y;
    const nav = $("#nav");
    if (nav) {
      nav.classList.toggle("scrolled", y > 30);
      if (Math.abs(vel) > 2) nav.classList.toggle("tuck", vel > 0 && y > 400);
    }
    if (!rafV) { list = anims(); rafV = requestAnimationFrame(tick); }
  }, { passive: true });
  cleanups.push(() => { cancelAnimationFrame(rafV); rafV = 0; });
}

function eyesFollow() {
  // pupils of the hero mascot and the companion look at the pointer
  if (!isDesk()) return;
  let px = innerWidth / 2, py = innerHeight / 2, raf = 0;
  const step = () => {
    raf = 0;
    $$("[data-follow] .m-pupils, #buddy .m-pupils").forEach((p) => {
      const r = p.closest("svg").getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const cx = r.left + r.width * 0.5, cy = r.top + r.height * 0.42;
      const a = Math.atan2(py - cy, px - cx), d = Math.min(1, Math.hypot(px - cx, py - cy) / 300);
      p.style.transform = "translate(" + (Math.cos(a) * 5 * d).toFixed(2) + "px," + (Math.sin(a) * 5 * d).toFixed(2) + "px)";
    });
  };
  on(window, "pointermove", (e) => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(step); }, { passive: true });
}

function hoverPreview() {
  // call-sheet rows show the newest cover of that category next to the cursor
  if (!isDesk()) return;
  const rows = $$(".tk-row[data-prev]").filter((r) => r.getAttribute("data-prev"));
  if (!rows.length) return;
  let box = $("#hoverpeek");
  if (!box) { box = document.createElement("div"); box.id = "hoverpeek"; box.innerHTML = "<img alt=''>"; document.body.appendChild(box); }
  const img = $("img", box);
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0, active = false;
  const loop = () => { x += (tx - x) * 0.18; y += (ty - y) * 0.18; box.style.transform = "translate(" + x + "px," + y + "px) rotate(" + ((tx - x) * 0.04).toFixed(2) + "deg)"; raf = active || Math.abs(tx - x) > 0.5 ? requestAnimationFrame(loop) : 0; };
  rows.forEach((r) => {
    on(r, "pointerenter", (e) => { img.src = r.getAttribute("data-prev"); active = true; box.classList.add("on"); tx = x = e.clientX + 24; ty = y = e.clientY - 80; if (!raf) raf = requestAnimationFrame(loop); });
    on(r, "pointermove", (e) => { tx = e.clientX + 24; ty = e.clientY - 80; });
    on(r, "pointerleave", () => { active = false; box.classList.remove("on"); });
  });
  cleanups.push(() => { box.classList.remove("on"); cancelAnimationFrame(raf); });
}

/* ---------------------------------------------------------------- the companion */
let buddyPose = "", buddyTimer = 0;
function ensureBuddy() {
  let b = $("#buddy");
  if (!b) { b = document.createElement("div"); b.id = "buddy"; b.setAttribute("aria-hidden", "true"); b.innerHTML = '<span class="bubble b-bub"></span><span class="b-m"></span>'; document.body.appendChild(b); }
  return b;
}
export function setBuddyPose(kind, label) {
  const b = ensureBuddy();
  const pose = POSE_FOR_KIND[kind] || "point";
  if (pose !== buddyPose) {
    buddyPose = pose;
    $(".b-m", b).innerHTML = mascot(pose, { label: "" });
    b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
  }
  $(".b-bub", b).textContent = label ? "หมวด: " + label : "";
  b.classList.add("show");
}
function hideBuddy(now) {
  const b = $("#buddy"); if (!b) return;
  clearTimeout(buddyTimer);
  if (now) { b.classList.remove("show"); buddyPose = ""; return; }
  buddyTimer = setTimeout(() => b.classList.remove("show"), 500);
}
function buddy() {
  if (!isDesk() || !("IntersectionObserver" in window)) return;
  const cards = $$(".wcard"); if (!cards.length) return;
  const visible = new Set();
  const io = new IntersectionObserver((ents) => {
    ents.forEach((e) => { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
    if (!visible.size) { hideBuddy(); return; }
    clearTimeout(buddyTimer);
    const c = Array.from(visible).sort((a, b) => Math.abs(a.getBoundingClientRect().top - innerHeight / 2) - Math.abs(b.getBoundingClientRect().top - innerHeight / 2))[0];
    setBuddyPose(c.getAttribute("data-kind"), c.getAttribute("data-cat"));
  }, { rootMargin: "-40% 0px -40% 0px" });
  cards.forEach((c) => io.observe(c));
  cleanups.push(() => io.disconnect());
}

/* ---------------------------------------------------------------- GSAP scenes */
function drawPaths(sel, opts) {
  $$(sel).forEach((p) => {
    const len = p.getTotalLength ? p.getTotalLength() : 300;
    G.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, Object.assign({ strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, opts || {}));
  });
}
function cardsScene(scope) {
  const cards = $$(".wcard", scope);
  if (!cards.length) return;
  ST.batch(cards, {
    start: "top 92%",
    once: true,
    onEnter: (batch) => G.fromTo(batch, { y: 90, rotation: (i) => (i % 2 ? 5 : -5), opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1, ease: "expo.out", stagger: 0.09, overwrite: true })
  });
  $$(".sticker", scope).forEach((st) => {
    const right = st.classList.contains("st-r");
    G.fromTo(st, { scale: 0, rotation: right ? 40 : -40, opacity: 0 }, {
      scale: 1, rotation: right ? 9 : -9, opacity: 1, duration: 1.1, ease: "elastic.out(1, 0.45)",
      scrollTrigger: { trigger: st.closest(".wcard"), start: "top 62%", toggleActions: "play none none reverse" }
    });
    const bub = $(".bubble", st);
    if (bub) G.fromTo(bub, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(2.4)", delay: 0.35, scrollTrigger: { trigger: st.closest(".wcard"), start: "top 62%", toggleActions: "play none none reverse" } });
  });
  // columns drift at different speeds while the grid scrolls past
  const cols = $$(".mcol", scope);
  if (cols.length > 1 && isDesk()) {
    const drift = [-30, 50, -70];
    cols.forEach((c, i) => G.fromTo(c, { y: -drift[i] * 0.4 }, { y: drift[i], ease: "none", scrollTrigger: { trigger: c.parentElement, start: "top bottom", end: "bottom top", scrub: 0.6 } }));
  }
}

function homeScene(delay) {
  const hero = $(".hero"); if (!hero) return;
  // entrance
  const tl = G.timeline({ delay });
  tl.from(".onair", { y: 16, opacity: 0, duration: 0.6, ease: "power3.out" })
    .from(".hero-title .ch", { yPercent: 105, rotation: 6, opacity: 0, duration: 0.9, ease: "power4.out", stagger: 0.035 }, "<0.1")
    .from(".hero .lead, .hero .ctas", { y: 20, opacity: 0, duration: 0.7, ease: "power3.out", stagger: 0.1 }, "-=0.5")
    .from(".stage-disc", { scale: 0.4, opacity: 0, duration: 1, ease: "expo.out" }, 0.15)
    .from(".ring-hero", { opacity: 0, duration: 1.4, ease: "power2.out" }, 0.25)
    .from(".hero-m", { y: 140, scale: 0.4, rotation: -25, duration: 1.4, ease: "elastic.out(1, 0.55)" }, 0.45)
    .from(".hero-bubble", { scale: 0, opacity: 0, transformOrigin: "0% 100%", duration: 0.6, ease: "back.out(2.6)" }, 1.25)
    .from(".hd", { scale: 0, rotation: -90, opacity: 0, duration: 0.8, ease: "back.out(2)", stagger: 0.12 }, 1.0)
    .from(".scrollcue", { opacity: 0, y: 10, duration: 0.6 }, 1.3);
  drawPaths(".ht-squig path", { delay: delay + 0.9, duration: 1.2 });
  // hero scroll-out: the stage drifts and the mascot leans away as you leave
  G.to(".hero-stage", { yPercent: 18, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
  G.to(".hero-m", { rotation: -10, y: -40, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
  G.to(".hero-copy", { yPercent: -10, opacity: 0.2, ease: "none", scrollTrigger: { trigger: hero, start: "40% top", end: "bottom top", scrub: true } });

  // reel: pinned film reel that spins open while you scroll
  const reel = $(".reel");
  if (reel) {
    const names = JSON.parse(($(".reel-data", reel) || {}).textContent || "[]");
    const tc = $(".tc", reel), idx = $(".reel-idx", reel), nm = $(".reel-name", reel);
    let cur = 0;
    const small = innerWidth < 720;
    const rtl = G.timeline({
      scrollTrigger: {
        trigger: reel, start: "top top", end: small ? "+=130%" : "+=190%", pin: ".reel-pin", scrub: 0.7, anticipatePin: 1,
        onUpdate: (self) => {
          const f = Math.floor(self.progress * 24 * 24);
          const ff = f % 24, s = Math.floor(f / 24) % 60;
          if (tc) tc.textContent = "00:00:" + String(s).padStart(2, "0") + ":" + String(ff).padStart(2, "0");
          const n = Math.min(names.length - 1, Math.floor(self.progress * names.length));
          if (n !== cur && n >= 0 && names[n] != null) {
            cur = n;
            if (idx) idx.textContent = "REEL " + String(n + 1).padStart(2, "0") + " / " + String(names.length).padStart(2, "0");
            if (nm) { nm.textContent = names[n]; G.fromTo(nm, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.4, ease: "power3.out" }); }
          }
        }
      }
    });
    rtl.fromTo(".rings", { scale: 0.42 }, { scale: small ? 1.25 : 1.15, ease: "none" }, 0)
      .fromTo(".r1", { rotation: 0 }, { rotation: 160, ease: "none" }, 0)
      .fromTo(".r2", { rotation: 0 }, { rotation: -220, ease: "none" }, 0)
      .fromTo(".r3", { rotation: 0 }, { rotation: 280, ease: "none" }, 0)
      .fromTo(".r4", { rotation: 0 }, { rotation: -360, ease: "none" }, 0)
      .fromTo(".reel-lens", { scale: 0.55 }, { scale: 1.08, ease: "none" }, 0)
      .fromTo(".reel-m", { y: 60, rotation: -8 }, { y: 0, rotation: 4, ease: "none" }, 0)
      .fromTo(".reel-grid", { opacity: 0.2, scale: 1.2 }, { opacity: 1, scale: 1, ease: "none" }, 0);
  }

  // statement: each word lights up as it passes the middle of the screen
  const st = $(".st-text");
  if (st) {
    G.fromTo(".st-text .wd", { opacity: 0.13 }, { opacity: 1, ease: "none", stagger: 0.1, scrollTrigger: { trigger: st, start: "top 78%", end: "bottom 42%", scrub: true } });
    G.fromTo(".peek", { yPercent: 100 }, { yPercent: 18, ease: "back.out(1.6)", scrollTrigger: { trigger: ".statement", start: "top 40%", end: "center 30%", scrub: 0.8 } });
  }

  // call sheet
  const tk = $(".ticket");
  if (tk) {
    G.from(tk, { y: 120, rotation: 6, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: tk, start: "top 85%" } });
    G.from(".tk-rows li", { x: -30, opacity: 0, duration: 0.6, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: tk, start: "top 70%" } });
    G.from(".barcode i", { scaleY: 0, transformOrigin: "50% 100%", duration: 0.4, ease: "power2.out", stagger: 0.012, scrollTrigger: { trigger: ".barcode", start: "top 92%" } });
    G.from(".cs-m", { y: 120, rotation: -20, opacity: 0, duration: 1.2, ease: "elastic.out(1, 0.6)", scrollTrigger: { trigger: ".cs-side", start: "top 70%" } });
    G.fromTo(".cs-m .m-clap-top", { rotation: -24, svgOrigin: "-14 100" }, { rotation: 0, svgOrigin: "-14 100", duration: 0.16, ease: "power4.in", repeat: 5, yoyo: true, repeatDelay: 0.25, scrollTrigger: { trigger: ".cs-side", start: "top 55%", toggleActions: "play none none restart" } });
  }
}

function outroScene() {
  const o = $(".outro"); if (!o) return;
  G.from(".outro-title .wd", { yPercent: 110, opacity: 0, rotation: 4, duration: 0.9, ease: "power4.out", stagger: 0.06, scrollTrigger: { trigger: o, start: "top 75%" } });
  G.from(".outro-links .btn", { y: 30, opacity: 0, duration: 0.6, ease: "back.out(2)", stagger: 0.08, scrollTrigger: { trigger: o, start: "top 65%" } });
  G.fromTo(".outro-m", { y: 160, rotation: 25, scale: 0.6 }, { y: 0, rotation: -6, scale: 1, duration: 1.4, ease: "elastic.out(1, 0.5)", scrollTrigger: { trigger: o, start: "top 65%" } });
}

function worksScene(delay) {
  const ph = $(".page-head"); if (!ph) return;
  const tl = G.timeline({ delay });
  tl.from(".page-head .kicker", { y: 14, opacity: 0, duration: 0.5 })
    .from(".page-title .ch", { yPercent: 110, opacity: 0, rotation: 8, duration: 0.9, ease: "power4.out", stagger: 0.05 }, "<0.1")
    .from(".page-title sup", { scale: 0, rotation: -60, duration: 0.7, ease: "back.out(3)" }, "-=0.4")
    .from(".toolbar .chip, .toolbar .search", { y: 20, opacity: 0, duration: 0.5, ease: "power3.out", stagger: 0.04 }, "-=0.5");
  drawPaths(".ph-doodle path", { delay: delay + 0.6 });
}

function aboutScene(delay) {
  const ah = $(".about-hero"); if (!ah) return;
  const tl = G.timeline({ delay });
  tl.from(".ah-copy .kicker", { y: 14, opacity: 0, duration: 0.5 })
    .from(".ah-name .ch", { yPercent: 110, opacity: 0, rotation: 6, duration: 0.9, ease: "power4.out", stagger: 0.04 }, "<0.1")
    .from(".ah-role, .ah-copy .bio", { y: 20, opacity: 0, duration: 0.6, stagger: 0.1 }, "-=0.5")
    .from(".polaroid", { y: -260, rotation: -28, opacity: 0, duration: 1.4, ease: "elastic.out(1, 0.6)" }, 0.2)
    .from(".tape", { scaleX: 0, duration: 0.4, ease: "power3.out" }, 1.1);
  $$(".sk-fill").forEach((p) => {
    const lv = +getComputedStyle(p).getPropertyValue("--lv") || 0;
    G.fromTo(p, { strokeDashoffset: 100 }, { strokeDashoffset: 100 - lv, duration: 1.6, ease: "power3.inOut", scrollTrigger: { trigger: p, start: "top 88%" } });
  });
  G.from(".tool", { scale: 0, rotation: () => G.utils.random(-50, 50), opacity: 0, duration: 0.9, ease: "elastic.out(1, 0.5)", stagger: 0.07, scrollTrigger: { trigger: ".tools", start: "top 80%" } });
  G.from(".tools-m", { x: 160, rotation: 20, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".tools", start: "top 80%" } });
  const strip = $(".filmstrip"), wrap = $(".filmstrip-wrap");
  if (strip && wrap) {
    const extra = () => Math.max(0, strip.scrollWidth - wrap.clientWidth);
    if (isDesk() && extra() > 40) {
      G.to(strip, { x: () => -extra(), ease: "none", scrollTrigger: { trigger: wrap, start: "center center", end: () => "+=" + extra(), pin: true, scrub: 0.6, invalidateOnRefresh: true } });
    }
    G.from(".frame", { y: 60, opacity: 0, duration: 0.8, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: wrap, start: "top 85%" } });
  }
  G.from(".contact", { x: -40, opacity: 0, duration: 0.6, ease: "power3.out", stagger: 0.07, scrollTrigger: { trigger: ".contacts", start: "top 85%" } });
}

function refreshSoon() {
  // lazy images change heights; recompute trigger positions once they land
  let t = 0;
  const kick = () => { clearTimeout(t); t = setTimeout(() => ST && ST.refresh(), 160); };
  on(document, "load", (e) => { if (e.target && e.target.tagName === "IMG") kick(); }, true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(kick);
}

function fitRings() {
  // scale each ring's font so its repeated text closes the circle exactly, without stretching letter gaps
  $$("svg.ring text[data-circ]").forEach((t) => {
    try {
      const circ = +t.getAttribute("data-circ"), base = +(t.getAttribute("data-fs") || t.getAttribute("font-size"));
      t.setAttribute("data-fs", base); t.setAttribute("font-size", base);
      const len = t.getComputedTextLength();
      if (len > 0) { const k = (circ - 4) / len; if (k > 0.55 && k < 1.8) t.setAttribute("font-size", (base * k).toFixed(2)); }
    } catch (e) {}
  });
}

export function initMotion(opt) {
  const route = opt.route, reduced = opt.reduced;
  if (opt.only === "grid") {
    if (gridCtx) { gridCtx.revert(); gridCtx = null; }
    if (libs() && !reduced) gridCtx = G.context(() => { cardsScene($("#gridbox")); });
    buddy();
    if (ST) ST.refresh();
    return;
  }
  fitRings();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitRings);
  scrollVelocity();
  if (route !== "admin") { eyesFollow(); hoverPreview(); buddy(); }
  const ok = libs();
  document.documentElement.classList.toggle("no-gsap", !ok);
  if (!ok || reduced || route === "admin") return;
  const delay = document.getElementById("intro") ? 2.1 : 0.05;
  ctx = G.context(() => {
    if (route === "home") { homeScene(delay); cardsScene($(".featured")); }
    if (route === "works") { worksScene(delay); }
    if (route === "about") aboutScene(delay);
    outroScene();
  });
  if (route === "works") gridCtx = G.context(() => cardsScene($("#gridbox")));
  refreshSoon();
}
