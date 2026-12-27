// Blender'da üretilen insan modeli (models/insan.glb; tools/insan_uret.py).
// Kemikler, manken figürün her karede hesapladığı eklem konumlarına oturtulur; pozlar yeniden yazılmaz.
// El: dambıl tutarken bilek düz kalır ve parmaklar kavrar; yere basan elde avuç yere yapışır.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const T = 0.44, SH = 0.43, F = 0.33, ANKLE = 0.08;
const PRIM = new THREE.Color(0xff5a36), SEC = new THREE.Color(0xffb347), SHORT = new THREE.Color(0x2a2f3a);
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4();
const UP = v3(0, 1, 0);
const FINGERS = ['index', 'middle', 'ring', 'pinky'];
// Parmak eklem açıları (radyan): kavrama, gevşek, yere basan el.
const CURL = { grip: [1.15, 1.35, 0.9], relax: [0.22, 0.3, 0.2], flat: [-0.12, -0.05, 0] };

// Kökü o, y ekseni yd, z ekseni zd'ye en yakın dik yön olan çerçeve; sx enine, sy boyuna ölçek.
function frame(o, yd, zd, sx = 1, sy = 1) {
  const y = yd.clone().normalize();
  let z = zd.clone().addScaledVector(y, -zd.dot(y));
  if (z.lengthSq() < 1e-8) z = Math.abs(y.y) < 0.9 ? v3(0, 1, 0).addScaledVector(y, -y.y) : v3(1, 0, 0).addScaledVector(y, -y.x);
  z.normalize();
  const x = v3().crossVectors(y, z);
  return M4().makeBasis(x.multiplyScalar(sx), y.multiplyScalar(sy), z.multiplyScalar(sx)).setPosition(o);
}
// b'nin a-c doğrusuna göre dışa baktığı yön (dirsek ya da diz yönü).
function bend(a, b, c, fallback) {
  const d = c.clone().sub(a).normalize(), p = b.clone().sub(a);
  p.addScaledVector(d, -p.dot(d));
  return p.length() > 0.012 ? p.normalize() : fallback.clone();
}
const rotAbout = (p, axis, ang) => M4().makeTranslation(p.x, p.y, p.z).multiply(M4().makeRotationAxis(axis, ang)).multiply(M4().makeTranslation(-p.x, -p.y, -p.z));
const perp = (v, y) => v.clone().addScaledVector(y, -v.dot(y)).normalize();

export class Human {
  constructor() { this.root = new THREE.Group(); this.root.visible = false; this.ready = false; this.lift = 0; }

  async load(url) {
    const g = await new GLTFLoader().loadAsync(url), tl = new THREE.TextureLoader();
    const tex = (f) => { const t = tl.load('models/doku/' + f); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    let mesh = null;
    g.scene.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      o.frustumCulled = false;
      const n = o.material.name || o.name;
      if (n.startsWith('goz')) o.material = new THREE.MeshStandardMaterial({ map: tex('goz.png'), roughness: 0.25 });
      else if (n.startsWith('kas')) o.material = new THREE.MeshStandardMaterial({ map: tex('kas.png'), transparent: true, alphaTest: 0.35, roughness: 0.8, side: THREE.DoubleSide });
      else if (n.startsWith('sac')) { o.material = new THREE.MeshStandardMaterial({ map: tex('sac.png'), transparent: true, alphaTest: 0.3, roughness: 0.75, side: THREE.DoubleSide }); o.castShadow = true; }
      else { mesh = o; o.castShadow = true; o.material = new THREE.MeshPhysicalMaterial({ map: tex('ten.jpg'), vertexColors: true, roughness: 0.5, metalness: 0, specularIntensity: 0.45, sheen: 0.35, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xff8f6e) });
        o.material.map.anisotropy = 8;
        // Şort parça gölgelendiricide çizilir: kenarı keskin, rengi tek, kas vurgusu üstüne taşmaz.
        o.material.onBeforeCompile = (sh) => {
          sh.uniforms.uShort = { value: SHORT };
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aShort;\nvarying float vShort;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShort = aShort;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShort;\nuniform vec3 uShort;')
            .replace('#include <color_fragment>', '#include <color_fragment>\nif (vShort > 0.03) discard;');
        }; }
    });
    this.mesh = mesh; this.root.add(g.scene); g.scene.updateMatrixWorld(true);
    const sk = mesh.skeleton; this.bones = {}; this.rest = {}; this.pos = {}; this.order = sk.bones.map((b) => b.name);
    sk.bones.forEach((b, i) => {
      b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false;
      this.bones[b.name] = b; this.rest[b.name] = sk.boneInverses[i].clone().invert();
      this.pos[b.name] = v3().setFromMatrixPosition(this.rest[b.name]);
    });
    const P = this.pos, Z = v3(0, 0, 1);
    this.s = (T + SH) / (P.thigh_l.distanceTo(P.calf_l) + P.calf_l.distanceTo(P.foot_l));
    this.hip = P.thigh_l.clone().add(P.thigh_r).multiplyScalar(0.5);
    this.lum = this.hip.clone().add(v3(0, 0.12 / this.s, 0));
    const pa = mesh.geometry.attributes.position, n = pa.count, G = (this.G = new Float32Array(n * 3)), t = v3();
    let floor = Infinity;
    for (let i = 0; i < n; i++) { t.fromBufferAttribute(pa, i).applyMatrix4(mesh.bindMatrix); G.set([t.x, t.y, t.z], i * 3); floor = Math.min(floor, t.y); }
    this.sample = []; for (let i = 0; i < n; i += 5) this.sample.push(i);
    this.inv = {}; this.side = {};
    for (const s of ['l', 'r']) {
      const [a, b, c] = [P['upperarm_' + s], P['lowerarm_' + s], P['hand_' + s]], fr = bend(a, b, c, Z.clone().negate()).negate();
      const yh = c.clone().sub(b).normalize(), kn = perp(P['pinky_01_' + s].clone().sub(P['index_01_' + s]), yh);
      // Avuç içinin baktığı yön: parmaklar dinlenmede avuca doğru hafif kıvrıktır.
      const v1 = P['middle_02_' + s].clone().sub(P['middle_01_' + s]).normalize(), v2 = P['middle_03_' + s].clone().sub(P['middle_02_' + s]).normalize();
      let pn = v3().crossVectors(yh, kn); if (pn.dot(v2.clone().sub(v1)) < 0) pn.negate();
      const nx = Math.sign(v3().crossVectors(yh, kn).dot(pn)) || 1;
      const ax = kn.clone().multiplyScalar(Math.sign(v3().crossVectors(kn, yh).dot(pn)) || 1); // +açı parmağı avuca kıvırır
      const palm = P['middle_01_' + s].clone().sub(c); // bilekten parmak köküne
      this.side[s] = { fr, kn, pn, nx, ax, ual: a.distanceTo(b), fal: b.distanceTo(c), palmLen: palm.dot(yh) * 0.62,
        thAx: v3().crossVectors(P['thumb_02_' + s].clone().sub(P['thumb_01_' + s]).normalize(), pn).normalize() };
      this.inv['ua' + s] = frame(a, b.clone().sub(a), fr).invert();
      this.inv['fa' + s] = frame(b, yh, kn).invert();
      this.inv['ha' + s] = frame(c, yh, kn).invert();
      this.inv['faP' + s] = frame(b, yh, fr).invert(); // dirsek yönüne göre (varsayılan bükülme düzlemi)
      const [h, k, f] = [P['thigh_' + s], P['calf_' + s], P['foot_' + s]], lf = bend(h, k, f, Z);
      this.inv['th' + s] = frame(h, k.clone().sub(h), lf).invert(); this.inv['ca' + s] = frame(k, f.clone().sub(k), lf).invert();
      this.inv['ft' + s] = frame(v3(f.x, floor + ANKLE / this.s, f.z), Z, UP).invert();
      Object.assign(this.side[s], { thl: h.distanceTo(k), cal: k.distanceTo(f), lf, ball: P['ball_' + s].clone(), tip: P['ball_' + s].clone().add(v3(0, 0, 0.075 / this.s)).setY(floor + 0.012 / this.s) });
    }
    this.paint();
    this.ready = true;
  }

  // Her köşeyi bir kas bölgesine atar; vurgu köşe rengiyle yapılır.
  paint() {
    const m = this.mesh, geo = m.geometry, n = geo.attributes.position.count, P = this.pos, G = this.G;
    const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, names = this.order;
    const aS = new Float32Array(n), hemT = new Float32Array(n), base = (this.base = new Float32Array(n * 3)), mus = (this.mus = new Array(n).fill(null));
    const hipY = this.hip.y, shY = P.upperarm_l.y, H = shY - hipY, p = v3(), a = v3();
    for (let i = 0; i < n; i++) {
      let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
      const nm = names[bi], s = nm.endsWith('_r') ? 'r' : 'l', key = nm.replace(/_[lr]$/, ''), sd = this.side[s];
      p.set(G[i * 3], G[i * 3 + 1], G[i * 3 + 2]);
      const along = (A, B) => { a.copy(B).sub(A); const L = a.length(); a.normalize(); const d = p.clone().sub(A), tt = d.dot(a); return [tt / L, d.addScaledVector(a, -tt)]; };
      let k = null;
      if (key === 'upperarm') { const [tt, off] = along(P['upperarm_' + s], P['lowerarm_' + s]); k = tt < 0.3 ? 'omuz' : tt < 0.92 ? (off.dot(sd.fr) > 0 ? 'biceps' : 'triceps') : null; }
      else if (key === 'lowerarm') { const [tt] = along(P['lowerarm_' + s], P['hand_' + s]); k = tt > 0.05 && tt < 0.7 ? 'onkol' : null; }
      else if (key === 'thigh') { const [tt, off] = along(P['thigh_' + s], P['calf_' + s]); const fr = off.dot(sd.lf) > 0; k = tt < 0.16 && !fr ? 'kalca' : tt > 0.12 && tt < 0.9 ? (fr ? 'on_bacak' : 'arka_bacak') : null; }
      else if (key === 'calf') { const [tt, off] = along(P['calf_' + s], P['foot_' + s]); k = tt > 0.06 && tt < 0.62 && off.dot(sd.lf) < 0.005 ? 'baldir' : null; }
      else if (['pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle', 'Root'].includes(key)) {
        const h = (p.y - hipY) / H, ax = Math.abs(p.x), front = p.z > this.hip.z, wide = 0.36 * H;
        if (h < 0.12) k = !front ? 'kalca' : null;
        else if (h < 0.6) k = ax > wide * 0.62 ? 'yan_karin' : front ? 'karin' : h < 0.42 ? 'bel' : 'sirt';
        else if (h < 0.98) k = front ? (ax < wide * 1.25 ? 'gogus' : 'omuz') : h > 0.86 && ax < wide * 0.9 ? 'trapez' : ax > wide * 1.35 ? 'omuz' : 'sirt';
        else k = !front || ax > wide * 0.5 ? (ax > wide * 1.2 ? 'omuz' : 'trapez') : null;
      }
      mus[i] = k;
      // Şort: belden uyluğun üst üçte birine. Kenara işaretli uzaklık (metre); kenar gölgelendiricide keskin çizilir.
      let sh = -1, tq = 0;
      if (!/^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/.test(key)) {
        // Bel çizgisine ve paçaya uzaklığın küçüğü: kalçaya bağlı olup paçanın altında kalan köşeler şorta girmez.
        const q = /^(thigh|calf|foot|ball)/.test(key) ? s : p.x * (P.thigh_l.x - P.thigh_r.x) >= 0 ? 'l' : 'r', A = P['thigh_' + q], B2 = P['calf_' + q];
        tq = along(A, B2)[0]; sh = Math.min((0.215 - (p.y - hipY) / H) * H, (0.34 - tq) * A.distanceTo(B2));
      }
      aS[i] = sh; hemT[i] = Math.max(0, Math.min(1, tq / 0.34)); if (sh > 0) mus[i] = null;
      base.set([1, 1, 1], i * 3);
    }
    geo.setAttribute('aShort', new THREE.BufferAttribute(aS, 1));
    this.shorts(aS, hemT);
    const idx = geo.index.array, nb = (this.nb = Array.from({ length: n }, () => []));
    for (let i = 0; i < idx.length; i += 3) { const [x, y, z] = [idx[i], idx[i + 1], idx[i + 2]]; nb[x].push(y, z); nb[y].push(x, z); nb[z].push(x, y); }
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.highlight([], []);
  }

  // Şort: gövdenin kalça bölgesinden türetilen ayrı, hafif bol bir kumaş parçası.
  // Ayrıntılar (kalça çizgisi, göbek) yumuşatılır, yüzey dışa alınır; kenarı gölgelendiricide keskin kesilir.
  shorts(aS, hemT) {
    const m = this.mesh, geo = m.geometry, pa = geo.attributes.position, n = pa.count, idx = geo.index.array;
    // UV dikişlerinde çift olan köşeleri konuma göre birleştir.
    const key = new Map(), w = new Int32Array(n), wp = [];
    for (let i = 0; i < n; i++) { const k = Math.round(pa.getX(i) * 2e4) + '_' + Math.round(pa.getY(i) * 2e4) + '_' + Math.round(pa.getZ(i) * 2e4); let j = key.get(k); if (j == null) { j = wp.length; key.set(k, j); wp.push({ p: v3(pa.getX(i), pa.getY(i), pa.getZ(i)), s: aS[i], h: hemT[i], nb: new Set(), nr: v3() }); } else { wp[j].s = Math.max(wp[j].s, aS[i]); } w[i] = j; }
    const tris = [];
    for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]]; if (aS[a] > 0 || aS[b] > 0 || aS[c] > 0) { tris.push(a, b, c); const [x, y, z] = [w[a], w[b], w[c]]; wp[x].nb.add(y).add(z); wp[y].nb.add(x).add(z); wp[z].nb.add(x).add(y); } }
    const used = wp.filter((q) => q.nb.size);
    for (let it = 0; it < 14; it++) {
      for (const q of used) { q.t = v3(); for (const j of q.nb) q.t.add(wp[j].p); q.t.multiplyScalar(1 / q.nb.size); }
      for (const q of used) q.p.lerp(q.t, 0.55);
    }
    const e1 = v3(), e2 = v3();
    for (let i = 0; i < tris.length; i += 3) { const [A, B, C] = [wp[w[tris[i]]], wp[w[tris[i + 1]]], wp[w[tris[i + 2]]]]; e1.subVectors(B.p, A.p); e2.subVectors(C.p, A.p); e1.cross(e2); A.nr.add(e1); B.nr.add(e1); C.nr.add(e1); }
    for (const q of used) q.p.addScaledVector(q.nr.normalize(), 0.02 + 0.016 * q.h);
    const map = new Map(), pos = [], nor = [], si = [], sw = [], as = [], ind = [], gi = geo.attributes.skinIndex, gw = geo.attributes.skinWeight;
    for (const i of tris) { let j = map.get(i); if (j == null) { j = pos.length / 3; map.set(i, j); const q = wp[w[i]]; pos.push(q.p.x, q.p.y, q.p.z); nor.push(q.nr.x, q.nr.y, q.nr.z); as.push(q.s); for (let k = 0; k < 4; k++) { si.push(gi.getComponent(i, k)); sw.push(gw.getComponent(i, k)); } } ind.push(j); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    g.setAttribute('aShort', new THREE.Float32BufferAttribute(as, 1)); g.setIndex(ind);
    const mat = new THREE.MeshStandardMaterial({ color: SHORT, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aShort;\nvarying float vShort;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShort = aShort;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShort;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nif (vShort < 0.0) discard;\ndiffuseColor.rgb *= 1.0 - 0.3 * (1.0 - smoothstep(0.02, 0.023, vShort));\nif (!gl_FrontFacing) diffuseColor.rgb *= 0.55;');
    };
    const sm = new THREE.SkinnedMesh(g, mat); sm.frustumCulled = false; sm.castShadow = true;
    m.parent.add(sm); sm.bind(m.skeleton, m.bindMatrix);
    this.sort = sm;
  }

  highlight(prim = [], sec = []) {
    if (!this.mus) return;
    const n = this.mus.length, w = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const k = this.mus[i]; if (prim.includes(k)) w[i * 2] = 1; else if (sec.includes(k)) w[i * 2 + 1] = 1; }
    for (let it = 0; it < 3; it++) {
      const o = w.slice();
      for (let i = 0; i < n; i++) { const q = this.nb[i]; if (!q.length) continue; let a = 0, b = 0; for (const j of q) { a += o[j * 2]; b += o[j * 2 + 1]; } w[i * 2] = 0.4 * o[i * 2] + (0.6 * a) / q.length; w[i * 2 + 1] = 0.4 * o[i * 2 + 1] + (0.6 * b) / q.length; }
    }
    const col = this.mesh.geometry.attributes.color, B = this.base;
    for (let i = 0; i < n; i++) {
      // Şortun altında vurgu zayıf kalır ki şort görünsün. Renk dokuyla çarpıldığı için vurgu 1'in üstüne taşabilir.
      const dim = 1, a = Math.min(1, w[i * 2] * 1.15) * 0.8 * dim, b = Math.min(1, w[i * 2 + 1] * 1.15) * 0.62 * dim * (1 - a), r = 1 - a - b;
      col.setXYZ(i, B[i * 3] * r + PRIM.r * 1.5 * a + SEC.r * 1.5 * b, B[i * 3 + 1] * r + PRIM.g * 1.5 * a + SEC.g * 1.5 * b, B[i * 3 + 2] * r + PRIM.b * 1.5 * a + SEC.b * 1.5 * b);
    }
    col.needsUpdate = true;
  }

  // J: manken figürün hesapladığı eklemler (dünya uzayı). Dönen değer: yere oturtmak için gereken düşey kaydırma.
  pose(J) {
    if (!this.ready) return 0;
    const s = this.s, S = v3(s, s, s), D = {};
    const about = (pos, q, restPt) => M4().compose(pos, q, S).multiply(M4().makeTranslation(-restPt.x, -restPt.y, -restPt.z));
    D.pelvis = about(J.pp, J.qP, this.hip);
    D.mid = about(J.lum, J.qP.clone().slerp(J.qC, 0.5), this.lum);
    D.chest = about(J.lum, J.qC, this.lum);
    const pn = this.pos.neck_01.clone().applyMatrix4(D.chest);
    D.neck = about(pn, J.qC.clone().slerp(J.qH, 0.5), this.pos.neck_01);
    D.head = about(this.pos.head.clone().applyMatrix4(D.neck), J.qH, this.pos.head);
    const fwd = v3(0, 0, 1).applyQuaternion(J.qC);
    let head = J.lum.clone().sub(J.pp); head.y = 0; if (head.length() < 0.06) { head = fwd.clone(); head.y = 0; } head.normalize();
    this.wrist = {};
    for (const [s2, k] of [['L', 'l'], ['R', 'r']]) {
      const a = J[s2], sd = this.side[k], P = this.pos;
      D['ua' + k] = frame(a.sh, a.el.clone().sub(a.sh), a.afront, s, a.sh.distanceTo(a.el) / sd.ual).multiply(this.inv['ua' + k]);
      const fd0 = a.ha.clone().sub(a.el).normalize();
      // Dirsek düzlemine göre varsayılan el yönü: parmak kökleri ekseni (işaret parmağından serçeye).
      const R0 = frame(a.el, fd0, a.afront).multiply(this.inv['faP' + k]);
      const kd = sd.kn.clone().transformDirection(R0);
      const planted = !a.db && !J.dbBoth && a.ha.y < 0.1 && fd0.y < -0.55;
      let yH = fd0, zH = kd, wr, curl = CURL.relax, thumb = 0.15;
      const palmLen = sd.palmLen * s;
      if (planted) {
        yH = head.clone(); zH = v3().crossVectors(UP.clone().multiplyScalar(-sd.nx), yH).normalize();
        wr = v3(a.ha.x, a.ha.y + 0.012, a.ha.z).addScaledVector(yH, -palmLen * 0.55); curl = CURL.flat; thumb = 0;
      } else {
        if (a.db || J.dbBoth) {
          const ax = (a.db || J.dbBoth).clone().normalize();
          if (!J.dbBoth) { zH = perp(ax, fd0); if (zH.dot(kd) < 0) zH.negate(); }
          curl = CURL.grip; thumb = 0.55;
        }
        const nP = v3().crossVectors(yH, zH).multiplyScalar(sd.nx).normalize(); // avuç içi yönü
        wr = a.ha.clone().addScaledVector(yH, -palmLen).addScaledVector(nP, a.db ? -0.024 : 0);
      }
      const fdir = wr.clone().sub(a.el);
      D['fa' + k] = frame(a.el, fdir, zH, s, fdir.length() / sd.fal).multiply(this.inv['fa' + k]);
      const DH = (D['ha' + k] = frame(wr, yH, zH, s, s).multiply(this.inv['ha' + k]));
      this.wrist[s2] = { skew: a.db && !J.dbBoth ? Math.abs(90 - Math.acos(Math.min(1, Math.abs(a.db.clone().normalize().dot(fd0)))) * 57.2958) : 0, bend: Math.acos(Math.min(1, Math.max(-1, fdir.clone().normalize().dot(yH)))), planted };
      for (const f of FINGERS) {
        let m = M4();
        for (let i = 1; i <= 3; i++) { const nm = `${f}_0${i}_${k}`; m = m.clone().multiply(rotAbout(P[nm], sd.ax, curl[i - 1] * (f === 'index' && curl === CURL.grip ? 0.92 : 1))); D[nm] = DH.clone().multiply(m); }
      }
      let m = M4();
      for (let i = 1; i <= 3; i++) { const nm = `thumb_0${i}_${k}`; m = m.clone().multiply(rotAbout(P[nm], sd.thAx, thumb * (i === 1 ? 0.6 : 1))); D[nm] = DH.clone().multiply(m); }
      D['th' + k] = frame(a.hip, a.kn.clone().sub(a.hip), a.lfront, s, a.hip.distanceTo(a.kn) / sd.thl).multiply(this.inv['th' + k]);
      D['ca' + k] = frame(a.kn, a.an.clone().sub(a.kn), a.lfront, s, a.kn.distanceTo(a.an) / sd.cal).multiply(this.inv['ca' + k]);
      D['ft' + k] = frame(a.an, a.toe, a.up, s, s).multiply(this.inv['ft' + k]);
      // Parmak ucunda durunca (şınav, plank, baldır kaldırma) ayak parmakları yere yatar.
      const pitch = Math.asin(Math.max(-1, Math.min(1, -a.toe.clone().normalize().y))), ballW = sd.ball.clone().applyMatrix4(D['ft' + k]);
      if (pitch > 0.06 && ballW.y < 0.13) {
        const ang = Math.min(1.35, pitch), cand = [1, -1].map((sg) => D['ft' + k].clone().multiply(rotAbout(sd.ball, v3(1, 0, 0), sg * ang)));
        const ty = cand.map((m) => sd.tip.clone().applyMatrix4(m).y);
        D['ball_' + k] = ty[0] > ty[1] ? cand[0] : cand[1];
      }
    }
    const list = this.order.map((name) => {
      const k = name.endsWith('_r') ? 'r' : 'l', key = name.replace(/_[lr]$/, '');
      return D[name] || (key === 'upperarm' ? D['ua' + k] : key === 'lowerarm' ? D['fa' + k] : key === 'thigh' ? D['th' + k] : key === 'calf' ? D['ca' + k]
        : key === 'foot' || key === 'ball' ? D['ft' + k] : key === 'spine_02' ? D.mid : key === 'spine_03' || key === 'clavicle' ? D.chest
        : key === 'neck_01' ? D.neck : key === 'head' ? D.head : key === 'pelvis' || key === 'spine_01' || key === 'Root' ? D.pelvis : D['ha' + k]);
    });
    // En alçak nokta: gövde her karede yere tam değsin.
    const geo = this.mesh.geometry, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, G = this.G;
    let minY = Infinity;
    for (const i of this.sample) {
      const x = G[i * 3], y = G[i * 3 + 1], z = G[i * 3 + 2]; let yy = 0, ws = 0;
      for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (!w) continue; const e = list[si.getComponent(i, c)].elements; yy += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); ws += w; }
      if (ws > 0 && yy / ws < minY) minY = yy / ws;
    }
    this.minY = minY;
    const lift = (this.lift = Math.max(-0.16, Math.min(0.16, -minY)));
    const up = M4().makeTranslation(0, lift, 0);
    this.order.forEach((name, i) => this.bones[name].matrixWorld.multiplyMatrices(up, list[i]).multiply(this.rest[name]));
    return lift;
  }
}
