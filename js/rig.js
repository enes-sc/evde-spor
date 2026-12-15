// 3B figür, ters kinematik ve sahne. Figür eklem konumlarından her karede yeniden kurulur.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { POSES, norm, mirror } from './poses.js';
import { Human } from './human.js';

const U = 0.3, F = 0.33, T = 0.44, SH = 0.43; // üst kol, ön kol (avuca kadar), uyluk, baldır
const PI = Math.PI;
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const YAX = new THREE.Vector3(0, 1, 0);
export const COL = { body: 0xc3c9d6, idle: 0x8f98aa, prim: 0xff5a36, sec: 0xffb347, face: 0x6f7889 };

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.48, metalness: 0.04, ...o });

function taperGeo(r1, r2, len) {
  const pts = [], n = 10;
  for (let i = 0; i <= n; i++) { const a = -PI / 2 + (PI / 2) * (i / n); pts.push(new THREE.Vector2(Math.max(r1 * Math.cos(a), 1e-4), r1 * Math.sin(a))); }
  for (let i = 0; i <= n; i++) { const a = (PI / 2) * (i / n); pts.push(new THREE.Vector2(Math.max(r2 * Math.cos(a), 1e-4), len + r2 * Math.sin(a))); }
  return new THREE.LatheGeometry(pts, 28);
}

function anyPerp(d) {
  const a = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  return a.addScaledVector(d, -a.dot(d)).normalize();
}

function ik(root, target, a, b, pole) {
  const d = target.clone().sub(root);
  let len = d.length();
  const dir = len > 1e-6 ? d.multiplyScalar(1 / len) : new THREE.Vector3(0, -1, 0);
  len = Math.min(Math.max(len, Math.abs(a - b) + 1e-3), a + b - 1e-4);
  const x = (a * a - b * b + len * len) / (2 * len), h = Math.sqrt(Math.max(a * a - x * x, 0));
  let perp = pole.clone().addScaledVector(dir, -pole.dot(dir));
  perp = perp.lengthSq() < 1e-8 ? anyPerp(dir) : perp.normalize();
  return [root.clone().addScaledVector(dir, x).addScaledVector(perp, h), root.clone().addScaledVector(dir, len)];
}

const _m = new THREE.Matrix4();
function orient(g, pos, y, front) {
  const yy = y.clone().normalize();
  let z = front.clone().addScaledVector(yy, -front.dot(yy));
  z = z.lengthSq() < 1e-6 ? anyPerp(yy) : z.normalize();
  const x = new THREE.Vector3().crossVectors(yy, z);
  _m.makeBasis(x, yy, z);
  g.quaternion.setFromRotationMatrix(_m);
  g.position.copy(pos);
}
const place = (g, a, b, front) => orient(g, a, b.clone().sub(a), front);

function basisQ(b) {
  const y = V(b.up).normalize(), z = V(b.front).normalize(), x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

function makeDumbbell() {
  const g = new THREE.Group();
  const steel = mat(0xcfd4dc, { metalness: 0.95, roughness: 0.22 });
  const rubber = mat(0x1b1e25, { roughness: 0.7 });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.17, 18), steel);
  bar.castShadow = true; g.add(bar);
  g.userData.heads = [];
  for (const s of [1, -1]) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.05, 6), rubber);
    h.position.y = s * 0.09; h.castShadow = true; g.add(h); g.userData.heads.push(h);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.054, 18), steel);
    cap.position.y = s * 0.09; g.add(cap);
  }
  return g;
}

class Figure {
  constructor() {
    this.root = new THREE.Group();
    this.mm = {};
    const bodyMat = mat(COL.body);
    const unit = new THREE.SphereGeometry(1, 32, 22);
    const G = () => { const g = new THREE.Group(); this.root.add(g); return g; };
    const mus = (k) => (this.mm[k] ??= mat(COL.idle, { roughness: 0.4 }));
    const blob = (parent, sc, pos, m = bodyMat) => {
      const me = new THREE.Mesh(unit, m); me.scale.set(...sc); me.position.set(...pos); me.castShadow = true; parent.add(me); return me;
    };
    const lathe = (parent, geo, m = bodyMat) => { const me = new THREE.Mesh(geo, m); me.castShadow = true; parent.add(me); return me; };

    // Leğen
    this.pelvis = G();
    blob(this.pelvis, [0.165, 0.115, 0.115], [0, 0, 0]);
    for (const s of [1, -1]) blob(this.pelvis, [0.082, 0.088, 0.066], [s * 0.078, -0.012, -0.074], mus('kalca'));
    // Bel bölgesi
    this.abd = G();
    blob(this.abd, [0.14, 0.145, 0.1], [0, 0.01, 0]);
    blob(this.abd, [0.086, 0.125, 0.034], [0, 0.015, 0.076], mus('karin'));
    for (const s of [1, -1]) blob(this.abd, [0.034, 0.1, 0.066], [s * 0.116, 0, 0.012], mus('yan_karin'));
    blob(this.abd, [0.09, 0.1, 0.034], [0, 0, -0.08], mus('bel'));
    // Göğüs kafesi
    this.chest = G();
    blob(this.chest, [0.172, 0.19, 0.116], [0, 0.23, 0]);
    blob(this.chest, [0.2, 0.062, 0.086], [0, 0.36, 0]);
    for (const s of [1, -1]) {
      blob(this.chest, [0.094, 0.072, 0.03], [s * 0.086, 0.275, 0.09], mus('gogus'));
      blob(this.chest, [0.086, 0.13, 0.04], [s * 0.086, 0.2, -0.09], mus('sirt'));
    }
    blob(this.chest, [0.125, 0.07, 0.04], [0, 0.362, -0.058], mus('trapez'));
    // Baş
    this.head = G();
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.05, 0.1, 20), bodyMat);
    neck.position.set(0, 0.03, 0); neck.castShadow = true; this.head.add(neck);
    blob(this.head, [0.092, 0.116, 0.102], [0, 0.152, 0.006]);
    blob(this.head, [0.062, 0.078, 0.03], [0, 0.146, 0.082], mat(COL.face, { roughness: 0.3 }));

    const gUA = taperGeo(0.05, 0.042, U), gFA = taperGeo(0.04, 0.029, 0.26);
    const gTH = taperGeo(0.086, 0.057, T), gSH = taperGeo(0.055, 0.036, SH);
    const gFT = taperGeo(0.04, 0.032, 0.17); gFT.translate(0, -0.05, -0.043);
    this.limb = {};
    for (const s of ['L', 'R']) {
      const ua = G(); lathe(ua, gUA);
      blob(ua, [0.066, 0.07, 0.064], [0, 0.005, 0], mus('omuz'));
      blob(ua, [0.039, 0.1, 0.035], [0, 0.145, 0.024], mus('biceps'));
      blob(ua, [0.039, 0.11, 0.035], [0, 0.145, -0.024], mus('triceps'));
      const fa = G(); lathe(fa, gFA);
      blob(fa, [0.043, 0.09, 0.041], [0, 0.08, 0.004], mus('onkol'));
      blob(fa, [0.037, 0.052, 0.027], [0, F - 0.01, 0]);
      const th = G(); lathe(th, gTH);
      blob(th, [0.067, 0.17, 0.052], [0, 0.19, 0.042], mus('on_bacak'));
      blob(th, [0.063, 0.16, 0.05], [0, 0.2, -0.042], mus('arka_bacak'));
      const sh = G(); lathe(sh, gSH);
      blob(sh, [0.046, 0.11, 0.043], [0, 0.12, -0.026], mus('baldir'));
      const ft = G(); lathe(ft, gFT);
      this.limb[s] = { ua, fa, th, sh, ft };
    }
    this.db = { L: makeDumbbell(), R: makeDumbbell() };
    this.root.add(this.db.L, this.db.R);
    this.setWeight(5);
  }

  setWeight(kg) {
    const r = kg <= 3 ? 0.044 : kg <= 5 ? 0.053 : kg <= 7 ? 0.061 : kg <= 10 ? 0.068 : 0.075;
    for (const d of [this.db.L, this.db.R]) for (const h of d.userData.heads) h.scale.set(r, 1, r);
  }

  highlight(prim = [], sec = []) {
    this.hl = [prim, sec]; this.human?.highlight(prim, sec);
    for (const [k, m] of Object.entries(this.mm)) {
      const p = prim.includes(k), s = sec.includes(k);
      m.color.setHex(p ? COL.prim : s ? COL.sec : COL.idle);
      m.emissive.setHex(p ? 0x7a1c08 : s ? 0x4a2a00 : 0x000000);
      m.emissiveIntensity = p ? 0.55 : s ? 0.3 : 0;
    }
  }

  // Yakından bakılacak eklemin konumu; iki taraftan kameraya yakın olanı.
  jointPos(key, cam) {
    const J = this.J; if (!J) return null;
    const k = { bilek: 'ha', dirsek: 'el', omuz: 'sh', diz: 'kn', ayak: 'an', kalca: 'hip' }[key];
    let p;
    if (k) p = J.L[k].distanceToSquared(cam) < J.R[k].distanceToSquared(cam) ? J.L[k] : J.R[k];
    else if (key === 'bel') p = J.lum;
    else if (key === 'boyun') p = J.lum.clone().add(new THREE.Vector3(0, 0.44, 0).applyQuaternion(J.qC));
    return p ? p.clone().add(new THREE.Vector3(0, this.liftY || 0, 0)) : null;
  }

  // Gerçekçi gövdeyi açar ya da kapatır; model ilk açılışta yüklenir.
  setHuman(on) {
    this.wantHuman = on;
    if (on && !this.human) { this.human = new Human(); this.root.add(this.human.root); this.human.load('models/insan.glb').then(() => { this.human.highlight(...(this.hl || [[], []])); this.swap(); }).catch((e) => { console.error(e); this.human.failed = true; }); }
    this.swap();
  }
  swap() {
    const h = !!(this.wantHuman && this.human?.ready);
    if (this.human) this.human.root.visible = h;
    for (const g of [this.pelvis, this.abd, this.chest, this.head, ...['L', 'R'].flatMap((s) => Object.values(this.limb[s]))]) g.visible = !h;
  }

  apply(P) {
    const e = (r) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ'));
    const pp = V(P.pelvis), qP = P.pelvisBasis ? basisQ(P.pelvisBasis) : e(P.pelvisRot), qC = qP.clone().multiply(e(P.spine)), qH = qC.clone().multiply(e(P.head));
    const lum = pp.clone().add(new THREE.Vector3(0, 0.12, 0).applyQuaternion(qP));
    this.pelvis.position.copy(pp); this.pelvis.quaternion.copy(qP);
    this.abd.position.copy(lum); this.abd.quaternion.copy(qP).slerp(qC, 0.5);
    this.chest.position.copy(lum); this.chest.quaternion.copy(qC);
    this.head.position.copy(lum).add(new THREE.Vector3(0, 0.42, 0).applyQuaternion(qC)); this.head.quaternion.copy(qH);
    const hands = {}, J = { pp, qP, qC, qH, lum };
    for (const s of ['L', 'R']) {
      const sx = s === 'L' ? 1 : -1, a = P['arm' + s], l = P['leg' + s], Lm = this.limb[s];
      const sh = lum.clone().add(new THREE.Vector3(sx * 0.2, 0.36, 0).applyQuaternion(qC));
      const pt = (v) => (a.space === 'chest' ? lum.clone().add(V(v).applyQuaternion(qC)) : a.space === 'sw' ? sh.clone().add(V(v)) : V(v));
      const dr = (v) => (a.space === 'chest' ? V(v).applyQuaternion(qC) : V(v));
      const pole = dr(a.pole).normalize();
      let el, ha;
      if (a.dirU) { el = sh.clone().addScaledVector(dr(a.dirU).normalize(), U); ha = el.clone().addScaledVector(dr(a.dirF).normalize(), F); }
      else [el, ha] = ik(sh, pt(a.hand), U, F, pole);
      const front = pole.clone().negate();
      place(Lm.ua, sh, el, front); place(Lm.fa, el, ha, front); hands[s] = ha;
      const d = this.db[s];
      if (a.db && !P.dbBoth) { d.visible = true; d.position.copy(ha); // Bilek düz kalsın: dambıl ekseni ön kola dik tutulur.
        const fd = ha.clone().sub(el).normalize(), ax = dr(a.db).normalize(), sq = ax.clone().addScaledVector(fd, -ax.dot(fd));
        d.quaternion.setFromUnitVectors(YAX, sq.lengthSq() > 0.05 ? sq.normalize() : ax); }
      else d.visible = false;

      const hip = pp.clone().add(new THREE.Vector3(sx * 0.095, 0, 0).applyQuaternion(qP));
      const lp = (v) => (l.space === 'pelvis' ? pp.clone().add(V(v).applyQuaternion(qP)) : V(v));
      const ld = (v) => (l.space === 'pelvis' ? V(v).applyQuaternion(qP) : V(v));
      const lpole = ld(l.pole).normalize();
      const [kn, an] = ik(hip, lp(l.foot), T, SH, lpole);
      place(Lm.th, hip, kn, lpole); place(Lm.sh, kn, an, lpole);
      orient(Lm.ft, an, ld(l.toe), l.footUp ? ld(l.footUp) : kn.clone().sub(an));
      J[s] = { db: a.db ? dr(a.db) : null, sh, el, ha, afront: front, hip, kn, an, lfront: lpole, toe: ld(l.toe), up: l.footUp ? ld(l.footUp) : kn.clone().sub(an) };
    }
    if (P.dbBoth) {
      const b = P.dbBoth, d = this.db.L, rot = (v) => (b.space === 'chest' ? V(v).applyQuaternion(qC) : V(v));
      d.visible = true;
      d.position.copy(hands.L).add(hands.R).multiplyScalar(0.5).add(rot(b.off));
      d.quaternion.setFromUnitVectors(YAX, rot(b.axis).normalize());
    }
    let lift = 0;
    if (this.wantHuman && this.human?.ready) {
      if (P.dbBoth) J.dbBoth = P.dbBoth.space === 'chest' ? V(P.dbBoth.axis).applyQuaternion(qC) : V(P.dbBoth.axis);
      lift = this.human.pose(J);
    }
    for (const d of [this.db.L, this.db.R]) d.position.y += lift;
    this.J = J; this.liftY = lift;
  }
}

const sm = (x) => x * x * (3 - 2 * x);

export class Viewer {
  constructor() {
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.9;
    this.el = r.domElement; this.el.className = 'gl';
    const sc = (this.scene = new THREE.Scene());
    const pm = new THREE.PMREMGenerator(r);
    sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.5;
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    const c = (this.controls = new OrbitControls(this.camera, this.el));
    c.enablePan = false; c.enableDamping = true; c.dampingFactor = 0.08; c.minDistance = 0.45; c.maxDistance = 8; c.maxPolarAngle = PI / 2 - 0.04;

    const key = new THREE.DirectionalLight(0xfff2e6, 1.9); key.position.set(2.5, 5, 3.5); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -2.2, near: 0.5, far: 14 });
    const rim = new THREE.DirectionalLight(0x7fa8ff, 1.6); rim.position.set(-3, 2.5, -3.5);
    const top = new THREE.DirectionalLight(0xffffff, 0.5); top.position.set(0.15, 6, 0.1); top.castShadow = true;
    top.shadow.mapSize.set(1024, 1024); top.shadow.radius = 9; top.shadow.bias = -0.0004; top.shadow.normalBias = 0.02;
    Object.assign(top.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 9 });
    sc.add(key, rim, top, new THREE.HemisphereLight(0xdfe8ff, 0x1a1c24, 0.55));
    // Boştayken kamera yavaşça döner; dokununca durur, bırakınca birkaç saniye sonra sürer.
    c.autoRotate = true; c.autoRotateSpeed = 1.4; this.spin = true;
    c.addEventListener('start', () => { clearTimeout(this.spinT); c.autoRotate = false; });
    c.addEventListener('end', () => { clearTimeout(this.spinT); this.spinT = setTimeout(() => { c.autoRotate = this.spin; }, 3500); });

    // Zemin: yumuşak ışık halkası, gölge düzlemi ve mat
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const cx = cv.getContext('2d'), gr = cx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(150,170,220,0.20)'); gr.addColorStop(0.55, 'rgba(120,140,200,0.07)'); gr.addColorStop(1, 'rgba(120,140,200,0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, 256, 256);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    glow.rotation.x = -PI / 2; glow.position.y = -0.016; sc.add(glow);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.45 }));
    sh.rotation.x = -PI / 2; sh.position.y = -0.014; sh.receiveShadow = true; sc.add(sh);
    const w = 0.74, l = 2.05, rr = 0.06, s = new THREE.Shape();
    s.moveTo(-w / 2 + rr, -l / 2); s.lineTo(w / 2 - rr, -l / 2); s.quadraticCurveTo(w / 2, -l / 2, w / 2, -l / 2 + rr);
    s.lineTo(w / 2, l / 2 - rr); s.quadraticCurveTo(w / 2, l / 2, w / 2 - rr, l / 2); s.lineTo(-w / 2 + rr, l / 2);
    s.quadraticCurveTo(-w / 2, l / 2, -w / 2, l / 2 - rr); s.lineTo(-w / 2, -l / 2 + rr); s.quadraticCurveTo(-w / 2, -l / 2, -w / 2 + rr, -l / 2);
    const matMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), mat(0x2b3a67, { roughness: 0.92 }));
    matMesh.rotation.x = -PI / 2; matMesh.position.y = -0.013; matMesh.receiveShadow = true; sc.add(matMesh);

    this.figure = new Figure(); sc.add(this.figure.root);
    this.time = 0; this.running = false; this.ex = null; this.fixedT = null;
    this.ro = new ResizeObserver(() => this.resize());
    this.frame = this.frame.bind(this);
  }

  focus(key) {
    this.focusKey = key && key !== 'tum' ? key : null; this.focusT = 1.2;
    if (!this.focusKey && this.ex) this.frameCamera(false);
  }
  setSpin(on) { if (this.spin === on) return; this.spin = on; clearTimeout(this.spinT); this.controls.autoRotate = on; }

  mount(host) {
    if (this.host === host) return;
    this.ro.disconnect(); this.host = host; host.appendChild(this.el); this.ro.observe(host); this.resize();
    if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.frame); }
  }
  unmount() { this.running = false; this.ro.disconnect(); this.host = null; this.el.remove(); }

  resize() {
    if (!this.host) return;
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.ex) this.frameCamera(false);
  }

  show(ex, weight) {
    const same = this.ex && this.ex.id === ex.id;
    this.ex = ex;
    this.figure.highlight(ex.prim, ex.sec);
    if (weight) this.figure.setWeight(weight);
    if (!same) { this.time = 0; this.focusKey = null; this.frameCamera(true); }
    this.update();
  }

  frameCamera(resetAngle) {
    const c = this.ex.cam, asp = this.camera.aspect, tan = Math.tan((this.camera.fov * PI) / 360);
    const dist = Math.max(c.h / 2 / tan, c.w / 2 / tan / asp) * 1.06;
    const tg = V(c.target);
    if (resetAngle) {
      const az = (c.az * PI) / 180, el = (c.el * PI) / 180;
      this.camera.position.set(tg.x + dist * Math.sin(az) * Math.cos(el), tg.y + dist * Math.sin(el), tg.z + dist * Math.cos(az) * Math.cos(el));
    } else {
      const d = this.camera.position.clone().sub(this.controls.target).normalize();
      this.camera.position.copy(tg).addScaledVector(d, dist);
    }
    this.controls.target.copy(tg); this.controls.update();
  }

  update() {
    const ex = this.ex; if (!ex) return;
    const [up, ht, dn, hb] = ex.tempo, cyc = up + ht + dn + hb;
    const n = Math.floor(this.time / cyc), x = this.time - n * cyc;
    let t = x < up ? sm(x / up) : x < up + ht ? 1 : x < up + ht + dn ? 1 - sm((x - up - ht) / dn) : 0;
    if (this.fixedT != null) t = this.fixedT;
    let P = norm(POSES[ex.id](t, x / cyc));
    if (ex.flip != null ? ex.flip : ex.alt && n % 2) P = mirror(P);
    this.figure.apply(P);
  }

  frame(now) {
    if (!this.running) return;
    requestAnimationFrame(this.frame);
    const dt = Math.min((now - this.last) / 1000, 0.1); this.last = now;
    this.time += dt; this.update();
    // Yakından bakma: seçilen eklem ekranın ortasında tutulur.
    if (this.focusKey) {
      const p = this.figure.jointPos(this.focusKey, this.camera.position), c = this.controls;
      if (p) {
        const dir = this.camera.position.clone().sub(c.target), d = dir.length(); dir.normalize();
        c.target.lerp(p, 0.18);
        this.focusT = Math.max(0, this.focusT - dt);
        this.camera.position.copy(c.target).addScaledVector(dir, this.focusT > 0 ? d + (0.95 - d) * 0.14 : d);
      }
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
