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
  pelvis: [0, y, -back], pelvisRot: [rx, 0, 0], spine: [0, 0, 0], head: [-rx * 0.18, 0, 0],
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

// Dört ayak (eller ve dizler yerde) temel duruş.
const QUAD = () => ({ pelvis: [0, 0.5, -0.3], pelvisRot: [PI / 2 - 0.12, 0, 0], spine: [0, 0, 0], head: [-0.25, 0, 0] });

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
    arm: { space: 'chest', hand: [L(0.46, 0.2, t * t * t), L(0.57, 0.975, t), L(0.08, 0.02, t)], pole: [1, -0.6, 0.1], db: [1, 0, 0] } }),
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
    arm: { space: 'sw', hand: L3([0.2, 0.23, 0.2], [0.03, 0.615, 0.03], t), pole: [1, -0.6, 1], db: [1, 0, 0] } }),
  floor_fly: (t) => {
    const b = deg(L(3, 84, t));
    return { ...supine(), leg: legBent(),
      arm: { space: 'sw', dirU: [cos(b), sin(b), 0.1], dirF: [cos(b + 0.3), sin(b + 0.3), -0.02], pole: [1, -1, 0], db: [0, 0, 1] } };
  },

  // ---- Bacak ----
  squat: (t) => ({ ...squatBase(t), arm: { space: 'sw', hand: [0.13, -0.6, 0.02], pole: [0.2, 0, -1], db: [0, 0, 1] } }),
  sumo_squat: (t) => ({
    pelvis: [0, L(0.9, 0.52, t), L(0, -0.12, t)], pelvisRot: [L(0.02, 0.32, t), 0, 0], spine: [L(0, -0.06, t), 0, 0], head: [L(0, -0.2, t), 0, 0],
    leg: { space: 'world', foot: [0.32, 0.08, 0], pole: [0.7, 0, 0.7], toe: [0.7, 0, 0.7] },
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

  // ---- Bel arkası ----
  good_morning: (t) => ({ ...hinge(L(0.02, 1.05, t), L(0, 0.18, t), L(0.94, 0.89, t)),
    armL: { space: 'chest', hand: [0.075, 0.3, 0.15], pole: [1, -0.7, -0.2] },
    armR: { space: 'chest', hand: [-0.075, 0.3, 0.15], pole: [-1, -0.7, -0.2] },
    dbBoth: { axis: [1, 0, 0], space: 'chest', off: [0, 0, 0] } }),
  swimmer: (t) => {
    const e = L(0.03, 0.3, t);
    return { pelvis: [0, 0.115, -0.1], pelvisRot: [PI / 2, 0, 0], spine: [-0.14 - 0.1 * t, 0, 0], head: [-0.12, 0, 0],
      legL: { space: 'pelvis', foot: [0.11, -0.86 * cos(0.03), -0.86 * sin(0.03)], pole: [0, 0, 1], toe: [0, -1, 0.15] },
      legR: { space: 'pelvis', foot: [-0.11, -0.86 * cos(e), -0.86 * sin(e)], pole: [0, 0, 1], toe: [0, -1, 0.15] },
      armL: { space: 'chest', dirU: [0.3, 1, -0.05 - 0.3 * t], dirF: [-0.12, 1, -0.05 - 0.34 * t], pole: [1, 0, 0.3] },
      armR: { space: 'chest', dirU: [-0.3, 1, -0.03], dirF: [0.12, 1, -0.03], pole: [-1, 0, 0.3] } };
  },
  prone_leg_raise: (t) => {
    const e = L(0.03, 0.32, t);
    return { pelvis: [0, 0.115, -0.1], pelvisRot: [PI / 2, 0, 0], spine: [-0.05, 0, 0], head: [-0.05, 0, 0],
      leg: { space: 'pelvis', foot: [0.11, -0.86 * cos(e), -0.86 * sin(e)], pole: [0, 0, 1], toe: [0, -1, 0.15] },
      arm: { space: 'chest', dirU: [1, 0.55, -0.03], dirF: [-1, 0.5, -0.03], pole: [0.3, -1, 0] } };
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
      arm: { space: 'chest', hand: L3([0.21, 0.42, 0.12], [0.2, 0.975, 0.02], s2), pole: [0.03, -1, 0.4], db: [0, 0, 1] } };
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
    pelvis: [0, 0.115, -0.1], pelvisRot: [PI / 2 - 0.12 * t, 0, 0], spine: [-0.5 * t, 0, 0], head: [-0.18 * t, 0, 0],
    leg: { space: 'world', foot: [0.1, 0.05, -0.96], pole: [0, -1, 0], toe: [0, -0.1, -1], footUp: [0, -1, 0] },
    arm: { space: 'world', hand: [0.22, 0.04, 0.26], pole: [0.25, 0.4, -1] } }),
  // ---- Ek hareketler ----
  wide_pushup: (t) => ({ ...plankLine(deg(L(19, 1.2, t))),
    arm: { space: 'world', hand: [0.42, 0.05, AZ + 1.28], pole: [1, 0.3, -0.8] } }),
  diamond_pushup: (t) => ({ ...plankLine(deg(L(21.3, 1.5, t))),
    arm: { space: 'world', hand: [0.05, 0.05, AZ + 1.27], pole: [0.6, 0.3, -1] } }),
  pike_pushup: (t) => ({
    pelvis: L3([0, 0.9, -0.14], [0, 0.84, -0.06], t), pelvisRot: [L(2.2, 2.5, t), 0, 0], spine: [0, 0, 0], head: [0.2, 0, 0],
    leg: { space: 'world', foot: [0.095, 0.12, -0.45], pole: [0, -0.4, 1], toe: [0, -0.8, 0.6] },
    arm: { space: 'world', hand: [0.24, 0.05, 0.42], pole: [1, 0.2, -0.3] } }),
  squeeze_press: (t) => ({ ...supine(), leg: legBent(),
    arm: { space: 'sw', hand: L3([-0.13, 0.2, 0.08], [-0.13, 0.61, 0.02], t), pole: [1, -0.6, 0.4], db: [0, 0, 1] } }),
  one_arm_floor_press: (t) => ({ ...supine(), leg: legBent(),
    armL: { space: 'sw', hand: L3([0.2, 0.23, 0.2], [0.03, 0.615, 0.03], t), pole: [1, -0.6, 1], db: [1, 0, 0] },
    armR: { space: 'sw', hand: [-0.1, -0.06, 0.6], pole: [-1, 0, 0] } }),
  one_arm_row: (t) => ({ ...hinge(0.95, 0.13, 0.9),
    armL: { space: 'sw', hand: L3([0.02, -0.61, 0.04], [0.06, -0.3, -0.2], t), pole: [0.2, 0.3, -1], db: [0, 0.3, 1] },
    armR: { space: 'world', hand: [-0.13, 0.58, 0.12], pole: [-1, 0.3, -0.5] } }),
  renegade_row: (t) => {
    const b = plankLine(deg(21.3));
    return { ...b, leg: { ...b.leg, foot: [0.2, AY, AZ] },
      armR: { space: 'world', hand: [-0.27, 0.07, AZ + 1.27], pole: [-0.55, 0.5, -1], db: [0, 0, 1] },
      armL: { space: 'world', hand: L3([0.27, 0.07, AZ + 1.27], [0.27, 0.52, AZ + 1.1], t), pole: [0.2, 1, -0.6], db: [0, 0, 1] } };
  },
  prone_y: (t) => ({ pelvis: [0, 0.115, -0.1], pelvisRot: [PI / 2, 0, 0], spine: [-0.22 * t, 0, 0], head: [-0.15 * t, 0, 0],
    leg: { space: 'pelvis', foot: [0.11, -0.86, -0.03], pole: [0, 0, 1], toe: [0, -1, 0.15] },
    arm: { space: 'chest', dirU: [0.5, 1, -0.04 - 0.25 * t], dirF: [0.45, 1, -0.04 - 0.3 * t], pole: [1, -0.5, 0.3] } }),
  arnold_press: (t) => {
    // Önce dirsekler yana açılır (ön kol dik kalır), sonra düz yukarı itilir.
    const u = Math.min(1, t * 2), w = Math.max(0, t * 2 - 1);
    return { ...STAND, leg: legStand(0.12),
      arm: { space: 'chest', hand: u < 1 ? L3([0.14, 0.42, 0.14], [0.46, 0.57, 0.08], u) : [L(0.46, 0.2, w * w * w), L(0.57, 0.975, w), L(0.08, 0.02, w)],
        pole: L3([0, -1, 0.5], [1, -0.6, 0.1], u), db: [1, 0, 0] } };
  },
  one_arm_press: (t) => ({ ...STAND, leg: legStand(0.13),
    armL: { space: 'chest', hand: [L(0.46, 0.2, t * t * t), L(0.57, 0.975, t), L(0.08, 0.02, t)], pole: [1, -0.6, 0.1], db: [1, 0, 0] },
    armR: { space: 'chest', hand: [-0.19, -0.1, 0.05], pole: [-1, 0, -0.6] } }),
  alt_curl: (t) => {
    const a = deg(L(10, 140, t));
    return { ...STAND, leg: legStand(),
      armL: { space: 'chest', dirU: [0.06, -1, 0.02], dirF: [0.04, -cos(a), sin(a)], pole: [0, 0, -1], db: [1, 0, 0] },
      armR: { space: 'chest', dirU: [-0.06, -1, 0.02], dirF: [-0.04, -0.985, 0.17], pole: [0, 0, -1], db: [1, 0, 0] } };
  },
  kickback: (t) => {
    const k = deg(L(95, 5, t));
    return { ...hinge(1.05, 0.14, 0.89),
      arm: { space: 'chest', dirU: [0.05, -1, -0.15], dirF: [0, -cos(k), sin(k)], pole: [0, 0, -1], db: [0, sin(k), cos(k)] } };
  },
  skullcrusher: (t) => {
    const c = deg(L(105, 5, t));
    return { ...supine(), leg: legBent(),
      arm: { space: 'sw', dirU: [0, 1, -0.12], dirF: [0, cos(c), -sin(c)], pole: [0, 0.2, 1], db: [1, 0, 0] } };
  },
  front_squat: (t) => ({ ...squatBase(t), arm: { space: 'chest', hand: [0.21, 0.42, 0.12], pole: [0.03, -1, 0.4], db: [0, 0, 1] } }),
  split_squat: (t) => ({
    pelvis: [0, L(0.84, 0.56, t), L(-0.33, -0.3, t)], pelvisRot: [0.08, 0, 0], spine: [0, 0, 0], head: [0, 0, 0],
    legR: { space: 'world', foot: [-0.1, 0.08, 0], pole: [0, 0, 1], toe: [-0.08, 0, 1] },
    legL: { space: 'world', foot: [0.1, 0.14, -0.72], pole: L3([0, -0.6, 0.8], [0, -1, 0.3], t), toe: [0, -0.75, 0.66] },
    arm: armHang(0.07) }),
  single_leg_rdl: (t) => ({
    pelvis: [-0.05 * t, 0.93, -0.06 * t], pelvisRot: [L(0.02, 1.2, t), 0, 0], spine: [0, 0, 0], head: [-0.2 * t, 0, 0],
    legR: { space: 'world', foot: [-0.08, 0.08, 0], pole: [0, 0, 1], toe: [-0.05, 0, 1] },
    legL: { space: 'pelvis', foot: [0.1, -0.86, 0], pole: [0, 0, 1], toe: [0, 0, 1] },
    arm: { space: 'sw', hand: [-0.02, -0.61, 0.05], pole: [0.3, 0, -1], db: [1, 0, 0] } }),
  single_leg_bridge: (t) => {
    const al = deg(L(0, 30, t));
    return { pelvis: [0, 0.115 + 0.48 * sin(al), Z0 - 0.48 + 0.48 * cos(al)], pelvisRot: [-(PI / 2 + al), 0, 0],
      spine: [0, 0, 0], head: [al, 0, 0],
      legR: { space: 'world', foot: [-0.1, 0.08, Z0 + 0.42], pole: [0, 1, 0.3], toe: [-0.05, 0, 1] },
      legL: { space: 'pelvis', foot: [0.1, -0.86 * cos(0.5), 0.86 * sin(0.5)], pole: [0, sin(0.5), cos(0.5)], toe: [0, sin(0.5), cos(0.5)] },
      arm: { space: 'world', hand: [0.3, 0.04, Z0 + 0.12], pole: [1, 0.3, 0] } };
  },
  side_lunge: (t) => ({
    pelvis: [0.5 * t, L(0.94, 0.6, t), -0.22 * t], pelvisRot: [L(0.02, 0.42, t), 0, 0], spine: [0, 0, 0], head: [-0.2 * t, 0, 0],
    legR: { space: 'world', foot: [-0.1, 0.08, 0], pole: [-0.1, 0, 1], toe: [-0.1, 0, 1] },
    legL: { space: 'world', foot: [L(0.1, 0.8, t), 0.08 + 0.06 * sin(PI * t), 0], pole: [0.5, 0, 1], toe: [0.3, 0, 1] },
    arm: { space: 'sw', hand: [0.02, -0.6, 0.12], pole: [0.3, 0, -1], db: [0, 0, 1] } }),
  single_leg_calf: (t) => {
    const f = deg(30) * t;
    return { pelvis: [-0.04, 0.94 + 0.052 * t, 0.046 * t], pelvisRot: [0.02, 0, 0], spine: [0, 0, 0], head: [0, 0, 0],
      legR: { space: 'world', foot: [-0.08, L(0.08, 0.132, t), 0.046 * t], pole: [-0.05, 0, 1], toe: [-0.1, -sin(f), cos(f)] },
      legL: { space: 'pelvis', foot: [0.1, -0.55, -0.25], pole: [0, 0, 1], toe: [0, -1, 0.2] },
      arm: armHang(0.07) };
  },
  bicycle_crunch: (t) => ({ ...supine(), spine: [0.45, 0.5 * t, 0], head: [0.2, 0, 0],
    legL: { space: 'pelvis', foot: L3([0.1, -0.42, 0.42], [0.1, -0.22, 0.4], t), pole: [0, -0.3, 1], toe: [0, 0.2, 1] },
    legR: { space: 'pelvis', foot: L3([-0.1, -0.42, 0.42], [-0.1, -0.84, 0.16], t), pole: [0, -0.3, 1], toe: [0, 0.2, 1] },
    arm: { space: 'chest', hand: [0.16, 0.55, 0.03], pole: [1, 0.1, -0.15] } }),
  side_plank: (t) => {
    const th = deg(16.6 + 0.4 * t), s = sin(th), c = cos(th);
    return { pelvis: [0, 0.165 + 0.87 * s, AZ + 0.87 * c], pelvisBasis: { up: [0, s, c], front: [-1, 0, 0] }, spine: [0, 0, 0], head: [0, 0, 0],
      leg: { space: 'pelvis', foot: [0.095, -0.86, 0], pole: [0, 0, 1], toe: [0, 0, 1] },
      armL: { space: 'sw', dirU: [0, -1, 0], dirF: [-1, -0.03, 0.1], pole: [0.2, 0, -1] },
      armR: { space: 'chest', dirU: [-0.1, -1, 0], dirF: [-0.1, -1, 0.05], pole: [0, 0, -1] } };
  },
  mountain_climber: (t) => {
    const b = plankLine(deg(21.3));
    return { ...b, legR: { ...b.leg, foot: [-0.095, AY, AZ], toe: [0, -1, 0.3] },
      legL: { space: 'world', foot: L3([0.095, AY, AZ], [0.1, 0.16, AZ + 0.62], t), pole: L3([0, -1, 0], [0, -0.6, 1], t), toe: [0, -1, 0.3] },
      arm: { space: 'world', hand: [0.27, 0.05, AZ + 1.27], pole: [0.55, 0.5, -1] } };
  },
  dead_bug: (t) => {
    const g = deg(L(0, 75, t));
    return { ...supine(),
      legL: { space: 'pelvis', foot: L3([0.1, -0.43, 0.44], [0.1, -0.84, 0.14], t), pole: [0, 0.5, 1], toe: [0, 0.2, 1] },
      legR: { space: 'pelvis', foot: [-0.1, -0.43, 0.44], pole: [0, 0.5, 1], toe: [0, 0.2, 1] },
      armL: { space: 'sw', dirU: [0, 1, 0], dirF: [0, 1, 0], pole: [0, -0.3, -1] },
      armR: { space: 'sw', dirU: [0, cos(g), -sin(g)], dirF: [0, cos(g), -sin(g)], pole: [0, -0.3, -1] } };
  },
  reverse_crunch: (t) => {
    const a = 0.6 * t, lum = [0, 0.115, Z0 - 0.12];
    return { pelvis: [0, lum[1] + 0.12 * sin(a), lum[2] + 0.12 * cos(a)], pelvisRot: [-(PI / 2 + a), 0, 0], spine: [a, 0, 0], head: [0, 0, 0],
      leg: { space: 'pelvis', foot: L3([0.1, -0.42, 0.42], [0.1, -0.3, 0.4], t), pole: [0, 0.5, 1], toe: [0, 0.2, 1] },
      arm: { space: 'world', hand: [0.3, 0.04, Z0 + 0.12], pole: [1, 0.3, 0] } };
  },
  bird_dog: (t) => ({ ...QUAD(),
    legR: { space: 'world', foot: [-0.095, 0.06, -0.73], pole: [0, -1, 0.5], toe: [0, 0, -1], footUp: [0, -1, 0] },
    legL: { space: 'world', foot: L3([0.095, 0.06, -0.73], [0.095, 0.5, -1.16], t), pole: [0, -1, 0.5 * (1 - t)], toe: [0, -0.2, -1], footUp: [0, -1, 0] },
    armL: { space: 'world', hand: [0.2, 0.04, 0.18], pole: [0, 0.2, -1] },
    armR: { space: 'world', hand: L3([-0.2, 0.04, 0.18], [-0.2, 0.57, 0.8], t), pole: [0, -1, -0.4] } }),
  donkey_kick: (t) => ({ ...QUAD(),
    legR: { space: 'world', foot: [-0.095, 0.06, -0.73], pole: [0, -1, 0.5], toe: [0, 0, -1], footUp: [0, -1, 0] },
    legL: { space: 'world', foot: L3([0.095, 0.06, -0.73], [0.095, 0.93, -0.74], t), pole: L3([0, -1, 0.5], [0, -0.3, -1], t), toe: [0, 0.1, -1], footUp: [0, -1, 0] },
    arm: { space: 'world', hand: [0.2, 0.04, 0.18], pole: [0, 0.2, -1] } }),
  // ---- Yan karın ve bel ----
  side_bend: (t) => ({ pelvis: [-0.03 * t, 0.94, 0], pelvisRot: [0.02, 0, 0], spine: [0, 0, -0.38 * t], head: [0, 0, 0.15 * t],
    leg: legStand(0.13),
    armL: { space: 'sw', hand: [0.06, -0.612, 0.02], pole: [0.2, 0, -1], db: [0, 0, 1] },
    armR: { space: 'chest', hand: [-0.17, 0.55, 0], pole: [-1, 0.1, -0.3] } }),
  woodchop: (t) => {
    const c = L3([0.12, 0.62, 0.3], [-0.1, -0.02, 0.34], t);
    return { pelvis: [0, L(0.94, 0.84, t), -0.08 * t], pelvisRot: [0.02 + 0.12 * t, 0, 0], spine: [0.25 * t, L(0.5, -0.55, t), 0], head: [0, L(-0.2, 0.2, t), 0],
      leg: { space: 'world', foot: [0.16, 0.08, 0], pole: [0.25, 0, 1], toe: [0.2, 0, 1] },
      armL: { space: 'chest', hand: [c[0] + 0.06, c[1], c[2]], pole: [1, -0.6, -0.2] },
      armR: { space: 'chest', hand: [c[0] - 0.06, c[1], c[2]], pole: [-1, -0.6, -0.2] },
      dbBoth: { axis: [1, 0, 0], space: 'chest', off: [0, 0, 0] } };
  },
  heel_touch: (t) => ({ ...supine(), spine: [0.3, 0, -0.3 * t], head: [0.2, 0, 0], leg: legBent(),
    arm: { space: 'chest', hand: [0.27, -0.25, 0.01], pole: [1, 0, -0.3] } }),
  side_plank_dip: (t) => {
    const tp = deg(L(16.6, 10, t)), tc = Math.asin((1.35 * sin(deg(16.6)) - 0.99 * sin(tp)) / 0.36), s = sin(tp), c = cos(tp);
    return { pelvis: [0, 0.165 + 0.87 * s, AZ + 0.87 * c], pelvisBasis: { up: [0, s, c], front: [-1, 0, 0] }, spine: [0, 0, tc - tp], head: [0, 0, -(tc - tp) * 0.5],
      leg: { space: 'pelvis', foot: [0.095, -0.86, 0], pole: [0, 0, 1], toe: [0, 0, 1] },
      armL: { space: 'sw', dirU: [0, -1, 0], dirF: [-1, -0.03, 0.1], pole: [0.2, 0, -1] },
      armR: { space: 'chest', hand: [-0.2, -0.08, 0.08], pole: [-1, 0, -0.5] } };
  },
  side_leg_raise: (t) => {
    const b = L(0.02, 0.6, t);
    return { pelvis: [0, 0.17, -0.1], pelvisBasis: { up: [0, 0, 1], front: [-1, 0, 0] }, spine: [0, 0, 0], head: [0, 0, 0],
      legL: { space: 'pelvis', foot: [0.095, -0.86, 0], pole: [0, 0, 1], toe: [0, 0, 1] },
      legR: { space: 'pelvis', foot: [-0.095 - 0.86 * sin(b), -0.86 * cos(b), 0], pole: [0, 0, 1], toe: [0, 0, 1] },
      armL: { space: 'chest', dirU: [0.15, 1, 0], dirF: [-0.3, 1, 0.2], pole: [1, 0, -0.2] },
      armR: { space: 'chest', hand: [0.14, 0.22, 0.32], pole: [-0.3, -1, -0.3] } };
  },
  high_knees: (t) => ({ ...STAND,
    legR: legStand(-0.1), legL: { space: 'pelvis', foot: L3([0.1, -0.86, 0], [0.1, -0.44, 0.3], t), pole: [0, 0, 1], toe: [0, -0.3 * t, 1] },
    armL: { space: 'chest', dirU: [0.06, -1, -0.25 * t], dirF: [0.02, -0.6, 0.8 - 0.5 * t], pole: [0, 0, -1] },
    armR: { space: 'chest', dirU: [-0.06, -1, 0.3 * t], dirF: [-0.02, -0.6 + 0.4 * t, 0.8], pole: [0, 0, -1] } }),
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
    pelvis: mx(P.pelvis), pelvisRot: P.pelvisRot && mrot(P.pelvisRot), spine: mrot(P.spine), head: mrot(P.head),
    armL: mirrorSpec(P.armR), armR: mirrorSpec(P.armL), legL: mirrorSpec(P.legR), legR: mirrorSpec(P.legL),
    pelvisBasis: P.pelvisBasis && { up: mx(P.pelvisBasis.up), front: mx(P.pelvisBasis.front) },
    dbBoth: P.dbBoth ? { ...P.dbBoth, axis: mx(P.dbBoth.axis), off: mx(P.dbBoth.off) } : undefined };
}
