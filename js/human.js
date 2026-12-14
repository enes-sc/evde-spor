// Blender'da üretilen tek parça insan modeli (models/insan.glb).
// Kemikler, manken figürün her karede hesapladığı eklem konumlarına oturtulur; pozlar yeniden yazılmaz.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const T = 0.44, SH = 0.43, F = 0.33, PALM = 0.075, ANKLE = 0.08;
const BODY = new THREE.Color(0xb9a79b), PRIM = new THREE.Color(0xff5a36), SEC = new THREE.Color(0xffb347);
const v3 = () => new THREE.Vector3();

// Kökü o, y ekseni yd, z ekseni front'a en yakın dik yön olan çerçeve; sx enine, sy boyuna ölçek.
function frame(o, yd, front, sx = 1, sy = 1) {
  const y = yd.clone().normalize();
  let z = front.clone().addScaledVector(y, -front.dot(y));
  if (z.lengthSq() < 1e-8) z = Math.abs(y.y) < 0.9 ? new THREE.Vector3(0, 1, 0).addScaledVector(y, -y.y) : new THREE.Vector3(1, 0, 0).addScaledVector(y, -y.x);
  z.normalize();
  const x = v3().crossVectors(y, z);
  return new THREE.Matrix4().makeBasis(x.multiplyScalar(sx), y.multiplyScalar(sy), z.multiplyScalar(sx)).setPosition(o);
}
// b'nin a-c doğrusuna göre dışa baktığı yön (dirsek ya da diz yönü).
function bend(a, b, c, fallback) {
  const d = c.clone().sub(a).normalize(), p = b.clone().sub(a);
  p.addScaledVector(d, -p.dot(d));
  return p.length() > 0.012 ? p.normalize() : fallback.clone();
}

export class Human {
  constructor() { this.root = new THREE.Group(); this.root.visible = false; this.ready = false; }

  async load(url) {
    const g = await new GLTFLoader().loadAsync(url);
    let mesh = null; g.scene.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
    this.mesh = mesh; this.root.add(g.scene); g.scene.updateMatrixWorld(true);
    mesh.frustumCulled = false; mesh.castShadow = true;
    mesh.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.02 });
    const sk = mesh.skeleton; this.bones = {}; this.rest = {}; this.pos = {};
    sk.bones.forEach((b, i) => {
      b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false;
      this.bones[b.name] = b; this.rest[b.name] = sk.boneInverses[i].clone().invert();
      this.pos[b.name] = v3().setFromMatrixPosition(this.rest[b.name]);
    });
    const P = this.pos, Z = new THREE.Vector3(0, 0, 1);
    this.s = (T + SH) / (P.thigh_l.distanceTo(P.calf_l) + P.calf_l.distanceTo(P.foot_l));
    this.hip = P.thigh_l.clone().add(P.thigh_r).multiplyScalar(0.5);
    this.lum = this.hip.clone().add(new THREE.Vector3(0, 0.12 / this.s, 0));
    // Geometri uzayındaki köşeler (bindMatrix uygulanmış) ve zemin.
    const pa = mesh.geometry.attributes.position, n = pa.count, G = (this.G = new Float32Array(n * 3)), t = v3();
    let floor = Infinity;
    for (let i = 0; i < n; i++) { t.fromBufferAttribute(pa, i).applyMatrix4(mesh.bindMatrix); G.set([t.x, t.y, t.z], i * 3); floor = Math.min(floor, t.y); }
    this.inv = {};
    const inv = (k, m) => (this.inv[k] = m.invert());
    for (const s of ['l', 'r']) {
      const [a, b, c] = [P['upperarm_' + s], P['lowerarm_' + s], P['hand_' + s]], fr = bend(a, b, c, Z.clone().negate()).negate();
      inv('ua' + s, frame(a, b.clone().sub(a), fr)); inv('fa' + s, frame(b, c.clone().sub(b), fr)); inv('ha' + s, frame(c, c.clone().sub(b), fr));
      this['ual' + s] = a.distanceTo(b); this['fal' + s] = b.distanceTo(c); this['afr' + s] = fr;
      const [h, k, f] = [P['thigh_' + s], P['calf_' + s], P['foot_' + s]], lf = bend(h, k, f, Z);
      inv('th' + s, frame(h, k.clone().sub(h), lf)); inv('ca' + s, frame(k, f.clone().sub(k), lf));
      inv('ft' + s, frame(new THREE.Vector3(f.x, floor + ANKLE / this.s, f.z), Z, new THREE.Vector3(0, 1, 0)));
      this['thl' + s] = h.distanceTo(k); this['cal' + s] = k.distanceTo(f); this['lfr' + s] = lf;
    }
    this.paint(floor);
    this.ready = true;
  }

  // Her köşeyi bir kas bölgesine atar; vurgu köşe rengiyle yapılır.
  paint() {
    const m = this.mesh, geo = m.geometry, n = geo.attributes.position.count, P = this.pos, G = this.G;
    const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, names = m.skeleton.bones.map((b) => b.name);
    const src = geo.attributes.color, base = (this.base = new Float32Array(n * 3)), mus = (this.mus = new Array(n).fill(null));
    const hipY = this.hip.y, shY = P.upperarm_l.y, H = shY - hipY, p = v3(), a = v3();
    for (let i = 0; i < n; i++) {
      const short = src && src.getX(i) < 0.5;
      const c = short ? new THREE.Color(0x232733) : BODY; base.set([c.r, c.g, c.b], i * 3);
      let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
      const nm = names[bi], s = nm.endsWith('_r') ? 'r' : 'l', key = nm.replace(/_[lr]$/, '');
      p.set(G[i * 3], G[i * 3 + 1], G[i * 3 + 2]);
      const along = (A, B) => { a.copy(B).sub(A); const L = a.length(); a.normalize(); const tt = p.clone().sub(A).dot(a) / L; return [tt, p.clone().sub(A).addScaledVector(a, -p.clone().sub(A).dot(a))]; };
      let k = null;
      if (key === 'upperarm') { const [tt, off] = along(P['upperarm_' + s], P['lowerarm_' + s]); k = tt < 0.3 ? 'omuz' : tt < 0.92 ? (off.dot(this['afr' + s]) > 0 ? 'biceps' : 'triceps') : null; }
      else if (key === 'lowerarm') { const [tt] = along(P['lowerarm_' + s], P['hand_' + s]); k = tt > 0.05 && tt < 0.7 ? 'onkol' : null; }
      else if (key === 'thigh') { const [tt, off] = along(P['thigh_' + s], P['calf_' + s]); const fr = off.dot(this['lfr' + s]) > 0; k = tt < 0.16 && !fr ? 'kalca' : tt > 0.12 && tt < 0.9 ? (fr ? 'on_bacak' : 'arka_bacak') : null; }
      else if (key === 'calf') { const [tt, off] = along(P['calf_' + s], P['foot_' + s]); k = tt > 0.06 && tt < 0.62 && off.dot(this['lfr' + s]) < 0.005 ? 'baldir' : null; }
      else if (['pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle', 'Root'].includes(key)) {
        const h = (p.y - hipY) / H, ax = Math.abs(p.x), front = p.z > this.hip.z, wide = 0.36 * H;
        if (h < 0.12) k = !front ? 'kalca' : null;
        else if (h < 0.6) k = ax > wide * 0.62 ? 'yan_karin' : front ? 'karin' : h < 0.42 ? 'bel' : 'sirt';
        else if (h < 0.98) k = front ? (ax < wide * 1.25 ? 'gogus' : 'omuz') : h > 0.86 && ax < wide * 0.9 ? 'trapez' : ax > wide * 1.35 ? 'omuz' : 'sirt';
        else k = !front || ax > wide * 0.5 ? (ax > wide * 1.2 ? 'omuz' : 'trapez') : null;
      }
      mus[i] = k;
    }
    // Komşuluk: renk geçişini yumuşatmak için.
    const idx = geo.index.array, nb = (this.nb = Array.from({ length: n }, () => []));
    for (let i = 0; i < idx.length; i += 3) { const [x, y, z] = [idx[i], idx[i + 1], idx[i + 2]]; nb[x].push(y, z); nb[y].push(x, z); nb[z].push(x, y); }
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.highlight([], []);
  }

  highlight(prim = [], sec = []) {
    if (!this.mus) { this.hl = [prim, sec]; return; }
    const n = this.mus.length, w = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const k = this.mus[i]; if (prim.includes(k)) w[i * 2] = 1; else if (sec.includes(k)) w[i * 2 + 1] = 1; }
    for (let it = 0; it < 3; it++) {
      const o = w.slice();
      for (let i = 0; i < n; i++) { const q = this.nb[i]; if (!q.length) continue; let a = 0, b = 0; for (const j of q) { a += o[j * 2]; b += o[j * 2 + 1]; } w[i * 2] = 0.4 * o[i * 2] + (0.6 * a) / q.length; w[i * 2 + 1] = 0.4 * o[i * 2 + 1] + (0.6 * b) / q.length; }
    }
    const col = this.mesh.geometry.attributes.color, B = this.base;
    for (let i = 0; i < n; i++) {
      const a = Math.min(1, w[i * 2] * 1.15) * 0.85, b = Math.min(1, w[i * 2 + 1] * 1.15) * 0.7 * (1 - a), r = 1 - a - b;
      col.setXYZ(i, B[i * 3] * r + PRIM.r * a + SEC.r * b, B[i * 3 + 1] * r + PRIM.g * a + SEC.g * b, B[i * 3 + 2] * r + PRIM.b * a + SEC.b * b);
    }
    col.needsUpdate = true;
  }

  // J: manken figürün hesapladığı eklemler (dünya uzayı).
  pose(J) {
    if (!this.ready) return;
    const s = this.s, S = new THREE.Vector3(s, s, s), D = {}, M = () => new THREE.Matrix4();
    const about = (pos, q, restPt) => M().compose(pos, q, S).multiply(M().makeTranslation(-restPt.x, -restPt.y, -restPt.z));
    D.pelvis = about(J.pp, J.qP, this.hip);
    D.mid = about(J.lum, J.qP.clone().slerp(J.qC, 0.5), this.lum);
    D.chest = about(J.lum, J.qC, this.lum);
    const pn = this.pos.neck_01.clone().applyMatrix4(D.chest);
    D.neck = about(pn, J.qC.clone().slerp(J.qH, 0.5), this.pos.neck_01);
    D.head = about(this.pos.head.clone().applyMatrix4(D.neck), J.qH, this.pos.head);
    for (const [s2, k] of [['L', 'l'], ['R', 'r']]) {
      const a = J[s2], fdir = a.ha.clone().sub(a.el), wr = a.el.clone().addScaledVector(fdir, 1 - PALM / F);
      D['ua' + k] = frame(a.sh, a.el.clone().sub(a.sh), a.afront, s, a.sh.distanceTo(a.el) / this['ual' + k]).multiply(this.inv['ua' + k]);
      D['fa' + k] = frame(a.el, fdir, a.afront, s, a.el.distanceTo(wr) / this['fal' + k]).multiply(this.inv['fa' + k]);
      D['ha' + k] = frame(wr, fdir, a.afront, s, s).multiply(this.inv['ha' + k]);
      D['th' + k] = frame(a.hip, a.kn.clone().sub(a.hip), a.lfront, s, a.hip.distanceTo(a.kn) / this['thl' + k]).multiply(this.inv['th' + k]);
      D['ca' + k] = frame(a.kn, a.an.clone().sub(a.kn), a.lfront, s, a.kn.distanceTo(a.an) / this['cal' + k]).multiply(this.inv['ca' + k]);
      D['ft' + k] = frame(a.an, a.toe, a.up, s, s).multiply(this.inv['ft' + k]);
    }
    for (const [name, b] of Object.entries(this.bones)) {
      const k = name.endsWith('_r') ? 'r' : 'l', key = name.replace(/_[lr]$/, '');
      const d = key === 'upperarm' ? D['ua' + k] : key === 'lowerarm' ? D['fa' + k] : key === 'thigh' ? D['th' + k] : key === 'calf' ? D['ca' + k]
        : key === 'foot' || key === 'ball' ? D['ft' + k] : key === 'spine_02' ? D.mid : key === 'spine_03' || key === 'clavicle' ? D.chest
        : key === 'neck_01' ? D.neck : key === 'head' ? D.head : key === 'pelvis' || key === 'spine_01' || key === 'Root' ? D.pelvis : D['ha' + k];
      b.matrixWorld.multiplyMatrices(d, this.rest[name]);
    }
  }
}
