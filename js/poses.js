// Hareket pozları. Koordinatlar metre; Y yukarı, figür +Z'ye bakar, sol taraf +X.
// Her poz fonksiyonu t (0 = başlangıç, 1 = hareketin tepe noktası) ve p (döngü içi 0..1) alır.
// "arm"/"leg" tek verilirse sol taraf sayılır, sağ taraf aynalanır.
// Kol uzayları: 'chest' (göğüs kafesine göre), 'sw' (omuza göre, dünya eksenleri), 'world'.
// Bacak uzayları: 'world', 'pelvis'.
const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const L = (a, b, t) => a + (b - a) * t;
const L3 = (a, b, t) => [L(a[0], b[0], t), L(a[1], b[1], t), L(a[2], b[2], t)];
const deg = (d) => (d * PI) / 180;

const STAND = { pelvis: [0, 0.94, 0], pelvisRot: [0.02, 0, 0], spine: [0, 0, 0], head: [0, 0, 0] };
const legStand = (x = 0.1) => ({ space: 'world', foot: [x, 0.08, 0], pole: [0.05, 0, 1], toe: [0.12, 0, 1] });
const armHang = (x = 0.06, db = [0, 0, 1]) => ({ space: 'sw', hand: [x, -0.612, 0.02], pole: [0.2, 0, -1], db });

const hinge = (rx, back, y) => ({
  pelvis: [0, y, -back], pelvisRot: [rx, 0, 0], spine: [0, 0, 0], head: [-rx * 0.45, 0, 0],
  leg: { space: 'world', foot: [0.11, 0.08, 0], pole: [0.05, 0, 1], toe: [0.1, 0, 1] },
});

const Z0 = 0.15; // sırtüstü yatışta kalçanın mat üzerindeki yeri
const supine = () => ({ pelvis: [0, 0.115, Z0], pelvisRot: [-PI / 2, 0, 0], spine: [0, 0, 0], head: [0, 0, 0] });
const legBent = () => ({ space: 'world', foot: [0.12, 0.08, Z0 + 0.45], pole: [0, 1, 0.2], toe: [0.05, 0, 1] });

const squatBase = (e) => ({
  pelvis: [0, L(0.94, 0.5, e), L(0, -0.26, e)], pelvisRot: [L(0.02, 0.55, e), 0, 0],
  spine: [L(0, -0.1, e), 0, 0], head: [L(0, -0.3, e), 0, 0],
  leg: { space: 'world', foot: [0.17, 0.08, 0], pole: [0.35, 0, 1], toe: [0.3, 0, 1] },
});

// Yüzüstü düz gövde hattı: ayak bileğinden omuza 1.35 m, th yatayla açı.
const AZ = -0.7, AY = 0.15;
const plankLine = (th) => ({
  pelvis: [0, AY + 0.87 * sin(th), AZ + 0.87 * cos(th)], pelvisRot: [PI / 2 - th, 0, 0],
  spine: [0, 0, 0], head: [-0.3, 0, 0],
  leg: { space: 'world', foot: [0.095, AY, AZ], pole: [0, -1, 0], toe: [0, -1, 0.3] },
});

export const POSES = {
  // ---- Kol ----
  curl: (t) => {
    const a = deg(L(10, 140, t));
    return { ...STAND, leg: legStand(),
      arm: { space: 'chest', dirU: [0.06, -1, 0.02], dirF: [0.04, -cos(a), sin(a)], pole: [0, 0, -1], db: [1, 0, 0] } };
  },
  hammer: (t) => {
    const a = deg(L(10, 135, t));
    return { ...STAND, leg: legStand(),
      arm: { space: 'chest', dirU: [0.06, -1, 0.02], dirF: [0.02, -cos(a), sin(a)], pole: [0, 0, -1], db: [0, sin(a), cos(a)] } };
  },
  triceps_ext: (t) => {
    const c = deg(L(118, 6, t));
    return { ...STAND, leg: legStand(0.12),
      arm: { space: 'chest', dirU: [0.03, 1, 0.08], dirF: [0, cos(c), -sin(c)], pole: [0, 0.2, 1], db: [0, sin(c), cos(c)] } };
  },

  // ---- Omuz ----
  shoulder_press: (t) => ({ ...STAND, leg: legStand(0.12),
    arm: { space: 'chest', hand: L3([0.42, 0.56, 0.12], [0.19, 0.975, 0.02], t), pole: [1, -0.6, 0.1], db: [1, 0, 0] } }),
  lateral_raise: (t) => {
    const b = deg(L(8, 86, t));
    return { ...STAND, leg: legStand(),
      arm: { space: 'chest', dirU: [sin(b), -cos(b), 0.1], dirF: [sin(b), -cos(b), 0.32], pole: [0, 0, -1], db: [0, 0, 1] } };
  },
  front_raise: (t) => {
    const b = deg(L(6, 90, t));
    return { ...STAND, leg: legStand(),
      arm: { space: 'chest', dirU: [0.03, -cos(b), sin(b)], dirF: [-0.03, -cos(b + 0.12), sin(b + 0.12)], pole: [0, -sin(b), -cos(b)], db: [1, 0, 0] } };
  },
  reverse_fly: (t) => {
    const b = deg(L(4, 84, t));
    return { ...hinge(0.95, 0.14, 0.89),
      arm: { space: 'sw', dirU: [sin(b), -cos(b), 0.02], dirF: [sin(b), -cos(b), 0.28], pole: [0, 0.3, -1], db: [0, 0, 1] } };
  },

  // ---- Sırt ----
  row: (t) => ({ ...hinge(0.85, 0.12, 0.9),
    arm: { space: 'sw', hand: L3([0.02, -0.61, 0.04], [0.06, -0.3, -0.2], t), pole: [0.2, 0.3, -1], db: [0, 0.3, 1] } }),
  pullover: (t) => {
    const g = deg(L(0, 78, t));
    return { ...supine(), leg: legBent(),
      arm: { space: 'sw', dirU: [0, cos(g), -sin(g)], dirF: [-0.06, cos(g - 0.3), -sin(g - 0.3)], pole: [0, -0.5, -1], db: [1, 0, 0] } };
  },

  // ---- Göğüs ----
  sinav: (t) => ({ ...plankLine(deg(L(21.3, 1.2, t))),
    arm: { space: 'world', hand: [0.27, 0.05, AZ + 1.27], pole: [0.55, 0.5, -1] } }),
  floor_press: (t) => ({ ...supine(), leg: legBent(),
    arm: { space: 'sw', hand: L3([0.27, 0.29, 0.13], [0.03, 0.615, 0.03], t), pole: [1, -0.5, 0.4], db: [1, 0, 0] } }),
  floor_fly: (t) => {
    const b = deg(L(3, 84, t));
    return { ...supine(), leg: legBent(),
      arm: { space: 'sw', dirU: [cos(b), sin(b), 0.1], dirF: [cos(b + 0.3), sin(b + 0.3), -0.02], pole: [1, -1, 0], db: [0, 0, 1] } };
  },

  // ---- Bacak ----
  squat: (t) => ({ ...squatBase(t), arm: { space: 'sw', hand: [0.13, -0.6, 0.02], pole: [0.2, 0, -1], db: [0, 0, 1] } }),
  sumo_squat: (t) => ({
    pelvis: [0, L(0.9, 0.52, t), L(0, -0.12, t)], pelvisRot: [L(0.02, 0.32, t), 0, 0], spine: [L(0, -0.06, t), 0, 0], head: [L(0, -0.2, t), 0, 0],
    leg: { space: 'world', foot: [0.32, 0.08, 0], pole: [1, 0, 0.6], toe: [0.7, 0, 0.7] },
    arm: { space: 'sw', hand: [-0.16, -0.58, 0.06], pole: [0.3, 0, -1] },
    dbBoth: { axis: [0, 1, 0], space: 'world', off: [0, -0.09, 0] },
  }),
  reverse_lunge: (t) => ({
    pelvis: [0, L(0.94, 0.56, t), L(0, -0.3, t)], pelvisRot: [L(0.02, 0.12, t), 0, 0], spine: [0, 0, 0], head: [0, 0, 0],
    legR: { space: 'world', foot: [-0.1, 0.08, 0], pole: [0, 0, 1], toe: [-0.08, 0, 1] },
    legL: { space: 'world', foot: [0.1, L(0.08, 0.14, t) + 0.05 * sin(PI * t), L(0, -0.72, t)],
      pole: L3([0, 0, 1], [0, -1, 0.3], t), toe: L3([0.08, 0, 1], [0, -0.75, 0.66], t) },
    arm: armHang(0.07),
  }),
  calf_raise: (t) => {
    const f = deg(30) * t;
    return { pelvis: [0, 0.94 + 0.052 * t, 0.046 * t], pelvisRot: [0.02, 0, 0], spine: [0, 0, 0], head: [0, 0, 0],
      leg: { space: 'world', foot: [0.1, L(0.08, 0.132, t), 0.046 * t], pole: [0.05, 0, 1], toe: [0.1, -sin(f), cos(f)] },
      arm: armHang(0.07) };
  },
  rdl: (t) => ({ ...hinge(L(0.02, 1.15, t), L(0, 0.2, t), L(0.94, 0.88, t)),
    arm: { space: 'sw', hand: L3([-0.02, -0.6, 0.11], [-0.02, -0.61, 0.02], t), pole: [0.3, 0, -1], db: [1, 0, 0] } }),
  glute_bridge: (t) => {
    const al = deg(L(0, 30, t));
    return { pelvis: [0, 0.115 + 0.48 * sin(al), Z0 - 0.48 + 0.48 * cos(al)], pelvisRot: [-(PI / 2 + al), 0, 0],
      spine: [0, 0, 0], head: [al, 0, 0],
      leg: { space: 'world', foot: [0.12, 0.08, Z0 + 0.42], pole: [0, 1, 0.3], toe: [0.05, 0, 1] },
      arm: { space: 'chest', hand: [0.13, -0.1, 0.15], pole: [1, 0, -0.6] },
      dbBoth: { axis: [1, 0, 0], space: 'chest', off: [0, 0, 0] } };
  },
  superman: (t) => {
    const e = L(0.03, 0.3, t);
    return { pelvis: [0, 0.115, -0.1], pelvisRot: [PI / 2, 0, 0], spine: [-0.38 * t, 0, 0], head: [-0.25 * t, 0, 0],
      leg: { space: 'pelvis', foot: [0.11, -0.86 * cos(e), -0.86 * sin(e)], pole: [0, 0, 1], toe: [0, -1, 0.15] },
      arm: { space: 'chest', dirU: [0.3, 1, -0.04 - 0.1 * t], dirF: [-0.12, 1, -0.04 - 0.14 * t], pole: [1, 0, 0.3] } };
  },

  // ---- Karın ----
  crunch: (t) => ({ ...supine(), spine: [0.5 * t, 0, 0], head: [0.25 * t, 0, 0], leg: legBent(),
    arm: { space: 'chest', hand: [0.16, 0.55, 0.03], pole: [1, 0.1, -0.15] } }),
  leg_raise: (t) => {
    const h = L(0.1, 1.45, t);
    return { ...supine(),
      leg: { space: 'pelvis', foot: [0.1, -0.86 * cos(h), 0.86 * sin(h)], pole: [0, sin(h), cos(h)], toe: [0, sin(h), cos(h)] },
      arm: { space: 'chest', hand: [0.27, -0.24, -0.07], pole: [1, 0, -0.3] } };
  },
  russian_twist: (t) => {
    const tw = 0.75 * t;
    return { pelvis: [0, 0.12, -0.2], pelvisRot: [-0.6, 0, 0], spine: [0.12, tw, 0], head: [0.1, -tw * 0.3, 0],
      leg: { space: 'world', foot: [0.09, 0.08, 0.36], pole: [0, 1, 0], toe: [0, 0.3, 1] },
      armL: { space: 'chest', hand: [0.07 + 0.1 * t, 0.06, 0.3], pole: [1, -1, -0.2] },
      armR: { space: 'chest', hand: [-0.07 + 0.1 * t, 0.06, 0.3], pole: [-1, -1, -0.2] },
      dbBoth: { axis: [1, 0, 0], space: 'chest', off: [0, 0, 0] } };
  },
  plank: (t) => ({ ...plankLine(deg(8.95 + 0.4 * t)),
    arm: { space: 'sw', dirU: [0, -1, 0], dirF: [-0.1, -0.03, 1], pole: [0, 0, -1] } }),

  // ---- Tüm vücut ----
  thruster: (t) => {
    const s1 = Math.min(1, t * 2), s2 = Math.max(0, t * 2 - 1);
    return { ...squatBase(1 - s1),
      arm: { space: 'chest', hand: L3([0.21, 0.4, 0.15], [0.2, 0.975, 0.02], s2), pole: [0.35, -1, 0.35], db: [0, 0, 1] } };
  },

  // ---- Isınma ----
  arm_circles: (t, p) => {
    const a = 2 * PI * p, d = [1, 0.28 * sin(a), 0.28 * cos(a)];
    return { ...STAND, leg: legStand(0.12), arm: { space: 'chest', dirU: d, dirF: d, pole: [0, -0.3, -1] } };
  },
  torso_twist: (t, p) => {
    const s = sin(2 * PI * p);
    return { pelvis: [0, 0.94, 0], pelvisRot: [0.02, 0.18 * s, 0], spine: [0, 0.6 * s, 0], head: [0, -0.25 * s, 0],
      leg: legStand(0.14), arm: { space: 'chest', hand: [0.13, 0.3, 0.24], pole: [1, -0.4, 0] } };
  },
  bw_squat: (t) => {
    const a = 1.35 * t + 0.1;
    return { ...squatBase(t),
      arm: { space: 'chest', dirU: [0.04, -cos(a), sin(a)], dirF: [-0.02, -cos(a + 0.1), sin(a + 0.1)], pole: [0, -sin(a), -cos(a)] } };
  },

  // ---- Esneme ----
  forward_fold: (t) => ({
    pelvis: [0, 0.93, -0.15], pelvisRot: [1.25 + 0.06 * t, 0, 0], spine: [0.45 + 0.05 * t, 0, 0], head: [0.3, 0, 0],
    leg: { space: 'world', foot: [0.1, 0.08, 0], pole: [0, 0, 1], toe: [0.08, 0, 1] },
    arm: { space: 'sw', hand: [-0.02, -0.6, 0.03], pole: [0.3, 0, -1] } }),
  child_pose: (t) => ({
    pelvis: [0, 0.24, -0.3], pelvisRot: [1.25, 0, 0], spine: [0.45 + 0.04 * t, 0, 0], head: [0.25, 0, 0],
    leg: { space: 'world', foot: [0.08, 0.05, -0.33], pole: [0.35, -0.2, 1], toe: [0, 0.05, -1], footUp: [0, -1, 0] },
    arm: { space: 'world', hand: [0.18, 0.045, 0.76], pole: [0.4, 1, 0] } }),
  cobra: (t) => ({
    pelvis: [0, 0.115, -0.1], pelvisRot: [PI / 2 - 0.15 * t, 0, 0], spine: [-0.75 * t, 0, 0], head: [-0.3 * t, 0, 0],
    leg: { space: 'world', foot: [0.1, 0.05, -0.96], pole: [0, -1, 0], toe: [0, -0.1, -1], footUp: [0, -1, 0] },
    arm: { space: 'world', hand: [0.22, 0.04, 0.26], pole: [0.25, 0.4, -1] } }),
};

const mx = (v) => (v ? [-v[0], v[1], v[2]] : v);
const mrot = (r) => [r[0], -r[1], -r[2]];
function mirrorSpec(s) {
  const o = { ...s };
  for (const k of ['hand', 'dirU', 'dirF', 'pole', 'db', 'foot', 'toe', 'footUp']) if (o[k]) o[k] = mx(o[k]);
  return o;
}

// Tek taraflı tanımları iki tarafa açar.
export function norm(P) {
  return { ...P,
    armL: P.armL || P.arm, armR: P.armR || mirrorSpec(P.arm),
    legL: P.legL || P.leg, legR: P.legR || mirrorSpec(P.leg) };
}

// Normalleştirilmiş pozu sağ-sol aynalar (dönüşümlü hareketlerin öbür tarafı).
export function mirror(P) {
  return { ...P,
    pelvis: mx(P.pelvis), pelvisRot: mrot(P.pelvisRot), spine: mrot(P.spine), head: mrot(P.head),
    armL: mirrorSpec(P.armR), armR: mirrorSpec(P.armL), legL: mirrorSpec(P.legR), legR: mirrorSpec(P.legL),
    dbBoth: P.dbBoth ? { ...P.dbBoth, axis: mx(P.dbBoth.axis), off: mx(P.dbBoth.off) } : undefined };
}
