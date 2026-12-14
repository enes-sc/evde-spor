// Hareket kataloğu ve haftalık program.
export const MUSCLE = {
  gogus: 'Göğüs', omuz: 'Omuz', biceps: 'Biceps', triceps: 'Triceps', onkol: 'Ön kol', karin: 'Karın',
  yan_karin: 'Yan karın', sirt: 'Sırt', trapez: 'Trapez', bel: 'Bel', kalca: 'Kalça',
  on_bacak: 'Ön bacak', arka_bacak: 'Arka bacak', baldir: 'Baldır',
};

const STAND = { target: [0, 0.95, 0], w: 1.5, h: 2.1, az: 32, el: 8 };
const FLOOR = { target: [0, 0.32, 0.05], w: 2.25, h: 1.15, az: 68, el: 14 };
const cam = (base, o = {}) => ({ ...base, ...o });
const UP = [1.2, 0.35, 1.8, 0.3];   // t=1 kasılma tepe noktası
const DOWN = [1.8, 0.3, 1.2, 0.3];  // t=1 inişin dibi

// equip: 'db' çift dambıl, 'db1' tek dambıl iki elle, 'bw' vücut ağırlığı
const list = [
  { id: 'sinav', bottom: true, name: 'Şınav', equip: 'bw', prim: ['gogus'], sec: ['triceps', 'omuz', 'karin'], range: [8, 20], sets: 3, tempo: DOWN, cam: cam(FLOOR, { az: 62 }),
    tips: ['Eller omuz hizasının biraz dışında, parmaklar ileri bakar.', 'Baştan topuğa düz bir çizgi tut; kalça düşmesin, havaya da kalkmasın.', 'Dirsekler gövdeye yaklaşık 45 derece açıyla geriye gider; göğüs yere yaklaşınca it.'] },
  { id: 'floor_press', name: 'Yerde Dambıl Press', equip: 'db', startW: 7, prim: ['gogus'], sec: ['triceps', 'omuz'], range: [10, 15], sets: 3, tempo: UP, cam: cam(FLOOR),
    tips: ['Sırtüstü yat, dizler bükülü, tabanlar yerde.', 'Üst kollar gövdeyle yaklaşık 45 derece açıda yere değer; ön kollar dik durur.', 'Dambılları göğsün üstünde kollar düzleşene kadar it, yavaşça indir.'] },
  { id: 'floor_fly', name: 'Yerde Dambıl Fly', equip: 'db', startW: 5, prim: ['gogus'], sec: ['omuz'], range: [10, 15], sets: 3, tempo: UP, cam: cam(FLOOR, { az: 50, el: 22 }),
    tips: ['Dirsekler hafif bükülü ve hareket boyunca aynı açıda kalır.', 'Kolları geniş bir yay çizerek yanlara aç; dirsekler yere hafifçe dokunsun.', 'Göğsü sıkarak dambılları göğüs üstünde buluştur.'] },
  { id: 'triceps_ext', name: 'Baş Üstü Triceps Açma', equip: 'db', startW: 3, prim: ['triceps'], sec: ['omuz'], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { target: [0, 1.1, 0], h: 2.5, az: 55 }),
    tips: ['Üst kollar kulakların yanında dik ve sabit kalır.', 'Yalnız dirsekten bük: dambıllar başın arkasına iner.', 'Kollar tam düzleşene kadar yukarı aç; bel boşluğunu büyütme.'] },

  { id: 'row', name: 'Öne Eğilerek Dambıl Row', equip: 'db', startW: 7, prim: ['sirt'], sec: ['biceps', 'trapez', 'bel'], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { az: 62, target: [0, 0.85, 0.05] }),
    tips: ['Kalçadan öne eğil, sırt düz, dizler hafif bükülü.', 'Dambılları dirsekleri geriye sürerek belin yanına çek.', 'Tepe noktada kürek kemiklerini sık, yavaşça indir.'] },
  { id: 'pullover', bottom: true, name: 'Yerde Dambıl Pullover', equip: 'db', startW: 5, prim: ['sirt'], sec: ['gogus', 'triceps'], range: [10, 15], sets: 3, tempo: [1.8, 0.3, 1.4, 0.3], cam: cam(FLOOR, { w: 2.5 }),
    tips: ['Sırtüstü yat, dambılları göğsün üstünde tut.', 'Dirsekler hafif bükülü, kolları başın arkasına doğru indir.', 'Bel yerden kalkmasın; sırt kaslarıyla dambılları geri çek.'] },
  { id: 'curl', name: 'Biceps Curl', equip: 'db', startW: 5, prim: ['biceps'], sec: ['onkol'], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { az: 38 }),
    tips: ['Dirsekler gövdenin yanında sabit kalır.', 'Avuçlar yukarı bakar; dambılları omuza doğru kaldır.', 'İnişi yavaş yap, gövdeyle sallanma.'] },
  { id: 'hammer', name: 'Hammer Curl', equip: 'db', startW: 5, prim: ['biceps', 'onkol'], sec: [], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { az: 48 }),
    tips: ['Avuçlar birbirine bakar, başparmak yukarıda.', 'Dirsekler sabit; dambılları omuza doğru kaldır.', 'Tepe noktada bir an sık, yavaş indir.'] },

  { id: 'squat', bottom: true, name: 'Dambıl Squat', equip: 'db', startW: 7, prim: ['on_bacak', 'kalca'], sec: ['arka_bacak', 'bel'], range: [12, 20], sets: 3, tempo: DOWN, cam: cam(STAND, { az: 55, target: [0, 0.8, 0] }),
    tips: ['Ayaklar omuz genişliğinde, parmak uçları hafif dışa bakar.', 'Kalçayı geriye iterek otur; dizler parmak uçlarının yönünde açılır.', 'Uyluklar yere paralel olunca topuklardan iterek kalk; göğüs dik.'] },
  { id: 'reverse_lunge', bottom: true, name: 'Geri Lunge', equip: 'db', startW: 5, alt: true, each: true, prim: ['on_bacak', 'kalca'], sec: ['arka_bacak', 'baldir'], range: [8, 14], sets: 3, tempo: [1.5, 0.25, 1.2, 0.35], cam: cam(STAND, { az: 72, w: 1.9, target: [0, 0.85, -0.3] }),
    tips: ['Bir ayağınla geriye büyük bir adım at.', 'Arka diz yere yaklaşana kadar dikey in; ön diz ayak bileğinin üstünde kalır.', 'Ön topuktan iterek başlangıca dön, bacak değiştir.'] },
  { id: 'sumo_squat', bottom: true, name: 'Sumo Squat', equip: 'db1', startW: 7, prim: ['on_bacak', 'kalca'], sec: ['arka_bacak'], range: [12, 20], sets: 3, tempo: DOWN, cam: cam(STAND, { az: 18, target: [0, 0.8, 0] }),
    tips: ['Ayaklar omuzdan geniş, parmak uçları 45 derece dışa bakar.', 'Dambılı iki elle bacak arasında tut; gövde dik in.', 'Dizler parmak uçlarının yönünde açılır; kalçayı sıkarak kalk.'] },
  { id: 'calf_raise', name: 'Baldır Kaldırma', equip: 'db', startW: 7, prim: ['baldir'], sec: [], range: [15, 25], sets: 3, tempo: [1.0, 0.6, 1.4, 0.2], cam: cam(STAND, { az: 78 }),
    tips: ['Ayak parmaklarının üzerinde olabildiğince yüksel.', 'Tepe noktada bir saniye bekle.', 'Topukları yavaşça indir; dizler düz kalır.'] },

  { id: 'shoulder_press', name: 'Omuz Press', equip: 'db', startW: 5, prim: ['omuz'], sec: ['triceps', 'trapez'], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { target: [0, 1.1, 0], h: 2.5, w: 1.6, az: 25 }),
    tips: ['Dambıllar kulak hizasında, dirsekler bileklerin altında.', 'Dambılları baş üstünde kollar düzleşene kadar it.', 'Bel boşluğunu büyütme; karnı sıkı tut.'] },
  { id: 'lateral_raise', name: 'Yana Açış', equip: 'db', startW: 3, prim: ['omuz'], sec: ['trapez'], range: [12, 18], sets: 3, tempo: UP, cam: cam(STAND, { az: 18, w: 2.0 }),
    tips: ['Dirsekler hafif bükülü; kolları yanlara omuz hizasına kadar kaldır.', 'Omuzları kulaklara çekme.', 'İnişi kontrollü yap, sallanma.'] },
  { id: 'front_raise', name: 'Öne Kaldırış', equip: 'db', startW: 3, prim: ['omuz'], sec: ['gogus'], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { az: 60 }),
    tips: ['Avuçlar aşağı bakar; kolları öne omuz hizasına kadar kaldır.', 'Gövde sabit kalır, geriye yaslanma.', 'Yavaşça indir.'] },
  { id: 'reverse_fly', name: 'Ters Fly', equip: 'db', startW: 3, prim: ['omuz', 'sirt'], sec: ['trapez'], range: [12, 18], sets: 3, tempo: UP, cam: cam(STAND, { az: 40, w: 2.0, target: [0, 0.85, 0.1] }),
    tips: ['Kalçadan öne eğil, sırt düz.', 'Dirsekler hafif bükülü; kolları yanlara kanat gibi aç.', 'Kürek kemiklerini birbirine yaklaştır, yavaş indir.'] },

  { id: 'rdl', bottom: true, name: 'Romanian Deadlift', equip: 'db', startW: 7, prim: ['arka_bacak', 'kalca'], sec: ['bel', 'sirt'], range: [12, 18], sets: 4, tempo: DOWN, cam: cam(STAND, { az: 68, target: [0, 0.85, 0.05] }),
    tips: ['Dizler hafif bükülü ve sabit; kalçayı geriye it.', 'Dambıllar bacaklara yakın, kaval kemiği ortasına kadar iner; sırt düz.', 'Arka bacakta gerginlik hissedince kalçayı öne sürerek doğrul.'] },
  { id: 'glute_bridge', name: 'Dambıllı Kalça Köprüsü', equip: 'db1', startW: 7, prim: ['kalca'], sec: ['arka_bacak', 'bel'], range: [12, 20], sets: 4, tempo: [1.1, 0.8, 1.5, 0.3], cam: cam(FLOOR),
    tips: ['Sırtüstü yat, dizler bükülü; dambılı kasığın üstünde tut.', 'Topuklardan iterek kalçayı kaldır; omuz-kalça-diz düz çizgi olsun.', 'Tepe noktada kalçayı sık ve bir saniye bekle.'] },
  { id: 'superman', name: 'Superman', equip: 'bw', prim: ['bel'], sec: ['kalca', 'sirt'], range: [10, 15], sets: 3, tempo: [1.2, 0.8, 1.4, 0.4], cam: cam(FLOOR, { w: 2.5 }),
    tips: ['Yüzüstü yat, kollar ileri uzanır.', 'Göğsü, kolları ve bacakları aynı anda yerden kaldır.', 'Boynu geriye kırma; bakış yere doğru kalır.'] },

  { id: 'crunch', name: 'Mekik (Crunch)', equip: 'bw', prim: ['karin'], sec: ['yan_karin'], range: [12, 25], sets: 3, tempo: [1.1, 0.5, 1.4, 0.3], cam: cam(FLOOR),
    tips: ['Eller kulakların yanında; boynu çekme.', 'Kürek kemikleri yerden kalkana kadar karnı sıkarak yüksel.', 'Bel yerde kalır; yavaşça in.'] },
  { id: 'leg_raise', name: 'Bacak Kaldırma', equip: 'bw', prim: ['karin'], sec: ['on_bacak'], range: [8, 15], sets: 3, tempo: [1.5, 0.3, 1.9, 0.3], cam: cam(FLOOR, { h: 1.5, target: [0, 0.45, 0.2] }),
    tips: ['Sırtüstü yat, eller kalçanın yanında yerde.', 'Bacaklar düz, dik olana kadar kaldır.', 'Bel yerden ayrılmadan yavaşça indir; topuklar yere değmez.'] },
  { id: 'russian_twist', noTempo: true, name: 'Russian Twist', equip: 'db1', startW: 5, alt: true, prim: ['yan_karin'], sec: ['karin'], range: [16, 30], sets: 3, tempo: [0.7, 0.2, 0.7, 0.05], cam: cam(FLOOR, { az: 35, el: 18, w: 1.9, h: 1.4, target: [0, 0.45, 0.05] }),
    tips: ['Otur, gövdeyi hafif geriye yasla, sırt düz.', 'Dambılı iki elle tut; omuzlardan dönerek bir sağa bir sola götür.', 'Her dokunuş bir tekrar sayılır.'] },
  { id: 'plank', name: 'Plank', equip: 'bw', timed: true, prim: ['karin'], sec: ['yan_karin', 'omuz', 'bel'], range: [30, 90], sets: 3, tempo: [2, 0, 2, 0], cam: cam(FLOOR, { az: 62 }),
    tips: ['Dirsekler omuzların tam altında.', 'Baştan topuğa düz çizgi; kalça düşmesin.', 'Karnı ve kalçayı sık, nefesini tutma.'] },

  { id: 'thruster', name: 'Squat + Press', equip: 'db', startW: 5, prim: ['on_bacak', 'omuz', 'kalca'], sec: ['triceps', 'karin'], range: [10, 15], sets: 3, tempo: [2.0, 0.3, 2.0, 0.2], cam: cam(STAND, { target: [0, 1.05, 0], h: 2.5, az: 45 }),
    tips: ['Dambıllar omuzlarda; squat yap.', 'Kalkarken bacak gücünü kullanıp dambılları baş üstüne it.', 'Dambılları omuza indirirken tekrar squata in.'] },

  // Isınma ve esneme (kayıt tutulmaz)
  { id: 'arm_circles', name: 'Kol Çevirme', equip: 'bw', aux: true, prim: ['omuz'], sec: [], tempo: [1.2, 0, 1.2, 0], cam: cam(STAND, { az: 28, w: 2.0 }),
    tips: ['Kollar yanlara açık; küçükten büyüğe daireler çiz.'] },
  { id: 'torso_twist', name: 'Gövde Dönüşü', equip: 'bw', aux: true, prim: ['yan_karin'], sec: ['bel'], tempo: [1.1, 0, 1.1, 0], cam: cam(STAND, { az: 25 }),
    tips: ['Ayaklar sabit; gövdeyi sağa ve sola rahatça döndür.'] },
  { id: 'bw_squat', name: 'Serbest Squat', equip: 'bw', aux: true, prim: ['on_bacak', 'kalca'], sec: [], tempo: [1.3, 0.2, 1.1, 0.2], cam: cam(STAND, { az: 55, target: [0, 0.8, 0] }),
    tips: ['Ağırlıksız, rahat tempoda squat; kollar öne uzanır.'] },
  { id: 'forward_fold', name: 'Öne Eğilme', equip: 'bw', aux: true, prim: ['arka_bacak'], sec: ['bel'], tempo: [2.5, 0, 2.5, 0], cam: cam(STAND, { az: 70, target: [0, 0.75, 0] }),
    tips: ['Kalçadan öne katlan, kolları serbest bırak; arka bacağı esnet.'] },
  { id: 'child_pose', name: 'Çocuk Pozu', equip: 'bw', aux: true, prim: ['bel', 'sirt'], sec: ['omuz'], tempo: [2.5, 0, 2.5, 0], cam: cam(FLOOR, { w: 1.9 }),
    tips: ['Topukların üstüne otur, kolları ileri uzat, alnı yere yaklaştır.'] },
  { id: 'cobra', name: 'Kobra', equip: 'bw', aux: true, prim: ['karin'], sec: ['bel'], tempo: [2.5, 1.5, 2.5, 0.5], cam: cam(FLOOR, { w: 2.4 }),
    tips: ['Yüzüstü yat, ellerle göğsü yukarı it; kalça yerde kalır.'] },
];

export const EX = Object.fromEntries(list.map((e) => [e.id, e]));
export const MAIN = list.filter((e) => !e.aux);
export const WARMUP = ['arm_circles', 'torso_twist', 'bw_squat'];
export const STRETCH = ['forward_fold', 'child_pose', 'cobra'];
export const AUX_SEC = 30;

export const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
// Antrenman döngüsü: sırayla yapılır, kaçırılan gün sırayı bozmaz.
export const DAYS = [
  { short: 'Pzt', title: 'Göğüs ve Triceps', items: ['sinav', 'floor_press', 'floor_fly', 'triceps_ext'] },
  { short: 'Sal', title: 'Sırt ve Biceps', items: ['row', 'pullover', 'curl', 'hammer'] },
  { short: 'Çar', title: 'Bacak', items: ['squat', 'reverse_lunge', 'sumo_squat', 'calf_raise'] },
  { short: 'Per', title: 'Omuz', items: ['shoulder_press', 'lateral_raise', 'front_raise', 'reverse_fly'] },
  { short: 'Cum', title: 'Kalça ve Arka Bacak', items: ['rdl', 'glute_bridge', 'superman'] },
  { short: 'Cmt', title: 'Karın', items: ['crunch', 'leg_raise', 'russian_twist', 'plank'] },
  { short: 'Paz', title: 'Tüm Vücut', items: ['thruster', 'sinav', 'row', 'plank'] },
];
