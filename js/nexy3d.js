// Nexy มาสคอต 3D (Three.js r128) — ใช้เฉพาะโหมดจัดเต็ม
// pose: ตำแหน่งของ Nexy บนจอ (x, y เป็นสัดส่วน -1..1 ของจอ, s = ขนาด)
// ah / ac: น้ำหนักการเกาะกับกล่องในหน้า (hero = กล่องด้านบน, slot = ช่องในส่วนติดต่อ)
export function createNexy(T, canvas, mouse) {
  let R;
  try { R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { return null; }
  if (!R.getContext()) return null;
  const mob = innerWidth < 760;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.75));
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.NoToneMapping; R.setClearColor(0, 0);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, 0.1, 120); cam.position.set(0, 0, 9);
  const bin = []; const K = (o) => (bin.push(o), o);

  /* แสงสะท้อนแบบสตูดิโอ */
  const pm = new T.PMREMGenerator(R), es = new T.Scene();
  es.add(new T.Mesh(K(new T.SphereGeometry(20, 24, 12)), K(new T.MeshBasicMaterial({ color: 0x050916, side: T.BackSide }))));
  const panel = (w, h, c, s, p) => { const m = new T.Mesh(K(new T.PlaneGeometry(w, h)), K(new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(s), side: T.DoubleSide }))); m.position.set(p[0], p[1], p[2]); m.lookAt(0, 0, 0); es.add(m); };
  panel(10, 4, 0xffffff, 1.5, [0, 9, 4]); panel(4, 10, 0x3fe0ff, 1.3, [-10, 0, -2]); panel(4, 10, 0x2e6bff, 1.8, [10, -1, -1]); panel(8, 3, 0xffffff, 0.45, [0, -3, 12]);
  const envRT = pm.fromScene(es, 0.04); scene.environment = envRT.texture; pm.dispose();

  scene.add(new T.AmbientLight(0x6f86c9, 0.35));
  const key = new T.DirectionalLight(0xffffff, 1.15); key.position.set(3, 5, 6); scene.add(key);
  const rim1 = new T.PointLight(0x3fe0ff, 3, 18); rim1.position.set(-4, 1.5, -2.5); scene.add(rim1);
  const rim2 = new T.PointLight(0x2e6bff, 4, 18); rim2.position.set(4, -1.5, -2); scene.add(rim2);

  const gc = document.createElement("canvas"); gc.width = gc.height = 128;
  const gx = gc.getContext("2d"), gr = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.22, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  gx.fillStyle = gr; gx.fillRect(0, 0, 128, 128);
  const glowTex = K(new T.CanvasTexture(gc));
  const glow = (c, s, o) => { const sp = new T.Sprite(K(new T.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: o == null ? 1 : o, blending: T.AdditiveBlending, depthWrite: false }))); sp.scale.set(s, s, 1); return sp; };

  const phys = (o) => K(new T.MeshPhysicalMaterial(o));
  const mBody = phys({ color: 0x2a63ff, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.1 });
  const mLimb = phys({ color: 0x2758e8, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.18 });
  const mVisor = phys({ color: 0x04060e, roughness: 0.06, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04 });
  const mGlow = K(new T.MeshBasicMaterial({ color: 0xa6f8ff }));
  const mWhite = phys({ color: 0xf2f6ff, roughness: 0.22, clearcoat: 1 });
  const mMetal = K(new T.MeshStandardMaterial({ color: 0xc9d3ee, roughness: 0.22, metalness: 1 }));

  /* ตัว Nexy */
  const nexy = new T.Group(); scene.add(nexy);
  const bodyG = new T.Group(); bodyG.scale.set(1, 1.12, 0.94); nexy.add(bodyG);
  const sph = K(new T.SphereGeometry(1, 64, 48));
  bodyG.add(new T.Mesh(sph, mBody));
  const PH = Math.PI / 2;
  bodyG.add(new T.Mesh(K(new T.SphereGeometry(1.012, 56, 28, PH - 0.8, 1.6, 0.6, 0.74)), mVisor));
  const surf = (phi, th, r) => new T.Vector3(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th));
  const face = new T.Group(); bodyG.add(face);
  const eyeGeo = K(new T.SphereGeometry(1, 24, 16)), eyes = [];
  [PH + 0.27, PH - 0.27].forEach((phi) => {
    const p = surf(phi, 0.95, 1.016), e = new T.Mesh(eyeGeo, mGlow);
    e.position.copy(p); e.lookAt(p.clone().multiplyScalar(3)); e.scale.set(0.085, 0.13, 0.03); face.add(e); eyes.push(e);
    const g = glow(0x3fe0ff, 0.6, 0.85); g.position.copy(surf(phi, 0.95, 1.06)); face.add(g);
  });
  const mouth = new T.Mesh(K(new T.TorusGeometry(0.075, 0.014, 8, 24, Math.PI)), mGlow);
  const mp = surf(PH, 1.2, 1.016); mouth.position.copy(mp); mouth.lookAt(mp.clone().multiplyScalar(3)); mouth.rotateZ(Math.PI); face.add(mouth);
  const emb = new T.Group(); const ep = surf(PH, 1.74, 0.99); emb.position.copy(ep); emb.lookAt(ep.clone().multiplyScalar(3)); bodyG.add(emb);
  const disc = new T.Mesh(K(new T.CircleGeometry(0.21, 40)), mVisor); disc.position.z = 0.035; emb.add(disc);
  const ring = new T.Mesh(K(new T.TorusGeometry(0.22, 0.035, 16, 48)), mWhite); ring.position.z = 0.04; emb.add(ring);
  const tri = new T.Shape(); tri.moveTo(-0.06, -0.09); tri.lineTo(0.1, 0); tri.lineTo(-0.06, 0.09); tri.lineTo(-0.06, -0.09);
  const play = new T.Mesh(K(new T.ExtrudeGeometry(tri, { depth: 0.02, bevelEnabled: false })), mGlow); play.position.z = 0.045; emb.add(play);
  const antBase = new T.Mesh(sph, mMetal); antBase.scale.setScalar(0.075); antBase.position.y = 1.1; nexy.add(antBase);
  const stick = new T.Mesh(K(new T.CylinderGeometry(0.024, 0.03, 0.46, 12)), mMetal); stick.position.y = 1.35; nexy.add(stick);
  const orb = new T.Mesh(sph, mGlow); orb.scale.setScalar(0.1); orb.position.y = 1.64; nexy.add(orb);
  const orbGlow = glow(0x3fe0ff, 1, 0.9); orbGlow.position.y = 1.64; nexy.add(orbGlow);
  const arm = (side) => { const pv = new T.Group(); pv.position.set(side * 0.97, -0.02, 0); const m = new T.Mesh(sph, mLimb); m.scale.set(0.17, 0.34, 0.17); m.position.y = -0.3; pv.add(m); nexy.add(pv); return pv; };
  const armL = arm(-1), armR = arm(1);
  [-1, 1].forEach((s) => { const f = new T.Mesh(sph, mLimb); f.scale.set(0.3, 0.15, 0.36); f.position.set(s * 0.42, -1.17, 0.08); nexy.add(f); });
  const pad = glow(0x2e6bff, 1, 0.55); pad.scale.set(3.2, 0.9, 1); pad.position.y = -1.5; nexy.add(pad);

  /* วงแหวนและวัตถุที่โคจร */
  const rings = new T.Group(); rings.rotation.set(1.25, 0.25, 0); nexy.add(rings);
  const lineMat = (c, o) => K(new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o }));
  rings.add(new T.Mesh(K(new T.TorusGeometry(1.85, 0.006, 6, 160)), lineMat(0x3fe0ff, 0.55)));
  rings.add(new T.Mesh(K(new T.TorusGeometry(2.25, 0.005, 6, 160)), lineMat(0x2e6bff, 0.4)));
  const orbs = [
    [K(new T.OctahedronGeometry(0.12)), mWhite],
    [K(new T.IcosahedronGeometry(0.11)), phys({ color: 0x3fe0ff, roughness: 0.2, clearcoat: 1 })],
    [K(new T.BoxGeometry(0.15, 0.15, 0.15)), phys({ color: 0xd4ff3a, roughness: 0.25, clearcoat: 1 })],
    [K(new T.TorusGeometry(0.08, 0.03, 12, 24)), mWhite],
    [K(new T.ConeGeometry(0.1, 0.18, 3)), phys({ color: 0x5b8cff, roughness: 0.2, clearcoat: 1 })]
  ].map(([g, m], i) => { const o = new T.Mesh(g, m); const a = i / 5 * Math.PI * 2, r = i % 2 ? 2.25 : 1.85; o.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); rings.add(o); return o; });

  /* ดาวพื้นหลัง: ยิ่งเลื่อนเร็ว ยิ่งพุ่งเร็ว */
  const N = mob ? 650 : 1500, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const pal = [0x3fe0ff, 0x2e6bff, 0xffffff, 0x8fb0ff].map((c) => new T.Color(c));
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 28; pos[i * 3 + 1] = (Math.random() - 0.5) * 17; pos[i * 3 + 2] = -30 + Math.random() * 34; const c = pal[i % 4]; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  const pg = K(new T.BufferGeometry()); pg.setAttribute("position", new T.BufferAttribute(pos, 3)); pg.setAttribute("color", new T.BufferAttribute(col, 3));
  const pts = new T.Points(pg, K(new T.PointsMaterial({ size: 0.075, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))); scene.add(pts);

  const pose = { x: 0, y: 0, s: 1, ry: 0, spin: 0, dim: 1, wave: 0, hello: 0, ah: 0, ac: 0 };
  let A = null, C = null;
  let W = 1, H = 1, halfH = 1, halfW = 1;
  const size = () => { W = innerWidth; H = innerHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); halfH = Math.tan(17.5 * Math.PI / 180) * 9; halfW = halfH * cam.aspect; };
  size(); addEventListener("resize", size);
  const anchor = (el, f) => { const r = el.getBoundingClientRect(); const h = Math.max(40, r.height * f); return { x: ((r.left + r.width / 2) / W * 2 - 1) * halfW, y: (1 - (r.top + r.height / 2) / H * 2) * halfH, s: (h / H * 2 * halfH) / 3 }; };
  let raf = 0, last = performance.now(), t = 0, blink = 2.5, vel = 0, velS = 0, op = -1; const sm = { x: 0, y: 0 };
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; if (document.hidden) return; t += dt;
    const d = Math.round(pose.dim * 100) / 100; if (d !== op) { canvas.style.opacity = d; op = d; }
    if (d <= 0.01) return;
    sm.x += (mouse.x - sm.x) * 0.06; sm.y += (mouse.y - sm.y) * 0.06; velS += (vel - velS) * 0.08;
    let x = pose.x * halfW, y = pose.y * halfH, s = pose.s;
    if (pose.ah > 0 && A && A.isConnected) { const a = anchor(A, 0.74); x += (a.x - x) * pose.ah; y += (a.y - y) * pose.ah; s += (a.s * pose.s - s) * pose.ah; }
    if (pose.ac > 0 && C && C.isConnected) { const a = anchor(C, 0.82); x += (a.x - x) * pose.ac; y += (a.y - y) * pose.ac; s += (a.s - s) * pose.ac; }
    nexy.position.set(x, y - 0.2 * s + Math.sin(t * 1.6) * 0.07 * s, 0); nexy.scale.setScalar(Math.max(0.0001, s));
    nexy.rotation.y = pose.ry + pose.spin + sm.x * 0.45; nexy.rotation.x = -sm.y * 0.18 + Math.sin(t * 0.9) * 0.03 + velS * 0.004; nexy.rotation.z = Math.sin(t * 1.2) * 0.03 - sm.x * 0.05;
    face.position.set(sm.x * 0.045, sm.y * 0.03, 0);
    blink -= dt; let sy = 1; if (blink < 0) { const b = -blink / 0.18; sy = b < 0.5 ? 1 - b * 2 : Math.min(1, (b - 0.5) * 2); if (b >= 1) blink = 2 + Math.random() * 3.5; }
    eyes.forEach((e) => { e.scale.y = 0.13 * Math.max(0.08, sy); });
    const pu = 0.5 + 0.5 * Math.sin(t * 3); orbGlow.material.opacity = 0.55 + 0.4 * pu; orb.scale.setScalar(0.1 + 0.015 * pu);
    const w = Math.max(pose.wave, pose.hello); armR.rotation.z = 0.35 + w * (2.05 + Math.sin(t * 9) * 0.32); armL.rotation.z = -0.35 - Math.sin(t * 2) * 0.05;
    rings.rotation.z += dt * 0.35; orbs.forEach((o, i) => { o.rotation.x += dt * (0.6 + i * 0.2); o.rotation.y += dt * 0.9; });
    const sp = 0.012 + Math.min(Math.abs(velS), 80) * 0.0045; for (let i = 2; i < N * 3; i += 3) { pos[i] += sp; if (pos[i] > 4) pos[i] -= 34; } pg.attributes.position.needsUpdate = true;
    pts.rotation.y = sm.x * 0.06; pts.rotation.x = -sm.y * 0.04;
    cam.position.x = sm.x * 0.25; cam.position.y = sm.y * 0.15; cam.lookAt(0, 0, 0);
    R.render(scene, cam);
  };
  raf = requestAnimationFrame(frame);
  return {
    pose,
    setVel(v) { vel = v || 0; },
    setAnchors(a, c) { A = a || null; C = c || null; },
    destroy() {
      cancelAnimationFrame(raf); removeEventListener("resize", size);
      bin.forEach((o) => o.dispose && o.dispose()); envRT.dispose(); R.dispose();
      try { R.forceContextLoss(); } catch (e) {}
      canvas.style.opacity = ""; canvas.width = canvas.width;
    }
  };
}
